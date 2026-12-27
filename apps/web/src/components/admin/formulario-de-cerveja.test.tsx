import type { CervejaDoAdmin } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { criar, editar, atualizar } = vi.hoisted(() => ({
  criar: vi.fn(),
  editar: vi.fn(),
  atualizar: vi.fn(),
}));
vi.mock("@/app/admin/cervejas/actions", () => ({
  criarCervejaAction: criar,
  editarCervejaAction: editar,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: atualizar, push: vi.fn() }) }));

import { FormularioDeCerveja } from "./formulario-de-cerveja";

const cerveja: CervejaDoAdmin = {
  id: "c1",
  slug: "mare-alta",
  nome: "Maré Alta",
  categoria: { slug: "ipa", nome: "IPAs" },
  estilo: "American IPA",
  descricao: "Uma IPA de respeito.",
  notasDeSabor: null,
  precoCentavos: 3200,
  precoAnteriorCentavos: null,
  volumeMl: 330,
  teorAlcoolico: 6.5,
  ibu: 65,
  estoqueFisico: 10,
  estoqueMinimo: 6,
  destaque: false,
  ativa: true,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
};
const categorias = [{ slug: "ipa", nome: "IPAs" }];

beforeEach(() => vi.clearAllMocks());

describe("FormularioDeCerveja: falhas do servidor ao salvar", () => {
  it("o limite de escritas pede para esperar um minuto, sem apagar o que foi digitado", async () => {
    editar.mockResolvedValue({ tipo: "limite" });
    render(<FormularioDeCerveja categorias={categorias} cerveja={cerveja} />);

    await userEvent.click(screen.getByRole("button", { name: "Salvar produto" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Muitas tentativas. Aguarde um minuto e tente de novo.",
    );
    expect(screen.getByLabelText(/^Nome/)).toHaveValue("Maré Alta");
    expect(atualizar).not.toHaveBeenCalled();
  });

  it("erro genérico segue pedindo para tentar de novo", async () => {
    editar.mockResolvedValue({ tipo: "erro" });
    render(<FormularioDeCerveja categorias={categorias} cerveja={cerveja} />);

    await userEvent.click(screen.getByRole("button", { name: "Salvar produto" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível salvar. Tente de novo.",
    );
  });
});

describe("FormularioDeCerveja: erro de campo anunciado e com foco", () => {
  it("cadastro vazio: o foco vai ao primeiro campo inválido (nome), que aponta para a mensagem", async () => {
    render(<FormularioDeCerveja categorias={categorias} />);

    await userEvent.click(screen.getByRole("button", { name: "Salvar produto" }));

    const nome = screen.getByLabelText(/Nome/);
    expect(nome).toHaveFocus();
    expect(nome).toHaveAttribute("aria-invalid", "true");
    expect(nome).toHaveAccessibleDescription(/\S/);
  });

  it("só o preço inválido: o foco vai ao preço, e os campos certos não ficam marcados", async () => {
    render(<FormularioDeCerveja categorias={categorias} cerveja={cerveja} />);
    const preco = screen.getByLabelText(/Preço \(R\$\) \*/);
    await userEvent.clear(preco);

    await userEvent.click(screen.getByRole("button", { name: "Salvar produto" }));

    expect(preco).toHaveFocus();
    expect(preco).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/Nome/)).not.toHaveAttribute("aria-invalid");
  });
});

describe("FormularioDeCerveja: categorias indisponíveis", () => {
  it("sem a lista de categorias avisa em role=status e oferece Tentar de novo, fora do aviso", () => {
    render(
      <FormularioDeCerveja
        categorias={[]}
        categoriasIndisponiveis
        tentarDeNovoHref="/admin/cervejas/nova"
      />,
    );

    const aviso = screen.getByRole("status");
    expect(aviso).toHaveTextContent("Não foi possível carregar as categorias.");
    const tentar = screen.getByRole("link", { name: "Tentar de novo" });
    expect(tentar).toHaveAttribute("href", "/admin/cervejas/nova");
    expect(tentar).toHaveAttribute("data-tentar-de-novo");
    expect(aviso).not.toContainElement(tentar);
  });

  it("com as categorias, não há aviso", () => {
    render(<FormularioDeCerveja categorias={categorias} />);

    expect(screen.queryByText("Não foi possível carregar as categorias.")).toBeNull();
    expect(screen.queryByRole("link", { name: "Tentar de novo" })).toBeNull();
  });
});
