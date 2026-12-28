---
status: pronto
modulo: conta
card-notion: LB-23
prioridade: P1
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
---

# Excluir a própria conta (LB-23)

> [!info] Origem
> Liberado pelo Diego em 27/12. A ordem do Orchestrator: só a própria conta; anonimizar, e manter pedidos anonimizados **se a lei exigir**. A cópia dos dados já existe ([[exportar-dados-da-conta]]).

> [!important] Minha leitura da ordem, vetável
> O projeto não tem venda real, nota fiscal nem pagamento, então não identifiquei obrigação legal de guardar os pedidos. Por isso a **recomendada é apagar tudo**, inclusive os pedidos. É também o que o [[runbook-de-incidentes]] (seção 6) já manda fazer à mão, e dispensa migration.
> **Alternativa:** manter os pedidos sem nome, telefone, endereço e vínculo com a conta. Exige migration, porque o pedido hoje é preso ao perfil, e só se justifica se um dia houver venda real ([[estimativa-excluir-conta]]). Isto não é revisão jurídica.

## História de usuário

- **Como** cliente logado
- **Quero** excluir a minha conta pelo site
- **Para** que a Leguelé deixe de guardar os meus dados, sem precisar mandar e-mail

## Cenários

```gherkin
# language: pt
Funcionalidade: Excluir a própria conta

  Cenário: Excluir com sucesso
    Dado que estou logada e tenho endereços, Geladeira e pedidos entregues
    Quando abro "Excluir minha conta", informo a senha atual, digito "EXCLUIR" e confirmo
    Então vou para a boas-vindas com o aviso "Sua conta foi excluída."
    E não resta no banco nenhum perfil, endereço, Geladeira ou pedido meu
    E entrar com o e-mail e a senha antigos não funciona
    E posso criar uma conta nova com o mesmo e-mail, sem nada da anterior

  Esquema do Cenário: Sem prova de que sou eu
    Dado que <situação>
    Quando confirmo a exclusão
    Então vejo "<mensagem>" e nada é apagado

    Exemplos:
      | situação                                                  | mensagem                                      |
      | erro a senha atual                                        | Senha atual incorreta.                        |
      | entro só com o Google e o último login tem mais de 5 minutos | Entre de novo com o Google para confirmar. |

  Cenário: Pedido em andamento
    Dado que tenho um pedido "Pago" com 3 Maré Alta
    Quando excluo a conta
    Então as 3 unidades voltam ao estoque
    E o pedido é apagado com os demais

  Cenário: Falha no meio da exclusão
    Dado que o banco falha antes de concluir
    Quando confirmo a exclusão
    Então vejo "Não foi possível excluir sua conta agora. Tente de novo."
    E continuo logada, com todos os meus dados como estavam

  Cenário: Só a própria conta
    Dado que outra cliente tem conta e pedidos
    Quando excluo a minha, mesmo enviando o id dela no pedido
    Então nada dela muda

  Cenário: Conta de admin
    Dado que entrei como admin
    Quando abro "Minha Conta" ou chamo a rota de exclusão
    Então não vejo a opção de excluir, e a API responde 403 sem apagar nada
```

## Regras de negócio

- **Quem:** a conta do token. A rota não lê id do corpo nem da URL. Admin não se exclui, para a loja não ficar sem administrador.
- **O que some:** usuário do login, perfil, aceite, endereços, Geladeira, pedidos com itens e histórico, reservas e chaves de idempotência.
- **O que fica, sem ligação com a pessoa:**
  - `stock_movements`: perde o autor e o pedido, mas mantém o **motivo**, que é texto livre escrito pelo admin. A regra é não pôr dado de cliente nele; a exclusão não varre esse texto.
  - `payment_events`: perde o pedido e mantém os identificadores do evento de pagamento. Como o pagamento é simulado, não há dado de pessoa ali.
  - **O contador de usos do cupom** ([[mvp-corte]], LB-53): não diminui quando a conta é excluída, nem pelos pedidos em andamento que a exclusão cancela. O limite total do cupom continua valendo.
- **Cupom de novo com conta nova (risco aceito, decisão do Orchestrator, vetável):** o limite de um uso por conta olha os pedidos da conta. Quem exclui e recria a conta pode usar o cupom outra vez. Aceito por ser portfólio, sem venda real; guardar o e-mail para impedir isso contrariaria a exclusão.
- **Prova de identidade, além de digitar "EXCLUIR":** para que ter o celular desbloqueado não baste para apagar a conta. Na conta sem senha a proteção é menor (ver o risco aceito).
  - **Quem tem senha** é resposta do servidor (LB-26), nunca da lista de provedores do token.
  - **Conta com senha:** a tela pede a senha atual. O servidor do site entra de novo com ela, usando o e-mail da sessão, e a sessão nova substitui a antiga neste aparelho.
  - **Conta sem senha** (entrou só com o Google, LB-26): no lugar da senha, "Confirmar com o Google" refaz o login e volta à página. Se voltar com **outra** conta, a sessão atual não muda e aparece "Use a mesma conta do Google."
  - **Risco aceito (decisão do Orchestrator em 27/12, vetável):** se o Google já estiver aberto no aparelho, ele pode voltar sem pedir a senha. Nesse caso "Confirmar com o Google" **não prova quem segura o aparelho**. Aceito por ser portfólio, sem venda real; quem quiser mais proteção cria uma senha em Segurança.
  - **Quem decide é a API, nos dois casos:** só exclui se o último login **com credencial** tiver até 5 minutos; senão, 403 `REAUTH_REQUIRED`. Renovar a sessão não conta como login. Conferir só na tela ou só no servidor do site não basta, porque a API pode ser chamada direto.
- **Tudo ou nada:** uma transação só. Ou tudo é apagado, ou nada muda. O plano B abaixo é a única exceção.
- **Pedidos em andamento não bloqueiam.** "Aguardando pagamento", "Pago" e "Em preparo" passam antes pela regra atual de cancelamento, que solta a reserva ou devolve o estoque. "Saiu para entrega", "Entregue" e "Cancelado" são só apagados.
- **Corrida com pedido novo:** a exclusão usa a mesma trava por cliente da criação de pedido. Um pedido simultâneo ou entra antes e é apagado, ou falha porque a conta não existe mais.
- **Sem volta:** não há prazo de arrependimento nem recuperação. A tela diz isso e oferece antes "Baixar meus dados".
- **Outros aparelhos:** as sessões deixam de renovar. Um acesso já emitido pode durar até 1 hora, mas não encontra dado nem recria o perfil.
- **Cópias de segurança** feitas antes ainda contêm os dados até serem descartadas ([[runbook-de-incidentes]]).
- **Limite:** 5 tentativas por hora por conta. **Log:** só o resultado e o tipo de erro, sem e-mail nem nome.

## Tela e estados

Entrada em `/conta`, na seção "Cópia dos seus dados", abaixo de "Baixar meus dados": o link "Excluir minha conta" abre `/conta/excluir`. Página própria, não janela sobreposta.

| Estado | O que aparece |
| --- | --- |
| **Confirmar** | O que será apagado, "Esta ação não pode ser desfeita.", link para baixar os dados, "Senha atual" (ou "Confirmar com o Google"), campo "Digite EXCLUIR para confirmar", "Excluir definitivamente" (cor de erro) e "Cancelar" |
| **Enviando** | "Excluindo..."; botão, campo e "Cancelar" desabilitados; um segundo toque não envia de novo |
| **Erro** | A mensagem em `role="alert"`, com o "EXCLUIR" mantido, a senha vazia e o botão de volta. Limite atingido: "Muitas tentativas. Tente de novo mais tarde." |
| **Concluído** | Boas-vindas com "Sua conta foi excluída." em `role="status"` |

- "EXCLUIR" aceita minúsculas e espaços nas pontas; com qualquer outro texto, o botão fica desabilitado. "Cancelar" volta a "Minha Conta" sem mudar nada.
- A senha nunca vai para log, endereço da página ou armazenamento do navegador.
- Ao concluir, o site apaga os cookies de sessão, a Geladeira local com as suas marcas (`lb:geladeira`, `lb:geladeira-pendente` e `lb:geladeira-da-conta`) e o que o checkout guardou na aba. A confirmação de maioridade fica.
- **Resposta perdida** (a conta foi apagada, mas a rede caiu): o servidor do site repete a chamada **uma vez**, com a mesma sessão recém-confirmada. Só dois resultados contam como concluído:
  - **204**; ou
  - **401 com o código `ACCOUNT_NOT_FOUND`**: o token é válido, mas o usuário não existe mais no login.
  - Qualquer outra resposta é erro, inclusive 401 sem esse código (sessão vencida), 403, 404 e 5xx. Aí o site **não** diz que a conta foi excluída.
  - Se a repetição também falhar, a tela mostra o erro. No envio seguinte a senha seria recusada por falta de conta; antes de mostrar "Senha atual incorreta.", o site repete a consulta de existência com a sessão atual, e só `ACCOUNT_NOT_FOUND` leva a "concluído".

## Para o Back

- **Rota (proposta):** `DELETE /me/conta`. A API confere nesta ordem: token (401), existência do usuário no login (401 `ACCOUNT_NOT_FOUND`), admin (403), login recente (403 `REAUTH_REQUIRED`) e limite (429). Sucesso: 204. O código `ACCOUNT_NOT_FOUND` já existe ao criar o perfil.
- **Conta que entrou e nunca completou o cadastro** também pode ser excluída: sem perfil, apaga só o usuário do login.
- **Consulta de existência:** precisa de uma leitura que não apague nada e responda `ACCOUNT_NOT_FOUND`. A forma é do Back; nunca repetir a exclusão depois de uma senha recusada.
- **Login recente:** o token do Supabase traz [`amr`, com o método e a hora do login](https://supabase.com/docs/guides/auth/jwt-fields). A API usa essa hora. **Verificado pelo Back em 27/12, no Supabase local:** ela ficou igual em duas renovações da sessão e só mudou num login novo, então serve como prova. O teste foi com senha; **com o Google (`oauth`) falta testar**, junto com a LB-26. Não usar a hora de emissão do token (`iat`), que muda a cada renovação.
  - **Só valem as entradas de `amr` com método `password` ou `oauth`.** Nunca o maior horário entre todos os métodos: entrar por link de e-mail (confirmação ou recuperação), por exemplo, não serve. Sem entrada válida, 403 `REAUTH_REQUIRED`.
- **Ordem:** os pedidos primeiro, porque a ligação deles com o perfil impede apagar o perfil (`ON DELETE RESTRICT`). Endereços, Geladeira e chaves saem em cascata.
- **Usuário do login, plano A (preferido):** apagar em `auth.users` por SQL, por último, na mesma transação, com a conexão que a API já usa. Sem segredo novo, e o tudo ou nada se mantém.
  - **Local: verificado pelo Back em 27/12.** O papel do `DATABASE_URL` pode apagar em `auth.users`, e as tabelas ligadas do login saem junto.
  - **Produção: não verificado.** Conferir com o mesmo papel da API, só leitura: `select current_user, has_table_privilege('auth.users','DELETE');`. A consulta em produção segue por ordem do Orchestrator.
- **Usuário do login, plano B (se produção não permitir):** apagar pela Admin API do Supabase, com a chave de serviço (`SUPABASE_SERVICE_ROLE_KEY`) no ambiente da API. A chave é **segredo do Diego**: só ele cria e grava, e ela nunca vai ao site, a log ou a variável pública.
  - A chamada fica fora da transação. **Ordem obrigatória:** primeiro a transação que apaga os dados, depois o login. Ao contrário, uma falha deixaria dados sem dono e sem ninguém que pudesse entrar para apagá-los.
  - **Se a segunda parte falhar:** os dados já foram apagados, mas o login ainda existe. A API responde 502 `ACCOUNT_LOGIN_NOT_REMOVED` e a tela diz "Seus dados foram apagados, mas falta remover o seu login. Tente de novo." Tentar de novo só remove o login, como na conta sem perfil.
  - "Usuário não encontrado" na Admin API vale como removido.
- **Chave liga e desliga (flag), desligada por padrão,** na API e no site. Desligada: o link não aparece, `/conta/excluir` responde "não encontrada" e a API responde 404 sem ler nem apagar nada.
  - Em produção, só liga quando **as duas** condições valerem: plano A confirmado em produção **ou** chave do plano B gravada pelo Diego; e texto da Privacidade aprovado e publicado.
  - Enquanto estiver desligada, vale o pedido por e-mail e o roteiro manual do [[runbook-de-incidentes]].

## Do Diego

1. **Texto da Política de Privacidade.** O item "Seus direitos" diz que o site não tem botão para excluir a conta **nem para baixar os dados**. A segunda parte **já está errada desde o #692**. Proposta: "Você pode baixar uma cópia dos seus dados e excluir a sua conta em Minha Conta. Se preferir, peça por e-mail ao responsável, abaixo, informando o e-mail da conta; respondemos em até 15 dias." Muda a data e a versão do texto.
2. **Chave de serviço em produção**, só se o plano A não valer lá. Sem ela, nesse caso, o botão continua desligado.

O código pode ir para a `main` antes, com a flag desligada. O botão liga junto com o texto novo.

## Seams de teste

- **API com banco real:** nada resta em nenhuma tabela, outra conta intacta, estoque devolvido por status, falha no meio desfaz tudo, pedido simultâneo, 401, `ACCOUNT_NOT_FOUND`, `REAUTH_REQUIRED` com login antigo e com método que não vale, mesmo recente, contador do cupom intacto, e perfil que não renasce com o acesso antigo.
- **Sessão só renovada dá 403 `REAUTH_REQUIRED`:** este teste roda contra o **Supabase local de verdade** (entrar, passar da janela, renovar e tentar), não com token fabricado, que só provaria a nossa suposição. A janela é configurável no teste, para não esperar 5 minutos.
- **Flag:** desligada, sem link, página e rota não encontradas, nada apagado. **Plano B:** falha na Admin API depois da transação, nova tentativa e "não encontrado" como sucesso.
- **Servidor do site:** senha errada não chama a exclusão; resposta perdida nos dois finais; 401 comum e 404 nunca viram "concluído"; volta do Google com outra conta.
- **Componente:** os quatro estados e o toque duplo.
- **E2E:** excluir, não conseguir entrar e recriar com o mesmo e-mail.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Back | Conferir a permissão em produção (com ordem do Orchestrator) e a rota, atrás da flag |
| 2 | Front | `/conta/excluir`, a entrada na Conta e a limpeza local |
| 3 | Front | Texto legal, depois de aprovado pelo Diego |

## Fora de escopo

- Admin excluir conta de cliente; desativar temporariamente; prazo de arrependimento; e-mail de confirmação.

## Decisões vetáveis

- Apagar os pedidos em vez de anonimizar. Efeito: eles somem também das contagens e do faturamento do admin.
- Janela de 5 minutos para o login recente e o risco aceito na conta só com Google.
- Contador do cupom que não diminui e o risco de reusar cupom com conta nova.

Candidatos a ADR: apagar os pedidos junto com a conta (irreversível, surpreende quem vê a loja perder pedidos e tem alternativa real). O Back escreve o rascunho no PR da rota.

## Decisões relacionadas

- [[conta]], [[exportar-dados-da-conta]], [[estimativa-excluir-conta]], [[auditoria-lgpd]], [[runbook-de-incidentes]], [[termos-privacidade]]
