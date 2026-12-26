import { render, screen } from "@testing-library/react";
import { SearchX } from "lucide-react";
import { describe, expect, it } from "vitest";
import { PaginaDeErro } from "./pagina-de-erro";
import { useFocoNoTitulo } from "./use-foco-no-titulo";

function ComFoco() {
  const ref = useFocoNoTitulo();
  return <PaginaDeErro icone={SearchX} titulo="Algo deu errado" tituloRef={ref} focarTitulo />;
}

describe("foco no título da PaginaDeErro", () => {
  it("com o gancho, o foco vai ao h1 quando a página monta", () => {
    render(<ComFoco />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("sem o gancho (404 de navegação comum), o foco não é roubado e o h1 fica fora do Tab", () => {
    render(<PaginaDeErro icone={SearchX} titulo="Página não encontrada" />);

    const titulo = screen.getByRole("heading", { level: 1 });
    expect(titulo).not.toHaveFocus();
    expect(titulo).not.toHaveAttribute("tabindex");
  });
});
