import type { CervejaDetalhe } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const buscar = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ usePathname: () => "/catalogo/mare-alta" }));
const freteGratis = vi.hoisted(() => vi.fn());
vi.mock("@/lib/catalogo/cerveja", () => ({ buscarCerveja: buscar }));
vi.mock("@/lib/entrega/frete-gratis", () => ({ buscarFreteGratisMinimo: freteGratis }));
const sugestoes = vi.hoisted(() =>
  vi.fn<(props: { categoria: string; slugAtual: string }) => null>(() => null),
);
vi.mock("@/components/produto/sugestoes-do-mesmo-estilo", () => ({
  SugestoesDoMesmoEstilo: sugestoes,
}));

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

  it("passa o limite do frete grátis da API para a linha da página", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cerveja });
    freteGratis.mockResolvedValue(20000);

    await abrir("mare-alta");

    expect(screen.getByRole("link", { name: /frete grátis/i })).toHaveTextContent("R$ 200,00");
  });

  it("se a configuração da API falha, a página abre com a linha fixa de R$ 150,00", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cerveja });
    freteGratis.mockResolvedValue(null);

    await abrir("mare-alta");

    expect(screen.getByText("Frete grátis em compras a partir de R$ 150,00")).toBeInTheDocument();
  });

  it("busca o limite do frete grátis junto com a cerveja, sem esperar uma pela outra", async () => {
    let liberar: (r: unknown) => void = () => undefined;
    buscar.mockReturnValue(new Promise((resolve) => (liberar = resolve)));
    freteGratis.mockResolvedValue(15000);
    freteGratis.mockClear();

    const pagina = Produto({ params: Promise.resolve({ slug: "mare-alta" }) });
    await new Promise((r) => setTimeout(r, 0));

    // A cerveja ainda não respondeu e o limite já foi pedido.
    expect(freteGratis).toHaveBeenCalledTimes(1);
    liberar({ tipo: "ok", cerveja });
    await pagina;
  });

  it("monta as sugestões do mesmo estilo com a categoria e o slug da cerveja", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cerveja });
    sugestoes.mockClear();

    await abrir("mare-alta");

    expect(sugestoes).toHaveBeenCalled();
    expect(sugestoes.mock.calls[0]?.[0]).toEqual({ categoria: "ipa", slugAtual: "mare-alta" });
  });

  it("não monta as sugestões quando a cerveja não é encontrada", async () => {
    buscar.mockResolvedValue({ tipo: "nao-encontrada" });
    sugestoes.mockClear();

    await abrir("nada");

    expect(sugestoes).not.toHaveBeenCalled();
  });
});
