"use client";

import { editarPerfilRequestSchema } from "@leguele/shared";
import { CalendarDays, Mail, Phone, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { salvarDadosPessoaisAction } from "@/app/(conta)/conta/dados-pessoais/actions";
import { Button, Campo, Toast } from "@/components/ui";
import { mascararData } from "@/lib/mascara-data";
import { mascararTelefone } from "@/lib/mascara-telefone";

type Props = {
  perfil: {
    nome: string;
    email: string;
    telefone: string | null;
    dataNascimento: string | null;
  };
  /** Para onde "Cancelar" e, vindo do checkout, o "Salvar alterações" levam; sempre um caminho interno. */
  retorno: string;
};

const ORDEM_DOS_CAMPOS = ["nome", "telefone", "dataNascimento"];

/** Leva o foco ao primeiro campo com erro, na ordem da tela, para o leitor de tela anunciá-lo. */
function focarPrimeiroInvalido(erros: Record<string, string>) {
  const primeiro = ORDEM_DOS_CAMPOS.find((campo) => campo in erros);
  if (primeiro) document.getElementById(primeiro)?.focus();
}

const dataBr = (iso: string) => iso.split("-").reverse().join("/");

/** Dados pessoais (tela 19): nome, telefone e nascimento editáveis; o e-mail só se lê. */
export function FormularioDeDadosPessoais({ perfil, retorno }: Props) {
  const roteador = useRouter();
  const [nome, setNome] = useState(perfil.nome);
  const [telefone, setTelefone] = useState(
    perfil.telefone ? mascararTelefone(perfil.telefone) : "",
  );
  const [nascimento, setNascimento] = useState(
    perfil.dataNascimento ? dataBr(perfil.dataNascimento) : "",
  );
  const [erros, setErros] = useState<Record<string, string>>({});
  const [falha, setFalha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [toast, setToast] = useState(false);
  // Trava síncrona: dois envios no mesmo tick leem o estado antigo, então só o ref os barra.
  const emEnvio = useRef(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (emEnvio.current) return;
    setFalha("");
    const entrada = { nome, telefone, dataNascimento: nascimento };
    const lido = editarPerfilRequestSchema.safeParse(entrada);
    if (!lido.success) {
      const novos: Record<string, string> = {};
      for (const problema of lido.error.issues) {
        const campo = String(problema.path[0] ?? "");
        if (campo && !(campo in novos)) novos[campo] = problema.message;
      }
      setErros(novos);
      focarPrimeiroInvalido(novos);
      return;
    }
    setErros({});
    emEnvio.current = true;
    setEnviando(true);
    try {
      const resultado = await salvarDadosPessoaisAction(entrada);
      if (resultado.tipo === "ok") {
        if (retorno !== "/conta") return roteador.push(retorno);
        setToast(true);
        roteador.refresh();
      } else if (resultado.tipo === "invalido") {
        setErros(resultado.erros);
        focarPrimeiroInvalido(resultado.erros);
      } else if (resultado.tipo === "sem-sessao") {
        setFalha("Sua sessão acabou. Entre de novo para continuar.");
      } else {
        setFalha("Não foi possível salvar agora. Tente de novo.");
      }
    } catch {
      setFalha("Não foi possível salvar agora. Tente de novo.");
    } finally {
      emEnvio.current = false;
      setEnviando(false);
    }
  }

  return (
    <form method="post" onSubmit={enviar} noValidate className="flex flex-col gap-3">
      <Campo
        id="nome"
        name="nome"
        rotulo="Nome completo"
        rotuloAcima
        obrigatorio
        icone={UserRound}
        autoComplete="name"
        maxLength={120}
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        erro={erros["nome"]}
      />
      <Campo
        id="email"
        name="email"
        rotulo="E-mail"
        rotuloAcima
        icone={Mail}
        value={perfil.email}
        readOnly
      />
      <div className="flex flex-col gap-1">
        <Campo
          id="telefone"
          name="telefone"
          rotulo="Telefone (opcional)"
          rotuloAcima
          icone={Phone}
          inputMode="tel"
          autoComplete="tel"
          placeholder="(00) 00000-0000"
          value={telefone}
          onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
          erro={erros["telefone"]}
        />
        <p className="px-2 text-sm text-texto-suave">Informe um número com DDD.</p>
      </div>
      <div className="flex flex-col gap-1">
        <Campo
          id="dataNascimento"
          name="dataNascimento"
          rotulo="Data de nascimento"
          rotuloAcima
          icone={CalendarDays}
          inputMode="numeric"
          autoComplete="bday"
          placeholder="dd/mm/aaaa"
          value={nascimento}
          onChange={(e) => setNascimento(mascararData(e.target.value))}
          erro={erros["dataNascimento"]}
        />
        <p className="px-2 text-sm text-texto-suave">
          Você precisa ter 18 anos ou mais para comprar.
        </p>
      </div>
      {falha ? (
        <p role="alert" className="px-2 text-sm text-erro">
          {falha}
        </p>
      ) : null}
      <Button type="submit" loading={enviando}>
        Salvar alterações
      </Button>
      <Link
        href={retorno}
        className="inline-flex min-h-11 items-center justify-center font-semibold text-primaria underline underline-offset-2"
      >
        Cancelar
      </Link>
      {toast ? <Toast mensagem="Perfil atualizado" aoFechar={() => setToast(false)} /> : null}
    </form>
  );
}
