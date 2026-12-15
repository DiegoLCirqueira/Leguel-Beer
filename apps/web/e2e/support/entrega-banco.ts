import { execFileSync } from "node:child_process";

const COLUNAS = [
  "origin_latitude",
  "origin_longitude",
  "origin_zip",
  "origin_street",
  "origin_number",
  "origin_district",
  "origin_city",
  "base_fee_cents",
  "per_km_fee_cents",
  "max_radius_meters",
  "free_shipping_minimum_cents",
  "updated_at",
];

/** psql no banco da API: no CI, o service container (DATABASE_URL); no local, o Postgres do Supabase no Docker. */
function psql(sql: string): string {
  const saida = process.env.DATABASE_URL
    ? execFileSync("psql", [process.env.DATABASE_URL, "-At", "-c", sql])
    : execFileSync("docker", [
        "exec",
        "supabase_db_leguele-beer",
        "psql",
        "-U",
        "postgres",
        "-At",
        "-c",
        sql,
      ]);
  return saida.toString().trim();
}

/**
 * Guarda a linha das configurações de entrega (origem, taxa, km, raio, frete grátis) e devolve a
 * função que a restaura. Os specs de frete dependem dos valores do seed, e o PUT /admin/entrega
 * regrava tudo, inclusive as coordenadas da origem, que a API não devolve ao estado só-coordenadas.
 */
export function guardarConfiguracoesDeEntrega(): () => void {
  const linha = psql("select row_to_json(d) from delivery_settings d where id = 1");
  if (!linha) throw new Error("delivery_settings sem a linha do seed");
  const json = linha.replaceAll("'", "''");
  const atribuicoes = COLUNAS.map((c) => `${c} = r.${c}`).join(", ");
  return () => {
    psql(
      `update delivery_settings d set ${atribuicoes} from json_populate_record(null::delivery_settings, '${json}') r where d.id = 1`,
    );
  };
}
