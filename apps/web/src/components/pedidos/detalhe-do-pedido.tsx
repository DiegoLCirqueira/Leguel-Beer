"use client";

import { formatPriceBRL, type PedidoDoCliente } from "@leguele/shared";
import {
  ArrowLeft,
  CalendarDays,
  CreditCard,
  MapPin,
  Package,
  Receipt,
  RefreshCw,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { confirmarPagamentoDoPedidoAction } from "@/app/(loja)/conta/pedidos/[id]/actions";
import { AvisoDePortfolio, Button, buttonVariants, SeloDoStatus } from "@/components/ui";
import { dataRecenteDoPedido } from "@/lib/pedidos/data-recente";
import { BotaoComprarNovamente } from "./botao-comprar-novamente";
import { EtapasDoPedido } from "./etapas-do-pedido";

const FORMA = { cartao: "Cartão de crédito", pix: "Pix", boleto: "Boleto" } as const;

const CAIXA = "rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-4";

/** Corpo do detalhe do pedido: cartão, etapas, itens, valores, entrega, pagamento e botões. */
export function DetalheDoPedidoConteudo({ pedido }: { pedido: PedidoDoCliente }) {
  const roteador = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState(false);
  // A tela lê o pedido ao abrir (sem tempo real): "Atualizar" o relê e só avisa se algo mudou.
  const assinatura = `${pedido.status}|${pedido.historico.length}`;
  const [pedidaEm, setPedidaEm] = useState<string | null>(null);
  const [atualizado, setAtualizado] = useState(false);
  // O toque vale uma vez: ao anunciar a mudança, o pedido deixa de esperar (outro refresh não anuncia).
  if (pedidaEm !== null && pedidaEm !== assinatura) {
    setPedidaEm(null);
    setAtualizado(true);
  }
  const retirada = pedido.modo === "retirada";
  const endereco = pedido.enderecoDeEntrega;

  async function confirmar() {
    setPedidaEm(null);
    setConfirmando(true);
    setErro(false);
    try {
      const resultado = await confirmarPagamentoDoPedidoAction(pedido.id);
      if (resultado.tipo === "ok" || resultado.tipo === "recusado") roteador.refresh();
      else setErro(true);
    } catch {
      setErro(true);
    } finally {
      setConfirmando(false);
    }
  }

  return (
    <>
      <div className={`${CAIXA} flex items-center gap-3`}>
        <CalendarDays aria-hidden="true" className="size-7 shrink-0 text-primaria" />
        <div className="min-w-0 flex-1">
          <p className="font-bold">Pedido N° {pedido.numero}</p>
          <p className="text-sm text-texto-suave">{dataRecenteDoPedido(pedido.criadoEm)}</p>
        </div>
        <SeloDoStatus status={pedido.status} />
      </div>

      <div className="flex items-center justify-end gap-3 text-sm">
        <p role="status" className="text-texto-suave">
          {atualizado ? "Pedido atualizado" : null}
        </p>
        <button
          type="button"
          onClick={() => {
            setAtualizado(false);
            setPedidaEm(assinatura);
            roteador.refresh();
          }}
          className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 font-semibold text-primaria underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          Atualizar
        </button>
      </div>

      <EtapasDoPedido pedido={pedido} />

      <section aria-labelledby="titulo-itens" className={CAIXA}>
        <h2 id="titulo-itens" className="mb-3 flex items-center gap-2 text-lg font-bold">
          <Package aria-hidden="true" className="size-6 text-primaria" />
          Itens do pedido
        </h2>
        <ul className="flex flex-col gap-2">
          {pedido.itens.map((item) => (
            <li
              key={item.cervejaId}
              className="flex items-center gap-3 rounded-xl border border-primaria/50 px-3 py-2"
            >
              {item.imagemUrl ? (
                <span className="relative h-12 w-7 shrink-0">
                  <Image
                    src={item.imagemUrl}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-contain object-bottom"
                  />
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{item.nome}</span>
                <span className="text-sm text-texto-suave">
                  {item.volumeMl ? `${item.volumeMl} ml • ` : ""}
                  {item.quantidade} un
                </span>
              </span>
              <span className="font-bold">
                {formatPriceBRL(item.precoCentavos * item.quantidade)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-valores" className={`${CAIXA} flex gap-3`}>
        <Receipt aria-hidden="true" className="size-8 shrink-0 text-primaria" />
        <h2 id="titulo-valores" className="sr-only">
          Valores do pedido
        </h2>
        <dl className="grid flex-1 grid-cols-[1fr_auto] gap-y-1">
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
          <dt className="mt-1 border-t border-primaria/70 pt-1 font-bold">Total do pedido</dt>
          <dd className="mt-1 border-t border-primaria/70 pt-1 text-right text-lg font-bold text-primaria">
            {formatPriceBRL(pedido.totalCentavos)}
          </dd>
        </dl>
      </section>

      {pedido.status === "aguardando-pagamento" ? <AvisoDePortfolio /> : null}
      <div className="grid grid-cols-2 gap-3">
        <section aria-label="Forma de pagamento" className={`${CAIXA} flex gap-2 p-3 text-sm`}>
          <CreditCard aria-hidden="true" className="size-6 shrink-0 text-primaria" />
          <div>
            <h2 className="font-bold">Forma de pagamento</h2>
            <p>{FORMA[pedido.pagamento.tipo]}</p>
          </div>
        </section>
        <section aria-label="Endereço de entrega" className={`${CAIXA} flex gap-2 p-3 text-sm`}>
          <MapPin aria-hidden="true" className="size-6 shrink-0 text-primaria" />
          <div className="min-w-0">
            <h2 className="font-bold">Endereço de entrega</h2>
            {retirada || !endereco ? (
              <p>Retirada</p>
            ) : (
              <p>
                {endereco.rua}, {endereco.numero}
                {endereco.complemento ? ` – ${endereco.complemento}` : ""}
                <br />
                {endereco.bairro} – {endereco.cidade}/{endereco.uf}
              </p>
            )}
          </div>
        </section>
      </div>

      {erro ? (
        <p role="alert" className="text-center text-sm text-erro">
          Não foi possível confirmar o pagamento. Tente de novo.
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/conta/pedidos"
          className={buttonVariants({ variant: "outline", className: "gap-2" })}
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
          Voltar aos pedidos
        </Link>
        {pedido.status === "aguardando-pagamento" ? (
          <Button
            variant="primary"
            loading={confirmando}
            onClick={confirmar}
            iconLeft={<CreditCard aria-hidden="true" className="size-5" />}
          >
            Confirmar pagamento
          </Button>
        ) : null}
        {pedido.status === "entregue" || pedido.status === "cancelado" ? (
          <BotaoComprarNovamente
            itens={pedido.itens.map((i) => ({ cervejaId: i.cervejaId, quantidade: i.quantidade }))}
          />
        ) : null}
      </div>
    </>
  );
}
