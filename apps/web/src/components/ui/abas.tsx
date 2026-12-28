"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Aba = { id: string; rotulo: string; conteudo: ReactNode };

/** Abas no padrão do WAI-ARIA: seta, Home e End escolhem a aba; só a escolhida entra no Tab. */
export function Abas({ rotulo, itens }: { rotulo: string; itens: Aba[] }) {
  const prefixo = useId();
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);
  const [indice, setIndice] = useState(0);

  const irPara = (novo: number) => {
    const alvo = (novo + itens.length) % itens.length;
    setIndice(alvo);
    botoes.current[alvo]?.focus();
  };
  const aoTeclar = (evento: KeyboardEvent) => {
    // Alt ou Cmd + seta é voltar e avançar no navegador: com modificador, a tecla não é das abas.
    if (evento.altKey || evento.metaKey || evento.ctrlKey || evento.shiftKey) return;
    const destino = {
      ArrowLeft: indice - 1,
      ArrowRight: indice + 1,
      Home: 0,
      End: itens.length - 1,
    }[evento.key];
    if (destino === undefined) return;
    evento.preventDefault();
    irPara(destino);
  };

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label={rotulo} className="flex border-b border-borda">
        {itens.map((item, i) => (
          <button
            key={item.id}
            ref={(botao) => {
              botoes.current[i] = botao;
            }}
            type="button"
            role="tab"
            id={`${prefixo}-aba-${item.id}`}
            aria-selected={i === indice}
            aria-controls={`${prefixo}-painel-${item.id}`}
            tabIndex={i === indice ? 0 : -1}
            onClick={() => setIndice(i)}
            onKeyDown={aoTeclar}
            className={cn(
              "-mb-px min-h-11 flex-auto border-b-2 px-1 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primaria",
              i === indice
                ? "border-primaria font-semibold text-primaria"
                : "border-transparent text-texto",
            )}
          >
            {item.rotulo}
          </button>
        ))}
      </div>
      {itens.map((item, i) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${prefixo}-painel-${item.id}`}
          aria-labelledby={`${prefixo}-aba-${item.id}`}
          hidden={i !== indice}
          tabIndex={0}
          className="rounded-3xl border border-borda bg-superficie/70 px-4 py-3 text-sm whitespace-pre-line break-words leading-snug text-texto-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
        >
          {item.conteudo}
        </div>
      ))}
    </div>
  );
}
