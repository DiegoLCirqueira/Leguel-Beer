# Site (`@leguele/web`)

Next.js (App Router) na porta 3000: a loja do cliente e o painel do admin (`/admin`). Publicado em https://leguele-web.vercel.app. Para rodar o projeto inteiro em 5 passos, veja o [README da raiz](../../README.md).

- **Telas:** `src/app/`. **Componentes e cores reutilizáveis:** `src/components/ui/` (export único em `index.ts`) e os tokens de `src/app/globals.css`; a vitrine fica em http://localhost:3000/dev/tokens.
- **Variáveis** (em `apps/web/.env.local`, fora do git; chaves em `.env.example`): `SUPABASE_URL` e `SUPABASE_ANON_KEY` (chave pública do Supabase Auth, lidas só no servidor do site, nunca em `NEXT_PUBLIC_*`), `SITE_URL` e `API_URL` (o `next build` local precisa das duas, senão falha). No local, `pnpm exec supabase status -o env` mostra as chaves de desenvolvimento.
- **Testes:** `pnpm --filter @leguele/web test` (Vitest e Testing Library, com axe-core) e E2E em `e2e/` (`pnpm test:e2e` na raiz, viewport de celular).
- **Deploy:** projeto `leguele-web` na Vercel; o build só roda quando a mudança toca o site (`scripts/vercel-ignore-build.sh`, ver `docs/04-arquitetura/vercel-projetos-e-cron.md`).
