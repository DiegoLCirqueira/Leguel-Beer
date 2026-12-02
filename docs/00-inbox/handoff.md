---
tags: [handoff]
atualizado: 2026-12-01
---

# Handoff

Sobrescrito pelo Orchestrator ao fim de cada ordem. A próxima conversa começa lendo este arquivo, a daily mais recente (hoje [[2026-11-29]]; faltam as de 30/11 e 1/12) e [[licoes-aprendidas]].

## Última ordem: redesign das telas (28/11 a 1/12)

- **Specs:** as 17 telas e o layout da loja estão na `main` ([[layout-loja]], [[home-topo]], [[destaques-home]], [[produto]], [[geladeira]], [[checkout]], [[catalogo]], [[cadastro-login]], [[maioridade-entrada]], [[conta]], [[enderecos-entrega]], [[recuperacao-senha]], [[termos-privacidade]], [[admin]]), mais as notas do Diego de 1/12 (PRs #455 a #462). **A nota do Diego vale sobre o design do GPT** onde conflitam.
- **Navegação decidida em 1/12:** barra flutuante em pílula com 3 abas (Início, Produtos, Geladeira com contador no selo), sem "Finalizar pedido"; cabeçalho com perfil de contorno lima à esquerda, logo menor e **sem ícone da Geladeira** (o `header_variacao_a.png` só vale pela navegação). Fluxo: adicionar produto → Geladeira → Resumo → Finalizar compra → pagar.
- **Fase 2 liberada só para:** Resumo da Geladeira, "Pagamento confirmado" ([[pagamento]], [[pedidos-cliente]]), Conta rica ([[conta]]), Meus pedidos e Detalhe do pedido ([[acompanhar-pedido]]). O resto da Fase 2 (cartão com "Voltar" etc.) segue sem spec.
- **Pagamento simulado:** nenhum valor é cobrado nem dado de cartão existe (sem "final 1234"); o pedido vira "Pago" pela rota do cliente (posse 404; Pago = 200 idempotente; outros status e vencido = 409), já na API (#465).
- **Código:** ver "Estado em 1/12" em [[lista-telas-redesign]]. Faltam no Front a maior parte das telas redesenhadas (lista lá).

## Estado

- Cada PR em worktree próprio a partir da `origin/main`; sem PR empilhado; sem atribuição a IA; `git push origin <branch>`, nunca `git push HEAD`.
- Texto legal (`legal.ts`, Termos, Privacidade, Entregas) **intocado**; as pendências legais estão no fim de [[checklist-specs-vs-design]].
- O stash `obsidian` e `docs/.obsidian` são do Diego; nunca adicionar.
- Cabeçalho e barra: aguardar as variações do GPT para qualquer ajuste visual novo.

## Próximo

1. Front: seguir a lista de [[lista-telas-redesign]] (Produto, Finalizar pedido, Pagamento confirmado, Conta rica, Meus pedidos, Detalhe, Catálogo...).
2. Spec: specs novas quando o Front ou o Back pedirem; reconciliar o que divergir da implementação.
3. Orchestrator: daily de 30/11 e 1/12 e lições do dia; Notion e issues.

## Pendências do Diego

- **Texto legal** (Termos item 3, Privacidade item 1, "Retirada" nos Termos/Entregas, "R$ 150" fixo em Entregas).
- **Logo e arte** (logo do cabeçalho e arte de acesso).
- **Piso de 9 px** de fonte (regra de tamanho mínimo).
- **Moldura da Geladeira** (arte e proporção).
- Demais itens do cartão "Decisões pendentes" do canvas (provedor de e-mail, Geoapify, LB-8, itens 20 e 21).
