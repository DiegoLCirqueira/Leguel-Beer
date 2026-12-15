-- Índices da fila de pedidos do admin (listar por status e sem filtro, do mais novo ao mais antigo,
-- e contar os pedidos do dia). Só índices novos: nenhuma coluna nem dado muda.
CREATE INDEX "orders_status_created_at_id_idx" ON "orders"("status", "created_at" DESC, "id" DESC);
CREATE INDEX "orders_created_at_id_idx" ON "orders"("created_at" DESC, "id" DESC);
