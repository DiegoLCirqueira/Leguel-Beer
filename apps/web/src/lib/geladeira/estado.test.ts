import type { CervejaCard, GeladeiraResponse } from "@leguele/shared";
import { describe, expect, it } from "vitest";
import {
  GELADEIRA_VAZIA,
  adicionar,
  adicionarVarias,
  reverterAdicoes,
  mensagemDoLimite,
  reverterAdicao,
  alterarQuantidade,
  aplicarResposta,
  desfazer,
  paraRequest,
  remover,
  quantidadeTotal,
} from "./estado";

const cerveja = (id: string, extra: Partial<CervejaCard> = {}): CervejaCard => ({
  id,
  slug: id,
  nome: `Cerveja ${id}`,
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 65,
  volumeMl: 330,
  precoCentavos: 3200,
  destaque: false,
  quantidadeDisponivel: 5,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
  ...extra,
});

describe("adicionar", () => {
  it("põe a cerveja com uma unidade e soma nas toques seguintes, na ordem de entrada", () => {
    const a = cerveja("a");
    const b = cerveja("b");

    let { estado } = adicionar(GELADEIRA_VAZIA, a);
    ({ estado } = adicionar(estado, b));
    ({ estado } = adicionar(estado, a));

    expect(estado.itens.map((i) => [i.cerveja.id, i.quantidade])).toEqual([
      ["a", 2],
      ["b", 1],
    ]);
  });

  it("não passa da quantidade disponível: nada muda e devolve o limite", () => {
    const a = cerveja("a", { quantidadeDisponivel: 2 });
    let { estado } = adicionar(GELADEIRA_VAZIA, a, 2);

    const resultado = adicionar(estado, a);
    estado = resultado.estado;

    expect(estado.itens[0]?.quantidade).toBe(2);
    expect(resultado.limite).toBe(2);
  });

  it("recusa a soma que passa do disponível: com 5 disponíveis e 3 na Geladeira, +3 não vira 5", () => {
    const a = cerveja("a", { quantidadeDisponivel: 5 });
    const { estado } = adicionar(GELADEIRA_VAZIA, a, 3);

    const resultado = adicionar(estado, a, 3);

    expect(resultado.estado).toBe(estado);
    expect(resultado.estado.itens[0]?.quantidade).toBe(3);
    expect(resultado.limite).toBe(5);
  });

  it("nunca passa de 99 por cerveja, mesmo com muito estoque: o pedido que passa é recusado", () => {
    const a = cerveja("a", { quantidadeDisponivel: 500 });

    const resultado = adicionar(GELADEIRA_VAZIA, a, 120);

    expect(resultado.estado).toBe(GELADEIRA_VAZIA);
    expect(resultado.limite).toBe(99);
  });

  it("esgotada não entra (limite 0)", () => {
    const a = cerveja("a", { esgotada: true, quantidadeDisponivel: 0 });

    const resultado = adicionar(GELADEIRA_VAZIA, a);

    expect(resultado.estado.itens).toEqual([]);
    expect(resultado.limite).toBe(0);
  });

  it("não passa de 50 cervejas diferentes", () => {
    let estado = GELADEIRA_VAZIA;
    for (let i = 0; i < 50; i++) ({ estado } = adicionar(estado, cerveja(`c${i}`)));

    const resultado = adicionar(estado, cerveja("extra"));

    expect(resultado.estado.itens).toHaveLength(50);
    expect(resultado.limite).toBe(0);
  });
});

describe("alterarQuantidade", () => {
  it("muda a quantidade da cerveja, de 1 até a disponível", () => {
    const a = cerveja("a", { quantidadeDisponivel: 4 });
    const { estado } = adicionar(GELADEIRA_VAZIA, a);

    expect(alterarQuantidade(estado, "a", 3).estado.itens[0]?.quantidade).toBe(3);
    const acima = alterarQuantidade(estado, "a", 9);
    expect(acima.estado.itens[0]?.quantidade).toBe(1);
    expect(acima.limite).toBe(4);
  });

  it("cerveja que não está na Geladeira não muda nada", () => {
    const { estado } = adicionar(GELADEIRA_VAZIA, cerveja("a"));

    expect(alterarQuantidade(estado, "x", 2).estado).toEqual(estado);
  });
});

describe("quantidadeTotal e paraRequest", () => {
  it("o total soma as unidades e o pedido leva o preço visto, na ordem de entrada", () => {
    let { estado } = adicionar(GELADEIRA_VAZIA, cerveja("a"), 2);
    ({ estado } = adicionar(estado, cerveja("b", { precoCentavos: 2650 })));

    expect(quantidadeTotal(estado)).toBe(3);
    expect(paraRequest(estado)).toEqual({
      itens: [
        { cervejaId: "a", quantidade: 2, precoVistoCentavos: 3200 },
        { cervejaId: "b", quantidade: 1, precoVistoCentavos: 2650 },
      ],
    });
  });

  it("Geladeira vazia soma 0", () => {
    expect(quantidadeTotal(GELADEIRA_VAZIA)).toBe(0);
  });
});

describe("remover e desfazer", () => {
  const tres = () => {
    let { estado } = adicionar(GELADEIRA_VAZIA, cerveja("a"), 2);
    ({ estado } = adicionar(estado, cerveja("b")));
    ({ estado } = adicionar(estado, cerveja("c"), 3));
    return estado;
  };

  it("remover tira a cerveja e guarda o que precisa para desfazer, com a posição", () => {
    const { estado, desfazer: d } = remover(tres(), "b");

    expect(estado.itens.map((i) => i.cerveja.id)).toEqual(["a", "c"]);
    expect(d?.posicao).toBe(1);
    expect(d?.item.quantidade).toBe(1);
  });

  it("desfazer devolve a cerveja com a quantidade e na mesma posição", () => {
    const { estado, desfazer: d } = remover(tres(), "a");

    const volta = desfazer(estado, d!);

    expect(volta.itens.map((i) => [i.cerveja.id, i.quantidade])).toEqual([
      ["a", 2],
      ["b", 1],
      ["c", 3],
    ]);
  });

  it("remover cerveja que não está na Geladeira não muda nada e não há o que desfazer", () => {
    const antes = tres();

    const { estado, desfazer: d } = remover(antes, "x");

    expect(estado).toEqual(antes);
    expect(d).toBeNull();
  });
});

describe("aplicarResposta", () => {
  it("a Geladeira passa a ser a que a API devolveu: itens validados, na ordem de entrada, sem os removidos", () => {
    const a = cerveja("a", { precoCentavos: 3000 });
    const c = cerveja("c");
    let { estado } = adicionar(GELADEIRA_VAZIA, cerveja("a"), 2);
    ({ estado } = adicionar(estado, cerveja("b")));
    ({ estado } = adicionar(estado, c));
    const resposta: GeladeiraResponse = {
      itens: [
        { cerveja: a, quantidade: 2, totalCentavos: 6000 },
        { cerveja: c, quantidade: 1, totalCentavos: 3200 },
      ],
      ajustes: [],
      quantidadeTotal: 3,
      subtotalCentavos: 9200,
    };

    const novo = aplicarResposta(estado, resposta);

    expect(novo.itens.map((i) => [i.cerveja.id, i.cerveja.precoCentavos, i.quantidade])).toEqual([
      ["a", 3000, 2],
      ["c", 3200, 1],
    ]);
  });
});

describe("reverterAdicao", () => {
  it("desfaz a adição de uma cerveja nova: ela sai e as outras ficam", () => {
    let { estado } = adicionar(GELADEIRA_VAZIA, cerveja("a"), 2);
    ({ estado } = adicionar(estado, cerveja("b")));

    const revertido = reverterAdicao(estado, "b", { antes: 0, depois: 1 });

    expect(revertido.itens.map((i) => [i.cerveja.id, i.quantidade])).toEqual([["a", 2]]);
  });

  it("desfaz a soma em uma cerveja que já estava: volta à quantidade de antes", () => {
    let { estado } = adicionar(GELADEIRA_VAZIA, cerveja("a"), 2);
    ({ estado } = adicionar(estado, cerveja("a"), 1));

    const revertido = reverterAdicao(estado, "a", { antes: 2, depois: 3 });

    expect(revertido.itens[0]?.quantidade).toBe(2);
  });

  it("se a quantidade já não é a de depois do toque (a Geladeira mudou), não mexe em nada", () => {
    const { estado } = adicionar(GELADEIRA_VAZIA, cerveja("a"), 4);

    expect(reverterAdicao(estado, "a", { antes: 2, depois: 3 })).toBe(estado);
  });

  it("se a cerveja já não está na Geladeira, não mexe em nada", () => {
    const { estado } = adicionar(GELADEIRA_VAZIA, cerveja("a"));

    expect(reverterAdicao(estado, "b", { antes: 0, depois: 1 })).toBe(estado);
  });
});

describe("mensagemDoLimite", () => {
  it("fala em unidades, no singular com 1, e nunca em 'Só temos 0 unidades'", () => {
    expect(mensagemDoLimite(2)).toBe("Só temos 2 unidades");
    expect(mensagemDoLimite(1)).toBe("Só temos 1 unidade");
    expect(mensagemDoLimite(0)).toBe("A Geladeira está cheia.");
  });
});

describe("adicionarVarias e reverterAdicoes", () => {
  const a = cerveja("a");
  const b = cerveja("b");

  it("soma todas de uma vez e devolve o antes/depois de cada uma", () => {
    const inicial = adicionar(GELADEIRA_VAZIA, a, 1).estado;

    const { estado, feitos } = adicionarVarias(inicial, [
      { cerveja: a, quantidade: 2 },
      { cerveja: b, quantidade: 3 },
    ]);

    expect(quantidadeTotal(estado)).toBe(6);
    expect(feitos).toEqual([
      { cervejaId: "a", antes: 1, depois: 3 },
      { cervejaId: "b", antes: 0, depois: 3 },
    ]);
  });

  it("o que passa do teto não entra nem aparece em 'feitos' (as outras entram)", () => {
    const { estado, feitos } = adicionarVarias(GELADEIRA_VAZIA, [
      { cerveja: a, quantidade: 99 },
      { cerveja: b, quantidade: 1 },
    ]);

    expect(quantidadeTotal(estado)).toBe(1);
    expect(feitos.map((f) => f.cervejaId)).toEqual(["b"]);
  });

  it("reverterAdicoes desfaz todas; cada uma só se não mudou desde o toque (como reverterAdicao)", () => {
    const { estado, feitos } = adicionarVarias(GELADEIRA_VAZIA, [
      { cerveja: a, quantidade: 2 },
      { cerveja: b, quantidade: 1 },
    ]);

    expect(quantidadeTotal(reverterAdicoes(estado, feitos))).toBe(0);

    const mexida = alterarQuantidade(estado, "a", 4).estado;
    const revertido = reverterAdicoes(mexida, feitos);
    expect(revertido.itens.map((i) => [i.cerveja.id, i.quantidade])).toEqual([["a", 4]]);
  });

  it("o Desfazer de UMA cerveja (reverterAdicao) segue como era", () => {
    const { estado } = adicionarVarias(GELADEIRA_VAZIA, [
      { cerveja: a, quantidade: 2 },
      { cerveja: b, quantidade: 1 },
    ]);

    const revertido = reverterAdicao(estado, "b", { antes: 0, depois: 1 });

    expect(revertido.itens.map((i) => i.cerveja.id)).toEqual(["a"]);
  });
});
