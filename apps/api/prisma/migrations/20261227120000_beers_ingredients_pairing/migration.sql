-- Ingredientes e harmonização da ficha (LB-43). Só colunas novas e nulas: nenhum dado muda.
ALTER TABLE "beers" ADD COLUMN "ingredients" TEXT, ADD COLUMN "pairing" TEXT;
