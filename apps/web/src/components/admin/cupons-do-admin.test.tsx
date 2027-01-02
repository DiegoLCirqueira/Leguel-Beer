import type { AdminCoupon } from "@leguele/shared";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { criar, definir, empurrar } = vi.hoisted(() => ({
  criar: vi.fn(),
  definir: vi.fn(),
  empurrar: vi.fn(),
}));
vi.mock("@/app/admin/cupons/actions", () => ({
  criarCupomAction: criar,
  definirAtivacaoAction: definir,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: empurrar }) }));

import { CuponsDoAdmin } from "./cupons-do-admin";

const base: AdminCoupon = {
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  codigo: "LEGUELE10",
  tipo: "percentual",
  valor: 10,
  validoAte: "2027-01-31",
  minimoCentavos: null,
  limiteDeUsos: 50,
  ativo: true,
  usos: 3,
  situacao: "ativo",
};
const fixo: AdminCoupon = {
  ...base,
  id: "1f8fad5b-d9cb-469f-a165-70867728950e",
  codigo: "VERAO15",
  tipo: "fixo",
  valor: 1500,
  minimoCentavos: 8000,
  limiteDeUsos: null,
  ativo: false,
  situacao: "desativado",
};
const cartao = (codigo: string) =>
  screen.getByRole("heading", { level: 2, name: codigo }).closest("li")!;
const chave = (codigo = "LEGUELE10") =>
  screen.getByRole("switch", { name: `Ativação do cupom ${codigo}` });

beforeEach(() => {
  criar.mockReset();
  definir.mockReset();
  empurrar.mockReset();
});

describe("CuponsDoAdmin: lista", () => {
  it("mostra desconto, validade, usos, mínimo e situação que vieram da API", () => {
    render(<CuponsDoAdmin cupons={[base, fixo]} />);

    expect(cartao("LEGUELE10")).toHaveTextContent("10% de desconto");
    expect(cartao("LEGUELE10")).toHaveTextContent("Válido até: 31/01/2027");
    expect(cartao("LEGUELE10")).toHaveTextContent("Usos: 3 de 50");
    expect(cartao("VERAO15")).toHaveTextContent(/R\$\s15,00 de desconto/);
    expect(cartao("VERAO15")).toHaveTextContent(/Compra mínima: R\$\s80,00/);
    expect(cartao("VERAO15")).toHaveTextContent("Desativado");
    expect(chave("VERAO15")).toHaveAttribute("aria-checked", "false");
  });

  it("sem cupons, diz que nenhum foi criado", () => {
    render(<CuponsDoAdmin cupons={[]} />);

    expect(screen.getByText("Nenhum cupom criado.")).toBeInTheDocument();
  });

  it("não tem violações do axe", async () => {
    const { container } = render(<CuponsDoAdmin cupons={[base, fixo]} />);

    const { violations } = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(violations).toEqual([]);
  });
});

describe("CuponsDoAdmin: ativação", () => {
  it("enquanto aguarda: busy, foco mantido e cliques repetidos não repetem; depois anuncia", async () => {
    let responder!: (r: unknown) => void;
    definir.mockReturnValue(new Promise((resolve) => (responder = resolve)));
    render(<CuponsDoAdmin cupons={[base]} />);

    chave().focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await userEvent.click(chave());

    expect(definir).toHaveBeenCalledTimes(1);
    expect(definir).toHaveBeenCalledWith(base.id, false);
    expect(chave()).toHaveAttribute("aria-busy", "true");
    expect(chave()).toHaveAttribute("aria-disabled", "true");
    expect(chave()).toHaveAttribute("aria-checked", "true");
    expect(chave()).toHaveFocus();

    await act(async () =>
      responder({ tipo: "ok", cupom: { ...base, ativo: false, situacao: "desativado" } }),
    );

    expect(chave()).toHaveAttribute("aria-checked", "false");
    expect(chave()).toHaveFocus();
    expect(within(cartao("LEGUELE10")).getByRole("status")).toHaveTextContent(
      "Situação do cupom LEGUELE10: Desativado.",
    );
  });

  it("falha mantém o estado, avisa no cartão e a nova tentativa funciona", async () => {
    definir.mockResolvedValueOnce({ tipo: "erro" });
    definir.mockResolvedValueOnce({
      tipo: "ok",
      cupom: { ...base, ativo: false, situacao: "desativado" },
    });
    render(<CuponsDoAdmin cupons={[base]} />);

    await userEvent.click(chave());
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível alterar o cupom.");
    expect(chave()).toHaveAttribute("aria-checked", "true");

    await userEvent.click(chave());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(chave()).toHaveAttribute("aria-checked", "false");
  });

  it("religar um cupom expirado mostra a situação que a API devolver", async () => {
    const expirado = { ...base, ativo: false, situacao: "desativado" } as const;
    definir.mockResolvedValue({ tipo: "ok", cupom: { ...base, situacao: "expirado" } });
    render(<CuponsDoAdmin cupons={[expirado]} />);

    await userEvent.click(chave());

    expect(chave()).toHaveAttribute("aria-checked", "true");
    expect(cartao("LEGUELE10")).toHaveTextContent("Expirado");
  });

  it("sessão vencida leva a entrar e volta aos cupons", async () => {
    definir.mockResolvedValue({ tipo: "sem-sessao" });
    render(<CuponsDoAdmin cupons={[base]} />);

    await userEvent.click(chave());

    expect(empurrar).toHaveBeenCalledWith("/entrar?retorno=%2Fadmin%2Fcupons");
  });
});

describe("CuponsDoAdmin: novo cupom", () => {
  const abrir = async () => {
    render(<CuponsDoAdmin cupons={[base]} />);
    await userEvent.click(screen.getByRole("button", { name: "Novo cupom" }));
  };
  const preencher = async () => {
    await userEvent.type(screen.getByLabelText("Código"), "verao15");
    await userEvent.type(screen.getByLabelText("Desconto (%)"), "15");
    await userEvent.type(screen.getByLabelText("Válido até"), "2027-02-28");
  };
  const salvar = () => userEvent.click(screen.getByRole("button", { name: "Criar cupom" }));

  it("manda o corpo do contrato, põe o cupom no topo e anuncia", async () => {
    criar.mockResolvedValue({
      tipo: "ok",
      cupom: { ...base, id: fixo.id, codigo: "VERAO15", valor: 15 },
    });
    await abrir();
    await preencher();
    await salvar();

    expect(criar).toHaveBeenCalledWith({
      codigo: "VERAO15",
      tipo: "percentual",
      valor: 15,
      validoAte: "2027-02-28",
      minimoCentavos: null,
      limiteDeUsos: null,
    });
    expect(screen.getByText("Cupom VERAO15 criado com sucesso.")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent("VERAO15");
    expect(screen.getByRole("button", { name: "Novo cupom" })).toHaveFocus();
  });

  it("campos inválidos: foco no primeiro erro, sem chamar a ação", async () => {
    await abrir();
    await salvar();

    expect(criar).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Código")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Código")).toHaveFocus();
  });

  it("código em uso aparece no campo, com foco e os valores preservados", async () => {
    criar.mockResolvedValue({ tipo: "codigo-em-uso", mensagem: "Código já em uso." });
    await abrir();
    await preencher();
    await salvar();

    expect(screen.getByLabelText("Código")).toHaveAccessibleDescription("Código já em uso.");
    expect(screen.getByLabelText("Código")).toHaveFocus();
    expect(screen.getByLabelText("Desconto (%)")).toHaveValue("15");
  });

  it.each([
    ["erro", "Não foi possível criar o cupom. Tente novamente."],
    ["limite", "Muitas tentativas. Aguarde um minuto e tente de novo."],
  ])("falha '%s' mantém o formulário e permite tentar de novo", async (tipo, mensagem) => {
    criar.mockResolvedValue({ tipo });
    await abrir();
    await preencher();
    await salvar();

    expect(screen.getByRole("alert")).toHaveTextContent(mensagem);
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeEnabled();
  });
});
