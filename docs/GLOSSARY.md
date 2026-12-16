---
tipo: glossario
atualizado: 2026-12-16
tags:
  - glossario
---

# Glossário: Leguelé Beer

Linguagem do e-commerce da cervejaria Leguelé Beer. Use estes termos em specs, issues, testes e código. Ver [[visao]].

## Pessoas

**Cliente**:
Pessoa com conta na loja, que pode finalizar uma compra.
_Evite_: usuário, comprador

**Convidado**:
Pessoa que usa a loja sem ter entrado numa conta. Pode montar a Geladeira, mas precisa entrar numa conta para finalizar a compra.
_Evite_: visitante, anônimo

**Admin**:
Pessoa que opera a loja (cervejas, estoque e pedidos). É uma conta com o papel admin. Ver [[guards-api]].
_Evite_: administrador do sistema, superusuário

**Perfil**:
Dados do cliente guardados pela loja (nome e telefone, no cadastro; data de nascimento, em "Dados pessoais"), criados no primeiro acesso à conta. Ver [[cadastro-login]] e [[dados-pessoais]].
_Evite_: usuário, cadastro (quando se quer dizer os dados)

## Acesso

**Confirmação de maioridade**:
Resposta "tenho 18 anos ou mais" dada na entrada do site, lembrada por 30 dias no navegador. Não valida documento. Ver [[maioridade-entrada]].
_Evite_: age gate, verificação de idade

## Catálogo

**Catálogo**:
O conjunto das cervejas ativas à venda e a página que as lista com filtros e ordenação. Ver [[catalogo]].
_Evite_: vitrine, loja, produtos

**Cerveja**:
Um rótulo vendido pela Leguelé Beer, com estilo, teor alcoólico, IBU e preço próprios.
_Evite_: produto, item, SKU

**Categoria**:
Agrupamento de cervejas por estilo que organiza o catálogo e as prateleiras da Geladeira. É cadastrada e pode mudar.
_Evite_: tipo, família

**Cerveja ativa**:
Cerveja que aparece para os clientes. Uma cerveja inativa continua cadastrada, mas fica fora do catálogo e dos contadores.
_Evite_: publicada, visível

**Quantidade disponível**:
Estoque físico da cerveja menos as unidades reservadas em pedidos "Aguardando pagamento" ainda dentro da validade; a reserva de pedido vencido não conta. Ver [[checkout]].
_Evite_: estoque (quando se quer dizer o que ainda pode ser vendido)

**Esgotada**:
Cerveja ativa com quantidade disponível igual a zero. Continua no catálogo, mas não pode ser adicionada à Geladeira.
_Evite_: indisponível, sem estoque, inativa

**Destaque**:
Cerveja marcada para aparecer na seção "Destaques da Leguelé" da home.
_Evite_: featured, vitrine

**Relevância**:
Ordem padrão do catálogo: destaques primeiro, depois a ordem das categorias e, por fim, o nome da cerveja. As esgotadas ficam sempre no fim, como em qualquer ordenação.
_Evite_: recomendados, padrão

**Faixa de categorias**:
Fileira rolável de chips, um por categoria com cervejas ativas, com a quantidade de cervejas ativas de cada uma.
_Evite_: menu de categorias, abas

## Compra

**Geladeira**:
O carrinho da loja, exibido como uma geladeira com uma prateleira por categoria. Ver [[geladeira]].
_Evite_: carrinho, sacola, cesta

**Prateleira**:
Faixa da Geladeira que guarda as cervejas de uma categoria, na ordem das categorias do catálogo. Ver [[geladeira]].
_Evite_: seção, linha

**Garrafa fantasma**:
Silhueta tracejada com "+" numa posição livre da prateleira; ao tocar, abre, na própria Geladeira, a lista de adicionar as cervejas da categoria da prateleira. Ver [[geladeira]].
_Evite_: placeholder, slot vazio

**Revalidação**:
Conferência da Geladeira pela API (preço, cerveja ativa e quantidade disponível) ao abrir a Geladeira e ao iniciar o checkout; o que muda vira um aviso para o cliente. Ver [[geladeira]].
_Evite_: sincronização (quando se quer dizer a conferência de preço e estoque)

## Entrega

**Endereço principal**:
O endereço do cliente usado primeiro no frete do resumo da Geladeira e no checkout. Cada cliente com endereço tem exatamente um. Muda por **"Tornar principal"** no cartão da lista ou pela caixa do formulário de editar (a rota da API ainda se chama `/padrao`). Antes de 16/12 o termo era "endereço padrão". Ver [[enderecos-entrega]].
_Evite_: endereço padrão, endereço favorito

**Apelido do endereço**:
Nome curto e opcional (até 30 caracteres) que o cliente dá ao endereço, com sugestões "Casa" e "Trabalho" e texto livre; sem apelido, a lista mostra "Endereço". Ver [[enderecos-entrega]].
_Evite_: nome do endereço, rótulo

**Fora da área**:
Endereço salvo que fica além do raio de entrega: ganha o selo "Fora da área" na lista e o aviso "Endereço fora da área de entrega…" depois de salvar (`?aviso=fora-da-area`), e não serve para comprar. Ver [[enderecos-entrega]].
_Evite_: sem cobertura, não atendido

**Área de entrega**:
Os endereços até o raio máximo de distância de rota da cervejaria (25 km de início). Fora dela, o endereço pode ser salvo, mas não serve para comprar. Ver [[enderecos-entrega]].
_Evite_: região atendida, cobertura

**Frete**:
Valor da entrega: taxa base mais o valor por km da distância de rota, arredondado para cima em R$ 0,50; grátis com subtotal a partir de R$ 150,00. Ver [[enderecos-entrega]].
_Evite_: taxa de entrega, envio

## Pedidos

**Finalizar pedido**:
O botão do checkout que cria o pedido e leva direto à tela "Pagamento confirmado" ([[ADR-024-fluxo-direto-a-pagamento-confirmado]]). Ver [[checkout]].
_Evite_: pagar, comprar agora

**Pedido pendente**:
Pedido do cliente em "Aguardando pagamento" dentro da validade. Cada cliente tem no máximo um; ao tentar finalizar com um pendente, a API devolve o erro `PENDING_ORDER` (409) e o site leva o cliente a "Meus pedidos". Ver [[checkout]] e [[ADR-019-criacao-do-pedido-serializada-por-cliente]].
_Evite_: pedido em aberto, carrinho salvo

**Chave de idempotência**:
Cabeçalho `Idempotency-Key` (16 a 128 caracteres) obrigatório ao criar o pedido: repetir a mesma chave devolve o mesmo pedido, sem duplicar (duplo clique, rede ruim). Vale 24 horas. Ver [[checkout]].
_Evite_: token do pedido, id da requisição

**Pedido**:
A compra criada no checkout, com as cervejas, os preços e o endereço gravados no momento da compra. Ver [[checkout]] e [[pedidos-cliente]].
_Evite_: compra (quando se quer dizer o registro), ordem

**Número do pedido**:
Código mostrado ao cliente e ao admin, "#LB" seguido de 6 dígitos (ex.: "#LB482731"). Não é o id do pedido na URL. Ver [[pedidos-cliente]].
_Evite_: código, protocolo

**Status do pedido**:
Etapa em que o pedido está: Aguardando pagamento, Pago, Em preparo, Saiu para entrega, Entregue ou Cancelado. Ver [[pedidos-cliente]].
_Evite_: situação, estado

**Validade do pedido**:
Os 30 minutos, desde a criação, em que um pedido "Aguardando pagamento" pode ser pago; a partir de 30:00 ele está vencido e é cancelado no próximo uso ou pelo cron. Ver [[pagamento]].
_Evite_: prazo, timeout

**Reserva**:
Unidades de uma cerveja presas a um pedido "Aguardando pagamento" dentro da validade; só a reserva válida conta na quantidade disponível. Ver [[checkout]] e [[pagamento]].
_Evite_: bloqueio, separação

**Pagamento simulado**:
O pagamento do Leguelé Beer é só visual, sem gateway, cobrança nem dado real, e nenhum valor é cobrado. Desde o [[ADR-024-fluxo-direto-a-pagamento-confirmado]] (15/12), "Finalizar pedido" vai **direto** a "Pagamento confirmado", sem telas de Pix, cartão, boleto, revisão nem pagamento recusado. O admin ainda tem a ação "Confirmar pagamento" para pedidos "Aguardando pagamento". Ver [[pagamento]], [[ADR-020-aviso-de-portfolio-no-pagamento]] (aviso de projeto sem fins lucrativos) e [[ADR-018-pagamento-simulado]] (substituído).
_Evite_: sandbox, modo de testes, pagamento fake

**Aviso de pagamento**:
**Fora do MVP** desde 15/11: o pagamento é só visual, sem gateway nem aviso ([[ADR-018-pagamento-simulado]]). Era a mensagem do gateway à API quando um pagamento mudava.
_Evite_: webhook (fora do código), notificação, callback

## Estoque

**Estoque físico**:
Unidades de uma cerveja que estão na cervejaria, inclusive as reservadas. Muda só por movimento de estoque. Ver [[admin]].
_Evite_: estoque total, saldo

**Reservado**:
Unidades de uma cerveja presas em pedidos "Aguardando pagamento". Viram baixa no estoque físico quando o admin confirma o pagamento e voltam a ficar disponíveis quando o pedido é cancelado. Ver [[pagamento]].
_Evite_: bloqueado, separado

**Estoque mínimo**:
Quantidade de uma cerveja a partir da qual o admin vê o selo "Baixo" (disponível igual ou abaixo dele); 6 por padrão. Não é o aviso de estoque baixo ao cliente da [[produto]]. Ver [[admin]].
_Evite_: estoque de segurança, alerta

**Movimento de estoque**:
Registro de uma mudança no estoque físico: entrada, perda, correção, venda ou cancelamento, com data, quantidade, motivo e saldo depois. Ver [[admin]].
_Evite_: lançamento, ajuste (quando se quer dizer o registro)

## Admin e operação

**Painel**:
A área do admin (`/admin`), com as abas "Resumo", "Produtos", "Estoque" e "Pedidos". O **Resumo** mostra os números do dia (pedidos de hoje na fronteira de Maceió, faturamento e fila). Não confundir com o botão "Resumo" da Geladeira, que abre o resumo do pedido (subtotal e frete). Ver [[admin]] e [[geladeira]].
_Evite_: dashboard, backoffice

**Notas de sabor**:
Texto curto da cerveja (`tastingNotes`, até 160 caracteres) sobre aroma, corpo e final, mostrado na página do produto; é conteúdo do Diego e o admin pode editar. Ver [[produto]] e [[textos-de-sabor-propostos]].
_Evite_: descrição (é outro campo), review

**Esqueleto de carregamento**:
Estado de carregamento de uma tela, com blocos no lugar do conteúdo, em vez de tela em branco. Vem de `loading.tsx` em 11 telas (Catálogo, Produto, Admin, Conta, Dados pessoais, Endereços com novo e editar, Meus pedidos, Detalhe do pedido e Pedido confirmado). A **Geladeira** não tem `loading.tsx`: o esqueleto dela é interno a `geladeira-tela.tsx` (`esqueleto-da-geladeira`), e o **Checkout** fica sem esqueleto. Ver [[erros-e-vazios]].
_Evite_: spinner de página, tela de carregando

**requestId**:
Identificador de cada requisição da API, devolvido no cabeçalho `x-request-id` (o do cliente, se for só letras, dígitos, `.`, `_` ou `-` com até 128 caracteres, ou um UUID) e presente em todo log da requisição, para achar o log de um erro relatado. Ver [[observabilidade-producao]].
_Evite_: trace id, correlation id

**PAYLOAD_TOO_LARGE**:
Código de erro (HTTP 413) da API quando o corpo enviado passa do limite, com a mensagem "O conteúdo enviado é grande demais." Ver [[api-base]].
_Evite_: erro de upload, limite de tamanho (sem o código)

**Limite de requisições**:
Teto de chamadas por minuto, por IP e por conta, que responde 429; a contagem fica na memória de cada instância da função, então o número é sinal, não garantia exata ([[ADR-025-limites-de-requisicao-em-memoria-por-instancia]]). Ver [[qualidade-compra]].
_Evite_: rate limit (no texto de produto), bloqueio

**Projeto de portfólio**:
Aviso fixo de que a Leguelé Beer no ar é um projeto sem fins lucrativos, de dados fictícios, onde nenhum pagamento é real e nenhuma venda ou entrega acontece ([[ADR-020-aviso-de-portfolio-no-pagamento]]). As descrições de metadados seguem a mesma regra ([[identidade-visual]]).
_Evite_: loja real, demo, beta
