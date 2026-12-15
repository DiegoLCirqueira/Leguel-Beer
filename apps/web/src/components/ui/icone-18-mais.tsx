/** Selo circular "18+" (ícone do botão "Sim, tenho 18+"); decorativo. */
export function Icone18Mais({ className = "size-9" }: { className?: string }) {
  return (
    <svg aria-hidden="true" data-icone="18-mais" viewBox="0 0 40 40" className={className}>
      <circle
        cx="20"
        cy="20"
        r="17"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeDasharray="88 19"
        strokeLinecap="round"
      />
      <text
        x="20"
        y="25"
        textAnchor="middle"
        fontSize="14"
        fontWeight="800"
        fill="currentColor"
        fontFamily="sans-serif"
      >
        18+
      </text>
    </svg>
  );
}
