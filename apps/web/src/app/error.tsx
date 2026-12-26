"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button, PaginaDeErro } from "@/components/ui";
import { useFocoNoTitulo } from "@/components/ui/use-foco-no-titulo";

/** Falha inesperada ao montar uma página: o texto do erro fica no console, nunca na tela. */
export default function ErroDaPagina({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const tituloRef = useFocoNoTitulo();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PaginaDeErro
      icone={TriangleAlert}
      tituloRef={tituloRef}
      focarTitulo
      titulo="Algo deu errado"
      texto="Não foi possível carregar esta página agora. Tente de novo em instantes."
      acao={<Button onClick={reset}>Tentar de novo</Button>}
    />
  );
}
