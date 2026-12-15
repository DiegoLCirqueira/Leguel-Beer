"use client";

import type { StatusDoPedido } from "@leguele/shared";
import { MOTIVO_DO_CANCELAMENTO_MAXIMO } from "@leguele/shared";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { avancarPedidoAction, cancelarPedidoAction } from "@/app/admin/pedidos/actions";
import { Button } from "@/components/ui";

const PROXIMA: Partial<Record<StatusDoPedido, { acao: string; rotulo: string }>> = {
  "aguardando-pagamento": { acao: "confirmar-pagamento", rotulo: "Confirmar pagamento" },
  pago: { acao: "iniciar-preparo", rotulo: "Iniciar preparo" },
  "em-preparo": { acao: "saiu-para-entrega", rotulo: "Saiu para entrega" },
  "saiu-para-entrega": { acao: "marcar-como-entregue", rotulo: "Marcar como entregue" },
};
const PODE_CANCELAR = new Set<StatusDoPedido>(["aguardando-pagamento", "pago", "em-preparo"]);

type Resultado = { tipo: string };

/** Ações do admin sobre o pedido: avançar o status e cancelar com motivo (com confirmação). */
export function AcoesDoPedidoAdmin({ id, status }: { id: string; status: StatusDoPedido }) {
  const roteador = useRouter();
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [erroMotivo, setErroMotivo] = useState("");
  // Trava síncrona: dois toques no mesmo tick leem o estado antigo, então só o ref os barra.
  const emEnvio = useRef(false);

  async function executar(chamar: () => Promise<Resultado>) {
    if (emEnvio.current) return;
    emEnvio.current = true;
    setEnviando(true);
    setAviso("");
    try {
      const r = await chamar();
      if (r.tipo === "ok") {
        setCancelando(false);
        roteador.refresh();
      } else if (r.tipo === "conflito") {
        setAviso("O pedido mudou. Atualizamos a tela.");
        setCancelando(false);
        roteador.refresh();
      } else if (r.tipo === "limite") {
        setAviso("Muitas alterações seguidas. Aguarde um minuto e tente de novo.");
      } else {
        setAviso("Não foi possível concluir a ação. Tente de novo.");
      }
    } catch {
      setAviso("Não foi possível concluir a ação. Tente de novo.");
    } finally {
      emEnvio.current = false;
      setEnviando(false);
    }
  }

  function confirmarCancelamento() {
    const texto = motivo.trim();
    if (!texto) {
      setErroMotivo("Informe o motivo do cancelamento.");
      return;
    }
    setErroMotivo("");
    void executar(() => cancelarPedidoAction(id, texto));
  }

  const proxima = PROXIMA[status];
  const podeCancelar = PODE_CANCELAR.has(status);
  if (!proxima && !podeCancelar) return null;

  return (
    <div className="flex flex-col gap-3">
      {aviso ? (
        <p role="alert" className="text-sm text-erro">
          {aviso}
        </p>
      ) : null}
      {cancelando ? (
        <div className="flex flex-col gap-2 rounded-2xl border-2 border-erro/70 bg-erro/10 p-3">
          <label htmlFor="motivo-do-cancelamento" className="text-sm font-semibold">
            Motivo do cancelamento
          </label>
          <input
            id="motivo-do-cancelamento"
            maxLength={MOTIVO_DO_CANCELAMENTO_MAXIMO}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            autoComplete="off"
            className="min-h-11 w-full rounded-xl border-2 border-borda bg-fundo/60 px-3 text-texto outline-none focus-visible:border-primaria"
          />
          <p className="text-xs text-texto-suave">
            Interno: o cliente vê só &ldquo;Cancelado&rdquo;. As unidades voltam ao estoque.
          </p>
          {erroMotivo ? <p className="text-sm text-erro">{erroMotivo}</p> : null}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setCancelando(false)} disabled={enviando}>
              Voltar
            </Button>
            <Button onClick={confirmarCancelamento} disabled={enviando}>
              Confirmar cancelamento
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-2">
          {proxima ? (
            <Button
              disabled={enviando}
              onClick={() => void executar(() => avancarPedidoAction(id, proxima.acao))}
            >
              {proxima.rotulo}
            </Button>
          ) : null}
          {podeCancelar ? (
            <Button variant="outline" disabled={enviando} onClick={() => setCancelando(true)}>
              Cancelar pedido
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
