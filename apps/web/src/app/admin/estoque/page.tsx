import { AlertTriangle, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buscarEstoque } from "@/lib/admin/estoque";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Estoque | Leguelé Beer",
  robots: { index: false },
};

const IR_ENTRAR = "/entrar?retorno=%2Fadmin%2Festoque";

/** Estoque por cerveja: a API manda as com "Baixo" primeiro; a tela só mostra. */
export default async function Estoque() {
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const resultado = await buscarEstoque(token);
  if (resultado.tipo === "sem-sessao") redirect(IR_ENTRAR);

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-center font-titulo text-2xl leading-tight">Estoque</h1>
      {resultado.tipo === "erro" ? (
        <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
          <p>Não foi possível carregar o estoque.</p>
          <Link
            data-tentar-de-novo
            href="/admin/estoque"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {resultado.itens.map((item) => (
            <li
              key={item.cervejaId}
              className="flex flex-col gap-2 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="min-w-0 break-words font-bold">{item.nome}</h2>
                {item.baixo ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-aviso/70 bg-aviso/15 px-2 text-sm font-semibold text-aviso">
                    <AlertTriangle aria-hidden="true" className="size-4" />
                    Baixo
                  </span>
                ) : null}
              </div>
              <p className="grid grid-cols-2 gap-x-3 text-sm">
                <span>Físico {item.fisico}</span>
                <span>Reservado {item.reservado}</span>
                <span className="font-semibold">Disponível {item.disponivel}</span>
                <span>Mínimo {item.minimo}</span>
              </p>
              <Link
                href={`/admin/estoque/${item.cervejaId}`}
                className="inline-flex min-h-11 items-center justify-between font-semibold text-primaria"
              >
                Ajustar e histórico
                <ChevronRight aria-hidden="true" className="size-5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
