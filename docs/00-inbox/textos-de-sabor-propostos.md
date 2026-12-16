---
tipo: proposta
status: aguardando o Diego
atualizado: 2026-12-16
tags:
  - inbox
  - conteudo
---

# Textos de "notas de sabor" propostos (16 cervejas)

**Proposta do Spec, para o Diego aprovar:** é conteúdo de marca (item 2 da política de autonomia). Nada foi aplicado: **nenhum código nem banco foi alterado.** Hoje todas as cervejas do seed levam o mesmo texto provisório, "Uma <estilo> de corpo equilibrado e final suave." (`seed-catalog-data.ts`, campo `tastingNotes`, "conteúdo do Diego"). Depois da aprovação, o Back troca os 16 textos no seed e o admin pode ajustar qualquer um pelo cadastro ([[admin]]).

## Critérios usados

- **1 a 2 frases, até 160 caracteres** (o teste `seed-catalog-data.test.ts` aceita de 1 a 160); o maior texto abaixo tem 108 (tamanhos conferidos por script).
- **Parte da ficha:** estilo, teor, amargor (IBU) e a descrição do seed. Os **ingredientes e aromas** vêm só da descrição; **corpo e final** são a leitura típica do estilo e do IBU (por isso o Diego, que conhece a receita, deve conferir). Nada de prêmio, origem de lúpulo nem harmonização. Cada texto fala de **aroma, corpo e final**, sem repetir a descrição da vitrine.
- **Tom da marca:** direto, caloroso, sem exagero; português do Brasil.
- **Sem terceiros** (nenhuma marca, cervejaria ou pessoa citada) e **sem sugerir venda real, entrega ou promoção**: é um projeto de portfólio sem fins lucrativos ([[ADR-020-aviso-de-portfolio-no-pagamento]]). Os textos descrevem a cerveja, não a compra.
- Sem promessa de saúde, de efeito nem estímulo de consumo (nada de "pede mais", "para beber sem pressa" ou "fácil de beber"; bebida alcoólica tem regra própria, ver [[termos-privacidade]]).

## Proposta

| # | Cerveja | Estilo · teor · IBU · volume | Texto proposto (notas de sabor) | Caracteres |
| --- | --- | --- | --- | --- |
| 1 | **Maré Alta** (`mare-alta`) | American IPA · 6,5% · 65 IBU · 330 ml | Aroma cítrico com fundo tropical, amargor firme e marcante. Corpo médio, final seco e marcante. | 95 |
| 2 | **Leguelé Carnaval** (`leguele-carnaval`) | Session IPA · 4,2% · 30 IBU · 330 ml | Lúpulo cítrico logo no nariz, corpo leve e amargor suave. Final seco e refrescante. | 83 |
| 3 | **Leguelé Maceió IPA** (`leguele-maceio-ipa`) | IPA · 6,0% · 55 IBU · 330 ml | Maracujá e casca de laranja no aroma, amargor firme e equilibrado. Corpo médio e final limpo. | 93 |
| 4 | **Jaraguá Hazy IPA** (`jaragua-hazy-ipa`) | Juicy Hazy IPA · 6,6% · 42 IBU · 500 ml | Manga e pêssego no nariz, corpo macio e textura sedosa. Amargor baixo e final suculento. | 88 |
| 5 | **Cupuaçu Ale** (`cupuacu-ale`) | Amazonian Fruit Ale · 5,8% · 15 IBU · 500 ml | Cremosa, com a acidez própria do cupuaçu e um doce leve no fim. Frutada, macia e refrescante. | 93 |
| 6 | **Cajupá Sour** (`cajupa-sour`) | Sour Ale com cajá · 6,5% · 8 IBU · 500 ml | Acidez viva logo de entrada e perfume de cajá. Corpo leve, final ácido e bem refrescante. | 89 |
| 7 | **Umbu Gose** (`umbu-gose`) | Gose com umbu · 4,6% · 6 IBU · 500 ml | Salinidade discreta e o azedinho do umbu. Leve, ácida e de final limpo. | 71 |
| 8 | **Graviola Witbier** (`graviola-witbier`) | Witbier com graviola · 4,9% · 12 IBU · 500 ml | Trigo, coentro e casca de laranja, com a doçura suave da graviola. Cremosa e de final refrescante. | 98 |
| 9 | **Avermelhou** (`avermelhou`) | Red Ale (hibisco e frutas vermelhas) · 5,8% · 20 IBU · 330 ml | Malte caramelado com toque floral de hibisco e frutas vermelhas. Corpo médio e final levemente adocicado. | 105 |
| 10 | **Rapadura Brown Ale** (`rapadura-brown-ale`) | English Brown Ale · 5,5% · 24 IBU · 500 ml | Caramelo e nozes no aroma, com a rapadura aparecendo no fim. Corpo redondo e doce discreto. | 91 |
| 11 | **Barra Nova** (`barra-nova-porter`) | Robust Porter · 6,0% · 35 IBU · 500 ml | Malte torrado, chocolate amargo e café. Encorpada, com amargor firme e final seco e longo. | 90 |
| 12 | **Pajuçara Amber Ale** (`pajucara-amber-ale`) | American Amber Ale · 5,4% · 25 IBU · 500 ml | Malte tostado e caramelo, com lúpulo cítrico no fundo. Corpo médio, equilibrada e de final limpo. | 97 |
| 13 | **Leguelé Kölsch** (`leguele-kolsch`) | Kölsch · 4,8% · 22 IBU · 330 ml | Dourada e limpa, com frutado suave e amargor delicado. Corpo leve e final crocante. | 83 |
| 14 | **Leguelé Cream Ale** (`leguele-cream-ale`) | Cream Ale · 5,2% · 18 IBU · 330 ml | Macia e cremosa, com um toque de milho no malte. Corpo leve, amargor baixo e final suave. | 89 |
| 15 | **Leguelé Comendador** (`leguele-comendador`) | Helles · 4,9% · 17 IBU · 500 ml | Malte macio e levemente adocicado, amargor discreto. Lager dourada, de corpo leve e final limpo. | 96 |
| 16 | **Ponta Verde Pilsen** (`ponta-verde-pilsen`) | German Pilsner · 4,7% · 28 IBU · 500 ml | Crocante, com aroma floral do lúpulo nobre e amargor presente. Corpo leve e final seco. | 87 |

## Como aprovar

1. O Diego responde "aprovado" (todos) ou lista os números a trocar, com o texto novo ou o ajuste de tom.
2. O Orchestrator passa ao Back a troca dos 16 textos em `apps/api/src/modules/catalog/infrastructure/seed-catalog-data.ts` (um PR de código, com o teste dos 160 caracteres) e, em produção, a atualização pelo cadastro do admin ou pelo `db:seed:producao`, só com a autorização dele (dado em produção).
3. Depois, o Spec atualiza a seção "Catálogo do MVP" de [[catalogo]], se citar o texto provisório.

## Decisão vetável do Spec

- Os textos **não repetem a descrição** da vitrine: a descrição vende o estilo; a nota de sabor descreve o que se sente. Se o Diego preferir que as duas sejam iguais, basta reaproveitar a descrição (só a de Maré Alta passa de 160 caracteres, 165, e o teste a recusaria; as outras 15 cabem).
