#!/usr/bin/env bash
# Testa scripts/vercel-ignore-build.sh num repositório temporário. Uso: bash scripts/vercel-ignore-build.test.sh
set -u
SCRIPT="$(cd "$(dirname "$0")" && pwd)/vercel-ignore-build.sh"
falhas=0
repo="$(mktemp -d)"; trap 'rm -rf "$repo"' EXIT
cd "$repo" && git init -q && git config user.email t@t && git config user.name t
git commit -q --allow-empty -m base; base="$(git rev-parse HEAD)"

# caso <nome> <projeto> <esperado: ignora|constroi> <arquivo...>: um commit mexendo nos arquivos, contra a base
caso() {
  local nome="$1" projeto="$2" esperado="$3"; shift 3
  git reset -q --hard "$base"
  for f in "$@"; do mkdir -p "$(dirname "$f")"; echo "$RANDOM" >> "$f"; git add "$f"; done
  git commit -q -m caso
  VERCEL_GIT_COMMIT_REF=main VERCEL_GIT_PREVIOUS_SHA="$base" bash "$SCRIPT" "$projeto" >/dev/null 2>&1
  local codigo=$?; local obtido; [ "$codigo" = 0 ] && obtido=ignora || obtido=constroi
  if [ "$obtido" = "$esperado" ]; then echo "ok    $nome"; else echo "FALHA $nome: esperado $esperado, veio $obtido"; falhas=$((falhas+1)); fi
}

caso "só docs: ignora web" web ignora docs/05-diario/x.md
caso "só docs: ignora api" api ignora docs/05-diario/x.md
caso "só .github e md na raiz: ignora os dois" web ignora .github/workflows/ci.yml README.md
caso "só E2E e teste do web: ignora web" web ignora apps/web/e2e/a.spec.ts apps/web/src/x.test.tsx
caso "só teste da api: ignora api" api ignora apps/api/src/x.test.ts
caso "apps/web: constrói web" web constroi apps/web/src/app/page.tsx
caso "apps/web: ignora api" api ignora apps/web/src/app/page.tsx
caso "apps/api: constrói api" api constroi apps/api/src/main.ts
caso "apps/api: ignora web" web ignora apps/api/src/main.ts
caso "packages/shared: constrói web" web constroi packages/shared/src/index.ts
caso "packages/shared: constrói api" api constroi packages/shared/src/index.ts
caso "lockfile na raiz: constrói os dois (web)" web constroi pnpm-lock.yaml
caso "lockfile na raiz: constrói os dois (api)" api constroi pnpm-lock.yaml
caso "doc junto de código: constrói" web constroi docs/a.md apps/web/src/a.ts
caso "arquivo desconhecido na raiz: constrói" api constroi novo-arquivo.json
caso "migration da api: constrói api" api constroi apps/api/prisma/migrations/1/migration.sql
caso "vercel.json do projeto: constrói" web constroi apps/web/vercel.json

# SHA ausente, SHA fora do clone, branch fora da main, projeto desconhecido, diff vazio
git reset -q --hard "$base"; mkdir -p docs; echo x > docs/a.md; git add docs; git commit -q -m d
rodar() { VERCEL_GIT_COMMIT_REF="${REF:-main}" VERCEL_GIT_PREVIOUS_SHA="$1" bash "$SCRIPT" "${2:-web}" >/dev/null 2>&1; echo $?; }
conferir() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FALHA $1: esperado exit $3, veio $2"; falhas=$((falhas+1)); fi; }
conferir "SHA ausente (primeiro deploy): constrói" "$(rodar "")" 1
conferir "SHA fora do clone: constrói" "$(rodar 0123456789abcdef0123456789abcdef01234567)" 1
conferir "só docs com SHA válido: ignora" "$(rodar "$base")" 0
conferir "diff vazio: constrói" "$(rodar "$(git rev-parse HEAD)")" 1
conferir "branch que não é main: ignora" "$(REF=feat/x rodar "$base")" 0
conferir "projeto desconhecido: constrói" "$(rodar "$base" mobile)" 1

[ "$falhas" = 0 ] && echo "todos os casos passaram" || echo "$falhas caso(s) falharam"
exit "$falhas"
