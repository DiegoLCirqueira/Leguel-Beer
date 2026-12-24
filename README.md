<div align="center">
  <h1>🍺 Leguelé Beer</h1>
  <p>E-commerce mobile-first da cervejaria artesanal Leguelé Beer</p>
</div>

> **Projeto de portfólio, sem fins lucrativos.** Os dados da empresa são fictícios e **nada é cobrado**: o pagamento é só visual, sem gateway, e as telas de pagamento avisam disso ([ADR-020](docs/03-decisoes/ADR-020-aviso-de-portfolio-no-pagamento.md)). A venda de bebida alcoólica é proibida para menores de 18 anos, e o site pergunta a idade na entrada.
>
> **Veja no ar:** [leguele-web.vercel.app](https://leguele-web.vercel.app) (site) e [leguele-api.vercel.app](https://leguele-api.vercel.app/live) (API), no plano gratuito da Vercel e do Supabase.

---

## O que é

Uma loja online de cervejas artesanais para o celular. O cliente monta a compra numa "Geladeira" (o carrinho), finaliza o pedido e recebe em Maceió e região. O foco do projeto é a qualidade do código: back-end em camadas, testes primeiro (BDD/TDD) e decisões registradas em ADRs.

## Telas

Capturas do site publicado, em celular (390 px de largura). Nada é cobrado: o pagamento é só visual.

| Início | Catálogo | Produto | Geladeira | Boas-vindas |
| --- | --- | --- | --- | --- |
| <img src="docs/assets/tela-inicio.jpg" alt="Tela inicial com destaque e categorias" width="170"> | <img src="docs/assets/tela-catalogo.jpg" alt="Catálogo com filtros e cartões de cerveja" width="170"> | <img src="docs/assets/tela-produto.jpg" alt="Página de uma cerveja com notas de sabor e quantidade" width="170"> | <img src="docs/assets/tela-geladeira.jpg" alt="Geladeira vazia com as quatro prateleiras" width="170"> | <img src="docs/assets/tela-boas-vindas.jpg" alt="Boas-vindas com entrar, criar conta e continuar como convidado" width="170"> |

## Funcionalidades

**Cliente (no ar):**

- **Maioridade e boas-vindas:** pergunta de 18+ na entrada, acesso negado para menores e entrada para quem tem conta, quer criar uma ou é convidado.
- **Catálogo e produto:** lista com filtros, destaques e página de cada cerveja.
- **Geladeira (carrinho):** adiciona, ajusta e revalida os itens, com cotação de frete por distância para Maceió e região.
- **Pedido:** finalizar pedido e acompanhar em "Meus pedidos" (o pagamento é só visual, sem cobrança).
- **Conta:** cadastro e login com confirmação por e-mail, recuperação de senha, dados pessoais e endereços.
- **Páginas legais:** termos de uso, privacidade e entregas.

**Administração (no ar):** Painel com o resumo do dia, Estoque (saldo e movimentos), Produtos (cadastro, edição e foto), Pedidos (fila e mudança de status) e Entrega (origem e valores do frete, com simulador). A API distingue cliente e administrador e protege cada rota por papel.

**Depois do MVP:** Mix & Match (packs personalizados) e Clube do Leguelé (assinatura). Escopo em `docs/01-produto/mvp-corte.md`.

## Stack

Monorepo com pnpm e Turborepo:

| Pacote | Tecnologias |
| --- | --- |
| `apps/web` (site) | Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide |
| `apps/api` (API) | NestJS, Prisma, PostgreSQL, Zod, Swagger, Helmet, rate limit |
| `packages/shared` | Código puro compartilhado entre site e API (Zod) |
| `packages/config` | ESLint, `tsconfig` base e Prettier |

**Dados e login:** Supabase só para PostgreSQL, autenticação e arquivos. A API valida o JWT e é a única a acessar o banco.
**Testes:** Vitest e Testing Library (site, com axe-core para acessibilidade), Vitest e Supertest (API) e Playwright com viewport de celular (E2E).
**CI:** GitHub Actions a cada PR: lint, formatação, regra de camadas, tipos, migrations em sincronia, testes, build e E2E.
**Hospedagem:** site e API na Vercel (a API como função serverless, [ADR-002](docs/03-decisoes/ADR-002-hospedagem-api.md)) e banco, login e fotos no Supabase, tudo em plano gratuito.

## Onde olhar no código

| Assunto | Caminho |
| --- | --- |
| Módulos da API em camadas (`domain`, `application`, `infrastructure`, `presentation`) | `apps/api/src/modules/` |
| Contas, perfil e papéis | `apps/api/src/modules/account/` |
| Modelo de dados, migrations e seed | `apps/api/prisma/` |
| Telas do site | `apps/web/src/app/` |
| Componentes reutilizáveis e tokens de cor | `apps/web/src/components/ui/` e `apps/web/src/app/globals.css` |
| Testes E2E | `apps/web/e2e/` |
| Regra "o domínio não importa framework" | `.dependency-cruiser.cjs` |
| Specs com cenários Gherkin | `docs/02-features/` |
| Decisões de arquitetura (ADRs) | `docs/03-decisoes/` |

Cada módulo da API separa as camadas, e o `dependency-cruiser` falha o `pnpm lint` se o domínio importar framework.

## Como rodar (5 passos)

Requisitos: **Node** na versão do `.nvmrc`, **pnpm** na versão do campo `packageManager` do `package.json` (`corepack enable`) e **Docker** rodando (o banco e o login locais vêm do Supabase CLI).

1. **Instale:** `pnpm install` (na raiz do repositório).
2. **Suba o banco e o login locais:** `pnpm db:signing-key` (uma vez) e `pnpm db:start`. Depois, `pnpm exec supabase status -o env` mostra as chaves locais, que são só de desenvolvimento.
3. **Configure as variáveis:** `cp apps/api/.env.example apps/api/.env` e `cp apps/web/.env.example apps/web/.env.local`, e preencha com os valores do passo 2, incluindo `SUPABASE_ANON_KEY` (no site e na API) e `SUPABASE_SERVICE_ROLE_KEY` (só na API, usada pelo seed) (lista e explicação em [`apps/api/README.md`](apps/api/README.md)). No local, `DATABASE_URL` e `DIRECT_URL` são `postgresql://postgres:postgres@127.0.0.1:54322/postgres`, `SUPABASE_URL` é `http://127.0.0.1:54321` (não `localhost`), `MAPS_ADAPTER=local` calcula o frete sem rede nem chave, e `ADMIN_EMAIL` e `ADMIN_SEED_PASSWORD` são a conta admin local que você escolhe. Os arquivos `.env` ficam fora do git: **nunca** coloque chave ou senha em commit.
4. **Crie as tabelas e os dados de exemplo:** `pnpm db:reset` (migrations e seed do catálogo e do admin local; recria o banco local).
5. **Abra o site:** `pnpm dev` e acesse http://localhost:3000 (API em http://localhost:3333, Swagger em http://localhost:3333/docs). Os e-mails de confirmação locais caem no Mailpit (endereço em `pnpm exec supabase status`).

Para ver o painel, entre com o `ADMIN_EMAIL` do passo 3 e abra `/admin`.

Outros comandos, todos na raiz:

| Comando | O que faz |
| --- | --- |
| `pnpm test` | Testes unitários e de componente (Vitest) |
| `pnpm test:e2e` | Testes E2E (Playwright); sobe web e API sozinho (antes, uma vez: `pnpm --filter @leguele/web exec playwright install chromium`) |
| `pnpm lint` | ESLint e regra de camadas (dependency-cruiser) |
| `pnpm format:check` | Verifica a formatação (Prettier); `pnpm format` corrige |
| `pnpm typecheck` | Checagem de tipos |
| `pnpm build` | Build de todos os pacotes |
| `pnpm db:stop` | Para o Supabase local |
| `pnpm db:migrate` / `pnpm db:seed` / `pnpm db:check` | Nova migration, só o seed, e falha se o schema não tiver migration |

## Documentação

A pasta `docs/` é um vault do Obsidian: visão do produto, corte do MVP, specs, ADRs e diário. Para começar, veja `docs/01-produto/visao.md` e os ADRs em `docs/03-decisoes/`.

## Licença

[MIT](LICENSE)

---

<div align="center">
  Feito por <a href="https://github.com/DiegoLCirqueira">Diego Lins Cirqueira</a>
</div>
