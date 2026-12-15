---
tipo: arquitetura
status: ativa
atualizado: 2026-12-16
---

# Auditoria de dependências (16/12/2026)

Resultado do `pnpm audit` e do `pnpm outdated -r` na `main`, para o LB-111 ([[qualidade-compra]], seção "Dependências"). Regra desta rodada: **nenhuma troca de versão maior sem aviso ao Diego**; correções só dentro da mesma versão maior, e a política de quarentena de pacotes novos (`minimumReleaseAge`) **não foi afrouxada**.

## O que o audit achou

Seis avisos (2 moderados, 3 altos, 1 crítico), **todos em ferramentas de desenvolvimento ou no CLI do Prisma**, nunca no código que roda no site ou na API em produção. O `pnpm audit --prod` só os vê porque `packages/config` declara o ESLint em `dependencies`.

| Pacote | Aviso | Gravidade | De onde vem | Situação |
| --- | --- | --- | --- | --- |
| `cross-spawn` 7.0.6 | GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f | crítico e altos | ESLint e CLI do Prisma | **Corrigido** (7.1.2, mesma versão maior) |
| `effect` 3.20.0 | GHSA-7589-6fvf-x4pw | alto | `prisma` → `@prisma/config` (CLI) | **Corrigido** (3.22.6, mesma versão maior) |
| `minimatch` 10.2.6 | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | moderados | ESLint e `@nestjs/cli` | **Exceção registrada** (abaixo) |

A correção é um `overrides` em `pnpm-workspace.yaml` (`cross-spawn >=7.1.1 <8`, `effect >=3.22.1 <4`), sem mexer em nenhuma dependência declarada. Depois dela: lint, arch, typecheck, `nest build` e os 471 testes unitários da API seguem verdes, e o audit cai para só os 2 moderados.

## Exceção registrada

| Id do aviso | Pacote | Motivo | Quem registrou | Revisar até |
| --- | --- | --- | --- | --- |
| GHSA-g3hv-75wg-m249 e GHSA-c859-jr93-m5j4 | `minimatch` 10.2.6 | A correção é a versão maior 11, que o ESLint e o `@nestjs/cli` ainda não pedem (`^10`); forçar a 11 por `overrides` é troca de versão maior em ferramenta de build, sem aviso. O risco é negação de serviço por glob maliciosa e escape de glob, e as globs vêm dos nossos arquivos de configuração, nunca de entrada de usuário; nada disso vai para produção. | Back | **2027-01-15** (30 dias) |

Saída da exceção: quando o ESLint ou o `@nestjs/cli` passarem a depender de `minimatch` 11 (a versão mais nova do `eslint` já pede `^11`, mas é recente e está dentro da quarentena de pacotes novos), atualizar os dois no PR que fizer a troca e remover esta linha.

## Versões desatualizadas (sem aviso de segurança)

Só **menores e correções** estão atrás, nenhuma versão maior. Os mais relevantes para produção: `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express` e `@nestjs/testing` (12.3.2 → 12.6.3), `@nestjs/swagger` (12.0.5 → 12.1.3), `@nestjs/throttler` (6.7.1 → 6.8.0) e `tailwind-merge` (3.7.0 → 3.7.3). **Recomendação:** um PR de atualização dos pacotes do Nest (a API em produção usa o guard do throttler e o filtro global), com a suíte de integração, depois da quarentena dos pacotes; as demais ficam para a rotina mensal.

Observação: o lockfile passou a marcar `tldts-core` 7.4.20 como depreciado ("Partial release", use ≥ 7.4.22). É dependência transitiva de teste; acompanhar na próxima atualização, sem ação agora.

## O que falta (fora desta nota)

- **`pnpm audit` no CI**, com a lista de exceções versionada e o prazo de 30 dias, como pede a spec: não existe hoje no `ci.yml` (Devops).
- Rotina mensal de `pnpm audit` e `pnpm outdated -r`, com o resultado na daily.

## Candidatos a ADR

Nenhum.
