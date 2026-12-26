import { Map as MapIcon, MapPin, Plus, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AcoesDoEndereco } from "@/components/enderecos/acoes-do-endereco";
import {
  Button,
  buttonVariants,
  CartaoDeEndereco,
  FioComLupulo,
  TituloComFaiscas,
} from "@/components/ui";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { buscarEnderecos } from "@/lib/enderecos/buscar";
import { ID_TITULO_ENDERECOS } from "@/lib/enderecos/ids";

export const metadata: Metadata = {
  title: "Meus endereços | Leguelé Beer",
  robots: { index: false },
};

const LIMITE_DE_ENDERECOS = 5;
const IR_ENTRAR = "/entrar?retorno=%2Fconta%2Fenderecos";

/** Meus endereços (tela 20): a lista vem da API com o token da sessão; quem autoriza é a API. */
type Props = { searchParams: Promise<{ aviso?: string | string[] }> };

export default async function MeusEnderecos({ searchParams }: Props) {
  const { aviso } = await searchParams;
  const avisos = Array.isArray(aviso) ? aviso : aviso ? [aviso] : [];
  const foraDaArea = avisos.includes("fora-da-area");
  const principalFalhou = avisos.includes("principal-falhou");
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const resultado = await buscarEnderecos(token);
  if (resultado.tipo === "sem-sessao") redirect(IR_ENTRAR);

  const enderecos = resultado.tipo === "ok" ? resultado.enderecos : [];

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col items-center gap-3 text-center">
        {/* O foco volta para cá depois de excluir (ver AcoesDoEndereco). */}
        <div id={ID_TITULO_ENDERECOS} tabIndex={-1} className="outline-none">
          <TituloComFaiscas>
            Meus <span className="text-primaria">Endereços</span>
          </TituloComFaiscas>
        </div>
        <p>Gerencie os endereços de entrega dos seus pedidos.</p>
        <FioComLupulo />
      </header>
      {principalFalhou ? (
        <p
          role="status"
          className="rounded-2xl border border-aviso bg-aviso/10 px-4 py-3 text-sm text-aviso"
        >
          O endereço foi salvo, mas não foi possível torná-lo o principal. Use Tornar principal no
          cartão.
        </p>
      ) : null}
      {foraDaArea ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-aviso bg-aviso/10 px-4 py-3 text-aviso"
        >
          <Truck aria-hidden="true" className="size-8 shrink-0" />
          <p className="text-sm">
            <span className="block font-bold">Endereço fora da área de entrega.</span>
            No momento, ainda não atendemos esta região. Escolha outro endereço.
          </p>
        </div>
      ) : null}
      {resultado.tipo === "erro" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar seus endereços agora.</p>
          <Link
            data-tentar-de-novo
            href="/conta/enderecos"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : enderecos.length === 0 ? (
        <section
          aria-labelledby="titulo-sem-enderecos"
          className="flex flex-col items-center gap-3 rounded-3xl border border-primaria/50 bg-superficie/50 p-6 text-center"
        >
          <span aria-hidden="true" className="relative flex h-20 items-end justify-center">
            <MapIcon className="size-16 text-primaria/60" strokeWidth={1.5} />
            <MapPin className="absolute -top-1 size-10 text-primaria" strokeWidth={2} />
          </span>
          <h2 id="titulo-sem-enderecos" className="text-xl font-bold">
            Nenhum endereço cadastrado
          </h2>
          <p>Adicione um endereço para agilizar seus próximos pedidos.</p>
          <Link
            href="/conta/enderecos/novo"
            className={buttonVariants({ variant: "outline", size: "sm", className: "gap-2 px-6" })}
          >
            <Plus aria-hidden="true" className="size-5" />
            Adicionar endereço
          </Link>
        </section>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {enderecos.map((endereco) => (
              <CartaoDeEndereco
                key={endereco.id}
                endereco={endereco}
                acoes={
                  <AcoesDoEndereco
                    id={endereco.id}
                    nome={endereco.apelido ?? "Endereço"}
                    padrao={endereco.padrao}
                  />
                }
              />
            ))}
          </ul>
          {enderecos.length >= LIMITE_DE_ENDERECOS ? (
            <div className="flex flex-col gap-1">
              <Button disabled iconLeft={<Plus aria-hidden="true" className="size-5" />}>
                Adicionar endereço
              </Button>
              <p className="text-sm text-texto-suave">Você pode guardar até 5 endereços.</p>
            </div>
          ) : (
            <Link href="/conta/enderecos/novo" className={buttonVariants({ variant: "primary" })}>
              <Plus aria-hidden="true" className="size-5" />
              Adicionar endereço
            </Link>
          )}
        </>
      )}
    </main>
  );
}
