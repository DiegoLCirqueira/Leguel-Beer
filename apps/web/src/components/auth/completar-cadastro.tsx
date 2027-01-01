"use client";

import { cadastroFormSchema } from "@leguele/shared";
import { CalendarDays, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AvisoMaioridade, Button, Campo, Checkbox } from "@/components/ui";
import { ehErroDeRedirect } from "@/lib/erro-de-redirect";
import { mascararData } from "@/lib/mascara-data";
import { TelaDeAcesso } from "./tela-de-acesso";

type Input = { nome: string; dataNascimento: string; aceite: boolean };
type Errors = Partial<Record<keyof Input, string>>;
type Result = { tipo: "invalido"; erros: Errors } | { tipo: "erro" } | void;
type Props = {
  nomeInicial: string;
  completar: (input: { nome: string; dataNascimento: string; aceite: true }) => Promise<Result>;
  sair: () => Promise<void>;
};

export function CompletarCadastro({ nomeInicial, completar, sair }: Props) {
  const [valores, setValores] = useState<Input>({
    nome: nomeInicial,
    dataNascimento: "",
    aceite: false,
  });
  const [erros, setErros] = useState<Errors>({});
  const [pending, setPending] = useState<"enviar" | "sair" | null>(null);
  const [failed, setFailed] = useState(false);

  const fieldToFocus = useRef<keyof Input | undefined>(undefined);

  useEffect(() => {
    if (pending || !fieldToFocus.current) return;
    document.getElementById(fieldToFocus.current)?.focus();
    fieldToFocus.current = undefined;
  }, [erros, pending]);

  function alterar<K extends keyof Input>(campo: K, valor: Input[K]) {
    setValores((current) => ({ ...current, [campo]: valor }));
  }

  function showErrors(errors: Errors) {
    fieldToFocus.current = (["nome", "dataNascimento", "aceite"] as const).find(
      (field) => errors[field],
    );
    setErros({ ...errors });
  }

  async function enviar(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setFailed(false);
    const name = cadastroFormSchema.shape.nome.safeParse(valores.nome);
    const birth = cadastroFormSchema.shape.dataNascimento.safeParse(valores.dataNascimento);
    const acceptance = cadastroFormSchema.shape.aceite.safeParse(valores.aceite);
    if (!name.success || !birth.success || !acceptance.success) {
      showErrors({
        nome: name.success ? undefined : name.error.issues[0]?.message,
        dataNascimento: birth.success ? undefined : birth.error.issues[0]?.message,
        aceite: acceptance.success ? undefined : acceptance.error.issues[0]?.message,
      });
      return;
    }
    setErros({});
    setPending("enviar");
    try {
      const result = await completar({
        nome: name.data,
        dataNascimento: birth.data,
        aceite: acceptance.data,
      });
      if (result?.tipo === "invalido") showErrors(result.erros);
      if (result?.tipo === "erro") setFailed(true);
    } catch (error) {
      if (!ehErroDeRedirect(error)) setFailed(true);
    } finally {
      setPending(null);
    }
  }

  async function logout() {
    if (pending) return;
    setFailed(false);
    setPending("sair");
    try {
      await sair();
    } catch (error) {
      if (!ehErroDeRedirect(error)) setFailed(true);
    } finally {
      setPending(null);
    }
  }

  return (
    <TelaDeAcesso
      titulo={
        <>
          Completar <span className="text-primaria">cadastro</span>
        </>
      }
      voltarHref={null}
    >
      <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
        <fieldset disabled={pending !== null} className="flex min-w-0 flex-col gap-4">
          <Campo
            id="nome"
            name="nome"
            rotulo="Nome completo"
            rotuloAcima
            obrigatorio
            icone={UserRound}
            placeholder="Ex.: João da Silva"
            autoComplete="name"
            value={valores.nome}
            onChange={(e) => alterar("nome", e.target.value)}
            erro={erros.nome}
          />
          <Campo
            id="dataNascimento"
            name="dataNascimento"
            rotulo="Data de nascimento"
            rotuloAcima
            obrigatorio
            icone={CalendarDays}
            inputMode="numeric"
            placeholder="dd/mm/aaaa"
            autoComplete="bday"
            value={valores.dataNascimento}
            onChange={(e) => alterar("dataNascimento", mascararData(e.target.value))}
            erro={erros.dataNascimento}
          />
          <AvisoMaioridade />

          <div className="flex flex-col gap-1">
            <label className="relative flex min-h-11 cursor-pointer items-center gap-3 text-sm text-texto">
              <Checkbox
                id="aceite"
                name="aceite"
                required
                checked={valores.aceite}
                onChange={(e) => alterar("aceite", e.target.checked)}
                aria-describedby={erros.aceite ? "aceite-erro" : undefined}
                aria-invalid={erros.aceite ? true : undefined}
              />
              <span>
                Li e concordo com os{" "}
                <Link
                  href="/termos"
                  target="_blank"
                  rel="noopener"
                  className="font-semibold text-primaria underline underline-offset-2"
                >
                  Termos de Uso
                </Link>{" "}
                e{" "}
                <Link
                  href="/privacidade"
                  target="_blank"
                  rel="noopener"
                  className="font-semibold text-primaria underline underline-offset-2"
                >
                  Política de Privacidade
                </Link>{" "}
                da Leguelé Beer.
                <span aria-hidden="true" className="ml-1 text-primaria">
                  *
                </span>
              </span>
            </label>
            {erros.aceite ? (
              <p id="aceite-erro" className="px-2 text-sm text-erro">
                {erros.aceite}
              </p>
            ) : null}
          </div>
        </fieldset>
        <p role="alert" className="text-center text-sm text-erro">
          {failed ? "Não foi possível concluir agora. Tente de novo em instantes." : ""}
        </p>
        <Button type="submit" loading={pending === "enviar"} disabled={pending === "sair"}>
          Completar cadastro
        </Button>
        <Button
          variant="outline"
          onClick={logout}
          loading={pending === "sair"}
          disabled={pending === "enviar"}
        >
          Sair
        </Button>
      </form>
    </TelaDeAcesso>
  );
}
