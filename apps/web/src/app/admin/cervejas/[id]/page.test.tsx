import type { CervejaDoAdmin } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar, catalogo, editar, enviarFoto, comprimir, atualizar, empurrar } =
  vi.hoisted(() => ({
    empurrar: vi.fn(),
    lerToken: vi.fn(),
    buscar: vi.fn(),
    catalogo: vi.fn(),
    editar: vi.fn(),
    enviarFoto: vi.fn(),
    comprimir: vi.fn(),
    atualizar: vi.fn(),
  }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/cervejas", () => ({ buscarCervejaDoAdmin: buscar }));
vi.mock("@/lib/admin/categorias", () => ({ buscarCategorias: catalogo }));
vi.mock("../actions", () => ({ editarCervejaAction: editar, enviarFotoAction: enviarFoto }));
vi.mock("@/lib/admin/comprimir-foto", () => ({ comprimirFotoParaWebp: comprimir }));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  useRouter: () => ({ push: empurrar, refresh: atualizar }),
}));

import EditarProduto from "./page";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const cerveja: CervejaDoAdmin = {
  id: ID,
  slug: "mare-alta",
  nome: "Maré Alta",
  categoria: { slug: "ipa", nome: "IPAs" },
  estilo: "American IPA",
  descricao: "Cítrica.",
  notasDeSabor: null,
  precoCentavos: 2490,
  precoAnteriorCentavos: 2990,
  volumeMl: 500,
  teorAlcoolico: 6.5,
  ibu: 40,
  estoqueFisico: 28,
  estoqueMinimo: 6,
  destaque: true,
  ativa: true,
  imagemUrl: "/cervejas/mare-alta.webp",
  cadastradaEm: "2026-11-01T12:00:00.000Z",
};
const abrir = async () => render(await EditarProduto({ params: Promise.resolve({ id: ID }) }));

describe("/admin/cervejas/[id]", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "ok", cerveja });
    catalogo.mockResolvedValue({
      tipo: "ok",
      categorias: [
        { id: "ipa", slug: "ipa", nome: "IPAs", ordem: 1, totalDeCervejas: 3, cervejasAtivas: 3 },
      ],
    });
    editar.mockReset();
    enviarFoto.mockReset();
    comprimir.mockReset();
    atualizar.mockReset();
  });

  it("sem sessão vai a entrar; cerveja inexistente dá 404", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow(`REDIRECT:/entrar?retorno=%2Fadmin%2Fcervejas%2F${ID}`);
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "nao-encontrado" });
    await expect(abrir()).rejects.toThrow("NOT_FOUND");
  });

  it("vem preenchida com os dados, sem campo de estoque inicial, e mostra o slug fixo", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Maré Alta" })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Nome/)).toHaveValue("Maré Alta");
    expect(screen.getByLabelText(/^Preço \(R\$\)/)).toHaveValue("24,90");
    expect(screen.getByLabelText(/^Preço anterior/)).toHaveValue("29,90");
    expect(screen.getByLabelText(/^Teor alcoólico/)).toHaveValue("6,5");
    expect(screen.getByLabelText(/^Destaque/)).toBeChecked();
    expect(screen.queryByLabelText(/^Estoque inicial/)).not.toBeInTheDocument();
    expect(screen.getByText(/mare-alta/)).toBeInTheDocument();
    expect(screen.getByText(/Estoque físico: 28/)).toBeInTheDocument();
  });

  it("salvar manda a edição sem estoque inicial; desativar manda ativa=false", async () => {
    editar.mockResolvedValue({ tipo: "ok" });
    await abrir();

    await userEvent.click(screen.getByLabelText(/^Disponível no catálogo/));
    await userEvent.click(screen.getByRole("button", { name: "Salvar produto" }));

    expect(editar).toHaveBeenCalledTimes(1);
    const [id, dados] = editar.mock.calls[0]!;
    expect(id).toBe(ID);
    expect(dados).toMatchObject({
      nome: "Maré Alta",
      ativa: false,
      precoCentavos: 2490,
      precoAnteriorCentavos: 2990,
    });
    expect(dados).not.toHaveProperty("estoqueInicial");
    await vi.waitFor(() => expect(atualizar).toHaveBeenCalled());
  });

  it("a foto é convertida para WebP no navegador e enviada pelo servidor do site", async () => {
    const webp = new File([new Uint8Array([1, 2, 3])], "foto.webp", { type: "image/webp" });
    comprimir.mockResolvedValue(webp);
    enviarFoto.mockResolvedValue({ tipo: "ok" });
    await abrir();

    const original = new File([new Uint8Array([9])], "foto.png", { type: "image/png" });
    await userEvent.upload(screen.getByLabelText("Trocar foto"), original);

    expect(comprimir).toHaveBeenCalledWith(original);
    await vi.waitFor(() => expect(enviarFoto).toHaveBeenCalled());
    const [id, dados] = enviarFoto.mock.calls[0]!;
    expect(id).toBe(ID);
    expect((dados as FormData).get("foto")).toBe(webp);
    await vi.waitFor(() => expect(atualizar).toHaveBeenCalled());
  });

  it("foto que não dá para comprimir em 40 KB mostra o aviso e não envia", async () => {
    comprimir.mockResolvedValue(undefined);
    await abrir();

    await userEvent.upload(
      screen.getByLabelText("Trocar foto"),
      new File([new Uint8Array([9])], "foto.png", { type: "image/png" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível reduzir a foto");
    expect(enviarFoto).not.toHaveBeenCalled();
  });

  it("recusa da API na foto mostra a mensagem", async () => {
    comprimir.mockResolvedValue(new File([new Uint8Array([1])], "f.webp", { type: "image/webp" }));
    enviarFoto.mockResolvedValue({
      tipo: "recusado",
      mensagem: "A foto precisa ser um WebP de até 40 KB.",
    });
    await abrir();

    await userEvent.upload(
      screen.getByLabelText("Trocar foto"),
      new File([new Uint8Array([9])], "foto.png", { type: "image/png" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A foto precisa ser um WebP de até 40 KB.",
    );
  });

  it("foto com a sessão sem permissão no armazenamento leva a entrar e volta à cerveja", async () => {
    comprimir.mockResolvedValue(new File([new Uint8Array([1])], "f.webp", { type: "image/webp" }));
    enviarFoto.mockResolvedValue({ tipo: "sem-sessao" });
    await abrir();

    await userEvent.upload(
      screen.getByLabelText("Trocar foto"),
      new File([new Uint8Array([9])], "foto.png", { type: "image/png" }),
    );

    await vi.waitFor(() =>
      expect(empurrar).toHaveBeenCalledWith(`/entrar?retorno=%2Fadmin%2Fcervejas%2F${ID}`),
    );
  });

  it("se GET /admin/categorias falha, avisa no formulário e Tentar de novo volta a esta cerveja", async () => {
    catalogo.mockResolvedValue({ tipo: "erro" });

    await abrir();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Não foi possível carregar as categorias.",
    );
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      `/admin/cervejas/${ID}`,
    );
  });
});

describe("/admin/cervejas/[id]: falha ao carregar", () => {
  it("o Tentar de novo volta à mesma página e leva a marca do foco", async () => {
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    const retry = screen.getByRole("link", { name: "Tentar de novo" });
    expect(retry).toHaveAttribute("href", `/admin/cervejas/${ID}`);
    expect(retry).toHaveAttribute("data-tentar-de-novo");
    // O aviso é só o texto: o link de retry fica fora do role=alert.
    const alertaDaFalha = screen.getByRole("alert");
    expect(alertaDaFalha).toHaveTextContent("Não foi possível carregar");
    expect(alertaDaFalha.querySelector("a")).toBeNull();
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});
