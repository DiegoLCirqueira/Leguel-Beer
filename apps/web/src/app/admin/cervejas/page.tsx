import { formatPriceBRL } from "@leguele/shared";
import { PackageSearch, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants, EstadoVazio } from "@/components/ui";
import { listarCervejasDoAdmin } from "@/lib/admin/cervejas";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Produtos | Leguelé Beer",
  robots: { index: false },
};

const ESTADOS = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "ativas", rotulo: "Ativas" },
  { valor: "inativas", rotulo: "Inativas" },
] as const;

type Props = { searchParams: Promise<{ busca?: string; estado?: string }> };

/** Produtos (cervejas) do admin: busca por nome e filtro por estado; não há exclusão, só desativar. */
export default async function Produtos({ searchParams }: Props) {
  const token = await lerTokenDeAcesso();
  if (!token) redirect("/entrar?retorno=%2Fadmin%2Fcervejas");
  const { busca: buscaBruta, estado: estadoBruto } = await searchParams;
  const estado = ESTADOS.find((e) => e.valor === estadoBruto)?.valor ?? "todas";
  const busca = buscaBruta?.trim().slice(0, 80) || undefined;
  const resultado = await listarCervejasDoAdmin(token, { ...(busca ? { busca } : {}), estado });
  if (resultado.tipo === "sem-sessao") redirect("/entrar?retorno=%2Fadmin%2Fcervejas");

  const consulta = (valor: string) =>
    `/admin/cervejas?estado=${valor}${busca ? `&busca=${encodeURIComponent(busca)}` : ""}`;

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-center font-titulo text-2xl leading-tight">Produtos</h1>
      <Link
        href="/admin/categorias"
        className="inline-flex min-h-11 items-center self-end font-semibold text-primaria underline underline-offset-2"
      >
        Categorias
      </Link>
      <form action="/admin/cervejas" role="search" className="flex flex-col gap-2">
        <input type="hidden" name="estado" value={estado} />
        <input
          type="search"
          name="busca"
          defaultValue={busca ?? ""}
          aria-label="Buscar por nome"
          placeholder="Buscar por nome"
          className="min-h-11 w-full rounded-xl border-2 border-borda bg-fundo/60 px-3 text-texto outline-none focus-visible:border-primaria"
        />
      </form>
      <nav aria-label="Filtro de produtos" className="flex gap-2">
        {ESTADOS.map(({ valor, rotulo }) => (
          <Link
            key={valor}
            href={consulta(valor)}
            {...(estado === valor ? { "aria-current": "true" as const } : {})}
            className={cn(
              "inline-flex min-h-11 flex-1 items-center justify-center rounded-full border text-sm font-semibold",
              estado === valor ? "border-primaria bg-primaria text-fundo" : "border-borda",
            )}
          >
            {rotulo}
          </Link>
        ))}
      </nav>
      {resultado.tipo === "erro" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar os produtos.</p>
          <Link
            data-tentar-de-novo
            href="/admin/cervejas"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : resultado.cervejas.length === 0 ? (
        <EstadoVazio
          icone={PackageSearch}
          titulo="Nenhum produto encontrado."
          {...(busca || estado !== "todas"
            ? {
                acao: (
                  <Link
                    href="/admin/cervejas"
                    className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
                  >
                    Limpar filtros
                  </Link>
                ),
              }
            : { texto: "Cadastre o primeiro no botão Novo produto." })}
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {resultado.cervejas.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/cervejas/${c.id}`}
                className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="block break-words font-bold">{c.nome}</span>
                  <span className="block text-xs text-texto-suave">
                    {c.categoria.nome} • Estoque: {c.estoqueFisico} un
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-bold text-primaria">{formatPriceBRL(c.precoCentavos)}</span>
                  {c.ativa ? null : (
                    <span className="rounded-full border border-erro/70 bg-erro/15 px-2 text-xs font-semibold text-erro">
                      Inativa
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/admin/cervejas/nova"
        className={buttonVariants({ variant: "primary", className: "gap-2" })}
      >
        <Plus aria-hidden="true" className="size-5" />
        Novo produto
      </Link>
    </main>
  );
}
