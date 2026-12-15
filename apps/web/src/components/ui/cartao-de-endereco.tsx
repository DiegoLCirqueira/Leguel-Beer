import type { EnderecoResposta } from "@leguele/shared";
import { MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { cepComMascara, SelosDoEndereco } from "./endereco-partes";

/** Um endereço da lista de "Meus endereços": selo "Principal" e "Fora da área", ações à direita. */
export function CartaoDeEndereco({
  endereco,
  acoes,
}: {
  endereco: EnderecoResposta;
  /** Botões do endereço (excluir, tornar principal), vindos da tela. */
  acoes?: ReactNode;
}) {
  return (
    <li className="flex gap-3 rounded-2xl border border-primaria/70 bg-superficie/70 p-4">
      <MapPin aria-hidden="true" className="mt-0.5 size-7 shrink-0 text-primaria" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm text-texto">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold">{endereco.apelido ?? "Endereço"}</h2>
          <SelosDoEndereco endereco={endereco} rotuloDoPadrao="Principal" />
        </div>
        <p>
          {endereco.rua}, {endereco.numero}
        </p>
        <p>
          {endereco.bairro}, {endereco.cidade} – {endereco.uf}
        </p>
        <p>CEP: {cepComMascara(endereco.cep)}</p>
      </div>
      {acoes ? (
        <div data-acoes className="flex shrink-0 items-center border-l border-borda pl-3">
          {acoes}
        </div>
      ) : null}
    </li>
  );
}
