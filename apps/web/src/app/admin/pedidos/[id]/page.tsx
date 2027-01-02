import { formatPriceBRL } from "@leguele/shared";
import { ArrowLeft, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AcoesDoPedidoAdmin } from "@/components/admin/acoes-do-pedido-admin";
import { AvisoDePortfolio, SeloDoStatus } from "@/components/ui";
import { buscarPedidoDoAdmin } from "@/lib/admin/pedidos";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { dataRecenteDoPedido } from "@/lib/pedidos/data-recente";

export const metadata: Metadata = {
  title: "Pedido | Leguelé Beer",
  robots: { index: false },
};

const FORMA = { cartao: "Cartão de crédito", pix: "Pix", boleto: "Boleto" } as const;
const CAIXA = "rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-3";

type Props = { params: Promise<{ id: string }> };

/** Detalhe do pedido para o admin: dados de entrega só aqui (LGPD) e as ações permitidas ao status. */
export default async function DetalheDoPedidoAdmin({ params }: Props) {
  const { id } = await params;
  const entrar = `/entrar?retorno=${encodeURIComponent(`/admin/pedidos/${id}`)}`;
  const token = await lerTokenDeAcesso();
  if (!token) redirect(entrar);
  const resultado = await buscarPedidoDoAdmin(token, id);
  if (resultado.tipo === "sem-sessao") redirect(entrar);
  if (resultado.tipo === "nao-encontrado") notFound();
  if (resultado.tipo === "erro") {
    return (
      <main className="flex flex-col items-center gap-3 py-8 text-center">
        <p role="alert">Não foi possível carregar este pedido.</p>
        <Link
          data-tentar-de-novo
          href={`/admin/pedidos/${encodeURIComponent(id)}`}
          className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
        >
          Tentar de novo
        </Link>
      </main>
    );
  }
  const { pedido } = resultado;
  const endereco = pedido.enderecoDeEntrega;
  const retirada = pedido.modo === "retirada" || !endereco;
  const enderecoEmLinha = endereco
    ? `${endereco.rua}, ${endereco.numero}${endereco.complemento ? ` – ${endereco.complemento}` : ""}, ${endereco.bairro}, ${endereco.cidade} - ${endereco.uf}, ${endereco.cep}`
    : "";

  return (
    <main className="flex flex-col gap-3">
      <Link
        href="/admin/pedidos"
        className="inline-flex min-h-11 items-center gap-1 font-semibold text-primaria"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        Pedidos
      </Link>
      <h1 className="text-center font-titulo text-2xl leading-tight">Pedido {pedido.numero}</h1>
      <div className={`${CAIXA} flex items-center justify-between gap-2`}>
        <span className="text-sm">{dataRecenteDoPedido(pedido.criadoEm)}</span>
        <SeloDoStatus status={pedido.status} />
      </div>
      {pedido.motivoDoCancelamento ? (
        <p className={`${CAIXA} text-sm`}>Motivo do cancelamento: {pedido.motivoDoCancelamento}</p>
      ) : null}

      <section aria-labelledby="titulo-itens-admin" className={CAIXA}>
        <h2 id="titulo-itens-admin" className="mb-2 font-bold">
          Itens do pedido
        </h2>
        <ul className="flex flex-col gap-2">
          {pedido.itens.map((item) => (
            <li key={item.cervejaId} className="flex items-center justify-between gap-2">
              <span className="min-w-0">
                <span className="block font-semibold">{item.nome}</span>
                <span className="text-sm text-texto-suave">{item.quantidade} un</span>
              </span>
              <span className="font-bold">
                {formatPriceBRL(item.precoCentavos * item.quantidade)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <dl className={`${CAIXA} grid grid-cols-[1fr_auto] gap-y-1`}>
        <dt>Subtotal</dt>
        <dd className="text-right">{formatPriceBRL(pedido.subtotalCentavos)}</dd>
        {pedido.cupom && pedido.descontoCentavos ? (
          <>
            <dt className="min-w-0 break-all">{`Desconto (${pedido.cupom})`}</dt>
            <dd className="text-right">{`- ${formatPriceBRL(pedido.descontoCentavos)}`}</dd>
          </>
        ) : null}
        <dt>Frete</dt>
        <dd className="text-right">{formatPriceBRL(pedido.freteCentavos)}</dd>
        <dt className="border-t border-primaria/70 pt-1 font-bold">Total do pedido</dt>
        <dd className="border-t border-primaria/70 pt-1 text-right text-lg font-bold text-primaria">
          {formatPriceBRL(pedido.totalCentavos)}
        </dd>
      </dl>

      {pedido.status === "aguardando-pagamento" ? <AvisoDePortfolio /> : null}

      <section aria-label="Pagamento e entrega" className={`${CAIXA} flex flex-col gap-1 text-sm`}>
        <p>
          <span className="font-bold">Forma de pagamento: </span>
          <span>{FORMA[pedido.pagamento.tipo]}</span>
        </p>
        <p className="font-bold">Cliente</p>
        <p>{pedido.cliente.nome}</p>
        {pedido.cliente.telefone ? <p>{pedido.cliente.telefone}</p> : null}
        <p className="font-bold">Entrega</p>
        {retirada ? (
          <p>Retirada</p>
        ) : (
          <>
            <p>{enderecoEmLinha}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(enderecoEmLinha)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 font-semibold text-primaria underline"
            >
              <MapPin aria-hidden="true" className="size-5" />
              Abrir no mapa
            </a>
          </>
        )}
      </section>

      <AcoesDoPedidoAdmin id={pedido.id} status={pedido.status} />
    </main>
  );
}
