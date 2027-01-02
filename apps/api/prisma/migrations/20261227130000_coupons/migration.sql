-- Cupons de desconto (LB-53/80). Tabela nova, duas colunas em orders e TROCA da restrição de valores
-- do pedido. Nenhum dado é apagado; pedidos antigos ficam com desconto 0.
BEGIN;

CREATE TYPE "CouponType" AS ENUM ('PERCENT', 'FIXED');

CREATE TABLE "coupons" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "type" "CouponType" NOT NULL,
    "value" INTEGER NOT NULL,
    "valid_until" DATE NOT NULL,
    "min_subtotal_cents" INTEGER,
    "max_uses" INTEGER,
    "used_count" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coupons_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "coupons_code_check" CHECK ("code" ~ '^[A-Z0-9]{3,20}$'),
    CONSTRAINT "coupons_value_check" CHECK (
        ("type" = 'PERCENT' AND "value" BETWEEN 1 AND 90)
        OR ("type" = 'FIXED' AND "value" > 0
            AND "min_subtotal_cents" IS NOT NULL AND "min_subtotal_cents" > "value")
    ),
    CONSTRAINT "coupons_limits_check" CHECK (
        ("min_subtotal_cents" IS NULL OR "min_subtotal_cents" > 0)
        AND ("max_uses" IS NULL OR "max_uses" > 0)
        AND "used_count" >= 0
    )
);

CREATE UNIQUE INDEX "coupons_code_key" ON "coupons"("code");

ALTER TABLE "orders"
    ADD COLUMN "coupon_code" TEXT,
    ADD COLUMN "discount_cents" INTEGER NOT NULL DEFAULT 0;

-- DROP e ADD no mesmo ALTER TABLE: a tabela nunca fica sem a regra.
ALTER TABLE "orders"
    DROP CONSTRAINT "orders_amounts_check",
    ADD CONSTRAINT "orders_amounts_check" CHECK (
        "subtotal_cents" >= 0 AND "shipping_cents" >= 0
        AND "discount_cents" >= 0 AND "discount_cents" <= "subtotal_cents"
        AND ("discount_cents" = 0 OR "coupon_code" IS NOT NULL)
        AND "total_cents" = "subtotal_cents" - "discount_cents" + "shipping_cents"
    );

CREATE INDEX "orders_coupon_code_idx" ON "orders"("coupon_code");

COMMIT;
