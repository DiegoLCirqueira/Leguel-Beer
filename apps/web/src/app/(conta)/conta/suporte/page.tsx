import { Mail } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FioComLupulo, TituloComFaiscas } from "@/components/ui";
import { EMAIL_DE_CONTATO } from "@/content/contato";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Suporte | Leguelé Beer",
  robots: { index: false },
};

/** Suporte: só o e-mail de contato; o link não leva dado da conta nem do pedido. */
export default async function Suporte() {
  if (!(await lerTokenDeAcesso())) redirect("/entrar?retorno=%2Fconta%2Fsuporte");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col items-center gap-3 text-center">
        <TituloComFaiscas>Suporte</TituloComFaiscas>
        <FioComLupulo />
      </header>
      <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-primaria/80 bg-superficie/60 p-5 text-center">
        <p>Precisa de ajuda com a sua conta ou com um pedido? Escreva para a gente.</p>
        <a
          href={`mailto:${EMAIL_DE_CONTATO}`}
          className="inline-flex min-h-11 max-w-full items-center gap-2 break-all font-semibold text-primaria underline underline-offset-2"
        >
          <Mail aria-hidden="true" className="size-5 shrink-0" />
          {EMAIL_DE_CONTATO}
        </a>
      </div>
    </main>
  );
}
