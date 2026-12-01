import type { ReactNode } from "react";

function Faiscas({ espelhado = false }: { espelhado?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 28"
      className={`h-7 w-7 shrink-0 text-primaria ${espelhado ? "-scale-x-100" : ""}`}
    >
      <g stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M24 5 11 9" />
        <path d="M26 14 9 15" />
        <path d="M24 23 11 20" />
      </g>
    </svg>
  );
}

/** Título em script com faíscas dos dois lados (desenho das telas de acesso novas). */
export function TituloComFaiscas({ children }: { children: ReactNode }) {
  return (
    <h1 className="flex items-center justify-center gap-2 text-center font-titulo text-4xl leading-tight text-texto">
      <Faiscas />
      <span>{children}</span>
      <Faiscas espelhado />
    </h1>
  );
}
