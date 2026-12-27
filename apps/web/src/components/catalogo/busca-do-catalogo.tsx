import type { CatalogoQuery } from "@leguele/shared";
import { Search } from "lucide-react";
import { paraQueryString } from "@/lib/catalogo/url";

const ID_DO_AVISO = "busca-aviso";

/**
 * Busca por texto: formulário GET de /catalogo, sem JavaScript e sem busca a cada tecla. Categoria, ordem e
 * filtros vão em campos escondidos para a busca valer junto com eles. `termoCurto` é o que a API ignorou
 * (menos de 2 letras): o campo mantém o texto e avisa.
 */
export function BuscaDoCatalogo({
  query,
  termoCurto,
}: {
  query: CatalogoQuery;
  termoCurto?: string;
}) {
  const escondidos = Array.from(
    new URLSearchParams(paraQueryString({ ...query, busca: undefined })),
  );

  return (
    <form action="/catalogo" method="get" role="search" className="flex flex-col gap-1">
      {escondidos.map(([nome, valor]) => (
        <input key={nome} type="hidden" name={nome} value={valor} />
      ))}
      <label htmlFor="busca-catalogo" className="sr-only">
        Buscar cerveja
      </label>
      <div className="flex gap-2">
        <input
          id="busca-catalogo"
          type="search"
          name="busca"
          maxLength={60}
          autoComplete="off"
          placeholder="Buscar cerveja"
          defaultValue={query.busca ?? termoCurto ?? ""}
          {...(termoCurto
            ? { "aria-invalid": true, "aria-describedby": ID_DO_AVISO, autoFocus: true }
            : {})}
          className="min-h-11 min-w-0 flex-1 rounded-full border-2 border-borda bg-fundo/60 px-4 text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
        />
        <button
          type="submit"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primaria px-4 font-semibold text-fundo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
        >
          <Search aria-hidden="true" className="size-5" />
          Buscar
        </button>
      </div>
      {termoCurto ? (
        <p id={ID_DO_AVISO} className="px-2 text-sm text-erro">
          Digite ao menos 2 letras
        </p>
      ) : null}
    </form>
  );
}
