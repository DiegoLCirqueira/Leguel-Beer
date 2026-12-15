// Entrada estável da função na Vercel: ela detecta as funções de api/ antes do build, então este
// arquivo é versionado e só reexporta o bundle gerado por `pnpm build:vercel` (api/_bundle.mjs).
export { default } from "./_bundle.mjs";
