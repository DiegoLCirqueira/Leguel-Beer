"use client";

import { recuperarSenhaSchema } from "@leguele/shared";
import { Mail, MailCheck, Send } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, Campo } from "@/components/ui";
import type { ResultadoPedido } from "@/lib/auth/recuperar-senha";

type Props = { pedir: (entrada: { email: string }) => Promise<ResultadoPedido> };

type Aviso = { tipo: "enviado" } | { tipo: "erro" };

export function RecuperarSenhaForm({ pedir }: Props) {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState<string | undefined>();
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setAviso(null);
    const validacao = recuperarSenhaSchema.safeParse({ email });
    if (!validacao.success) {
      setErro(validacao.error.issues[0]?.message);
      document.getElementById("email")?.focus();
      return;
    }
    setErro(undefined);
    setEnviando(true);
    try {
      const resultado = await pedir({ email });
      if (resultado.tipo === "invalido") setErro(resultado.erros.email);
      else setAviso(resultado);
    } catch {
      setAviso({ tipo: "erro" });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form method="post" onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <Campo
        id="email"
        name="email"
        rotulo="E-mail"
        rotuloAcima
        obrigatorio
        icone={Mail}
        type="email"
        placeholder="Ex.: seuemail@email.com"
        autoComplete="email"
        spellCheck={false}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        erro={erro}
      />

      <Button
        type="submit"
        loading={enviando}
        iconLeft={<Send aria-hidden="true" className="size-5" />}
      >
        Enviar link de recuperação
      </Button>

      {aviso?.tipo === "enviado" ? (
        <div
          role="status"
          className="flex items-center gap-4 rounded-2xl border border-primaria/50 bg-superficie/70 px-4 py-4"
        >
          <MailCheck aria-hidden="true" className="size-14 shrink-0 text-primaria" />
          <div className="flex flex-col gap-1 border-l border-primaria/60 pl-4">
            <p className="text-lg font-bold text-primaria">E-mail enviado!</p>
            <p className="text-sm text-texto">
              Se houver uma conta com esse e-mail, você vai receber o link em instantes. Verifique
              sua caixa de entrada e também o spam.
            </p>
          </div>
        </div>
      ) : null}
      {aviso?.tipo === "erro" ? (
        <p role="alert" className="text-center text-sm text-erro">
          Não foi possível concluir agora. Tente de novo em instantes.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-center gap-x-2 text-texto">
        <p>Lembrou sua senha?</p>
        <Link
          href="/entrar"
          className="inline-flex min-h-11 min-w-11 items-center justify-center font-semibold text-primaria underline underline-offset-2"
        >
          Entrar
        </Link>
      </div>
    </form>
  );
}
