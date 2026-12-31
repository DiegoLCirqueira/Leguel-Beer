"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import type { RespostaTrocaDeSenha } from "@/app/(conta)/conta/seguranca/actions";
import { Button, Campo, OlhoDaSenha } from "@/components/ui";
import { ehErroDeRedirect } from "@/lib/erro-de-redirect";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";

const CAMPOS = [
  { id: "senhaAtual", rotulo: "Senha atual", autoComplete: "current-password" },
  { id: "senha", rotulo: "Nova senha", autoComplete: "new-password" },
  { id: "confirmacao", rotulo: "Confirmar nova senha", autoComplete: "new-password" },
] as const;

type Nome = (typeof CAMPOS)[number]["id"];
type Valores = Record<Nome, string>;

const VAZIO: Valores = { senhaAtual: "", senha: "", confirmacao: "" };
const FALHA = "Não foi possível concluir agora. Tente de novo em instantes.";

export function FormularioDeSenha({
  trocar,
}: {
  trocar: (dados: Valores) => Promise<RespostaTrocaDeSenha>;
}) {
  const [valores, setValores] = useState(VAZIO);
  const [visiveis, setVisiveis] = useState<Partial<Record<Nome, boolean>>>({});
  const [erros, setErros] = useState<Partial<Record<Nome, string>>>({});
  const [falha, setFalha] = useState("");
  const [salvo, setSalvo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  // Trava síncrona: dois envios no mesmo tick leem o estado antigo, então só o ref os barra.
  const emEnvio = useRef(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (emEnvio.current) return;
    if (valores.senha && valores.senha === valores.senhaAtual) {
      setFalha("");
      setSalvo(false);
      setErros({ senha: "A nova senha precisa ser diferente da atual." });
      document.getElementById("senha")?.focus();
      return;
    }
    emEnvio.current = true;
    setEnviando(true);
    setErros({});
    setFalha("");
    setSalvo(false);
    try {
      const resposta = await trocar(valores);
      if (resposta.tipo === "ok") {
        setValores(VAZIO);
        setSalvo(true);
      } else if (resposta.tipo === "invalido") {
        setErros(resposta.erros);
        const primeiro = CAMPOS.find(({ id }) => resposta.erros[id]);
        if (primeiro) document.getElementById(primeiro.id)?.focus();
      } else {
        setFalha(resposta.tipo === "limite" ? MENSAGEM_DE_LIMITE : FALHA);
      }
    } catch (e) {
      // Sem sessão a ação redireciona no servidor e a promise rejeita com o erro de redirect do Next.
      if (!ehErroDeRedirect(e)) setFalha(FALHA);
    } finally {
      emEnvio.current = false;
      setEnviando(false);
    }
  }

  return (
    <form method="post" onSubmit={enviar} noValidate className="flex flex-col gap-4">
      {CAMPOS.map(({ id, rotulo, autoComplete }) => (
        <Campo
          key={id}
          id={id}
          name={id}
          rotulo={rotulo}
          rotuloAcima
          icone={Lock}
          type={visiveis[id] ? "text" : "password"}
          autoComplete={autoComplete}
          value={valores[id]}
          onChange={(e) => setValores((v) => ({ ...v, [id]: e.target.value }))}
          erro={erros[id]}
          acao={
            <OlhoDaSenha
              visivel={Boolean(visiveis[id])}
              alternar={() => setVisiveis((v) => ({ ...v, [id]: !v[id] }))}
            />
          }
        />
      ))}
      {salvo ? (
        <p role="status" className="text-center font-semibold text-primaria">
          Senha alterada.
        </p>
      ) : null}
      {falha ? (
        <p role="alert" className="text-center text-sm text-erro">
          {falha}
        </p>
      ) : null}
      <Button type="submit" loading={enviando}>
        Salvar nova senha
      </Button>
      <Link
        href="/recuperar-senha"
        className="inline-flex min-h-11 items-center self-center text-sm font-semibold text-primaria underline underline-offset-2"
      >
        Esqueci minha senha
      </Link>
    </form>
  );
}
