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
- **Quero** o mesmo cabeçalho e a mesma barra de três abas em toda a loja
- **Para** ir da Início à Geladeira e pagar pelo Resumo sem me perder

## Cenários

```gherkin
# language: pt
Funcionalidade: Cabeçalho e barra inferior da loja

  Cenário: Barra inferior flutuante com três abas
    Dado que estou em qualquer página da loja
    Então vejo a barra inferior flutuante em pílula, com "Início", "Produtos" e "Geladeira", nessa ordem
    E a aba da página atual está em lima e as outras em cinza claro
    E cada aba tem ícone e rótulo e alvo de pelo menos 44 px
    E não há aba "Finalizar pedido"

  Esquema do Cenário: Cada aba leva à sua página
    Dado que estou na loja
    Quando toco na aba <aba>
    Então abro <destino>

    Exemplos:
      | aba       | destino                                  |
      | Início    | a home                                   |
      | Produtos  | o catálogo, onde escolho a cerveja       |
      | Geladeira | a Geladeira                              |

  Cenário: Contador no selo da aba Geladeira
    Dado que tenho 8 cervejas na Geladeira
    Quando abro qualquer página da loja
    Então a aba "Geladeira" mostra o selo com o contador "8"
    E com a Geladeira vazia a aba aparece sem selo

  Cenário: Cabeçalho com perfil à esquerda e logo central
    Dado que abro a Início, a Geladeira, o catálogo ou a Conta
    Então vejo à esquerda o botão de perfil com contorno lima e o logo da Leguelé Beer centralizado, menor que no desenho anterior
    E não vejo ícone da Geladeira no cabeçalho
    E tocar no perfil abre "Minha conta" (ou o convite para entrar, se sou convidado)

  Cenário: A aba Produtos fica ativa na página de uma cerveja
    Dado que abro a página de uma cerveja a partir de um card
    Então a aba "Produtos" está destacada
    E o cabeçalho mostra o botão de voltar no lugar do perfil e o logo

  Cenário: Pagar só pelo Resumo da Geladeira
    Dado que tenho cervejas na Geladeira
    Quando abro a Geladeira e toco em "Resumo"
    Então chego ao pagamento pelo botão do Resumo ([[geladeira]], [[checkout]])
    E a barra inferior não tem outro caminho para o pagamento
```

## Regras de negócio

- **A nota do Diego vale sobre o PNG** (1/12): `header_variacao_a.png` mostra o ícone da Geladeira no cabeçalho, mas o Diego achou **redundante** o ícone no topo somado à aba; por isso o cabeçalho **não** tem o ícone, e **só a navegação do mockup** (barra em pílula, 3 abas, perfil com contorno lima) foi aproveitada.
- **Decisão do Diego (1/12, vetável), referência `header_variacao_a.png` (só a navegação).** Substitui as quatro abas e o ícone da Geladeira no cabeçalho de 28/11.
- **Três abas, nesta ordem:** Início, Produtos, Geladeira. **Sem a aba "Finalizar pedido":** o pagamento só se alcança pelo Resumo da Geladeira ([[geladeira]], [[checkout]]). Barra **flutuante em pílula** (solta das bordas, com sombra), fixa na base; **aba ativa em lima**, as outras em cinza claro; ícones: casa, garrafa/quatro quadrados (Produtos, ativa/inativa como antes) e geladeira.
- **Rótulo "Produtos" leva ao catálogo** ([[catalogo]]), e a página de uma cerveja ([[produto]]) mantém a aba destacada. O nome do catálogo continua "Catálogo" nos textos (botão "Ver catálogo").
- **Contador da Geladeira no selo da aba** (soma das unidades, ver [[geladeira]]; sem selo com a Geladeira vazia); **sai do cabeçalho.** Texto para leitor de tela: "8 cervejas na Geladeira".
- **Cabeçalho:** **perfil à esquerda** (botão com **contorno lima**, leva à Conta; ver [[conta]]), **logo central menor** que o do desenho de 28/11 (o valor final é do Front, ao olho, dentro de `logo-cabecalho.webp` em `apps/web/public/loja/`, fundo transparente, sem halo branco), **sem ícone da Geladeira**, folhagens de lúpulo decorativas nos cantos (`aria-hidden`, sem interferir no toque). Nas páginas com botão de voltar (**Produto** e **Finalizar pedido**) o voltar ocupa o lugar do perfil (decisão do Orchestrator, vetável). As telas de acesso seguem com o logo delas (`logo-nome.webp`). Sem lupa (LB-37, MVP+).
- **Página Finalizar pedido:** aberta pelo Resumo; a aba **Geladeira** fica ativa nela (decisão do Spec, vetável).
- **Fundo verde-escuro** com vinheta, com os tokens do `globals.css`; folhagem nova ou cor nova passa pela vitrine `/dev/tokens` ([[identidade-visual]]).
- **Sem rodapé na loja** continua valendo ([[termos-privacidade]]).
- **Barra e conteúdo:** a pílula flutuante não pode cobrir o último item da página; o conteúdo reserva a altura dela.
- **Acessibilidade:** a barra é `nav` com nome "Principal"; a aba atual tem `aria-current="page"`.

## Mudanças para o Front e o Back

- **Front:** troca a barra inferior (pílula flutuante, 3 abas, contador no selo da Geladeira) e o cabeçalho (perfil com contorno lima à esquerda, logo menor, sem ícone da Geladeira); atualiza os E2E que procuram a aba "Finalizar pedido", "Produto" na barra e o contador no topo.
- **Back:** nada.

## Decisões tomadas sem consulta

> [!info] Decisão do Diego (1/12), com complementos do Spec vetáveis
> - **Três abas** (Início, Produtos, Geladeira), barra flutuante em pílula, aba ativa em lima, contador no selo da Geladeira, sem "Finalizar pedido".
> - **Cabeçalho:** perfil à esquerda com contorno lima, logo menor, sem ícone da Geladeira.
> - Do Spec: voltar no lugar do perfil em Produto e Finalizar pedido; aba Geladeira ativa em Finalizar pedido.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Front | Barra flutuante de 3 abas, cabeçalho novo e folhagens, com testes de componente e E2E de navegação |
