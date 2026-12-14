"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Chip = { id: string; label: string; count?: number; icon?: ReactNode };

type CategoryChipsProps = {
  items: Chip[];
  value: string;
  onChange: (id: string) => void;
  /** "pilula": só texto, em pílula, uma linha sem rolagem (catálogo); o padrão é o chip com ícone ou contador. */
  variante?: "pilula";
};

export function CategoryChips({ items, value, onChange, variante }: CategoryChipsProps) {
  if (variante === "pilula") {
    return (
      <div className="flex gap-1.5">
        {items.map((item) => {
          const selected = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(item.id)}
              className={cn(
                "min-h-11 min-w-0 flex-1 rounded-full border border-primaria px-1 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria min-[360px]:px-2 min-[360px]:text-base",
                selected ? "bg-primaria font-semibold text-texto-na-primaria" : "text-texto",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div
      className={cn(
        "gap-2",
        // Sem contador (home): cinco chips iguais na largura, sem rolagem.
        items.every((item) => item.count === undefined)
          ? "grid grid-cols-5"
          : "flex flex-wrap min-[360px]:flex-nowrap min-[360px]:overflow-x-auto",
      )}
    >
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(item.id)}
            className={cn(
              "flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-campo border px-1 py-1.5 text-sm min-[360px]:px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria",
              selected
                ? "border-primaria bg-superficie-elevada text-primaria shadow-[0_0_12px_color-mix(in_oklab,var(--color-primaria)_45%,transparent)]"
                : "border-borda bg-superficie-elevada text-texto",
            )}
          >
            <span className="[&_svg]:size-5">{item.icon}</span>
            <span>{item.count === undefined ? item.label : `${item.label} (${item.count})`}</span>
          </button>
        );
      })}
    </div>
  );
}
