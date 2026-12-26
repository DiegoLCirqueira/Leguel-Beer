"use client";

import { ajusteDeEstoqueSchema } from "@leguele/shared";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ajustarEstoqueAction } from "@/app/admin/estoque/[cervejaId]/actions";
import { Button } from "@/components/ui";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";

const CAMPO =
  "min-h-11 w-full rounded-xl border-2 border-borda bg-fundo/60 px-3 text-texto outline-none focus-visible:border-primaria";

/** Ajuste de estoque: Entrada soma, Perda subtrai e Correção soma ou subtrai (quantidade com sinal). */
export function FormularioDeAjuste({
  cervejaId,
  inicial,
}: {
  cervejaId: string;
  /** Preenchimento vindo do ajuste rápido do Resumo; o ajuste só vale depois de confirmar. */
  inicial?: { tipo: "entrada" | "perda" | "correcao"; quantidade: string };
}) {
  const roteador = useRouter();
  const [tipo, setTipo] = useState<"entrada" | "perda" | "correcao">(inicial?.tipo ?? "entrada");
  const [quantidade, setQuantidade] = useState(inicial?.quantidade ?? "");
  const [motivo, setMotivo] = useState("");
  const [erroQuantidade, setErroQuantidade] = useState("");
  const [erroMotivo, setErroMotivo] = useState("");
  const [recusa, setRecusa] = useState("");
  const [enviando, setEnviando] = useState(false);
  // Trava síncrona: dois envios no mesmo tick leem o estado antigo, então só o ref os barra.
  const emEnvio = useRef(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (emEnvio.current) return;
    setRecusa("");
    const numero = Number(quantidade.trim());
    const motivoLimpo = motivo.trim();
    const quantidadeOk = quantidade.trim() !== "" && Number.isInteger(numero) && numero !== 0;
    setErroQuantidade(quantidadeOk ? "" : "Informe uma quantidade inteira diferente de zero.");
    const precisaMotivo = tipo !== "entrada";
    setErroMotivo(precisaMotivo && !motivoLimpo ? "Informe o motivo." : "");
    if (!quantidadeOk || (precisaMotivo && !motivoLimpo)) {
      document.getElementById(quantidadeOk ? "motivo-do-ajuste" : "quantidade-do-ajuste")?.focus();
      return;
    }
    const ajuste = ajusteDeEstoqueSchema.safeParse({
      tipo,
      quantidade: numero,
      motivo: motivoLimpo || "Produção",
    });
    if (!ajuste.success) {
      setErroQuantidade("Confira a quantidade e o motivo.");
      document.getElementById("quantidade-do-ajuste")?.focus();
      return;
    }
    emEnvio.current = true;
    setEnviando(true);
    try {
      const resultado = await ajustarEstoqueAction(cervejaId, ajuste.data);
      if (resultado.tipo === "ok") {
        setQuantidade("");
        setMotivo("");
        roteador.refresh();
      } else if (resultado.tipo === "recusado") {
        setRecusa(resultado.mensagem);
      } else if (resultado.tipo === "limite") {
        setRecusa(MENSAGEM_DE_LIMITE);
      } else {
        setRecusa("Não foi possível registrar o ajuste. Tente de novo.");
      }
    } catch {
      setRecusa("Não foi possível registrar o ajuste. Tente de novo.");
    } finally {
      emEnvio.current = false;
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={enviar}
      noValidate
      className="flex flex-col gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-4"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="tipo-do-ajuste" className="text-sm font-semibold">
          Tipo
        </label>
        <select
          id="tipo-do-ajuste"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as typeof tipo)}
          className={CAMPO}
        >
          <option value="entrada">Entrada</option>
          <option value="perda">Perda</option>
          <option value="correcao">Correção</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="quantidade-do-ajuste" className="text-sm font-semibold">
          Quantidade
        </label>
        <input
          id="quantidade-do-ajuste"
          inputMode="numeric"
          autoComplete="off"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)}
          aria-invalid={erroQuantidade ? true : undefined}
          aria-describedby={erroQuantidade ? "quantidade-do-ajuste-erro" : undefined}
          className={CAMPO}
        />
        {erroQuantidade ? (
          <p id="quantidade-do-ajuste-erro" className="text-sm text-erro">
            {erroQuantidade}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="motivo-do-ajuste" className="text-sm font-semibold">
          Motivo
          {tipo === "entrada" ? <span className="text-texto-suave"> (opcional)</span> : null}
        </label>
        <input
          id="motivo-do-ajuste"
          maxLength={80}
          autoComplete="off"
          placeholder={tipo === "entrada" ? "Produção" : ""}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          aria-invalid={erroMotivo ? true : undefined}
          aria-describedby={erroMotivo ? "motivo-do-ajuste-erro" : undefined}
          className={CAMPO}
        />
        {erroMotivo ? (
          <p id="motivo-do-ajuste-erro" className="text-sm text-erro">
            {erroMotivo}
          </p>
        ) : null}
      </div>
      {recusa ? (
        <p role="alert" className="text-sm text-erro">
          {recusa}
        </p>
      ) : null}
      <Button type="submit" loading={enviando}>
        Registrar ajuste
      </Button>
    </form>
  );
}
