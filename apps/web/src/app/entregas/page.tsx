import { Truck } from "lucide-react";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { ENTREGAS_ATUALIZADO_EM, ENTREGAS } from "@/content/legal";

export const metadata: Metadata = {
  title: "Entregas | Leguelé Beer",
};

export default function Entregas() {
  return (
    <LegalPage
      apoio="Saiba onde entregamos, prazos, valores e como funciona a entrega da sua cerveja."
      icone={<Truck aria-hidden="true" className="size-12" />}
      titulo="Entregas"
      atualizadoEm={ENTREGAS_ATUALIZADO_EM}
      secoes={ENTREGAS}
      semRodape
    />
  );
}
