---
tags: [inbox, api, checkout]
---

# API do checkout: o que existe e o que falta

Mapeamento só de leitura feito pelo Back em 2026-12-14, a pedido do Orchestrator, para a tela "Finalizar pedido" (`/checkout`, página única). Compara a API e o `@leguele/shared` na `main` com [[checkout]], [[pagamento]], [[pedidos-cliente]] e [[enderecos-entrega]]. Nada foi implementado.

**Resumo:** a API cobre todos os fluxos da tela. Não falta nenhuma rota. As lacunas são de contrato (códigos de erro que a API devolve e o `@leguele/shared` não descreve), de documentação (Swagger e specs desatualizados) e de dois detalhes de robustez.

## O que a tela usa e onde está

| Necessidade da tela | Rota (todas exigem token) | Contrato em `@leguele/shared` | Situação |
| --- | --- | --- | --- |
| Cotar o frete do endereço | `GET /me/enderecos/:id/frete` | `cotacaoDeFreteSchema` (`naArea`, `freteCentavos`, `gratis`) | Existe. O subtotal vem da Geladeira da conta; valor na consulta é ignorado; endereço de outro cliente dá 404. |
| Regras públicas do frete (taxa, km, raio, grátis a partir de) | `GET /entrega/configuracao` | `configuracaoPublicaDeEntregaSchema` | Existe. |
| Listar e escolher endereço | `GET /me/enderecos` (+ `POST`, `PUT :id`, `POST :id/padrao`, `DELETE :id`) | `enderecoRespostaSchema` | Existe. |
| Geladeira ao vivo (stepper, revalidação) | `GET` e `PUT /me/geladeira`, `POST /geladeira/validar` | schemas de `geladeira` | Existe. |
| Criar o pedido (entrega ou retirada, Pix, cartão ou boleto) | `POST /me/pedidos`, cabeçalho `Idempotency-Key` (16 a 128 caracteres `[A-Za-z0-9_-]`), limite de 10 por conta por minuto | `criarPedidoRequestSchema`, `chaveDeIdempotenciaSchema`, `pedidoCriadoSchema` | Existe e segue a spec (ver abaixo). |
| Confirmar o pagamento visual | `POST /me/pedidos/:id/confirmar-pagamento` | `confirmacaoDoPagamentoSchema` (`emailEnviado`), `erroDaConfirmacaoSchema` | Existe. Repetir em pedido pago dá 200 sem novo efeito. |
| Ler um pedido | `GET /me/pedidos/:id` | `pedidoDoClienteSchema` (inclui `enderecoDeEntrega` opcional, `historico` e, por item, `volumeMl` e `imagemUrl` de hoje, não da compra) | Existe. Expira o pedido vencido na leitura; pedido alheio e inexistente dão o mesmo 404. |
| Achar o pedido pendente ao abrir o checkout | `GET /me/pedidos?status=aguardando-pagamento&limite=1` | `listaDePedidosSchema` | Existe. A lista aplica a expiração, então um pendente que volta está dentro da validade. |
| Confirmar pelo admin | `POST /admin/pedidos/:id/confirmar-pagamento` | igual | Existe, fora da tela do cliente. |

### Criar o pedido: conferência contra a spec

Cada regra de [[checkout]] abaixo existe em `order/application/create-order.ts` e tem teste (`create-order.test.ts`, `order.controller.integration.test.ts`):

- `modo` ausente vale entrega; entrega sem `enderecoId` dá 422 `ADDRESS_REQUIRED`; na retirada o `enderecoId` é ignorado, não há área nem mapas e o frete é 0; valor de frete no corpo nunca é lido.
- Forma de pagamento aceita `pix`, `boleto` e `cartao` com `parcelas` de 1 a 12; boleto é só rótulo.
- Ordem dos passos: maioridade, idempotência, pedido pendente, endereço e área, Geladeira revalidada, total visto, trava de estoque em ordem fixa, criação com cópia dos itens e do endereço, reservas e baixas pendentes.
- Erros: 422 `UNDERAGE`, `BIRTH_DATE_REQUIRED`, `ADDRESS_REQUIRED`, `OUT_OF_DELIVERY_AREA`, `EMPTY_FRIDGE`, `IDEMPOTENCY_KEY_REUSED`; 409 `PENDING_ORDER` (com `pedidoId`), `TOTAL_CHANGED` (com `ajustes` e `totalAtualCentavos`) e `OUT_OF_STOCK` (com `cervejas` e `ajustes`).
- Os ajustes da revalidação ficam gravados na Geladeira mesmo quando o pedido não é criado, porque a revalidação roda em transação própria.
- Duas criações do mesmo cliente são serializadas (`creation.run(ownerId, ...)`).

## O que falta ou diverge

### Lacunas que afetam a tela (corrigir)

1. **Os 503 de frete não estão no contrato.** `POST /me/pedidos` responde 503 `MAPS_UNAVAILABLE` (mapas fora do ar) e 503 `DELIVERY_SETTINGS_MISSING` (sem a linha de configurações), ambos com a mensagem "Não conseguimos calcular o frete agora. Tente de novo em instantes." (`order-http-errors.ts`). Nenhum dos dois está em `CODIGOS_DE_ERRO_DO_PEDIDO` nem em `erroDoPedidoSchema`. Efeito no site: `criar-e-confirmar.ts` lê o erro com `erroDoPedidoSchema.safeParse`, falha e devolve `{ tipo: "erro" }`, a mensagem genérica, em vez do texto de frete que a spec pede. O Front já trata esses dois códigos nas ações de endereço (`conta/enderecos/actions.ts`), mas só como string solta. Correção proposta: acrescentar os dois códigos ao contrato (PR só do shared, como na fatia 1 de [[checkout]]) e o Front passa a reconhecê-los.
2. **O Swagger de `POST /me/pedidos` está desatualizado.** A descrição ainda diz que o corpo traz "só o endereço, a forma de pagamento (Pix, ou cartão com as parcelas)". Faltam `modo` (`entrega` ou `retirada`, ausente vale entrega), o boleto e a regra de que `enderecoId` só vale na entrega. Também faltam `ADDRESS_REQUIRED` e os dois 503 em `ApiUnprocessableEntityResponse` e numa nova resposta 503. Quem lê o Swagger monta o corpo errado.
3. **Quatro códigos que a API devolve não têm um schema único.** `ORDER_EXPIRED` e `PAYMENT_NOT_CONFIRMABLE` estão em `erroDaConfirmacaoSchema`, e os dois 503 acima não estão em lugar nenhum. Uma lista só de "códigos de erro da API de pedidos" evitaria o `safeParse` falhar em código novo.

### Divergências de documentação (spec)

4. **O destino depois de "Finalizar pedido" está escrito de dois jeitos.** [[checkout]] diz que o cliente vai à tela de pagamento do pedido (`/pedido/[id]/pagamento`). O aviso de 1/12 em [[pagamento]] diz que o botão leva a uma tela simples "Pagamento confirmado", e é isso que o site faz: `criarEConfirmarPedido` cria e já chama `confirmar-pagamento`. A API suporta os dois. A spec de checkout precisa dizer qual vale. Isso é decisão de produto (ver a pergunta ao Diego no fim).
5. **[[pagamento]] ainda tem "A API não tem rota de pagamento" (linha 114)** e "ação do admin" como recomendação vigente em partes do texto, enquanto a rota do cliente existe desde o #337. Ajuste de texto, sem código.

### Robustez (baixa prioridade, sem mudar comportamento)

6. **A criação cota o frete duas vezes na entrega, mas não chama os mapas duas vezes.** Primeiro com subtotal 0 só para saber se o endereço está na área (passo 4) e depois com o subtotal real (passo 6). A rota só é calculada quando a origem das configurações mudou, e o resultado é gravado no endereço; a segunda cotação lê esse valor do banco. O custo real são duas leituras baratas (lista de endereços e configurações). Corrigido em 2026-12-14: a versão anterior desta nota dizia que eram duas chamadas ao adaptador de mapas, o que não é verdade. Não vale mudar: unir as duas cotações exigiria mexer na ordem da spec (área antes do estoque) ou numa nova porta.
7. **A cotação não devolve o subtotal nem o total.** `GET /me/enderecos/:id/frete` só traz o frete. Com o stepper alterando a Geladeira ao vivo, o Front soma o subtotal que ele tem com o frete cotado; se o subtotal mudar entre uma coisa e outra, o total visto fica errado e o `POST` responde `TOTAL_CHANGED`. O resultado é seguro (a API nunca cria com total errado), só gera um aviso extra. Opcional: incluir `subtotalCentavos` na cotação.
8. **`confirmar-pagamento` do cliente não tem limite de requisições** (criar pedido tem 10 por minuto por conta). A rota é idempotente e só mexe no pedido do próprio cliente, então o risco é pequeno. Aviso para quando existir revisão de segurança.

## Já está certo (sem ação)

- Cópia do endereço, do nome e do telefone no pedido; retirada sem endereço no `pedidoDoClienteSchema`.
- Idempotência por cliente, 24 horas, com hash do corpo; erro não grava a chave.
- Pendente: 409 `PENDING_ORDER` com `pedidoId` e a lista com `status` para o site achar o pedido ao abrir `/checkout`.
- Testes de retirada e de boleto existem na criação e no HTTP.

## Pergunta que é do Diego

1. **Depois de "Finalizar pedido": ir direto a "Pagamento confirmado" (hoje) ou passar pela tela do Pix/cartão/boleto antes?** Contexto: [[checkout]] e [[pagamento]] divergem (item 4). A) Manter o atual: o pedido já nasce confirmado, a tela só mostra o resultado, e a spec de checkout é ajustada. B) Voltar ao fluxo com a tela de pagamento visual e o botão "Já paguei", o que cria `/pedido/[id]/pagamento` e a leitura do status a cada 5 s. Impacto: A não exige nada na API; B reaproveita as rotas que já existem, mas dá mais trabalho no Front. Recomendação: A, porque já está feito e o pagamento é só visual ([[ADR-018-pagamento-simulado]]), com a spec ajustada para refletir isso.
