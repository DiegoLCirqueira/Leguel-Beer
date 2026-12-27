import type { CervejaCard } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const buscar = vi.hoisted(() => vi.fn());
vi.mock("@/app/(loja)/conta/pedidos/[id]/actions", () => ({ buscarDisponiveisAction: buscar }));
vi.mock("next/navigation", () => ({ usePathname: () => "/conta/pedidos/1" }));

import { useEffect } from "react";
import { GeladeiraProvider, useGeladeira } from "@/components/geladeira/geladeira-provider";
import { BotaoComprarNovamente } from "./botao-comprar-novamente";

const card = (id: string, extra: Partial<CervejaCard> = {}): CervejaCard => ({
  id,
  slug: id,
  nome: `Cerveja ${id}`,
  estilo: "IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6,
  ibu: 40,
  volumeMl: 330,
  precoCentavos: 3000,
  destaque: false,
  quantidadeDisponivel: 10,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
  ...extra,
});

function Total() {
  const { quantidadeTotal } = useGeladeira();
  return <p data-testid="total">{quantidadeTotal}</p>;
}

const abrir = (itens: { cervejaId: string; quantidade: number }[]) =>
  render(
    <GeladeiraProvider>
      <BotaoComprarNovamente itens={itens} />
      <Total />
    </GeladeiraProvider>,
  );
const tocar = () => userEvent.click(screen.getByRole("button", { name: "Comprar novamente" }));
const total = () => screen.getByTestId("total").textContent;

describe("BotaoComprarNovamente", () => {
  beforeEach(() => {
    buscar.mockReset();
    localStorage.clear();
  });

  it("soma os itens à Geladeira e avisa no toast com 'Desfazer'", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cervejas: [card("a"), card("b")] });
    abrir([
      { cervejaId: "a", quantidade: 2 },
      { cervejaId: "b", quantidade: 1 },
    ]);

    await tocar();

    expect(await screen.findByText("2 itens foram para a geladeira")).toBeInTheDocument();
    expect(total()).toBe("3");
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
  });

  it("'Desfazer' tira da Geladeira TODOS os itens da recompra, não só o último", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cervejas: [card("a"), card("b")] });
    abrir([
      { cervejaId: "a", quantidade: 2 },
      { cervejaId: "b", quantidade: 1 },
    ]);
    await tocar();
    await screen.findByText("2 itens foram para a geladeira");

    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));

    expect(total()).toBe("0");
  });

  it("com faltas, entra o que há e o texto diz quantos itens não estão disponíveis", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      cervejas: [card("a"), card("b", { esgotada: true, quantidadeDisponivel: 0 })],
    });
    abrir([
      { cervejaId: "a", quantidade: 1 },
      { cervejaId: "b", quantidade: 1 },
      { cervejaId: "z", quantidade: 1 },
    ]);

    await tocar();

    expect(await screen.findByText("2 itens não estão disponíveis agora")).toBeInTheDocument();
    expect(total()).toBe("1");
  });

  it("um item só: fala no singular", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cervejas: [card("a")] });
    abrir([
      { cervejaId: "a", quantidade: 1 },
      { cervejaId: "z", quantidade: 1 },
    ]);

    await tocar();

    expect(await screen.findByText("1 item não está disponível agora")).toBeInTheDocument();
  });

  it("nenhum disponível: não adiciona nada e diz isso", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cervejas: [] });
    abrir([{ cervejaId: "a", quantidade: 1 }]);

    await tocar();

    expect(
      await screen.findByText("Nenhum item deste pedido está disponível agora."),
    ).toBeInTheDocument();
    expect(total()).toBe("0");
  });

  it("falha ao ler o catálogo: avisa, não adiciona e o botão segue ali para tentar de novo", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    abrir([{ cervejaId: "a", quantidade: 1 }]);

    await tocar();

    expect(
      await screen.findByText("Não foi possível comprar novamente agora."),
    ).toBeInTheDocument();
    expect(total()).toBe("0");
    expect(screen.getByRole("button", { name: "Comprar novamente" })).toBeEnabled();
  });

  it("o texto do resultado é o único role=status (o botão fica fora)", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cervejas: [] });
    abrir([{ cervejaId: "a", quantidade: 1 }]);
    await tocar();
    await screen.findByText("Nenhum item deste pedido está disponível agora.");

    const aviso = screen.getByRole("status");
    expect(within(aviso).queryByRole("button")).toBeNull();
  });

  it("falha ao ler o catálogo: role=alert só no texto do erro; sucesso e avisos seguem em role=status", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    abrir([{ cervejaId: "a", quantidade: 1 }]);

    await tocar();

    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("Não foi possível comprar novamente agora.");
    expect(within(alerta).queryByRole("button")).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("nenhum disponível é aviso (role=status), não erro", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cervejas: [] });
    abrir([{ cervejaId: "a", quantidade: 1 }]);

    await tocar();

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Nenhum item deste pedido está disponível agora.",
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("429 do catálogo: mostra a mensagem de limite da casa, em role=alert", async () => {
    buscar.mockResolvedValue({ tipo: "limite" });
    abrir([{ cervejaId: "a", quantidade: 1 }]);

    await tocar();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Muitas tentativas. Aguarde um minuto e tente de novo.",
    );
    expect(total()).toBe("0");
  });

  it("Geladeira com 50 itens: nada cabe, e o texto não diz '0 itens foram para a geladeira'", async () => {
    const cheia = Array.from({ length: 50 }, (_, i) => card(`cheia-${i}`));
    function Encher() {
      const { adicionarVarias } = useGeladeira();
      useEffect(() => {
        adicionarVarias(cheia.map((cerveja) => ({ cerveja, quantidade: 1 })));
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);
      return null;
    }
    buscar.mockResolvedValue({ tipo: "ok", cervejas: [card("nova")] });
    render(
      <GeladeiraProvider>
        <Encher />
        <BotaoComprarNovamente itens={[{ cervejaId: "nova", quantidade: 1 }]} />
        <Total />
      </GeladeiraProvider>,
    );
    expect(total()).toBe("50");

    await tocar();

    expect(await screen.findByText("Não coube nenhum item na geladeira.")).toBeInTheDocument();
    expect(screen.queryByText(/0 itens foram/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
    expect(total()).toBe("50");
  });

  it("cortou no estoque (pediu 5, há 3): entra 3 e o texto avisa que ficou com quantidade menor", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cervejas: [card("a", { quantidadeDisponivel: 3 })] });
    abrir([{ cervejaId: "a", quantidade: 5 }]);

    await tocar();

    expect(
      await screen.findByText("1 item ficou com quantidade menor (estoque)"),
    ).toBeInTheDocument();
    expect(total()).toBe("3");
  });

  it("vários cortados: plural; sem corte, o aviso não aparece", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      cervejas: [card("a", { quantidadeDisponivel: 1 }), card("b", { quantidadeDisponivel: 1 })],
    });
    const { unmount } = abrir([
      { cervejaId: "a", quantidade: 2 },
      { cervejaId: "b", quantidade: 2 },
    ]);
    await tocar();
    expect(
      await screen.findByText("2 itens ficaram com quantidade menor (estoque)"),
    ).toBeInTheDocument();
    unmount();
    localStorage.clear();

    buscar.mockResolvedValue({ tipo: "ok", cervejas: [card("a")] });
    abrir([{ cervejaId: "a", quantidade: 1 }]);
    await tocar();
    await screen.findByText("1 item foi para a geladeira");
    expect(screen.queryByText(/quantidade menor/)).toBeNull();
  });
});
