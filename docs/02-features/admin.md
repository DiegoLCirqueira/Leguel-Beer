---
status: pronto
modulo: admin
implementado: 2026-12-15
card-notion: https://app.notion.com/p/3fd490a7ac7d815b85f5ed27a5c4424f
prioridade: P0
criado: 2026-11-13
issues:
  - "#72 LB-72"
  - "#73 LB-73"
  - "#75 LB-75"
  - "#76 LB-76"
  - "#77 LB-77"
tags:
  - feature
---

# Admin

> [!info] Origem
> Item 8 da [[sequencia-telas]] (grupo I). Derivada dos cards do Notion **LB-72** (#72, área admin protegida por papel), **LB-73** (#73, cadastro de cervejas com foto), **LB-75** (#75, estoque com alerta), **LB-76** (#76, pedidos e status) e **LB-77** (#77, regras de entrega), e das telas 21 (Área Admin), 22 (Cerveja) e 23 (Painel). Ficam fora as categorias (LB-74, vêm do seed), o dashboard de vendas (LB-78), banners (LB-79) e cupons (LB-80), adiados pelo [[mvp-corte]]. Os termos seguem o [[GLOSSARY]]; o acesso segue [[guards-api]] e [[ADR-014-admin-so-com-email-confirmado]].

As perguntas de produto, pagamento e LGPD foram ao Diego em 13/11 pelo Orchestrator; as respostas estão em "Decisões do Diego (13/11)".

## História de usuário

- **Como** admin da Leguelé Beer
- **Quero** cadastrar as cervejas, controlar o estoque, andar com os pedidos e ajustar o frete pelo celular
- **Para** operar a loja sozinho, sem novo deploy e sem mexer no banco

## Cenários

```gherkin
# language: pt
Funcionalidade: Admin

  Cenário: Cliente comum tenta entrar no admin
    Dado que entrei como cliente sem o papel admin
    Quando abro "/admin/cervejas" ou chamo uma rota de admin da API
    Então vejo a página "não encontrada" no site
    E a API responde "proibido" sem alterar nada

  Cenário: Painel de resumo do admin
    Dado que sou admin, com 24 pedidos criados hoje, 3 cervejas com estoque baixo e 5 pedidos pagos aguardando preparo
    Quando abro "/admin"
    Então vejo "Painel" com as abas "Resumo", "Produtos", "Estoque" e "Pedidos"
    E vejo os quatro cartões "Pedidos de hoje 24", "Faturamento hoje", "Estoque baixo 3 produtos" e "Pedidos pendentes 5"
    E vejo "Produtos" e "Pedidos recentes" com o link "Ver todos" de cada um
    E vejo o atalho "Configurações de entrega" no fim
    E não vejo variação percentual nem a barra inferior da loja

  Esquema do Cenário: Faturamento e pedidos de hoje
    Dado que hoje é 29/11/2026 no fuso "America/Maceio"
    E existem estes pedidos: <pedidos>
    Quando abro "/admin"
    Então vejo "Pedidos de hoje" com <qtd> e "Faturamento hoje" com <faturamento>

    Exemplos:
      | pedidos                                                                                                                                                                                                          | qtd | faturamento |
      | hoje: Pago R$ 89,70; Em preparo R$ 49,90; Saiu para entrega R$ 109,80; Entregue R$ 59,90; Aguardando pagamento R$ 30,00; Cancelado R$ 25,00                                                                   | 6   | R$ 309,30   |
      | nenhum pedido                                                                                                                                                                                                    | 0   | R$ 0,00     |
      | ontem 28/11 às 23:59: Pago R$ 40,00; hoje 29/11 às 00:00: Pago R$ 20,00                                                                                                                                         | 1   | R$ 20,00    |

  Cenário: Cadastrar uma cerveja com foto
    Dado que sou admin e a categoria "Lager" tem 3 cervejas ativas
    Quando cadastro a "Sururu Lager" na categoria "Lager", com preço R$ 24,90, 5,0 %, 18 IBU, 600 ml, estoque inicial 24 e uma foto JPG de 3 MB, e salvo
    Então a "Sururu Lager" aparece no catálogo público com a foto em WebP
    E o estoque dela mostra o movimento "Entrada inicial" de 24 unidades

  Cenário: Limite de 4 cervejas ativas por categoria
    Dado que a categoria "IPA" já tem 4 cervejas ativas
    Quando tento cadastrar, ativar ou mover para "IPA" outra cerveja ativa
    Então vejo "A categoria IPA já tem 4 cervejas ativas. Desative uma antes."
    E nada é salvo

  Esquema do Cenário: Ajustar o estoque
    Dado que a "Ponta Verde Pilsen" tem <fisico> unidades físicas, <reservado> reservadas e mínimo 6
    Quando registro <ajuste>
    Então <resultado>

    Exemplos:
      | fisico | reservado | ajuste                        | resultado                                                                                          |
      | 3      | 0         | entrada de 24, "Produção"     | o físico passa a 27, o disponível a 27, o movimento fica no histórico e o selo "Baixo" some       |
      | 13     | 6         | perda de 1, "Garrafa quebrada" | o físico passa a 12, o disponível a 6 e a cerveja sobe para o topo com o selo "Baixo"             |
      | 2      | 0         | perda de 5                    | vejo "O estoque físico não pode ficar negativo." e nada muda                                       |
      | 8      | 6         | correção de -3                | vejo "O estoque físico não pode ficar abaixo das 6 unidades reservadas." e nada muda               |

  Esquema do Cenário: Andar com o status do pedido
    Dado um pedido "<status>"
    Quando abro o pedido no admin
    Então vejo as ações <acoes>

    Exemplos:
      | status               | acoes                                   |
      | Aguardando pagamento | "Confirmar pagamento" e "Cancelar pedido" |
      | Pago                 | "Iniciar preparo" e "Cancelar pedido"   |
      | Em preparo           | "Saiu para entrega" e "Cancelar pedido" |
      | Saiu para entrega    | "Marcar como entregue"                  |
      | Entregue             | nenhuma                                 |
      | Cancelado            | nenhuma                                 |

  Cenário: Alterar o valor por km
    Dado as configurações de entrega com R$ 1,50 por km e um endereço salvo a 5,2 km de rota
    Quando altero o valor por km para R$ 2,00 e salvo
    Então o simulador mostra o frete de R$ 15,50 para 5,2 km
    E o resumo da Geladeira de um cliente com esse endereço e subtotal de R$ 90,50 mostra o frete de R$ 15,50
```

## Regras de negócio

### Acesso e navegação (LB-72, tela 21)

- **Quem entra:** só a conta com o papel admin ([[guards-api]]; o papel exige e-mail confirmado, [[ADR-014-admin-so-com-email-confirmado]]). Um admin só, sem perfis de acesso.
- **Site:** toda rota `/admin/*` mostra a página "não encontrada" para quem não é admin, como o `/admin` já faz; sem sessão, também "não encontrada" (não convida a entrar). As páginas do admin não são indexadas.
- **API:** toda rota de admin (cervejas, caminho de envio da foto, estoque, fila e detalhe de pedidos, ações de status, configurações e simulador de entrega) responde 401 sem token e 403 para cliente comum, sem alterar nada e sem dados no corpo do erro nem no log ([[guards-api]]). O papel é lido do banco, nunca de um campo do token: um token com papel admin forjado nos metadados não dá acesso ([[ADR-014-admin-so-com-email-confirmado]]).
- **Pedidos de qualquer cliente:** as rotas de admin leem os pedidos de todos os clientes; a regra de posse das rotas do cliente ([[pedidos-cliente]]) não se aplica a elas.
> [!info] Design exato do Diego (29/11), prevalece sobre o texto abaixo e sobre o GPT
> Origem: `Imagens/design correto/admin_correto.png` (tela 15, "Painel"). **Os números do desenho são exemplo** (24 pedidos, R$ 1.284,90, "+20%", "+18%", "#1287", nomes de cerveja): **não valem e nenhuma métrica nova é inventada**. Área admin: **sem a barra de 4 abas da loja**.
> - **Cabeçalho:** folhagens nos cantos, logo central; à esquerda a pílula **"Admin"** com o ícone de pessoa (só identifica, não é link); à direita o botão **"Sair"** (encerra a sessão como [[cadastro-login]]). Título **"Painel"** com o ícone de barras e o texto "Gestão da sua cervejaria".
> - **Abas** (pílulas com ícone, uma ativa em verde-limão): **Resumo** (`/admin`), **Produtos** (`/admin/cervejas`; o rótulo "Produtos" do design substitui "Cervejas" na tela), **Estoque** (`/admin/estoque`) e **Pedidos** (`/admin/pedidos`). O desenho não tem "Entrega": a página `/admin/entrega` **continua existindo** e se chega a ela por um link **"Configurações de entrega"** no fim do Resumo (decisão do Orchestrator, vetável).
> - **Resumo** (`/admin`), quatro cartões: **"Pedidos de hoje"** (quantidade de pedidos criados hoje, no fuso `America/Maceio`); **"Faturamento hoje"** (**decisão vetável: a decisão de 13/11, "sem faturamento", cai a favor do design**; é a **soma dos totais** dos pedidos de hoje que **não** estão "Aguardando pagamento" nem "Cancelado", valor simulado como todo o pagamento, [[pagamento]]); **"Estoque baixo"** ("N produtos", em âmbar com o ícone de alerta; toque leva a Estoque, como o alerta de antes); **"Pedidos pendentes"** (N pedidos **pagos aguardando preparo**, a mesma definição do alerta de antes, com "Ver pedidos →" para Pedidos filtrado por "Pago"). O cartão tem o texto de apoio **"pagos aguardando preparo"** (visível e lido pelo leitor de tela: "5 pedidos pagos aguardando preparo"), para não ser confundido com "Aguardando pagamento". **Fora, por não existirem na API nem na spec: as variações "+20%" e "+18%" ("vs. ontem"), gráficos e períodos.** **Para o Back:** o resumo **estende a leitura que já existe** (`GetAdminSummary`, `PrismaAdminSummaryReader` e `AdminSummaryController`, hoje com `cervejasComEstoqueBaixo` e `pedidosPagosAguardandoPreparo`) com **`pedidosDeHoje`** e **`faturamentoHoje`** (em centavos), e o contrato `ResumoDoAdmin` em `@leguele/shared` ganha os dois campos; "hoje" é o dia no fuso `America/Maceio`, e o faturamento soma os totais dos pedidos de hoje em Pago, Em preparo, Saiu para entrega e Entregue (**não** conta Aguardando pagamento nem Cancelado); sem pedidos, 0.
> [!success] Resumo com as duas listas (#537, 16/12)
> As listas **"Produtos"** (3 linhas, o menu ⋮ e o ajuste rápido) e **"Pedidos recentes"** entraram na `main`, e o ajuste de estoque abre **preenchido** (Entrada ou Perda de 1) vindo do Resumo. Decisões vetáveis do #537: (a) **"Desativar/Ativar" do ⋮ leva à edição do produto** (onde a flag ativa já existe), em vez de agir direto; (b) o menu é um `<details>`, **sem JavaScript**; (c) o Resumo **lista só cervejas ativas**. O texto abaixo vale como especificação.
> - **"Produtos" no Resumo:** título com ícone, "Ver todos →" (leva a `/admin/cervejas`) e **3 linhas** (as cervejas com estoque baixo primeiro, depois por nome, como na tela de Estoque), cada uma com a foto, o nome, "estilo • volume", o preço, "Estoque: N un" (a **quantidade disponível**) e o selo **"Baixo"** quando for o caso. À direita, **− N +** e o menu **⋮**: **o número do centro do stepper é o estoque atual, somente leitura** (a quantidade disponível), e **− e + não mudam o estoque sozinhos nem esse número**: a regra de Ajuste com tipo e motivo continua e o número só muda depois de confirmar o ajuste. Tocar abre o ajuste já preenchido com **Entrada** (+) ou **Perda** (−) de 1 unidade, a confirmar (motivo obrigatório na Perda); o **⋮** abre **Editar**, **Histórico de estoque** e **Desativar/Ativar** (ações que já existem). O botão primário **"+ Novo produto"** (largura toda) abre o formulário de cadastro (o texto "Nova cerveja" vira "Novo produto").
> - **"Pedidos recentes":** título com ícone, "Ver todos →" (leva a `/admin/pedidos`) e **os 4 pedidos mais recentes**, cada um com o **número "#LB…"** (o do pedido real), a data ("Hoje, 18:42" se for hoje; senão "dd/mm, hh:mm"), o total e o **selo do status real** ([[pedidos-cliente]]: Aguardando pagamento, Pago, Em preparo, Saiu para entrega, Entregue, Cancelado, com os tons já definidos); o desenho mostra "Em entrega" e "Pendente", que **não são nomes de status**: valem os seis reais. A linha leva ao detalhe do pedido.
> - **Para o Front:** refazer o layout do admin e o Resumo com este desenho (o resto das páginas do admin segue as suas seções, só com o cabeçalho e as abas novas). **Não há design novo** para o formulário de cerveja, o Estoque, a fila e o detalhe de pedidos: seguem como estão.

- **Layout próprio**, mobile-first como o resto do site, sem a barra inferior da loja: cabeçalho com "Admin" e "Sair" e as **abas do Painel** (design exato do Diego, 29/11, ver o aviso no início das regras): **Resumo, Produtos, Estoque e Pedidos**, mais "Configurações de entrega" no fim do Resumo (substitui o menu "Início, Cervejas, Estoque, Pedidos e Entrega"). Itens fora do MVP (Categorias, Clube, Banners, Cupons, Dashboard) não aparecem.
- **Início** (`/admin`; **substituído pelo Resumo do design acima**): os atalhos do menu e dois alertas tocáveis: "N cervejas com estoque baixo" (leva a Estoque) e "N pedidos pagos aguardando preparo" (leva a Pedidos filtrado por "Pago"). Sem comparativos nem gráficos (pergunta 1; LB-78 fora); o faturamento do dia entrou em 29/11 pelo design.

### Cervejas (LB-73, tela 22)

- **Categorias (LB-74), contrato da API:** `GET /admin/categorias` (por ordem, com `totalDeCervejas` e `cervejasAtivas`), `POST` (o slug nasce do nome e `-2` se ocupado; sem `ordem`, entra depois da última), `PATCH :id` (só nome e ordem: **o slug nunca muda**, o catálogo público filtra por ele) e `DELETE :id` (204; com cervejas, ativas ou inativas, `409 CATEGORY_HAS_BEERS` "A categoria X ainda tem N cervejas. Passe todas para outra categoria antes de apagar."). Nome repetido, sem diferenciar maiúsculas: `409 CATEGORY_NAME_TAKEN` "Já existe uma categoria com este nome.". Só admin, 30 gravações por conta por minuto, sem migration. Os textos das mensagens são vetáveis pelo Diego.
- **Tela de categorias (LB-74, web: no PR do Front, ainda não está na `main`)** em `/admin/categorias`, mesmo layout do admin, sem tela de design do Diego (segue o padrão das telas de Produtos e Estoque). Conferida contra a branch `feat/web-categorias-do-admin` no commit `a18d4989` (código lido, sem rodar a tela):
  - **Entrada:** um link **"Categorias"** na tela **Produtos** (`/admin/cervejas`); não é aba nova do Painel.
  - **Lista:** cada categoria na ordem da API, com "N cerveja(s)" e, **quando N > 0**, "(M ativa(s))" ao lado, inclusive "(0 ativas)" se todas estiverem inativas; com 0 cervejas mostra só "0 cervejas".
  - **Nova categoria:** bloco "Nova categoria" com os campos **"Nome da nova categoria"** e **"Ordem (opcional)"** e o botão **"Criar categoria"**; o slug nasce do nome (a tela não mostra nem edita o slug). O aviso de sucesso fica em `role="status"`.
  - **Editar:** o botão **"Editar"** (ícone de lápis) abre o nome e a ordem na linha, com **"Salvar"** e **"Cancelar"**; o slug nunca muda.
  - **Apagar:** o botão **"Apagar"** fica **desabilitado enquanto a categoria tem cervejas** (ativas ou inativas), com o motivo ao lado: **"Tem N cervejas; passe todas para outra categoria antes."** (com 1 cerveja: "Tem 1 cerveja; passe a para outra categoria antes."). Sem cervejas, tocar em "Apagar" **abre a confirmação "Apagar a categoria X?"** com os botões **"Apagar"** (confirma) e **"Manter"** (cancela); a API continua conferindo e responde `409 CATEGORY_HAS_BEERS`.
  - **Erros** (`CATEGORY_NAME_TAKEN` e `CATEGORY_HAS_BEERS`) e a falha geral mostram a mensagem em `role="alert"`; erro de campo vai junto do campo (`aria-describedby`); 429 mostra a mensagem de limite.
  - **Formulário da cerveja:** o seletor de categoria lê `GET /admin/categorias`, então uma categoria criada aparece nele sem mexer no código.
  - **Textos** são **propostos** e vetáveis pelo Diego (item 43 da nota "Decisões pendentes"); os citados acima são os do código do Front no commit `a18d4989`.

```gherkin
# language: pt
Funcionalidade: Categorias no admin (tela)

  Cenário: Criar uma categoria
    Dado que sou admin em "/admin/categorias"
    Quando digito "Sour" em "Nome da nova categoria" e toco em "Criar categoria"
    Então "Sour" aparece na lista com "0 cervejas"
    E o seletor do formulário de cerveja já oferece "Sour"

  Cenário: Apagar com cervejas
    Dado a categoria "IPA" com 3 cervejas
    Então o botão "Apagar" de "IPA" está desabilitado
    E vejo "Tem 3 cervejas; passe todas para outra categoria antes."

  Cenário: Apagar uma categoria vazia
    Dado a categoria "Sour" sem cervejas
    Quando toco em "Apagar"
    Então vejo "Apagar a categoria Sour?" com "Apagar" e "Manter"
    E ao tocar em "Manter" nada é apagado

  Cenário: Nome repetido
    Quando crio "ipa" e já existe "IPA"
    Então vejo "Já existe uma categoria com este nome."
```

- **Lista** `/admin/cervejas`: todas as cervejas, ativas e inativas, com foto, nome, categoria, preço, disponível e o selo "Inativa"; busca por nome e filtro Todas / Ativas / Inativas; botão **"Novo produto"** (design exato do Diego, 29/11; era "Nova cerveja").
- **Formulário** (novo e editar), com o mesmo schema na API e no site ([[ADR-010-validacao-com-zod]]):
  - **Nome**, obrigatório, até 80 caracteres, único (sem diferenciar maiúsculas).
  - **Categoria**, obrigatória, uma das categorias do cadastro (nascem do seed e o admin as gerencia por `/admin/categorias`, LB-74: contrato da API acima e tela descrita logo abaixo; o seletor do formulário passa a ler `GET /admin/categorias`).
  - **Estilo**, obrigatório, texto até 40 caracteres (ex.: "American IPA").
  - **Descrição curta**, opcional, até 200 caracteres ([[produto]]).
  - **Ingredientes** e **Harmonização**, opcionais, até 500 caracteres cada, para as abas da ficha (LB-43, [[produto]]); a tela do cadastro ganha os dois campos depois que a API estiver na `main`.
  - **Preço**, obrigatório, maior que zero. **Preço anterior**, opcional; se informado, maior que o preço: "O preço anterior deve ser maior que o atual" (texto do card). O design chama de "Preço promocional" e inverte os valores; vale o [[produto]] (desconto calculado a partir do preço anterior).
  - **Volume** em ml, inteiro de 100 a 2000. **Teor alcoólico** em %, de 0,0 a 20,0, uma casa decimal. **IBU**, inteiro de 0 a 150.
  - **Estoque inicial** e **estoque mínimo** só no cadastro (inteiros, 0 ou mais; mínimo padrão 6, pergunta 3); depois, o estoque muda só pela tela de Estoque e o mínimo pode ser editado aqui.
  - **Destaque** (liga ou desliga; [[destaques-home]]) e **Disponível no catálogo** (cerveja ativa).
  - **Foto** (pergunta 2): uma por cerveja. O admin escolhe um PNG, JPG ou WebP de até 5 MB (limite do arquivo original), com a garrafa recortada em fundo transparente, como as fotos atuais ([[geladeira]]). O site converte para WebP otimizado de até 40 KB (o tamanho servido pela [[geladeira]]), mostra a prévia e só envia esse WebP. PDF, outro formato ou original acima de 5 MB: "Envie uma imagem PNG, JPG ou WebP de até 5 MB." e nada é enviado; se a otimização não chegar a 40 KB: "Não conseguimos otimizar esta foto. Tente uma imagem menor." e nada é enviado. Sem foto, vale a imagem padrão do [[catalogo]].
- **Slug** gerado do nome (sem acento, minúsculo, com hífen), único; se já existir, ganha "-2", "-3". Fica fixo depois de criado, para não quebrar links; `destaques` é reservado ([[produto]]).
- **Desativar em vez de excluir:** não há exclusão. A cerveja inativa some do catálogo, da home e dos contadores, e continua nos pedidos antigos com o nome e o preço da compra ([[pedidos-cliente]]).
- **Limite de 4 cervejas ativas por categoria**, conferido pela API (não só no formulário) ao cadastrar, ativar e trocar de categoria: "A categoria IPA já tem 4 cervejas ativas. Desative uma antes." (texto do card, com o nome da categoria). Cerveja inativa não conta. É o limite das 4 posições por prateleira da [[geladeira]]. Duas gravações simultâneas que disputam a 4ª vaga da mesma categoria: só uma passa.
- **Fotos no armazenamento** (armazenamento de arquivos do Supabase, [[ADR-001-stack]]; rascunho em [[ADR-017-fotos-com-sessao-do-admin]]):
  - **dois espaços:** um bucket **privado** de envio (nada nele é servido) e o bucket **público** das fotos, só com `image/webp` até 40 KB; escrita pública negada nos dois;
  - o caminho e o nome do arquivo de envio são gerados pela API (aleatórios, um por envio) e valem 10 minutos; o envio nunca sobrescreve um arquivo existente;
  - o navegador converte para WebP e manda o arquivo ao **servidor do site**, que o grava no bucket privado com o token da sessão do admin. O token e a chave ficam só no servidor do site; o JavaScript do navegador nunca os lê ([[ADR-012-sessao-em-cookies-httponly]]). Uma política do armazenamento só deixa gravar nos dois buckets quem tem o papel admin no banco, por uma função dedicada que não abre a tabela de perfis. A chave de serviço do Supabase não entra na API nem no site (ela é só do seed);
  - **publicar:** o site pede à API para publicar a foto, com a sessão do admin. A API lê o arquivo no bucket privado, confere que está no caminho que ela gerou (dentro dos 10 minutos), que os bytes são de fato WebP (não só o tipo ou a extensão declarados) e que tem até 40 KB. Aprovado: copia para o bucket público com um nome novo, apaga o envio e só então grava o endereço público na cerveja. Recusado: apaga o envio, nada muda na cerveja e o arquivo nunca é servido;
  - foto trocada: o arquivo antigo pode ficar no bucket (limpeza fora do MVP); as fotos atuais em `apps/web/public/cervejas/` continuam valendo até o admin trocar cada uma.
- **Depois de salvar:** o catálogo, a home e a página de produto mostram a mudança na próxima abertura.

### Estoque (LB-75, tela 23)

- **Tela** `/admin/estoque`: por cerveja, físico, reservado e disponível ([[GLOSSARY]], "Quantidade disponível"), mínimo e o selo "Baixo" quando o disponível fica igual ou abaixo do mínimo. As com "Baixo" vêm primeiro; depois, por nome.
- **Ajuste** com tipo e motivo: **Entrada** (soma; motivo padrão "Produção"), **Perda** (subtrai) e **Correção** (soma ou subtrai). Quantidade inteira diferente de zero; motivo livre até 80 caracteres, obrigatório em Perda e Correção.
- **Recusas:** físico negativo ("O estoque físico não pode ficar negativo.") e físico abaixo do reservado ("O estoque físico não pode ficar abaixo das N unidades reservadas.").
- **Histórico** por cerveja: data e hora, tipo, quantidade, motivo e saldo físico depois do movimento, do mais recente ao mais antigo. Vendas e cancelamentos de pedido "Pago" ou "Em preparo" também entram no histórico, com o número do pedido; cancelar em "Aguardando pagamento" e a expiração só liberam a reserva e não geram movimento.
- **Concorrência:** o ajuste usa a mesma trava por cerveja da criação do pedido (LB-56), para um ajuste e uma venda simultâneos não deixarem o estoque errado.
- O "Baixo" do admin (mínimo por cerveja) é diferente do aviso ao cliente de 1 a 5 unidades da [[produto]].

### Pedidos (LB-76, tela 23)

- **Fila** `/admin/pedidos`: número, data e hora, status, total e bairro, do mais recente ao mais antigo, 20 por vez, com filtro por status (os 6 de [[pedidos-cliente]]). Sem tempo real e sem som ([[ADR-002-hospedagem-api]]: sem WebSocket): a lista se atualiza ao abrir e pelo botão "Atualizar".
- **Detalhe** `/admin/pedidos/[id]`: itens com quantidade e preço da compra, subtotal, frete, total, forma de pagamento, status e os dados de entrega da pergunta 5 (nome, telefone, endereço completo e "Abrir no mapa").
- **"Abrir no mapa":** link externo para o Google Maps com só o endereço (sem nome nem telefone), aberto em outra aba com `rel="noopener noreferrer"` e só quando o admin toca; sem mapa embutido nem pré-carregamento.
- **Transições**, só para a frente: Pago → Em preparo ("Iniciar preparo") → Saiu para entrega → Entregue ("Marcar como entregue"). Aguardando pagamento → Pago pela ação "Confirmar pagamento", só dentro da validade (recomendação vetável de 15/11, [[pagamento]]: o pagamento é só visual, [[ADR-020-aviso-de-portfolio-no-pagamento]]); vencido, a API expira o pedido e responde 409. A API recusa qualquer outra transição com 409, mesmo que o botão não apareça.
- **Cancelar** (pergunta 4): em "Aguardando pagamento", "Pago" e "Em preparo", com motivo obrigatório (até 120 caracteres). O motivo é interno: o cliente vê só "Cancelado". As unidades voltam a ficar disponíveis (em "Aguardando pagamento" a reserva é liberada e nada entra no histórico; em "Pago" e "Em preparo" o físico volta e o movimento de cancelamento entra no histórico do estoque). Sem aviso de reembolso: o pagamento é simulado e nada foi cobrado ([[ADR-020-aviso-de-portfolio-no-pagamento]]).
- **Concorrência:** toda mudança de status (avançar, confirmar o pagamento, cancelar, expirar) só acontece se o pedido ainda estiver no status que a ação espera, na mesma transação que mexe no estoque, no histórico do estoque (quando há movimento, ver Histórico) e no histórico do pedido (efeito único). Nas ações do admin, a segunda tentativa conflitante responde 409 e não muda nada; a expiração (cron ou checagem no uso) continua idempotente: o repetido responde 200 sem mudar nada ([[checkout]]). Assim:
  - dois toques em "Cancelar pedido" devolvem o estoque uma vez só;
  - cancelar um pedido "Aguardando pagamento" enquanto outro toque confirma o pagamento ou o pedido expira: uma das ações vence; o pedido nunca fica pago e cancelado ao mesmo tempo, nem com estoque devolvido e baixado, e um "Cancelado" nunca volta a outro status;
  - cancelar enquanto outro toque marca "Saiu para entrega": uma das duas vence; se o despacho vencer, o cancelamento responde 409;
  - "Confirmar pagamento" num pedido já cancelado ou vencido responde 409 e o pedido continua "Cancelado".
- Cada mudança de status grava quem, quando e o status anterior (histórico do pedido, base do LB-68).
- O cliente vê o novo status em "Meus pedidos" na próxima abertura ([[pedidos-cliente]]).

#### Contrato da API de pedidos do admin (LB-76)

Todas as rotas exigem o papel admin (sem token 401, cliente 403) e validam entrada e saída pelos schemas de `packages/shared/src/admin/pedidos.ts`.

- `GET /admin/pedidos?status=&cursor=&limite=` (a consulta é a de [[pedidos-cliente]]: `status` de um dos seis, `cursor` opaco, `limite` até 20): todos os pedidos, do mais recente ao mais antigo, desempate pelo id. Cada linha traz só `id`, `numero`, `status`, `criadoEm`, `totalCentavos` e `bairro` (nulo na retirada): **nunca nome, telefone nem endereço completo**. Devolve `proximoCursor` (nulo na última página).
- `GET /admin/pedidos/:id`: itens como gravados, valores, forma de pagamento, modo, histórico de status (do mais antigo ao mais recente), o **cliente mínimo** (`nome` e `telefone`, este se houver), o endereço completo guardado no pedido (ausente na retirada) e o `motivoDoCancelamento` (só o admin vê). Id fora do formato 400; inexistente 404.
- Transições (todas `POST`, sem corpo, respondem o detalhe atualizado): `/admin/pedidos/:id/iniciar-preparo` (Pago → Em preparo), `/admin/pedidos/:id/saiu-para-entrega` (Em preparo → Saiu para entrega) e `/admin/pedidos/:id/marcar-como-entregue` (Saiu para entrega → Entregue). Qualquer outro status de origem, ou perder a corrida, responde 409 `ORDER_STATUS_CONFLICT` sem mudar nada. Cada mudança grava quem (o admin), quando e o status anterior no histórico do pedido. A confirmação de pagamento segue em `POST /admin/pedidos/:id/confirmar-pagamento`.
- `POST /admin/pedidos/:id/cancelar` com `{ "motivo": "..." }` (1 a 120 caracteres, sem espaços nas pontas): só de Aguardando pagamento, Pago e Em preparo (os demais 409 `ORDER_STATUS_CONFLICT`); motivo vazio ou acima de 120 é 400. Em Aguardando pagamento libera a reserva e descarta as baixas pendentes da Geladeira, sem movimento de estoque. Em Pago e Em preparo devolve ao estoque físico as unidades de cada item e grava um movimento `CANCELLATION` (quantidade positiva, saldo depois, número do pedido), tudo na mesma transação do novo status e do histórico. A Geladeira do cliente não é restaurada (a baixa dela já aconteceu e a spec não pede o contrário). O motivo fica no pedido e só aparece para o admin.
- Rate limit por conta nas escritas (30 por minuto por admin). Os logs das rotas de pedidos só registram o id do pedido e o tipo do erro, nunca dado pessoal.

### Entrega (LB-77, tela 23)

- **Tela** `/admin/entrega`: as configurações de entrega de [[enderecos-entrega]]: origem, taxa base, valor por km, raio máximo e mínimo do frete grátis (pergunta 6). Sem tempo de preparo, horário de funcionamento nem WhatsApp.
- **Validação:** taxa base e valor por km de R$ 0,00 a R$ 100,00; raio de 1 a 100 km; mínimo do frete grátis de R$ 0,00 a R$ 10.000,00. Valor negativo ou fora da faixa mostra o erro no campo e nada é salvo.
- **Origem** editada como endereço (CEP, rua, número, bairro, cidade); a API calcula as coordenadas pelo serviço de mapas do LB-62. Serviço fora do ar: nada é salvo e aparece "Não conseguimos calcular o frete agora. Tente de novo em instantes.". Mudar a origem faz as distâncias dos endereços serem recalculadas na próxima cotação ([[enderecos-entrega]]).
- **Simulador:** o admin informa CEP e número (ou escolhe a origem como teste) e um subtotal, e vê a distância, o frete ou "Grátis" e se está na área, com as configurações salvas. Não grava endereço.
- A mudança vale na próxima cotação da Geladeira e na criação do pedido, sem deploy.

#### Contrato da API de entrega do admin (LB-77)

Todas as rotas são só do admin (`@Roles('admin')`: sem token 401, cliente 403). Corpos e respostas seguem os schemas de `@leguele/shared` (`admin/entrega.ts`).

- `GET /admin/entrega`: as configurações salvas, no formato das de edição (taxa base e valor por km em centavos, raio em km inteiros, mínimo do frete grátis em centavos) e a `origem` como endereço. Enquanto a origem nunca foi editada pelo admin (valor inicial do seed, que só tem coordenadas), `origem` vem `null` e o formulário abre em branco.
- `PUT /admin/entrega`: corpo `configuracoesDeEntregaSchema` (faixas desta spec; qualquer campo fora delas ou a mais responde 400 e nada é salvo). A API geocodifica a origem no serviço de mapas (sempre em Alagoas, como as entregas) e grava endereço e coordenadas **juntos**, numa só escrita. Serviço fora do ar: 503 `MAPS_UNAVAILABLE` com "Não conseguimos calcular o frete agora. Tente de novo em instantes." e nada é salvo. Endereço não encontrado: 422 `ADDRESS_NOT_LOCATED` e nada é salvo. Responde as configurações salvas. A mudança vale na próxima cotação e na criação do pedido (sem deploy); as distâncias dos endereços dos clientes são recalculadas na próxima cotação ([[enderecos-entrega]]).
- `POST /admin/entrega/simular`: corpo `{ destino, subtotalCentavos }`, em que `destino` é `{ tipo: "origem" }` (a origem como teste) ou `{ tipo: "endereco", cep, rua, numero, bairro, cidade }` (os campos da origem; a tela preenche rua, bairro e cidade pela consulta de CEP que a tela de endereços já usa, pois a API não consulta CEP). Responde `{ naArea, distanciaMetros, freteCentavos?, gratis? }` com as configurações salvas; sem rota até a origem: fora da área e `distanciaMetros` nulo. **Não grava nada** (nem endereço, nem distância). Mapas fora do ar 503 `MAPS_UNAVAILABLE`; endereço não encontrado 422 `ADDRESS_NOT_LOCATED`.
- Os dois de escrita e o simulador: 30 por conta por minuto (429). Os logs guardam só o id e o tipo do erro, nunca o endereço.
- Banco: 5 colunas **anuláveis** novas em `delivery_settings` (CEP, rua, número, bairro e cidade da origem), em migration só aditiva; as coordenadas continuam sendo a fonte do cálculo.

### Estados, acessibilidade, limites e desempenho (16/12)

- **Estados** (#525): listas vazias com frase e botão, **esqueleto de carregamento** (`admin/loading.tsx`) e o botão **"carregando"** (`Button loading`) nos formulários, como em [[erros-e-vazios]].
- **Acessibilidade** (#540): teste com axe (WCAG 2 A e AA, inclusive contraste) em 360 x 640 nas telas do admin e da conta; `aria-current` nas abas, nomes acessíveis nos links de estoque e `aria-invalid` no raio da entrega; alvo de toque de 44 px.
- **Limite por conta nas escritas** (#524): 30 por minuto (foto, cerveja, ajuste de estoque, confirmar pagamento), por instância da função ([[ADR-025-limites-de-requisicao-em-memoria-por-instancia]]); um teste de inventário confere que toda rota de `/admin` exige o papel admin.
- **Índices da fila de pedidos e faixa do dia** (#529): a fila por status e a contagem de "hoje" usam índices (`orders_status_created_at_id_idx` e `orders_created_at_id_idx`); a faixa do dia é calculada no banco, com as mesmas fronteiras de Maceió. Migration `20261216120000`, só índices, **aplicada em produção** (31 migrations).

### LGPD

- O admin vê dados pessoais só no detalhe do pedido e só o necessário para a entrega (pergunta 5). Endereços não aparecem completos em listas ([[enderecos-entrega]]). Os logs da API não registram dados pessoais dos clientes.

## Fora de escopo

- Dashboard (LB-78: só contagens, em [[admin-numeros]]), banners (LB-79), cupons (LB-80), Clube.
- Fila em tempo real, som de novo pedido, impressão de comanda, lançar pedido manual.
- Reembolso automático; várias fotos por cerveja; importação por planilha; variantes de volume; lote e validade.
- Tempo de preparo, horário de funcionamento, WhatsApp, bairros atendidos e pedido mínimo (o frete é por distância).
- Vários admins ou perfis de acesso.

## Referência visual

- **Tela 21 (Área Admin):** atalhos em cards com ícone e os alertas. Sem faturamento, "vs. ontem", "Visão geral" com período, "Relatórios" nem "Nova regra".
- **Tela 22 (Cerveja):** formulário com foto, prévia ao vivo do card e "Dicas de preenchimento". Uma foto só (sem reordenar), sem favoritar na prévia, "Preço anterior" no lugar de "Preço promocional", volume livre em ml.
- **Tela 23 (Painel):** as abas Estoque, Pedidos e Entrega viram páginas do menu. Sem "Pedido mínimo", "Bairros atendidos", "Prazo estimado", "Entrega ativada" nem "Lançar pedido manual"; a taxa é por distância.
- Normalizado ao padrão aprovado (regra da revisão em [[sequencia-telas]]); componentes novos em `components/ui` com vitrine em `/dev/tokens`.

## Seams de teste

> [!info] Proposta do Spec, vetável

- **Contrato** (shared, unitário): schema da cerveja (preço anterior maior, limites de volume, teor e IBU, nome até 80), gerador de slug (acento, repetido, `destaques`), schema do ajuste de estoque e das configurações de entrega (faixas).
- **Cervejas** (API): caso de uso de cadastro e edição com repositório em memória (limite de 4 ao criar, ativar e trocar de categoria; inativa não conta; nome repetido); rotas com Supertest e banco real (cliente 403, sem token 401, só admin pede o caminho de envio; endereço de foto fora do caminho gerado, arquivo ausente, não WebP ou acima de 40 KB recusados sem mudar a cerveja). Publicação com o bucket privado: a URL pública do arquivo não serve nada antes da validação nem depois de uma recusa (o arquivo recusado é apagado); só a foto aprovada aparece no bucket público. O token da sessão e a chave nunca chegam ao navegador (nem no HTML, nem no JavaScript, nem em resposta de rota do site). Política do armazenamento testada no Supabase local, com envio direto (sem o site): admin grava no caminho gerado; cliente comum e sem sessão não gravam; escrita pública negada; caminho diferente do autorizado ou vencido (mais de 10 min) recusado pela API; envio para um caminho existente não sobrescreve; tipo ou extensão falsos (PNG com nome .webp), arquivo inválido e acima de 40 KB recusados pelo bucket ou pela API antes de publicar. Nenhuma chave de serviço no processo da API. A API recusa o que não for WebP ou passar de 40 KB (o limite de 5 MB vale só para o original, no navegador). Integração com banco real: duas gravações simultâneas pela 4ª vaga da categoria, só uma passa.
- **Estoque** (API): caso de uso de ajuste com repositório em memória (as 4 linhas do Esquema); integração com banco real para ajuste e venda simultâneos na mesma cerveja.
- **Pedidos** (API): máquina de status pura (todas as transições, válidas e inválidas) e cancelamento com devolução ao estoque; rotas com Supertest (cliente 403, transição inválida 409). A máquina pura não prova a concorrência; a expiração repetida responde 200 sem efeito; integração com banco real: dois cancelamentos simultâneos de um pedido "Pago" ou "Em preparo" devolvem o estoque e gravam o movimento uma vez (o segundo 409); cancelar × expirar × confirmar o pagamento do mesmo pedido "Aguardando pagamento" ao mesmo tempo deixa um só resultado, sem saldo duplicado nem "Cancelado" ressuscitado; cancelar × "Saiu para entrega" deixa um só; confirmar o pagamento de pedido já cancelado responde 409 e mantém "Cancelado".
- **Acesso** (API, Supertest e banco real): matriz de todas as rotas de admin com sem token (401), cliente comum (403) e token de cliente com papel admin forjado nos metadados (403), sem dados no erro nem no log; o admin lê pedidos de clientes diferentes.
- **Dados pessoais** (API e telas): a resposta da fila não traz nome, telefone nem endereço completo (só o bairro); os logs de sucesso e de erro das rotas de pedidos não registram dados pessoais; no detalhe, nenhuma requisição ao serviço de mapas antes do toque em "Abrir no mapa", e o link leva só o endereço.
- **Entrega** (API): salvar configurações e simular com o serviço de mapas fake; mapas fora do ar não salva a origem.
- **Telas** (componente): formulário da cerveja (erros por campo, arquivo inválido, original de 5 MB que vira WebP maior é recusado), "Abrir no mapa" só com o endereço e `rel="noopener noreferrer"`, motivo do cancelamento fora da tela do cliente, estoque com "Baixo" no topo, ações por status, simulador.
- **E2E** (celular, 360 × 640): cliente em `/admin/cervejas` vê "não encontrada"; admin cadastra cerveja com foto e ela aparece no catálogo; ajuste de estoque; avançar um pedido criado pela API de teste; alterar o valor por km e ver o simulador.

## Fatias, com dono e ordem

| # | Card | Dono | O que entrega |
| --- | --- | --- | --- |
| 1 | Contrato (LB-73, LB-75, LB-77) | Back | PR só em `@leguele/shared`: schemas da cerveja, do ajuste e das configurações, e o gerador de slug |
| 2 | LB-72 (#72) | Front | Layout do admin, menu, início com os alertas (contadores vindos da API) e "não encontrada" em `/admin/*` |
| 3 | LB-73 (#73), API | Back | Cadastro e edição com limite por categoria, mínimo e estoque inicial; bucket, política do armazenamento e conferência da foto |
| 4 | LB-73 (#73), site | Front | Lista, formulário, envio da foto em WebP e prévia |
| 5 | LB-75 (#75) | Back e Front | Movimentos de estoque (migration), ajuste com trava, histórico e a tela. **Retrofit:** grava o movimento de venda (em `confirmPaymentIfAwaiting`, já na `main`) e o de cancelamento de pedido "Pago" ou "Em preparo", na mesma transação do status, para o histórico e a "Concorrência" (efeito único) valerem para o que já existe. Como o histórico mostra o saldo **físico**, só há movimento onde o físico muda: a venda baixa o físico ao virar "Pago"; cancelar "Pago" ou "Em preparo" devolve as unidades; cancelar em "Aguardando pagamento" e a expiração só liberam a reserva e não geram movimento |
| 6 | LB-77 (#77) | Back e Front | Rotas de admin das configurações de entrega, simulador e a tela; depende das configurações do item 4 |
| 7 | LB-76 (#76) | Back e Front | Fila, detalhe, transições e cancelamento; depende do modelo de pedido (item 5); a rota "Confirmar pagamento" da API já está na `main` (#337, [[pagamento]]); falta o botão no detalhe do pedido e as demais transições |

A 1 vem antes das 3 a 6. A 2 pode andar junto. A 7 vem por último.

> [!success] Estado em 15/12: as 7 fatias estão na `main` e em produção
> API: cervejas e foto (buckets e políticas, #496), estoque, resumo, pedidos (#508) e entrega (#519). Telas: Painel (#513), Estoque (#514), Produtos (#515), Pedidos (#516) e Entrega (#521). Divergência restante com esta spec: a "Decisão 4" de 13/11 (reembolso pelo Mercado Pago) foi superada pelo [[ADR-020-aviso-de-portfolio-no-pagamento]].
>
> **Histórico (conferência de 21/11, superada):** a API real ainda não tinha rota de admin e as fatias 1 a 7 estavam abertas. O que o Back já tinha e bate com esta spec: os 6 status do pedido (`OrderStatus`), o histórico de mudanças com status anterior, novo, motivo, quem (nulo quando é o sistema) e quando (`order_status_history`), a validade do pedido (`expires_at`), a reserva de estoque por cerveja e o limite por conta nas rotas de pedido e endereço ([[qualidade-compra]]). Sobra do desenho antigo de pagamento com gateway, que o [[ADR-020-aviso-de-portfolio-no-pagamento]] (que substitui o ADR-018) deixou sem uso, já que o pagamento é só visual: as tabelas `payments`, `payment_events` e `payment_marks` (aprovação e recusa por gateway, marcas de reembolso). "Confirmar pagamento" não precisa delas; o Back decide, ao chegar na fatia 7, se as reaproveita para guardar a forma de pagamento e as parcelas ou se as remove em migration própria.

Candidatos a ADR: [[ADR-017-fotos-com-sessao-do-admin]] (rascunho neste PR; o Back o confirma ou ajusta na fatia 3).

## Decisões relacionadas

- [[guards-api]], [[catalogo]], [[produto]], [[destaques-home]], [[geladeira]], [[enderecos-entrega]], [[pedidos-cliente]], [[checkout]]
- [[mvp-corte]], [[sequencia-telas]], [[ADR-001-stack]], [[ADR-002-hospedagem-api]], [[ADR-009-guard-global-fechado]], [[ADR-010-validacao-com-zod]], [[ADR-014-admin-so-com-email-confirmado]]

## Decisões do Diego (13/11)

Perguntas levadas pelo Orchestrator. Resposta do Diego: "todas as recomendadas".

1. **Início do admin: A.** Menu e 2 alertas ("N cervejas com estoque baixo" e "N pedidos pagos aguardando preparo"); sem faturamento nem comparativos (LB-78 fora).
2. **Fotos da cerveja: A.** Uma foto por cerveja, convertida para WebP no navegador, até 5 MB (o original; o WebP final tem até 40 KB), no armazenamento de arquivos do Supabase.
3. **Estoque mínimo: A.** 6 unidades por padrão, editável por cerveja.
4. **Cancelar pedido pago: A.** O admin cancela até antes de "Saiu para entrega", com motivo; o estoque volta. ~~Pedido pago mostra "Faça o reembolso no painel do Mercado Pago."~~ **Superado:** o pagamento é só visual, não há reembolso nem aviso ([[ADR-020-aviso-de-portfolio-no-pagamento]], seção Pedidos).
5. **Dados do cliente no pedido (LGPD): A.** Na fila, número, data, status, total e bairro; no detalhe, nome, telefone, endereço completo e "Abrir no mapa" (Google Maps, aberto só quando o admin toca).
6. **Regras de entrega: A.** Só os 5 campos do frete e o simulador, sem prazo.

As 6 respostas acima são do Diego. As escolhas operacionais abaixo, tomadas sem consulta, ficam valendo e continuam vetáveis por ele.

## Decisões tomadas sem consulta

Recomendações aplicadas pelo Spec em 13/11; qualquer uma pode ser vetada.

- **Envio da foto pelo servidor do site com a sessão do admin** e política do armazenamento pelo papel admin, sem chave de serviço ([[ADR-017-fotos-com-sessao-do-admin]]); original até 5 MB e WebP final otimizado até 40 KB, foto recortada com fundo transparente, caminho gerado pela API e válido por 10 min, sem sobrescrever.
- **Motivo do cancelamento interno**; "Abrir no mapa" só com o endereço.
- **"Baixo" com o disponível igual ou abaixo do mínimo.**
- **Menu só com o que está no MVP** (Resumo, Produtos, Estoque, Pedidos e, no fim do Resumo, Configurações de entrega; antes: Início, Cervejas, Estoque, Pedidos, Entrega).
- **Fila sem tempo real**, com "Atualizar".
- **Transições só para a frente**; cancelar até "Em preparo".
- **Slug fixo depois de criado**, com "-2" para repetido.
- **Estoque inicial e mínimo no cadastro;** depois, estoque só pela tela de Estoque (Entrada, Perda, Correção), sem deixar o físico abaixo do reservado.
- **Origem editada por endereço**, com as coordenadas calculadas pela API.
- **Faixas dos campos** (nome 80, estilo 40, volume 100 a 2000 ml, teor 0 a 20 %, IBU 0 a 150, frete e raio nas faixas acima).
- **Sem sessão em `/admin/*`, "não encontrada"** (não leva a `/entrar`).
- **Textos novos:** "Novo produto" (antes "Nova cerveja"), "Inativa", "Baixo", "Entrada inicial", "Envie uma imagem PNG, JPG ou WebP de até 5 MB.", "O estoque físico não pode ficar negativo.", "O estoque físico não pode ficar abaixo das N unidades reservadas.", "Iniciar preparo", "Saiu para entrega", "Marcar como entregue", "Cancelar pedido", "Confirmar pagamento" (15/11), "Atualizar" e os alertas do início.

## Tickets propostos

Reconciliação das issues #72, #73, #75, #76 e #77, a pedir ao Orchestrator depois do merge desta spec (aprovação permanente para reconciliar issue com spec mergeada): link para esta spec e o recorte de cada card (no #73, 1 foto; no #76, sem tempo real nem som; no #77, sem prazo, horário e WhatsApp). Nenhuma issue nova.
