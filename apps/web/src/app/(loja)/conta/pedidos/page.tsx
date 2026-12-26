import { statusDoPedidoSchema } from "@leguele/shared";
import { ClipboardList, PackageOpen, ArrowRight, LayoutGrid } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ListaDePedidos } from "@/components/pedidos/lista-de-pedidos";
import { buttonVariants, FioComLupulo, TituloComFaiscas } from "@/components/ui";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { listarPedidos } from "@/lib/pedidos/listar";

export const metadata: Metadata = {
  title: "Meus pedidos | Leguelé Beer",
  robots: { index: false },
};

const IR_ENTRAR = "/entrar?retorno=%2Fconta%2Fpedidos";

type Props = { searchParams: Promise<{ status?: string | string[] }> };

/** Meus pedidos: a lista vem da API com o token da sessão; quem autoriza é a API. */
export default async function MeusPedidos({ searchParams }: Props) {
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const { status: pedido } = await searchParams;
  const lido = statusDoPedidoSchema.safeParse(Array.isArray(pedido) ? pedido[0] : pedido);
  const status = lido.success ? lido.data : undefined;
  const resultado = await listarPedidos(token, status ? { status } : {});
  if (resultado.tipo === "sem-sessao") redirect(IR_ENTRAR);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col items-center gap-3 text-center">
        <TituloComFaiscas>
          <span className="inline-flex items-center gap-2">
            <ClipboardList aria-hidden="true" className="size-9 text-primaria" />
            <span>
              Meus <span className="text-primaria">pedidos</span>
            </span>
          </span>
        </TituloComFaiscas>
        <p>Acompanhe o histórico e o status dos seus pedidos.</p>
        <FioComLupulo />
      </header>
      {resultado.tipo === "erro" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar seus pedidos.</p>
          <Link
            data-tentar-de-novo
            href="/conta/pedidos"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <>
          <ListaDePedidos
            key={status ?? "todos"}
            {...(status ? { status } : {})}
            pedidos={resultado.pedidos}
            proximoCursor={resultado.proximoCursor}
          />
          {resultado.pedidos.length === 0 && !status ? (
            <section
              aria-labelledby="titulo-sem-pedidos"
              className="flex flex-col items-center gap-3 rounded-3xl border-2 border-primaria/70 bg-superficie/60 p-6 text-center"
            >
              <PackageOpen aria-hidden="true" className="size-16 text-primaria" />
              <h2 id="titulo-sem-pedidos" className="font-titulo text-2xl">
                Você ainda não fez pedidos
              </h2>
              <p>Que tal escolher suas cervejas favoritas e fazer o seu primeiro pedido?</p>
              <Link
                href="/catalogo"
                className={buttonVariants({ variant: "primary", className: "gap-2" })}
              >
                <LayoutGrid aria-hidden="true" className="size-5" />
                Ir ao catálogo
                <ArrowRight aria-hidden="true" className="size-5" />
              </Link>
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}
