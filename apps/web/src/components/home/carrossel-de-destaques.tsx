"use client";

import type { CervejaCard } from "@leguele/shared";
import { useState } from "react";
import { useAdicionarComToast } from "@/components/geladeira/use-adicionar-com-toast";
import { CardDestaque } from "@/components/ui";

/** Carrossel de destaques: 2 cards por vez com rolagem por encaixe e um ponto por par de cards. */
export function CarrosselDeDestaques({ itens }: { itens: CervejaCard[] }) {
  const { adicionarComToast, toast } = useAdicionarComToast();
  const [pagina, setPagina] = useState(0);
  const paginas = Math.ceil(itens.length / 2);

  return (
    <>
      <ul
        className="flex w-full snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none]"
        onScroll={(evento) => {
          const lista = evento.currentTarget;
          setPagina(Math.round(lista.scrollLeft / lista.clientWidth));
        }}
      >
        {itens.map((cerveja) => (
          <li key={cerveja.id} className="w-[calc(50%-6px)] shrink-0 snap-start">
            <CardDestaque cerveja={cerveja} aoAdicionar={() => adicionarComToast(cerveja)} />
          </li>
        ))}
      </ul>
      {paginas > 1 ? (
        <div aria-hidden="true" className="flex justify-center gap-2">
          {Array.from({ length: paginas }, (_, i) => (
            <span
              key={i}
              data-ponto=""
              data-ativo={i === pagina ? "true" : "false"}
              className={
                i === pagina ? "size-2 rounded-full bg-primaria" : "size-2 rounded-full bg-borda"
              }
            />
          ))}
        </div>
      ) : null}
      {toast}
    </>
  );
}
