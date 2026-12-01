import { formatPriceBRL } from "@leguele/shared";
import { Hop } from "lucide-react";

export type RotuloDaFaixa = {
  cervejaId: string;
  nome: string;
  quantidade: number;
  totalCentavos: number;
  coluna: number;
};

export type FaixaDaPrateleiraProps = {
  categoriaNome: string;
  rotulos: RotuloDaFaixa[];
};

const leitura = ({ nome, quantidade, totalCentavos }: RotuloDaFaixa) =>
  `${nome}, ${quantidade} ${quantidade === 1 ? "unidade" : "unidades"}, ${formatPriceBRL(totalCentavos)}`;

const SIGLAS = /^(IPA|Lager|Ale)$/;

/** Palavras do nome sem o prefixo da marca e sem a sigla do estilo (nome só de sigla fica inteiro). */
const palavrasDoNome = (nome: string) => {
  const todas = nome.replace(/^Leguelé\s+/, "").split(/\s+/);
  const semSigla = todas.filter((palavra) => !SIGLAS.test(palavra));
  return semSigla.length > 0 ? semSigla : todas;
};

/**
 * Apelidos da prateleira, calculados juntos: a 1ª palavra (2 se a placa é única). Onde a 1ª palavra se
 * repete, a placa mostra a palavra que distingue (depois do prefixo comum: "Jaraguá Premium" e
 * "Jaraguá Extra" viram "Premium" e "Extra"). Se ainda sobrar repetido (só diferem pela sigla), o
 * nome inteiro, que a placa trunca se não couber.
 */
export function apelidosDaPrateleira(nomes: string[]): string[] {
  const palavras = nomes.map(palavrasDoNome);
  // Poucas placas cabem com o nome em até duas palavras ("Maré Alta"); com muitas, só a 1ª.
  const limite = nomes.length <= 3 ? 2 : 1;
  const primeira = (i: number) => palavras[i]![0]!;
  const curto = (i: number) => {
    const duas = palavras[i]!.slice(0, limite).join(" ");
    // Duas palavras só quando cabem na placa (até 11 letras); senão, a 1ª palavra.
    return duas.length <= 11 ? duas : palavras[i]![0]!;
  };
  const apelidos = nomes.map((_, i) => {
    const iguais = nomes.map((_, j) => j).filter((j) => curto(j) === curto(i));
    if (iguais.length === 1) return curto(i);
    const mesmaPrimeira = nomes.map((_, j) => j).filter((j) => primeira(j) === primeira(i));
    let comum = 0;
    while (
      comum < palavras[i]!.length &&
      mesmaPrimeira.every((j) => palavras[j]![comum] === palavras[i]![comum])
    )
      comum += 1;
    return palavras[i]![comum] ?? palavras[i]!.join(" ");
  });
  return nomes.map((nome, i) =>
    apelidos.some((outro, j) => j !== i && outro === apelidos[i]) ? nome : apelidos[i]!,
  );
}

/** Faixa sobre o parapeito: o que há na prateleira ou o convite para escolher uma cerveja. */
export function FaixaDaPrateleira({ categoriaNome, rotulos }: FaixaDaPrateleiraProps) {
  const unico = rotulos.length === 1;
  const apelidos = apelidosDaPrateleira(rotulos.map((r) => r.nome));
  return (
    <div className="grid grid-cols-4 items-center px-1.5 text-[clamp(9px,3.2cqw,13px)] text-texto">
      {rotulos.length === 0 ? (
        <span
          data-placa=""
          className="col-span-4 flex items-center justify-self-center gap-1.5 whitespace-nowrap rounded-full border border-primaria/60 bg-superficie px-2.5 py-0.5 text-texto @max-[240px]:px-1.5"
        >
          <Hop
            aria-hidden="true"
            className="size-[1.3em] shrink-0 text-primaria @max-[240px]:hidden"
          />
          <span>
            Toque no + para escolher uma <strong className="font-bold">{categoriaNome}</strong>
          </span>
        </span>
      ) : (
        rotulos.map((rotulo, i) => (
          <span
            key={rotulo.cervejaId}
            data-placa=""
            title={rotulo.nome}
            className={`relative flex min-w-0 w-max max-w-[190%] items-center justify-center gap-1 whitespace-nowrap rounded-full border border-primaria/60 bg-superficie py-0.5 ${unico ? "px-2.5" : "px-1.5"} ${
              unico ? "col-span-4 justify-self-center" : "justify-self-center"
            }`}
            style={unico ? undefined : { gridColumn: rotulo.coluna + 1 }}
          >
            <span aria-hidden="true" className="min-w-0 truncate">
              {apelidos[i]}
            </span>
            <em
              aria-hidden="true"
              className="absolute -right-[0.7em] -top-[1em] flex size-[1.9em] items-center justify-center rounded-full bg-primaria text-[max(8px,0.8em)] font-bold not-italic leading-none text-texto-na-primaria"
            >
              {`×${rotulo.quantidade}`}
            </em>
            <span className="sr-only">{leitura(rotulo)}</span>
          </span>
        ))
      )}
    </div>
  );
}
