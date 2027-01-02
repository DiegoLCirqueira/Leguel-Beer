import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormularioDeSenha } from "@/components/conta/formulario-de-senha";
import { FioComLupulo, TituloComFaiscas } from "@/components/ui";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { trocarSenhaAction } from "./actions";

export const metadata: Metadata = {
  title: "Segurança | Leguelé Beer",
  robots: { index: false },
};

export default async function Seguranca() {
  if (!(await lerTokenDeAcesso())) redirect("/entrar?retorno=%2Fconta%2Fseguranca");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col items-center gap-3 text-center">
        <TituloComFaiscas>Segurança</TituloComFaiscas>
        <p>Troque a sua senha.</p>
        <FioComLupulo />
      </header>
      <FormularioDeSenha trocar={trocarSenhaAction} />
    </main>
  );
}
