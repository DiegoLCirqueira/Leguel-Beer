import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { Package } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/(conta)/conta/dados-pessoais/actions", () => ({
  salvarDadosPessoaisAction: vi.fn(),
}));
vi.mock("@/app/(loja)/conta/enderecos/actions", () => ({
  buscarCepAction: vi.fn(),
  salvarEnderecoAction: vi.fn(),
  tornarPadraoAction: vi.fn(),
  excluirEnderecoAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/conta",
}));

import { AcoesDoEndereco } from "@/components/enderecos/acoes-do-endereco";
import { NovoEndereco } from "@/components/enderecos/novo-endereco";
import { EsqueletoDeConta, EstadoVazio, PaginaDeErro } from "@/components/ui";
import { CartaoMeusDados } from "./cartao-meus-dados";
import { FormularioDeDadosPessoais } from "./formulario-de-dados-pessoais";

// O contraste depende das cores finais do tema e é conferido no E2E; aqui o axe cuida do resto.
const violacoes = async (container: HTMLElement) =>
  (await axe.run(container, { rules: { "color-contrast": { enabled: false } } })).violations.map(
    (v) => `${v.id}: ${v.help}`,
  );

const perfil = {
  nome: "Ana Souza",
  email: "ana@exemplo.com",
  telefone: "82998765432" as string | null,
  dataNascimento: "1992-03-15" as string | null,
};
const enderecoDoCartao = {
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  email: "ana@exemplo.com",
  nome: "Ana Souza",
  telefone: perfil.telefone,
  dataNascimento: perfil.dataNascimento,
  papel: "cliente" as const,
  aceite: { termosVersao: "1", privacidadeVersao: "1", aceitoEm: "2026-11-01T10:00:00.000Z" },
};

describe("acessibilidade das telas novas (axe)", () => {
  it("Dados pessoais: formulário preenchido, vazio e com erros à mostra", async () => {
    const { container, unmount } = render(
      <FormularioDeDadosPessoais perfil={perfil} retorno="/conta" />,
    );
    expect(await violacoes(container)).toEqual([]);
    unmount();

    const vazio = render(
      <FormularioDeDadosPessoais
        perfil={{ ...perfil, telefone: null, dataNascimento: null }}
        retorno="/conta"
      />,
    );
    await userEvent.clear(screen.getByLabelText("Nome completo"));
    await userEvent.type(screen.getByLabelText("Telefone (opcional)"), "1234");
    await userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(await screen.findByText("Informe seu nome completo.")).toBeInTheDocument();
    expect(await violacoes(vazio.container)).toEqual([]);
  });

  it("Meus dados na Conta, com e sem perfil", async () => {
    const { container, rerender } = render(<CartaoMeusDados perfil={enderecoDoCartao} />);
    expect(await violacoes(container)).toEqual([]);
    rerender(<CartaoMeusDados perfil={null} />);
    expect(await violacoes(container)).toEqual([]);
  });

  it("Endereços: formulário novo, com erros à mostra, e as ações do cartão", async () => {
    const { container } = render(
      <>
        <NovoEndereco />
        <AcoesDoEndereco id="e1" nome="Trabalho" padrao={false} />
      </>,
    );
    expect(await violacoes(container)).toEqual([]);

    await userEvent.click(screen.getByRole("button", { name: "Salvar endereço" }));
    expect(await violacoes(container)).toEqual([]);
  });

  it("Erros (404/500) e esqueleto de carregamento", async () => {
    const { container } = render(
      <>
        <PaginaDeErro icone={Package} titulo="Algo deu errado" texto="Tente de novo." />
        <EsqueletoDeConta aviso="Carregando seus dados" elemento="div" alturaDaLinha="h-14" />
        <EstadoVazio icone={Package} titulo="Nada aqui." />
      </>,
    );
    expect(await violacoes(container)).toEqual([]);
  });
});

describe("teclado nas telas novas", () => {
  it("Dados pessoais: enviar com erro leva o foco ao primeiro campo inválido", async () => {
    render(<FormularioDeDadosPessoais perfil={perfil} retorno="/conta" />);
    await userEvent.clear(screen.getByLabelText("Nome completo"));

    await userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    const nome = await screen.findByLabelText("Nome completo");
    expect(nome).toHaveFocus();
    expect(nome).toHaveAttribute("aria-invalid", "true");
    expect(nome.getAttribute("aria-describedby")).toContain("nome-erro");
  });

  it("Dados pessoais: a ordem do Tab é nome, e-mail (só leitura, mas focável para leitor de tela), telefone, nascimento, Salvar e Cancelar", async () => {
    render(<FormularioDeDadosPessoais perfil={perfil} retorno="/conta" />);

    const ordem = ["Nome completo", "E-mail", "Telefone (opcional)", "Data de nascimento"];
    for (const rotulo of ordem) {
      await userEvent.tab();
      expect(screen.getByLabelText(rotulo)).toHaveFocus();
    }
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Salvar alterações" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Cancelar" })).toHaveFocus();
  });

  it("a página de erro tem o foco inicial no botão primário, na ordem Tentar de novo e Voltar ao início", async () => {
    render(
      <PaginaDeErro
        icone={Package}
        titulo="Algo deu errado"
        acao={<button type="button">Tentar de novo</button>}
      />,
    );

    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveFocus();
  });
});
