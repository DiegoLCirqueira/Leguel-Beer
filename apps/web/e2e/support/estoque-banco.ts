import { psql } from "./psql";

const aspas = (texto: string) => texto.replaceAll("'", "''");

/**
 * Guarda o estoque só das cervejas que o spec usa (pelo slug) e devolve a função que o devolve.
 * Os specs que compram (cada pedido pago tira unidades) esgotam as cervejas do seed em rodadas
 * seguidas no banco local. A restauração só sobe: `greatest(atual, guardado)` repõe o que o spec
 * consumiu e nunca baixa o que outro spec, em outro worker, aumentou ao mesmo tempo. Roda no
 * `afterAll`, mesmo se um teste falhar.
 */
export function guardarEstoque(slugs: string[]): () => void {
  if (slugs.length === 0) throw new Error("Informe os slugs das cervejas que o spec compra");
  const lista = slugs.map((s) => `'${aspas(s)}'`).join(", ");
  const lido = psql(
    `select json_agg(json_build_object('slug', slug, 'stock', stock)) from beers where slug in (${lista})`,
  );
  if (!lido) throw new Error(`Cerveja sem registro no banco: ${slugs.join(", ")}`);
  const json = aspas(lido);
  return () => {
    psql(
      `update beers b set stock = greatest(b.stock, r.stock) from json_populate_recordset(null::beers, '${json}') r where b.slug = r.slug`,
    );
  };
}
