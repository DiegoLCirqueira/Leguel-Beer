---
status: rascunho
modulo: catalogo
card-notion: LB-39
prioridade: P2
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
---

# Chamada do Clube na home (LB-39)

> [!warning] Rascunho vetável: o Spec não decide produto
> Escrito a pedido do Orchestrator (27/12) só para o Diego ver as opções. O Clube é **produto e marca do Diego** (itens 1 e 2 de "Decisões que são do Diego"). Nada aqui entra em código sem o Orchestrator aplicar uma opção como decisão vetável. Conferido contra a `main` com `rg` em 27/12.

## O que existe hoje (conferido)

- **Código:** nenhuma ocorrência de "Clube" em `apps/web/src`, `apps/api/src` ou no schema do Prisma. Não há tabela de plano, assinatura ou cobrança recorrente.
- **Visão do produto** ([[visao]]): o Clube é uma **assinatura** com planos **Mensal, Trimestral e Semestral**, frete grátis e kit do assinante. A própria visão deixa pendente: "vantagens e % de desconto de cada plano do Clube".
- **Corte** ([[mvp-corte]]): o épico E14 (Clube, 11 cards, 40 pontos) é **Pós-MVP**. O **LB-39** (esta chamada, 1 ponto) está no milestone MVP+, mas o corte justifica a exclusão do MVP com "O Clube é Pós-MVP": a chamada **anuncia algo que o épico ainda não entrega**.
- **Specs:** [[home-topo]], [[destaques-home]], [[catalogo]] e [[conta]] listam o banner e a chamada do Clube como **fora de escopo**.
- **Arte:** `Imagens/figma/telas/10-clube-do-leguele.png` (design, **não abri a imagem**), `banner-clube-mobile.webp` e `banner-clube-desktop.webp`, e `clube-caixa.png`, todos fora do repositório. Não sei o que os textos da arte prometem; o nome sugere divulgação do Clube.
- **Contexto do projeto:** é um projeto de portfólio, sem venda real; **não há pagamento nem assinatura recorrente** ([[ADR-024-fluxo-direto-a-pagamento-confirmado]]).

## Opções para o Diego (a recomendada é só uma sugestão do Spec)

| Opção | O que a home mostra | Custo e risco |
| --- | --- | --- |
| **A. Não fazer agora** | nada | zero; o card LB-39 espera o épico do Clube |
| **B. "Em breve" neutro (sugestão do Spec)** | um cartão pequeno "Clube do Leguelé: em breve", **sem preço, sem desconto, sem lista de benefícios, sem botão que leve a lugar nenhum** | 1 ponto; só texto e, se o Diego quiser, a arte; **não promete nada que a visão deixou em aberto** |
| **C. Chamada com benefícios** (frete grátis, kit, planos) | cartão com a arte e os benefícios da visão | **promete o que ainda não existe e cujas regras estão em aberto**; **não recomendado** |
| **D. "Em breve" com lista de espera** (e-mail) | como B, com um campo | **coleta dado pessoal (LGPD)** e exige guardar e tratar o e-mail: item 7 do Diego; **não recomendado** para o portfólio |

> [!info] Por que sugiro B
> É a única que mostra a direção do produto sem afirmar planos, preços ou benefícios (que a visão deixa em aberto) e sem tratar dado pessoal. Se o Diego preferir não anunciar nada antes do épico, **A** é igualmente válida. A escolha é dele.

## Cenários (só da opção B, se escolhida)

```gherkin
# language: pt
Funcionalidade: Chamada "Em breve" do Clube na home

  Cenário: Ver a chamada
    Dado que estou na home
    Então vejo um cartão "Clube do Leguelé: em breve"
    E o cartão não tem preço, desconto, lista de benefícios nem link

  Cenário: Leitor de tela
    Então o cartão é um bloco de texto simples (sem role de alerta nem de status)

  Cenário: Home sem destaques
    Dado que não há cervejas em destaque
    Então a chamada continua visível e a home não vira tela vazia
```

## Regras de negócio (opção B)

- Nenhuma chamada à API e nenhum dado do cliente: é conteúdo estático.
- O texto ("Clube do Leguelé: em breve") é **marca e vetável**; este é o mais neutro possível, não uma decisão.
- Sai da home no dia em que o épico do Clube for planejado; não cria rota `/clube`.

## O que falta fazer (se B)

| Parte | O que | Tamanho |
| --- | --- | --- |
| Decisão | o Diego escolhe A, B, C ou D e o texto | decisão |
| Web | cartão no `ui` e uso na home (vitrine em `/dev/tokens`); conferir que a home não passa a rolar | pequeno |
| Doc | atualizar [[home-topo]] e [[destaques-home]] (hoje listam o Clube como fora) | pequeno |

Total do card: 1 ponto (LB-39). **Depende do Diego:** tudo (produto e marca).

## Fora de escopo

- Qualquer tela, plano, preço, assinatura, pagamento recorrente ou lista de espera do Clube (épico E14, Pós-MVP).
- Banner do Clube e arte `clube-caixa` (marca; ver [[banner-da-home]]).

## Decisões relacionadas

- [[visao]], [[mvp-corte]], [[home-topo]], [[destaques-home]], [[banner-da-home]]
