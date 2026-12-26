import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FocoAposTentarDeNovo } from "./foco-apos-tentar-de-novo";

function Pagina({ comErro, texto = "Falhou." }: { comErro: boolean; texto?: string }) {
  return (
    <main>
      <h1>Meus pedidos</h1>
      <button type="button">Outro botão</button>
      {comErro ? (
        <>
          <p key={texto}>{texto}</p>
          <a href="#tentar" data-tentar-de-novo>
            Tentar de novo
          </a>
        </>
      ) : (
        <p>Nenhum pedido ainda.</p>
      )}
    </main>
  );
}

describe("FocoAposTentarDeNovo", () => {
  it("quando o Tentar de novo dá certo e o link some, o foco vai ao título da página, e não ao body", async () => {
    const { rerender } = render(
      <>
        <FocoAposTentarDeNovo />
        <Pagina comErro />
      </>,
    );
    await userEvent.click(screen.getByRole("link", { name: "Tentar de novo" }));
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveFocus();

    await act(async () => {
      rerender(
        <>
          <FocoAposTentarDeNovo />
          <Pagina comErro={false} />
        </>,
      );
    });

    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1, name: "Meus pedidos" })).toHaveFocus(),
    );
  });

  it("quando a nova tentativa falha de novo, o link continua e o foco fica nele", async () => {
    const { rerender } = render(
      <>
        <FocoAposTentarDeNovo />
        <Pagina comErro />
      </>,
    );
    const link = screen.getByRole("link", { name: "Tentar de novo" });
    await userEvent.click(link);

    await act(async () => {
      rerender(
        <>
          <FocoAposTentarDeNovo />
          <Pagina comErro texto="Falhou de novo." />
        </>,
      );
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(screen.getByText("Falhou de novo.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveFocus();
    expect(screen.getByRole("heading", { level: 1 })).not.toHaveFocus();
  });

  it("sem clicar num Tentar de novo, a mudança da página não mexe no foco", async () => {
    const { rerender } = render(
      <>
        <FocoAposTentarDeNovo />
        <Pagina comErro />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Outro botão" }));

    await act(async () => {
      rerender(
        <>
          <FocoAposTentarDeNovo />
          <Pagina comErro={false} />
        </>,
      );
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(screen.getByRole("heading", { level: 1 })).not.toHaveFocus();
  });
});
