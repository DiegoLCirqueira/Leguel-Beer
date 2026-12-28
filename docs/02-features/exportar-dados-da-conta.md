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

> [!success] Feita (API e site na `main`)
> API no **#691** (`6342ec2a`) e site no **#692** (`25db030f`), em produção. Entraram depois: o teste do limite de 5 por hora (#693, `e1f5f122`), o E2E do download (#694, `b63a3655`), estes docs (#695, `b88302ee`) e a mensagem própria do 429 (#696, `c336fb05`). Revisada pelo Spec contra o código da `main` em 27/12 (`25db030f`; o 429 conferido no `c336fb05`), sem rodar a tela; o que difere da mini-spec original está marcado.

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
  - `enderecos`: os cadastrados (id, apelido, CEP, rua, número, complemento, bairro, cidade, UF, se é o padrão), **sem** o campo `foraDaArea`, que é cálculo do frete e não dado do titular. Apelido e complemento só saem se existirem.
  - `geladeira`: `{ itens: [ { cervejaId, nome, quantidade } ] }`.
  - `pedidos`: todos (**sem teto**: aceito no portfólio, onde uma conta tem poucos pedidos; se um dia houver contas com milhares, a resposta deve virar paginada ou em partes, mudança de `versao`), do mais recente ao mais antigo, no mesmo formato de `GET /me/pedidos/:id` (itens com preço e quantidade, valores, forma de pagamento, endereço de entrega copiado no pedido e histórico de status com data).
- **Não entra:** motivo de cancelamento, quem mudou o status, chaves de idempotência, reservas de estoque, movimentos de estoque, tokens e qualquer dado de outra conta.
- **Download:** `Content-Disposition: attachment; filename="leguele-meus-dados.json"` e `Cache-Control: no-store` (é dado pessoal), **só no 200**: 401, 404 e 429 saem sem o cabeçalho de arquivo.
- **Limite:** 5 por hora por conta, acima disso 429 (`TOO_MANY_REQUESTS`). O limitador é em memória, por instância da função: **melhor esforço**, não garantia (em serverless a contagem se divide entre as instâncias e zera quando uma sobe; a mesma limitação das outras rotas por conta). Para o portfólio basta; limite rígido exigiria armazenamento compartilhado (custo e conta nova, decisão do Diego).
- **Log:** só o id e o tipo do erro, como nas outras rotas; o conteúdo da cópia nunca vai para o log.
- **Sem migration** e sem segredo novo: só leitura.
- **Validação:** o formato é o `exportacaoDeDadosSchema` do pacote `@leguele/shared`, o mesmo contrato da API e do site.

## Fora de escopo

- **Excluir a conta:** spec própria, [[excluir-conta]]; roteiro manual enquanto não entra.
- Formato CSV ou PDF, envio por e-mail, cópia assinada.

## No site (Front, #692)

- **Onde:** na página `/conta`, uma seção **"Cópia dos seus dados"** (não em "Dados pessoais", como a mini-spec previa), com o botão **"Baixar meus dados"** e o texto de apoio: cópia em arquivo (JSON) com perfil, endereços, Geladeira e pedidos; para excluir a conta, o link para a [[termos-privacidade|Política de Privacidade]].
- **Rota do servidor:** `GET /conta/dados/baixar`. O token fica no cookie HttpOnly: só o servidor do site lê o cookie e chama `GET /me/dados`; o navegador recebe o arquivo e nunca o token. O corpo de um erro da API não vai para o navegador.
- **Pedido de outra origem:** se o cabeçalho `Sec-Fetch-Site` existir e não for `same-origin`, a rota responde **403** (`origem`) sem chamar a API, para que uma imagem ou link de outro site não gaste as 5 cópias por hora da conta. Navegador sem o cabeçalho passa (a API confere o token).
- **Respostas da rota:** 401 `sem-sessao` (a tela manda para `/entrar` com retorno a `/conta`), 404 `sem-perfil`, 429 `limite`, 502 `erro` (falha da API, tempo de 15 s vencido ou corpo fora do formato). Todas sem cache. No 200 o arquivo sai com `Cache-Control: no-store` e o nome vindo da API **só se for simples** (`[\w.-]+`); senão vale `leguele-meus-dados.json`.
- **Estados da tela:** "Preparando..." (botão desabilitado), "Arquivo baixado." (`role="status"`), erro em `role="alert"` com o botão virando "Tentar de novo". 429 (o limite é de **5 cópias por hora** por conta): "Você já baixou seus dados várias vezes. Tente de novo mais tarde." (mensagem própria da cópia, desde o #696; a frase "Aguarde um minuto" das outras telas não serve, porque a janela é de uma hora); o botão continua "Tentar de novo" (decisão do Reviewer); qualquer outra falha: "Não foi possível preparar seus dados agora." O foco volta ao botão ao terminar.

> [!info] Textos
> Os textos da seção e do botão são **proposta do Front**; texto do site é marca e conteúdo do Diego (vetável pelo Orchestrator). O texto de lei da Privacidade continua do Diego.

## Decisões relacionadas

- [[dados-pessoais]], [[termos-privacidade]], [[auditoria-lgpd]], [[runbook-de-incidentes]] (seção 6).
