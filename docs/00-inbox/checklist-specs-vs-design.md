# Checklist: specs existentes que ainda contradizem um design aprovado (29/11)

Levantamento do Spec depois das 17 telas do design exato do Diego. **Nada aqui foi alterado**: é lista de trabalho para PRs de docs pequenos, um assunto por PR. Texto legal (`legal.ts`, Termos, Privacidade, Entregas) **não se mexe**: o que for legal vai como pendência do Diego.

Legenda: **Alta** = a spec manda fazer o contrário do design; **Média** = frase ou título velho; **Baixa** = histórico ou glossário.

## Alta

| Spec | Onde | O que contradiz | Design |
| --- | --- | --- | --- |
| ~~`pagamento.md`~~ | ~~l.63, l.119 (e as regras de "etapa Pagamento")~~ | ~~Fala em seguir até "Confirmar pedido" na Revisão e em etapa Pagamento do checkout; o checkout agora é uma página só com "Finalizar pedido"~~ | ~~`finalizar_pedido_correto.png`~~  **Feito: o PR do checkout trocou l.38, l.119 e l.120; o ADR-024 (14/12) removeu as telas de cartão, Pix e "Voltar", e `pagamento.md` e `checkout.md` marcam as seções antigas como histórico. Conferido em 15/12.** |
| ~~`pedidos-cliente.md`~~ | ~~l.160 (tela 08) e a confirmação~~ | ~~Tela 08 antiga, antes do `pedido_confirmado` da Fase 2~~ | **Feito: a seção "Pedido confirmado (tela 08)" já diz que é substituída por "Pagamento confirmado" no que conflitar (l.109 e l.131); a tela está na `main` (#476).** |
| ~~`admin.md`~~ | ~~l.95 e l.231~~ | ~~Menu "Início, Cervejas, Estoque, Pedidos e Entrega" e "sem a barra inferior" sem citar as abas do Painel~~ | ~~`admin_correto.png` (o #431 trata; conferir depois do merge)~~  **Feito (PR do admin).** |
| ~~`admin.md`~~ | ~~l.100 e l.239~~ | ~~Botão "Nova cerveja" e texto novo "Nova cerveja"~~ | ~~"Novo produto"~~  **Feito (PR do admin).** |
| ~~`identidade-visual.md`~~ | ~~l.68 (cenário) e l.177~~ | ~~Chips "Todas (16)", "IPAs (4)" e chip com ícone em cima e **contador**; o design não tem contador (catálogo) e tem ícone só na home~~ | ~~`catalogo_correto.png`, `inico_correto.png`~~  **Feito (PR dos chips).** |
| ~~`identidade-visual.md`~~ | ~~l.153~~ | ~~Exemplo de título "Criar sua conta"~~ | ~~"Criar conta"~~  **Feito (PR de "Criar conta").** |
| ~~`termos-privacidade.md`~~ | ~~l.40 (cenário)~~ | ~~"Criar sua conta"~~ | ~~"Criar conta"~~  **Feito (PR de "Criar conta").** |
| ~~`boas-vindas.md`~~ | ~~l.62~~ | ~~Botão leva à tela "Criar sua conta"~~ | ~~"Criar conta" (a tela de boas-vindas em si **não muda**)~~  **Feito (PR de "Criar conta").** |

## Média

| Spec | Onde | O que contradiz |
| --- | --- | --- |
| ~~`destaques-home.md`~~ | ~~l.21, l.28, l.37~~ | ~~Título do cenário e texto de "Cervejas em destaque" (a seção virou "Destaques da Leguelé")~~  **Sem mudança: o texto genérico "cervejas em destaque" (o conceito) fica; o nome da seção já é "Destaques da Leguelé" na regra.** |
| ~~`catalogo.md`~~ | ~~l.227 e l.269~~ | ~~Reconciliação #23 e fatia 9 ainda citam "Cervejas em destaque"~~  **Feito: l.269 trocada; l.227 é o título da issue #23 e fica como está.** |
| ~~`cadastro-login.md`~~ | ~~l.276~~ | ~~"Tela de entrar no visual de 'Criar sua conta'" (histórico; título agora é "Criar conta")~~  **Feito (PR dos históricos).** |
| ~~`enderecos-entrega.md`~~ | ~~l.178~~ | ~~"Tela 20" antiga, com selo "Padrão" (já marcada como substituída; confirmar a frase)~~  **Feito: a frase já estava marcada como substituída em 29/11; nada a mudar.** |
| ~~`GLOSSARY.md`~~ | ~~l.63~~ | ~~Destaque aparece em "Cervejas em destaque" da home~~  **Feito (PR dos Destaques).** |
| ~~`mapa-do-projeto.md`~~ | ~~l.36~~ | ~~"seção 'Cervejas em destaque' da home"~~  **Feito (PR dos Destaques).** |
| ~~`dados-pessoais.md`~~ | ~~formulário~~ | ~~Falta o rótulo **"Telefone (opcional)"** (minor aberto do Reviewer, #426)~~  **Feito (PR do telefone).** |

## Baixa

- ~~`mvp-corte.md` l.62 e `adicionar-do-card.md` l.68: "adicionar à Geladeira" como conceito (vale; só o botão da página de produto virou "Adicionar ao pedido").~~ **Sem mudança: o conceito "adicionar à Geladeira" vale.**
- ~~`layout-loja.md`: conferir a lista de páginas com o contador (Início, Geladeira, catálogo, Conta e Entregas; falta Termos e Privacidade, que o design mostra com contador).~~ **Feito (PR do telefone).**

## Texto legal: pendências do Diego (não alterar)

1. **Termos de Uso, item 3** (`legal.ts`): "criar uma conta com nome, e-mail, telefone e senha". O cadastro novo **não pede telefone** e **pede data de nascimento**.
2. **Política de Privacidade, item 1**: "(nome, e-mail, telefone e senha), a data de nascimento, se você a informar em 'Dados pessoais'". A data agora é **obrigatória no cadastro** e o telefone é **opcional**.
3. **Termos / Entregas "Retirada. Não há retirada no local."** convive com o rótulo "Retirada" do checkout (já avisado).
4. **Entregas, "Frete."**: "R$ 150" fixo no texto legal contra o valor da configuração (editável sem deploy), já registrado como pendência.

## Reconciliação de 15/12 (Spec)

Nenhuma linha "Alta" ou "Média" segue aberta. As divergências **novas** entre spec e código (admin, conta, dados pessoais, endereços e checkout) estão anotadas nas próprias specs, em "Reconciliado com o código em 15/12", e as decisões de produto na nota "decisoes-pendentes-conta-enderecos" (PR do item 2 da ordem). Das pendências legais abaixo, a **5 abaixo foi resolvida** (#520) e as 1 a 4 seguem com o Diego.

5. ~~**Política de Privacidade citava "serviços de mapas"**~~ **Feito (#520, 15/12):** só o ViaCEP recebe o CEP digitado e o frete é calculado no servidor; versão de aceite `2026-12-15`.

## Designs da Fase 2 (histórico: as specs foram revistas)

`resumo_geladeira_correto.png`, `pagamento_correto.png`, `pedido_confirmado_correto.png`, `meus_pedidos_correto.png`, `detalhe_pedido_correto.png`. Regras já combinadas: **nenhum dado de cartão sai do navegador nem é guardado; não mostrar "final 1234"** do cartão; "Caso tenha algum problema, entre em contato conosco" é texto de exemplo. As specs `pagamento.md`, `pedidos-cliente.md` e `acompanhar-pedido.md` foram revistas nessa fase (ver a reconciliação de 15/12 acima e [[lista-telas-redesign]]).

Candidatos a ADR: nenhum.
