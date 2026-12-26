import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EditarEndereco } from "@/components/enderecos/editar-endereco";
import { FioComLupulo, TituloComFaiscas } from "@/components/ui";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { buscarEnderecos } from "@/lib/enderecos/buscar";

export const metadata: Metadata = {
  title: "Editar endereço | Leguelé Beer",
  robots: { index: false },
};

type Props = { params: Promise<{ id: string }> };

/** Editar endereço: o endereço sai da lista da própria conta, então o de outra pessoa nunca abre. */
export default async function EditarEnderecoPagina({ params }: Props) {
  const { id } = await params;
  const entrar = `/entrar?retorno=${encodeURIComponent(`/conta/enderecos/${id}/editar`)}`;
  const token = await lerTokenDeAcesso();
  if (!token) redirect(entrar);
  const resultado = await buscarEnderecos(token);
  if (resultado.tipo === "sem-sessao") redirect(entrar);
  const endereco = resultado.tipo === "ok" ? resultado.enderecos.find((e) => e.id === id) : null;
  if (resultado.tipo === "ok" && !endereco) notFound();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col items-center gap-3 text-center">
        <TituloComFaiscas>
          Editar <span className="text-primaria">Endereço</span>
        </TituloComFaiscas>
        <p>Atualize os dados do endereço de entrega.</p>
        <FioComLupulo />
      </header>
      {endereco ? (
        <EditarEndereco endereco={endereco} />
      ) : (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar este endereço.</p>
          <Link
            data-tentar-de-novo
            href={`/conta/enderecos/${encodeURIComponent(id)}/editar`}
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      )}
    </main>
  );
}
