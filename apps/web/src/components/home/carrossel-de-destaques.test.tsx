import type { CervejaCard } from "@leguele/shared";
import { fireEvent, render as renderRtl, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import { CarrosselDeDestaques } from "./carrossel-de-destaques";

const cerveja = (id: string): CervejaCard => ({
  id,
  slug: id,
  nome: `Cerveja ${id}`,
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 55,
  volumeMl: 500,
  precoCentavos: 3200,
  destaque: true,
  quantidadeDisponivel: 5,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
});

const SEIS = ["a", "b", "c", "d", "e", "f"].map(cerveja);

function abrir() {
  renderRtl(<CarrosselDeDestaques itens={SEIS} />, { wrapper: GeladeiraProvider });
  const lista = screen.getByRole("list");
  // O jsdom não mede nada: a página tem 300 px e a rolagem é só um número.
  Object.defineProperty(lista, "clientWidth", { value: 300, configurable: true });
  lista.scrollTo = vi.fn() as unknown as typeof lista.scrollTo;
  return lista;
}

describe("CarrosselDeDestaques", () => {
  beforeEach(() => {
    window.matchMedia = ((consulta: string) => ({
      matches: false,
      media: consulta,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
  });

  it("tem um ponto clicável por página de 2 cards, com nome acessível e o atual marcado", () => {
    abrir();

    const pontos = screen.getAllByRole("button", { name: /^Destaques, página/ });
    expect(pontos.map((p) => p.getAttribute("aria-label"))).toEqual([
      "Destaques, página 1 de 3",
      "Destaques, página 2 de 3",
      "Destaques, página 3 de 3",
    ]);
    expect(pontos[0]).toHaveAttribute("aria-current", "true");
    expect(pontos[1]).not.toHaveAttribute("aria-current");
  });

  it("tocar no ponto leva à página de 2 cards correspondente", async () => {
    const lista = abrir();

    await userEvent.click(screen.getByRole("button", { name: "Destaques, página 3 de 3" }));

    expect(lista.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ left: 600 }));
  });

  it("o ponto atual acompanha a rolagem", () => {
    const lista = abrir();

    lista.scrollLeft = 300;
    fireEvent.scroll(lista);

    expect(screen.getByRole("button", { name: "Destaques, página 2 de 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("arrastar com o mouse rola a lista, e o fim do arrasto não abre o card", () => {
    const lista = abrir();
    const link = screen.getByRole("link", { name: "Cerveja a" });

    fireEvent.pointerDown(lista, { pointerType: "mouse", pointerId: 1, clientX: 200, button: 0 });
    fireEvent.pointerMove(lista, {
      pointerType: "mouse",
      pointerId: 1,
      clientX: 120,
      buttons: 1,
    });
    expect(lista.scrollLeft).toBe(80);
    fireEvent.pointerUp(lista, { pointerType: "mouse", pointerId: 1, clientX: 120 });
    const clique = fireEvent.click(link);

    expect(clique).toBe(false); // preventDefault: o arrasto não navega
  });

  it("um clique sem arrasto continua abrindo o card", () => {
    const lista = abrir();
    const link = screen.getByRole("link", { name: "Cerveja a" });

    fireEvent.pointerDown(lista, { pointerType: "mouse", pointerId: 1, clientX: 200, button: 0 });
    fireEvent.pointerUp(lista, { pointerType: "mouse", pointerId: 1, clientX: 200 });

    expect(fireEvent.click(link)).toBe(true);
  });

  it("soltar o botão fora da lista encerra o arrasto: mover de volta com o botão solto não rola", () => {
    const lista = abrir();

    fireEvent.pointerDown(lista, { pointerType: "mouse", pointerId: 1, clientX: 200, button: 0 });
    fireEvent.pointerMove(lista, {
      pointerType: "mouse",
      pointerId: 1,
      clientX: 150,
      buttons: 1,
    });
    expect(lista.scrollLeft).toBe(50);
    // O botão foi solto fora da lista: não chega pointerup, e o mouse volta passando por cima.
    fireEvent.pointerMove(lista, { pointerType: "mouse", pointerId: 1, clientX: 100, buttons: 0 });

    expect(lista.scrollLeft).toBe(50);
  });

  it("captura o ponteiro só quando o arrasto começa, para o clique simples ainda chegar ao card", () => {
    const lista = abrir();
    lista.setPointerCapture = vi.fn();

    fireEvent.pointerDown(lista, { pointerType: "mouse", pointerId: 7, clientX: 200, button: 0 });
    expect(lista.setPointerCapture).not.toHaveBeenCalled();
    fireEvent.pointerMove(lista, {
      pointerType: "mouse",
      pointerId: 7,
      clientX: 150,
      buttons: 1,
    });

    expect(lista.setPointerCapture).toHaveBeenCalledWith(7);
  });
});
