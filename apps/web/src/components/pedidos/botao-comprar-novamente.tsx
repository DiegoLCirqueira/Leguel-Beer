"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { buscarDisponiveisAction } from "@/app/(loja)/conta/pedidos/[id]/actions";
import { useGeladeira } from "@/components/geladeira/geladeira-provider";
import { Button, Toast } from "@/components/ui";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";
import { planejarRecompra, type ItemParaRecomprar } from "@/lib/pedidos/recompra";

type Aviso = { toque: number; mensagem: string; desfazer: () => void };

const MENSAGEM_ERRO = "Não foi possível comprar novamente agora.";
const itens = (n: number) => `${n} ${n === 1 ? "item" : "itens"}`;

/** "Comprar novamente": soma à Geladeira o que ainda há dos itens do pedido, ao preço de hoje. */
export function BotaoComprarNovamente({ itens: doPedido }: { itens: ItemParaRecomprar[] }) {
  const { estado, adicionarVarias, reverterAdicoes } = useGeladeira();
  const [ocupado, setOcupado] = useState(false);
  // `aviso`: resultado normal (role=status); `erro`: a recompra falhou (role=alert, só no texto).
  const [texto, setTexto] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [toques, setToques] = useState(0);

  async function comprarNovamente() {
    setOcupado(true);
    setTexto([]);
    setErro(null);
    setAviso(null);
    try {
      const catalogo = await buscarDisponiveisAction();
      if (catalogo.tipo === "limite") {
        setErro(MENSAGEM_DE_LIMITE);
        return;
      }
      if (catalogo.tipo === "erro") {
        setErro(MENSAGEM_ERRO);
        return;
      }
      const plano = planejarRecompra(doPedido, catalogo.cervejas, estado);
      if (plano.adicionar.length === 0) {
        setTexto(["Nenhum item deste pedido está disponível agora."]);
        return;
      }
      const { feitos, geracao } = adicionarVarias(plano.adicionar);
      if (feitos.length === 0) {
        // O plano achou espaço, mas a Geladeira recusou tudo (50 itens, por exemplo): nada foi adicionado.
        setTexto(["Não coube nenhum item na geladeira."]);
        return;
      }
      setToques(toques + 1);
      setAviso({
        toque: toques + 1,
        mensagem: `${itens(feitos.length)} ${feitos.length === 1 ? "foi" : "foram"} para a geladeira`,
        desfazer: () => reverterAdicoes(feitos, geracao),
      });
      const avisos: string[] = [];
      if (plano.indisponiveis > 0) {
        const n = plano.indisponiveis;
        avisos.push(
          `${itens(n)} ${n === 1 ? "não está disponível" : "não estão disponíveis"} agora`,
        );
      }
      if (plano.reduzidos > 0) {
        const n = plano.reduzidos;
        avisos.push(`${itens(n)} ${n === 1 ? "ficou" : "ficaram"} com quantidade menor (estoque)`);
      }
      setTexto(avisos);
    } catch {
      setErro(MENSAGEM_ERRO);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-col items-stretch gap-2">
      <Button
        variant="primary"
        loading={ocupado}
        onClick={comprarNovamente}
        iconLeft={<RotateCcw aria-hidden="true" className="size-5" />}
      >
        Comprar novamente
      </Button>
      <p role="status" className="text-center text-sm text-texto-suave">
        {texto.map((linha) => (
          <span key={linha} className="block">
            {linha}
          </span>
        ))}
      </p>
      {erro ? (
        <p role="alert" className="text-center text-sm text-texto">
          {erro}
        </p>
      ) : null}
      {aviso ? (
        <Toast
          key={aviso.toque}
          mensagem={aviso.mensagem}
          acao={{ rotulo: "Desfazer", aoAcionar: aviso.desfazer }}
          aoFechar={() => setAviso(null)}
        />
      ) : null}
    </div>
  );
}
