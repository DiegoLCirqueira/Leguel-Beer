import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormularioDeCerveja } from "@/components/admin/formulario-de-cerveja";
import { categoriasParaOFormulario } from "@/lib/admin/categorias-do-catalogo";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Novo produto | Leguelé Beer",
  robots: { index: false },
};

/** Cadastro de cerveja; a foto entra na edição, depois de salvar. */
export default async function NovoProduto() {
  const token = await lerTokenDeAcesso();
  if (!token) redirect("/entrar?retorno=%2Fadmin%2Fcervejas%2Fnova");
  const { categorias, falhou } = await categoriasParaOFormulario(token);

  return (
    <main className="flex flex-col gap-4">
      <Link
        href="/admin/cervejas"
        className="inline-flex min-h-11 items-center font-semibold text-primaria"
      >
        ← Produtos
      </Link>
      <h1 className="text-center font-titulo text-2xl leading-tight">Novo produto</h1>
      <FormularioDeCerveja
        categorias={categorias}
        categoriasIndisponiveis={falhou}
        tentarDeNovoHref="/admin/cervejas/nova"
      />
    </main>
  );
}
