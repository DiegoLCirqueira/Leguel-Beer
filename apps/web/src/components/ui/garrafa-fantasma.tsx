"use client";

import { CONTORNO_DA_GARRAFA } from "./imagem-da-garrafa";

/** Posição livre da prateleira: só o desenho (silhueta tracejada com "+"); quem abre a lista é o botão da prateleira. */
export function GarrafaFantasma() {
  return (
    <div data-fantasma="" aria-hidden="true" className="group absolute inset-0">
      <svg
        viewBox="0 0 33 92"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        className="size-full"
      >
        <path
          d={CONTORNO_DA_GARRAFA}
          stroke="var(--color-texto-suave)"
          strokeWidth="1.2"
          strokeDasharray="4 3"
          className="fill-fantasma"
        />
        <circle
          cx="16.5"
          cy="62"
          r="9"
          fill="var(--color-fundo)"
          stroke="var(--color-primaria)"
          strokeWidth="1.2"
        />
        <path
          d="M16.5 56.5v11M11 62h11"
          stroke="var(--color-primaria)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
