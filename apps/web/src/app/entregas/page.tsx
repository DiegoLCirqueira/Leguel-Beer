import { Truck } from "lucide-react";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { ENTREGAS_ATUALIZADO_EM, ENTREGAS } from "@/content/legal";
import { DESCRICAO_DO_SITE, metadadosDaPagina } from "@/lib/metadados";

export const metadata: Metadata = metadadosDaPagina({
  titulo: "Entregas",
  descricao: DESCRICAO_DO_SITE,
  caminho: "/entregas",
});

export default function Entregas() {
  return (
    <LegalPage
      apoio="Veja a área de entrega, o frete e como a entrega funcionaria."
      icone={<Truck aria-hidden="true" className="size-12" />}
      titulo="Entregas"
      atualizadoEm={ENTREGAS_ATUALIZADO_EM}
      secoes={ENTREGAS}
      semRodape
    />
  );
}
