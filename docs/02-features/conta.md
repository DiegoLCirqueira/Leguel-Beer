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
> **Atualização de 1/12 (Conta rica):** o Diego achou a tela "muito simples"; o design novo é `Imagens/design correto/conta_rica_correto.png` e **prevalece sobre `conta_correto.png`** no que conflitar (ver a seção "Conta rica" nas regras). Ordem do Diego em 29/11: o design exato está em `Imagens/design correto/conta_correto.png` (fora do repo); **prevalece sobre as specs antigas e sobre o GPT**. É a tela 8 da lista de redesign (`docs/00-inbox/lista-telas-redesign.md`) e a página `/conta` que já existe (a tela 12 do Figma, "Minha conta", só tinha os links acrescentados por [[dados-pessoais]] e [[enderecos-entrega]]). Cabeçalho e barra: [[layout-loja]]. Entrar, cadastro e sair: [[cadastro-login]]. Termos no [[GLOSSARY]].

## História de usuário

- **Como** cliente logado no celular
- **Quero** ver meus dados, meus endereços e meus pedidos recentes
- **Para** manter meu cadastro em dia e sair da conta quando quiser

## Cenários

```gherkin
# language: pt
Funcionalidade: Minha Conta

  Cenário: Ver meus dados
    Dado que entrei na conta com o nome "Diego Lins", o e-mail "diego.lins@email.com" e a data de nascimento "14/03/2004"
    Quando abro "Minha Conta"
    Então vejo o título "Minha Conta" e a saudação "Olá, Diego!" com o avatar do lúpulo de cartola
    E vejo no cartão "Meus dados" o nome completo, o e-mail, a data de nascimento e o telefone (opcional)
    E vejo o botão "Editar", os cartões "Meus endereços" e "Meus pedidos", "Pedidos recentes", o botão "Sair da conta" e, abaixo dele, os links dos Termos de Uso e da Política de Privacidade

  Cenário: Cartões de endereços e de pedidos com números reais
    Dado que tenho 2 endereços e 3 pedidos, o mais recente "#LB333333" "Em preparo"
    Quando abro "Minha Conta"
    Então o cartão "Meus endereços" diz "2 endereços cadastrados"
    E o cartão "Meus pedidos" diz "Último pedido: #LB333333" com o selo "Em preparo"

  Cenário: Pedidos recentes e "Ver todos"
    Dado que tenho 5 pedidos
    Quando abro "Minha Conta"
    Então "Pedidos recentes" lista só os 3 mais recentes, cada um com número, data, selo do status, total e uma seta
    E ao tocar em "Ver todos" ou no cartão "Meus pedidos" abro "Meus pedidos"
    E ao tocar num pedido abro o detalhe dele ([[acompanhar-pedido]])

  Cenário: Editar leva aos dados pessoais
    Dado que estou em "Minha Conta"
    Quando toco em "Editar"
    Então abro "Dados pessoais"
    E ao salvar volto a "Minha Conta" com os dados novos

  Cenário: Sair da conta
    Dado que estou em "Minha Conta"
    Quando toco em "Sair da conta"
    Então a sessão deste aparelho é encerrada e vou para a tela de boas-vindas
    E ao abrir "Minha Conta" sou levado a "/entrar"

  Cenário: Convidado não vê a conta
    Dado que sou convidado
    Quando abro "Minha Conta"
    Então vou para "/entrar" e volto a "Minha Conta" depois de entrar
```

## Regras de negócio

- **Página:** `/conta`, só com sessão; sem sessão vai a `/entrar` e volta depois ([[cadastro-login]]).
- **Conta rica (1/12, design `conta_rica_correto.png`, vetável):** substitui o desenho de 29/11 nestes pontos.
  - **Cabeçalho:** botão de **voltar à esquerda** (círculo com seta, no lugar do perfil, que aqui seria a própria página), logo central menor, folhagens nos cantos; sem ícone da Geladeira ([[layout-loja]]). A **barra inferior de 3 abas aparece sem nenhuma aba ativa**; o contador fica no selo da Geladeira.
  - **Título:** "Minha Conta" em script ("Conta" em verde-limão, com faíscas dos lados) e o fio com o lúpulo. O texto "Gerencie seus dados, endereços e preferências." sai (não há preferências).
  - **Saudação:** avatar circular com borda verde-limão e o **lúpulo de cartola**, o mascote do logo (imagem fixa e decorativa, sem foto do cliente; não é o ícone `Hop`), "Olá, <primeiro nome>!" com o nome em verde-limão e, abaixo, "Gerencie seus dados, endereços e pedidos." Sem emoji de mão (o desenho não o traz) e sem idade ao lado da data. A partir de 320 px a saudação ocupa no máximo 2 linhas, e o esqueleto de carregamento reserva o espaço do avatar.
  - **Cartão "Meus dados":** ícone, título e o botão **"Editar"** (contorno, com lápis) que abre `/conta/dados-pessoais` ([[dados-pessoais]]). Quatro linhas com ícone, rótulo e valor: **Nome**, **E-mail**, **Data de nascimento** ("dd/mm/aaaa") e **Telefone (opcional)** com a máscara do perfil. Os valores do desenho são exemplo; **valem os dados reais**. Só leitura aqui. **Telefone sem valor:** a linha fica com o rótulo e sem valor.
  - **Dois cartões lado a lado** (com ilustração decorativa, `aria-hidden`; cada um inteiro é um toque de 44 px ou mais, com seta):
    - **"Meus endereços":** "N endereços cadastrados" (singular "1 endereço cadastrado"; sem endereço, "Nenhum endereço cadastrado"), N pela lista de endereços já existente; abre `/conta/enderecos` ([[enderecos-entrega]]).
    - **"Meus pedidos":** "Último pedido: #LB…" com o **selo do status** dele; sem pedido, "Nenhum pedido ainda" e sem selo. Abre `/conta/pedidos` ([[pedidos-cliente]]).
  - **"Pedidos recentes":** seção com ícone de relógio, o link **"Ver todos →"** (leva a `/conta/pedidos`) e **os 3 pedidos mais recentes** (menos, se houver menos; **a seção some sem pedidos**). Cada linha: número ("#LB…"), data e hora ("Hoje, 16:31", "Ontem, 21:14" ou "dd/mm, hh:mm", no fuso de Maceió), **selo do status em cor** (mesmas cores de [[pedidos-cliente]]), total e uma seta; tocar abre o detalhe do pedido ([[acompanhar-pedido]], inclusive "Aguardando pagamento"). Os dados vêm da **rota de lista de pedidos do cliente que já existe** ([[pedidos-cliente]], "API"), usando os 3 primeiros da primeira página; sem rota nova. Os números "#1292" e os valores do desenho são exemplo.
  - **Carregando e erro** dos pedidos: skeleton de 1 linha; em erro, os cartões de endereços e dados aparecem normalmente e a seção traz "Não foi possível carregar seus pedidos." com "Tentar de novo".
- **"Sair da conta":** botão de contorno na cor de erro do tema, com o ícone de saída, no fim da página. Faz o que [[cadastro-login]] já define em "Sair": encerra a sessão deste aparelho, apaga os cookies, apaga a cópia local da Geladeira (que continua salva na conta, [[geladeira]]) e leva à [[boas-vindas]]. O texto do botão passa de "Sair" para **"Sair da conta"**.
- **Acréscimo fora do desenho (decisão do Orchestrator, vetável):** o **rodapé legal** com os links "Termos de Uso" e "Política de Privacidade" no fim de `/conta`, **abaixo de "Sair da conta"**, por exigência de [[termos-privacidade]]. O resto da tela é o desenho.
- **Fundo e folhagens:** verde-escuro com folhagens de lúpulo nos cantos e no rodapé da página, decorativas (`aria-hidden`, sem cobrir nenhum botão).
- **Acessibilidade:** o título é o `h1`; os atalhos e botões têm alvo de 44 px; o ícone e as ilustrações são decorativos.

> [!warning] Reconciliado com o código em 15/12
> A `/conta` na `main` batia com esta spec **exceto** o avatar, que era um ícone de lúpulo (lucide `Hop`, ponto 7 de [[decisoes-pendentes-conta-enderecos]]). **Em 02/01/2027 (#714)** o avatar passou a ser o **lúpulo de cartola** (`/marca/lupulo-cartola.webp`), decisão do Orchestrator, vetável pelo Diego. Falta conferir em celular real. **Entraram também:** o **esqueleto de carregamento** de `/conta` e de Dados pessoais (`loading.tsx`, #528 e `c8f84051`) e a correção do **e-mail longo** no cartão "Meus dados" (a coluna do valor quebra em qualquer ponto e o rótulo tem largura mínima, sem rolagem lateral em 320 e 360 px, `44e84206`). **O botão "Editar" e a rota `/conta/dados-pessoais` entraram no #539** (16/12): depois de salvar, fica na Conta com o aviso "Perfil atualizado", e vindo do checkout volta a `/checkout`.

## Mudanças para o Front e o Back

- **Front:** refaz `/conta` com a Conta rica (cartões, pedidos recentes, voltar à esquerda, 3 abas sem aba ativa, contador só no selo da aba Geladeira), sem o cálculo de idade; texto do botão "Sair da conta"; E2E que procuram o menu antigo, a idade ou "Sair".
- **Back:** nada (perfil, endereços e a lista de pedidos do cliente já existem).

## Fora de escopo

- Preferências, favoritos, Clube e foto do cliente na Conta (o design não os traz). As telas "Meus pedidos" e "Detalhe do pedido" têm spec própria ([[pedidos-cliente]], [[acompanhar-pedido]]).

## Seams de teste

- **Componente** (Vitest): data "Hoje", "Ontem" e "dd/mm" dos pedidos recentes com relógio fixo; contagem de endereços (0, 1, N); sem pedidos; telefone vazio; primeiro nome na saudação com nome composto.
- **E2E** (celular, 360 × 640 e 430 × 932): os cenários acima, a barra sem aba ativa, os 3 pedidos recentes, o toque em "Ver todos" e o contador no selo da Geladeira.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Front | `/conta` no design, com os testes |

Candidatos a ADR: nenhum.
