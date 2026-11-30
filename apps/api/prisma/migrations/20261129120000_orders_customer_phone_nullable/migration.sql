-- O cadastro deixou de pedir telefone (ele entra em Dados pessoais): o pedido copia o telefone só se houver.
ALTER TABLE "orders" ALTER COLUMN "customer_phone" DROP NOT NULL;
