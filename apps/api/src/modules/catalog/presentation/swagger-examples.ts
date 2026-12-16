import {
  catalogoQuerySchema,
  catalogoResponseSchema,
  cervejaDetalheSchema,
  destaquesResponseSchema,
} from "@leguele/shared";
import type { CatalogoDeExemplos } from "../../../swagger/exemplos.js";

const CARD = {
  id: "5b0f9a52-8c3e-4b1e-9d3c-7a2f6c1e4d10",
  slug: "leguele-ipa",
  nome: "Leguelé IPA",
  estilo: "India Pale Ale",
  categoria: { slug: "ipa", nome: "IPA", ordem: 2 },
  teorAlcoolico: 6.5,
  ibu: 55,
  volumeMl: 500,
  precoCentavos: 2490,
  destaque: true,
  quantidadeDisponivel: 24,
  esgotada: false,
  imagemUrl: null,
  descricao: "IPA de lúpulo cítrico, amargor marcante e final seco.",
  cadastradaEm: "2026-12-01T12:00:00.000Z",
};

export const EXEMPLOS_DO_CATALOGO: CatalogoDeExemplos = {
  "GET /catalogo": {
    parametros: {
      categoria: "ipa",
      teor: "6-ou-mais",
      ibu: "40-ou-mais",
      preco: "abaixo-de-25",
      disponiveis: "true",
      ordem: "menor-preco",
    },
    consulta: catalogoQuerySchema,
    resposta: {
      status: "200",
      schema: catalogoResponseSchema,
      exemplo: {
        itens: [CARD],
        total: 1,
        categorias: [{ slug: "ipa", nome: "IPA", ordem: 2, quantidade: 1 }],
      },
    },
  },
  "GET /catalogo/destaques": {
    resposta: { status: "200", schema: destaquesResponseSchema, exemplo: { itens: [CARD] } },
  },
  "GET /catalogo/{slug}": {
    parametros: { slug: "leguele-ipa" },
    resposta: {
      status: "200",
      schema: cervejaDetalheSchema,
      exemplo: {
        ...CARD,
        notasDeSabor: "Cítrica, com amargor firme e final seco.",
        precoAnteriorCentavos: 2990,
        descontoPercentual: 17,
      },
    },
  },
};
