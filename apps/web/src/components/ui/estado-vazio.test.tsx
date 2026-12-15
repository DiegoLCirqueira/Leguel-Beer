import { render, screen } from "@testing-library/react";
import { Inbox } from "lucide-react";
import { describe, expect, it } from "vitest";
import { EstadoVazio } from "./estado-vazio";

describe("EstadoVazio", () => {
  it("mostra o título e o apoio, com o ícone só como decoração", () => {
    const { container } = render(
      <EstadoVazio
        icone={Inbox}
        titulo="Nenhum pedido ainda."
        texto="Quando chegarem, aparecem aqui."
      />,
    );

    expect(screen.getByText("Nenhum pedido ainda.")).toBeInTheDocument();
    expect(screen.getByText("Quando chegarem, aparecem aqui.")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("o apoio e a ação são opcionais", () => {
    render(<EstadoVazio icone={Inbox} titulo="Nada por aqui." />);

    expect(screen.getByText("Nada por aqui.")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("mostra a ação quando vem uma", () => {
    render(<EstadoVazio icone={Inbox} titulo="Nada" acao={<a href="/novo">Criar</a>} />);

    expect(screen.getByRole("link", { name: "Criar" })).toHaveAttribute("href", "/novo");
  });
});
