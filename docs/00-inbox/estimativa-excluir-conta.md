---
tipo: estimativa
status: aguardando o Diego
atualizado: 2026-12-16
tags:
  - inbox
  - lgpd
  - api
---

# Estimativa técnica: "Excluir minha conta" e "Exportar meus dados" (LGPD)

Só estimativa do Back. **Nenhum código foi escrito, nenhuma migration criada.** Implementar é decisão do Diego (escopo, prazo e segredo em produção, ver "Decisões"). Complementa a [[auditoria-lgpd]] (lacuna 3), que recomenda deixar para depois da entrega de 23/12 e manter o canal por e-mail. Contexto: projeto de portfólio, sem pedido nem pagamento real ([[ADR-020-aviso-de-portfolio-no-pagamento]]).

## 1. O que existe hoje

| Peça | Estado hoje |
| --- | --- |
| Conta | Supabase Auth (`auth.users`: e-mail, hash da senha, identidades). `profiles.id` **é** o id do Auth, mas **sem chave estrangeira** para `auth.users`: apagar um lado não afeta o outro. |
| `profiles` | e-mail (único), papel, nome, telefone, data de nascimento, versões e data do aceite dos Termos e da Privacidade. |
| Rotas de conta | `POST/PUT/GET /me/profile`. **Não há** `DELETE /me` nem rota de exportação. Só endereço se exclui (`DELETE /me/enderecos/:id`). |
| Auth admin na API | `SupabaseAuthAdmin` (`findByEmail`, `createConfirmedUser`), usado **só pelo seed**, com `SUPABASE_SERVICE_ROLE_KEY`. A chave de serviço **não deve existir em produção** ([[checklist-producao]]). A API em produção só verifica tokens (JWKS). |
| Canal atual | Pedido por e-mail ao responsável, como diz a Política de Privacidade ("Seus direitos"). |

### Chaves estrangeiras que decidem tudo (schema Prisma)

| Tabela | Vínculo com o perfil | O que acontece se o perfil for apagado |
| --- | --- | --- |
| `addresses`, `fridges` (e `fridge_items`), `idempotency_keys` | `onDelete: Cascade` | somem junto |
| `beer_photo_uploads` (só admin) | `Cascade` | some |
| `orders` | **`Restrict`** | **o `DELETE` do perfil falha enquanto houver um pedido** |
| `order_status_history.actor_id`, `stock_movements.actor_id` | `SetNull` | só admin; o histórico fica sem autor |
| `order_items`, `payments`, `payment_marks`, `stock_reservations`, `fridge_pending_deductions` | `Cascade` a partir do **pedido** | somem se o pedido for apagado |
| `stock_movements.order_id`, `payment_events.order_id` | `SetNull` a partir do pedido | ficam sem pedido |

**Dado pessoal fora das tabelas do perfil:** o pedido guarda **cópia** de nome, telefone e endereço de entrega (`customer_name`, `customer_phone`, `ship_*`). Apagar endereço e perfil **não limpa** isso. Também há e-mail no Auth e nos backups manuais do banco ([[backup-e-restauracao-supabase]]). Logs da API não registram dado pessoal ([[observabilidade-producao]]).

## 2. Recomendação de modelo: anonimizar, não apagar

Apagar pedidos desmonta estoque, histórico de status, baixas e o resumo do admin. Em um sistema real com pagamento haveria também obrigação fiscal de guardar o registro; aqui nada é cobrado, mas o modelo certo é o mesmo e é o mais simples:

- **Apagar** o que é só da pessoa: endereços, Geladeira, chaves de idempotência, usuário no Supabase Auth.
- **Anonimizar** o que precisa ficar: o **perfil vira lápide** (a linha fica, por causa do `Restrict`), com e-mail trocado por `excluida-<id>@leguele.invalid` (o e-mail é único), nome, telefone e data de nascimento nulos; os **pedidos** perdem `customer_name` ("Conta excluída"), `customer_phone` e `ship_*`, mas mantêm itens, valores, status e datas.
- Guardar as versões de aceite e a data da exclusão (sem dado pessoal): é a prova de que o pedido foi atendido.

## 3. Esboço de rota e casos de uso

**Excluir: `DELETE /me`** (autenticada, só cliente; admin não se exclui pela API).
- Corpo: `{ "confirmacao": "EXCLUIR" }` (evita clique acidental); limite por conta de 3 por hora (`AccountRateLimit`).
- Caso de uso `DeleteAccount`, em uma transação (mesmo padrão da trava por cliente do [[ADR-019-criacao-do-pedido-serializada-por-cliente]]):
  1. trava o perfil; se `deleted_at` já existe, devolve 204 (idempotente);
  2. se houver pedido **pago, em preparo ou saiu para entrega**: recusa com `409 ACCOUNT_HAS_ACTIVE_ORDERS` ("Você tem um pedido em andamento. Fale com a loja ou espere a entrega.");
  3. se houver pedido **aguardando pagamento**: cancela com o caso de uso existente (`CancelOrder`), que devolve as reservas de estoque;
  4. anonimiza pedidos e perfil, apaga endereços, Geladeira e chaves; grava `deleted_at`;
  5. **depois** da transação, chama `DELETE /auth/v1/admin/users/<id>` (Auth). Se falhar, a rota pode ser repetida (passo 1); o perfil já está marcado, então a conta não funciona mais.
- **Token ainda válido:** o JWT do Supabase vale até ~1 h e o `POST /me/profile` criaria o perfil de novo. Por isso a lápide fica e o guard (`AccessGuard`) passa a tratar perfil com `deleted_at` como 401.

**Exportar: `GET /me/dados`** (autenticada, cliente).
- Caso de uso `ExportMyData`: devolve **JSON** com perfil (sem papel interno), aceite dos termos, endereços (inclui latitude/longitude, que são dado da pessoa), Geladeira e **todos os pedidos** com itens, valores, status e histórico de status **sem o id do admin**, mais um `geradoEm`. Cabeçalho `Content-Disposition: attachment`; limite de 5 por hora por conta.
- Sem migration e sem serviço novo. Pedidos de uma conta têm tamanho pequeno; sem paginação na primeira versão (tetos de 1 000 pedidos e 100 endereços, com aviso se passar).

## 4. Migrations necessárias

Uma só, **aditiva e segura** (31 em produção hoje, o backup de [[backup-e-restauracao-supabase]] vale antes de aplicar):

```
ALTER TABLE profiles ADD COLUMN deleted_at timestamptz NULL;
```

Nada destrutivo: não há `DROP` nem mudança de FK, porque o modelo de lápide mantém o `Restrict`. A aplicação em produção é do Diego (política de migration). `orders.customer_name` já é obrigatório; recebe o texto "Conta excluída".

## 5. Riscos e pontos de atenção

| Risco | Gravidade | Tratamento |
| --- | --- | --- |
| **Segredo novo em produção** (`SUPABASE_SERVICE_ROLE_KEY` na API) para apagar o usuário do Auth; hoje é proibido por regra. A chave dá acesso total ao projeto. | **Alta** (é decisão do Diego, item 6) | Opções: (a) pôr a chave só no projeto da API, com uso restrito a esta rota e revisão do código; (b) **não** apagar o usuário do Auth na API: a lápide já impede o uso da conta e o Diego remove o usuário no painel do Supabase (manual, aceitável em portfólio). |
| Pedido em andamento bloqueia a exclusão | Média | Mensagem clara em pt-BR; é regra de negócio, não bug. |
| Reserva de estoque de pedido pendente | Média | O cancelamento passa por `CancelOrder` (já testado): reservas liberadas, baixas pendentes descartadas. |
| Recriar a conta com o mesmo e-mail | Baixa | O e-mail da lápide muda, então o cadastro novo é livre; o Auth, se não for apagado (opção b), mantém o e-mail e **impede** novo cadastro até o Diego remover. |
| **Backups manuais** guardam o dado antigo | Média (LGPD) | Dizer na Privacidade que cópias de segurança são removidas em prazo definido (ver [[auditoria-lgpd]], lacuna 5) e descartar os dumps antigos ([[restauracao-do-supabase-passo-a-passo]]). |
| Auditoria: sem registro de quem pediu a exclusão | Baixa | A lápide (`deleted_at`, versões aceitas, sem dado pessoal) e um log `info` "Conta excluída" com o `requestId`. Não guardar e-mail no log. |
| Exportar vaza dado de terceiro | Média | Resposta montada só com linhas da própria conta; teste de que outra conta não aparece e de que o id do admin sai. |
| Texto legal e versão dos Termos/Privacidade mudam | Média | **Texto legal é do Diego**: o Spec escreve, ele aprova; muda `legal.ts` e `legal-versions.ts`. |

## 6. Esforço

| Parte | Dono | Estimativa |
| --- | --- | --- |
| Migration `deleted_at` + guard (conta marcada vira 401) + testes | Back | 0,5 dia |
| `DeleteAccount` (regras, cancelamento do pendente, anonimização) + integração com banco real | Back | 1,5 dia |
| Remoção no Auth (`deleteUser` no `SupabaseAuthAdmin`, só se a opção (a) for escolhida) | Back | 0,5 dia |
| `ExportMyData` + rota + testes de isolamento entre contas | Back | 1 dia |
| Controllers, Swagger, limites por conta, README e spec | Back | 0,5 dia |
| Telas: "Excluir minha conta" (confirmação digitada) e "Baixar meus dados" em Dados pessoais + E2E | Front | 2 dias |
| Texto legal, spec e ADR (lápide e anonimização) | Spec e Diego | 0,5 dia |
| **Total** | | **cerca de 6 a 7 dias de trabalho de uma pessoa** (Back ~4, Front ~2, texto ~0,5); só **exportar** é ~2 dias (Back 1 + Front 1) e não precisa de migration nem de segredo |

Com os agentes, o caminho crítico é a decisão do segredo e o texto legal, não o código.

## 7. Decisões que são do Diego

1. **Fazer agora, depois ou nunca?** Recomendação do Back (e da [[auditoria-lgpd]]): **depois de 23/12**; entregar antes só o que é barato e sem segredo.
2. **Se for fazer: começar por Exportar** (2 dias, sem migration, sem segredo) e deixar Excluir para a etapa seguinte. Alternativa: os dois juntos.
3. **Remoção no Auth:** opção (a) chave de serviço só na API, ou (b) o Diego remove o usuário no painel (recomendada para portfólio).
4. **Retenção dos backups** e o texto de prazo de resposta (lacunas 4 e 5 da auditoria).

Candidatos a ADR: sim, **um** (se for implementado): "Exclusão de conta por anonimização com perfil lápide" (difícil de reverter, surpreende quem lê o código, trade-off entre apagar e preservar pedidos).
