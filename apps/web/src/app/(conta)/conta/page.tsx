import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { AtalhosDaConta } from "@/components/conta/atalhos-da-conta";
import { AtalhosDeAjuda } from "@/components/conta/atalhos-de-ajuda";
import { CartaoMeusDados } from "@/components/conta/cartao-meus-dados";
import { PedidosRecentes } from "@/components/conta/pedidos-recentes";
import { SeusDados } from "@/components/conta/seus-dados";
import { SiteFooter } from "@/components/site/site-footer";
import { Button, FioComLupulo, TituloComFaiscas } from "@/components/ui";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { buscarPerfil } from "@/lib/conta/buscar-perfil";
import { buscarEnderecos } from "@/lib/enderecos/buscar";
import { listarPedidosRecentes } from "@/lib/pedidos/listar-recentes";
import { sairAction } from "../../sair/actions";

export const metadata: Metadata = {
  title: "Minha conta | Leguelé Beer",
  robots: { index: false },
};

const IR_ENTRAR = "/entrar?retorno=%2Fconta";

/** Minha Conta (Conta rica): dados, atalhos e pedidos recentes, tudo da conta da sessão; quem autoriza é a API. */
export default async function Conta() {
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const [perfil, enderecos, recentes] = await Promise.all([
    buscarPerfil(token),
    buscarEnderecos(token),
    listarPedidosRecentes(token),
  ]);
  if (
    perfil.tipo === "sem-sessao" ||
    enderecos.tipo === "sem-sessao" ||
    recentes.tipo === "sem-sessao"
  ) {
    redirect(IR_ENTRAR);
  }
  const dados = perfil.tipo === "ok" ? perfil.perfil : null;
  const pedidos = recentes.tipo === "ok" ? recentes.pedidos : [];
  const primeiroNome = dados?.nome.trim().split(/\s+/)[0];

  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
        <header className="flex flex-col items-center gap-3 text-center">
          <TituloComFaiscas>
            Minha <span className="text-primaria">Conta</span>
          </TituloComFaiscas>
          <FioComLupulo />
        </header>
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="flex size-20 shrink-0 self-start items-center justify-center rounded-full border-2 border-primaria bg-superficie"
          >
            <Image
              src="/marca/lupulo-cartola.webp"
              alt=""
              width={166}
              height={240}
              sizes="44px"
              className="h-16 w-auto"
            />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="min-[320px]:line-clamp-2 break-words font-titulo text-3xl leading-tight">
              {primeiroNome ? (
                <>
                  Olá, <span className="text-primaria">{primeiroNome}</span>!
                </>
              ) : (
                "Olá!"
              )}
            </h2>
            <p className="text-sm">Gerencie seus dados, endereços e pedidos.</p>
          </div>
        </div>
        <CartaoMeusDados perfil={dados} />
        <AtalhosDaConta
          {...(enderecos.tipo === "ok" ? { enderecos: enderecos.enderecos.length } : {})}
          erroEnderecos={enderecos.tipo === "erro"}
          {...(pedidos[0] ? { ultimoPedido: pedidos[0] } : {})}
        />
        <PedidosRecentes pedidos={pedidos} erro={recentes.tipo === "erro"} />
        <AtalhosDeAjuda />
        <SeusDados />
        <form action={sairAction} className="px-4 pt-2">
          <Button
            type="submit"
            variant="outline"
            className="border-erro text-erro hover:bg-erro/10"
            iconLeft={<LogOut aria-hidden="true" className="size-5" />}
          >
            Sair da conta
          </Button>
        </form>
      </main>
      <SiteFooter />
    </>
  );
}
