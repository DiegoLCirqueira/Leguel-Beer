import type { NumerosDoAdmin } from "@leguele/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SeloDoStatus } from "@/components/ui";
import { buscarNumerosDoAdmin } from "@/lib/admin/buscar-numeros";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pedidos em números | Leguelé Beer",
  robots: { index: false },
};

const IR_ENTRAR = "/entrar?retorno=%2Fadmin%2Fnumeros";
const PERIODOS = [7, 30];
const caminho = (dias: number) => (dias === 7 ? "/admin/numeros" : `/admin/numeros?dias=${dias}`);
const CARTAO = "rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-3";

/** Pedidos em números: só contagens do período; quem confere o papel é a API. */
export default async function Numeros({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string | string[] }>;
}) {
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const dias = (await searchParams).dias === "30" ? 30 : 7;
  const resultado = await buscarNumerosDoAdmin(token, dias);
  if (resultado.tipo === "sem-sessao") redirect(IR_ENTRAR);

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-center font-titulo text-2xl leading-tight">Pedidos em números</h1>
      <nav aria-label="Período" className="grid grid-cols-2 gap-2">
        {PERIODOS.map((periodo) => (
          <Link
            key={periodo}
            href={caminho(periodo)}
            {...(periodo === dias ? { "aria-current": "page" as const } : {})}
            className={cn(
              "inline-flex min-h-11 items-center justify-center rounded-full border-2 border-primaria/80 text-sm font-semibold",
              periodo === dias ? "bg-primaria text-fundo" : "bg-fundo/60",
            )}
          >
            {periodo} dias
          </Link>
        ))}
      </nav>
      {resultado.tipo === "erro" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar os números.</p>
          <Link
            data-tentar-de-novo
            href={caminho(dias)}
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <Contagens numeros={resultado.numeros} />
      )}
    </main>
  );
}

function Contagens({ numeros }: { numeros: NumerosDoAdmin }) {
  const { totalDePedidos, porStatus, maisPedidas } = numeros;
  return (
    <>
      <section aria-labelledby="titulo-status" className={CARTAO}>
        <h2 id="titulo-status" className="font-semibold">
          Pedidos por status
        </h2>
        <p className="text-2xl font-bold">
          {totalDePedidos} {totalDePedidos === 1 ? "pedido" : "pedidos"}
        </p>
        <ul aria-labelledby="titulo-status" className="mt-2 divide-y divide-borda">
          {porStatus.map(({ status, quantidade }) => (
            <li key={status} className="flex items-center justify-between gap-3 py-2">
              <SeloDoStatus status={status} />
              <span className="text-lg font-bold">{quantidade}</span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="titulo-cervejas" className={CARTAO}>
        <h2 id="titulo-cervejas" className="font-semibold">
          Cervejas mais pedidas
        </h2>
        {maisPedidas.length === 0 ? (
          <p className="mt-2 text-sm text-texto-suave">Nenhuma cerveja pedida neste período.</p>
        ) : (
          <ol aria-labelledby="titulo-cervejas" className="mt-2 divide-y divide-borda">
            {maisPedidas.map(({ cervejaId, nome, unidades }) => (
              <li key={cervejaId} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 break-words">{nome}</span>
                <span className="shrink-0 font-bold">
                  {unidades} {unidades === 1 ? "unidade" : "unidades"}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
