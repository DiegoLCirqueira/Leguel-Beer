---
tipo: inbox
status: pronto para o Diego aplicar
atualizado: 2026-12-25
tags:
  - inbox
  - ci
---

# Ganho A do CI pronto para aplicar (PR só de `docs/` pula os passos pesados)

> [!warning] Quem aplica
> Mexer em `.github/workflows/` é do Diego (o token de push não tem o escopo `workflow`). Nada aqui foi aplicado nem testado no GitHub; o diff abaixo foi gerado a partir do `ci.yml` da `main` de 25/12 e **aplica limpo** (`git apply --check`), o YAML carrega e o **script real do passo** (extraído do YAML) foi rodado num repositório de teste, nos casos da tabela abaixo. Proposta de origem: [[ci-ganhos-de-tempo]], ganho A.

## O que muda

- Um passo novo, `Detectar PR só de docs/` (`id: escopo`), logo depois do checkout, que escreve `so_docs=true` **só em `pull_request`** e **só** quando o `git diff --no-renames --name-only -z` (base do PR contra o `HEAD`) funciona, lista ao menos um arquivo e **todos** estão em `docs/`. `--no-renames` faz a renomeação listar origem **e** destino (`git mv apps/x.ts docs/x.ts` conta como mudança em `apps/`), e `-z` não depende de `quotepath` (nomes com acento). A base entra por `env:`, não por `${{ }}` dentro do script.
- **Push na `main` nunca pula:** roda sempre o CI completo.
- `cancel-in-progress` passa a valer **só em `pull_request`** (`${{ github.event_name == 'pull_request' }}`): um commit de docs na `main` não cancela mais o run completo de um commit de código anterior (evita o falso verde).
- `fetch-depth: 0` no checkout, para a base existir no clone.
- `if: steps.escopo.outputs.so_docs != 'true'` em **14 passos pesados**: Lint, Arquitetura, Typecheck, `db:check`, testes de unidade (shared e web), cobertura da API, Supabase local, migração do Postgres do Supabase, integração, Build, Chromium, chaves do Supabase, seed do admin e E2E.
- Seguem **sempre**: checkout, pnpm, Node, caches, `pnpm install` e `Formatação` (`format:check`; o `docs/` está no `.prettierignore`, então é rápido). O upload dos traces continua `if: failure()`.
- **Continua um job só, com o mesmo nome `ci`.** Um job com passos pulados termina **verde**, então o check `ci` aparece e a condição 2 da [[ADR-006-merge-por-agentes]] segue valendo, sem job final extra nem `needs`. (O `if: always()` da proposta original só é preciso no desenho de dois jobs, ganho B.)

## Por que só `docs/` e não `*.md`

O filtro da proposta de 16/12 aceitava qualquer `*.md`. **Não serve:** `apps/api/src/common/errors/codigos-de-erro.test.ts` lê o `apps/api/README.md` (os códigos de erro documentados) e o teste de integração do estoque lê o `README.md` da raiz. Um PR que só mexesse num README poderia quebrar esses testes e passar sem rodá-los. Por isso o filtro é `^docs/` (o `docs/` não é lido por nenhum teste de unidade; conferido por busca no código). README, `.claude/`, `.github/` e qualquer outro arquivo rodam o CI inteiro.

## O diff exato (`.patch`)

Salve o bloco como `ci-ganho-a.patch` na raiz do repositório e rode `git apply ci-ganho-a.patch` (ou edite o `ci.yml` à mão com o mesmo conteúdo), depois apague o `.patch`.

```diff
--- a/.github/workflows/ci.yml	2026-12-25 10:03:27
+++ b/.github/workflows/ci.yml	2026-12-25 10:05:39
@@ -11,7 +11,8 @@
 
 concurrency:
   group: ci-${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}
-  cancel-in-progress: true
+  # Só PR cancela o run anterior; push na main termina sempre (nenhum run de código é cancelado por um commit de docs).
+  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
 
 jobs:
   ci:
@@ -42,7 +43,29 @@
       - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
         with:
           persist-credentials: false
+          fetch-depth: 0 # o passo "Detectar..." compara com a base do PR ou do push
 
+      # Fail-closed e só em PR: push na main nunca pula (um run completo de código não pode ser cancelado nem
+      # substituído por um run "verde" de docs). Só vira `true` se o git diff funcionar, listar ao menos um
+      # arquivo e TODOS estiverem em docs/. `--no-renames` lista origem e destino de uma renomeação
+      # (git mv apps/x.ts docs/x.ts conta como mudança em apps/) e `-z` não depende de quotepath.
+      - name: Detectar PR só de docs/
+        id: escopo
+        env:
+          EVENTO: ${{ github.event_name }}
+          BASE: ${{ github.event.pull_request.base.sha }}
+        run: |
+          so_docs=false
+          if [ "$EVENTO" = "pull_request" ] && [ -n "$BASE" ]; then
+            if git diff --no-renames --name-only -z "$BASE" HEAD > "$RUNNER_TEMP/arquivos" && [ -s "$RUNNER_TEMP/arquivos" ]; then
+              if ! tr '\0' '\n' < "$RUNNER_TEMP/arquivos" | grep -qv -E '^docs/'; then
+                so_docs=true
+              fi
+            fi
+          fi
+          echo "so_docs=$so_docs" >> "$GITHUB_OUTPUT"
+          echo "Só docs/ (PR): $so_docs"
+
       - uses: pnpm/action-setup@ea17c68df8912ef543352723c149a84f56e3d413 # v6.1.0
 
       - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
@@ -69,29 +92,36 @@
         run: pnpm install --frozen-lockfile
 
       - name: Lint
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm turbo run lint
 
       - name: Formatação
         run: pnpm format:check
 
       - name: Arquitetura
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm arch
 
       - name: Typecheck
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm typecheck
 
       - name: Migrations em sincronia com o schema
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm db:check
 
       - name: Testes de unidade (shared e web)
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm turbo run test --filter=!@leguele/api
 
       - name: Testes de unidade da API com cobertura de domain e application (mínimo 80% de linhas)
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm test:coverage
 
       # O Supabase CLI sobe o Auth (gotrue, kong e mailpit) e o armazenamento (storage-api) com o Postgres dele; a API do E2E
       # continua no Postgres do service container, que o db:check acima já deixou migrado.
       - name: Subir o Supabase local para os E2E de acesso
+        if: steps.escopo.outputs.so_docs != 'true'
         run: |
           pnpm db:signing-key
           pnpm db:start -x realtime,imgproxy,postgrest,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
@@ -99,22 +129,27 @@
       # O teste das políticas das fotos roda no Postgres do Supabase (esquema `storage` e papéis), que
       # precisa das tabelas da API (`profiles`); o resto da suíte segue no service container.
       - name: Migrar o Postgres do Supabase para o teste das políticas do armazenamento
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm --filter @leguele/api exec prisma migrate deploy
         env:
           DATABASE_URL: postgresql://postgres:postgres@127.0.0.1:54322/postgres
           DIRECT_URL: postgresql://postgres:postgres@127.0.0.1:54322/postgres
 
       - name: Testes de integração (banco leguele_test)
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm test:integration
 
       - name: Build
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm build
 
       - name: Instalar o Chromium do Playwright
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm --filter @leguele/web exec playwright install --with-deps chromium
 
       # As chaves são as de desenvolvimento do Supabase CLI, não são segredos.
       - name: Exportar as chaves do Supabase local
+        if: steps.escopo.outputs.so_docs != 'true'
         run: |
           status="$(pnpm exec supabase status -o env)"
           echo "SUPABASE_ANON_KEY=$(echo "$status" | grep '^ANON_KEY=' | cut -d= -f2- | tr -d '"')" >> "$GITHUB_ENV"
@@ -122,6 +157,7 @@
 
       # Senha gerada neste job, mascarada antes de qualquer uso e nunca impressa. O e-mail é fictício.
       - name: Criar o admin do E2E com o seed
+        if: steps.escopo.outputs.so_docs != 'true'
         run: |
           senha="$(openssl rand -hex 16)"
           echo "::add-mask::$senha"
@@ -131,6 +167,7 @@
           ADMIN_SEED_PASSWORD="$senha" pnpm db:seed
 
       - name: E2E
+        if: steps.escopo.outputs.so_docs != 'true'
         run: pnpm test:e2e
 
       # Só quando algum passo falha: sobe os traces do Playwright (sem segredos; as chaves e a senha do admin
```

## Como a detecção decide (simulada)

| Caso | `so_docs` |
| --- | --- |
| PR só com arquivos em `docs/` | **true** |
| Push na `main` (qualquer conteúdo) | false (roda tudo) |
| PR que renomeia `apps/x.ts` para `docs/x.ts` (ou nome com acento) | false (a origem em `apps/` conta) |
| `docs/` + um README de app | false (roda tudo) |
| `docs/` + código | false |
| PR sem base | false |
| Base que não existe no clone (`git diff` falha) | false |
| Diff vazio | false |

Em PR, o `HEAD` do checkout é o commit de merge e a base é `pull_request.base.sha`, então o diff é exatamente o que o PR traz. Todos os casos acima foram rodados com o script real do passo.

## Como validar (depois de aplicar)

1. **PR de teste só de docs:** uma branch que muda uma linha de qualquer nota em `docs/`. Esperado: o job `ci` termina **verde em ~1 a 2 min**, com os 14 passos pesados em cinza ("skipped"), o passo "Detectar..." imprimindo `Só docs/: true` e o check `ci` presente no PR.
2. **PR de código:** uma branch que muda um arquivo de `apps/` (ou só um README de app). Esperado: `Só docs/: false` e o CI completo de ~10 min, como hoje.
3. **PR misto** (uma nota em `docs/` e uma linha de código): `false`, CI completo.
4. **PR de renomeação:** `git mv` de um arquivo de `apps/` para `docs/`. Esperado: `Só docs/ (PR): false` e CI completo.
5. **Push na `main`** depois do merge de um PR de docs: `Só docs/ (PR): false` e CI **completo** (~10 min); é o preço de a `main` nunca ter run pulado. Conferir também que dois merges seguidos (código e depois docs) deixam os **dois** runs terminarem (nenhum `cancelled`).
6. Conferir na aba Actions que **nenhum** PR de código ficou com os passos pulados; se isso acontecer, reverter o commit do workflow na hora (é uma edição só).

Reversão: desfazer o commit do `ci.yml`. Nada fora do workflow é tocado.

## O que isto economiza e o que não

PR só de docs deixa de gastar ~10 min de runner (e de esperar) e também evita o flake do Supabase local (`db:start`) nesses PRs; cada merge de docs ainda gera um run **completo** no push da `main` (de propósito, para a `main` nunca ter run pulado ou cancelado por commit de docs). Não muda nada no tempo do CI de código (para isso, ver os ganhos B e C de [[ci-ganhos-de-tempo]]).

Candidatos a ADR: nenhum.
