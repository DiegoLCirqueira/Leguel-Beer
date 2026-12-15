import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import { PaginaDeErro } from "@/components/ui";

export const metadata: Metadata = {
  title: "Página não encontrada | Leguelé Beer",
  robots: { index: false },
};

/** 404 de qualquer rota que não existe: mensagem neutra e a saída para o início. */
export default function NaoEncontrada() {
  return (
    <PaginaDeErro
      icone={SearchX}
      titulo="Página não encontrada"
      texto="Não encontramos o que você procurou. Volte ao início e continue de onde parou."
    />
  );
}
