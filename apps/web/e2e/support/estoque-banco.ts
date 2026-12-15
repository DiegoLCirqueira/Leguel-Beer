import { psql } from "./psql";

/**
 * Guarda o estoque de todas as cervejas e devolve a função que o restaura. Os specs que compram
 * (cada pedido pago tira unidades) esgotam as cervejas do seed em rodadas seguidas no banco local;
 * restaurar no `afterAll` deixa a rodada seguinte com o mesmo ponto de partida, mesmo se um teste falhar.
 */
export function guardarEstoque(): () => void {
  const lido = psql("select json_agg(json_build_object('id', id, 'stock', stock)) from beers");
  if (!lido) throw new Error("Estoque sem cervejas no banco: rode o seed antes do E2E");
  const json = lido.replaceAll("'", "''");
  return () => {
    psql(
      `update beers b set stock = r.stock from json_populate_recordset(null::beers, '${json}') r where b.id = r.id`,
    );
  };
}
