---
status: pronto
conferido: 2026-12-16
modulo: catalogo
card-notion: https://app.notion.com/p/3fd490a7ac7d81a7b531f26160f4ed1c
prioridade: P0
criado: 2026-10-28
issues:
  - "#23 LB-34"
tags:
  - feature
---

# Destaques da home

> [!info] Origem
> Derivada do card do Notion **LB-34** (#23), parte do épico E3 junto com [[catalogo]] e [[adicionar-do-card]]. O Diego pôs o LB-34 no escopo (pergunta 2 da entrevista do [[catalogo]]); a separação em spec própria, pelo limite de 6 cenários por spec, foi proposta do Spec adotada pelo Orchestrator. Os termos seguem o [[GLOSSARY]].

## História de usuário

- **Como** cliente ou convidado no celular
- **Quero** ver logo na home as cervejas em destaque
- **Para** descobrir rápido o que a Leguelé recomenda sem abrir o catálogo

## Cenários

```gherkin
# language: pt
Funcionalidade: Cervejas em destaque na home

  Cenário: Mostrar no máximo 6 destaques
    Dado 7 cervejas ativas marcadas como destaque, todas com quantidade disponível
    Quando abro a home
    Então vejo a seção "Destaques da Leguelé" com 6 cards, 2 por vez, num carrossel com 3 pontos (um por página de 2 cards)
    E vejo o link "Ver catálogo"

  Cenário: Destaques na ordem de relevância
    Dado cervejas em destaque de categorias diferentes
    Quando abro a home
    Então os destaques aparecem pela ordem das categorias e, dentro da categoria, pelo nome

  Cenário: Destaque esgotado vai para o fim
    Dado uma cerveja em destaque esgotada e outras em destaque com quantidade disponível
    Quando abro a home
    Então a esgotada aparece por último, com o selo "Esgotado"

  Cenário: "Ver catálogo" abre o catálogo
    Dado que estou na home
    Quando toco em "Ver catálogo" na seção de destaques
    Então abro o catálogo sem filtros, ordenado por relevância

  Cenário: Sem destaques
    Dado que nenhuma cerveja ativa está marcada como destaque
    Quando abro a home
    Então a seção "Destaques da Leguelé" não aparece
```

## Regras de negócio

- Entram só cervejas ativas marcadas como destaque, no máximo 6.
- Ordem: a mesma da relevância do [[catalogo]] entre destaques (ordem das categorias e depois o nome), com as esgotadas sempre no fim.
- Com mais de 6 destaques, aparecem os 6 primeiros dessa ordem. O seed tem 8 destaques ([[catalogo]], "Destaques"), então a home mostra 6 e o corte é exercitado com dados reais.
- **Design exato do Diego (28/11):** título "Destaques da Leguelé" em fonte script, link "Ver catálogo →" à direita (substitui "Ver todas") que leva a `/catalogo`; **carrossel horizontal** com rolagem por encaixe, **2 cards visíveis por vez** no celular, e **pontos** abaixo (um por par de cards: 3 pontos com 6 destaques; o ponto da posição atual em verde-limão, os outros apagados); a partir de 1024 px, grade de 3 ou mais colunas, sem pontos. Substitui a grade fixa de 2 colunas.
- **Card do destaque** (design exato): fundo com cena (lúpulo/madeira desfocados, atrás da garrafa), garrafa, nome, "Estilo · volume" (ex.: "IPA · 600 ml"), preço em destaque e botão **"+" verde-limão circular** no canto inferior direito, que é o Adicionar de [[adicionar-do-card]]. Os dados vêm da API; o card do catálogo não muda.
- **Cena rica do card** (nota do Diego, 1/12; implementada no #466): o fundo do card de destaque é uma **cena de adega**, só decoração (`aria-hidden`, sem interferir no toque), feita de **camadas**: **gradientes** (luz quente do centro-esquerda, escurecimento do canto direito e degradê vertical de fundo), uma **tábua de madeira** em tom de malte sob a garrafa (listras finas) e **duas folhagens de lúpulo**, uma no canto superior direito e outra na base direita, longe do nome e do "+". As cores saem dos tokens de `globals.css` (nenhuma cor fixa); folhagem nova passa por `components/ui` e pela vitrine `/dev/tokens` ([[identidade-visual]]). **Contraste:** o texto (nome, estilo, preço) mantém o contraste mínimo sobre a cena; **movimento:** a cena é estática.
- Os cards são os mesmos do catálogo, com o Adicionar de [[adicionar-do-card]].
- **Notas do Diego (1/12), valem acima do design:**
  - **Card inteiro clicável:** tocar em qualquer parte do card (imagem, nome, preço) abre a página do produto; só o "+" não abre, ele adiciona.
  - **Carrossel interativo:** arrasta com o dedo e com encaixe, e **os pontos são clicáveis** (tocar no ponto leva à página de 2 cards correspondente; o ponto atual acompanha a rolagem). Cada ponto é um botão com nome acessível ("Destaques, página N de M").
  - **Altura padronizada:** todos os cards do carrossel têm a mesma altura, qualquer que seja o tamanho do nome ou do estilo (texto longo quebra em até 2 linhas, sem esticar o card).
  - **"+" com animação:** ao tocar, o botão dá um feedback curto (pulso ou toque) antes do aviso; com `prefers-reduced-motion`, sem animação.

## Referência visual

Telas em `Imagens/figma/telas/` (fora do repo), só como referência visual; regras e textos vêm desta spec, normalizados ao padrão aprovado ([[identidade-visual]]).

| Tela | Data do arquivo | Vale para |
| --- | --- | --- |
| `02-inicio.png` | 30/10/2026 | Faixa de categorias, seção "Destaques da Leguelé" e "Ver catálogo" (substituída por `Imagens/design correto/inico_correto.png`) |
| `27-inicio-sem-destaques.png` | 08/11/2026 | Home sem destaques |

**Não entra:** rotação automática, banner do Clube; coração de favoritar (Pós-MVP); preço riscado (promoção ainda sem spec); "Stouts" e "23" na faixa de categorias (são 4 categorias e 16 cervejas); "Mix & Match" e "Carrinho" na barra inferior (o termo é Geladeira). O banner estático do catálogo (LB-32) fica entre categorias e destaques, conforme [[banner-da-home]].

**A tela 27 não vale como está:** sem destaques, a seção some e a home segue com o resto (cenário "Sem destaques"); não vira tela vazia nem mensagem.

O herói, o cabeçalho com o logo e a faixa de categorias da home (ordem do Diego de 21/11) estão em [[home-topo]], que substitui o "Não entra" de 30/10 para o herói; a seção de destaques fica como está aqui.

Contrato, endpoint e fatias: ver "Contrato e fatias" em [[catalogo]].

## Seams de teste

> [!info] Proposta, ainda não combinada com o Diego
> Tirada do plano de testes do card.

- **Seleção dos destaques:** ordem e limite de 6 (integração com banco real).
- **Seção de destaques:** E2E dos cenários desta spec.

## Fora de escopo

- Personalização por cliente.
- Rotação automática de banners (LB-32); o banner estático do catálogo fica antes desta seção, conforme [[banner-da-home]].
- Herói, cabeçalho e faixa de categorias: [[home-topo]].
- Marcar cervejas como destaque no admin (cadastro de cervejas, LB-73).

## Decisões relacionadas

- [[catalogo]]: relevância e regra das esgotadas.
- [[adicionar-do-card]]
- [[mvp-corte]]

## Decisões tomadas sem consulta

Decisões pequenas e fáceis de reverter, tomadas pela política de autonomia do Diego. Qualquer uma pode ser vetada.

- **História de usuário:** escrita a partir do card, que só descreve a tela.
- **Ordem dos destaques:** a relevância do [[catalogo]] aplicada aos destaques; o card pedia uma ordem sem defini-la.
- **Corte em 6:** com mais de 6, entram os 6 primeiros da ordem, então uma esgotada pode ficar de fora.
- **Sem destaques:** a seção não aparece (o card não tratava o caso).
- **"Ver catálogo":** abre o catálogo sem filtros.

## Tickets propostos

Coberto pela issue #23 (ver a reconciliação em [[catalogo]]). Nenhuma issue nova.
