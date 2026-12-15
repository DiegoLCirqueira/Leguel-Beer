import type { EnderecoResposta } from "@leguele/shared";
import { Star } from "lucide-react";

/** "57035000" vira "57035-000". */
export const cepComMascara = (cep: string) => `${cep.slice(0, 5)}-${cep.slice(5)}`;

/** Os selos "Padrão" e "Fora da área", iguais no cartão de Meus endereços e na opção da Entrega. */
export function SelosDoEndereco({
  endereco,
  rotuloDoPadrao = "Padrão",
}: {
  endereco: EnderecoResposta;
  /** Na lista de Meus Endereços o selo diz "Principal" (e ganha a estrela). */
  rotuloDoPadrao?: string;
}) {
  return (
    <>
      {endereco.padrao ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-primaria px-3 py-1 text-xs font-semibold text-texto-na-primaria">
          {rotuloDoPadrao === "Principal" ? <Star aria-hidden="true" className="size-3.5" /> : null}
          {rotuloDoPadrao}
        </span>
      ) : null}
      {endereco.foraDaArea ? (
        <span className="rounded-full border border-erro px-3 py-1 text-xs font-semibold text-erro">
          Fora da área
        </span>
      ) : null}
    </>
  );
}
