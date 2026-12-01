-- Modo de entrega do pedido (entrega ou retirada) e boleto como rótulo. Aditiva: pedido antigo vale
-- entrega; na retirada a cópia do endereço fica nula.
CREATE TYPE "DeliveryMode" AS ENUM ('DELIVERY', 'PICKUP');

ALTER TYPE "PaymentMethod" ADD VALUE 'BOLETO';

ALTER TABLE "orders"
  ADD COLUMN "delivery_mode" "DeliveryMode" NOT NULL DEFAULT 'DELIVERY',
  ALTER COLUMN "ship_zip" DROP NOT NULL,
  ALTER COLUMN "ship_street" DROP NOT NULL,
  ALTER COLUMN "ship_number" DROP NOT NULL,
  ALTER COLUMN "ship_district" DROP NOT NULL,
  ALTER COLUMN "ship_city" DROP NOT NULL,
  ALTER COLUMN "ship_state" DROP NOT NULL;
