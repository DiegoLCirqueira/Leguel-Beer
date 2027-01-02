---
status: rascunho
modulo: catalogo
card-notion: LB-32
prioridade: P2
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
---

# Banner da home (LB-32)

> [!info] Mini-spec de decisão
> Escrita pelo Spec a pedido do Orchestrator (27/12). Trata do **banner de marketing** da home, que **não é** o carrossel de destaques (`carrossel-de-destaques.tsx`, que mostra cards de cerveja; ver [[destaques-home]]). Cada ponto aberto traz as opções e a **recomendada**. Conferido contra a `main` com `rg` em 27/12.

> [!success] Decisão 49: o banner fica no topo do catálogo (#712)
> Aplicada a opção recomendada, confirmada em 02/01/2027 e vetável pelo Diego. O banner está no topo de `/catalogo`, não na home, que continua cabendo sem rolar. É só a arte do catálogo, decorativa (`alt` vazio), sem link, sem texto sobre a imagem e sem rotação, em proporção 5:2. O banner da home vira alternativa guardada. **Os cenários abaixo valem; as seções "História de usuário", "O que já existe", "Pontos de decisão" e "O que falta fazer" são o registro da proposta de 27/12.**

## História de usuário

- **Como** visitante na home
- **Quero** ver uma chamada visual da Leguelé
- **Para** ser levado ao catálogo

## O que já existe (conferido)

- Home em `app/(loja)/page.tsx`: herói (`HeroiDaHome`), faixa de categorias, destaques (cards de cerveja) e faixa de confiança. **Não existe componente de banner** (`rg` por "banner" nos componentes da loja não acha nada).
- Os arquivos de arte existem **fora do repositório**, em `Imagens/`: `banner-catalogo`, `banner-clube` e `banner-mixmatch`, cada um em `-mobile.webp` (1080×1350, ~160 a 200 KB) e `-desktop.webp` (1672×941, ~155 a 185 KB). **Nenhum está em `apps/web/public`.**
- **Não há tabela, API nem tela de admin de banners** (LB-79 está fora do MVP; ver [[admin]]).
- Dois dos três banners prometem o que **não existe**: o do **Clube** (Pós-MVP) e o do **Mix & Match** (MVP+, não construído). Mostrar esses seria publicidade de recurso inexistente.
- A home foi montada para caber na tela com o herói flexível ([[home-topo]]); um banner de proporção 4:5 compete por altura com o herói e os destaques. **Conferir em celular real antes** (não medi).

## Cenários

```gherkin
# language: pt
Funcionalidade: Banner no topo do catálogo

  Cenário: Ver o banner
    Quando abro "/catalogo"
    Então vejo a arte do catálogo no topo da página, em proporção 5:2

  Cenário: Banner decorativo
    Quando abro "/catalogo"
    Então a imagem do banner tem texto alternativo vazio e não é um link
```

## Pontos de decisão

### 1. Quantos banners e quais

- **A (recomendada):** **um banner estático**, o do **catálogo**, apontando para `/catalogo`. É o único que não promete algo inexistente. Sem rotação, sem pausa, sem script. (Um "rotativo" com um slide só é um banner estático; chamar de rotativo seria enganoso.)
- B: rotativo com 2 ou 3 slides. **Só quando houver 2 banners honestos** (por exemplo, um do Clube depois que o Clube existir) e, se girar sozinho, com botão de pausa e respeito a `prefers-reduced-motion` (acessibilidade). Fica **para depois**.
- C: não fazer. Se o herói já cumpre o papel de levar ao catálogo, o ganho do banner é pequeno; vale conferir com o Diego antes de gastar o card.

### 2. De onde vêm as imagens e o texto

- **A (recomendada):** copiar `banner-catalogo-mobile.webp` e `-desktop.webp` para `apps/web/public/home/` (arte do Diego, já entregue) e servi-las com `next/image`. **Texto e arte são marca**: o Diego vê antes do merge (item 2 de "Decisões que são do Diego").
- B: tabela de banners e tela no admin (LB-79): **migration em produção** e uso do Storage Free; **não agora**.

### 3. Peso

- Os arquivos de ~160 a 200 KB são grandes para a home. **Recomendado:** deixar o `next/image` entregar a versão do tamanho certo e tentar reduzir o `-mobile` para algo na casa de 80 a 100 KB sem perda visível; medir o LCP da home antes e depois. Nenhum número foi medido ainda.

## Regras de negócio

- Sem dado do cliente e sem chamada à API: o banner é arquivo estático.
- O banner do Clube e o do Mix & Match **não entram** enquanto os recursos não existirem.
- Nada de preço, desconto ou prazo escrito na arte sem decisão do Diego (preço riscado e promoção estão fora, [[destaques-home]]).

## O que falta fazer

| Parte | O que | Tamanho |
| --- | --- | --- |
| Arte | Diego confirma que o banner do catálogo vale e o texto da arte | decisão |
| Web | componente do banner no `ui`, usado na home; vitrine em `/dev/tokens` | pequeno |
| Web | copiar as imagens para `public/home/`, `next/image`, `sizes` e alt | pequeno |
| Medição | LCP e rolagem da home em celular antes e depois | pequeno |
| Doc | atualizar [[home-topo]] e [[destaques-home]] (hoje listam o banner como fora) | pequeno |

Total do card: 3 pontos (LB-32) com a opção A. **Precisa do Diego:** arte e texto (marca) e, se quiser rotativo, o conteúdo dos outros slides.

## Banners no admin (LB-79): adiado

**Decisão do Orchestrator em 27/12, vetável pelo Diego: adiar.** Motivos:

- **Só há um banner que pode ir ao ar**, o do catálogo. Os do Clube e do Mix & Match anunciam o que não existe. Uma tela para gerenciar um único banner fixo não se paga.
- **Custo alto para o ganho:** exige tabela nova (migration em produção, do Diego), envio e validação de imagem em dois tamanhos, política no Storage e tela, tudo para trocar uma imagem que hoje se troca num PR pequeno.
- **Peso:** as artes têm de 155 a 200 KB, e a foto de cerveja no admin aceita até 40 KB ([[admin]]). Seria preciso uma regra nova de tamanho para não deixar a página lenta.

**Volta a valer a pena quando** houver dois ou mais banners verdadeiros ou o Diego quiser trocar a arte sem PR. Até lá, o banner é arquivo no repositório.

## Fora de escopo

- Carrossel de cervejas (já existe: [[destaques-home]]).
- Gerenciar banners no admin (LB-79, adiado: ver a seção acima); Clube; Mix & Match.

## Decisões relacionadas

- [[home-topo]], [[destaques-home]], [[admin]], [[mvp-corte]]
