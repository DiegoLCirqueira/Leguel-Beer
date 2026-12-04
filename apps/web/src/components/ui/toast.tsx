"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Tempo da animação de saída: o aviso só pede o fechamento depois dela. */
export const DURACAO_DA_SAIDA_MS = 180;

export type ToastProps = {
  mensagem: string;
  /** Ação do toast, como "Desfazer": roda e fecha o toast. */
  acao?: { rotulo: string; aoAcionar: () => void };
  aoFechar: () => void;
  /** Tempo até sumir sozinho; 2 segundos por padrão (nota do Diego de 1/12, [[adicionar-do-card]]). */
  duracaoMs?: number;
  className?: string;
};

/** Aviso rápido acima da barra da loja: anunciado a leitores de tela e some sozinho. */
export function Toast({ mensagem, acao, aoFechar, duracaoMs = 2000, className }: ToastProps) {
  const fechar = useRef(aoFechar);
  const fechado = useRef(false);
  const restante = useRef(duracaoMs);
  // A mensagem que está saindo: um aviso novo (outra mensagem) nasce sem saída em andamento.
  const [saindoDe, setSaindoDe] = useState<string | null>(null);
  const saindo = saindoDe === mensagem;
  const raiz = useRef<HTMLDivElement>(null);
  const saida = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [sobre, setSobre] = useState(false);
  const [comFoco, setComFoco] = useState(false);
  const pausado = sobre || comFoco;
  useEffect(() => {
    fechar.current = aoFechar;
  });

  // Fechar = animar a saída e, depois dela, avisar quem o abriu.
  const encerrar = () => {
    if (fechado.current) return;
    fechado.current = true;
    setSaindoDe(mensagem);
    saida.current = setTimeout(() => fechar.current(), DURACAO_DA_SAIDA_MS);
  };

  const encerrarAgora = useRef(encerrar);
  useEffect(() => {
    encerrarAgora.current = encerrar;
  });

  // Um aviso substituído por outro não pode fechar o novo com o timer da saída do antigo.
  useEffect(() => () => clearTimeout(saida.current), []);

  // Mensagem nova (ou duração nova): o contador recomeça e o toast pode fechar de novo.
  useEffect(() => {
    restante.current = duracaoMs;
    fechado.current = false;
  }, [mensagem, duracaoMs]);

  // Um toque em qualquer parte da tela fecha o aviso, sem bloquear o que foi tocado. O botão da ação
  // e o próprio aviso ficam de fora do "fora": a ação fecha por conta própria.
  useEffect(() => {
    const aoTocar = (evento: PointerEvent) => {
      if (
        raiz.current?.contains(evento.target as Node) &&
        (evento.target as Element).closest("button")
      )
        return;
      encerrar();
    };
    document.addEventListener("pointerdown", aoTocar, true);
    return () => document.removeEventListener("pointerdown", aoTocar, true);
  });

  // Conta o tempo que resta; com mouse ou foco em cima o relógio para e guarda o que sobrou.
  useEffect(() => {
    if (pausado) return;
    const inicio = Date.now();
    const espera = setTimeout(() => encerrarAgora.current(), restante.current);
    return () => {
      clearTimeout(espera);
      restante.current -= Date.now() - inicio;
    };
  }, [mensagem, duracaoMs, pausado]);

  return (
    <div
      ref={raiz}
      role="status"
      data-estado={saindo ? "saindo" : "entrando"}
      aria-live="polite"
      onMouseEnter={() => setSobre(true)}
      onMouseLeave={() => setSobre(false)}
      onFocus={() => setComFoco(true)}
      onBlur={() => setComFoco(false)}
      className={cn(
        "fixed inset-x-4 bottom-[calc(var(--altura-barra-loja,0px)+env(safe-area-inset-bottom,0px)+0.75rem)] z-40 mx-auto flex max-w-sm items-center gap-2.5 rounded-2xl border border-primaria bg-fundo px-3 py-2 text-sm text-texto shadow-lg motion-safe:animate-[toast-entrar_220ms_ease-out] motion-safe:data-[estado=saindo]:animate-[toast-sair_180ms_ease-in_forwards]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primaria text-texto-na-primaria"
      >
        <Check className="size-4" strokeWidth={3} />
      </span>
      <p className="min-w-0 flex-1 font-semibold leading-snug">{mensagem}</p>
      {acao ? (
        <button
          type="button"
          onClick={() => {
            acao.aoAcionar();
            // A ação fecha na hora (sem animação): a tela pode re-montar o aviso ao reagir a ela.
            if (fechado.current) return;
            fechado.current = true;
            fechar.current();
          }}
          className="inline-flex min-h-11 items-center px-2 font-semibold text-primaria underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
        >
          {acao.rotulo}
        </button>
      ) : null}
    </div>
  );
}
