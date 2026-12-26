import type { CervejaDetalhe } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const buscar = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ usePathname: () => "/catalogo/mare-alta" }));
vi.mock("@/lib/catalogo/cerveja", () => ({ buscarCerveja: buscar }));

import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import Produto, { generateMetadata } from "./page";

const cerveja: CervejaDetalhe = {
  id: "1",
  slug: "mare-alta",
  nome: "Maré Alta",
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 65,
  volumeMl: 330,
  precoCentavos: 3200,
  destaque: true,
  quantidadeDisponivel: 12,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
  descricao: null,
  precoAnteriorCentavos: null,
  descontoPercentual: null,
};

const abrir = async (slug: string) =>
  render(await Produto({ params: Promise.resolve({ slug }) }), { wrapper: GeladeiraProvider });

const expectRetryMarcado = () => {
  expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
    "data-tentar-de-novo",
  );
  // O aviso é só o texto: o retry fica fora do role=alert.
  expect(screen.getByRole("alert").querySelector("a")).toBeNull();
};

describe("/catalogo/[slug]", () => {
  beforeEach(() => buscar.mockReset());

  it("busca a cerveja pelo slug da URL e mostra a página dela", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cerveja });

    await abrir("mare-alta");

    expect(buscar).toHaveBeenCalledWith("mare-alta");
    expect(screen.getByRole("heading", { level: 1, name: "Maré Alta" })).toBeInTheDocument();
  });

  it("slug inexistente ou de cerveja inativa mostra Cerveja não encontrada", async () => {
    buscar.mockResolvedValue({ tipo: "nao-encontrada" });

    await abrir("nao-existe");

    expect(
      screen.getByRole("heading", { level: 1, name: "Cerveja não encontrada" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver catálogo" })).toBeInTheDocument();
  });

  it("se a API responde 429 diz que são muitas tentativas, com Tentar de novo", async () => {
    buscar.mockResolvedValue({ tipo: "limite" });

    await abrir("mare-alta");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Muitas tentativas. Aguarde um minuto e tente de novo.",
    );
    expectRetryMarcado();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/catalogo/mare-alta",
    );
    expect(screen.getByRole("alert").querySelector("a")).toBeNull();
  });

  it("se a API falha mostra o erro com Tentar de novo na mesma página, sem lançar", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });

    await abrir("mare-alta");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar a cerveja agora.",
    );
    expectRetryMarcado();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/catalogo/mare-alta",
    );
    expect(screen.getByRole("alert").querySelector("a")).toBeNull();
  });

  it("o título e a descrição da página são da cerveja, com a foto no compartilhamento", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      cerveja: {
        ...cerveja,
        descricao: "Cítrica e resinosa.",
        imagemUrl: "/cervejas/mare-alta.webp",
      },
    });

    const m = await generateMetadata({ params: Promise.resolve({ slug: "mare-alta" }) });

    expect(m.title).toBe("Maré Alta | Leguelé Beer");
    expect(m.description).toBe("Cítrica e resinosa.");
    expect(m.openGraph).toMatchObject({ images: [{ url: "/cervejas/mare-alta.webp" }] });
  });

  it("sem descrição usa estilo, teor e volume; cerveja que não existe fica fora dos buscadores", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cerveja });
    const sem = await generateMetadata({ params: Promise.resolve({ slug: "mare-alta" }) });
    expect(sem.description).toBe("Maré Alta: American IPA, 6,5% de álcool, 330 ml.");

    buscar.mockResolvedValue({ tipo: "nao-encontrada" });
    const nao = await generateMetadata({ params: Promise.resolve({ slug: "x" }) });
    expect(nao.title).toBe("Cerveja não encontrada | Leguelé Beer");
    expect(nao.robots).toEqual({ index: false });
  });
});
