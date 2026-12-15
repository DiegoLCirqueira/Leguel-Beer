import type { ItemDoEstoque, MovimentoDeEstoque } from "@leguele/shared";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, estoque, historico, ajustar, atualizar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  estoque: vi.fn(),
  historico: vi.fn(),
  ajustar: vi.fn(),
  atualizar: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/estoque", () => ({
  buscarEstoque: estoque,
  buscarHistoricoDoEstoque: historico,
}));
vi.mock("./actions", () => ({ ajustarEstoqueAction: ajustar }));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  useRouter: () => ({ refresh: atualizar }),
}));

import AjusteDoEstoque from "./page";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const item: ItemDoEstoque = {
  cervejaId: ID,
  nome: "Maré Alta",
  fisico: 10,
  reservado: 2,
  disponivel: 8,
  minimo: 5,
  baixo: false,
};
const mov = (extra: Partial<MovimentoDeEstoque>) =>
  ({
    id: "m1",
    tipo: "entrada",
    quantidade: 5,
    motivo: "Produção",
    saldoFisico: 10,
    numeroDoPedido: null,
    criadoEm: "2026-11-09T19:31:00.000Z",
    ...extra,
  }) as MovimentoDeEstoque;

const abrir = async (consulta: { tipo?: string; quantidade?: string } = {}) =>
  render(
    await AjusteDoEstoque({
      params: Promise.resolve({ cervejaId: ID }),
      searchParams: Promise.resolve(consulta),
    }),
  );

describe("/admin/estoque/[cervejaId]", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    estoque.mockResolvedValue({ tipo: "ok", itens: [item] });
    historico.mockResolvedValue({
      tipo: "ok",
      movimentos: [
        mov({}),
        mov({
          id: "m2",
          tipo: "venda",
          quantidade: -2,
          motivo: null,
          numeroDoPedido: "#LB001292",
          saldoFisico: 5,
        }),
      ],
      proximoCursor: null,
    });
    ajustar.mockReset();
    atualizar.mockReset();
  });

  it("vindo do Resumo, o ajuste abre preenchido com Perda de 1 unidade, a confirmar", async () => {
    await abrir({ tipo: "perda", quantidade: "1" });

    expect(screen.getByLabelText("Tipo")).toHaveValue("perda");
    expect(screen.getByLabelText("Quantidade")).toHaveValue("1");
    expect(ajustar).not.toHaveBeenCalled();
  });

  it("com Entrada de 1, o motivo segue opcional", async () => {
    await abrir({ tipo: "entrada", quantidade: "1" });

    expect(screen.getByLabelText("Tipo")).toHaveValue("entrada");
    expect(screen.getByLabelText("Quantidade")).toHaveValue("1");
  });

  it("tipo ou quantidade inválidos na URL são ignorados", async () => {
    await abrir({ tipo: "venda", quantidade: "abc" });

    expect(screen.getByLabelText("Tipo")).toHaveValue("entrada");
    expect(screen.getByLabelText("Quantidade")).toHaveValue("");
  });

  it("sem sessão vai a entrar; cerveja que não está no estoque dá 404", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow(`REDIRECT:/entrar?retorno=%2Fadmin%2Festoque%2F${ID}`);
    lerToken.mockResolvedValue("tok");
    estoque.mockResolvedValue({ tipo: "ok", itens: [] });
    await expect(abrir()).rejects.toThrow("NOT_FOUND");
  });

  it("mostra o nome, os saldos e o histórico com tipo, quantidade com sinal, motivo ou pedido e saldo", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Maré Alta" })).toBeInTheDocument();
    const linhas = screen.getAllByRole("listitem");
    expect(linhas[0]).toHaveTextContent("Entrada");
    expect(linhas[0]).toHaveTextContent("+5");
    expect(linhas[0]).toHaveTextContent("Produção");
    expect(linhas[0]).toHaveTextContent("Saldo 10");
    expect(linhas[1]).toHaveTextContent("Venda");
    expect(linhas[1]).toHaveTextContent("-2");
    expect(linhas[1]).toHaveTextContent("#LB001292");
  });

  it("histórico vazio diz que não há movimentos", async () => {
    historico.mockResolvedValue({ tipo: "ok", movimentos: [], proximoCursor: null });
    await abrir();

    expect(screen.getByText("Nenhum movimento ainda.")).toBeInTheDocument();
    expect(screen.getByText("Entradas, perdas e correções aparecem aqui.")).toBeInTheDocument();
  });

  it("Entrada sem motivo manda Produção como motivo padrão e atualiza a tela", async () => {
    ajustar.mockResolvedValue({ tipo: "ok" });
    await abrir();

    await userEvent.type(screen.getByLabelText("Quantidade"), "5");
    await userEvent.click(screen.getByRole("button", { name: "Registrar ajuste" }));

    expect(ajustar).toHaveBeenCalledWith(ID, {
      tipo: "entrada",
      quantidade: 5,
      motivo: "Produção",
    });
    await vi.waitFor(() => expect(atualizar).toHaveBeenCalled());
  });

  it("Perda exige motivo: sem ele não chama a ação e avisa no campo", async () => {
    await abrir();

    await userEvent.selectOptions(screen.getByLabelText("Tipo"), "perda");
    await userEvent.type(screen.getByLabelText("Quantidade"), "2");
    await userEvent.click(screen.getByRole("button", { name: "Registrar ajuste" }));

    expect(ajustar).not.toHaveBeenCalled();
    expect(await screen.findByText("Informe o motivo.")).toBeInTheDocument();
  });

  it("Correção aceita quantidade negativa; quantidade zero é recusada", async () => {
    ajustar.mockResolvedValue({ tipo: "ok" });
    await abrir();

    await userEvent.selectOptions(screen.getByLabelText("Tipo"), "correcao");
    await userEvent.type(screen.getByLabelText("Quantidade"), "-3");
    await userEvent.type(screen.getByLabelText("Motivo"), "Contagem");
    await userEvent.click(screen.getByRole("button", { name: "Registrar ajuste" }));
    expect(ajustar).toHaveBeenCalledWith(ID, {
      tipo: "correcao",
      quantidade: -3,
      motivo: "Contagem",
    });

    ajustar.mockClear();
    await userEvent.clear(screen.getByLabelText("Quantidade"));
    await userEvent.type(screen.getByLabelText("Quantidade"), "0");
    await userEvent.click(screen.getByRole("button", { name: "Registrar ajuste" }));
    expect(ajustar).not.toHaveBeenCalled();
    expect(
      await screen.findByText("Informe uma quantidade inteira diferente de zero."),
    ).toBeInTheDocument();
  });

  it("recusa da API (físico negativo) mostra a mensagem da API e não atualiza", async () => {
    ajustar.mockResolvedValue({
      tipo: "recusado",
      mensagem: "O estoque físico não pode ficar negativo.",
    });
    await abrir();

    await userEvent.selectOptions(screen.getByLabelText("Tipo"), "perda");
    await userEvent.type(screen.getByLabelText("Quantidade"), "99");
    await userEvent.type(screen.getByLabelText("Motivo"), "Quebra");
    await userEvent.click(screen.getByRole("button", { name: "Registrar ajuste" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O estoque físico não pode ficar negativo.",
    );
    expect(atualizar).not.toHaveBeenCalled();
  });

  it("o botão fica desabilitado durante o envio (a API não tem Idempotency-Key)", async () => {
    let liberar: (v: unknown) => void = () => {};
    ajustar.mockReturnValue(new Promise((r) => (liberar = r)));
    await abrir();

    await userEvent.type(screen.getByLabelText("Quantidade"), "5");
    await userEvent.click(screen.getByRole("button", { name: "Registrar ajuste" }));

    expect(screen.getByRole("button", { name: /Registrar ajuste/ })).toBeDisabled();
    liberar({ tipo: "ok" });
  });

  it("dois envios no mesmo tick chamam a ação uma vez só (trava síncrona, sem Idempotency-Key)", async () => {
    let liberar: (v: unknown) => void = () => {};
    ajustar.mockReturnValue(new Promise((r) => (liberar = r)));
    await abrir();

    await userEvent.type(screen.getByLabelText("Quantidade"), "5");
    const formulario = screen.getByRole("button", { name: "Registrar ajuste" }).closest("form")!;
    act(() => {
      fireEvent.submit(formulario);
      fireEvent.submit(formulario);
    });

    expect(ajustar).toHaveBeenCalledTimes(1);
    liberar({ tipo: "ok" });
  });
});
