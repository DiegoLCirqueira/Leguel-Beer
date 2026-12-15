import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/conta" }));

import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import ContaLayout from "./layout";

describe("layout da Conta", () => {
  it("tem o Voltar à esquerda no lugar do perfil e a barra de abas sem nenhuma aba ativa", () => {
    render(
      <GeladeiraProvider>
        <ContaLayout>
          <main>Conteúdo</main>
        </ContaLayout>
      </GeladeiraProvider>,
    );

    expect(screen.getByRole("link", { name: "Voltar" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Minha conta" })).not.toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("Conteúdo");
    const barra = screen.getByRole("navigation", { name: "Principal" });
    for (const aba of within(barra).getAllByRole("link")) {
      expect(aba).not.toHaveAttribute("aria-current");
    }
  });
});
