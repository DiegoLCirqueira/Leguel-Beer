import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { empurrar } = vi.hoisted(() => ({ empurrar: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: empurrar }) }));

import { SeusDados } from "./seus-dados";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
const criarUrl = vi.fn(() => "blob:arquivo");
const revogarUrl = vi.fn();
Object.assign(URL, { createObjectURL: criarUrl, revokeObjectURL: revogarUrl });
const clicar = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

const botao = () =>
  screen.getByRole("button", { name: /Baixar meus dados|Tentar de novo|Preparando/ });
const arquivo = (cabecalhos: Record<string, string> = {}) =>
  new Response('{"versao":1}', {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="leguele-meus-dados.json"',
      ...cabecalhos,
    },
  });
const erro = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status });

beforeEach(() => {
  fetchMock.mockReset();
  empurrar.mockReset();
  criarUrl.mockClear();
  revogarUrl.mockClear();
  clicar.mockClear();
});

describe("SeusDados", () => {
  it("explica o que vem no arquivo e aponta a Privacidade para excluir a conta, sem prometer exclusão", () => {
    render(<SeusDados />);

    const secao = screen.getByRole("region", { name: "Cópia dos seus dados" });
    expect(secao).toHaveTextContent("perfil, endereços, Geladeira e pedidos");
    expect(screen.getByRole("link", { name: "Política de Privacidade" })).toHaveAttribute(
      "href",
      "/privacidade",
    );
    expect(secao).toHaveTextContent("Para excluir a conta");
    expect(secao.textContent).not.toMatch(/exclu[ií]mos|exclusão imediata|apagamos/i);
    expect(screen.getByRole("button", { name: "Baixar meus dados" })).toBeEnabled();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("baixa pela rota do servidor, entrega o arquivo com o nome da API e avisa em role=status", async () => {
    fetchMock.mockResolvedValue(arquivo());
    render(<SeusDados />);

    await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));

    expect(await screen.findByText("Arquivo baixado.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/conta/dados/baixar", { cache: "no-store" });
    expect(criarUrl).toHaveBeenCalledTimes(1);
    expect(clicar).toHaveBeenCalledTimes(1);
    const ancora = clicar.mock.contexts[0] as HTMLAnchorElement;
    expect(ancora.getAttribute("download")).toBe("leguele-meus-dados.json");
    expect(ancora.getAttribute("href")).toBe("blob:arquivo");
    expect(screen.getByRole("status")).toHaveTextContent("Arquivo baixado.");
    await waitFor(() => expect(botao()).toHaveFocus());
  });

  it("o endereço temporário do arquivo só é revogado depois de um instante (o download já começou)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      fetchMock.mockResolvedValue(arquivo());
      render(<SeusDados />);

      await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));
      await screen.findByText("Arquivo baixado.");

      expect(clicar).toHaveBeenCalledTimes(1);
      expect(revogarUrl).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1500);
      expect(revogarUrl).toHaveBeenCalledWith("blob:arquivo");
    } finally {
      vi.useRealTimers();
    }
  });

  it("enquanto prepara: botão 'Preparando...' desabilitado e ocupado, e um segundo clique não pede de novo", async () => {
    let terminar: (r: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (terminar = resolve)));
    render(<SeusDados />);

    await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));

    const preparando = screen.getByRole("button", { name: /Preparando\.\.\./ });
    expect(preparando).toBeDisabled();
    expect(preparando).toHaveAttribute("aria-busy", "true");
    // O Button em carregamento anuncia "Carregando" no próprio role=status.
    expect(screen.getByText("Carregando")).toBeInTheDocument();
    await userEvent.click(preparando);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    terminar(arquivo());
    expect(await screen.findByText("Arquivo baixado.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Baixar meus dados" })).toBeEnabled();
  });

  it("dois cliques no mesmo instante pedem o arquivo uma vez só", async () => {
    fetchMock.mockReturnValue(new Promise<Response>(() => {}));
    render(<SeusDados />);
    const b = screen.getByRole("button", { name: "Baixar meus dados" });

    fireEvent.click(b);
    fireEvent.click(b);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("o navegador tira o foco do botão desabilitado enquanto prepara: ao terminar, o foco volta a ele", async () => {
    let terminar: (r: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (terminar = resolve)));
    render(<SeusDados />);
    await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));
    // O jsdom não solta o foco de um botão desabilitado; um elemento de fora faz o papel do navegador.
    const fora = document.createElement("button");
    document.body.append(fora);
    fora.focus();
    expect(fora).toHaveFocus();

    terminar(arquivo());

    await screen.findByText("Arquivo baixado.");
    await waitFor(() => expect(botao()).toHaveFocus());
    fora.remove();
  });

  it("429: a mensagem própria da exportação (limite de 5 por hora) em role=alert só no texto, 'Tentar de novo' fora dele e com o foco", async () => {
    fetchMock.mockResolvedValue(erro(429, { erro: "limite" }));
    render(<SeusDados />);

    await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));

    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(
      "Você já baixou seus dados várias vezes. Tente de novo mais tarde.",
    );
    // O limite é de 5 por hora: "aguarde um minuto" (a mensagem dos outros fluxos) enganaria.
    expect(alerta).not.toHaveTextContent(/minuto/);
    const tentar = screen.getByRole("button", { name: "Tentar de novo" });
    expect(alerta).not.toContainElement(tentar);
    await waitFor(() => expect(tentar).toHaveFocus());
    expect(clicar).not.toHaveBeenCalled();
  });

  it("falha genérica (502, 404 ou rede): texto próprio em role=alert e tenta de novo com sucesso", async () => {
    fetchMock.mockResolvedValueOnce(erro(502, { erro: "erro" }));
    render(<SeusDados />);
    await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível preparar seus dados agora.",
    );

    fetchMock.mockResolvedValueOnce(arquivo());
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Arquivo baixado.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();

    fetchMock.mockRejectedValueOnce(new Error("rede"));
    await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível preparar seus dados agora.",
    );
  });

  it("401 no meio da sessão leva a entrar e volta à conta, sem alerta", async () => {
    fetchMock.mockResolvedValue(erro(401, { erro: "sem-sessao" }));
    render(<SeusDados />);

    await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));

    await vi.waitFor(() => expect(empurrar).toHaveBeenCalledWith("/entrar?retorno=%2Fconta"));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
