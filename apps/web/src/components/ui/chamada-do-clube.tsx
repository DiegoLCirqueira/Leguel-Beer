import { Crown } from "lucide-react";

/** Anúncio do Clube do Leguelé: só texto, sem link nem promessa; some onde a home não tem folga. */
export function ChamadaDoClube() {
  return (
    <p className="flex h-8 w-full shrink-0 items-center justify-center gap-2 rounded-full border border-primaria/30 bg-superficie/80 px-3 text-sm text-texto [@media(max-height:879px)]:hidden">
      <Crown aria-hidden="true" className="size-4 shrink-0 text-primaria" />
      <span className="font-semibold">Clube do Leguelé</span>
      <span className="rounded-full border border-primaria px-2 text-xs leading-5 text-primaria">
        Em breve
      </span>
    </p>
  );
}
