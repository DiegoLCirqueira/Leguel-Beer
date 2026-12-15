"use client";

import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { excluirEnderecoAction, tornarPadraoAction } from "@/app/(loja)/conta/enderecos/actions";
import type { ResultadoDaAcao } from "@/app/(loja)/conta/enderecos/actions";
import { Button, buttonVariants } from "@/components/ui";
import { ID_TITULO_ENDERECOS } from "@/lib/enderecos/ids";

const AVISOS: Record<Exclude<ResultadoDaAcao["tipo"], "ok">, string> = {
  erro: "Não foi possível concluir agora. Tente de novo.",
  "nao-encontrado": "Este endereço não existe mais.",
  "sem-sessao": "Sua sessão acabou. Entre de novo para continuar.",
};

type Props = { id: string; nome: string; padrao: boolean };

/** "Editar", "Excluir" e "Tornar principal" de um endereço. A lista se atualiza pela ação do servidor. */
export function AcoesDoEndereco({ id, nome, padrao }: Props) {
  const [ocupado, iniciar] = useTransition();
  const [aviso, setAviso] = useState<string | null>(null);

  const executar = (acao: (id: string) => Promise<ResultadoDaAcao>, excluindo = false) => {
    setAviso(null);
    iniciar(async () => {
      const { tipo } = await acao(id);
      if (tipo !== "ok") setAviso(AVISOS[tipo]);
      else if (excluindo) document.getElementById(ID_TITULO_ENDERECOS)?.focus();
    });
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <Link
        href={`/conta/enderecos/${id}/editar`}
        aria-label={`Editar: ${nome}`}
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "size-11 w-11 px-0",
        })}
      >
        <Pencil aria-hidden="true" className="size-5" />
      </Link>
      <Button
        variant="ghost"
        className="size-11 w-11 border-erro px-0 text-erro hover:border-erro hover:bg-erro/10"
        disabled={ocupado}
        aria-label={`Excluir: ${nome}`}
        onClick={() => executar(excluirEnderecoAction, true)}
      >
        <Trash2 aria-hidden="true" className="size-5" />
      </Button>
      {padrao ? null : (
        <button
          type="button"
          disabled={ocupado}
          aria-label={`Tornar principal: ${nome}`}
          className="inline-flex min-h-11 items-center text-xs font-semibold text-primaria underline underline-offset-2 disabled:opacity-60"
          onClick={() => executar(tornarPadraoAction)}
        >
          Tornar principal
        </button>
      )}
      {aviso ? (
        <p role="alert" className="max-w-28 text-xs text-erro">
          {aviso}
        </p>
      ) : null}
    </div>
  );
}
