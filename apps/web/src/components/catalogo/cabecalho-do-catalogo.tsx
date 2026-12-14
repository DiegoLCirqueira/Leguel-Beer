import { Hop } from "lucide-react";

/** Faíscas (três traços) de cada lado do título; `espelho` vira o desenho para o lado direito. */
function Faiscas({ espelho = false }: { espelho?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`size-5 shrink-0 text-primaria min-[360px]:size-6 ${espelho ? "-scale-x-100" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M3 5l6 3M2 12h7M3 19l6-3" />
    </svg>
  );
}

/** Título "Nosso Catálogo" em script, texto de apoio e o fio com o lúpulo no meio (design do Diego). */
export function CabecalhoDoCatalogo() {
  return (
    <header className="flex flex-col items-center gap-2 text-center">
      <h1 className="flex items-center gap-2 font-titulo text-4xl leading-tight text-texto min-[360px]:text-5xl">
        <Faiscas />
        <span>
          Nosso <span className="text-primaria">Catálogo</span>
        </span>
        <Faiscas espelho />
      </h1>
      <p className="text-sm text-texto min-[360px]:text-base">
        Cervejas artesanais, para todos os gostos.
      </p>
      <div aria-hidden="true" className="flex w-full items-center gap-3">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-primaria/70" />
        <Hop className="size-6 text-primaria" />
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-primaria/70" />
      </div>
    </header>
  );
}
