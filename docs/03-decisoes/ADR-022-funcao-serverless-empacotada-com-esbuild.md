---
status: aceito
data: 2026-12-14
tags:
  - adr
---

# ADR-022: Função serverless da API empacotada com esbuild

> [!info] Status
> Aceito em 14/12, junto com o PR #487 (`7af7b144`). Não substitui o [[ADR-002-hospedagem-api]] (função serverless na Vercel): troca só a ferramenta de empacotamento, que o ADR-002 e a spec [[api-vercel]] deixaram em aberto (webpack ou o bundler da Vercel).

## Contexto

No preview de 14/12 a função da API na Vercel falhou com `ERR_REQUIRE_ESM`. O `@nestjs/common` 12 é só ESM e o `@nestjs/throttler` é CJS; com `node_modules` solto, o CJS tenta `require` um pacote que só tem `import`. A Vercel também detecta as funções de `api/` **antes** do build, então um arquivo gerado no build não vira função.

## Decisão

- A função é **um único bundle ESM** gerado por esbuild (com SWC para os metadados de decorators), a partir de `src/serverless/vercel-entry.ts`, pelo script `build:vercel` (`apps/api/scripts/build-vercel.mjs`).
- `apps/api/api/index.mjs` é **versionado** e só reexporta `./_bundle.mjs`. O bundle `api/_bundle.mjs` é gerado no build e fica fora do git (o `_` evita que ele vire função).
- `prisma generate` roda **antes** do bundle, em dois lugares: no `postinstall` do pacote e como passo explícito do Build Command do painel da Vercel (o `src/generated` não é versionado), para o Prisma Client entrar no bundle junto com o `@leguele/shared` compilado.
- Detalhes de projeto, Build Command e rota: [[vercel-projetos-e-cron]].

## Por quê

- Empacotar tudo elimina a resolução de módulos em tempo de execução, que é onde ESM e CJS se chocam.
- O `index.mjs` versionado atende a detecção da Vercel sem esconder o bundle gerado.
- O teste `apps/api/test/vercel-bundle.test.ts` sobe o bundle em Node puro (`/live` 200 sem banco, cron sem segredo 401).

## Alternativas consideradas

- **Webpack**, como previa o [[ADR-002-hospedagem-api]]: mais pesado de configurar para ESM e decorators, sem ganho aqui.
- **Bundler da própria Vercel** sobre `src/`: não resolveu o `ERR_REQUIRE_ESM` no preview.
- **Rebaixar o `@nestjs/common`** para uma versão CJS: prende o projeto a uma versão antiga.

## Consequências

- Quem mexer na entrada serverless edita `src/serverless/vercel-entry.ts`, nunca o `api/index.mjs`.
- Dependência nova com binário nativo ou carregada dinamicamente pode precisar entrar como `external` no script.
