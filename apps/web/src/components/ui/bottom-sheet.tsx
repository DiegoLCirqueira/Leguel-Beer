"use client";

import type { ReactNode } from "react";
import { useEffect, useId, useRef } from "react";

export type BottomSheetProps = {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
  /** Fica fixo embaixo do painel; o conteúdo rola por dentro quando a tela é baixa. */
  rodape?: ReactNode;
  /** Onde o foco entra ao abrir: no primeiro item (padrão) ou no título do diálogo. */
  focoInicial?: "primeiro" | "titulo";
};

const FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const focaveis = (raiz: HTMLElement | null) =>
  Array.from(raiz?.querySelectorAll<HTMLElement>(FOCAVEIS) ?? []);

/** Painel que sobe da base da tela: diálogo modal que fecha com Esc e ao tocar no fundo. */
export function BottomSheet({
  aberto,
  aoFechar,
  titulo,
  children,
  rodape,
  focoInicial = "primeiro",
}: BottomSheetProps) {
  const idTitulo = useId();
  const fechar = useRef(aoFechar);
  useEffect(() => {
    fechar.current = aoFechar;
  });

  const painel = useRef<HTMLDivElement>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const comecouNoFundo = useRef(false);

  // Ao abrir: trava a rolagem da página e leva o foco para dentro; ao fechar, devolve os dois.
  useEffect(() => {
    if (!aberto) return;
    const anterior = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const inicial = focoInicial === "titulo" ? tituloRef.current : focaveis(painel.current)[0];
    (inicial ?? painel.current)?.focus();
    return () => {
      document.body.style.overflow = overflowAnterior;
      anterior?.focus();
    };
  }, [aberto, focoInicial]);

  useEffect(() => {
    if (!aberto) return;
    function aoApertar(evento: KeyboardEvent) {
      if (evento.key === "Escape") fechar.current();
      if (evento.key !== "Tab") return;
      const itens = focaveis(painel.current);
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      if (!primeiro || !ultimo) return;
      // Foco no painel, no título ou fora dos itens: o Tab entra pelo primeiro ou pelo último item.
      const atual = document.activeElement as HTMLElement | null;
      const emUmItem = atual !== null && itens.includes(atual);
      if (evento.shiftKey && (!emUmItem || atual === primeiro)) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && (!emUmItem || atual === ultimo)) {
        evento.preventDefault();
        primeiro.focus();
      }
    }
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, [aberto]);

  if (!aberto) return null;

  return (
    <div
      data-testid="fundo-do-sheet"
      onPointerDown={(evento) => {
        comecouNoFundo.current = evento.target === evento.currentTarget;
      }}
      onClick={(evento) => {
        // Só fecha se o toque começou no fundo: arrastar de dentro do painel até o fundo não conta.
        if (evento.target === evento.currentTarget && comecouNoFundo.current) aoFechar();
        comecouNoFundo.current = false;
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-veu"
    >
      <div
        ref={painel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className="flex max-h-[calc(100dvh-0.5rem)] outline-none w-full max-w-md flex-col rounded-t-3xl border border-b-0 border-primaria/60 bg-fundo text-texto"
      >
        <div aria-hidden="true" className="mx-auto mt-2 h-1 w-12 rounded-full bg-texto/70" />
        <h2
          id={idTitulo}
          ref={tituloRef}
          tabIndex={-1}
          className="px-5 pb-3 pt-3 text-xl font-semibold outline-none"
        >
          {titulo}
        </h2>
        <div data-area-rolavel="" className="min-h-0 flex-1 overflow-y-auto px-5">
          {children}
        </div>
        {rodape ? (
          <div className="border-t border-borda px-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] pt-3">
            {rodape}
          </div>
        ) : null}
      </div>
    </div>
  );
}
