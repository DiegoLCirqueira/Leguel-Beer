import { FileText } from "lucide-react";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { TERMOS_ATUALIZADO_EM, TERMOS } from "@/content/legal";

export const metadata: Metadata = {
  title: "Termos de Uso | Leguelé Beer",
};

export default function Termos() {
  return (
    <LegalPage
      apoio="Confira nossos termos e condições de uso para continuar utilizando o app."
      icone={<FileText aria-hidden="true" className="size-12" />}
      titulo="Termos de Uso"
      atualizadoEm={TERMOS_ATUALIZADO_EM}
      secoes={TERMOS}
    />
  );
}
