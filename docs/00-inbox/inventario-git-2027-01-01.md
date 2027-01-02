---
tags: [inbox, git, handoff]
data: 2027-01-01
---

# GitHub e arquivos locais em 01/01/2027

Corte antes do registro desta passagem, 23h35–23h41 em Maceió. Volte a [[handoff]] para a ordem de trabalho. A lista é uma fotografia, não uma autorização para publicar ou limpar branches.

- [Repositório](https://github.com/DiegoLCirqueira/Leguel-Beer) · `main` em `55a11624c99e11ea06a4d7f42b99a60632870f13`. [PR #711](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/711) integrado em 29/12, [CI de main](https://github.com/DiegoLCirqueira/Leguel-Beer/actions/workflows/ci.yml?query=branch%3Amain) concluído com sucesso. 601 PRs consultados, 589 integrados, 12 fechados sem merge e **zero abertos**. Nenhuma evidência de deploy desses branches a partir do CI de main. O workflow roda para PR contra main e push em main.
- 33 branches no servidor, 262 locais, 155 worktrees, 4 stashes preservados. O checkout principal `lb-data-priv/Código` está em `08237150`, 227 commits atrás. Não usá-lo como base. Os nomes de pasta são relativos a `~/leguele/`.
- Comparação por `git ls-remote --heads origin`, `git worktree list`, `git status --porcelain -uall` e GitHub CLI (PR, checks, branches e issues). O cache de `origin/*` contém referências obsoletas. 222 pontas locais coincidem pelos oito primeiros caracteres com a cabeça de um PR integrado. Squash troca o SHA. Contar só com `git branch --no-merged` daria 255 e inflaria a fila.
- Falta de branch hoje não prova que nunca houve push. Um PR fechado sem merge também pode ter sido substituído. A lista abaixo mostra todos os remotos e depois todas as exceções locais sem branch remota e sem correspondência de ponta em PR integrado. Confirme SHAs completos e compare conteúdo antes de agir.

O anexo [[historico-prs-2027-01-01]] relaciona os 601 PRs com branch, SHA de origem, commit de integração e pasta de trabalho correspondente. Use-o para saber se uma branch antiga já foi incorporada por squash.

## O que entrou em main

| PRs | Resultado integrado |
| --- | --- |
| #662, #665, #668, #672, #679 | Acessibilidade e estados, linha do tempo, frete grátis, sugestões e Comprar novamente. Ver [[inventario-telas]]. |
| #682–690 | Categorias do Admin, busca no catálogo, documentação e cobertura E2E. |
| #691–696 | Exportar dados da conta, limite de requisições, E2E e mensagem 429. Exclusão automática continua pendente. |
| #697–701 | Documentação, E2E de pedidos, restrição do psql a banco local e cobertura de acesso indevido. Último PR de teste #700 em `64caadc1`. |
| #702–711 | Preparação dos agentes e handoff, README da API, contagens do Admin, adiamento de banners, material LB-43, regras de cupons, cookies e Segurança/Suporte. Entraram documentos. Verificar cada implementação separadamente. |

## Todas as referências remotas

O traço indica ausência com o mesmo nome ou sem worktree associado. As três branches antigas Web Admin fechadas em #509–511 têm versões locais integradas em #513–515. Não repetir os PRs pela divergência.

| Branch no GitHub | GitHub | Local | Pasta local | Evidência na ponta remota |
| --- | --- | --- | --- | --- |
| [chore/orchestrator-skill](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/chore/orchestrator-skill) | `91a3caa0` | — | — | [#115](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/115) integrado |
| [chore/papeis-banda](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/chore/papeis-banda) | `d006061d` | — | — | [#114](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/114) integrado |
| [chore/regra-merge-adr-006](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/chore/regra-merge-adr-006) | `e508af82` | — | — | [#117](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/117) integrado |
| [chore/setup-skills](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/chore/setup-skills) | `0b562144` | — | — | [#113](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/113) integrado |
| [docs/ci-ganho-a-pronto](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/docs/ci-ganho-a-pronto) | `76166f80` | `76166f80` | leguele-d12-ganho-a | [#632](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/632) integrado |
| [docs/followups-identidade-visual](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/docs/followups-identidade-visual) | `0211b481` | — | — | legado a conferir |
| [docs/inventario-telas-mvp-mais](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/docs/inventario-telas-mvp-mais) | `168610ec` | `168610ec` | — | sem PR nesse SHA |
| [docs/lb23-excluir-conta](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/docs/lb23-excluir-conta) | `f1d18470` | `f1d18470` | — | sem PR nesse SHA |
| [docs/lb26-login-social](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/docs/lb26-login-social) | `fb652d46` | `fb652d46` | — | sem PR nesse SHA |
| [docs/lb39-clube-chamada](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/docs/lb39-clube-chamada) | `3854227f` | `3854227f` | — | sem PR nesse SHA |
| [docs/privacidade-baixar-dados](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/docs/privacidade-baixar-dados) | `cfdd5a39` | `cfdd5a39` | — | sem PR nesse SHA |
| [feat/api-buckets-da-foto](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/api-buckets-da-foto) | `c3aeff43` | — | — | [#412](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/412) fechado sem merge |
| [feat/api-cupons](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/api-cupons) | `0777e907` | `0777e907` | leguele-d39-cupons | parcial + arquivos locais |
| [feat/api-descricao-notas-de-sabor](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/api-descricao-notas-de-sabor) | `ba7a88b3` | — | — | legado a conferir |
| [feat/api-ingredientes-e-harmonizacao](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/api-ingredientes-e-harmonizacao) | `37f62888` | `37f62888` | leguele-d35-abas-ficha | sem PR nesse SHA |
| [feat/api-numeros-do-admin](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/api-numeros-do-admin) | `7fac2db3` | `7fac2db3` | leguele-d38-numeros | sem PR nesse SHA |
| [feat/lb-25-perfil-api](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/lb-25-perfil-api) | `2bc2b87d` | — | — | [#152](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/152) fechado sem merge |
| [feat/web-abas-da-ficha](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-abas-da-ficha) | `4eb2e129` | `4eb2e129` | leguele-front-abas | sem PR nesse SHA |
| [feat/web-admin-cervejas](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-admin-cervejas) | `70c5160e` | `5045aded` | leguele-a3-admin-cervejas | [#511](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/511) fechado sem merge |
| [feat/web-admin-estoque](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-admin-estoque) | `7751f3f7` | `09c256e8` | leguele-a2-admin-estoque | [#510](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/510) fechado sem merge |
| [feat/web-admin-numeros](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-admin-numeros) | `76f79e98` | `76f79e98` | leguele-front-numeros | sem PR nesse SHA |
| [feat/web-admin-redesign](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-admin-redesign) | `26e18f1d` | `8f380e54` | leguele-t10-admin | [#509](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/509) fechado sem merge |
| [feat/web-avatar-da-conta](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-avatar-da-conta) | `960b25f1` | `960b25f1` | leguele-front-avatar | sem PR nesse SHA |
| [feat/web-aviso-de-cookies](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-aviso-de-cookies) | `f84982db` | `f84982db` | leguele-front-cookies | sem PR nesse SHA |
| [feat/web-banner-do-catalogo](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-banner-do-catalogo) | `5fd8b9f4` | `5fd8b9f4` | leguele-front-banner | sem PR nesse SHA |
| [feat/web-chamada-do-clube](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-chamada-do-clube) | `c88d53a5` | `c88d53a5` | leguele-front-clube | sem PR nesse SHA |
| [feat/web-geladeira-reflexos](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-geladeira-reflexos) | `27e94f4b` | — | — | legado a conferir |
| [feat/web-login-social](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-login-social) | `b7d0b91d` | `b7d0b91d` | leguele-front-login-social | sem PR nesse SHA |
| [feat/web-seguranca-e-suporte](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/feat/web-seguranca-e-suporte) | `21e1d245` | `ec06d4c5` | leguele-front-seguranca | faltam 2 commits |
| [fix/web-checkout-frete](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/fix/web-checkout-frete) | `a481ef17` | `a481ef17` | leguele-frete | [#483](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/483) fechado sem merge |
| [fix/web-privacidade-baixar-dados](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/fix/web-privacidade-baixar-dados) | `2efff17c` | `2efff17c` | leguele-front-privacidade | sem PR nesse SHA |
| [main](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/main) | `55a11624` | `08237150` | Código | #711 integrado |
| [test/api-limite-das-categorias-do-admin](https://github.com/DiegoLCirqueira/Leguel-Beer/tree/test/api-limite-das-categorias-do-admin) | `6a73257a` | `6a73257a` | leguele-d36-limite-categorias | sem PR nesse SHA |

## Exceções sem branch homônima no GitHub

| Branch local | Ponta antes da passagem | Pasta | Data do commit | Destino ou checagem |
| --- | --- | --- | --- | --- |
| `chore/ci-segredos` | `55a11624` | leguele-ci-segredos | 2026-12-29 | commit já em main |
| `ci/e2e-workers` | `cb3cfe8f` | leguele-d4-e2e-workers | 2026-12-24 | comparar antes de reaproveitar |
| `ci/pnpm-audit` | `01331461` | leguele-b4-audit-ci | 2026-12-15 | comparar antes de reaproveitar |
| `docs/daily-15-12-e-licoes` | `f13da34f` | — | 2026-12-15 | [#517](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/517) em outro SHA |
| `docs/retomada-30-12` | `120b80a7` | leguele-docs-30-12 | 2027-01-01 | base desta entrega |
| `docs/swagger-exemplos-geladeira` | `4122492a` | — | 2026-12-16 | comparar antes de reaproveitar |
| `docs/swagger-exemplos-pedidos` | `4122492a` | leguele-b8-qualidade-api | 2026-12-16 | comparar antes de reaproveitar |
| `docs/swagger-exemplos-perfil-enderecos` | `dcb2e028` | — | 2026-12-16 | comparar antes de reaproveitar |
| `feat/api-exportar-dados-da-conta` | `3a34ea6f` | — | 2026-12-27 | [#691](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/691) em outro SHA |
| `feat/web-admin-cupons` | `55a11624` | leguele-front-admin-cupons | 2026-12-29 | base em main, UI fora dos commits |
| `feat/web-banner-da-home` | `b4f64f02` | leguele-front-banner-home | 2026-12-27 | alternativa, ver item 49 |
| `feat/web-finalizar-pedido` | `632a8fd6` | — | 2026-12-04 | [#478](https://github.com/DiegoLCirqueira/Leguel-Beer/pull/478) em outro SHA |
| `fix/api-mensagens-de-validacao` | `89ffcbe7` | — | 2026-12-16 | comparar antes de reaproveitar |
| `fix/api-prazos-do-pool-e-do-jwks` | `a062e810` | leguele-d15-pool-jwks | 2026-12-26 | comparar antes de reaproveitar |
| `fix/web-fidelidade-design` | `3d6812a5` | — | 2026-12-15 | commit já em main |
| `preview/verificacao-diego` | `84b70607` | leguele-preview | 2026-12-14 | comparar antes de reaproveitar |
| `refactor/components-ui-g2` | `57380071` | leguele-g2 | 2026-12-14 | comparar antes de reaproveitar |
| `test/web-verifica-cep` | `fddb80cd` | leguele-f-fidelidade | 2026-12-16 | commit já em main |
| `wip/lb-fe-d` | `632a8fd6` | lb-fe-d | 2026-12-04 | commit já em main |
| `wip/leguele-fup3` | `697046d5` | leguele-fup3 | 2026-12-14 | comparar antes de reaproveitar |

## Arquivos fora dos commits

Inventário anterior a esta atualização. `M` indica edição e `?` indica arquivo novo. Conferir também `git ls-files --others --exclude-standard` antes de mover qualquer trabalho. Arquivos ignorados, segredos e configurações pessoais não fazem parte da entrega.

- **leguele-d39-cupons** · 10. M `apps/api/src/modules/admin/admin.module.ts` e `packages/shared/src/index.ts`. Novos em `apps/api/src/modules/admin/`, `application/admin-coupons.ts` e teste, `domain/coupon-repository.ts`, `infrastructure/prisma-coupon-repository.ts`, `presentation/admin-coupons.controller.ts` e teste. Novos `packages/shared/src/admin/coupon.ts` e `coupon.test.ts`.
- **leguele-front-admin-cupons** · 5. Em `apps/web/src/`, M `app/admin/page.tsx` e `lib/admin/reais.ts`. Novos `app/admin/cupons/page.tsx`, `components/admin/cupons-do-admin.tsx` e `lib/admin/cupons-simulados.ts`.
- **leguele-front-banner-home** · 5. M `apps/web/src/components/home/banner-da-home.tsx` e specs `banner-da-home.md`, `destaques-home.md` e `home-topo.md`. Novo `apps/web/public/home/banner-catalogo-desktop.webp`. Não confundir com a versão de catálogo enviada à branch.
- **leguele-d35-abas-ficha** · 2 notas locais em `docs/00-inbox/`, `pr-lb43-api.md` e `verificacoes-lb23-lb26-cupons.md`. Esta última é investigação histórica com esboço de SQL, nunca usá-la para migrar.
- **leguele-docs-30-12** · duas edições anteriores em [[decisoes-pendentes-do-diego]] e [[instrucoes-codex]] e a nova [[fila-priorizada-telas-2026-12-31]]. Incorporadas à passagem junto das notas de [[2027-01-01]]. Ver `git log origin/main..HEAD` para o SHA final.
- **leguele-b8-qualidade-api** · M `apps/api/src/swagger/catalogo-de-exemplos.ts` e novo `apps/api/src/modules/order/presentation/swagger-examples.ts`. **leguele-f-meta** · novo `apps/web/e2e/zz-captura.spec.ts`. **lb-fe-d** · novo `varredura.mjs`. São resíduos ou trabalhos antigos a inspecionar, sem ordem de publicação.
- **Código** · configurações pessoais do Obsidian, duas capturas da Geladeira e três notas locais sobre Docker, melhorias visuais e otimização de tokens. Preservar. Não incluir em PR.

## Backlog do GitHub

As 70 [issues abertas](https://github.com/DiegoLCirqueira/Leguel-Beer/issues?q=is%3Aissue+is%3Aopen) incluem entregas que já aparecem na main. Conferir o critério de aceite, a spec e o PR antes de reconciliar. A ordem de implementação está em [[handoff]]. O Notion guarda também o pós-MVP. Não inferir prioridade pela numeração.

| Issue | Marco | Registro no GitHub |
| --- | --- | --- |
| [#111](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/111) | MVP+ | [LB-71] Abrir conversa no WhatsApp a partir do pedido |
| [#110](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/110) | MVP+ | [LB-70] Comprar novamente um pedido anterior |
| [#109](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/109) | MVP+ | [LB-68] Exibir detalhe do pedido com linha do tempo de status |
| [#108](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/108) | MVP | [LB-67] Listar histórico de pedidos do cliente |
| [#107](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/107) | MVP | [Épico] Pedidos acompanháveis do início ao fim |
| [#106](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/106) | MVP+ | [LB-84] Gerar relatório mensal exportável para planilha |
| [#105](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/105) | MVP+ | [LB-83] Notificar o admin no WhatsApp a cada pedido pago |
| [#104](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/104) | MVP+ | [LB-82] Pesquisar envio gratuito de notificação por WhatsApp |
| [#103](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/103) | MVP | [LB-81] Enviar e-mails transacionais do pedido |
| [#102](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/102) | MVP | [Épico] Avisos e relatório mensal automáticos |
| [#101](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/101) | MVP+ | [LB-23] Permitir exportar e excluir os dados da conta |
| [#99](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/99) | MVP+ | [LB-21] Implementar banner de consentimento de cookies |
| [#98](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/98) | MVP | [LB-20] Bloquear compra para menores pela data de nascimento |
| [#96](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/96) | MVP | [Épico] Acesso responsável e dados protegidos |
| [#95](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/95) | MVP+ | [LB-116] Criar dados de demonstração e conta de teste para recrutadores |
| [#94](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/94) | MVP+ | [LB-115] Preparar README de portfólio com prints, GIF e decisões |
| [#93](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/93) | MVP+ | [LB-114] Monitorar erros em produção com Sentry |
| [#92](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/92) | MVP+ | [LB-113] Auditar acessibilidade das telas principais |
| [#91](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/91) | MVP | [LB-112] Cobrir o fluxo de compra completo com testes E2E |
| [#90](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/90) | MVP | [LB-111] Revisar autorização, validação e acesso ao banco |
| [#89](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/89) | MVP | [Épico] Qualidade comprovada e portfólio publicado |
| [#88](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/88) | MVP+ | [LB-46] Compartilhar cerveja com Web Share e preview Open Graph |
| [#87](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/87) | MVP+ | [LB-45] Sugerir cervejas do mesmo estilo |
| [#86](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/86) | MVP+ | [LB-44] Exibir quanto falta para o frete grátis |
| [#85](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/85) | MVP+ | [LB-43] Implementar abas de descrição, ingredientes, harmonização e avaliações |
| [#81](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/81) | MVP | [Épico] Página de produto que convence |
| [#80](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/80) | MVP+ | [LB-80] Gerenciar cupons de desconto no admin |
| [#79](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/79) | MVP+ | [LB-79] Gerenciar banners da home no admin |
| [#78](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/78) | MVP+ | [LB-78] Exibir dashboard de vendas no admin |
| [#77](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/77) | MVP | [LB-77] Configurar regras de entrega no admin |
| [#76](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/76) | MVP | [LB-76] Gerenciar pedidos e alterar status no admin |
| [#75](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/75) | MVP | [LB-75] Controlar estoque com alerta de estoque baixo |
| [#74](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/74) | MVP+ | [LB-74] Gerenciar categorias de cerveja no admin |
| [#73](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/73) | MVP | [LB-73] Cadastrar e editar cervejas com fotos no admin |
| [#72](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/72) | MVP | [LB-72] Criar layout do painel admin protegido por papel |
| [#71](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/71) | MVP | [Épico] Painel admin para operar a loja sozinho |
| [#70](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/70) | MVP+ | [LB-18] Criar páginas de erro 404/500 e estados vazios |
| [#69](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/69) | MVP+ | [LB-17] Otimizar fundo de folhagem para mobile |
| [#68](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/68) | MVP+ | [LB-16] Exportar logo, favicon e ícones do PWA |
| [#62](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/62) | MVP | [Épico] Identidade visual consistente em todo o site |
| [#60](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/60) | MVP+ | [LB-53] Aplicar cupom de desconto na geladeira |
| [#55](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/55) | MVP+ | [LB-48] Mesclar geladeira do convidado ao fazer login |
| [#53](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/53) | MVP | [Épico] Geladeira fluida e confiável |
| [#51](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/51) | MVP+ | [LB-65] Estimar tempo de entrega com preparo e deslocamento |
| [#50](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/50) | MVP | [LB-64] Restringir a entrega a até 25 km da cervejaria |
| [#49](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/49) | MVP | [LB-63] Calcular frete por distância até a cervejaria |
| [#47](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/47) | MVP | [Épico] Entrega local calculada por distância |
| [#45](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/45) | MVP | [LB-30] Implementar gestão de endereços com busca por CEP |
| [#44](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/44) | MVP | [LB-29] Implementar edição de perfil com telefone e data de nascimento |
| [#41](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/41) | MVP+ | [LB-26] Implementar login social com Google e Facebook |
| [#38](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/38) | MVP | [Épico] Conta do cliente sem atrito |
| [#37](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/37) | MVP | [LB-61] Exibir tela de pedido confirmado |
| [#34](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/34) | MVP | [LB-58] Pagar com cartão em até 12x com juros a partir da 3ª parcela |
| [#33](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/33) | MVP | [LB-57] Pagar com Pix com QR Code e validade de 30 minutos |
| [#31](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/31) | MVP | [LB-55] Montar checkout em etapas no celular |
| [#29](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/29) | MVP | [Épico] Checkout com Pix e cartão confiável |
| [#28](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/28) | MVP+ | [LB-39] Exibir chamada do Clube do Leguelé na home |
| [#26](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/26) | MVP+ | [LB-37] Implementar busca por nome, estilo e ingrediente |
| [#21](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/21) | MVP+ | [LB-32] Exibir banner rotativo de destaques na home |
| [#20](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/20) | MVP | [Épico] Catálogo fácil de explorar |
| [#19](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/19) | MVP+ | [LB-10] Documentar setup e arquitetura no README |
| [#18](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/18) | MVP+ | [LB-9] Validar variáveis de ambiente com Zod |
| [#17](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/17) | MVP | [LB-8] Configurar deploy na Vercel com preview por PR |
| [#16](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/16) | MVP | [LB-7] Criar pipeline de CI no GitHub Actions |
| [#15](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/15) | MVP | [LB-6] Configurar Playwright com playwright-bdd e cenário de fumaça |
| [#14](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/14) | MVP | [LB-5] Configurar Vitest, Testing Library e MSW |
| [#11](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/11) | MVP | [LB-2] Configurar padrões de código com ESLint, Prettier, Husky e Commitlint |
| [#9](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/9) | MVP | [Épico] Base técnica pronta para evoluir com segurança |
| [#8](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/8) | MVP | [LB-122] Publicar a API em produção com deploy automático |
| [#2](https://github.com/DiegoLCirqueira/Leguel-Beer/issues/2) | MVP | [Épico] Back-end em camadas pronto para crescer |
