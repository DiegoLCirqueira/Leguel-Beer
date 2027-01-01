---
tags: [handoff]
atualizado: 2027-01-01
---

# Retomada do Leguelé Beer · 01/01/2027

## Telas em andamento

- **LB-26 · Login social** — Conferência local em 01/01. `feat/web-login-social` limpa em `b7d0b91d`, com correções de foco, aceite obrigatório, retorno pelo navegador e divisor. Revisão do Reviewer solicitada e pendente de confirmação para esse SHA. Testes e CI desse SHA ainda sem confirmação neste registro. Conferir parecer e validação visual antes de fechar a UI. Spec em `docs/lb26-login-social` (`fb652d46`), `docs/02-features/login-social.md`. Manter provedores ocultos sem configuração e observar ADR-006 para merge.
- **LB-79 · Banners do admin** — Proposta conferida no chat Projeto Leguelé Beer, 852×1846, proporção de 390×844. Um cartão Catálogo com artes 1080×1350 e 1672×941, “Configurar banner” e “Voltar ao Resumo”. Na próxima revisão, corrigir `/aatalogo` para `/catalogo` e substituir a miniatura ilustrativa pela arte real. Aguardando avaliação do Diego. Implementação adiada conforme `docs/lb79-banners-admin-adiado` (`f4c0295b`), sem decisão sobre retomada, upload ou Storage.

A preparação visual mantém a ordem de integração anterior. Sem nova confirmação remota de PR, CI ou publicação nesta atualização.

## Histórico de 30/12

Diego retomou o desenvolvimento em 30/12. Nenhuma rotina foi reativada. Comece por [[instrucoes-codex]], [[2026-12-30]] e [[licoes-aprendidas]].

## Primeira entrega

Conferir o GitHub antes de abrir PR. A referência local de `origin/main` é `55a11624` e inclui a preparação de 29/12. A lista de PRs de 29/12 perdeu validade. O primeiro trabalho é validar o banner do catálogo com o Front, o Reviewer e o Back. Devops confere a base e o CI.

## Fila de revisão

Aprovações do Reviewer registradas em 29/12. Revalidar o SHA e a revisão cruzada antes de decidir o merge. Entregar um PR por vez. Nas duas duplas API e web, atualizar a base da web após o squash e obter novas aprovações quando o SHA mudar.

| Ordem | Branch | SHA local em 30/12 |
| --- | --- | --- |
| 1 | `feat/web-banner-do-catalogo` | `5fd8b9f4` |
| 2 | `feat/web-avatar-da-conta` | `8d87c035` |
| 3 | `test/api-limite-das-categorias-do-admin` | `6a73257a` |
| 4 | `feat/api-ingredientes-e-harmonizacao` | `37f62888` |
| 5 | `feat/web-abas-da-ficha` | `4eb2e129` |
| 6 | `feat/api-numeros-do-admin` | `7fac2db3` |
| 7 | `feat/web-admin-numeros` | `76f79e98` |
| 8 | `fix/web-privacidade-baixar-dados` | `2efff17c` |
| 9 | `feat/web-aviso-de-cookies` | `f84982db` |
| 10 | `feat/web-chamada-do-clube` | `c88d53a5` |
| 11 | `feat/web-seguranca-e-suporte` | `21e1d245` |

O inventário `docs/inventario-telas-mvp-mais` vem após o PR do avatar. O README da API já entrou na preparação.

## Trabalho paralelo

- Cupons, LB-53/80. A referência inicial de `feat/api-cupons` é `0777e907`, com cálculo, migration e teste de esquema. Continuar segundo [[cupons]]. Nenhuma aplicação da migration no banco real.
- As branches de documentação `docs/lb23-excluir-conta` (f1d18470), `docs/lb26-login-social` (fb652d46), `docs/lb39-clube-chamada` (3854227f) e `docs/privacidade-baixar-dados` (cfdd5a39) são cópias de segurança. Conferir reaprovações e possível sobreposição com a main.
- Front revisa as telas novas e as existentes com problemas concretos. Consulte [[paginas-do-projeto]] e [[decisoes-pendentes-do-diego]].

## Dependências

- Produção: LB-43 exige aplicar a migration `20261227120000_beers_ingredients_pairing` ANTES do merge (roteiro em `docs/00-inbox/roteiro-migration-lb43.md`; o Devops aplica; o OK do Diego vale só para essa migration). A migration de cupons NÃO é aditiva e precisa de novo OK dele.
- Fila de trabalho depois dos merges: cupons (API, depois web), login social, excluir conta (atrás de flag desligada), esconder "Senha atual" para quem entrou só com Google, e correção de `apagarGeladeiraLocal()` (na fatia do excluir conta, `apagarGeladeiraLocal()` também deve remover `lb:geladeira-da-conta`; hoje só `sairDaConta()` faz isso. Não há bug no comportamento atual: a função já apaga `lb:geladeira` e `lb:geladeira-pendente`. A spec está em `docs/lb23-excluir-conta`, linha 110, que exige apagar as três chaves).

## Operação

- O Orchestrator decide e Devops executa conforme [[ADR-006-merge-por-agentes]] e [[ADR-023-dupla-verificacao-sem-o-codex]]. O agente Testes audita a entrega final.
- Usar banco de teste isolado por agente. Conferir servidores e processos ao vivo. Não reutilizar PIDs de anotações antigas. Ver [[runbook-de-incidentes]] e [[monitor-externo-health]].
- No Mac, o socket pode recusar acesso quando a sessão começa na raiz. O compositor do Maestri e respostas curtas em arquivos locais fora do Git funcionaram com os seis agentes. Registrar impedimentos e conferir o cartão correto antes de enviar.
- Manter o stash pessoal e `docs/.obsidian` intactos. Os detalhes históricos anteriores à retomada estão no Git, versão `55a11624`, e em [[2026-12-24]].
