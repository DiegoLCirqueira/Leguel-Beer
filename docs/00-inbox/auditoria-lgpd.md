---
tipo: auditoria
status: aguardando o Diego
atualizado: 2026-12-16
tags:
  - inbox
  - lgpd
---

# Auditoria LGPD de portfólio (16/12/2026)

Compara o texto atual de `/privacidade` e `/termos` (`apps/web/src/content/legal.ts`; Privacidade de 15/12, Termos de 31/10) com o que o sistema **coleta e guarda** (schema Prisma, API e telas) e com o que o **cliente consegue fazer**. **Nada do texto legal foi alterado:** texto legal, dado pessoal e LGPD são do Diego (item 7 da política de autonomia). Não é revisão jurídica ([[termos-privacidade]], "Fora de escopo"). Escala para um projeto de portfólio sem pedido nem pagamento real ([[ADR-020-aviso-de-portfolio-no-pagamento]]).

## 1. O que o sistema guarda (fonte: schema e telas)

| Dado | Onde | Quem vê | Citado na Privacidade? |
| --- | --- | --- | --- |
| Nome, e-mail, telefone | `profiles` e Supabase Auth | O cliente; o admin só no detalhe do pedido | **Sim** |
| Senha | Supabase Auth, só hash | Ninguém do projeto | **Sim** |
| **Data de nascimento** | `profiles.birth_date`, pedida no cadastro | O cliente; nunca em lista do admin ([[dados-pessoais]]) | **Não** |
| **Versão e data do aceite** dos Termos e da Privacidade | `terms_version`, `privacy_version`, `terms_accepted_at` | A API (trava de aceite) | Não |
| Endereços (CEP, rua, número, complemento, bairro, cidade, UF, apelido) e **latitude, longitude e distância de rota** | `addresses` | O cliente | Endereço **sim**; coordenadas e distância **não** |
| **Pedidos** (cervejas, valores, status, histórico de status) e **cópia de nome, telefone e endereço** usados na compra | `orders`, `order_items`, `order_status_history`, reservas e baixas | O cliente; o admin no detalhe | **Não** (a frase aprovada em 16/11, [[checkout]] "Dados pessoais no pedido", não está no texto publicado) |
| Geladeira (cervejas e quantidades) | `fridges` e navegador | O cliente | **Sim** |
| Chave de idempotência do pedido (24 h) | `idempotency_keys` | A API | Não (técnico) |
| Logs da API e da Vercel | Vercel (função e CDN) | Quem tem o painel | **Não** |
| Cookies: maioridade (30 dias) e sessão | navegador | O cliente | **Sim** |
| CEP digitado | ViaCEP | ViaCEP | **Sim** |

Confirmado no código: o frete é calculado no servidor (`MAPS_ADAPTER=local`), sem enviar o endereço a mapas; o e-mail do pedido **não é enviado** (adaptador de desenvolvimento, só loga o assunto); os logs da API **não registram dado pessoal** ([[observabilidade-producao]]).

## 2. O que o cliente consegue fazer

| Direito (LGPD, art. 18) | Existe no site/API? | Como |
| --- | --- | --- |
| Acessar os dados | **Parcial** | Vê perfil e endereços nas telas; pedidos em "Meus pedidos". **Sem exportação** (nem JSON nem arquivo). |
| Corrigir | **Sim** | "Dados pessoais" (`PUT /me/profile`) e editar endereço. O e-mail não muda pela tela. |
| Excluir endereço | **Sim** | `DELETE /me/enderecos/:id`; o pedido guarda a cópia. |
| **Excluir a conta** | **Não** | Não há rota nem botão. Só pelo contato do responsável. |
| **Exportar / portabilidade** | **Não** | Idem ([[termos-privacidade]]: "LB-23, MVP+"). |
| Revogar aceite / oposição | **Não** pela interface | Só pelo contato. |
| Informação sobre o tratamento | **Parcial** | A Privacidade existe, com lacunas abaixo. |

**Excluir a conta é tecnicamente bloqueado hoje:** `orders.profile_id` tem `onDelete: Restrict`, então apagar o perfil falha enquanto houver pedido; seria preciso decidir entre apagar ou **anonimizar** os pedidos, e ainda remover o usuário do Supabase Auth. Endereços, Geladeira e itens de pedido caem em cascata.

## 3. Lacunas e recomendação

Legenda de dono: **Diego** = texto legal ou dado pessoal (só ele muda); **Back/Front** = implementação, depois de ele decidir; **Spec** = nota.

| # | Lacuna | Gravidade (portfólio) | Recomendação | Dono |
| --- | --- | --- | --- | --- |
| 1 | **Data de nascimento não está na Privacidade**, embora seja coletada no cadastro (a spec [[dados-pessoais]] prometeu citá-la; texto de 15/12 não cita). | **Média** (dado pessoal coletado e não informado) | Acrescentar "data de nascimento" em "Quais dados coletamos", com a finalidade "confirmar que você tem 18 anos ou mais". | **Diego** (texto) + Front aplica |
| 2 | **Pedidos e a cópia de nome, telefone e endereço não estão na Privacidade** (frase aprovada em 16/11, nunca publicada). | **Média** | Publicar a frase já aprovada de [[checkout]] ("os pedidos que você faz… que continuam no pedido mesmo se você mudar o perfil ou excluir o endereço"). Já tem aprovação do Diego; falta aplicar. | **Diego** confirma; Front aplica |
| 3 | **Excluir conta e exportar dados não existem**; o texto manda pedir pelo e-mail do responsável. | **Média** para portfólio (o canal existe), **alta** se um dia houver dado real | **Recomendada:** manter o canal por e-mail para a entrega de 23/12 e dizer isso com clareza (item 4). Implementar depois: botão "Excluir minha conta" (anonimiza os pedidos, apaga perfil, endereços, Geladeira e o usuário do Auth) e "Baixar meus dados" (JSON). **Alternativa:** implementar agora (custo: migration de anonimização, rota `DELETE /me`, Auth admin API, testes, tela; contraria o corte do MVP+). | **Diego** (escopo e prazo) |
| 4 | **Sem prazo nem procedimento para pedidos de direito.** O texto diz "pode pedir… pelo contato", sem prazo de resposta nem como identificar o titular. | Baixa | Acrescentar prazo (ex.: "em até 15 dias", prazo do art. 19 da LGPD) e "informe o e-mail da conta". Sem número inventado: o Diego escolhe o prazo que consegue cumprir. | **Diego** |
| 5 | **Retenção não informada.** Não se diz por quanto tempo os dados ficam nem o que acontece com pedidos e logs. | Baixa | Dizer o que vale hoje: dados ficam até o pedido de exclusão ou o desligamento do site (Termos: "ser desligado a qualquer momento"); logs são curtos (poucas horas no Hobby, [[observabilidade-producao]]). Definir quando o site for desligado: apagar o banco e a conta do Auth. | **Diego** |
| 6 | **Operadores e transferência internacional:** o texto fala em "serviços que hospedam o site, o banco, a autenticação e o envio de e-mails" sem nomeá-los. Banco e autenticação (Supabase) estão em **São Paulo (sa-east-1)**; o site e a API rodam na **Vercel** (infraestrutura global, com o IP do visitante nos logs). | Baixa | Nomear Vercel e Supabase e dizer que a hospedagem pode processar dados fora do Brasil. Não é preciso detalhar contratos num portfólio. | **Diego** |
| 7 | **"Envio de e-mails" na Privacidade:** o e-mail do pedido **não é enviado** (adaptador de desenvolvimento); só saem os e-mails de conta (confirmação e recuperação), pelo Supabase. O texto é verdadeiro para esses, mas "Para que usamos" não cita o pedido. | Informativa | Manter. Só revisar se o e-mail do pedido entrar de verdade (pós-MVP). | Spec (nota) |
| 8 | **Termos desatualizados:** "os pagamentos usam o ambiente de teste do provedor". Desde 15/11 o pagamento é **só visual, sem provedor** ([[ADR-018-pagamento-simulado]], [[ADR-024-fluxo-direto-a-pagamento-confirmado]]); a tela nem pede dados de cartão. Também diz "Nenhum pedido é entregue", coerente com [[ADR-020-aviso-de-portfolio-no-pagamento]]. | **Média** (texto falso sobre o sistema) | Trocar por "o pagamento é só visual, sem cobrança e sem provedor". É texto legal e muda a versão dos Termos (e o aceite). | **Diego** |
| 9 | **Aceite versionado, mas sem novo aceite** quando o texto muda (decisão de 12/11, [[checkout]]): a data de "última atualização" muda e a versão vai ao `LEGAL_VERSIONS`. Quem aceitou a versão antiga não é avisado. | Baixa | Manter a decisão atual; registrar na entrega que as versões aceitas ficam guardadas por conta (`terms_version`, `privacy_version`). | Spec (nota) |
| 10 | **Menor de 18 anos:** a data de nascimento de menor é **guardada** como dado mínimo da trava (decisão do Diego em 12/11, art. 14 da LGPD). Não aparece na Privacidade (lacuna 1). | Baixa | Resolver junto da lacuna 1: dizer que, se a data indicar menos de 18, a conta não é liberada. Excluir a conta de menor é o caso mais forte para a lacuna 3. | **Diego** |
| 11 | **Contato do responsável é um e-mail pessoal no código** (`legal.ts`). Está público de propósito (a LGPD pede canal), mas fica no histórico. | Informativa | Manter; se o Diego preferir um endereço próprio do projeto, é troca de texto legal. | **Diego** |
| 12 | **Cookies:** o texto cita maioridade e sessão. O navegador também guarda a Geladeira (armazenamento local, citado em "dados que coletamos"). Sem banner, coerente com [[termos-privacidade]] (só necessários). | Sem lacuna | Nada a fazer. | n/a |

## 4. Proposta para o Diego (decisões)

1. **Aprovar a lista de acréscimos pequenos** (lacunas 1, 2, 4, 5, 6, 8, 10) como **um único PR** de texto legal, que atualiza as datas e as versões (`legal.ts` e `legal-versions.ts`) e os testes. O Spec escreve o texto exato para o Diego aprovar antes (como no ViaCEP de 15/12).
2. **Excluir conta e exportar dados** (lacuna 3): **A (recomendada)** deixar para depois e informar o canal por e-mail; **B** implementar antes de 23/12 (esforço grande e risco de última hora).
3. **Prazo de resposta** a pedidos de direitos (lacuna 4): o Diego escolhe o número.
4. **Retenção ao desligar o site** (lacuna 5): apagar tudo no desligamento (recomendada) ou manter por um prazo.

## 5. Fora desta auditoria

- Revisão por advogado; encarregado (DPO) formal; relatório de impacto; contratos com operadores.
- Pagamento e dados de cartão: não existem (nenhum dado de cartão é coletado).
- Cookies de terceiros e analytics: não há.
