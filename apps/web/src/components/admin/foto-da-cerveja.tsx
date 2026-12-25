"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { enviarFotoAction } from "@/app/admin/cervejas/actions";
import { comprimirFotoParaWebp } from "@/lib/admin/comprimir-foto";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";

/** Foto da cerveja: o navegador converte para WebP (até 40 KB) e o servidor do site a envia. */
export function FotoDaCerveja({
  id,
  imagemUrl,
  nome,
}: {
  id: string;
  imagemUrl: string | null;
  nome: string;
}) {
  const roteador = useRouter();
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function aoEscolher(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;
    setAviso("");
    setEnviando(true);
    try {
      const webp = await comprimirFotoParaWebp(arquivo);
      if (!webp) {
        setAviso("Não foi possível reduzir a foto para 40 KB. Tente outra imagem.");
        return;
      }
      const dados = new FormData();
      dados.set("foto", webp);
      const resultado = await enviarFotoAction(id, dados);
      if (resultado.tipo === "ok") roteador.refresh();
      else if (resultado.tipo === "sem-sessao")
        roteador.push(`/entrar?retorno=${encodeURIComponent(`/admin/cervejas/${id}`)}`);
      else if (resultado.tipo === "limite") setAviso(MENSAGEM_DE_LIMITE);
      else
        setAviso(
          resultado.tipo === "recusado"
            ? resultado.mensagem
            : "Não foi possível enviar a foto. Tente de novo.",
        );
    } catch {
      setAviso("Não foi possível enviar a foto. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-3">
      {imagemUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- prévia de um arquivo do Supabase ou de public/
        <img
          src={imagemUrl}
          alt={`Foto de ${nome}`}
          className="size-20 rounded-xl object-contain"
        />
      ) : (
        <span className="flex size-20 items-center justify-center rounded-xl border border-borda text-xs text-texto-suave">
          Sem foto
        </span>
      )}
      <div className="flex flex-col gap-1">
        <label
          htmlFor="foto-da-cerveja"
          className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-primaria px-4 font-semibold has-[:focus-visible]:outline-2"
        >
          {enviando ? "Enviando…" : "Trocar foto"}
        </label>
        <input
          id="foto-da-cerveja"
          type="file"
          accept="image/*"
          disabled={enviando}
          onChange={aoEscolher}
          className="sr-only"
        />
        <p className="text-xs text-texto-suave">Convertida para WebP de até 40 KB.</p>
        {aviso ? (
          <p role="alert" className="text-sm text-erro">
            {aviso}
          </p>
        ) : null}
      </div>
    </div>
  );
}
