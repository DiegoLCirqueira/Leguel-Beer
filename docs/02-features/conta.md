---
status: pronto
modulo: conta
card-notion:
prioridade: P1
criado: 2026-11-29
tags:
  - feature
---

# Minha Conta

> [!info] Origem
> Ordem do Diego em 29/11: o design exato está em `Imagens/design correto/conta_correto.png` (fora do repo); **prevalece sobre as specs antigas e sobre o GPT**. É a tela 8 da lista de redesign (`docs/00-inbox/lista-telas-redesign.md`) e a página `/conta` que já existe (a tela 12 do Figma, "Minha conta", só tinha os links acrescentados por [[dados-pessoais]] e [[enderecos-entrega]]). Cabeçalho e barra: [[layout-loja]]. Entrar, cadastro e sair: [[cadastro-login]]. Termos no [[GLOSSARY]].

## História de usuário

- **Como** cliente logado no celular
- **Quero** ver meus dados e chegar aos meus endereços
- **Para** manter meu cadastro em dia e sair da conta quando quiser

## Cenários

```gherkin
# language: pt
Funcionalidade: Minha Conta

  Cenário: Ver meus dados
    Dado que entrei na conta com o nome "Diego Lins", o e-mail "diego.lins@email.com" e a data de nascimento "14/03/2004"
    Quando abro "Minha Conta"
    Então vejo o título "Minha Conta" e a saudação "Olá, Diego!" com o avatar do chapéu de lúpulo
    E vejo no cartão "Meus dados" o nome completo, o e-mail, a data de nascimento com a idade "(22 anos)" e o telefone
    E vejo o botão "Editar", os atalhos "Meus endereços" e "Meus pedidos", o botão "Sair da conta" e, abaixo dele, os links dos Termos de Uso e da Política de Privacidade

  Cenário: Editar leva aos dados pessoais
    Dado que estou em "Minha Conta"
    Quando toco em "Editar"
    Então abro "Dados pessoais"
    E ao salvar volto a "Minha Conta" com os dados novos

  Cenário: Atalho para os endereços
    Dado que estou em "Minha Conta"
    Quando toco em "Meus endereços"
    Então abro "Meus endereços"

  Cenário: Sair da conta
    Dado que estou em "Minha Conta"
    Quando toco em "Sair da conta"
    Então a sessão deste aparelho é encerrada e vou para a tela de boas-vindas
    E ao abrir "Minha Conta" sou levado a "/entrar"

  Cenário: Convidado não vê a conta
    Dado que sou convidado
    Quando abro "Minha Conta"
    Então vou para "/entrar" e volto a "Minha Conta" depois de entrar

  Cenário: Telefone ainda não informado
    Dado que entrei na conta sem telefone no perfil
    Quando abro "Minha Conta"
    Então a linha "Telefone (opcional)" aparece sem valor e o restante dos dados aparece normalmente
```

## Regras de negócio

- **Página:** `/conta`, só com sessão; sem sessão vai a `/entrar` e volta depois ([[cadastro-login]]).
- **Cabeçalho** (design do Diego): o **ícone de pessoa à esquerda é a própria Conta** e fica destacado em verde-limão; logo central; Geladeira com contador à direita; folhagens nos cantos ([[layout-loja]]). **Esta página também mostra o contador** (o desenho o traz; [[layout-loja]] passa a listar a Conta junto de Início, Geladeira e catálogo). A **barra inferior de 4 abas aparece sem nenhuma aba ativa**, porque a Conta não é uma das quatro.
- **Título:** "Minha Conta" em script ("Conta" em verde-limão, com faíscas dos lados), o texto "Gerencie seus dados, endereços e preferências." e um fio com o lúpulo no meio. No MVP **não há preferências** na tela: o texto é o do design e não cria nenhum controle.
- **Saudação:** avatar circular com borda verde-limão e o **chapéu de lúpulo** da marca (imagem fixa, sem foto do cliente), "Olá, <primeiro nome>!" com o nome em verde-limão e um emoji de mão acenando (decorativo, `aria-hidden`), e o texto "Veja e atualize suas informações."
- **Cartão "Meus dados":** título com ícone e o botão **"Editar"** (contorno, com lápis) que abre `/conta/dados-pessoais` ([[dados-pessoais]]). Quatro linhas, cada uma com ícone, rótulo e valor: **Nome completo**, **E-mail**, **Data de nascimento** no formato "dd/mm/aaaa" seguida da **idade** entre parênteses ("(22 anos)"; calculada a cada abertura, com a data de hoje no fuso `America/Maceio`) e **Telefone (opcional)** com a máscara do perfil. Os valores do desenho são exemplo: **valem os dados reais** do perfil. Os dados só são lidos aqui; a edição é em "Dados pessoais".
- **Telefone sem valor:** a linha fica com o rótulo e **sem valor** (não inventa texto). Nome, e-mail e data de nascimento sempre existem para quem tem conta, porque o cadastro os exige ([[cadastro-login]]).
- **"Meus endereços":** cartão com contorno verde-limão, ícone de pino, título "Meus endereços", o texto "Gerencie seus endereços de entrega." e uma seta; abre `/conta/enderecos` ([[enderecos-entrega]]).
- **"Sair da conta":** botão de contorno na cor de erro do tema, com o ícone de saída, no fim da página. Faz o que [[cadastro-login]] já define em "Sair": encerra a sessão deste aparelho, apaga os cookies, apaga a cópia local da Geladeira (que continua salva na conta, [[geladeira]]) e leva à [[boas-vindas]]. O texto do botão passa de "Sair" para **"Sair da conta"**.
- **Acréscimos fora do desenho (decisão do Orchestrator, vetável):** (1) um link **"Meus pedidos"** em `/conta`, no mesmo estilo do cartão "Meus endereços", logo abaixo dele, que abre `/conta/pedidos` ([[pedidos-cliente]], [[acompanhar-pedido]] o exigem); (2) o **rodapé legal** com os links "Termos de Uso" e "Política de Privacidade" no fim de `/conta`, **abaixo de "Sair da conta"**, por exigência de [[termos-privacidade]]. O resto da tela é o desenho.
- **Fundo e folhagens:** verde-escuro com folhagens de lúpulo nos cantos e no rodapé da página, decorativas (`aria-hidden`, sem cobrir nenhum botão).
- **Acessibilidade:** o título é o `h1`; os atalhos e botões têm alvo de 44 px; o ícone e o emoji são decorativos; a idade é lida com a data ("14/03/2004, 22 anos").

## Mudanças para o Front e o Back

- **Front:** refaz `/conta` com este layout e acrescenta o contador no cabeçalho dela; troca o texto do botão para "Sair da conta"; E2E que procuram o menu antigo ou "Sair".
- **Back:** nada (o perfil e o endereço já são lidos pelas rotas existentes).

## Fora de escopo

- Preferências, favoritos, Clube e foto do cliente na Conta (o design não os traz). A tela "Meus pedidos" tem spec própria ([[pedidos-cliente]]).

## Seams de teste

- **Componente** (Vitest): a idade calculada com um relógio fixo (aniversário ainda não chegou, no dia e depois); telefone vazio; primeiro nome na saudação com nome composto.
- **E2E** (celular, 360 × 640 e 430 × 932): os cenários acima, a barra sem aba ativa e o contador no cabeçalho.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Front | `/conta` no design, com os testes |

Candidatos a ADR: nenhum.
