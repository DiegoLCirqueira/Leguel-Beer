import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CategoriasDoAdmin } from "@/components/admin/categorias-do-admin";
import { buscarCategorias } from "@/lib/admin/categorias";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Categorias | Leguelé Beer",
  robots: { index: false },
};

const IR_ENTRAR = "/entrar?retorno=%2Fadmin%2Fcategorias";

/** Categorias do catálogo: criar, mudar nome e ordem, apagar as vazias. A API confere o papel. */
export default async function Categorias() {
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const resultado = await buscarCategorias(token);
  if (resultado.tipo === "sem-sessao") redirect(IR_ENTRAR);

  return (
    <main className="flex flex-col gap-4">
      <Link
        href="/admin/cervejas"
        className="inline-flex min-h-11 items-center gap-1 font-semibold text-primaria"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        Produtos
      </Link>
      <h1 className="text-center font-titulo text-2xl leading-tight">Categorias</h1>
      {resultado.tipo === "erro" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar as categorias.</p>
          <Link
            data-tentar-de-novo
            href="/admin/categorias"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <CategoriasDoAdmin categorias={resultado.categorias} />
      )}
    </main>
  );
}
