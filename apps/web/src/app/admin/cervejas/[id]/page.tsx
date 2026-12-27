import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FormularioDeCerveja } from "@/components/admin/formulario-de-cerveja";
import { FotoDaCerveja } from "@/components/admin/foto-da-cerveja";
import { buscarCervejaDoAdmin } from "@/lib/admin/cervejas";
import { categoriasParaOFormulario } from "@/lib/admin/categorias-do-catalogo";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Editar produto | Leguelé Beer",
  robots: { index: false },
};

type Props = { params: Promise<{ id: string }> };

/** Edição de cerveja: dados, foto e ativar/desativar. O slug e o estoque físico não mudam aqui. */
export default async function EditarProduto({ params }: Props) {
  const { id } = await params;
  const entrar = `/entrar?retorno=${encodeURIComponent(`/admin/cervejas/${id}`)}`;
  const token = await lerTokenDeAcesso();
  if (!token) redirect(entrar);
  const [resultado, listaDeCategorias] = await Promise.all([
    buscarCervejaDoAdmin(token, id),
    categoriasParaOFormulario(token),
  ]);
  if (resultado.tipo === "sem-sessao") redirect(entrar);
  if (resultado.tipo === "nao-encontrado") notFound();
  if (resultado.tipo === "erro") {
    return (
      <main className="flex flex-col items-center gap-3 py-8 text-center">
        <p role="alert">Não foi possível carregar este produto.</p>
        <Link
          data-tentar-de-novo
          href={`/admin/cervejas/${id}`}
          className="inline-flex min-h-11 items-center font-semibold text-primaria underline"
        >
          Tentar de novo
        </Link>
      </main>
    );
  }
  const { cerveja } = resultado;
  const categoriasDoCatalogo = listaDeCategorias.categorias;
  // Inativa ou de categoria sem cerveja ativa: a categoria atual precisa estar no seletor.
  const categorias = categoriasDoCatalogo.some((c) => c.slug === cerveja.categoria.slug)
    ? categoriasDoCatalogo
    : [...categoriasDoCatalogo, cerveja.categoria];

  return (
    <main className="flex flex-col gap-4">
      <Link
        href="/admin/cervejas"
        className="inline-flex min-h-11 items-center font-semibold text-primaria"
      >
        ← Produtos
      </Link>
      <h1 className="break-words text-center font-titulo text-2xl leading-tight">{cerveja.nome}</h1>
      <p className="text-center text-sm text-texto-suave">
        Endereço: {cerveja.slug} (fixo) · Estoque físico: {cerveja.estoqueFisico} (muda em{" "}
        <Link href="/admin/estoque" className="underline">
          Estoque
        </Link>
        )
      </p>
      <FotoDaCerveja id={cerveja.id} imagemUrl={cerveja.imagemUrl} nome={cerveja.nome} />
      <FormularioDeCerveja
        categorias={categorias}
        categoriasIndisponiveis={listaDeCategorias.falhou}
        tentarDeNovoHref={`/admin/cervejas/${id}`}
        cerveja={cerveja}
      />
    </main>
  );
}
