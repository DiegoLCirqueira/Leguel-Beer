"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button, PaginaDeErro } from "@/components/ui";
import "./globals.css";

/** Último recurso: o layout raiz caiu, então esta página traz o próprio html e body. */
export default function ErroGlobal({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body>
        <PaginaDeErro
          icone={TriangleAlert}
          titulo="Algo deu errado"
          texto="Não foi possível carregar o site agora. Tente de novo em instantes."
          acao={<Button onClick={reset}>Tentar de novo</Button>}
        />
      </body>
    </html>
  );
}
