import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PagamentoConfirmado } from "@/components/pedido/pagamento-confirmado";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { buscarPedido } from "@/lib/pedidos/buscar";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: "Pagamento confirmado | Leguelé Beer",
  robots: { index: false },
};

/** Só o pedido pago (ou depois dele) confirma; quem autoriza e confere a posse é a API. */
export default async function PedidoConfirmado({ params }: Props) {
  const { id } = await params;
  const entrar = `/entrar?retorno=${encodeURIComponent(`/pedido/${id}/confirmado`)}`;
  const token = await lerTokenDeAcesso();
  if (!token) redirect(entrar);

  const resultado = await buscarPedido(token, id);
  if (resultado.tipo === "sem-sessao") redirect(entrar);
  // Pedido alheio e inexistente dão o mesmo 404, antes de qualquer desvio por status.
  if (resultado.tipo === "nao-encontrado") notFound();
  if (resultado.tipo === "erro") {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <p role="alert" className="text-texto">
            Não foi possível carregar o pedido agora.
          </p>
          <Link
            data-tentar-de-novo
            href={`/pedido/${encodeURIComponent(id)}/confirmado`}
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      </main>
    );
  }
  const { status } = resultado.pedido;
  if (status === "aguardando-pagamento" || status === "cancelado") redirect("/conta/pedidos");
  return <PagamentoConfirmado pedido={resultado.pedido} />;
}
