import { Refrigerator } from "lucide-react";
import Link from "next/link";

/**
 * Link da Geladeira com o contador de itens (alvo de 44 px), comum aos cabeçalhos da loja e do produto.
 * Sem `count` (ainda não leu a cópia local) ou com a Geladeira vazia não mostra o número.
 */
export function LinkGeladeira({ count }: { count?: number }) {
  const nome =
    count === undefined
      ? "Geladeira"
      : count === 0
        ? "Geladeira, vazia"
        : `${count} ${count === 1 ? "cerveja" : "cervejas"} na Geladeira`;
  return (
    <Link
      href="/geladeira"
      aria-label={nome}
      className="relative flex size-11 items-center justify-center rounded-full text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
    >
      <Refrigerator aria-hidden="true" className="size-7" />
      {count === undefined || count === 0 ? null : (
        <span
          aria-hidden="true"
          className="absolute right-0 top-0 flex min-w-5 items-center justify-center rounded-full bg-primaria px-1 text-xs font-bold leading-5 text-texto-na-primaria"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
