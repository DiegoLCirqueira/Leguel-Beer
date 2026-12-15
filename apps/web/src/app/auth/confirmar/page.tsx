import { Check } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TelaDeAcesso } from "@/components/auth/tela-de-acesso";
import { Button } from "@/components/ui";
import { confirmarContaAction } from "./actions";

export const metadata: Metadata = {
  title: "Confirmar conta | Leguelé Beer",
  robots: { index: false },
};

type Props = { searchParams: Promise<{ token_hash?: string; type?: string }> };

/**
 * Destino do link do e-mail de confirmação. Abrir o link (GET) só mostra o botão; quem gasta o
 * token e entra na conta é o POST da ação, para scanners de e-mail não consumirem o link.
 */
export default async function Confirmar({ searchParams }: Props) {
  const { token_hash: tokenHash, type } = await searchParams;
  if (!tokenHash || type !== "signup") redirect("/entrar?aviso=link-invalido");

  return (
    <TelaDeAcesso
      centralizado
      comFaiscas
      titulo={
        <>
          Confirmar <span className="text-primaria">e-mail</span>
        </>
      }
      subtitulo="Clique no botão abaixo para confirmar seu e-mail."
    >
      <form action={confirmarContaAction} className="w-full">
        <input type="hidden" name="token_hash" value={tokenHash} />
        <input type="hidden" name="type" value={type} />
        <Button type="submit" iconLeft={<Check aria-hidden="true" className="size-5" />}>
          Confirmar minha conta
        </Button>
      </form>
    </TelaDeAcesso>
  );
}
