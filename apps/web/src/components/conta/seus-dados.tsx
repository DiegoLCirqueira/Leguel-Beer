"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";

const ARQUIVO_PADRAO = "leguele-meus-dados.json";
const ID_DO_BOTAO = "baixar-meus-dados";
/** A cópia tem limite de 5 por hora por conta: a mensagem dos outros fluxos ("aguarde um minuto") enganaria. */
const MENSAGEM_DO_LIMITE_DA_COPIA =
  "Você já baixou seus dados várias vezes. Tente de novo mais tarde.";
const ERRO_GERAL = "Não foi possível preparar seus dados agora.";

/** O nome já chega limpo da rota do servidor (ela troca o que não for simples pelo padrão). */
function nomeDoArquivo(disposicao: string | null): string {
  return disposicao?.match(/filename="([^"]+)"/)?.[1] ?? ARQUIVO_PADRAO;
}

/** Quanto esperar antes de soltar o endereço temporário: o navegador já começou o download. */
const REVOGAR_DEPOIS_DE_MS = 1000;

type Estado =
  | { tipo: "parado" }
  | { tipo: "preparando" }
  | { tipo: "baixado" }
  | { tipo: "falhou"; mensagem: string };

/** Item "Cópia dos seus dados" da Conta: baixa a cópia dos dados (LGPD) pela rota do servidor, que guarda o token. */
export function SeusDados() {
  const roteador = useRouter();
  const [estado, setEstado] = useState<Estado>({ tipo: "parado" });

  // O botão fica desabilitado enquanto prepara e perde o foco: devolve ao terminar, para o teclado seguir.
  useEffect(() => {
    if (estado.tipo === "baixado" || estado.tipo === "falhou")
      document.getElementById(ID_DO_BOTAO)?.focus();
  }, [estado]);

  async function baixar() {
    setEstado({ tipo: "preparando" });
    try {
      const resposta = await fetch("/conta/dados/baixar", { cache: "no-store" });
      if (resposta.status === 401) {
        roteador.push("/entrar?retorno=%2Fconta");
        setEstado({ tipo: "parado" });
        return;
      }
      if (!resposta.ok) {
        setEstado({
          tipo: "falhou",
          mensagem: resposta.status === 429 ? MENSAGEM_DO_LIMITE_DA_COPIA : ERRO_GERAL,
        });
        return;
      }
      const nome = nomeDoArquivo(resposta.headers.get("Content-Disposition"));
      const url = URL.createObjectURL(await resposta.blob());
      const ancora = document.createElement("a");
      ancora.href = url;
      ancora.download = nome;
      ancora.click();
      setTimeout(() => URL.revokeObjectURL(url), REVOGAR_DEPOIS_DE_MS);
      setEstado({ tipo: "baixado" });
    } catch {
      setEstado({ tipo: "falhou", mensagem: ERRO_GERAL });
    }
  }

  const preparando = estado.tipo === "preparando";
  return (
    <section
      aria-labelledby="titulo-seus-dados"
      className="flex flex-col gap-3 rounded-3xl border-2 border-primaria/80 bg-superficie/60 p-4"
    >
      <h2 id="titulo-seus-dados" className="flex items-center gap-3 text-lg font-bold text-texto">
        <Download aria-hidden="true" className="size-7 text-primaria" />
        Cópia dos seus dados
      </h2>
      <p className="text-sm text-texto">
        Baixe uma cópia em arquivo (JSON) com seu perfil, endereços, Geladeira e pedidos. Para
        excluir a conta, veja como pedir na{" "}
        <Link
          href="/privacidade"
          className="font-semibold text-primaria underline underline-offset-2"
        >
          Política de Privacidade
        </Link>
        .
      </p>
      {estado.tipo === "falhou" ? (
        <p role="alert" className="text-sm text-erro">
          {estado.mensagem}
        </p>
      ) : null}
      <Button
        id={ID_DO_BOTAO}
        variant="outline"
        loading={preparando}
        onClick={baixar}
        iconLeft={<Download aria-hidden="true" className="size-5" />}
      >
        {preparando
          ? "Preparando..."
          : estado.tipo === "falhou"
            ? "Tentar de novo"
            : "Baixar meus dados"}
      </Button>
      <p role="status" className="text-sm text-texto">
        {estado.tipo === "baixado" ? "Arquivo baixado." : ""}
      </p>
    </section>
  );
}
