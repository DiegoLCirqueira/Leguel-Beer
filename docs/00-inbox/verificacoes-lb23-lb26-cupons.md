# Verificações do Back antes do código (27/12, só local)

## LB-23: apagar em auth.users
- Local: o papel do DATABASE_URL (`postgres`, não superusuário) tem `DELETE` em `auth.users` (`has_table_privilege` = true; `delete ... where false` aceito). Não precisa de `SUPABASE_SERVICE_ROLE_KEY`.
- Produção: **não verificado**. Conferir com o mesmo papel da API: `select current_user, has_table_privilege('auth.users','DELETE');`.
- Cascatas: identities, sessions e demais tabelas do Auth saem junto. `profiles` não tem FK para `auth.users`: apagar pedidos, perfil e usuário, nessa ordem. Filhas de `orders` são cascade ou set null: sem migration.
- Cupons: excluir a conta não diminui `used_count` (spec `cupons.md` @0af8a0dc); o limite por conta, contado nos pedidos, zera para uma conta recriada.

## LB-23: login recente (GoTrue v2.197.0 local)
`amr[].timestamp` fica igual em duas renovações (o `iat` muda) e só muda em novo login. Serve como prova. Testado com `password`; `oauth` não testado.

## LB-26: provedores de conta só-Google que cria senha
Simulação (identidade trocada para google no banco local), `PUT /user {password}` = 200: `app_metadata.providers` continua `["google"]`, nenhuma identidade `email` nasce, o login por senha passa (200) com `amr: password`. Não usar `providers` para saber se há senha; ler `auth.users.encrypted_password <> ''` no servidor. Google real não testado.

## Cupons: esboço da migration
```sql
BEGIN;
CREATE TYPE "CouponType" AS ENUM ('PERCENT', 'FIXED');
CREATE TABLE "coupons" (
  "id" UUID PRIMARY KEY,
  "code" TEXT NOT NULL UNIQUE CHECK ("code" ~ '^[A-Z0-9]{3,20}$'),
  "type" "CouponType" NOT NULL,
  "value" INTEGER NOT NULL,            -- percentual ou centavos
  "valid_until" DATE NOT NULL,         -- até 23:59 em America/Maceio
  "min_subtotal_cents" INTEGER CHECK ("min_subtotal_cents" > 0),
  "max_uses" INTEGER CHECK ("max_uses" > 0),
  "used_count" INTEGER NOT NULL DEFAULT 0 CHECK ("used_count" >= 0),
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  CONSTRAINT "coupons_value_check" CHECK (
    ("type" = 'PERCENT' AND "value" BETWEEN 1 AND 90)
    OR ("type" = 'FIXED' AND "value" > 0 AND "min_subtotal_cents" IS NOT NULL AND "min_subtotal_cents" > "value"))
);
ALTER TABLE "orders" ADD COLUMN "coupon_code" TEXT, ADD COLUMN "discount_cents" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "orders" DROP CONSTRAINT "orders_amounts_check";
ALTER TABLE "orders" ADD CONSTRAINT "orders_amounts_check" CHECK (
  "subtotal_cents" >= 0 AND "shipping_cents" >= 0
  AND "discount_cents" >= 0 AND "discount_cents" <= "subtotal_cents"
  AND ("discount_cents" = 0 OR "coupon_code" IS NOT NULL)
  AND "total_cents" = "subtotal_cents" - "discount_cents" + "shipping_cents");
CREATE INDEX "orders_coupon_code_idx" ON "orders"("coupon_code") WHERE "coupon_code" IS NOT NULL;
COMMIT;
```
- Não apaga dado, mas **troca uma constraint**; pedidos antigos passam (desconto 0) e o código antigo continua inserindo. Aplicar antes do merge.
- Rollback: reverter o código e deixar colunas e tabela; a constraint antiga não volta se já houver pedido com desconto.
- Limite total em `used_count`: sobe na criação do pedido e só desce no cancelamento normal e no vencimento (nunca pela exclusão da conta). Disputa pelo último uso: `SELECT ... FOR UPDATE` no cupom.
- A spec diz que aplicar em produção é do Diego: confirmar se vale o mesmo arranjo da LB-43.
