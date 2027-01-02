---
tags: [inbox, andamento, handoff]
criado: 2026-12-31
atualizado: 2027-01-01
---

# Fila de telas · evidência e próximos passos

**Pausa de 01/01.** [[handoff]] define a ordem. [[inventario-git-2027-01-01]] identifica os arquivos fora do Git, as pastas em `~/leguele/` e os links remotos. Os testes abaixo são resultados registrados pelos responsáveis em sessões anteriores. Nenhuma suíte foi reexecutada nesta passagem. Distinguir revisão estática, navegador com dados fictícios, CI do SHA e confirmação de Diego. Falta de evidência continua pendência.

## 1 · LB-32 · banner do catálogo

- Entrega selecionada na decisão 49, topo de `/catalogo` em `leguele-front-banner`, `5fd8b9f4`. Preservar a home sem rolagem inicial. Reviewer e Back aprovaram independentemente em 30/12 às 23h18. Há registro de 496 testes shared e 1.651 web, tipos, lint, formatação, diff, acessibilidade estática e simulação de merge sem conflito com `55a11624`. Confirmar recorte e legibilidade em celular real ou emulação, foco, destino e carregamento. Revalidar contra a base atual.
- Uma rodada separada da API em 30/12 registrou 678 passando, 77 falhas e 14 pulados com bloqueio de socket (EPERM). Repetir em ambiente autorizado antes de afirmar que a suíte passou.
- **Experimento independente** em `leguele-front-banner-home`, `b4f64f02` e cinco arquivos locais, inclusive `banner-catalogo-desktop.webp`. Link estático para `/catalogo`, `picture` de 4:5 no celular e 5:2 a partir de 768 px. Caso retomado, conferir 360 px, transição em 768 px, arquivo efetivamente baixado, clique, teclado e os três cenários E2E afetados em `home-destaques` e `loja-layout`. Confirmar escolha antes de integrá-lo. Em 31/12 a porta 3002 aceitava TCP sem resposta HTTP, com falhas TypeScript/Zod no shared e Node 26.15.1 incompatível. Preservar mudanças, usar a versão do projeto e verificar a compilação do shared antes de reinstalar qualquer coisa.

## 2 · Conta e avatar

- `leguele-front-avatar` em `960b25f1`, já no GitHub. Lúpulo de cartola em WebP transparente 166×240, desenho de cerca de 44×64 em círculo de 80 px com borda de 2 px. Conferir espaço do skeleton, alinhamento e quebra da saudação com nome longo.
- No estado anterior `8d87c035`, a mutação com nome de arquivo antigo falhou como esperado e houve 1.647 testes web verdes. A asserção reforçada já avançou para o novo histórico. Ver `docs/05-diario/2027-01-01-avatar-conta.md` na branch do avatar. Com Node 22.23.4 isolado há registro de 20/20, tipos e diff. Chromium em 320, 360, 430 e 1440 px redirecionou `/conta` para `/entrar`. Isso só confirma a proteção da rota.
- Usar sessão autorizada de conta fictícia, verificar imagem, saudação, overflow e deslocamento de layout (CLS). Renovar Reviewer e revisão cruzada. Após PR, reconciliar `docs/inventario-telas-mvp-mais` em `168610ec` com [[inventario-telas]].

## 3 · LB-74 · categorias do Admin

`test/api-limite-das-categorias-do-admin` em `6a73257a`. Histórico de teste vermelho em `6a483c8e`. Confirmar em banco de teste exclusivo que a cota de escrita é por conta, leituras não a consomem e outra conta não herda o bloqueio. Conferir isolamento, mutação, gates e CI.

## 4 e 5 · LB-43 · ingredientes e harmonização

- API `37f62888` antes da web `4eb2e129`. A nota local `leguele-d35-abas-ficha/docs/00-inbox/pr-lb43-api.md` registra 532 de integração, 769 API, 502 shared e 1.626 web, tipos, lint com aviso e formatação. Confirmar escopo e SHA antes de reutilizar. Não executar o SQL de rascunhos locais.
- **Antes do merge da API** o DevOps precisa confirmar estado, backup e aplicar somente a migration aditiva `20261227120000_beers_ingredients_pairing`, duas colunas anuláveis, conforme [[roteiro-migration-lb43]]. Há autorização específica prévia. Falta evidência da execução. Não misturar Cupons.
- A web foi construída sobre a API. Após squash remover da comparação os commits já incorporados, conferir diff só da web, refazer testes e as duas revisões da nova ponta. Abas da ficha pertencem a LB-43. Avaliações ficam fora desta entrega.
- [[textos-ingredientes-harmonizacao]] reúne material de 16 cervejas. Ainda faltam confirmar 15 harmonizações e ingredientes de Carnaval, Maceió IPA, Kölsch e Comendador. Resolver cítrico ou floral da Pajuçara Amber Ale e se café na Barra Nova é ingrediente ou nota sensorial. Não inventar composição.

## 6 e 7 · LB-78 · números do Admin

API `7fac2db3` seguida da web `76f79e98`. Atalho a partir do Resumo para `/admin/numeros`. Só contagens, sem faturamento nem relatório financeiro. Conferir acesso restrito, estados da consulta e números com dados conhecidos. Mesmo cuidado com a base empilhada de LB-43 após o squash.

## 8 a 11 · privacidade, cookies, Clube e segurança

- **Privacidade** `2efff17c`. A exportação já entrou pelo #692. Alinhar o texto e as chaves de cookies com o que existe, manter exclusão manual por e-mail. Conferir decisão 59 sobre versão de 27/12, contas antigas e ausência de novo aceite. Mudança legal cabe a Diego.
- **Cookies** `f84982db`. Aviso informativo na verificação de idade, sem banner de consentimento. Verificar links, foco e altura disponível.
- **Clube** `c88d53a5`. Apenas “Em breve” com altura **visível** de pelo menos 880 px. Em 390×844 há cerca de 3 px livres e a home deve caber sem rolar. Conferir 412×915 com barras do navegador, limiar 879/880 e efeito da integração com Abas em `ui/index.ts` e `/dev/tokens`. Sem adesão ao Clube.
- **Segurança e Suporte**. O Reviewer pediu corrigir o formulário que podia enviar a senha pela URL sem JavaScript. GitHub `21e1d245`, vermelho local `b004ccbb`, correção `ec06d4c5` com POST explícito. Relato de 9 testes focados, mutação para GET ao retirar o método e 1.683 testes web. Verificar fallback sem JS com dados sintéticos. Renovar ambas as revisões e conferir os dois commits antes de enviar. Não introduzir canal de suporte novo.

## LB-53 e LB-80 · Cupons, trabalho parcial

**API** em `leguele-d39-cupons`. Seis commits da linha de trabalho até `0777e907` já enviados, com cálculo, migration e teste de esquema. Houve 509 testes shared, validação Prisma, tipos e lint com aviso preexistente em `auditoria-de-logs.test.ts:41`. `order-coupon-schema.integration.test.ts` não iniciou por EPERM. Os dez arquivos adicionais de contrato shared, controller, aplicação, repositório e testes do Admin estão só no disco. Ler inclusive os novos, revisar e testar com banco isolado. Não presumir cobertura dos endpoints pelo relatório anterior.

**Admin** em `leguele-front-admin-cupons`. Cinco arquivos sem commit sobre `55a11624`. Briefing em `~/leguele/briefing-admin-cupons.md`. UI com dados simulados, guard preservado, link no fim do Resumo sem aba nova, cartões verde-escuro e destaque lima. Lista, carregamento, vazio, falha e nova tentativa, criação, validação, salvamento, sucesso e alternância pendente/com erro. Sem busca, edição ou exclusão. Falta confrontar com a arte, testar e conectar ao contrato real.

1. Conferir `GET` e `POST /admin/cupons` e `PATCH /admin/cupons/:id/ativacao` com `{ ativo }`. Criação estrita sem enviar `ativo`, cupom começa ativo e com uso zero. `ativo` é a escolha do Admin. `situacao` pode continuar expirada ou esgotada mesmo ao religar. O briefing v1 propunha omitir a ação nessas situações. Conferir a referência aprovada e registrar a opção final antes da integração.
2. Cobrir edição de 01/01 em `lib/admin/reais.ts`. `1.234` deve resultar em 123400 centavos. Na conversão anterior, `1.234` podia virar 334 centavos. Testar também `3,34`, `24.90`, `R$ 1.234,50` e todos os consumidores do conversor. Validar inteiros positivos de 32 bits, datas reais, percentual até 90 e mínimo superior ao desconto fixo. Essas mudanças não têm relatório de testes.
3. Conferir foco no switch enquanto aguarda, `aria-disabled` com bloqueio efetivo, `aria-busy`, `aria-checked` conforme `ativo` e retorno por `role=status`. Testar clique repetido, teclado, falha e recuperação.
4. **Checkout previsto em [[cupons]]**. Prévia `POST /me/cupom` e código opcional em `/me/pedidos`. Revalidar na transação, inclusive concorrência pelo último uso, uma utilização por conta, devolução ao cancelar, validade em Maceió, frete calculado antes do desconto, conflito 409, exportação v2 e pedidos antigos com desconto zero. Sem serviço pago ou cupom de frete.
5. **Produção bloqueada**. A migration substitui `orders_amounts_check` com DROP e ADD. Exige aprovação própria, backup e plano de implantação. Não criar o primeiro cupom antes de API e site novos disponíveis. Após o primeiro pedido com desconto, corrigir para a frente. Repor a restrição antiga pode invalidar dados.

## LB-26 · login social

- Spec em `docs/lb26-login-social`, `fb652d46`, `docs/02-features/login-social.md`. Web enviada em `b7d0b91d`, vermelho `290e98db`. Há componentes e testes de interface. Provedores, OAuth e mudanças de modelo ainda não foram ativados.
- Reviewer aprovou com ressalva documental, 58/58 em nove arquivos, tipos e diff. Conferiu foco depois de renderizar erros, aceite obrigatório, reset em `pageshow.persisted` e ausência de divisor sem `googleHref`. Ainda faltam revisão cruzada, CI e verificação visual. Cobrir `/entrar`, `/criar-conta`, completar cadastro e Segurança sem senha com fixtures. Validar teclado, refluxo, estados de erro, 390×844 e 1280×800 e axe com `e2e/support/axe.ts`.
- **Errata do diário da branch** `docs/05-diario/2027-01-01-lb26-ui.md`. O `defineConfig` do Playwright instalado concatena os servidores de `apps/web/playwright.config.ts` e `e2e/support/playwright.acesso.config.ts`. A URL do teste é 3001, mas a configuração também inclui 3000 e 3333. O `globalSetup` herdado pode espelhar `auth.users` em CI. Conferir isolamento e processos antes de rodar. Não assumir que o avatar em 3001 serve login social.
- Ocultar provedor sem configuração. Recomendação de Google primeiro, Facebook depois, sujeitos às contas externas. O servidor deve informar `temSenha`. A lista de provedores não comprova senha. Ocultar “Senha atual” quando aplicável, completar nascimento e aceites de Termos e Privacidade.

## LB-23 · exclusão de conta

Exportação entregue. Especificação de exclusão em `docs/lb23-excluir-conta`, `f1d18470`, `docs/02-features/excluir-conta.md`. Manter solicitação por e-mail e flag desligada. Proposta de exigir autenticação por credencial há até cinco minutos pelo `amr`, sem confiar no `iat` renovado. Impedir Admin. Verificar permissões e alcance de pedidos próprios, perfil e Auth antes de qualquer ativação. Não devolver uso de cupom por exclusão. Na futura fatia, `apagarGeladeiraLocal()` precisa remover `lb:geladeira-da-conta` além de `lb:geladeira` e `lb:geladeira-pendente`. Hoje `sairDaConta()` cobre a terceira chave.

## LB-79 · banners do Admin e documentos paralelos

Adiado no #705. A proposta no chat Projeto Leguelé Beer tem 852×1846 (proporção 390×844), um cartão Catálogo, artes 1080×1350 e 1672×941, “Configurar banner” e “Voltar ao Resumo”. Corrigir `/aatalogo` para `/catalogo` e usar miniatura real na próxima avaliação de Diego. Sem decisão de retomada, upload, Storage ou alteração de marca.

Conferir também `docs/lb39-clube-chamada` em `3854227f` e `docs/privacidade-baixar-dados` em `cfdd5a39`. Comparar cópias das specs com a main antes de abrir PR duplicado. Ver [[decisoes-pendentes-do-diego]] para assuntos que dependem do responsável.
