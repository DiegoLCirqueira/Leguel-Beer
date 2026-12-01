import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DURACAO_DA_SAIDA_MS, Toast } from "./toast";

const SAIDA = DURACAO_DA_SAIDA_MS;

describe("Toast", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it("anuncia a mensagem numa região de status e mostra a ação", () => {
    render(
      <Toast
        mensagem="Munich Lager foi para a geladeira"
        acao={{ rotulo: "Desfazer", aoAcionar: vi.fn() }}
        aoFechar={vi.fn()}
      />,
    );

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Munich Lager foi para a geladeira");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
  });

  it("a ação dispara o que foi pedido e fecha o toast", async () => {
    const aoAcionar = vi.fn();
    const aoFechar = vi.fn();
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Toast mensagem="Foi" acao={{ rotulo: "Desfazer", aoAcionar }} aoFechar={aoFechar} />);

    await usuario.click(screen.getByRole("button", { name: "Desfazer" }));

    expect(aoAcionar).toHaveBeenCalledOnce();
    act(() => vi.advanceTimersByTime(SAIDA));
    expect(aoFechar).toHaveBeenCalledOnce();
  });

  it("some sozinho depois de 2 segundos, e não antes", () => {
    const aoFechar = vi.fn();
    render(<Toast mensagem="Foi" aoFechar={aoFechar} />);

    act(() => vi.advanceTimersByTime(1999));
    expect(aoFechar).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1 + SAIDA));

    expect(aoFechar).toHaveBeenCalledOnce();
  });

  it("sai com animação: marca o estado de saída antes de pedir o fechamento", () => {
    const aoFechar = vi.fn();
    render(<Toast mensagem="Foi" aoFechar={aoFechar} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-estado", "entrando");

    act(() => vi.advanceTimersByTime(2000));

    expect(screen.getByRole("status")).toHaveAttribute("data-estado", "saindo");
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it("um toque em qualquer parte da tela fecha o aviso", async () => {
    const aoFechar = vi.fn();
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <>
        <p>Outra parte da tela</p>
        <Toast mensagem="Foi" aoFechar={aoFechar} />
      </>,
    );

    await usuario.click(screen.getByText("Outra parte da tela"));
    act(() => vi.advanceTimersByTime(SAIDA));

    expect(aoFechar).toHaveBeenCalledOnce();
  });

  it("tocar no próprio aviso também fecha, mas a ação roda uma vez só", async () => {
    const aoFechar = vi.fn();
    const aoAcionar = vi.fn();
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Toast mensagem="Foi" acao={{ rotulo: "Desfazer", aoAcionar }} aoFechar={aoFechar} />);

    await usuario.click(screen.getByText("Foi"));
    act(() => vi.advanceTimersByTime(SAIDA));
    expect(aoFechar).toHaveBeenCalledOnce();
    expect(aoAcionar).not.toHaveBeenCalled();
  });

  it("respeita uma duração diferente e não fecha duas vezes depois de acionar a ação", async () => {
    const aoFechar = vi.fn();
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <Toast
        mensagem="Foi"
        duracaoMs={2000}
        acao={{ rotulo: "Desfazer", aoAcionar: vi.fn() }}
        aoFechar={aoFechar}
      />,
    );

    await usuario.click(screen.getByRole("button", { name: "Desfazer" }));
    act(() => vi.advanceTimersByTime(10_000));

    expect(aoFechar).toHaveBeenCalledOnce();
  });

  it("pausa o contador com o mouse em cima e retoma só com o que restava", async () => {
    const aoFechar = vi.fn();
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Toast mensagem="Foi" aoFechar={aoFechar} />);

    act(() => vi.advanceTimersByTime(1000));
    await usuario.hover(screen.getByRole("status"));
    act(() => vi.advanceTimersByTime(10_000));
    expect(aoFechar).not.toHaveBeenCalled();
    await usuario.unhover(screen.getByRole("status"));
    act(() => vi.advanceTimersByTime(900));
    expect(aoFechar).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(200 + SAIDA));

    expect(aoFechar).toHaveBeenCalledOnce();
  });

  it("pausa o contador enquanto o foco está na ação", async () => {
    const aoFechar = vi.fn();
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <Toast
        mensagem="Foi"
        acao={{ rotulo: "Desfazer", aoAcionar: vi.fn() }}
        aoFechar={aoFechar}
      />,
    );

    await usuario.tab();
    act(() => vi.advanceTimersByTime(10_000));
    expect(aoFechar).not.toHaveBeenCalled();
    await usuario.tab();
    act(() => vi.advanceTimersByTime(2100 + SAIDA));

    expect(aoFechar).toHaveBeenCalledOnce();
  });

  it("com outra mensagem o contador recomeça e o toast pode fechar de novo", () => {
    const aoFechar = vi.fn();
    const { rerender } = render(<Toast mensagem="Primeira" aoFechar={aoFechar} />);

    act(() => vi.advanceTimersByTime(1500));
    rerender(<Toast mensagem="Segunda" aoFechar={aoFechar} />);
    act(() => vi.advanceTimersByTime(1500));
    expect(aoFechar).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(500 + SAIDA));
    expect(aoFechar).toHaveBeenCalledTimes(1);

    rerender(<Toast mensagem="Terceira" aoFechar={aoFechar} />);
    act(() => vi.advanceTimersByTime(2000 + SAIDA));

    expect(aoFechar).toHaveBeenCalledTimes(2);
  });
});

describe("Toast substituído", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it("o fechamento em andamento do aviso antigo não chama o fechamento depois que ele sai da tela", async () => {
    const aoFechar = vi.fn();
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { unmount } = render(
      <>
        <p>fora</p>
        <Toast mensagem="Antigo" aoFechar={aoFechar} />
      </>,
    );

    await usuario.click(screen.getByText("fora"));
    unmount();
    act(() => vi.advanceTimersByTime(DURACAO_DA_SAIDA_MS + 500));

    expect(aoFechar).not.toHaveBeenCalled();
  });
});
