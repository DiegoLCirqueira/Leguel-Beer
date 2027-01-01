---
data: 2027-01-01
tags: [daily]
---

# Conta — avatar

Worktree `leguele-front-avatar`, branch `feat/web-avatar-da-conta`, base `0b481c22`, arte e implementação em `8d87c035` (referência em `docs/02-features/conta.md`).

- Revisão do diff local: saudação com `min-w-0` e quebra de palavras, skeleton com reserva de 80 px e cabeçalho equivalente ao final; teste do caminho da arte. Círculo de 80 px, borda de 2 px, imagem decorativa central de altura 64 px (largura proporcional de 44,3 px), WebP 166×240 com alpha. Primeiro nome em verde, `alt=""` e `aria-hidden` preservados.
- Node 22.23.4 isolado: `vitest run 'src/app/(conta)/conta/page.test.tsx'` (20/20), `tsc --noEmit` e `git diff --check` sem erros. Nenhuma correção adicional necessária na revisão estática.
- Chromium local na porta 3001, sessão isolada sem credenciais, somente GET/HEAD, em 320, 360, 430 e 1440 px: `/conta` redirecionou para `/entrar` em todas as larguras. O guard foi confirmado; a leitura visual autenticada, o overflow e o CLS da Conta, inclusive a transição do skeleton, permanecem pendentes. Próximo passo: sessão de teste autenticada autorizada com dados fictícios e medição do avatar, saudação e deslocamentos nas quatro larguras. Não foram acessados dados pessoais nem alterados modelos.
