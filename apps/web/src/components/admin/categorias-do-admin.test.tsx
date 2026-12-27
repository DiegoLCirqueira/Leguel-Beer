import type { CategoriaDoAdmin } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { criar, editar, apagar, atualizar, empurrar } = vi.hoisted(() => ({
  criar: vi.fn(),
  editar: vi.fn(),
  apagar: vi.fn(),
  atualizar: vi.fn(),
  empurrar: vi.fn(),
}));
vi.mock("@/app/admin/categorias/actions", () => ({
  criarCategoriaAction: criar,
  editarCategoriaAction: editar,
  apagarCategoriaAction: apagar,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: atualizar, push: empurrar }) }));

import { CategoriasDoAdmin } from "./categorias-do-admin";

const ID_A = "0f8fad5b-d9cb-469f-a165-70867728950e";
const ID_B = "1f8fad5b-d9cb-469f-a165-70867728950e";
const categorias: CategoriaDoAdmin[] = [
  { id: ID_A, slug: "ipa", nome: "IPAs", ordem: 1, totalDeCervejas: 3, cervejasAtivas: 2 },
  { id: ID_B, slug: "sour", nome: "Sours", ordem: 2, totalDeCervejas: 0, cervejasAtivas: 0 },
];
const linha = (nome: string) => screen.getByRole("listitem", { name: nome });

beforeEach(() => {
  criar.mockReset();
  editar.mockReset();
  apagar.mockReset();
  atualizar.mockReset();
  empurrar.mockReset();
});

describe("CategoriasDoAdmin: lista", () => {
  it("mostra nome, ordem e quantas cervejas (e quantas ativas); o slug não aparece", () => {
    render(<CategoriasDoAdmin categorias={categorias} />);

    expect(linha("IPAs")).toHaveTextContent("Ordem 1");
    expect(linha("IPAs")).toHaveTextContent("3 cervejas (2 ativas)");
    expect(linha("Sours")).toHaveTextContent("0 cervejas");
    expect(screen.queryByText("ipa")).toBeNull();
  });

  it("sem categorias, diz que não há nenhuma", () => {
    render(<CategoriasDoAdmin categorias={[]} />);

    expect(screen.getByText("Nenhuma categoria ainda.")).toBeInTheDocument();
  });
});

describe("CategoriasDoAdmin: nova categoria", () => {
  it("cria com o nome (e a ordem, se informada), atualiza a lista, avisa e limpa o campo", async () => {
    criar.mockResolvedValue({ tipo: "ok", categoria: { ...categorias[1], id: "x" } });
    render(<CategoriasDoAdmin categorias={categorias} />);

    await userEvent.type(screen.getByLabelText("Nome da nova categoria"), "Lagers");
    await userEvent.type(screen.getByLabelText("Ordem (opcional)"), "5");
    await userEvent.click(screen.getByRole("button", { name: "Criar categoria" }));

    expect(criar).toHaveBeenCalledWith({ nome: "Lagers", ordem: 5 });
    expect(await screen.findByText("Categoria criada.")).toBeInTheDocument();
    expect(atualizar).toHaveBeenCalled();
    expect(screen.getByLabelText("Nome da nova categoria")).toHaveValue("");
  });

  it("sem ordem, manda só o nome (a API põe depois da última)", async () => {
    criar.mockResolvedValue({ tipo: "ok", categoria: categorias[1] });
    render(<CategoriasDoAdmin categorias={categorias} />);

    await userEvent.type(screen.getByLabelText("Nome da nova categoria"), "Lagers");
    await userEvent.click(screen.getByRole("button", { name: "Criar categoria" }));

    expect(criar).toHaveBeenCalledWith({ nome: "Lagers" });
  });

  it("nome vazio ou só símbolos: mensagem do schema no campo, foco nele, sem chamar a ação", async () => {
    render(<CategoriasDoAdmin categorias={categorias} />);
    const campo = screen.getByLabelText("Nome da nova categoria");

    await userEvent.type(campo, "!!!");
    await userEvent.click(screen.getByRole("button", { name: "Criar categoria" }));

    expect(criar).not.toHaveBeenCalled();
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveFocus();
    expect(campo).toHaveAccessibleDescription("O nome precisa ter letra ou número.");
  });

  it("ordem que não é número de 0 a 999: mensagem no campo da ordem, com foco, sem chamar a ação", async () => {
    render(<CategoriasDoAdmin categorias={categorias} />);
    await userEvent.type(screen.getByLabelText("Nome da nova categoria"), "Lagers");
    const ordem = screen.getByLabelText("Ordem (opcional)");

    await userEvent.type(ordem, "abc");
    await userEvent.click(screen.getByRole("button", { name: "Criar categoria" }));

    expect(criar).not.toHaveBeenCalled();
    expect(ordem).toHaveFocus();
    expect(ordem).toHaveAccessibleDescription("Informe uma ordem de 0 a 999.");

    await userEvent.clear(ordem);
    await userEvent.type(ordem, "1000");
    await userEvent.click(screen.getByRole("button", { name: "Criar categoria" }));
    expect(criar).not.toHaveBeenCalled();
  });

  it("nome repetido (409): a mensagem da API vai no campo, com foco; a lista não é recarregada", async () => {
    criar.mockResolvedValue({
      tipo: "recusado",
      mensagem: "Já existe uma categoria com este nome.",
    });
    render(<CategoriasDoAdmin categorias={categorias} />);
    const campo = screen.getByLabelText("Nome da nova categoria");

    await userEvent.type(campo, "IPAs");
    await userEvent.click(screen.getByRole("button", { name: "Criar categoria" }));

    expect(await screen.findByText("Já existe uma categoria com este nome.")).toBeInTheDocument();
    expect(campo).toHaveAccessibleDescription("Já existe uma categoria com este nome.");
    expect(campo).toHaveFocus();
    expect(atualizar).not.toHaveBeenCalled();
  });

  it("429 e falha: texto geral em role=alert, só no texto", async () => {
    criar.mockResolvedValueOnce({ tipo: "limite" });
    render(<CategoriasDoAdmin categorias={categorias} />);
    await userEvent.type(screen.getByLabelText("Nome da nova categoria"), "Lagers");
    await userEvent.click(screen.getByRole("button", { name: "Criar categoria" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Muitas tentativas. Aguarde um minuto e tente de novo.",
    );

    criar.mockResolvedValueOnce({ tipo: "erro" });
    await userEvent.click(screen.getByRole("button", { name: "Criar categoria" }));
    expect(await screen.findByText("Não foi possível salvar. Tente de novo.")).toBeInTheDocument();
    expect(within(screen.getByRole("alert")).queryByRole("button")).toBeNull();
  });
});

describe("CategoriasDoAdmin: editar", () => {
  it("abre os campos com os valores atuais e manda só o que mudou", async () => {
    editar.mockResolvedValue({ tipo: "ok", categoria: categorias[0] });
    render(<CategoriasDoAdmin categorias={categorias} />);

    await userEvent.click(within(linha("IPAs")).getByRole("button", { name: "Editar IPAs" }));
    const nome = screen.getByLabelText("Nome de IPAs");
    expect(nome).toHaveValue("IPAs");
    expect(nome).toHaveFocus();
    await userEvent.clear(nome);
    await userEvent.type(nome, "India Pale Ales");
    await userEvent.click(screen.getByRole("button", { name: "Salvar IPAs" }));

    expect(editar).toHaveBeenCalledWith(ID_A, { nome: "India Pale Ales" });
    expect(atualizar).toHaveBeenCalled();
  });

  it("mudar só a ordem manda só a ordem; sem mudança, nem chama a API", async () => {
    editar.mockResolvedValue({ tipo: "ok", categoria: categorias[0] });
    render(<CategoriasDoAdmin categorias={categorias} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar IPAs" }));

    await userEvent.click(screen.getByRole("button", { name: "Salvar IPAs" }));
    expect(editar).not.toHaveBeenCalled();
    // Sem mudança, Salvar só fecha os campos.
    expect(screen.queryByLabelText("Ordem de IPAs")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Editar IPAs" }));

    const ordem = screen.getByLabelText("Ordem de IPAs");
    await userEvent.clear(ordem);
    await userEvent.type(ordem, "7");
    await userEvent.click(screen.getByRole("button", { name: "Salvar IPAs" }));
    expect(editar).toHaveBeenCalledWith(ID_A, { ordem: 7 });
  });

  it("Cancelar fecha os campos e devolve o foco ao botão Editar", async () => {
    render(<CategoriasDoAdmin categorias={categorias} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar IPAs" }));

    await userEvent.click(screen.getByRole("button", { name: "Cancelar edição de IPAs" }));

    expect(screen.queryByLabelText("Nome de IPAs")).toBeNull();
    expect(screen.getByRole("button", { name: "Editar IPAs" })).toHaveFocus();
  });

  it("nome repetido na edição: mensagem da API no campo, com foco", async () => {
    editar.mockResolvedValue({
      tipo: "recusado",
      mensagem: "Já existe uma categoria com este nome.",
    });
    render(<CategoriasDoAdmin categorias={categorias} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar IPAs" }));
    const nome = screen.getByLabelText("Nome de IPAs");
    await userEvent.clear(nome);
    await userEvent.type(nome, "Sours");

    await userEvent.click(screen.getByRole("button", { name: "Salvar IPAs" }));

    expect(await screen.findByText("Já existe uma categoria com este nome.")).toBeInTheDocument();
    expect(nome).toHaveFocus();
    expect(nome).toHaveAttribute("aria-invalid", "true");
  });
});

describe("CategoriasDoAdmin: apagar", () => {
  it("com cervejas, o botão fica desabilitado e o motivo está ligado a ele", () => {
    render(<CategoriasDoAdmin categorias={categorias} />);

    const botao = screen.getByRole("button", { name: "Apagar IPAs" });

    expect(botao).toBeDisabled();
    expect(botao).toHaveAccessibleDescription(
      "Tem 3 cervejas; passe todas para outra categoria antes.",
    );
  });

  it("sem cervejas, pede confirmação e só então apaga, com foco no título da lista", async () => {
    apagar.mockResolvedValue({ tipo: "ok" });
    render(<CategoriasDoAdmin categorias={categorias} />);

    await userEvent.click(screen.getByRole("button", { name: "Apagar Sours" }));
    expect(apagar).not.toHaveBeenCalled();
    expect(screen.getByText("Apagar a categoria Sours?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Confirmar: apagar Sours" }));

    expect(apagar).toHaveBeenCalledWith(ID_B);
    expect(atualizar).toHaveBeenCalled();
    expect(await screen.findByRole("heading", { name: "Categorias" })).toHaveFocus();
  });

  it("Cancelar na confirmação não apaga e devolve o foco ao Apagar", async () => {
    render(<CategoriasDoAdmin categorias={categorias} />);
    await userEvent.click(screen.getByRole("button", { name: "Apagar Sours" }));

    await userEvent.click(screen.getByRole("button", { name: "Cancelar: manter Sours" }));

    expect(apagar).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Apagar Sours" })).toHaveFocus();
  });

  it("a API recusa (409: ganhou cervejas desde que abri a tela): mostra a mensagem dela", async () => {
    apagar.mockResolvedValue({
      tipo: "recusado",
      mensagem:
        "A categoria Sours ainda tem 1 cerveja. Passe todas para outra categoria antes de apagar.",
    });
    render(<CategoriasDoAdmin categorias={categorias} />);
    await userEvent.click(screen.getByRole("button", { name: "Apagar Sours" }));

    await userEvent.click(screen.getByRole("button", { name: "Confirmar: apagar Sours" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A categoria Sours ainda tem 1 cerveja.",
    );
    // A lista pode estar velha (a categoria ganhou cerveja): recarrega, e a confirmação segue aberta.
    expect(atualizar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Confirmar: apagar Sours" })).toBeEnabled();
  });

  it("apagar uma categoria que já não existe (404): avisa e recarrega a lista", async () => {
    apagar.mockResolvedValue({ tipo: "nao-encontrada" });
    render(<CategoriasDoAdmin categorias={categorias} />);
    await userEvent.click(screen.getByRole("button", { name: "Apagar Sours" }));

    await userEvent.click(screen.getByRole("button", { name: "Confirmar: apagar Sours" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Esta categoria não existe mais.");
    expect(atualizar).toHaveBeenCalledTimes(1);
  });

  it("ao abrir a confirmação de apagar, o foco vai para 'Manter' (o botão Apagar sumiu)", async () => {
    render(<CategoriasDoAdmin categorias={categorias} />);

    await userEvent.click(screen.getByRole("button", { name: "Apagar Sours" }));

    expect(screen.getByRole("button", { name: "Cancelar: manter Sours" })).toHaveFocus();
  });

  it("sessão vencida no meio (401) em criar, editar ou apagar leva a entrar e volta às categorias", async () => {
    const entrar = "/entrar?retorno=%2Fadmin%2Fcategorias";
    criar.mockResolvedValue({ tipo: "sem-sessao" });
    editar.mockResolvedValue({ tipo: "sem-sessao" });
    apagar.mockResolvedValue({ tipo: "sem-sessao" });
    render(<CategoriasDoAdmin categorias={categorias} />);

    await userEvent.type(screen.getByLabelText("Nome da nova categoria"), "Lagers");
    await userEvent.click(screen.getByRole("button", { name: "Criar categoria" }));
    await vi.waitFor(() => expect(empurrar).toHaveBeenLastCalledWith(entrar));

    empurrar.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Editar Sours" }));
    await userEvent.clear(screen.getByLabelText("Nome de Sours"));
    await userEvent.type(screen.getByLabelText("Nome de Sours"), "Azedas");
    await userEvent.click(screen.getByRole("button", { name: "Salvar Sours" }));
    await vi.waitFor(() => expect(empurrar).toHaveBeenLastCalledWith(entrar));

    empurrar.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Cancelar edição de Sours" }));
    await userEvent.click(screen.getByRole("button", { name: "Apagar Sours" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar: apagar Sours" }));
    await vi.waitFor(() => expect(empurrar).toHaveBeenLastCalledWith(entrar));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
