import type { CervejaCard } from "@leguele/shared";
import { describe, expect, it } from "vitest";
import { GELADEIRA_VAZIA } from "@/lib/geladeira/estado";
import { planejarRecompra } from "./recompra";

const card = (id: string, extra: Partial<CervejaCard> = {}): CervejaCard => ({
  id,
  slug: id,
  nome: `Cerveja ${id}`,
  estilo: "IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6,
  ibu: 40,
  volumeMl: 330,
  precoCentavos: 3000,
  destaque: false,
  quantidadeDisponivel: 10,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
  ...extra,
});

describe("planejarRecompra", () => {
  it("soma a quantidade do pedido, com o card de hoje (preço e estoque do catálogo)", () => {
    const hoje = card("a", { precoCentavos: 3500 });

    const plano = planejarRecompra([{ cervejaId: "a", quantidade: 2 }], [hoje], GELADEIRA_VAZIA);

    expect(plano.adicionar).toEqual([{ cerveja: hoje, quantidade: 2 }]);
    expect(plano.indisponiveis).toBe(0);
    expect(plano.reduzidos).toBe(0);
  });

  it("corta no estoque: pediu 5, há 3 → entram 3", () => {
    const plano = planejarRecompra(
      [{ cervejaId: "a", quantidade: 5 }],
      [card("a", { quantidadeDisponivel: 3 })],
      GELADEIRA_VAZIA,
    );

    expect(plano.adicionar.map((p) => p.quantidade)).toEqual([3]);
    expect(plano.indisponiveis).toBe(0);
    expect(plano.reduzidos).toBe(1);
  });

  it("desconta o que já está na Geladeira: estoque 3, já tem 2 → entra 1", () => {
    const a = card("a", { quantidadeDisponivel: 3 });

    const plano = planejarRecompra([{ cervejaId: "a", quantidade: 5 }], [a], {
      itens: [{ cerveja: a, quantidade: 2 }],
    });

    expect(plano.adicionar.map((p) => p.quantidade)).toEqual([1]);
  });

  it("esgotada, fora do catálogo ou sem espaço sobrando contam como indisponíveis e não entram", () => {
    const cheia = card("c", { quantidadeDisponivel: 2 });

    const plano = planejarRecompra(
      [
        { cervejaId: "a", quantidade: 1 },
        { cervejaId: "b", quantidade: 1 },
        { cervejaId: "c", quantidade: 1 },
        { cervejaId: "d", quantidade: 1 },
      ],
      [card("a"), card("b", { esgotada: true, quantidadeDisponivel: 0 }), cheia],
      { itens: [{ cerveja: cheia, quantidade: 2 }] },
    );

    expect(plano.adicionar.map((p) => p.cerveja.id)).toEqual(["a"]);
    expect(plano.indisponiveis).toBe(3);
  });
});
