/** Aviso "18+" do cadastro: selo com o escudo e a lei que proíbe vender bebida alcoólica a menores. */
export function AvisoMaioridade() {
  return (
    <div
      role="note"
      className="flex items-center gap-4 rounded-2xl border border-primaria/50 bg-superficie/70 px-4 py-3"
    >
      <svg aria-hidden="true" viewBox="0 0 48 56" className="size-12 shrink-0 text-primaria">
        <path
          d="M24 3 6 9v17c0 12 8 21 18 25 10-4 18-13 18-25V9z"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <text
          x="24"
          y="33"
          textAnchor="middle"
          fontSize="16"
          fontWeight="800"
          fill="currentColor"
          fontFamily="sans-serif"
        >
          18+
        </text>
      </svg>
      <div className="flex flex-col gap-0.5">
        <p className="font-bold text-primaria">É necessário ser maior de 18 anos.</p>
        <p className="text-sm text-texto">
          A venda de bebidas alcoólicas é proibida para menores de 18 anos (Lei nº 13.106/2015).
        </p>
      </div>
    </div>
  );
}
