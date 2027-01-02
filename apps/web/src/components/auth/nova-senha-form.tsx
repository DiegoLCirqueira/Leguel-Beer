"use client";

import { novaSenhaSchema } from "@leguele/shared";
import { Check, Circle, CircleCheck, Link2Off, Lock, RefreshCw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, buttonVariants, Campo, OlhoDaSenha } from "@/components/ui";
import { ehErroDeRedirect } from "@/lib/erro-de-redirect";

export type RespostaNovaSenha =
  | { tipo: "invalido"; erros: Partial<Record<"senha" | "confirmacao", string>> }
  | { tipo: "link-invalido" }
  | { tipo: "senha-nao-salva" }
  | { tipo: "erro" };

type Props = {
  /** Dando certo, a ação redireciona no servidor e não devolve nada. */
  salvar: (dados: { senha: string; confirmacao: string }) => Promise<RespostaNovaSenha | void>;
};

export function LinkInvalido() {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-erro/70 bg-erro/10 px-4 py-4">
      <Link2Off aria-hidden="true" className="size-12 shrink-0 text-erro" />
      <div className="flex min-w-0 flex-1 flex-col gap-2 border-l border-erro/60 pl-4">
        <div role="alert" className="flex flex-col gap-2">
          <p className="text-lg font-bold text-erro">Link inválido ou expirado</p>
          <p className="text-sm text-texto">
            O link de redefinição de senha não é mais válido. Solicite um novo link para continuar.
          </p>
        </div>
        <Link
          href="/recuperar-senha"
          className={buttonVariants({ variant: "outline", className: "gap-2" })}
        >
          <RefreshCw aria-hidden="true" className="size-5" />
          Pedir novo link
        </Link>
      </div>
    </div>
  );
}

export function NovaSenhaForm({ salvar }: Props) {
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [verConfirmacao, setVerConfirmacao] = useState(false);
  const [erros, setErros] = useState<Partial<Record<"senha" | "confirmacao", string>>>({});
  const [resposta, setResposta] = useState<"link-invalido" | "senha-nao-salva" | "erro" | null>(
    null,
  );
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setResposta(null);
    const validacao = novaSenhaSchema.safeParse({ senha, confirmacao });
    if (!validacao.success) {
      const problemas: Partial<Record<"senha" | "confirmacao", string>> = {};
      for (const problema of validacao.error.issues) {
        const campo = problema.path[0];
        if ((campo === "senha" || campo === "confirmacao") && !problemas[campo]) {
          problemas[campo] = problema.message;
        }
      }
      setErros(problemas);
      document.getElementById(problemas.senha ? "senha" : "confirmacao")?.focus();
      return;
    }
    setErros({});
    setEnviando(true);
    try {
      const retorno = await salvar({ senha, confirmacao });
      if (!retorno) return;
      if (retorno.tipo === "invalido") setErros(retorno.erros);
      else setResposta(retorno.tipo);
    } catch (e) {
      // No sucesso a ação redireciona no servidor e a promise rejeita com o erro de redirect do Next.
      if (ehErroDeRedirect(e)) return;
      setResposta("erro");
    } finally {
      setEnviando(false);
    }
  }

  if (resposta === "link-invalido") return <LinkInvalido />;

  return (
    <form method="post" onSubmit={enviar} noValidate className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Campo
          id="senha"
          name="senha"
          rotulo="Nova senha"
          rotuloAcima
          icone={Lock}
          type={verSenha ? "text" : "password"}
          placeholder="Digite sua nova senha"
          autoComplete="new-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          erro={erros.senha}
          acao={<OlhoDaSenha visivel={verSenha} alternar={() => setVerSenha((v) => !v)} />}
        />
        <Campo
          id="confirmacao"
          name="confirmacao"
          rotulo="Confirmar nova senha"
          rotuloAcima
          icone={Lock}
          type={verConfirmacao ? "text" : "password"}
          placeholder="Confirme sua nova senha"
          autoComplete="new-password"
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          erro={erros.confirmacao}
          acao={
            <OlhoDaSenha visivel={verConfirmacao} alternar={() => setVerConfirmacao((v) => !v)} />
          }
        />

        <div className="flex items-center gap-4 rounded-2xl border border-primaria/50 bg-superficie/70 px-4 py-3">
          <ShieldCheck aria-hidden="true" className="size-12 shrink-0 text-primaria" />
          <div className="flex flex-col gap-1 border-l border-primaria/60 pl-4 text-sm">
            <p className="font-bold text-primaria">Requisitos da senha:</p>
            <ul>
              <li
                data-atendido={senha.length >= 8 ? "true" : "false"}
                className="flex items-center gap-2 text-texto"
              >
                {senha.length >= 8 ? (
                  <CircleCheck aria-hidden="true" className="size-5 text-primaria" />
                ) : (
                  <Circle aria-hidden="true" className="size-5 text-texto-suave" />
                )}
                Mínimo de 8 caracteres
              </li>
            </ul>
          </div>
        </div>

        {resposta === "senha-nao-salva" ? (
          <div className="flex flex-col items-center gap-1 text-center">
            <p role="alert" className="text-sm text-erro">
              Não foi possível salvar a nova senha. Peça um novo link.
            </p>
            <Link
              href="/recuperar-senha"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-primaria underline underline-offset-2"
            >
              Pedir novo link
            </Link>
          </div>
        ) : null}
        {resposta === "erro" ? (
          <p role="alert" className="text-center text-sm text-erro">
            Não foi possível concluir agora. Tente de novo em instantes.
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        loading={enviando}
        iconLeft={<Check aria-hidden="true" className="size-5" />}
      >
        Salvar nova senha
      </Button>
    </form>
  );
}
