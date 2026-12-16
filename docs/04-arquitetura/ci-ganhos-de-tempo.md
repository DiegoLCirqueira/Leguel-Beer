---
tipo: arquitetura
status: proposta
atualizado: 2026-12-16
---

# CI mais rápido: três ganhos sem custo (proposta, 16/12/2026)

Contexto: o job único `ci` do `.github/workflows/ci.yml` roda tudo em fila (lint, formatação, arquitetura, typecheck, `db:check`, unidade, cobertura, Supabase local, integração, build, Chromium, E2E) e o E2E pesa o fim. Com ~30 merges por dia ([[vercel-projetos-e-cron]]) e `cancel-in-progress` por PR, a fila de 10+ minutos atrasa o ciclo.

> [!warning] Quem aplica
> Mexer em `.github/workflows/` exige o Diego (o token de push não tem o escopo `workflow`; ver [[pnpm-audit-no-ci-passo-a-passo]]). Este documento é só a **proposta**. O ganho C4 é em `apps/web/playwright.config.ts` e vai por PR comum.
>
> Os tempos são **estimativas** pela estrutura do arquivo. Antes de aplicar, o Diego lê a duração de cada passo em um run recente (Actions > run > cada passo) e confirma onde o tempo está.

## Ganho A: pular o pesado em PR só de docs

PR só de `docs/`, `*.md`, `.obsidian/` e `.claude/` não precisa de Supabase, build nem E2E. `paths-ignore` no `on:` **não serve**: o run nem nasce e, se o `ci` for verificação obrigatória do merge (condição 4 da ADR-006), o PR fica esperando para sempre. O caminho seguro mantém o job e pula os passos:

```yaml
      - name: Detectar PR só de documentação
        id: escopo
        run: |
          so_docs=false
          base="${{ github.event.pull_request.base.sha || github.event.before }}"
          if [ -n "$base" ] && [ "$base" != "0000000000000000000000000000000000000000" ]; then
            if files="$(git diff --name-only "$base" HEAD)" && [ -n "$files" ]; then
              if ! echo "$files" | grep -qv -E '^(docs/|\.obsidian/|\.claude/|.*\.md$)'; then
                so_docs=true
              fi
            fi
          fi
          echo "so_docs=$so_docs" >> "$GITHUB_OUTPUT"
```

Só vira `true` quando o `git diff` **termina com sucesso**, devolve pelo menos um arquivo e **todos** estão no filtro. Base vazia ou `000...` (push em branch nova), checkout raso sem a base (`git diff` falha), diff vazio: tudo cai em `false`. Não use `git diff | grep -qv ...` direto: sem `pipefail`, a falha do `git diff` some e o resultado vira `true`, deixando o `ci` verde sem testar nada.

O `checkout` precisa de `fetch-depth: 0` (ou de buscar a base). Depois, em cada passo caro, `if: steps.escopo.outputs.so_docs != 'true'`. O job fecha verde em ~1 min. **Na dúvida, roda tudo**: base vazia, diff com erro e diff vazio contam como dúvida. Risco: um `.md` dentro de `apps/` que alguma suíte leia; se houver teste assim, limitar o filtro a `docs/` e ao `README.md` da raiz.

Ganho: PR de docs deixa de gastar o ciclo inteiro e de ocupar runner.

## Ganho B: dois jobs em paralelo

Hoje o tempo é a **soma**. Separar em:

- `verificacao`: lint, formatação, arquitetura, typecheck, `db:check`, unidade, cobertura e integração (usa o Postgres do service container).
- `e2e`: build, Supabase local, Chromium, seed e E2E (também usa o service container).

Os dois repetem checkout, `pnpm install` (rápido com o cache do store) e o `services: postgres`. O tempo passa a ser o **maior** dos dois. Atenções: o `e2e` precisa do Postgres migrado (hoje o `db:check` o deixa pronto; no `e2e` entra um `prisma migrate deploy` no começo) e as verificações obrigatórias do branch protection mudam. Recomendado: manter um job final chamado `ci` com `needs: [verificacao, e2e]`, que preserva o nome já exigido. Cuidado: um job com `needs` fica **skipped** quando um dos needed falha, e skipped conta como sucesso na verificação obrigatória. O job final precisa de `if: always()` e de um passo que falha explicitamente:

```yaml
  ci:
    needs: [verificacao, e2e]
    if: always()
    runs-on: ubuntu-latest
    steps:
      - name: Falhar se algum job anterior não passou
        run: |
          [ "${{ needs.verificacao.result }}" = success ] && [ "${{ needs.e2e.result }}" = success ]
```


Custo: mais minutos de runner por run. Em repositório público é grátis; em privado o plano Free tem 2 000 min/mês, então confirmar a visibilidade antes.

## Ganho C: caches que faltam e mais um worker no E2E

1. **Chromium do Playwright**: `playwright install --with-deps chromium` baixa o navegador toda vez. Cache de `~/.cache/ms-playwright` com chave de `hashFiles('pnpm-lock.yaml')` evita o download (as dependências de sistema via apt continuam).
2. **`.next/cache`** do `apps/web`: o `pnpm build` recompila tudo; o cache do Next (chave do lockfile mais `restore-keys`) acelera o build incremental.
3. **Turbo**: a chave atual `turbo-...-${{ github.sha }}` nunca acerta de primeira, só pelo `restore-keys` (o último run). Confirmar no log se aparece `cache hit`.
4. **Workers do E2E (PR comum)**: o `playwright.config.ts` não define `workers`; o padrão do Playwright é metade dos núcleos (1 worker em 2 vCPU). `workers: 2` usa 100% dos núcleos; testar `workers: process.env.CI ? 2 : undefined`, medindo flakiness: os testes dividem um banco e uma API, então dois workers só valem se os specs não disputam os mesmos dados. Rodar 3 vezes seguidas antes de aceitar.

## Ordem sugerida e como medir

1. **A** e **C1/C2** num único PR de workflow, feito pelo Diego.
2. **B** em seguida, com o job final `ci` mantendo o nome obrigatório.
3. **C4** por PR comum, medindo.

Medir: anotar a duração do run da `main` antes e depois (a lista de Actions mostra o tempo), por 5 runs, e registrar na daily. Meta: PR de código abaixo de 8 min e PR de docs abaixo de 2 min.

## Fora desta proposta

- Pular o run de `push` na `main` (já rodou no PR): reduz fila, mas tira a rede de segurança do squash; não recomendado.
- Runners maiores: têm custo, fora do orçamento zero.
