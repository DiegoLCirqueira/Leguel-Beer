---
status: pronto
modulo: checkout
card-notion: LB-53 e LB-80
prioridade: P1
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
---

# Cupons de desconto (LB-53 e LB-80)

> [!info] Origem
> Liberado pelo Diego em 27/12, com a ordem de fazer uma regra **simples e gratuita**: tudo no nosso banco, sem serviço externo. Os cards pediam também cupom de frete grátis e limite configurável por cliente: ficaram de fora (ver o fim).

## História de usuário

- **Como** cliente com um código da Leguelé
- **Quero** usá-lo ao finalizar o pedido
- **Para** pagar menos

## Cenários

```gherkin
# language: pt
Funcionalidade: Cupons de desconto

  Cenário: Aplicar um cupom de 10%
    Dado o cupom "LEGUELE10" de 10%, ativo e na validade
    E que tenho R$ 100,00 em cervejas e frete de R$ 13,00
    Quando digito " leguele10 " em "Finalizar pedido" e toco em "Aplicar"
    Então o resumo mostra "Desconto (LEGUELE10)" com "- R$ 10,00" e o total de R$ 103,00
    E ao finalizar, o pedido mostra a mesma linha e o mesmo total

  Esquema do Cenário: Cupom que não vale
    Dado que <situação>
    Quando aplico o cupom
    Então vejo "<mensagem>" junto do campo, e o total não muda

    Exemplos:
      | situação                                        | mensagem                                  |
      | o código não existe ou foi desativado           | Cupom inválido.                           |
      | a validade terminou ontem, no horário de Maceió | Cupom expirado.                           |
      | já usei este cupom num pedido não cancelado     | Você já usou este cupom.                  |
      | o limite total de usos foi atingido             | Este cupom já esgotou.                    |
      | o mínimo é R$ 80,00 e tenho R$ 79,99            | Válido para compras a partir de R$ 80,00. |

  Cenário: O cupom deixa de valer antes de finalizar
    Dado que apliquei um cupom e o admin o desativou em seguida
    Quando toco em "Finalizar pedido"
    Então nenhum pedido é criado
    E vejo "Cupom inválido.", o cupom sai do resumo e o total é recalculado

  Cenário: Disputa pelo último uso
    Dado um cupom com 1 uso restante
    Quando dois clientes finalizam com ele ao mesmo tempo
    Então só um pedido é criado com o desconto
    E o outro cliente vê "Este cupom já esgotou." e nenhum pedido dele é criado

  Cenário: Cancelar devolve o uso
    Dado que usei um cupom num pedido que foi cancelado
    Quando aplico o mesmo cupom em outra compra
    Então ele é aceito
    E o contador de usos do cupom diminuiu 1 no cancelamento

  Cenário: O admin cria e desativa
    Dado que sou admin
    Quando crio "VERAO15" de 15% e tento criar "verao15" de novo
    Então a segunda tentativa mostra "Código já em uso."
    E ao desativar "VERAO15", ele deixa de ser aceito, mas os pedidos que já o usaram não mudam
```

## Regras de negócio

- **Dois tipos:** percentual (número inteiro de 1 a 90) ou valor fixo em reais. **O valor fixo exige compra mínima maior que ele**, então o total nunca chega a zero.
- **Base:** só o subtotal das cervejas, nunca o frete. No percentual, os centavos são arredondados para baixo.
- **Frete grátis:** a faixa de R$ 150,00 olha o subtotal **antes** do desconto. Usar cupom não faz perder o frete grátis.
- **Total:** subtotal - desconto + frete.
- **Código:** 3 a 20 letras sem acento e números, único. Espaços das pontas saem e minúsculas viram maiúsculas, no site e no servidor.
- **Um cupom por pedido e um uso por conta.**
- **Compra mínima é inclusiva:** vale com subtotal **>=** o mínimo. Com mínimo de R$ 80,00, R$ 80,00 passa e R$ 79,99 não.
- **Limite total: contador no próprio cupom** (`used_count`; decisão do Orchestrator em 27/12, vetável).
  - Soma 1 na mesma transação que cria o pedido.
  - Diminui 1 uma única vez, quando o pedido é cancelado pelo cliente ou pelo admin, ou quando vence sem pagamento e passa a "Cancelado".
  - **Não diminui quando a conta é excluída**, nem pelos pedidos em andamento que a exclusão cancela (LB-23). Assim, apagar contas não devolve usos.
- **Limite por conta:** olha os pedidos da conta com o cupom que não estejam cancelados. "Aguardando pagamento" já vencido não conta.
- **Risco aceito (mesma decisão):** quem exclui e recria a conta pode usar o cupom outra vez, porque os pedidos antigos sumiram. É portfólio, sem venda real; o limite total ainda segura o abuso.
- **Campos do cupom:** código, tipo, valor, validade (vale até 23:59 do dia, em `America/Maceio`), compra mínima (opcional, exceto no fixo), limite total (opcional) e ativo.
- **Mais de um problema ao mesmo tempo:** vale a primeira mensagem na ordem inválido, expirado, já usado, esgotado, mínimo.
- **O servidor decide tudo.** O site manda só o código; o desconto é recalculado ao criar o pedido, com o cupom travado na transação para a disputa pelo último uso.
- **O pedido guarda cópia** do código e do desconto. Mudar ou desativar o cupom não altera pedido feito.
- **Tentativas:** 10 por minuto por conta ao aplicar, contra adivinhação de código; acima disso, "Muitas tentativas. Aguarde um minuto."

## Telas

### Cliente: resumo de "Finalizar pedido"

O campo fica só no checkout, que já exige conta. A Geladeira não muda.

| Estado | O que aparece |
| --- | --- |
| Vazio | Campo "Cupom de desconto" e botão "Aplicar" |
| Aplicando | Botão desabilitado com indicador; "Finalizar pedido" também espera |
| Aplicado | Código com "Remover" e a linha "Desconto (CÓDIGO)" entre subtotal e frete |
| Não vale | Mensagem da tabela, em `role="alert"` ligada ao campo; o texto digitado fica |
| Falha de rede | "Não foi possível aplicar o cupom. Tente de novo."; dá para finalizar sem cupom |

- O código aplicado fica guardado na aba, como as outras escolhas do checkout, e é conferido de novo ao recarregar.
- **Linha "Desconto (CÓDIGO)"** também no pedido confirmado, no detalhe do cliente e no do admin. Pedido sem cupom não mostra a linha.
- **"Comprar novamente"** não repete o cupom.

### Admin: `/admin/cupons`

- Lista com código, desconto, validade, usos ("3 de 50" ou "3") e situação: Ativo, Desativado, Expirado ou Esgotado. Vazio: "Nenhum cupom criado."
- Criar, ativar e desativar. **Não há editar nem apagar:** errou, desativa e cria outro com outro código. Isso preserva os pedidos antigos.
- Entrada por link no fim do Resumo, sem aba nova.
- Erros por campo; quem não é admin recebe "não encontrada" no site e 403 na API.

> [!note] Sem desenho do Diego
> O campo de cupom aparece em telas antigas do Figma, mas não no design aprovado do checkout. O Front segue os componentes atuais.

## Para o Back

- **Migration:** tabela de cupons, com o contador de usos, e, em `orders`, código e desconto. A restrição `orders_amounts_check`, que hoje exige total = subtotal + frete, passa a descontar o cupom; pedidos antigos ficam com desconto 0.
  - **Coluna do desconto:** `NOT NULL DEFAULT 0`, entre 0 e o subtotal. Não pode aceitar nulo: com nulo, a conta do total também fica nula e a restrição **deixa passar** qualquer valor.
  - **Troca da restrição:** remover (`DROP`) e recriar (`ADD`) no **mesmo** `ALTER TABLE`, para a tabela nunca ficar sem a regra. O `ADD` confere também os pedidos antigos, que passam porque ficam com desconto 0.
  - **Produção: só com o OK explícito do Diego** (item 58 da nota de pendências). A liberação de 27/12 foi para migrations aditivas, e esta também troca uma restrição.
  - **Com o OK, o Devops aplica antes do merge da API**, como na LB-43: depois da aprovação do Reviewer, do CI verde e de backup e rollback prontos.
  - **Rollback, só enquanto não houver pedido com desconto:** voltar o código e deixar a tabela e as colunas, que não atrapalham o código antigo.
  - **Havendo um único pedido com desconto, não se volta: corrige-se para a frente.** O contrato antigo do pedido (`packages/shared/src/pedido/resposta.ts`) exige total = subtotal + frete, e o código antigo falharia ao mostrar esse pedido. Para estancar um problema, desativar os cupons no admin e publicar a correção.
  - **Antes de voltar o código,** contar os pedidos com desconto maior que 0. Nunca zerar o desconto de um pedido para conseguir voltar.
- **Rotas (proposta):** `POST /me/cupom` com `{ codigo }` devolve o desconto sobre a Geladeira atual; `POST /me/pedidos` ganha `cupom` opcional; no admin, `GET` e `POST /admin/cupons` e uma rota para ativar e desativar.
- **Erros ao criar o pedido:** cupom que deixou de valer responde 409 com o motivo, conferido **antes** do total visto, para o cliente não receber só "o total mudou".
- **Idempotência:** o cupom entra no corpo comparado. Mesma chave com outro cupom é corpo diferente.
- **Cópia dos dados** ([[exportar-dados-da-conta]]): código e desconto entram nos pedidos do arquivo. Pela regra daquela spec, isso muda a `versao` para 2.

## Seams de teste

- **Unidade** (shared): contrato do pedido com e sem desconto, cálculo, arredondamento, mínimo, frete grátis antes do desconto e normalização do código.
- **API com banco real:** a disputa pelo último uso, o contador ao criar, cancelar, vencer e excluir a conta (sem diminuir duas vezes), subtotal igual ao mínimo, um uso por conta com duas criações simultâneas, cancelado devolve o uso, restrição de valores (desconto nulo, negativo e maior que o subtotal são recusados) e a migration sobre pedidos antigos.
- **Componente:** os cinco estados do resumo; linha de desconto presente e ausente.
- **E2E:** aplicar e finalizar.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Back | Regra no shared, migration, rotas e pedido com desconto |
| 2 | Front | Campo no checkout e linha "Desconto" nos pedidos |
| 3 | Front | `/admin/cupons` |

**Ordem em produção:**

1. Migration, com o OK do Diego, antes do merge da fatia 1.
2. API e site com o contrato novo do pedido no ar (fatias 1 e 2).
3. **Só então criar o primeiro cupom.** O site confere os pedidos com o mesmo contrato da API: um site antigo falharia ao mostrar um pedido com desconto. Até lá, ninguém cria cupom em produção, nem para teste.

## Fora de escopo

- Cupom de frete grátis, por cerveja ou por categoria; acumular cupons; limite por cliente diferente de 1.
- Cupom automático, de primeira compra, para convidado ou enviado por e-mail.
- Quais cupons existirão, com que valor: são preço, decisão do Diego. A entrega vai **sem nenhum cupom criado** em produção.

## Decisões vetáveis

- Campo só no checkout; um uso por conta; percentual até 90; sem edição de cupom; textos das mensagens.

Candidatos a ADR: nenhum.

## Decisões relacionadas

- [[checkout]], [[pedidos-cliente]], [[admin]], [[geladeira]], [[comprar-novamente]], [[exportar-dados-da-conta]], [[mvp-corte]]
