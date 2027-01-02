---
status: pronto
modulo: catalogo
card-notion:
prioridade: P1
criado: 2026-11-21
tags:
  - feature
---

# Topo da home

> [!info] Origem
> Ordem do Diego em 21/11: a parte de cima da home está simples demais (só o título "Leguelé Beer" e a lista de destaques) e deve seguir o design dele, `Imagens/figma/telas/02-inicio.png`. Spec própria, separada de [[destaques-home]], pelo limite de 6 cenários por spec. Substitui, para o herói, o "Não entra" de [[destaques-home]] de 30/10. O banner estático do catálogo (LB-32) fica entre categorias e destaques; rotação continua fora, ver [[banner-da-home]].

## História de usuário

- **Como** cliente ou convidado no celular
- **Quero** ver na home um topo com a marca, uma chamada e as categorias
- **Para** entender a loja de relance e chegar ao catálogo em um toque

## Cenários

```gherkin
# language: pt
Funcionalidade: Topo da home

  Cenário: Herói com a chamada e o botão do catálogo
    Dado que abro a home
    Então vejo no topo o selo "CERVEJAS ARTESANAIS"
    E vejo o título "Sabor de verdade em cada gole!"
    E vejo o texto "Cervejas artesanais feitas com os melhores ingredientes e muito mais sabor."
    E vejo o botão "Montar minha Geladeira" com seta

  Cenário: "Montar minha Geladeira" abre a Geladeira
    Dado que estou na home
    Quando toco em "Montar minha Geladeira" no herói
    Então abro a Geladeira

  Cenário: Faixa de categorias na home
    Dado 4 categorias com cervejas ativas, somando 16 cervejas
    Quando abro a home
    Então vejo a faixa com ícones "Todas", "IPA", "Malt", "Frutas" e "Lager", com "Todas" selecionada
    E ao tocar em "IPA" abro o catálogo filtrado em IPAs

  Cenário: Cabeçalho com a marca e a Geladeira
    Dado que abro a home com 3 unidades na Geladeira
    Então vejo o logo da Leguelé Beer centralizado no cabeçalho e o botão de perfil com contorno lima à esquerda, sem ícone da Geladeira
    E vejo na barra inferior a aba "Geladeira" com o selo "3"
    E ao tocar no logo continuo na home
    E ao tocar na aba "Geladeira" abro a Geladeira

  Cenário: Faixa de confiança e folhagens
    Dado que abro a home
    Então vejo abaixo dos destaques "Produção Artesanal", "Ingredientes Selecionados" e "Direto de Maceió/AL"
    E as folhagens dos cantos não cobrem nenhum botão nem texto

  Cenário: Sem destaques o topo continua
    Dado que nenhuma cerveja ativa está marcada como destaque
    Quando abro a home
    Então vejo o herói, o cabeçalho e a faixa de categorias
    E a seção "Destaques da Leguelé" não aparece
```

## Regras de negócio

- **Herói** (design exato do Diego, `inico_correto.png`): bloco fixo (sem rotação) logo abaixo do cabeçalho, com o selo "CERVEJAS ARTESANAIS" (maiúsculas por CSS; o texto continua "Cervejas artesanais"), o título "Sabor de verdade em cada gole!" em fonte script (a última linha, "cada gole!", em verde-limão), o texto "Cervejas artesanais feitas com os melhores ingredientes e muito mais sabor." e o botão primário **"Montar minha Geladeira →"**, que leva à Geladeira. À direita, três garrafas oficiais (Jaraguá, Carnaval, Cajupá) sobre madeira e lúpulo. O botão "Ver catálogo →" é o link da seção de destaques ([[destaques-home]]). Texto de marca é do Diego ([[identidade-visual]]).
- **Cabeçalho** ([[layout-loja]]): logo da marca centralizado (versão com o nome, `apps/web/public/acesso/logo-nome.webp`), perfil à esquerda (botão com contorno lima), logo menor, **sem ícone da Geladeira** (o contador fica no selo da aba "Geladeira"; decisão do Diego, 1/12, ver [[layout-loja]]) e folhagens de lúpulo nos cantos superiores, nos alvos de 44 px. Sem lupa: a busca é o LB-37 (MVP+).
- **Logo do cabeçalho menor** (nota do Diego, 1/12): o logo centralizado fica menor que no design do GPT; a medida vigente está em [[layout-loja]] ("logo do cabeçalho"), e o Front ajusta ao olho, sem cortar nem empurrar o perfil.
- **Arte:** as imagens vêm de `Imagens/` (fora do repo); o Front escolhe, otimiza e copia para o repo. Fundo verde-escuro com as folhas de lúpulo, sem imagem de terceiros. As folhagens são decorativas (`aria-hidden`, sem interferir no toque).
- **Faixa de categorias:** cinco chips com **ícone** e **sem contador**, **nesta ordem: Todas, IPA, Malt, Frutas, Lager** (caneca, lúpulo, espiga, maçã e montanha); "Todas" nasce selecionada, em verde-limão com brilho. O rótulo vale o do design ("IPA"); o site mapeia o rótulo da API ("IPAs") para ele. Tocar num chip leva a `/catalogo` com a categoria; "Todas" leva ao catálogo sem filtro. As categorias vêm da API; sem cerveja ativa a categoria não aparece. O design mostra "Stouts" e "23": não valem (são 4 categorias e 16 cervejas).
- **Faixa de confiança** (nova, abaixo dos destaques e dos pontos do carrossel): três itens com ícone separados por fio, "Produção Artesanal" (folha), "Ingredientes Selecionados" (lúpulo) e "Direto de Maceió/AL" (pino); texto fixo, sem link, com folhagens nos cantos.
- **Ordem na tela:** cabeçalho, herói, chips, "Destaques da Leguelé" com "Ver catálogo →", pontos, faixa de confiança, barra inferior de 4 abas ([[layout-loja]]).
- **Sem destaques:** a seção some e o topo continua ([[destaques-home]]); a tela 27 do design (mensagem "Nenhum destaque no momento") não vale.

> [!info] Design exato do Diego (28/11), prevalece sobre as specs antigas e sobre o GPT
> Origem: `Imagens/design correto/inico_correto.png`. **Para o Front:** trocar os testes e E2E que procuram "Ver catálogo" no herói, os contadores dos chips, "IPAs" e "Cervejas em destaque". **Para o Back:** nada.

## Referência visual

| Tela | Vale para |
| --- | --- |
| `02-inicio.png` | Cabeçalho, herói e faixa de categorias |
| `27-inicio-sem-destaques.png` | Não vale como está (ver acima) |

## Fora de escopo

- Banner do Clube, rotação automática e coração de favoritar. O banner estático do catálogo fica entre categorias e destaques: [[banner-da-home]]. A **busca** (LB-37) mora no catálogo, não na home: [[busca-no-catalogo]].
- Seção de destaques e seus cards: [[destaques-home]].

## Seams de teste

> [!info] Proposta do Spec, vetável

- **Componente** (Vitest): herói com os textos e o botão que leva a `/catalogo`; faixa com os contadores vindos da API e o link com a categoria; cabeçalho com o logo e o perfil, e o contador no selo da aba Geladeira.
- **E2E** (celular, 360 × 640): home mostra o herói e a faixa; tocar em "IPA" abre o catálogo filtrado; sem destaques o topo segue e a seção some; o herói não cobre nem empurra o botão "Montar minha Geladeira" para fora da primeira tela.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Front | Herói com a arte e o botão, no padrão de `components/ui` (vitrine `/dev/tokens` se criar componente) |
| 2 | Front | Faixa de categorias e cabeçalho com o logo na home |

Candidatos a ADR: nenhum.

## Decisões relacionadas

- [[destaques-home]], [[catalogo]], [[identidade-visual]], [[mvp-corte]], [[geladeira]]

## Decisões tomadas sem consulta

Recomendações aplicadas em 21/11; qualquer uma pode ser vetada.

- **Textos do herói** como estão no design do Diego (decisão vetável dele).
- **Lupa fora da home**: a busca (LB-37) é o campo "Buscar cerveja" do catálogo ([[busca-no-catalogo]]); o cabeçalho da loja não ganhou ícone de lupa.
- **Herói fixo**, sem rotação.
- **Faixa de categorias** reaproveitada do catálogo, com números da API.
- **Spec separada** de [[destaques-home]], pelo limite de 6 cenários.
