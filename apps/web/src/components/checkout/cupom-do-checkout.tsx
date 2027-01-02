"use client";

import type { PreviaDoCupom } from "@leguele/shared";
import { Loader2, Ticket } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { aplicarCupomAction, ResultadoDaPrevia } from "@/app/checkout/cupom";
import { Button, Campo } from "@/components/ui";

const FALHA = "Não foi possível aplicar o cupom. Tente de novo.";
/** Junta os toques seguidos no stepper numa prévia só: a API aceita 10 por minuto por conta. */
const ESPERA_MS = 600;
/** Prazo para a conferência: depois disso o cupom sai, para não travar o Finalizar pedido. */
const PRAZO_MS = 8000;

/** O desconto só depende do código e do subtotal: uma prévia por par basta. */
const chaveDa = (codigo: string, subtotalCentavos: number) => `${codigo}|${subtotalCentavos}`;

type Opcoes = {
  /** O código aplicado, guardado na aba. */
  guardado: string | undefined;
  guardar: (codigo: string | undefined) => void;
  aplicar: typeof aplicarCupomAction;
  /** Só confere com a Geladeira da conta já decidida, e de novo quando ela recebe uma mudança. */
  ativo: boolean;
  sincronizacoes: number;
  subtotalCentavos: number;
  aoPerderASessao: () => void;
  /** Busca a Geladeira de novo: a API calculou sobre outra. */
  ressincronizar: () => void;
};

/** O cupom do checkout: a API calcula o desconto; o site só guarda o código. */
export function useCupom(opcoes: Opcoes) {
  const { guardado, guardar, ativo, sincronizacoes, subtotalCentavos } = opcoes;
  const [texto, setTexto] = useState("");
  const [pedido, setPedido] = useState<string>();
  const [previas, setPrevias] = useState<Record<string, PreviaDoCupom>>({});
  const [erro, setErro] = useState<string>();
  /** Ligado por um toque da pessoa: só então o foco pode se mover, e uma vez. */
  const gesto = useRef(false);
  const codigo = pedido ?? guardado;

  const desistir = useEffectEvent((conferido: string, mensagem: string) => {
    setPedido(undefined);
    setPrevias({});
    setTexto((atual) => atual || conferido);
    setErro(mensagem);
    guardar(undefined);
  });
  const subtotalNaTela = useEffectEvent(() => subtotalCentavos);
  const receber = useEffectEvent((conferido: string, visto: number, r: ResultadoDaPrevia) => {
    if (r.tipo === "sem-sessao") return opcoes.aoPerderASessao();
    if (r.tipo === "ok") {
      const calculado = r.previa.subtotalCentavos;
      // A tela não mudou desde a pergunta e a API calculou outro subtotal: preço, estoque ou outra aba.
      if (calculado !== visto && visto === subtotalCentavos) {
        opcoes.ressincronizar();
        return desistir(conferido, FALHA);
      }
      setPedido(undefined);
      // Pela resposta, não pela tela: a Geladeira pode ter mudado enquanto a API respondia.
      const chave = chaveDa(conferido, r.previa.subtotalCentavos);
      setPrevias((anteriores) => ({ ...anteriores, [chave]: r.previa }));
      setErro(undefined);
      return guardar(conferido);
    }
    desistir(
      conferido,
      r.tipo === "recusado"
        ? r.mensagem
        : r.tipo === "limite"
          ? "Muitas tentativas. Aguarde um minuto."
          : FALHA,
    );
  });
  const conferir = useEffectEvent((conferido: string) =>
    opcoes.aplicar(conferido).catch((): ResultadoDaPrevia => ({ tipo: "erro" })),
  );

  const conferida = (c: string) => previas[chaveDa(c, subtotalCentavos)];
  /** 0 para a primeira conferência do código; as seguintes esperam os toques acabarem. */
  const espera = useEffectEvent((c: string) =>
    Object.keys(previas).some((chave) => chave.startsWith(`${c}|`)) ? ESPERA_MS : 0,
  );
  const jaConferida = useEffectEvent((c: string) => Boolean(conferida(c)));

  useEffect(() => {
    if (!codigo || !ativo || jaConferida(codigo)) return;
    let vigente = true;
    const perguntar = () => {
      if (jaConferida(codigo)) return;
      const visto = subtotalNaTela();
      void conferir(codigo).then((r) => {
        if (vigente) receber(codigo, visto, r);
      });
    };
    const atraso = espera(codigo);
    const relogio = atraso ? setTimeout(perguntar, atraso) : undefined;
    if (!atraso) perguntar();
    return () => {
      vigente = false;
      clearTimeout(relogio);
    };
  }, [codigo, ativo, sincronizacoes]);

  const previa = codigo ? conferida(codigo) : undefined;
  const valendo = Boolean(previa);
  const emConferencia = Boolean(codigo) && ativo && !valendo;

  useEffect(() => {
    if (!codigo || !emConferencia) return;
    const prazo = setTimeout(() => desistir(codigo, FALHA), PRAZO_MS);
    return () => clearTimeout(prazo);
  }, [codigo, emConferencia, subtotalCentavos]);
  const esquecer = () => {
    setPedido(undefined);
    setPrevias({});
    guardar(undefined);
  };

  return {
    texto,
    erro,
    aplicado: guardado,
    usarGesto() {
      const houve = gesto.current;
      gesto.current = false;
      return houve;
    },
    aplicando: Boolean(codigo) && !valendo,
    descontoCentavos: previa?.descontoCentavos ?? 0,
    digitar(valor: string) {
      setTexto(valor);
      setErro(undefined);
    },
    pedir() {
      const digitado = texto.trim().toUpperCase();
      if (!digitado) return;
      setErro(undefined);
      gesto.current = true;
      setPedido(digitado);
    },
    /** O pedido foi criado: o código não vale para o próximo. */
    consumir() {
      setTexto("");
      esquecer();
    },
    remover() {
      gesto.current = true;
      setTexto("");
      setErro(undefined);
      esquecer();
    },
    /** A API recusou na criação do pedido: o cupom sai do resumo e a mensagem vai para o campo. */
    recusar(mensagem: string) {
      gesto.current = true;
      setTexto(guardado ?? "");
      setErro(mensagem);
      esquecer();
    },
  };
}

export function CampoDoCupom({ cupom }: { cupom: ReturnType<typeof useCupom> }) {
  const { aplicado, aplicando, erro } = cupom;
  const remover = useRef<HTMLButtonElement>(null);
  const antes = useRef<{ aplicado?: string | undefined; erro?: string | undefined }>({});

  const usarGesto = useEffectEvent(cupom.usarGesto);

  useEffect(() => {
    // Foco só depois de um gesto: ao recarregar a página ele fica onde está.
    const entrou = Boolean(aplicado) && !antes.current.aplicado;
    const saiu = !aplicado && Boolean(antes.current.aplicado);
    const recusou = Boolean(erro) && !antes.current.erro;
    antes.current = { aplicado, erro };
    if (!(entrou || saiu || recusou) || !usarGesto()) return;
    if (entrou) remover.current?.focus();
    else document.getElementById("cupom")?.focus();
  }, [aplicado, erro]);

  if (aplicado) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="flex min-w-0 items-center gap-2 text-sm">
          <Ticket aria-hidden="true" className="size-5 shrink-0 text-primaria" />
          <span className="min-w-0 break-all">
            Cupom <strong>{aplicado}</strong> {aplicando ? "em conferência" : "aplicado"}
          </span>
        </p>
        <button
          ref={remover}
          type="button"
          aria-label={`Remover cupom ${aplicado}`}
          onClick={cupom.remover}
          className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
        >
          Remover
        </button>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="flex items-start gap-2"
      onSubmit={(evento) => {
        evento.preventDefault();
        cupom.pedir();
      }}
    >
      <div className="min-w-0 flex-1">
        <Campo
          id="cupom"
          rotulo="Cupom de desconto"
          icone={Ticket}
          value={cupom.texto}
          onChange={(evento) => cupom.digitar(evento.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={64}
          {...(erro ? { "aria-invalid": true, "aria-describedby": "cupom-recusa" } : {})}
        />
        {erro ? (
          <p id="cupom-recusa" role="alert" className="px-2 pt-1 text-sm text-erro">
            {erro}
          </p>
        ) : null}
      </div>
      <Button
        type="submit"
        variant="outline"
        className="min-h-14 w-auto shrink-0 px-4"
        disabled={!cupom.texto.trim() || aplicando}
      >
        {aplicando ? (
          <Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
        ) : null}
        Aplicar
      </Button>
    </form>
  );
}
