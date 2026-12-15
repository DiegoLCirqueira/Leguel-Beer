import { FileText } from "lucide-react";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { TERMOS_ATUALIZADO_EM, TERMOS } from "@/content/legal";
import { metadadosDaPagina } from "@/lib/metadados";

export const metadata: Metadata = metadadosDaPagina({
  titulo: "Termos de Uso",
  descricao: "Os Termos de Uso do projeto de portfólio Leguelé Beer.",
  caminho: "/termos",
});

export default function Termos() {
  return (
    <LegalPage
      apoio="Confira os termos de uso deste site."
      icone={<FileText aria-hidden="true" className="size-12" />}
      titulo="Termos de Uso"
      atualizadoEm={TERMOS_ATUALIZADO_EM}
      secoes={TERMOS}
    />
  );
}
