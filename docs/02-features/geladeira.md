---
status: pronto
modulo: geladeira
card-notion: https://app.notion.com/p/3fd490a7ac7d812eaddfc4fed1ed0477
prioridade: P0
criado: 2026-10-28
atualizado: 2026-11-10
issues:
  - "#61 LB-124"
  - "#54 LB-47"
  - "#56 LB-49"
  - "#57 LB-50"
  - "#58 LB-51"
  - "#59 LB-52"
tags:
  - feature
---

# Geladeira

> [!info] Origem
> Item 3 da [[sequencia-telas]] (grupo C). Derivada dos cards do Notion **LB-124** (#61, garrafas recortadas), **LB-47** (#54, persistir localmente e na conta), **LB-49** (#56, prateleiras por estilo), **LB-50** (#57, alterar e remover), **LB-51** (#58, resumo em bottom sheet) e **LB-52** (#59, revalidar no servidor), do estúdio de garrafas e da tela 24 (decisão do Diego, 08/11). Adicionar direto do card (LB-35, #24) fica em [[adicionar-do-card]]; o seletor da página de produto (LB-42, #84) em [[produto]]. Spec fechada pelo Spec em 10/11, em modo autônomo ([[ADR-016-ciclo-continuo-da-banda]]): o que o card não definia virou recomendação aplicada, listada em "Decisões tomadas sem consulta". Os termos seguem o [[GLOSSARY]].

## História de usuário

- **Como** cliente ou convidado no celular
- **Quero** ver as cervejas que escolhi arrumadas numa geladeira com uma prateleira por categoria, ajustar as quantidades e conferir o total
- **Para** acompanhar a compra de um jeito visual, reconhecer a identidade da Leguelé e seguir para o checkout com preços e estoque certos

## Cenários

```gherkin
# language: pt
Funcionalidade: Geladeira em prateleiras por categoria

  Esquema do Cenário: Arrumação da prateleira
    Dado que a Geladeira tem <itens>
    Quando abro a Geladeira
    Então a prateleira <prateleira> mostra <resultado>

    Exemplos:
      | itens                                      | prateleira | resultado                                                                                   |
      | 4 Maré Alta                                | IPA        | 4 garrafas lado a lado e nenhuma garrafa fantasma                                           |
      | 2 Maré Alta                                | IPA        | 2 garrafas lado a lado e 2 garrafas fantasma                                                |
      | 6 Maré Alta                                | IPA        | 4 garrafas na frente e 2 na fileira de trás, atrás da 1ª e da 2ª                            |
      | 3 Maré Alta e depois 1 Leguelé Carnaval    | IPA        | a fila da Maré Alta na 1ª posição, a Leguelé Carnaval na 2ª e 2 garrafas fantasma           |
      | 5 Maré Alta e depois 1 Leguelé Carnaval    | IPA        | a fila da Maré Alta com 3 garrafas desenhadas e a etiqueta "×5"                             |
      | nenhuma Lager                              | Lager      | 4 garrafas fantasma, cada uma lida como "Adicionar Lager"                                   |

  Cenário: Adicionar pela garrafa fantasma, sem sair da Geladeira
    Dado uma garrafa fantasma na prateleira Frutas
    Quando toco nela
    Então vejo na própria Geladeira a lista "Adicionar Frutas" com as cervejas ativas de Frutas
    E ao tocar em "Adicionar" na Cupuaçu Ale a lista fecha e a garrafa dela cai e balança na prateleira
    E vejo o toast "Cupuaçu Ale foi para a geladeira" com "Desfazer"

  Esquema do Cenário: Alterar a quantidade e remover
    Dado que a Geladeira tem 2 Maré Alta e 1 Ponta Verde Pilsen
    Quando <acao> no resumo
    Então <resultado>

    Exemplos:
      | acao                                       | resultado                                                                                                  |
      | toco em "+" da Maré Alta                   | a Maré Alta passa a 3 unidades, as garrafas dela balançam e o subtotal vai a R$ 119,90                     |
      | toco em "−" da Ponta Verde Pilsen          | a Ponta Verde Pilsen sai da Geladeira e vejo o toast "Ponta Verde Pilsen saiu da geladeira" com "Desfazer" |
      | toco em "Remover" da Maré Alta             | a Maré Alta sai da Geladeira e vejo o toast "Maré Alta saiu da geladeira" com "Desfazer"                   |
      | toco em "Remover" da Maré Alta e depois em "Desfazer" | a Maré Alta volta com 2 unidades, na mesma posição                                              |

  Cenário: Barra do subtotal e resumo
    Dado que a Geladeira tem 2 Maré Alta de R$ 32,00 e 1 Cupuaçu Ale de R$ 26,50
    Então vejo na barra fixa "Subtotal (3 itens)" com R$ 90,50, e o botão "Resumo"
    E não vejo a linha "Pagamento (visual)"
    Quando toco em "Resumo"
    Então abro o resumo da Geladeira com "Subtotal (3 itens)" R$ 90,50
    E vejo no frete "Informe seu endereço para calcular o frete"
    E vejo "Finalizar compra" e "Continuar comprando" lado a lado
    Quando toco em "Finalizar compra"
    Então abro a página Finalizar pedido
    E se sou convidado vou a "/entrar" e volto ao Finalizar pedido depois de entrar
    E com a Geladeira vazia a barra do subtotal não aparece

  Esquema do Cenário: Revalidação no servidor ao abrir a Geladeira
    Dado que coloquei 2 Maré Alta na Geladeira a R$ 32,00
    E depois <mudanca>
    Quando abro a Geladeira
    Então <resultado>

    Exemplos:
      | mudanca                                       | resultado                                                                                          |
      | o preço dela passou a R$ 30,00                | vejo R$ 30,00 e o aviso "O preço de Maré Alta mudou"                                               |
      | ela foi desativada                            | ela sai da Geladeira e vejo o aviso "Maré Alta não está mais disponível"                           |
      | ela esgotou                                   | ela sai da Geladeira e vejo o aviso "Maré Alta não está mais disponível"                           |
      | a quantidade disponível dela passou a 1       | ela fica com 1 unidade e vejo o aviso "A quantidade de Maré Alta foi ajustada para 1"              |

  Esquema do Cenário: A Geladeira continua onde eu estiver
    Dado que <quem> com 2 Maré Alta na Geladeira
    Quando <acao>
    Então a Geladeira continua com 2 Maré Alta

    Exemplos:
      | quem                                    | acao                                                       |
      | sou convidado                           | recarrego o site                                           |
      | entrei na minha conta no celular        | entro na mesma conta no computador                         |
      | sou convidado e minha conta está vazia  | entro na minha conta                                       |
```

## Regras de negócio

### Persistência (LB-47)

- **Convidado:** a Geladeira fica só no navegador (armazenamento local), num formato com número de versão. Formato desconhecido ou inválido é descartado e a Geladeira começa vazia, sem erro na tela.
- **Cliente (logado):** a Geladeira fica na conta e vale em qualquer aparelho. O navegador mantém uma cópia local para a mudança aparecer na hora; o servidor do site manda a Geladeira inteira para a API a cada mudança. Sem rede, a cópia local continua valendo e é enviada de novo quando a rede volta (ou na próxima mudança). Entre dois aparelhos vale a última gravação.
- **Ao entrar na conta:** se a Geladeira da conta estiver vazia e a do convidado não, a do convidado passa para a conta. Se a da conta tiver itens, vale a da conta e a do convidado é descartada. Somar as duas é o LB-48 (#55, MVP+).
- **Ao sair da conta:** a cópia local é apagada; a Geladeira continua salva na conta.
- **Só cervejas avulsas.** Packs do Mix & Match são Pós-MVP ([[mvp-corte]]).
- A Geladeira guarda, por cerveja, só a quantidade e o preço que o cliente viu; nome, imagem e preço atual vêm sempre da API.
- **Contador do header** ([[catalogo]], LB-15): soma das unidades na Geladeira. Só aparece depois de ler a cópia local, para o HTML do servidor e o do navegador não divergirem.

### Prateleiras (LB-49)

- `/geladeira`, a aba Geladeira da barra inferior da loja. Uma prateleira por categoria, de cima para baixo na ordem das categorias do catálogo (IPA, Frutas, Malt, Lager). A moldura tem 4 prateleiras; o catálogo do MVP tem 4 categorias de 4 cervejas ([[catalogo]], "Catálogo do MVP").
- Cada prateleira tem 4 posições na frente. Arrumação:
  - 1 rótulo: garrafas lado a lado; da 5ª unidade em diante formam fileiras atrás (a 5ª atrás da 1ª, a 6ª atrás da 2ª e assim por diante);
  - 2 a 4 rótulos: cada rótulo vira uma fila (uma garrafa atrás da outra) e os rótulos ficam lado a lado, na ordem em que entraram na Geladeira.
- Profundidade desenhada: no máximo 3 fileiras. Acima disso, as garrafas extras não são desenhadas e a etiqueta mostra o total ("×5").
- Garrafas de trás menores, mais escuras e deslocadas para a esquerda (medidas do estúdio: escala −10% e brilho −30% por fileira, recuo de 30 px na moldura de 710 px).
- **Garrafa fantasma** em cada posição livre: silhueta tracejada com "+", lida como "Adicionar <categoria>"; **área de toque de no mínimo 24 px e, idealmente, 44 px**, estendendo a área clicável (invisível) **sem sobrepor a da garrafa fantasma vizinha**, mesmo quando a Geladeira está pequena (320 × 568); ao tocar, abre na própria Geladeira a lista de adicionar (abaixo), sem trocar de página. Com 1 rótulo, as posições livres são 4 menos as unidades (mínimo 0); com 2 ou mais, 4 menos o número de rótulos.
- **Adicionar na Geladeira** (ordem do Diego, 21/11; formato escolhido pelo Spec, o mais simples, vetável): tocar numa garrafa fantasma abre o `BottomSheet` "Adicionar <categoria>" com as cervejas ativas daquela categoria, na ordem do [[catalogo]]. Cada linha tem a miniatura da garrafa, o nome, o preço e o botão "Adicionar" (esgotada: botão desabilitado e selo "Esgotado"). "Adicionar" põe 1 unidade, **fecha a lista** e deixa a animação da garrafa nova (cai com quique e balanço) acontecer na prateleira; para mais unidades, toca-se de novo numa fantasma ou no "+" do resumo. É a mesma operação "adicionar com limite" de [[adicionar-do-card]]: mesmo toast com "Desfazer", mesmo limite "Só temos N unidades" (o toast aparece acima do sheet, que continua aberto nesse caso), mesma persistência. **Geladeira cheia (50 cervejas diferentes, `ITENS_MAXIMOS_NA_GELADEIRA`):** tocar em "Adicionar" de uma cerveja que ainda não está nela mostra o toast "A Geladeira está cheia.", não adiciona e mantém a lista aberta; cerveja que já está nela continua podendo ganhar unidades. Sem posição livre (prateleira cheia), não há fantasma e se adiciona pelo "+" do resumo ou pelo catálogo. Os dados vêm da mesma API do catálogo; a lista não tem busca nem filtro. Com `prefers-reduced-motion: reduce`, a garrafa só aparece, sem cair.
- **Prateleira sempre clicável** (nota do Diego, 1/12): **a prateleira inteira abre a lista "Adicionar <categoria>"**, mesmo quando já tem cervejas diferentes ou todas as 4 posições ocupadas; a garrafa fantasma deixa de ser o único alvo. A prateleira tem um botão com nome "Adicionar <categoria>" que **cobre a prateleira como camada irmã sobreposta** (a placa "×N" e as garrafas ficam sobre o botão e não capturam o toque; o toque na prateleira inteira e o nome acessível são os desse botão); a lista é a de sempre e, com a prateleira cheia, adicionar soma 1 unidade a uma cerveja já presente ou a uma nova da categoria (o limite de 50 cervejas diferentes vale).
- **Acessibilidade da lista de adicionar:** é um diálogo com nome "Adicionar <categoria>" (`aria-labelledby` no título). Ao abrir, o foco vai para o título; Esc e o botão de fechar fecham; ao fechar, o foco volta para um elemento que ainda existe (o título da prateleira, já que a garrafa fantasma tocada some ao adicionar ou muda de lugar; se não adicionou, volta à própria fantasma). A miniatura da garrafa tem `alt=""` (o nome já está na linha). O toast mora numa região `aria-live="polite"` **fora** do diálogo, para ser anunciado também com o sheet aberto, e não leva o foco.
- **Base da moldura** (design exato do Diego, 28/11, substitui o texto liso): o painel escuro embaixo da última prateleira mostra o letreiro **"Leguelé Beer" em neon verde-limão**, com halo de brilho e folhas de lúpulo nas duas pontas, centralizado, desenhado por cima da moldura (não na imagem; acompanha a escala dela). É decorativo: `aria-hidden`, não é link nem botão. Com `prefers-reduced-motion: reduce` o brilho fica fixo, sem pulsar.
- **Profundidade do letreiro** (nota do Diego, 1/12): além da inclinação, o letreiro ganha **profundidade** (camadas de brilho e sombra que o descolam do painel, como neon fixado nele), sem perder a nitidez e sem desfoque; com `prefers-reduced-motion`, fica estático.
- **Perspectiva do letreiro** (ordem do Diego, 30/11): o letreiro "Leguelé Beer" **segue a inclinação (perspectiva) do painel inferior da moldura**, com `perspective` e `rotateY` de cerca de **4°** e `skewY` de cerca de **−2,1°**, **no mesmo plano da geladeira**, **nítido** (sem desfoque) e **proporcional à moldura**, com as medidas em `cqw` (unidade de container da moldura), para acompanhar a escala em qualquer tamanho. Os ângulos são aproximados e se ajustam ao olho até o letreiro parecer pintado no painel.
- **Placa e faixa da prateleira** (design exato do Diego, 28/11, substitui a "faixa" retangular): cada cerveja na prateleira tem uma **placa em pílula** verde-escura, borda verde-clara, logo abaixo do grupo de garrafas e alinhada a ele, com o nome em branco e o **selo "×N" verde-limão no canto superior direito** da pílula (ex.: "Jaraguá ×2", "Carnaval ×4", "Maré Alta ×1", "Cajupá Sour ×1"). **Em 390 × 844 e maiores o nome da placa aparece completo** (ex.: "Cajupá Sour"); **em telas menores** a placa usa o **apelido curto** da cerveja, dado pela regra de **`apelidosDaPrateleira`** (a do código): a prateleira tem **até 3 placas**; o apelido tem **2 palavras se elas couberem em 11 letras**, senão a **1ª palavra** (sempre sem o prefixo "Leguelé" e sem a sigla do estilo); onde a 1ª palavra se repete, vale a **palavra distintiva** (depois do prefixo comum); se ainda sobrar repetido, o nome inteiro, cortado com reticências se não couber. **"Nome completo" quer dizer o nome sem o prefixo "Leguelé"** (ex.: "Cajupá Sour", "Carnaval"). **Leitura mínima:** em **320 × 568** a placa tem texto de **pelo menos 9 px** (sem rolagem, 11 px não cabe) e o selo "×N" inteiro, sem cobrir a garrafa; como o texto fica pequeno ou abreviado, **o nome completo continua disponível** num **texto só para leitor de tela (`sr-only`)** dentro da placa, já que `aria-label` em elemento sem papel não funciona bem, e no `title` da placa como extra. **O piso de 9 px é decisão do Orchestrator, vetável pelo Diego.** Com 1 rótulo e poucas garrafas a placa fica abaixo da garrafa (à esquerda). **Prateleira de categoria vazia:** uma pílula centralizada com o ícone de lúpulo e o texto "Toque no + para escolher uma **<Categoria>**" (a categoria em negrito: Malt, Lager...), mesma família visual das placas; as silhuetas tracejadas com o "+" verde-limão circular ficam acima, 4 por prateleira, e tocar numa delas abre a lista de [[adicionar-do-card]] (ver "Adicionar na Geladeira"). Uma prateleira com cerveja e posições livres mostra a placa e as silhuetas que sobram.
- **Geladeira vazia:** as 4 prateleiras só com garrafas fantasma e sem a barra do resumo.
- **Animações** só com `transform` e `opacity`: a garrafa nova cai com quique e balanço; ao aumentar a quantidade, as garrafas do rótulo balançam apoiadas na base, escalonadas; a garrafa que sai some em 300 ms. Com `prefers-reduced-motion: reduce`, nada se move: as garrafas aparecem e somem sem animação.
- **Leitor de tela:** cada prateleira é uma região com o nome da categoria; cada rótulo é lido como "<nome>, <N> unidades, <total>" (ex.: "Maré Alta, 2 unidades, R$ 64,00"; singular "1 unidade").
- **Tamanho** (design exato do Diego, `geladeira_correto.png`; **substitui a regra de 28/11 que mandava rolar a área**): a Geladeira **cabe inteira, sem rolagem vertical nem horizontal, em todos os tamanhos**, de **320 × 568 a 430 × 932** e também **em paisagem curta** (ex.: 640 × 360). A **moldura escala pela altura disponível** entre o cabeçalho e a barra do resumo (ou a barra inferior da loja, quando a Geladeira está vazia e a barra do resumo não aparece), mantendo a proporção da arte vigente (ver "Moldura") e centralizada; em telas altas e estreitas a largura é que limita. A barra do resumo (subtotal e "Resumo") e a barra inferior da loja ficam fixas e **não cobrem a moldura**: a moldura termina acima delas. Não há rolagem *dentro* das prateleiras (cada uma mostra suas garrafas inteiras; ver Fora de escopo). A partir de 1024 px, duas colunas: Geladeira à esquerda e resumo fixo à direita, e a moldura também escala pela altura.

### Imagens das garrafas (LB-124)

- Uma imagem por cerveja: foto da garrafa de frente, fundo transparente, recortada em caixa justa (sem margem), com a base na borda inferior da imagem (eixo do balanço). Os tamanhos variam de foto para foto (as 9 atuais vão de 110 a 149 px de largura e de 391 a 452 px de altura); o site alinha todas pela base. No site, WebP com no máximo 40 KB.
- A mesma imagem serve ao card, à página de produto e à Geladeira (o `imagemUrl` da cerveja). Arquivos em `apps/web/public/cervejas/<slug>.webp`; o seed preenche o `imageUrl` das cervejas que têm imagem. O cadastro de imagem pelo admin é o LB-73 (item 8).
- **Imagem padrão da categoria**, para cerveja sem imagem: garrafa sem rótulo, com o contorno da garrafa fantasma preenchido na cor do selo da categoria (tokens do `StyleBadge`), uma por categoria, com o mesmo enquadramento.
- **Fotos do Diego** (decisão do Diego, 2026-11-12, [[catalogo]], "Catálogo do MVP"): o site usa as fotos das garrafas do Diego, mesmo com rótulo que traz marca de terceiros. Entram as 9 que têm foto (PR #249): Maré Alta, Leguelé Carnaval, Leguelé Maceió IPA, Cupuaçu Ale, Cajupá Sour, Avermelhou, Leguelé Kölsch, Leguelé Cream Ale e Leguelé Comendador. As outras 7 (Jaraguá Hazy IPA, Umbu Gose, Graviola Witbier, Rapadura Brown Ale, Barra Nova, Pajuçara Amber Ale e Ponta Verde Pilsen) entraram com o PR #267.
- **Moldura:** a imagem da geladeira do estúdio (710 × 1573), extraída para `apps/web/public/geladeira/`, com o parapeito de cada prateleira redesenhado por cima das garrafas, como no estúdio. **Proporção:** vale a da **arte vigente** (710 × 1573, cerca de 0,451 de largura por altura); o desenho do Diego (`geladeira_correto.png`) mostra uma geladeira mais larga, cerca de 0,52. **Uma arte nova da moldura (a pedir) muda a constante da proporção** no código e esta frase; até lá, o que vale é a arte vigente.

### Alterar e remover (LB-50)

- No resumo, cada cerveja tem o `Stepper` (de 1 até a quantidade disponível) e o botão "Remover" (ícone de lixeira, alvo de 44 px). "+" no limite mostra "Só temos N unidades" e nada muda, como em [[adicionar-do-card]].
- "−" com 1 unidade e "Remover" tiram a cerveja e mostram o toast "<nome> saiu da geladeira" com "Desfazer" por 5 segundos; "Desfazer" devolve a cerveja com a quantidade e a posição de antes.
- Só o toque mais recente pode ser desfeito: um toast novo substitui o anterior.

### Resumo (LB-51)

- No celular, barra fixa acima da barra inferior (design exato do Diego, 28/11) com o ícone de carrinho, "Subtotal (N itens)" e o valor em destaque, o botão verde-limão **"Resumo >"** (no lugar de "Ver resumo"). **Sem a linha "Pagamento (visual)"** (nota do Diego, 1/12): a tela da Geladeira não fala de pagamento; o caminho é Geladeira → Resumo → "Finalizar compra" ([[checkout]]). O toque em "Resumo" abre o `BottomSheet` "Resumo da Geladeira" (tela 24). A partir de 1024 px, o resumo é a coluna da direita, sem sheet.
- Para cada cerveja: imagem, selo da categoria, nome, "estilo • teor • volume", `Stepper`, "Remover", preço unitário ("R$ 32,00 un.") e total da linha.
- Totais: "Subtotal (N itens)", em que N é a soma das unidades ("1 item" no singular); frete; e "Total", igual ao subtotal enquanto não houver frete.
- **Frete:** até existir endereço e cálculo de frete (item 4 da [[sequencia-telas]]), a linha mostra "Informe seu endereço para calcular o frete" e o Total não inclui frete. Com o item 4, passa a mostrar o frete estimado pelo endereço padrão e "Grátis" a partir de R$ 150,00 ([[checkout]]). O valor final é sempre recalculado no servidor ao criar o pedido.
- **Scrollbar invisível** (nota do Diego, 1/12): o Resumo rola quando a lista é longa, mas **sem barra de rolagem visível** (`scrollbar-width: none` e equivalentes; a rolagem por toque e por teclado continua).
- Botões **lado a lado, na mesma linha** (nota do Diego, 1/12): "Finalizar compra" (primário) e "Continuar comprando" (contorno), cada um com metade da largura, alvos de 44 px; em 320 px o texto pode quebrar em duas linhas, sem estourar. "Finalizar compra" leva a `/checkout`, e "Continuar comprando" leva a `/catalogo`. "Finalizar compra" está ativo (item 5) e leva à etapa Entrega do checkout; com a Geladeira vazia, o checkout devolve o cliente à Geladeira ([[checkout]]); exigir login ao finalizar é o LB-31 (#46).

### Revalidação no servidor (LB-52)

- O servidor é a fonte de preço, estoque e situação da cerveja. Ao abrir a Geladeira (e, no item 5, ao iniciar o checkout), o site manda os itens para a API e aplica o que ela devolve.
- Ajustes, cada um com um aviso na lista de avisos no topo da Geladeira (região `role="status"`), que some ao sair da página:
  - preço atual diferente do preço que o cliente viu: atualiza o preço e avisa "O preço de <nome> mudou";
  - cerveja inativa, inexistente ou esgotada: tira da Geladeira e avisa "<nome> não está mais disponível";
  - quantidade maior que a disponível: reduz e avisa "A quantidade de <nome> foi ajustada para <N>".
- Depois do aviso, o preço visto passa a ser o atual: o mesmo aviso não se repete na próxima abertura.

### Fora de escopo

- Busca, filtro, escolha de quantidade e várias cervejas de uma vez na lista de adicionar da Geladeira.
- Arrastar garrafas entre prateleiras, rolagem dentro das prateleiras e animações extras (luz piscando, balanço do ícone no header).
- Packs do Mix & Match na Geladeira (Pós-MVP).
- Somar a Geladeira do convidado com a da conta ao entrar (LB-48, #55, MVP+).
- Cupom de desconto (LB-53, MVP+), favoritar (Pós-MVP) e "Limpar geladeira" (botão da tela 24 sem card no backlog).
- Cálculo de frete e endereço padrão (item 4), checkout e exigência de login ao finalizar (item 5, LB-55 e LB-31).
- Reserva de estoque (LB-56, #32): até ela existir, a quantidade disponível é o estoque.
- **Fotos das 7 cervejas novas** (follow-up do LB-124): (Jaraguá Hazy IPA, Umbu Gose, Graviola Witbier, Rapadura Brown Ale, Barra Nova, Pajuçara Amber Ale e Ponta Verde Pilsen) entraram com o PR #267, só com a imagem e o seed. Os rótulos com marca de terceiros não precisam mais ser refeitos (decisão do Diego, 2026-11-12).

## Referência visual

Fora do repo, só como referência visual; regras e textos vêm desta spec, normalizados ao padrão aprovado (Figtree e Kaushan Script, tokens do `globals.css`, `Button`, `Stepper`, `StyleBadge`, `BottomSheet`, `Toast`, alvos de 44 px; ver [[identidade-visual]]).

| Arquivo | Data | Vale para |
| --- | --- | --- |
| `Imagens/estudio-garrafas.html` | 29/10/2026 | Moldura, posições, profundidade, faixa das prateleiras, garrafa fantasma e animações. Medidas da moldura de 710 × 1573: linhas das prateleiras, início das posições (x = 134), largura da posição (121), altura da garrafa (200) e parapeitos nas constantes `LINES`, `RAIL`, `IX`, `CW`, `BH` e `RISE` do script |
| `Imagens/figma/telas/24-resumo-da-geladeira.png` | 08/11/2026 | Resumo em bottom sheet no celular |

**Do estúdio não entram:** o painel 3D, os controles de ajuste e de salvar, a lista de cervejas com "+" e "−" ao lado da geladeira (no site, o ajuste fica no resumo) e o toque no fantasma adicionando direto (no site, ele abre a lista de adicionar da categoria, na própria Geladeira). As 16 garrafas do estúdio são de uma lista antiga; vale o catálogo de [[catalogo]].

**Da tela 24 não entram (vale a spec):** cupom, coração de favoritar, lupa no header, "Limpar geladeira", "Ir para pagamento" (vale "Finalizar compra", porque a primeira etapa do checkout é a Entrega), "Frete (estimado) R$ 12,90" antes do item 4, a barra de status do iPhone e o contador "2" do header (o contador soma as unidades: 3).

## Contrato compartilhado (`@leguele/shared`, pasta `geladeira/`)

Estado do código em 10/11 (`main` 2b48d60): existem `cervejaCardSchema` (com `quantidadeDisponivel`, `esgotada` e `imagemUrl`), `formatPriceBRL`, o modelo `Beer` com `imageUrl` e `stock`, e no site `Stepper`, `Toast`, `BottomSheet`, `CardCerveja` (Adicionar desabilitado), `LojaHeader` (contador por prop) e `LojaTabBar` (aba `/geladeira`). Não existe nada da Geladeira.

Num **PR próprio e primeiro**, só em `@leguele/shared`, com testes (feito pelo Back):

- **`QUANTIDADE_MAXIMA_POR_ITEM`** (99) e **`ITENS_MAXIMOS_NA_GELADEIRA`** (50): limites de sanidade da entrada, abaixo dos quais vale a quantidade disponível.
- **`itemDaGeladeiraSchema`:** `cervejaId` (texto), `quantidade` (inteiro de 1 a 99) e `precoVistoCentavos` (inteiro não negativo).
- **`geladeiraRequestSchema`:** `{ itens }`, lista de até 50 `itemDaGeladeira`, sem `cervejaId` repetido (refine), na ordem em que as cervejas entraram.
- **`ajusteDaGeladeiraSchema`:** união discriminada por `tipo`:
  - `"preco-mudou"`: `cervejaId`, `nome`, `precoVistoCentavos`, `precoAtualCentavos`;
  - `"indisponivel"`: `cervejaId`, `nome` (nulo quando a cerveja não existe; nesse caso não há aviso na tela);
  - `"quantidade-reduzida"`: `cervejaId`, `nome`, `quantidadeAnterior`, `quantidadeAtual` (de 1 até a anterior − 1).
- **`itemValidadoSchema`:** `cerveja` (`cervejaCardSchema`), `quantidade` (de 1 até `cerveja.quantidadeDisponivel`) e `totalCentavos` (= `quantidade × cerveja.precoCentavos`, refine).
- **`geladeiraResponseSchema`:** `itens` (validados, na ordem de entrada, sem as cervejas removidas), `ajustes`, `quantidadeTotal` (soma das unidades) e `subtotalCentavos` (soma dos totais), ambos conferidos por refine.
- **`resumirGeladeira(itens)`:** função pura que devolve `{ quantidadeTotal, subtotalCentavos }`, usada pela API e pelo site.

Endpoints ([[ADR-009-guard-global-fechado]], [[ADR-010-validacao-com-zod]]); erro de entrada no contrato de erros da API (400):

| Rota | Acesso | Corpo | Resposta |
| --- | --- | --- | --- |
| `POST /geladeira/validar` | `@Public()` (convidado) | `geladeiraRequest` | `geladeiraResponse`; não grava nada |
| `GET /me/geladeira` | autenticado | — | `geladeiraResponse` da Geladeira salva, já revalidada; os ajustes também são gravados |
| `PUT /me/geladeira` | autenticado | `geladeiraRequest` | substitui a Geladeira inteira (idempotente) e devolve `geladeiraResponse` |

A Geladeira da conta é sempre a do dono do token: as rotas `/me` não recebem id de cliente nem de Geladeira. Pela [[ADR-012-sessao-em-cookies-httponly]], o site chama `GET` e `PUT /me/geladeira` só pelo servidor do site (Server Actions ou rotas do Next), nunca do navegador; `POST /geladeira/validar` também passa pelo servidor do site, por uniformidade.

**Banco (Back):** Geladeira com um registro por perfil (único) e itens com cerveja, quantidade (CHECK > 0), preço visto em centavos (CHECK ≥ 0), posição de entrada e par Geladeira–cerveja único. Migration só aditiva. Cerveja desativada continua na Geladeira salva até a próxima revalidação, que a tira.

**Armazenamento local (Front):** `{ versao: 1, itens: [{ cerveja: CervejaCard, quantidade }] }`, validado com os schemas de `@leguele/shared` ao ler; o preço visto é `cerveja.precoCentavos`. A cópia local é atualizada com cada `geladeiraResponse`.

## Componentes novos

Em `apps/web/src/components/ui`, cada um na vitrine `/dev/tokens` ([[identidade-visual]], "Componentes reutilizáveis"), nunca dentro da tela:

- moldura da Geladeira, prateleira, garrafa (com profundidade e animações) e garrafa fantasma;
- faixa da prateleira;
- linha de item do resumo (imagem, selo, dados, `Stepper`, "Remover", preços);
- bloco de totais do resumo e barra fixa do resumo;
- lista de avisos da revalidação;
- imagem de garrafa com a imagem padrão da categoria quando não houver `imagemUrl`.

Os demais já existem: `StyleBadge`, `Stepper`, `Toast`, `BottomSheet` e `Button`.

## Seams de teste

> [!info] Proposta do Spec, aplicada como recomendação (10/11), vetável pelo Diego

- **Arrumação:** função pura de arrumação (coluna e profundidade de cada garrafa) e de posições livres: 1 rótulo com 1, 4, 5 e 13 unidades; 2 a 4 rótulos; ordem de entrada; corte na 3ª fileira (unitário, no site).
- **Operações da Geladeira:** adicionar com limite, alterar, remover, desfazer, aplicar uma `geladeiraResponse`, ler armazenamento inválido como vazio, e a regra de "ao entrar na conta" (unitário, no site).
- **Contrato:** schemas e `resumirGeladeira`, incluindo `cervejaId` repetido, quantidade 0 e 100, total que não bate (unitário, no shared).
- **Revalidação na API:** caso de uso com repositório fake para preço mudou, inativa, inexistente, esgotada e quantidade reduzida, e os quatro juntos na ordem de entrada (unitário); `POST /geladeira/validar` sem token (HTTP).
- **Geladeira da conta:** `GET`/`PUT /me/geladeira` com banco real; sem token dá 401; o `PUT` de um cliente não muda a Geladeira de outro; `PUT` repetido dá o mesmo resultado (integração e HTTP).
- **Sincronização no site:** falha da Server Action mantém a cópia local e reenvia depois (teste de componente com a action simulada, inclusive rejeitando).
- **Tamanho** (E2E, 320 × 568, 360 × 640, 390 × 844, 430 × 932 e paisagem 640 × 360): a página **não rola** (altura do documento igual à da tela, sem rolagem horizontal); a moldura inteira, as quatro prateleiras e o letreiro ficam visíveis e **acima** da barra do resumo e da barra inferior; a moldura mantém a proporção 710 × 1573; em 390 × 844 os nomes das placas aparecem **completos** (ver "Placa e faixa da prateleira"). Não há cenário Gherkin próprio: a spec já está nos 6 cenários.
- **Adicionar na Geladeira** (componente e E2E): a fantasma abre a lista da categoria sem mudar a URL, com o nome do diálogo, o foco dentro dela e o retorno do foco ao fechar; a miniatura com `alt` vazio; na 51ª cerveja diferente, "A Geladeira está cheia." sem adicionar e com a lista aberta; esgotada desabilitada; "Adicionar" fecha a lista, põe 1 unidade e mostra o toast com "Desfazer"; no limite, "Só temos N unidades" e nada muda; o texto "Leguelé Beer" aparece na base da moldura, sem ser lido pelo leitor de tela.
- **Telas:** prateleira (profundidade, "×N", fantasma, rótulo acessível, imagem padrão), resumo e avisos (componente); cenários desta spec em 360 × 640 e 1280 × 800, com movimento reduzido no cenário de balanço (E2E). Medidas de layout rodam também no container Playwright Linux ([[licoes-aprendidas]], 2026-11-08).

## Fatias, com dono e ordem

| # | Card | Dono | O que entrega |
| --- | --- | --- | --- |
| 1 | Contrato (LB-47 e LB-52) | Back | PR só em `@leguele/shared`, com testes: schemas, limites e `resumirGeladeira` |
| 2 | LB-52 (#59), API | Back | Caso de uso de revalidação (domínio puro) e `POST /geladeira/validar` |
| 3 | LB-47 (#54), API | Back | Modelos e migration da Geladeira da conta; `GET` e `PUT /me/geladeira`, reusando a revalidação da fatia 2 |
| 4 | LB-47 (#54), site | Front | Estado da Geladeira (operações puras, armazenamento local versionado, sincronização com a conta pelo servidor do site, regra ao entrar e ao sair) e contador real no selo da aba Geladeira (desde 1/12; antes no header); destrava [[adicionar-do-card]] e a fatia 4 de [[produto]] |
| 5 | LB-124 (#61) | Front | Moldura, garrafa fantasma em SVG, imagem padrão por categoria, as 9 fotos de garrafa em WebP (PR #249) e o `imageUrl` delas no seed (o seed é ajuste pequeno do Front com revisão do Back) |
| 6 | LB-49 (#56) | Front | `/geladeira` com as prateleiras, arrumação, faixas, fantasmas, animações, acessibilidade e tamanho **sem rolagem** (moldura escalada pela altura). **Esta fatia TROCA os E2E antigos** que afirmam "cabe sem rolagem" só em 360 × 640 e 430 × 932 (`geladeira-tela.spec.ts` linhas 18 e 140; `geladeira-resumo.spec.ts` linha 36) pelos do item "Tamanho" de Seams de teste |
| 7 | LB-51 (#58), LB-50 (#57) e LB-52 no site | Front | Resumo (barra e sheet no celular, coluna no desktop), alterar e remover com "Desfazer", e a lista de avisos da revalidação |

Depois do contrato (fatia 1), o Back faz as fatias 2 e 3 e o Front a 4 em paralelo (a 4 usa a API a partir das fatias 2 e 3). A 5 pode andar junto com a 4. A 6 depende da 4 e da 5; a 7, da 6. O LB-35 ([[adicionar-do-card]]) e o LB-42 ([[produto]], fatia 4) entram logo depois da fatia 4.

Candidatos a ADR: nenhum (as escolhas seguem [[ADR-009-guard-global-fechado]], [[ADR-010-validacao-com-zod]] e [[ADR-012-sessao-em-cookies-httponly]]).

## Decisões relacionadas

- [[catalogo]]: categorias, quantidade disponível, esgotada e imagem da cerveja.
- [[adicionar-do-card]] e [[produto]]: os dois jeitos de pôr cerveja na Geladeira.
- [[checkout]]: frete, frete grátis e login ao finalizar.
- [[identidade-visual]], [[mvp-corte]], [[sequencia-telas]]
- [[ADR-001-stack]], [[ADR-009-guard-global-fechado]], [[ADR-012-sessao-em-cookies-httponly]]

## Decisões tomadas sem consulta

> [!info] Ordem do Diego em 21/11, aplicada como recomendação, vetável
> - **Adicionar na própria Geladeira** pela garrafa fantasma, com lista (`BottomSheet`) da categoria, 1 unidade por toque e fechamento ao adicionar, para a animação aparecer. Alternativas descartadas: botão "+" extra em cada prateleira (repete a fantasma) e lista de todo o catálogo (mistura categorias).
> - **"Leguelé Beer" na base da moldura**, como texto sobre ela.

Recomendações aplicadas pelo Spec em 10/11, em modo autônomo; qualquer uma pode ser vetada.

- **História de usuário:** reescrita a partir dos cards LB-49, LB-50, LB-51 e LB-52 (fechava o "Preencher" do rascunho).
- **Ao entrar na conta:** a Geladeira do convidado passa para a conta só quando a da conta está vazia; senão vale a da conta. Sem isso o convidado perderia tudo ao entrar para finalizar; somar as duas fica no LB-48 (MVP+).
- **Sair da conta apaga a cópia local** (aparelho compartilhado); a Geladeira segue na conta.
- **Sem packs no modelo** (o card LB-47 pedia itens e packs; Mix & Match é Pós-MVP).
- **Entre aparelhos vale a última gravação**, sem fusão.
- **Contador do header soma as unidades** (a tela 24 mostra "2" com 3 unidades; o subtotal da própria tela diz "3 itens").
- **Ajuste e remoção ficam no resumo**, não na prateleira (o card LB-50 citava stepper na prateleira; o estúdio e a tela 24 põem o ajuste fora dela).
- **Textos novos:** "<nome> saiu da geladeira" (toast de remoção), "A quantidade de <nome> foi ajustada para <N>" (ajuste), "Toque no + para escolher uma <categoria>" (do estúdio) e "Resumo" (barra) e o letreiro "Leguelé Beer". ("Pagamento (visual)" saiu da Geladeira em 1/12, nota do Diego.)
- **Esgotada na revalidação** é tratada como indisponível: sai da Geladeira com o mesmo aviso.
- **Frete até o item 4:** só "Informe seu endereço para calcular o frete", com o Total sem frete.
- **"Finalizar compra"** no lugar de "Ir para pagamento" (design), ativo desde o checkout (item 5): leva à etapa Entrega e, com a Geladeira vazia, o cliente volta à Geladeira ([[checkout]]).
- **Fora por ora:** "Limpar geladeira", cupom e favoritar da tela 24.
- **Imagens:** uma imagem por cerveja para card, produto e Geladeira, em `apps/web/public/cervejas/`, WebP recortado em caixa justa, de tamanho variável, alinhado pela base, até 40 KB (o card do LB-124 previa um tipo de imagem separado em `BeerImage`, que fica para o cadastro do admin).
- **Imagem padrão da categoria:** garrafa sem rótulo na cor do selo da categoria.
- **Garrafas que entram agora:** substituída pela decisão do Diego de 2026-11-12 (fotos dele autorizadas, mesmo com marca de terceiros): as 9 com foto (PR #249); as outras 7 com a imagem padrão até o Diego enviar as fotos.
- **Tamanho (mudou de novo em 29/11):** a Geladeira cabe **sem rolagem em todos os tamanhos** (320 × 568 a 430 × 932 e paisagem curta), com a moldura escalada pela altura disponível. Substitui a regra de 28/11 (89% da largura com a área rolando), que foi decisão do Orchestrator e nunca chegou a valer na tela: a Geladeira sem rolagem é o que o design do Diego mostra. Mudar de ideia não pede ADR: é produto e reversível.
- **Avisos da revalidação** numa lista no topo da Geladeira, que some ao sair da página.

> [!info] Design exato do Diego (28/11), prevalece sobre o texto anterior e sobre o GPT
> Origem: `Imagens/design correto/geladeira_correto.png`. Muda: placas em pílula com selo "×N", pílula "Toque no + para escolher uma <Categoria>" com lúpulo, letreiro neon na base, barra "Subtotal (N itens)" com "Resumo >" (a linha "Pagamento (visual) >" do desenho **saiu em 1/12**, nota do Diego), cabeçalho e abas de [[layout-loja]]. **Conflito resolvido a favor do design:** a barra "Ver resumo" vira "Resumo", e a linha "Pagamento (visual)" era nova (levava ao checkout; **removida em 1/12**, ver "Resumo"; o pagamento segue só visual, [[ADR-020-aviso-de-portfolio-no-pagamento]]). **Para o Front:** trocar os textos e E2E que buscam "Ver resumo"; nada para o Back.

## Pendências para o Diego

1. **Decidida: A (Diego, 2026-11-11).** A frase entrou em "Quais dados coletamos" de [[termos-privacidade]], cobrindo também a Geladeira do convidado e a cópia no navegador. O merge da fatia 3 não espera mais por ela. Texto original da pendência: **Política de Privacidade e a Geladeira salva na conta (LGPD).** A [[termos-privacidade]] lista como dados coletados só os da conta e o endereço; a Geladeira do cliente logado passa a guardar na conta as cervejas e as quantidades. Opções: (A) acrescentar à seção "Quais dados coletamos" a frase "as cervejas que você coloca na Geladeira, para ela valer em outros aparelhos", antes do merge da fatia 3; (B) não salvar na conta e manter a Geladeira só no navegador, contrariando o LB-47 e a [[visao]]; (C) seguir sem mudar o texto. Impacto: A é uma linha de texto e mantém a política fiel; B tira a Geladeira entre aparelhos; C deixa a política incompleta. **Recomendação: A.** A fatia 3 pode ser implementada e revisada antes; só o merge espera a resposta.

## Tickets propostos

Reconciliação das issues #61, #54, #56, #57, #58 e #59, a pedir ao Orchestrator depois do merge desta spec (aprovação permanente para reconciliar issue com spec mergeada): título mantido; descrição com link para esta spec, os cenários e regras de cada card e as decisões vetáveis que tocam nele (#54: persistência e regra ao entrar; #56: prateleiras, com a moldura em imagem já registrada; #57: alterar e remover no resumo; #58: resumo e frete até o item 4; #59: revalidação e textos; #61: imagens, padrão por categoria e as 9 fotos iniciais). Nenhuma issue nova; as fotos que faltam seguem no #61.
