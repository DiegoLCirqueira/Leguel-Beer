"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button, PaginaDeErro } from "@/components/ui";
import { useFocoNoTitulo } from "@/components/ui/use-foco-no-titulo";
import "./globals.css";

/** Último recurso: o layout raiz caiu, então esta página traz o próprio html e body. */
export default function ErroGlobal({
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
    <html lang="pt-BR">
      <body>
        <PaginaDeErro
          icone={TriangleAlert}
          tituloRef={tituloRef}
          focarTitulo
          titulo="Algo deu errado"
          texto="Não foi possível carregar o site agora. Tente de novo em instantes."
          acao={<Button onClick={reset}>Tentar de novo</Button>}
        />
      </body>
    </html>
  );
}
