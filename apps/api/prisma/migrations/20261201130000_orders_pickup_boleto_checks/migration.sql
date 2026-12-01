-- Separada da anterior: um valor novo de enum (BOLETO) só pode ser usado depois de confirmado.
-- O boleto é só rótulo (sem parcelas nem bandeira), como o Pix.
ALTER TABLE "orders" DROP CONSTRAINT "orders_payment_method_check";

ALTER TABLE "orders" ADD CONSTRAINT "orders_payment_method_check" CHECK (
    ("payment_method" IN ('PIX', 'BOLETO') AND "installments" IS NULL AND "card_brand" IS NULL)
    OR (
        "payment_method" = 'CARD'
        AND "installments" IS NOT NULL AND "installments" BETWEEN 1 AND 12
    )
);

-- A cópia do endereço existe na entrega e não existe na retirada: nunca pela metade.
ALTER TABLE "orders" ADD CONSTRAINT "orders_ship_to_mode_check" CHECK (
    (
        "delivery_mode" = 'DELIVERY'
        AND "ship_zip" IS NOT NULL AND "ship_street" IS NOT NULL AND "ship_number" IS NOT NULL
        AND "ship_district" IS NOT NULL AND "ship_city" IS NOT NULL AND "ship_state" IS NOT NULL
    )
    OR (
        "delivery_mode" = 'PICKUP'
        AND "ship_zip" IS NULL AND "ship_street" IS NULL AND "ship_number" IS NULL
        AND "ship_complement" IS NULL AND "ship_district" IS NULL AND "ship_city" IS NULL
        AND "ship_state" IS NULL
    )
);
