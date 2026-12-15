import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { PRIVACIDADE_ATUALIZADA_EM, PRIVACIDADE } from "@/content/legal";
import { metadadosDaPagina } from "@/lib/metadados";

export const metadata: Metadata = metadadosDaPagina({
  titulo: "Política de Privacidade",
  descricao: "A Política de Privacidade do projeto de portfólio Leguelé Beer.",
  caminho: "/privacidade",
});

export default function Privacidade() {
  return (
    <LegalPage
      apoio="Entenda quais dados coletamos e para que os usamos."
      icone={<ShieldCheck aria-hidden="true" className="size-12" />}
      titulo="Política de Privacidade"
      atualizadoEm={PRIVACIDADE_ATUALIZADA_EM}
      secoes={PRIVACIDADE}
    />
  );
}
