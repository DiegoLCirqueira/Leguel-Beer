import type { Metadata } from "next";
import { RecuperarSenhaForm } from "@/components/auth/recuperar-senha-form";
import { TelaDeAcesso } from "@/components/auth/tela-de-acesso";
import { pedirRecuperacaoAction } from "./actions";

export const metadata: Metadata = {
  title: "Recuperar senha | Leguelé Beer",
  robots: { index: false },
};

export default function RecuperarSenha() {
  return (
    <TelaDeAcesso
      centralizado
      comFaiscas
      titulo={
        <>
          Recuperar <span className="text-primaria">Senha</span>
        </>
      }
      subtitulo="Informe seu e-mail para receber um link de redefinição de senha."
    >
      <RecuperarSenhaForm pedir={pedirRecuperacaoAction} />
    </TelaDeAcesso>
  );
}
