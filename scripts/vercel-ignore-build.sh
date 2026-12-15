#!/usr/bin/env bash
# ignoreCommand da Vercel (ADR-021, limite de 100 deploys/dia do plano Hobby): decide se o projeto precisa de build.
# Uso: bash ../../scripts/vercel-ignore-build.sh web|api   (a Vercel roda no diretório raiz do projeto)
# Saída 0 = IGNORA o build; saída 1 = CONSTRÓI. Na dúvida (SHA ausente, diff falhou, arquivo desconhecido), constrói.
#
# Compara o commit com VERCEL_GIT_PREVIOUS_SHA (último deploy construído da branch, então um commit ignorado
# entra na conta do próximo diff). Só ignora quando TODO arquivo alterado é inofensivo para este projeto.
set -u

projeto="${1:-}"
case "$projeto" in
  web) outro="apps/api/" ;;
  api) outro="apps/web/" ;;
  *) echo "ignore-build: projeto '$projeto' desconhecido; construindo" >&2; exit 1 ;;
esac

# Só a main constrói (segunda trava, junto de git.deploymentEnabled).
if [ "${VERCEL_GIT_COMMIT_REF:-}" != "main" ]; then
  echo "ignore-build: branch '${VERCEL_GIT_COMMIT_REF:-?}' não é a main; ignorando"
  exit 0
fi

anterior="${VERCEL_GIT_PREVIOUS_SHA:-}"
if [ -z "$anterior" ] || ! git cat-file -e "${anterior}^{commit}" 2>/dev/null; then
  echo "ignore-build: SHA anterior ausente ou fora do clone; construindo"
  exit 1
fi

if ! alterados="$(git diff --name-only --no-renames "$anterior" HEAD 2>/dev/null)"; then
  echo "ignore-build: git diff falhou; construindo"
  exit 1
fi
if [ -z "$alterados" ]; then
  echo "ignore-build: diff vazio contra $anterior; construindo por segurança"
  exit 1
fi

# Arquivos que nunca entram no build de nenhum projeto: docs, automação do GitHub, notas, testes e E2E.
inofensivo() {
  case "$1" in
    docs/*|.github/*|.claude/*|.obsidian/*|supabase/*|scripts/*) return 0 ;;
    */e2e/*|*.test.ts|*.test.tsx|*.test.mjs|*.spec.ts|*.spec.tsx|*.md) return 0 ;;
  esac
  return 1
}

while IFS= read -r arquivo; do
  if inofensivo "$arquivo"; then continue; fi
  case "$arquivo" in "$outro"*) continue ;; esac
  echo "ignore-build: '$arquivo' mexe no projeto $projeto; construindo"
  exit 1
done <<< "$alterados"

echo "ignore-build: só arquivos que o projeto $projeto não usa; ignorando"
exit 0
