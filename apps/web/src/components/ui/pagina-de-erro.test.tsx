import { render, screen } from "@testing-library/react";
import { SearchX } from "lucide-react";
import { describe, expect, it } from "vitest";
import { PaginaDeErro } from "./pagina-de-erro";

describe("PaginaDeErro", () => {
  it("é o main da página, com o título em h1, o apoio e o botão de voltar ao início", () => {
    render(
      <PaginaDeErro icone={SearchX} titulo="Página não encontrada" texto="Volte ao início." />,
    );

    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Página não encontrada" })).toBeVisible();
    expect(screen.getByText("Volte ao início.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute("href", "/");
  });

  it("o ícone é só decoração", () => {
    const { container } = render(<PaginaDeErro icone={SearchX} titulo="Ops" />);

    expect(container.querySelector("main svg[aria-hidden='true']")).not.toBeNull();
  });

  it("mostra a ação extra antes do voltar ao início", () => {
    render(
      <PaginaDeErro
        icone={SearchX}
        titulo="Ops"
        acao={<button type="button">Tentar de novo</button>}
      />,
    );

    const [tentar, voltar] = [
      screen.getByRole("button", { name: "Tentar de novo" }),
      screen.getByRole("link", { name: "Voltar ao início" }),
    ];
    expect(tentar.compareDocumentPosition(voltar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("o título cabe em telas estreitas: quebra a palavra e esconde as faíscas abaixo de 360 px", () => {
    const { container } = render(<PaginaDeErro icone={SearchX} titulo="Página não encontrada" />);

    // Em 195 px o título vazava 19 px na vitrine (E2E card-cerveja).
    const titulo = container.querySelector("h1")?.parentElement;
    expect(titulo?.className).toContain("max-[359px]:[&_svg]:hidden");
    expect(titulo?.className).toContain("[&_h1_span]:[overflow-wrap:anywhere]");
  });
});
