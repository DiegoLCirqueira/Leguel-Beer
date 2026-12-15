export type NivelDeAmargor = "baixo" | "medio" | "alto";

/** Até 25 IBU é baixo; de 26 a 45, médio; 46 ou mais, alto. Sem IBU, não há nível. */
export function nivelDeAmargor(ibu: number | null | undefined): NivelDeAmargor | null {
  if (ibu === null || ibu === undefined || !Number.isFinite(ibu)) return null;
  if (ibu <= 25) return "baixo";
  if (ibu <= 45) return "medio";
  return "alto";
}

const ROTULOS: Record<NivelDeAmargor, string> = { baixo: "Baixo", medio: "Médio", alto: "Alto" };

export const rotuloDoAmargor = (nivel: NivelDeAmargor): string => ROTULOS[nivel];
