import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProdutoHeader } from "./produto-header";

describe("ProdutoHeader", () => {
  it("tem o botão Voltar e não repete a Geladeira (ela fica na barra de abas)", () => {
    render(<ProdutoHeader />);

    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/catalogo");
    expect(screen.queryByRole("link", { name: /Geladeira/ })).not.toBeInTheDocument();
  });

  it("mostra o logo centralizado e não mostra o ícone da conta", () => {
    render(<ProdutoHeader />);

    expect(screen.getByRole("link", { name: "Leguelé Beer, início" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("link", { name: "Minha conta" })).not.toBeInTheDocument();
  });

  it("o destino do Voltar pode mudar", () => {
    render(<ProdutoHeader voltarHref="/" />);

    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/");
  });

  describe("Voltar", () => {
    const origem = window.location.origin;
    const definir = (referrer: string, historico: number, carga?: string) => {
      Object.defineProperty(document, "referrer", { value: referrer, configurable: true });
      Object.defineProperty(window.history, "length", { value: historico, configurable: true });
      vi.spyOn(performance, "getEntriesByType").mockReturnValue(
        carga ? ([{ name: `${origem}${carga}` }] as unknown as PerformanceEntryList) : [],
      );
    };
    afterEach(() => {
      Object.defineProperty(document, "referrer", { value: "", configurable: true });
      window.history.pushState({}, "", "/");
      vi.restoreAllMocks();
    });

    it("depois de navegar no app (a página atual não é a da carga) volta pelo histórico", async () => {
      const voltar = vi.spyOn(window.history, "back").mockImplementation(() => undefined);
      window.history.pushState({}, "", "/catalogo/mare-alta");
      definir("", 3, "/");
      render(<ProdutoHeader />);

      await userEvent.click(screen.getByRole("link", { name: "Voltar" }));

      expect(voltar).toHaveBeenCalledOnce();
    });

    it("aba nova (histórico de 1) cai no catálogo: o botão não fica morto", async () => {
      const voltar = vi.spyOn(window.history, "back").mockImplementation(() => undefined);
      definir(`${origem}/`, 1);
      render(<ProdutoHeader />);

      const link = screen.getByRole("link", { name: "Voltar" });
      expect(link).toHaveAttribute("href", "/catalogo");
      await userEvent.click(link);

      expect(voltar).not.toHaveBeenCalled();
    });

    it("link direto, sem página anterior do site, segue o link para o catálogo", async () => {
      const voltar = vi.spyOn(window.history, "back").mockImplementation(() => undefined);
      definir("", 4);
      render(<ProdutoHeader />);

      await userEvent.click(screen.getByRole("link", { name: "Voltar" }));

      expect(voltar).not.toHaveBeenCalled();
    });

    it("Ctrl ou Cmd e clique do meio deixam o navegador abrir o link, sem voltar na história", async () => {
      const voltar = vi.spyOn(window.history, "back").mockImplementation(() => undefined);
      window.history.pushState({}, "", "/catalogo/mare-alta");
      definir("", 3, "/");
      render(<ProdutoHeader />);
      const link = screen.getByRole("link", { name: "Voltar" });

      fireEvent.click(link, { ctrlKey: true });
      fireEvent.click(link, { metaKey: true });
      fireEvent.click(link, { button: 1 });

      expect(voltar).not.toHaveBeenCalled();
    });
  });
});
