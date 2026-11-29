"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { cliqueSimples, destinoNoNavegador } from "@/lib/destino-no-navegador";
import { ESTILO_BOTAO_VOLTAR } from "./estilo-botao-voltar";
import { FolhagensDoTopo, LogoCentral } from "./marca-do-cabecalho";

type Props = { voltarHref?: string };

const semAssinatura = () => () => {};

/** Cabeçalho da página de produto: Voltar à esquerda e o logo no centro (44 px); a Geladeira fica na barra de abas. */
export function ProdutoHeader({ voltarHref = "/catalogo" }: Props) {
  // O destino depende do navegador (referrer, história e entrada de navegação): no servidor vale a reserva.
  const destino = useSyncExternalStore(
    semAssinatura,
    () => destinoNoNavegador(voltarHref),
    () => voltarHref,
  );
  return (
    <header className="relative grid h-[70px] grid-cols-[2.75rem_1fr_2.75rem] items-center px-4 pt-2">
      <FolhagensDoTopo />
      <Link
        href={destino === "voltar" ? voltarHref : destino}
        aria-label="Voltar"
        className={ESTILO_BOTAO_VOLTAR}
        onClick={(evento) => {
          // Veio de outra página do site e há para onde voltar: volta pelo histórico (sem gravar nada).
          if (destino !== "voltar" || !cliqueSimples(evento)) return;
          evento.preventDefault();
          window.history.back();
        }}
      >
        <ChevronLeft aria-hidden="true" className="size-6" />
      </Link>
      <div className="relative flex justify-center">
        <LogoCentral />
      </div>
      <div aria-hidden="true" />
    </header>
  );
}
