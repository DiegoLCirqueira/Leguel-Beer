"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import { buttonVariants } from "@/components/ui/button";

type Props = {
  estado: { tipo: "carregando" } | { tipo: "erro" } | { tipo: "pronto"; temSenha: boolean };
  tentarNovamente: () => void;
  children: ReactNode;
};

export function SegurancaSenha({ estado, tentarNovamente, children }: Props) {
  if (estado.tipo === "carregando") {
    return <p role="status" className="text-sm text-texto">Carregando</p>;
  }

  if (estado.tipo === "erro") {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="text-sm text-erro">Não foi possível carregar. Tente de novo.</p>
        <Button variant="outline" onClick={tentarNovamente}>Tentar novamente</Button>
      </div>
    );
  }

  if (estado.temSenha) return children;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-texto">Você entra com o Google.</p>
      <Link href="/recuperar-senha" className={buttonVariants({ variant: "outline" })}>
        Criar uma senha
      </Link>
    </div>
  );
}
