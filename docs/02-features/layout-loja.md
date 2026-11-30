---
status: pronto
modulo: site
card-notion:
prioridade: P1
criado: 2026-11-28
tags:
  - feature
---

# Layout da loja: cabeçalho e barra inferior

> [!info] Origem
> Ordem do Diego em 28/11: o design exato está em `Imagens/design correto/` (fora do repo: `geladeira_correto.png`, `inico_correto.png`, `produto_correto.png`, `finalizar_pedido_correto.png`). **Prevalece sobre as specs antigas e sobre as sugestões do GPT.** Substitui a barra inferior "Início, Catálogo, Geladeira e Perfil" do LB-15 ([[catalogo]], "LB-15 sem spec próprio") e a de [[home-topo]]. Telas: [[geladeira]], [[home-topo]], [[produto]], [[checkout]]. Termos no [[GLOSSARY]].

## História de usuário

- **Como** cliente ou convidado no celular
- **Quero** as mesmas quatro abas e o mesmo cabeçalho em toda a loja
- **Para** ir da Geladeira ao pedido sem me perder

## Cenários

```gherkin
# language: pt
Funcionalidade: Cabeçalho e barra inferior da loja

  Cenário: Barra inferior com quatro abas
    Dado que estou em qualquer página da loja
    Então vejo a barra inferior fixa com "Geladeira", "Início", "Produto" e "Finalizar pedido", nessa ordem
    E a aba da página atual está destacada em verde-limão e as outras em cinza claro
    E cada aba tem ícone e rótulo e alvo de pelo menos 44 px

  Esquema do Cenário: Cada aba leva à sua página
    Dado que estou na loja
    Quando toco na aba <aba>
    Então abro <destino>

    Exemplos:
      | aba              | destino                                                       |
      | Geladeira        | a Geladeira                                                   |
      | Início           | a home                                                        |
      | Produto          | o catálogo, onde escolho a cerveja                            |
      | Finalizar pedido | a página única de Finalizar pedido                            |

  Cenário: A aba Produto fica ativa na página de uma cerveja
    Dado que abro a página de uma cerveja a partir de um card
    Então a aba "Produto" está destacada
    E o cabeçalho mostra o botão de voltar e o logo, sem o ícone da Geladeira nem o da conta

  Cenário: Cabeçalho com a marca e o contador da Geladeira
    Dado que tenho 8 cervejas na Geladeira
    Quando abro a Início, a Geladeira, o catálogo ou a Conta
    Então vejo o logo da Leguelé Beer centralizado no cabeçalho, a arte oficial empilhada com fundo transparente e sem halo branco
    E o cabeçalho tem cerca de 104 px de altura, com o logo de 96 px
    E vejo à direita o ícone da Geladeira com o contador "8"
    E tocar nesse ícone abre a Geladeira

  Cenário: Contador some com a Geladeira vazia
    Dado que a Geladeira está vazia
    Quando abro a Início, a Geladeira, o catálogo ou a Conta
    Então o ícone da Geladeira aparece sem contador

  Cenário: Chegar à conta sem uma aba de Perfil
    Dado que estou na Início, na Geladeira ou no catálogo
    Quando toco no ícone de pessoa no canto esquerdo do cabeçalho
    Então abro "Minha conta" (ou o convite para entrar, se sou convidado)
```

## Regras de negócio

- **Quatro abas, nesta ordem** (design do Diego): Geladeira, Início, Produto, Finalizar pedido. **Substitui** Início / Catálogo / Geladeira / Perfil. Ícones do design: geladeira, casa, **garrafa quando a aba Produto está ativa e quatro quadrados quando inativa** (decisão do Orchestrator, vetável; é o que o design mostra) e carrinho (Finalizar pedido; na Geladeira o ícone do desenho é um cartão, no resto é o carrinho: vale o **carrinho** nas quatro telas, a diferença é do desenho).
- **Rótulo "Produto" leva ao catálogo** (decisão do Orchestrator na ordem, vetável): não existe "o" produto sem escolher uma cerveja; a aba abre a lista ([[catalogo]]) e a página de uma cerveja ([[produto]]) mantém a aba destacada. O nome do catálogo continua "Catálogo" nos textos (botão "Ver catálogo").
- **Perfil/Conta** (decisão do Orchestrator, vetável): como a barra não tem mais aba de Perfil, a conta fica num **ícone de pessoa no canto esquerdo do cabeçalho**, nas páginas sem botão de voltar (Início, Geladeira, catálogo). Nas páginas com voltar (produto, Finalizar pedido) o botão de voltar ocupa esse lugar e a conta se alcança pela Início. O design não mostra o ícone; ele só existe para a conta não ficar sem entrada. Se o Diego preferir outro lugar, é ajuste só do cabeçalho.
- **Cabeçalho:** logo centralizado: a **arte oficial empilhada** (chapéu de lúpulo sobre "Leguelé Beer"), em **`apps/web/public/loja/logo-cabecalho.webp`**, com **fundo transparente e sem halo branco**, **96 px de altura**, o que dá um **cabeçalho de cerca de 104 px**; vem de `Imagens/figma/logos/logo-com-nome-leguele-agudo-removebg-preview.png` (fora do repo), por ordem do Diego. As telas de acesso seguem com o logo delas (`logo-nome.webp`). **O ícone da Geladeira com contador (soma das unidades, ver [[geladeira]]; sem contador com a Geladeira vazia) aparece só na Início, na Geladeira, no catálogo, na Conta, em Entregas, nos Termos e na Privacidade** ([[conta]], [[termos-privacidade]]) (decisão do Orchestrator, vetável: é o que o design mostra); **no Produto e em Finalizar pedido o cabeçalho tem só o botão de voltar e o logo**, folhagens de lúpulo decorativas nos cantos superiores (`aria-hidden`, sem interferir no toque). Sem lupa (LB-37, MVP+).
- **Fundo verde-escuro** com vinheta nas quatro telas, com os tokens do `globals.css`; folhagem nova ou cor nova passa pela vitrine `/dev/tokens` ([[identidade-visual]]).
- **Sem rodapé na loja** continua valendo ([[termos-privacidade]]).
- **"Finalizar pedido" com a Geladeira vazia:** a aba abre a página com o estado vazio e "Voltar à Geladeira" ([[checkout]]), sem erro.
- **Acessibilidade:** a barra é `nav` com nome "Principal"; a aba atual tem `aria-current="page"`; o contador tem texto para leitor de tela ("8 cervejas na Geladeira").

## Mudanças para o Front e o Back

- **Front:** troca o componente da barra inferior (4 abas) e o cabeçalho da loja (logo central, ícone da conta à esquerda, Geladeira com contador à direita); atualiza os E2E que procuram "Catálogo" e "Perfil" na barra. A rota de "Finalizar pedido" é a do checkout.
- **Back:** nada.

## Decisões tomadas sem consulta

> [!info] Aplicadas como recomendação a partir do design do Diego (28/11), vetáveis
> - Aba **Produto = catálogo**, com a aba ativa na página da cerveja.
> - **Conta no canto esquerdo do cabeçalho** (ícone de pessoa) em vez de aba.
> - **Carrinho** como ícone único de Finalizar pedido.
> - **Contador só em Início, Geladeira e catálogo**; Produto e Finalizar pedido = voltar + logo.
> - **Ícone de Produto:** garrafa ativa, quatro quadrados inativa.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Front | Barra de 4 abas, cabeçalho novo e folhagens, com testes de componente e E2E de navegação |
