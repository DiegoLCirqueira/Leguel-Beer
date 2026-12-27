import type { CervejaCard } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const buscar = vi.hoisted(() => vi.fn());
vi.mock("@/lib/catalogo/mesmo-estilo", () => ({ buscarDoMesmoEstilo: buscar }));
vi.mock("next/navigation", () => ({ usePathname: () => "/catalogo/mare-alta" }));

import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import { SugestoesDoMesmoEstilo } from "./sugestoes-do-mesmo-estilo";

const card = (slug: string, nome: string): CervejaCard => ({
  id: slug,
  slug,
  nome,
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 65,
  volumeMl: 330,
  precoCentavos: 3200,
  destaque: false,
  quantidadeDisponivel: 5,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
});

const abrir = async () =>
  render(await SugestoesDoMesmoEstilo({ categoria: "ipa", slugAtual: "mare-alta" }), {
    wrapper: GeladeiraProvider,
  });

describe("SugestoesDoMesmoEstilo", () => {
  beforeEach(() => buscar.mockReset());

  it("busca pela categoria e mostra os cards sob o título 'Do mesmo estilo'", async () => {
    buscar.mockResolvedValue([card("onda", "Onda Cheia"), card("ressaca", "Ressaca")]);

    await abrir();

    expect(buscar).toHaveBeenCalledWith("ipa", "mare-alta");
    const bloco = screen.getByRole("region", { name: "Do mesmo estilo" });
    expect(within(bloco).getByRole("link", { name: "Onda Cheia" })).toHaveAttribute(
      "href",
      "/catalogo/onda",
    );
    expect(within(bloco).getByRole("link", { name: "Ressaca" })).toBeInTheDocument();
  });

  it("sem sugestões, o bloco some por inteiro (nada de título solto nem erro)", async () => {
    buscar.mockResolvedValue([]);

    const { container } = await abrir();

    expect(container).toBeEmptyDOMElement();
  });
});
