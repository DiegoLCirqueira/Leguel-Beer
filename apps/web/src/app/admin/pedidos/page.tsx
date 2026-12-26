import { statusDoPedidoSchema } from "@leguele/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FilaDePedidos } from "@/components/admin/fila-de-pedidos";
import { listarFilaDoAdmin } from "@/lib/admin/pedidos";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Pedidos | Leguelé Beer",
  robots: { index: false },
};

const IR_ENTRAR = "/entrar?retorno=%2Fadmin%2Fpedidos";

type Props = { searchParams: Promise<{ status?: string | string[] }> };

/** Fila de pedidos do admin: sem tempo real, a lista se atualiza ao abrir e pelo botão Atualizar. */
export default async function PedidosDoAdmin({ searchParams }: Props) {
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const { status: bruto } = await searchParams;
  const lido = statusDoPedidoSchema.safeParse(Array.isArray(bruto) ? bruto[0] : bruto);
  const status = lido.success ? lido.data : undefined;
  const resultado = await listarFilaDoAdmin(token, status ? { status } : {});
  if (resultado.tipo === "sem-sessao") redirect(IR_ENTRAR);
  const atualizar = status ? `/admin/pedidos?status=${status}` : "/admin/pedidos";

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-center font-titulo text-2xl leading-tight">Pedidos</h1>
      {resultado.tipo === "erro" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar os pedidos.</p>
          <Link
            data-tentar-de-novo
            href={atualizar}
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <FilaDePedidos
          key={status ?? "todos"}
          {...(status ? { status } : {})}
          pedidos={resultado.pedidos}
          proximoCursor={resultado.proximoCursor}
        />
      )}
      <Link
        href={atualizar}
        className="inline-flex min-h-11 items-center justify-center font-semibold text-primaria underline underline-offset-2"
      >
        Atualizar
      </Link>
    </main>
  );
}
