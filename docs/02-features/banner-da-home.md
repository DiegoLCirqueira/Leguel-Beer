---
status: em andamento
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

## História de usuário

- **Como** visitante na home
- **Quero** ver uma chamada visual da Leguelé
- **Para** ser levado ao catálogo

## O que já existe (conferido)

- Home em `app/(loja)/page.tsx`: herói (`HeroiDaHome`), faixa de categorias, destaques (cards de cerveja) e faixa de confiança. **Não existe componente de banner** (`rg` por "banner" nos componentes da loja não acha nada).
- Os originais existem em `Imagens/`. As versões do catálogo já estão copiadas para `apps/web/public/home/banner-catalogo.webp` (mobile, 1080×1350) e `banner-catalogo-desktop.webp` (desktop, 1672×941). As artes do Clube e Mix & Match continuam fora de `public` porque esses recursos ainda não estão disponíveis.
- **Não há tabela, API nem tela de admin de banners** (LB-79 está fora do MVP; ver [[admin]]).
- Dois dos três banners prometem o que **não existe**: o do **Clube** (Pós-MVP) e o do **Mix & Match** (MVP+, não construído). Mostrar esses seria publicidade de recurso inexistente.
- A home foi montada para caber na tela com o herói flexível ([[home-topo]]); a arte mobile em 4:5 compete por altura com o herói e os destaques. A proporção 4:5 é preservada no celular e a versão desktop usa 5:2. **Conferir em celular real antes** (não medi).

## Cenários (recomendada)

```gherkin
# language: pt
Funcionalidade: Banner da home

  Cenário: Ver o banner do catálogo
    Dado que estou na home
    Então vejo um banner com a arte "banner-catalogo" entre a faixa de categorias e os destaques
    E o banner inteiro é um link para "/catalogo"

  Cenário: Texto alternativo
    Então a imagem tem texto alternativo que diz o que o link faz ("Ver o catálogo da Leguelé Beer")

  Cenário: Imagem não carrega
    Dado que a imagem falhou
    Então o link continua visível com o texto alternativo e o layout não pula

  Cenário: Telas diferentes
    Dado um celular estreito ou um desktop
    Então a versão mobile ou desktop da arte é escolhida pelo tamanho da tela, sem baixar as duas
```

## Pontos de decisão

### 1. Quantos banners e quais

- **A (recomendada):** **um banner estático**, o do **catálogo**, apontando para `/catalogo`. É o único que não promete algo inexistente. Sem rotação, sem pausa, sem script. (Um "rotativo" com um slide só é um banner estático; chamar de rotativo seria enganoso.)
- B: rotativo com 2 ou 3 slides. **Só quando houver 2 banners honestos** (por exemplo, um do Clube depois que o Clube existir) e, se girar sozinho, com botão de pausa e respeito a `prefers-reduced-motion` (acessibilidade). Fica **para depois**.
- C: não fazer. Se o herói já cumpre o papel de levar ao catálogo, o ganho do banner é pequeno; vale conferir com o Diego antes de gastar o card.

### 2. De onde vêm as imagens e o texto

- **A (recomendada):** usar os arquivos do catálogo já copiados em `apps/web/public/home/`, escolhendo a imagem no cliente conforme largura: mobile abaixo de 768 px e desktop a partir de 768 px. **Texto e arte são marca**: falta a revisão do Diego antes do merge (item 2 de "Decisões que são do Diego").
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
| Web | componente responsivo na home, entre categorias e destaques, com proporções próprias para mobile e desktop | implementado; revisão visual pendente |
| Web | seleção mobile/desktop e acessibilidade no código | implementado; carregamento real pendente |
| Medição | LCP e rolagem da home em celular antes e depois | pequeno |
| Doc | atualizar [[home-topo]] e [[destaques-home]] | feito |

Total do card: 3 pontos (LB-32) com a opção A. **Precisa do Diego:** arte e texto (marca) e, se quiser rotativo, o conteúdo dos outros slides.

## Fora de escopo

- Carrossel de cervejas (já existe: [[destaques-home]]).
- Gerenciar banners no admin (LB-79); Clube; Mix & Match.

## Decisões relacionadas

- [[home-topo]], [[destaques-home]], [[admin]], [[mvp-corte]]
