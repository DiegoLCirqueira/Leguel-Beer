import { ClipboardList } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DetalheDoPedidoConteudo } from "@/components/pedidos/detalhe-do-pedido";
import { FioComLupulo, TituloComFaiscas } from "@/components/ui";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { buscarPedido } from "@/lib/pedidos/buscar";

export const metadata: Metadata = {
  title: "Detalhe do pedido | Leguelé Beer",
  robots: { index: false },
};

type Props = { params: Promise<{ id: string }> };

/** Detalhe de um pedido do cliente: a API confere a posse (alheio e inexistente dão 404). */
export default async function DetalheDoPedido({ params }: Props) {
  const { id } = await params;
  const entrar = `/entrar?retorno=${encodeURIComponent(`/conta/pedidos/${id}`)}`;
  const token = await lerTokenDeAcesso();
  if (!token) redirect(entrar);
  const resultado = await buscarPedido(token, id);
  if (resultado.tipo === "sem-sessao") redirect(entrar);
  if (resultado.tipo === "nao-encontrado") notFound();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col items-center gap-3 text-center">
        <TituloComFaiscas>
          <span className="inline-flex items-center gap-2">
            <ClipboardList aria-hidden="true" className="size-9 text-primaria" />
            <span>
              Detalhe do <span className="text-primaria">pedido</span>
            </span>
          </span>
        </TituloComFaiscas>
        <p>Acompanhe o andamento do seu pedido.</p>
        <FioComLupulo />
      </header>
      {resultado.tipo === "erro" ? (
        <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
          <p>Não foi possível carregar este pedido.</p>
          <Link
            data-tentar-de-novo
            href={`/conta/pedidos/${encodeURIComponent(id)}`}
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <DetalheDoPedidoConteudo pedido={resultado.pedido} />
      )}
    </main>
  );
}
