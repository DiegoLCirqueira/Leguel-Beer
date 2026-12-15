import type { CervejaDoAdmin, ItemDoEstoque } from "@leguele/shared";
import { describe, expect, it } from "vitest";
import { montarProdutosDoResumo } from "./produtos-do-resumo";

const item = (n: number, extra: Partial<ItemDoEstoque> = {}): ItemDoEstoque => ({
  cervejaId: `id-${n}`,
  nome: `Cerveja ${n}`,
  fisico: 10,
  reservado: 0,
  disponivel: 10,
  minimo: 5,
  baixo: false,
  ...extra,
});
const cerveja = (n: number): CervejaDoAdmin =>
  ({
    id: `id-${n}`,
    nome: `Cerveja ${n}`,
    estilo: "IPA",
    volumeMl: 355,
    precoCentavos: 2490,
    imagemUrl: null,
    ativa: true,
    categoria: { slug: "hop", nome: "Hop" },
  }) as CervejaDoAdmin;

describe("montarProdutosDoResumo", () => {
  it("mantém a ordem do estoque (Baixo primeiro) e leva só as 3 primeiras", () => {
    const itens = [item(4, { baixo: true, disponivel: 2 }), item(1), item(2), item(3)];
    const linhas = montarProdutosDoResumo(itens, [1, 2, 3, 4].map(cerveja));

    expect(linhas.map((l) => l.id)).toEqual(["id-4", "id-1", "id-2"]);
    expect(linhas[0]).toMatchObject({
      nome: "Cerveja 4",
      estilo: "IPA",
      volumeMl: 355,
      precoCentavos: 2490,
      disponivel: 2,
      baixo: true,
    });
  });

  it("pula o item do estoque que não está na lista de cervejas", () => {
    const linhas = montarProdutosDoResumo([item(1), item(2)], [cerveja(2)]);

    expect(linhas.map((l) => l.id)).toEqual(["id-2"]);
  });
});
