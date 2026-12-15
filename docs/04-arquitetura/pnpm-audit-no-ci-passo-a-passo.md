---
tipo: arquitetura
status: ativa
atualizado: 2026-12-16
---

# `pnpm audit` no CI: passo a passo para criar o workflow (16/12/2026)

Contexto: a porta do `pnpm audit` ([[auditoria-de-dependencias]], LB-111) tem duas partes. O **código** (`scripts/audit-gate*.mjs`, os testes e `.github/audit-excecoes.json`) vai por PR normal. O **workflow** `.github/workflows/audit.yml` não pôde ser empurrado: o token usado pelos agentes não tem o escopo `workflow`, e o GitHub recusa qualquer push que crie ou mude arquivo em `.github/workflows/`. Por regra de segredos ([[ADR-006-merge-por-agentes]] e CLAUDE.md), os agentes não criam nem ampliam token: o Diego cria o arquivo pela interface do GitHub, com o login dele. Leva uns 3 minutos.

> [!warning] Ordem
> Só crie o workflow **depois** de o PR do código da porta estar mergeado na `main`. O workflow roda `node scripts/audit-gate.mjs`, que não existe antes disso, e o primeiro run falharia.

## O que o workflow faz

- Roda em pull request para a `main`, em push na `main` e toda **segunda-feira 09:17 UTC** (aviso novo sem depender de PR).
- Executa os testes da porta (`node --test "scripts/*.test.mjs"`) e depois `node scripts/audit-gate.mjs`: aviso **alto ou crítico** de dependência de produção reprova, salvo exceção registrada em `.github/audit-excecoes.json` (prazo de 1 a 30 dias, vencida reprova). Registro fora do ar ou relatório incompleto também reprova (exit 2), nunca passa em silêncio.
- Fica à parte do `ci.yml` de propósito: a consulta ao registro pode oscilar e não deve travar os testes.
- Permissão mínima (`contents: read`) e actions fixadas por SHA, os mesmos do `ci.yml`.

## Passo a passo (interface do GitHub)

1. Abra o repositório `DiegoLCirqueira/Leguel-Beer` no GitHub, entre na branch `main` e na pasta `.github/workflows`.
2. Clique em **Add file → Create new file**.
3. No campo do nome, digite `.github/workflows/audit.yml` (digitar a barra cria as pastas).
4. Cole **exatamente** o conteúdo abaixo.
5. Escolha **Create a new branch for this commit and start a pull request** (não commite direto na `main`), com o nome `ci/pnpm-audit-workflow`.
6. Mensagem do commit e título do PR: `:bricks: ci(audit): workflow semanal e por PR da porta do pnpm audit`. Sem coautor nem texto de ferramenta de IA.
7. Abra o PR. O próprio PR dispara o workflow (ele roda na versão do PR): confira que o check **Audit / audit** ficou verde.
8. Avise o Orchestrator, que segue o fluxo normal de revisão e merge ([[ADR-006-merge-por-agentes]]).

## Conteúdo do `audit.yml`

```yaml
name: Audit

# Porta do `pnpm audit` (LB-111): aviso alto ou crítico de dependência de produção reprova, salvo exceção
# registrada em .github/audit-excecoes.json e dentro do prazo (no máximo 30 dias). Fica num workflow à parte
# do CI principal: a consulta ao registro pode oscilar e não deve travar os testes, e o agendamento semanal
# (aviso novo sem depender de PR) não reexecuta o CI inteiro.
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
  schedule:
    - cron: "17 9 * * 1"

permissions:
  contents: read

concurrency:
  group: audit-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: true

jobs:
  audit:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@ea17c68df8912ef543352723c149a84f56e3d413 # v6.1.0
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
        with:
          node-version-file: .nvmrc
      - name: Regras da porta (exceção vencida, prazo, gravidade)
        run: node --test "scripts/*.test.mjs"
      - name: pnpm audit (alta e crítica de produção, com exceções no prazo)
        run: node scripts/audit-gate.mjs
```

## Depois do merge

- **Check obrigatório (opcional):** se quiser que o `Audit / audit` bloqueie o merge, adicione-o em Settings → Branches → regra da `main` → *Require status checks*. O check só aparece na lista depois do primeiro run. Recomendação: deixar **não obrigatório** por 2 semanas para ver se o registro oscila, e então tornar obrigatório.
- **Disparo manual:** não há `workflow_dispatch`; para rodar na hora, abra um PR qualquer ou espere a segunda-feira. Se quiser o botão, acrescente `workflow_dispatch:` abaixo de `on:` (mudança pequena, em PR).
- **Exceção:** aviso sem correção possível entra em `.github/audit-excecoes.json` (campos `id`, `pacote`, `motivo`, `quem`, `registrado`, `ate`, prazo máximo de 30 dias), em PR com revisão. A `minimatch` do [[auditoria-de-dependencias]] **não** precisa de exceção aqui: é moderada, e a porta só reprova alto e crítico.
- Se o GitHub desligar o agendamento por inatividade (repositório sem atividade por 60 dias), reative em Actions → Audit → *Enable workflow*.

## Alternativa

Dar ao token do Devops o escopo `workflow` resolveria, mas amplia um acesso (decisão do Diego, item 6 da política) e hoje há só este arquivo a criar. Recomendação: o passo a passo acima.

Candidatos a ADR: nenhum.
