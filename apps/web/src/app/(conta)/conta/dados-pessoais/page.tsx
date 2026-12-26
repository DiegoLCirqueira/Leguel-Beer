import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormularioDeDadosPessoais } from "@/components/conta/formulario-de-dados-pessoais";
import { FioComLupulo, TituloComFaiscas } from "@/components/ui";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { buscarPerfil } from "@/lib/conta/buscar-perfil";
import { retornoInterno } from "@/lib/retorno";

export const metadata: Metadata = {
  title: "Dados pessoais | Leguelé Beer",
  robots: { index: false },
};

const IR_ENTRAR = "/entrar?retorno=%2Fconta%2Fdados-pessoais";

type Props = { searchParams: Promise<{ retorno?: string | string[] }> };

/** Dados pessoais (tela 19): o perfil é sempre o da sessão; quem autoriza é a API. */
export default async function DadosPessoais({ searchParams }: Props) {
  const { retorno: bruto } = await searchParams;
  const retorno = retornoInterno(Array.isArray(bruto) ? bruto[0] : bruto, "/conta");
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const resultado = await buscarPerfil(token);
  if (resultado.tipo === "sem-sessao") redirect(IR_ENTRAR);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col items-center gap-3 text-center">
        <TituloComFaiscas>
          Dados <span className="text-primaria">pessoais</span>
        </TituloComFaiscas>
        <p>Revise e edite suas informações pessoais.</p>
        <FioComLupulo />
      </header>
      {resultado.tipo === "ok" ? (
        <FormularioDeDadosPessoais perfil={resultado.perfil} retorno={retorno} />
      ) : (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar seus dados agora.</p>
          <Link
            data-tentar-de-novo
            href="/conta/dados-pessoais"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      )}
    </main>
  );
}
