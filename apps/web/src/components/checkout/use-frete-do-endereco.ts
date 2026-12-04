"use client";

import { useEffect, useState } from "react";
import type { ResultadoDoFrete } from "@/app/geladeira/frete";
import type { FreteEstimado } from "@/components/ui";

/** Frete do endereço escolhido; `undefined` enquanto a cotação não volta. A API cota, o site mostra. */
export function useFreteDoEndereco(
  enderecoId: string | undefined,
  cotarFrete: (enderecoId: string) => Promise<ResultadoDoFrete>,
  /** Só cota com a Geladeira pronta e de novo quando a conta a recebe: a API cota com a da conta. */
  ativo: boolean,
  sincronizacoes: number,
): FreteEstimado | undefined {
  const [cotado, setCotado] = useState<{ id: string; frete: FreteEstimado }>();
  useEffect(() => {
    if (!enderecoId || !ativo) return;
    let vigente = true;
    cotarFrete(enderecoId)
      .then((r) => {
        if (vigente)
          setCotado({
            id: enderecoId,
            frete: r.tipo === "frete" ? r.frete : { tipo: "indisponivel" },
          });
      })
      .catch(() => {
        if (vigente) setCotado({ id: enderecoId, frete: { tipo: "indisponivel" } });
      });
    return () => {
      vigente = false;
    };
  }, [enderecoId, cotarFrete, ativo, sincronizacoes]);
  return cotado && cotado.id === enderecoId ? cotado.frete : undefined;
}
