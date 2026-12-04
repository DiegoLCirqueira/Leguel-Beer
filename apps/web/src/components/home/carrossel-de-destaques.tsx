"use client";

import type { CervejaCard } from "@leguele/shared";
import { useRef, useState, type PointerEvent } from "react";
import { useAdicionarComToast } from "@/components/geladeira/use-adicionar-com-toast";
import { CardDestaque } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Arrasto de mouse menor que isto ainda é um clique. */
const LIMITE_DO_ARRASTO_PX = 6;

type Arrasto = { inicioX: number; inicioRolagem: number; moveu: boolean };

/**
 * Carrossel de destaques: 2 cards por vez com rolagem por encaixe (dedo e roda do mouse), arrasto com
 * o mouse, e um ponto clicável por par de cards que também acompanha a rolagem.
 */
export function CarrosselDeDestaques({ itens }: { itens: CervejaCard[] }) {
  const { adicionarComToast, toast } = useAdicionarComToast();
  const lista = useRef<HTMLUListElement>(null);
  const arrasto = useRef<Arrasto | null>(null);
  const suprimirClique = useRef(false);
  const [pagina, setPagina] = useState(0);
  const [arrastando, setArrastando] = useState(false);
  const paginas = Math.ceil(itens.length / 2);

  const irParaPagina = (indice: number) => {
    const el = lista.current;
    if (!el) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: indice * el.clientWidth, behavior: reduzido ? "auto" : "smooth" });
  };

  const comecar = (evento: PointerEvent<HTMLUListElement>) => {
    // Toque e caneta já rolam sozinhos pelo navegador; o arrasto é só para o mouse.
    if (evento.pointerType !== "mouse" || evento.button !== 0) return;
    arrasto.current = {
      inicioX: evento.clientX,
      inicioRolagem: evento.currentTarget.scrollLeft,
      moveu: false,
    };
  };

  const mover = (evento: PointerEvent<HTMLUListElement>) => {
    const atual = arrasto.current;
    if (!atual) return;
    // Botão já solto (o fim do arrasto se perdeu): encerra em vez de seguir o mouse sem botão.
    if (evento.buttons === 0) return terminar(evento);
    const deslocamento = evento.clientX - atual.inicioX;
    if (!atual.moveu && Math.abs(deslocamento) < LIMITE_DO_ARRASTO_PX) return;
    if (!atual.moveu) {
      atual.moveu = true;
      setArrastando(true);
      // Só aqui: capturar já no pointerdown mandaria o clique simples para a lista, não para o card.
      // Com o ponteiro capturado, o pointerup chega mesmo se o botão for solto fora da lista.
      if ("setPointerCapture" in evento.currentTarget) {
        evento.currentTarget.setPointerCapture(evento.pointerId);
      }
    }
    evento.currentTarget.scrollLeft = atual.inicioRolagem - deslocamento;
  };

  function terminar(evento: PointerEvent<HTMLUListElement>) {
    const atual = arrasto.current;
    arrasto.current = null;
    if (!atual?.moveu) return;
    setArrastando(false);
    // O clique que vem logo depois do arrasto não pode abrir o card sobre o qual o mouse parou.
    suprimirClique.current = true;
    setTimeout(() => {
      suprimirClique.current = false;
    }, 0);
    const el = evento.currentTarget;
    irParaPagina(Math.max(0, Math.min(paginas - 1, Math.round(el.scrollLeft / el.clientWidth))));
  }

  return (
    <>
      <ul
        ref={lista}
        className={cn(
          "flex min-h-[12rem] w-full flex-1 gap-3 overflow-x-auto [scrollbar-width:none] select-none",
          arrastando ? "cursor-grabbing" : "cursor-grab snap-x snap-mandatory",
        )}
        onScroll={(evento) => {
          const el = evento.currentTarget;
          setPagina(Math.round(el.scrollLeft / el.clientWidth));
        }}
        onPointerDown={comecar}
        onPointerMove={mover}
        onPointerUp={terminar}
        onPointerCancel={terminar}
        onDragStart={(evento) => evento.preventDefault()}
        onClickCapture={(evento) => {
          if (!suprimirClique.current) return;
          evento.preventDefault();
          evento.stopPropagation();
        }}
      >
        {itens.map((cerveja, indice) => (
          // Só o 1º card de cada par encaixa: a rolagem para de par em par, como os pontos.
          <li
            key={cerveja.id}
            className={`w-[calc(50%-6px)] shrink-0 ${indice % 2 === 0 ? "snap-start" : ""}`}
          >
            <CardDestaque
              className="h-full"
              cerveja={cerveja}
              aoAdicionar={() => adicionarComToast(cerveja)}
            />
          </li>
        ))}
      </ul>
      {paginas > 1 ? (
        <div className="flex justify-center">
          {Array.from({ length: paginas }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Destaques, página ${i + 1} de ${paginas}`}
              aria-current={i === pagina ? "true" : undefined}
              onClick={() => irParaPagina(i)}
              className="group -my-1 flex h-6 w-6 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primaria"
            >
              <span
                data-ponto=""
                data-ativo={i === pagina ? "true" : "false"}
                className={
                  i === pagina
                    ? "size-2.5 rounded-full bg-primaria transition-transform group-hover:scale-125"
                    : "size-2.5 rounded-full bg-borda transition-transform group-hover:scale-125"
                }
              />
            </button>
          ))}
        </div>
      ) : null}
      {toast}
    </>
  );
}
