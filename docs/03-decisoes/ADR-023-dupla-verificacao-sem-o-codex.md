---
status: aceito
data: 2026-12-14
tags:
  - adr
---

# ADR-023: Dupla verificação sem o Codex

> [!info] Status
> Aceito por ordem do Diego em 14/12, quando o agente Codex ("Testes") saiu da banda. Na prática, substitui a auditoria final do Codex descrita no CLAUDE.md (seção Documentação). O [[ADR-006-merge-por-agentes]] não é editado: esta regra se soma às condições dele.

## Contexto

A auditoria final e o refino de testes eram do Codex. Sem ele, nenhum agente olhava o resultado de uma ordem de forma independente de quem o escreveu.

## Decisão

Nada sobe nem é mergeado sem duas análises independentes (regras no `BRIEFING-AGENTES.md`, seção DUPLA VERIFICACAO):

1. **Antes de qualquer push** (Front, Back, Devops, Spec): lint, typecheck, test (e build, se mexeu em build ou deploy) no worktree, com o resultado anotado no relatório. Teste novo ou alterado é visto falhando por mutação do código que ele protege, e isso vai no commit.
2. **Revisão 1:** Reviewer (segurança e QA, no papel de tester do Codex). **Revisão 2:** revisão cruzada, só leitura, por outra disciplina (Front revisa Back e Devops; Back revisa Front e Spec; Devops revisa Back). Cada uma dá Aprovar ou Mudanças, com `arquivo:linha`, para o **commit atual** do PR; commit novo exige as duas de novo.
3. O Orchestrator roda os gates completos no resultado do merge antes de autorizar. Merge só com as duas aprovações, CI verde, sem atribuição a IA e base `main` sem conflito.
4. Terminal que sobe com `claude --continue` confirma o próprio papel antes de agir ([[licoes-aprendidas]]).

## Por quê

- Um revisor sozinho repete o ponto cego do autor; duas disciplinas diferentes cobrem mais.
- Mutação prova que o teste protege o código, não que só passa.

## Consequências

- Mais um passo antes do merge; em troca, o fim da ordem não depende de um agente externo.
- O refino de testes que era do Codex passa ao Reviewer.
