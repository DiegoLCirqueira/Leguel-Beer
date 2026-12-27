---
status: rascunho
modulo: conta
card-notion: LB-23
prioridade: P2
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
  - lgpd
---

# Exportar os dados da conta (LB-23, só a exportação)

> [!info] Mini-spec do Back, aprovada pelo Orchestrator (27/12)
> Só o **essencial** de LGPD para o portfólio (sem venda real): o titular baixa uma cópia dos próprios dados. **Excluir a conta não entra aqui**: depende do Diego (item 46: apagar o usuário no Supabase Auth exige a chave de serviço em produção, e apagar ou guardar os pedidos é decisão dele; por ora vale o roteiro manual da seção 6 de [[runbook-de-incidentes]]). O **texto de lei** da Privacidade continua do Diego ([[termos-privacidade]]).

## História de usuário

- **Como** cliente logado
- **Quero** baixar uma cópia dos dados que a Leguelé Beer guarda de mim
- **Para** exercer o direito de acesso e de portabilidade da LGPD

## Cenários

```gherkin
# language: pt
Funcionalidade: Exportar os dados da conta

  Cenário: Baixar a cópia
    Dado que estou logada
    Quando peço "GET /me/dados"
    Então recebo um JSON com "versao" 1, a data de geração, minha conta, meus endereços, minha Geladeira e todos os meus pedidos
    E a resposta vem como arquivo para baixar ("leguele-meus-dados.json") e sem cache

  Cenário: Só os meus dados
    Dado que outra cliente tem pedidos e endereços
    Quando peço "GET /me/dados"
    Então nada dela aparece na minha cópia

  Cenário: Sem sessão
    Quando peço "GET /me/dados" sem token
    Então recebo 401

  Cenário: Pedidos sem dado interno
    Dado que um pedido meu foi cancelado com motivo
    Quando peço "GET /me/dados"
    Então o pedido aparece com itens, valores, endereço de entrega e histórico de status
    E o motivo do cancelamento e os registros internos (chaves de idempotência, reservas de estoque) não aparecem

  Cenário: Limite de pedidos de cópia
    Dado que já baixei a cópia 5 vezes na última hora
    Quando peço de novo
    Então recebo 429 e nada é lido do banco
```

## Regras de negócio

- **Rota:** `GET /me/dados`, para qualquer conta logada (cliente ou admin), sempre os dados **da própria conta** (o id vem do token, nunca da URL).
- **Formato** (JSON estável, `versao: 1`; mudar o formato exige `versao` nova): `{ versao, geradoEm, conta, enderecos, geladeira, pedidos }`.
  - `conta`: id, e-mail, nome, telefone, data de nascimento, papel e o aceite (versão dos termos, da privacidade e quando), o mesmo do perfil.
  - `enderecos`: os cadastrados (apelido, CEP, rua, número, complemento, bairro, cidade, UF, se é o padrão).
  - `geladeira`: os itens (id da cerveja, nome, quantidade).
  - `pedidos`: todos (**sem teto**: aceito no portfólio, onde uma conta tem poucos pedidos; se um dia houver contas com milhares, a resposta deve virar paginada ou em partes, mudança de `versao`), do mais recente ao mais antigo, no mesmo formato de `GET /me/pedidos/:id` (itens com preço e quantidade, valores, forma de pagamento, endereço de entrega copiado no pedido e histórico de status com data).
- **Não entra:** motivo de cancelamento, quem mudou o status, chaves de idempotência, reservas de estoque, movimentos de estoque, tokens e qualquer dado de outra conta.
- **Download:** `Content-Disposition: attachment; filename="leguele-meus-dados.json"` e `Cache-Control: no-store` (é dado pessoal), **só no 200**: 401, 404 e 429 saem sem o cabeçalho de arquivo.
- **Limite:** 5 por hora por conta, acima disso 429 (`TOO_MANY_REQUESTS`). O limitador é em memória, por instância da função: **melhor esforço**, não garantia (em serverless a contagem se divide entre as instâncias e zera quando uma sobe; a mesma limitação das outras rotas por conta). Para o portfólio basta; limite rígido exigiria armazenamento compartilhado (custo e conta nova, decisão do Diego).
- **Log:** só o id e o tipo do erro, como nas outras rotas; o conteúdo da cópia nunca vai para o log.
- **Sem migration** e sem segredo novo: só leitura.

## Fora de escopo

- **Excluir a conta** (item 46 do Diego; roteiro manual enquanto isso).
- Tela no site (botão em "Dados pessoais"): vem depois, pelo Front, quando o Diego aprovar o texto do botão.
- Formato CSV ou PDF, envio por e-mail, cópia assinada.

## Decisões relacionadas

- [[dados-pessoais]], [[termos-privacidade]], [[auditoria-lgpd]], [[runbook-de-incidentes]] (seção 6).
