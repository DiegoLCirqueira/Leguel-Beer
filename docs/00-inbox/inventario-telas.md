---
tipo: inventario
atualizado: 2026-12-27
tags:
  - inbox
---

# Inventário completo de telas (Spec, 16/12/2026)

> [!note] Conferido em 24/12
> Desde 16/12 a `main` não ganhou tela nova nem mudou estado de tela. Entraram: testes (E2E de foco visível, rotas protegidas), o keep-alive do cron, dependências da API, ajuste de imagem nas boas-vindas, as 5 capturas do README e, em `fab8ca63` (#611), o **texto legal** em Termos (item 3) e Privacidade (item 1), com a data de nascimento e a versão de aceite 2026-12-15; o #612 (`48061b2d`) trouxe o roteiro de exclusão de conta por e-mail e o item de apagar dados ao encerrar. As telas /termos e /privacidade seguem **Feitas** (moldura); só o texto mudou. "Excluir minha conta" continua **sem tela**: o direito é atendido por e-mail ([[auditoria-lgpd]]).

Ordem do Diego: o trabalho só para quando **todas** as telas estiverem feitas, e então ele as verifica. Este inventário cruza as seis fontes e diz, para cada tela ou estado, se está **Feita** (com PR), **Substituída** por decisão, **Fora do MVP** ou **FALTA**. Base: `origin/main` `5c739f22`. Atualizada no fim do ciclo, com a `main` em `5515ff7b`.

Fontes: (1) nota do canvas "lista-sequencial-do-redesign"; (2) "Páginas do projeto"; (3) "Telas sem design" (telas 16 a 30 do Figma e os estados 🔴); (4) `Imagens/design correto` (26 PNG) e `Imagens/figma/telas` (35 PNG); (5) [[lista-telas-redesign]] e [[checklist-specs-vs-design]]; (6) as rotas de `apps/web/src/app` e a `main`. Estados de erro, vazio e carregando seguem [[erros-e-vazios]].

## Resumo: o que FALTA (atualizado em 27/12)

**Telas do MVP: completas desde 16/12. Telas do MVP+: não.** Ainda faltam no código excluir a conta, Segurança e Suporte, as abas da ficha, cupons, cookies, login social, a chamada do Clube, os números do admin e o banner do catálogo (seção 0). Fora isso, restam:

| # | O que falta | Situação | Dono |
| --- | --- | --- | --- |
| 1 | **Conferência visual** de todas as telas | Fica com o Diego: ordem dele, "só aí ele verifica as telas" | Diego |
| 2 | ~~Chapéu de lúpulo no avatar da Conta~~ | **Feito** em 27/12 com a arte do lúpulo de cartola ([[decisoes-pendentes-conta-enderecos]], ponto 7); falta só o Diego conferir | n/a |
| 3 | **Origem do frete preenchida** em `/admin/entrega` | Não é tela nova: dado a preencher; sem ele o frete de produção não cota. Liberado pelo Diego em 27/12; gravar em produção segue por ordem do Orchestrator | Banda |

**Fechado desde a primeira versão desta nota:** páginas 404, 500 e erro global (#541, `da14ab44`); esqueletos de carregamento de Meus pedidos, Detalhe do pedido e Endereços (#528, `3847d07e`) e de Conta, Dados pessoais, Endereços e Pedido confirmado (`c8f84051`). **Sem `loading.tsx` por decisão técnica:** a **Geladeira** mantém o esqueleto próprio, com a proporção da moldura (o genérico quebrava o E2E `geladeira-tela`), e o **Checkout** fica sem `loading.tsx` porque o streaming duplicava o conteúdo e quebrava o E2E de pagamento.

Nenhuma outra tela do **MVP** falta. Telas de **erro de pagamento** (recusado, erro do gateway, Pix expirado) **não valem** depois do [[ADR-024-fluxo-direto-a-pagamento-confirmado]]: não há cobrança nem gateway.

## 0. Telas e estados MVP+: feitos, faltando e fora (atualizado em 27/12)

> [!note] Como ler
> O Diego quer **todas** as telas feitas, incluindo o milestone MVP+. A tabela diz o que já está na `main` (com PR), o que falta e o que ficou de fora. Conferida contra a `main` em `0b481c22`. O estado das issues no GitHub **não foi conferido**; os pontos vêm do [[mvp-corte]].
>
> **Liberação do Diego (27/12):** LB-43, cupons, excluir conta, cookies, login social, avatar e origem do frete passam a ser da banda. **Fora do escopo:** offline, desktop, favoritos, Mix & Match e avaliações. Segredo, conta em console externo, texto legal e migration em produção continuam exigindo o Diego (CLAUDE.md, itens 4 a 7).

| Item | Card (pts) | Situação em 27/12 | O que falta |
| --- | --- | --- | --- |
| Sugestões do mesmo estilo | LB-45 (2) | **Feito** (#672, `538a6d18`) | nada |
| Quanto falta para o frete grátis | LB-44 (2) | **Feito** (#668, `23dc7df3`) | nada |
| Comprar novamente | LB-70 (2) | **Feito** (#679, `1c34cf15`; [[comprar-novamente]]) | nada |
| Linha do tempo do pedido | LB-68 (3) | **Feita** ([[acompanhar-pedido]]; ajuste no #665) | nada |
| Categorias no admin | LB-74 (2) | **Feito**: API (#682, `62acd2b0`) e tela `/admin/categorias` (#685, `783bf00d`; [[admin]]) | nada |
| Busca no catálogo | LB-37 (5) | **Feito**: API (#683, `cea2e1b0`) e site (#687, `41d13209`; [[busca-no-catalogo]]) | nada; textos vetáveis |
| Exportar os dados da conta | LB-23 (parte) | **Feito**: API (#691, `6342ec2a`) e site (#692, `25db030f`; [[exportar-dados-da-conta]]) | nada |
| Excluir a conta | LB-23 (parte) | **Falta. Liberado em 27/12** | Spec, API e tela; o texto legal muda e é do Diego |
| Abas Ingredientes e Harmonização | LB-43 (3) | **Falta. Liberado em 27/12**; a API está em branch, fora da `main` | Textos das 16 cervejas, migration em produção (Diego) e abas no site. **Sem** a aba Avaliações |
| Cupons (usar e gerenciar) | LB-53 (3) e LB-80 (3) | **Faltam. Liberados em 27/12** | Spec, migration em produção (Diego), API e telas |
| Cookies | LB-21 (3) | **Falta. Liberado em 27/12** | Parecer mínimo: só há cookies necessários |
| Login com Google e Facebook | LB-26 (3) | **Falta. Liberado em 27/12** | Spec e código; as contas e os segredos nos consoles são do Diego |
| Segurança (trocar a senha com a sessão aberta) e Suporte (e-mail de contato) | sem card | **Faltam**; pedidos pelo Orchestrator em 27/12 | Só site, sem canal novo |
| Chamada do Clube na home | LB-39 (1) | **Falta**; opção "Em breve" neutra, sem link ([[clube-chamada-da-home]]) | Componente na home |
| Pedidos em números no admin | LB-78 (5) | **Falta**; só contagens, sem faturamento | API e tela |
| Banner do catálogo | LB-32 (3) | **Falta na `main`**; o Front tem uma branch em andamento ([[banner-da-home]]) | Só o banner do catálogo; os do Clube e do Mix & Match anunciam o que não existe |
| Banners no admin | LB-79 (3) | **Adiado** (Orchestrator, 27/12) | Só volta com dois ou mais banners publicáveis |
| Página offline (PWA) | sem card | **Fora** (Diego, 27/12) | n/a |
| Desktop dedicado | sem card | **Fora** (Diego, 27/12) | n/a |
| Várias fotos por cerveja | sem card | **Fora**: fica 1 foto (decisão já tomada) | n/a |
| Favoritos, Mix & Match e Avaliações | E18 e E15 | **Fora** (Diego, 27/12) | n/a |

### Ordem do que falta

1. **Sem depender do Diego para começar:** LB-39 (Clube "Em breve"), LB-78 (contagens), LB-32 (banner do catálogo), LB-21 (cookies), Segurança e Suporte.
2. **Código nosso, com um passo do Diego em produção:** LB-43 e cupons (migration) e excluir a conta (texto legal).
3. **Começa pelo Diego:** LB-26 (contas nos consoles do Google e da Meta).

Também passaram a ser nossos em 27/12 o **avatar com o chapéu de lúpulo** (feito) e a **origem do frete** (ver o Resumo acima).

## 1. Lista sequencial do redesign (canvas e `lista-telas-redesign`)

| # | Tela | Rota | Situação | PR ou decisão |
| --- | --- | --- | --- | --- |
| 0 | Fundação (3 abas em pílula, cabeçalho) | `(loja)` | Feita | #418, #464 |
| 1 | Geladeira e Resumo | `/geladeira` | Feita | #432, #448, #452, #471, #473; laço do frete no #507 |
| 2 | Início | `/` | Feita | #444, #466, #490 (herói), perf 408ae96d |
| 3 | Produto | `/catalogo/[slug]` | Feita | #474, #479 |
| 4 | Finalizar pedido (1 página) | `/checkout` | Feita | #478; `/checkout/pagamento` só redireciona |
| 5 | Catálogo | `/catalogo` | Feita | #481 |
| 6 | Criar conta | `/criar-conta` | Feita | #454, #491 |
| 7 | Maioridade (e Acesso negado) | `/maioridade` | Feita | PRs das telas de 15/12 |
| 8 | Conta (rica) | `/conta` | Feita | avatar com a arte do lúpulo de cartola |
| 9 | Meus endereços | `/conta/enderecos` | Feita | + editar e principal no #538 |
| 10 | Novo endereço | `/conta/enderecos/novo` | Feita | #538 acrescenta `/[id]/editar` |
| 11 | Recuperar e Nova senha | `/recuperar-senha`, `/nova-senha` | Feita | PRs das telas de 15/12 |
| 12 | Boas-vindas e Confirmar e-mail | `/boas-vindas`, `/auth/confirmar` | Feita | Boas-vindas e Entrar não mudam |
| 13 | Entregas | `/entregas` | Feita | só a moldura |
| 14 | Termos e Privacidade | `/termos`, `/privacidade` | Feita | moldura; frase do ViaCEP no #520 |
| 15 | Admin | `/admin/*` | Feita | Painel #513 e #523, Estoque #514, Produtos #515, Pedidos #516, Resumo com listas #537, Entrega #519 e #521, **Categorias** (`/admin/categorias`) #682 e #685; barra do topo como `header` (#626); mensagem de 429 nas ações do admin (#627) |
| - | Login | `/entrar` | Feita, não muda | |
| F2 | Resumo da Geladeira | `/geladeira` | Feita | #473 |
| F2 | Pagamento (visual com aviso) | seção do checkout | **Substituída** | [[ADR-024-fluxo-direto-a-pagamento-confirmado]] |
| F2 | Pedido confirmado | `/pedido/[id]/confirmado` | Feita | #476 ("Pagamento confirmado") |
| F2 | Meus pedidos | `/conta/pedidos` | Feita | PRs de 15/12 |
| F2 | Detalhe do pedido | `/conta/pedidos/[id]` | Feita | PRs de 15/12 |

## 2. "Páginas do projeto" (canvas, 27/11: **nota desatualizada**)

| Item da nota | Situação hoje |
| --- | --- |
| Entrada e conta (Maioridade, Entrar, Confirmar, Recuperar, Conta) e Criar conta | Feitas (ver acima) |
| Páginas legais (Termos, Privacidade, Entregas) | Feitas |
| Início, Catálogo, Produto, Geladeira | Feitas |
| Checkout: Entrega e Pagamento (Pix visual) | **Substituídas** pela página única |
| 🔴 Checkout: Revisão e criar pedido | **Substituída**: "Finalizar pedido" cria o pedido (ADR-024); não há tela de Revisão |
| 🔴 Pedido confirmado | Feita (#476) |
| Meus endereços | Feita |
| 🔴 Perfil (editar telefone e nascimento, LB-29) | Feita: Dados pessoais #539 |
| 🔴 Meus pedidos e Acompanhar pedido | Feitas |
| 🔴 Admin: Layout, Produtos, Estoque, Pedidos e Regras de entrega | Feitas (#513 a #516, #519, #521) |
| Infra: Vercel, API serverless, Supabase de produção | Fora do escopo de telas; em produção desde 14/12 |
| Busca (LB-37) | **Feita** (#683 e #687) |
| Depois do MVP: Clube (planos e assinatura), Favoritos, desktop, mapas reais, e-mail com provedor | **Fora** |

## 3. "Telas sem design": telas 16 a 30 do Figma e estados 🔴

| Tela ou estado | Situação |
| --- | --- |
| 16 Catálogo | Feita (#481) |
| 17 Pagamento com cartão | **Substituída** (ADR-024) |
| 18 Pagamento Pix | **Substituída** (ADR-024) |
| 19 Dados pessoais | Feita (#539) |
| 20 Meus endereços | Feita |
| 21 a 23 Admin (Área, Cerveja, Painel) | Feitas |
| 24 Resumo da Geladeira | Feita (#473) |
| 25 Catálogo sem resultado | Feita (estado do catálogo; `catalogo-conteudo`) |
| 26 Card esgotado | Feita (selo "Esgotado" nos cards) |
| 27 Início sem destaques | **Não vale** como mensagem: a seção some ([[home-topo]], [[erros-e-vazios]]) |
| 28 Produto com estoque baixo e adicionado | Feita (aviso "restam" na ficha) |
| 29 Endereço fora da área | Feita (selo na lista, tela do checkout, aviso depois de salvar no #538) |
| 30 Pix aguardando e expirado | **Substituída** (ADR-024; sem Pix) |
| 🔴 Botão carregando | Feita (`Button loading`, usado nos formulários da loja e do admin; #525) |
| 🔴 Avisos legais na revisão do pedido | **Substituída**: sem tela de Revisão; o aviso de projeto sem fins lucrativos está no checkout e em "Pagamento confirmado" ([[ADR-020-aviso-de-portfolio-no-pagamento]]) |
| 🔴 Pagamento recusado e erro do Mercado Pago | **Substituída**: sem gateway (ADR-024). A falha de "Finalizar pedido" já mostra o bloco de erro com "Tentar de novo" |
| 🔴 Geladeira, histórico e admin vazios | Feitos (Geladeira vazia, "Meus pedidos" vazio, estados vazios do admin #525) |
| 🔴 Esboço de carregamento (skeleton) | Feito: `loading.tsx` em Catálogo, Produto, Admin, Conta, Dados pessoais, Endereços, Meus pedidos, Detalhe e Pedido confirmado; Geladeira com esqueleto próprio; Checkout sem (ver acima) |
| Barra com "Mix & Match" e coração de favoritar | **Fora** |
| Cupom | **Falta** (LB-53 e LB-80, liberados em 27/12; seção 0) |

## 4. PNG de `Imagens/design correto` e de `Imagens/figma/telas`

### `design correto` (26 arquivos)

| PNG | Tela | Situação |
| --- | --- | --- |
| `admin_correto` | Painel | Feita |
| `boas_vindas_correto` | Boas-vindas | Feita (não muda) |
| `catalogo_correto` | Catálogo | Feita |
| `conta_correto` | Conta antiga | **Substituída** por `conta_rica_correto` |
| `conta_rica_correto` | Conta | Feita (o avatar segue `conta_correto`, com o lúpulo de cartola) |
| `criar_conta_correto` | Criar conta | Feita |
| `detalhe_pedido_correto` | Detalhe do pedido | Feita |
| `enderecos_correto`, `novo_endereco_correto` | Endereços | Feitas |
| `entregas_correto` | Entregas | Feita |
| `entregas_layout_barra_errada` | Versão errada do design | Descartada |
| `finalizar_pedido_correto` | Finalizar pedido | Feita |
| `geladeira_correto`, `resumo_geladeira_correto`, `moldura_geladeira_vazia` | Geladeira, Resumo e vazia | Feitas |
| `header_variacao_a` | Cabeçalho (só a navegação vale) | Feita |
| `inico_correto` | Início | Feita |
| `maioridade_correto` | Maioridade | Feita |
| `meus_pedidos_correto` | Meus pedidos | Feita |
| `nova_senha_correto`, `recuperar_senha_correto` | Senha | Feitas |
| `pagamento_correto` | Pagamento visual | **Substituída** (ADR-024) |
| `pedido_confirmado_correto` | Pagamento confirmado | Feita |
| `privacidade_correto`, `termos_correto` | Legais | Feitas |
| `produto_correto` | Produto | Feita |

### `figma/telas` (01 a 30 e cinco extras)

| PNG | Situação |
| --- | --- |
| 01 Login (3 arquivos) | Feita (não muda) |
| 02 Início, 03 Produto, 04 Geladeira, 16 Catálogo, 24 Resumo | Feitas |
| 05 Checkout entrega, 06 Checkout pagamento | **Substituídas** pela página única |
| 07 Revisão do pedido, `Revisão do Pedido…-2` | **Substituídas** (ADR-024) |
| 08 Pedido confirmado | Feita |
| 09 Acompanhar pedido, 13 Histórico de pedidos | Feitas (Detalhe e Meus pedidos) |
| 10 Clube, 11 Favoritos | **Fora**; do Clube entra só a chamada "Em breve" na home (LB-39) |
| 12 Perfil, 19 Dados pessoais | Feitas |
| 14 Criar conta, 15 Recuperar senha, 20 Endereços, 21 a 23 Admin | Feitas |
| 17, 18, 30 (cartão, Pix, aguardando e expirado), `Finalização…Pix-1`, `Pagamento recusado…-3` | **Substituídas** (ADR-024) |
| 25 a 29 (estados) | Ver a seção 3 |
| `Tela de Carregamento…-5` | Feita (skeletons) |
| `Telas vazias…-4` | Feitas |

## 5. Rotas em `apps/web/src/app` sem tela do design

`/dev/tokens` (vitrine de componentes, só desenvolvimento) e `/checkout/pagamento` (redireciona a `/checkout`) não são telas de produto. `/conta/dados/baixar` também não é tela: é a rota do servidor que entrega o arquivo de "Baixar meus dados" (LB-23, #692; [[exportar-dados-da-conta]]). `/admin/categorias` (#685) é tela de produto feita sem desenho do Diego. Rota de design sem rota no código: nenhuma.

## 6. Estados por tela (erro, vazio, carregando)

| Tela | Erro | Vazio | Carregando |
| --- | --- | --- | --- |
| Catálogo | Feito ("Tentar de novo") | Feito (sem resultado, "Limpar filtros") | Feito |
| Produto | Feito (não encontrada) | n/a | Feito |
| Início | n/a | Seção some sem destaques | Parcial (esqueleto próprio na página) |
| Geladeira | Feito | Feito | Feito (esqueleto próprio) |
| Checkout | Feito (bloco com "Tentar de novo") | n/a | Sem `loading.tsx` por decisão técnica (streaming duplicava o conteúdo) |
| Pagamento confirmado | Feito | n/a | Feito |
| Conta e Meus pedidos | Feito | Feito | Feito (#528) |
| Detalhe do pedido | Feito (não encontrada) | n/a | Feito (#528) |
| Endereços (lista, novo, editar) e Dados pessoais | Feito | Feito (lista vazia) | Feito |
| Admin (todas) | Feito | Feito (#525) | Feito (`admin/loading.tsx`, #525) |
| Site inteiro (404, 500) | Feito (#541) | n/a | n/a |

## Fora (não entram no "tudo feito")

Por decisão do Diego em 27/12: página offline, versão desktop, Favoritos, Mix & Match e Avaliações. Seguem Pós-MVP os planos e a assinatura do Clube, mapas reais e e-mails com provedor real ([[mvp-corte]]). Banners no admin (LB-79) estão adiados.

Busca (LB-37) e Categorias do admin (LB-74) saíram desta lista: estão feitas. Cupons e os números do admin também saíram: faltam, mas são nossos (seção 0).
