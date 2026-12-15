-- Endereço da origem da entrega, editado pelo admin. Só colunas novas e anuláveis: nada é
-- apagado nem alterado, e as coordenadas existentes continuam valendo.
ALTER TABLE "delivery_settings"
  ADD COLUMN "origin_zip" TEXT,
  ADD COLUMN "origin_street" TEXT,
  ADD COLUMN "origin_number" TEXT,
  ADD COLUMN "origin_district" TEXT,
  ADD COLUMN "origin_city" TEXT;
