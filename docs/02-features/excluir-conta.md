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
    Quando abro "Excluir minha conta", digito "EXCLUIR" e confirmo
    Então vou para a boas-vindas com o aviso "Sua conta foi excluída."
    E não resta no banco nenhum perfil, endereço, Geladeira ou pedido meu
    E entrar com o e-mail e a senha antigos não funciona
    E posso criar uma conta nova com o mesmo e-mail, sem nada da anterior

  Cenário: Confirmação incompleta
    Quando digito "excluir conta" no campo de confirmação
    Então o botão "Excluir definitivamente" continua desabilitado
    E ao tocar em "Cancelar" volto a "Minha Conta" sem mudar nada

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
- **O que fica, sem dado da pessoa:** os movimentos de estoque, que já perdem o autor quando o perfil some.
- **Tudo ou nada:** uma transação só. Ou tudo é apagado, ou nada muda.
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
| **Confirmar** | O que será apagado, "Esta ação não pode ser desfeita.", link para baixar os dados, campo "Digite EXCLUIR para confirmar", "Excluir definitivamente" (cor de erro) e "Cancelar" |
| **Enviando** | "Excluindo..."; botão, campo e "Cancelar" desabilitados; um segundo toque não envia de novo |
| **Erro** | A mensagem em `role="alert"`, com o texto digitado mantido e o botão de volta. Limite atingido: "Muitas tentativas. Tente de novo mais tarde." |
| **Concluído** | Boas-vindas com "Sua conta foi excluída." em `role="status"` |

- "EXCLUIR" aceita minúsculas e espaços nas pontas; qualquer outro texto não vale.
- Ao concluir, o site apaga os cookies de sessão, a Geladeira local e o que o checkout guardou na aba. A confirmação de maioridade fica.
- **Resposta perdida** (a conta foi apagada, mas a rede caiu): ao tentar de novo, a API responde que a conta não existe, e o site trata como concluído.

## Para o Back

- **Rota (proposta):** `DELETE /me/conta`, 204 no sucesso.
- **Ordem:** os pedidos primeiro, porque a ligação deles com o perfil impede apagar o perfil (`ON DELETE RESTRICT`). Endereços, Geladeira e chaves saem em cascata.
- **Usuário do login: ponto a verificar antes de começar.** Hipótese: apagar em `auth.users` por SQL, na mesma transação, com a conexão que a API já usa. **Não testei** se esse usuário do banco tem permissão, no local nem em produção.
  - Se tiver, não é preciso segredo novo e o tudo ou nada se mantém.
  - Se não tiver, a saída é a chave de serviço do Supabase na API em produção, que é segredo do Diego. Nesse caso o Back para e avisa.

## Do Diego

1. **Texto da Política de Privacidade.** O item "Seus direitos" diz que o site não tem botão para excluir a conta **nem para baixar os dados**. A segunda parte **já está errada desde o #692**. Proposta: "Você pode baixar uma cópia dos seus dados e excluir a sua conta em Minha Conta. Se preferir, peça por e-mail ao responsável, abaixo, informando o e-mail da conta; respondemos em até 15 dias." Muda a data e a versão do texto.
2. **Chave de serviço em produção**, só se a hipótese acima falhar.

O botão de excluir entra no ar junto com o texto novo.

## Seams de teste

- **API com banco real:** nada resta em nenhuma tabela, outra conta intacta, estoque devolvido por status, falha no meio desfaz tudo, pedido simultâneo, 401 e 403, e perfil que não renasce com o acesso antigo.
- **Componente:** os quatro estados e o toque duplo.
- **E2E:** excluir, não conseguir entrar e recriar com o mesmo e-mail.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Back | Verificação do login e a rota |
| 2 | Front | `/conta/excluir`, a entrada na Conta e a limpeza local |
| 3 | Front | Texto legal, depois de aprovado pelo Diego |

## Fora de escopo

- Admin excluir conta de cliente; desativar temporariamente; prazo de arrependimento; e-mail de confirmação.

## Decisões vetáveis

- Apagar os pedidos em vez de anonimizar. Efeito: eles somem também das contagens e do faturamento do admin.
- Confirmar digitando "EXCLUIR", sem pedir a senha, para servir também a quem entrar só com o Google.

Candidatos a ADR: apagar os pedidos junto com a conta (irreversível, surpreende quem vê a loja perder pedidos e tem alternativa real). O Back escreve o rascunho no PR da rota.

## Decisões relacionadas

- [[conta]], [[exportar-dados-da-conta]], [[estimativa-excluir-conta]], [[auditoria-lgpd]], [[runbook-de-incidentes]], [[termos-privacidade]]
