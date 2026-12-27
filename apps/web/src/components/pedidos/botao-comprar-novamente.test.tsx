import type { CervejaCard } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const buscar = vi.hoisted(() => vi.fn());
vi.mock("@/app/(loja)/conta/pedidos/[id]/actions", () => ({ buscarDisponiveisAction: buscar }));
vi.mock("next/navigation", () => ({ usePathname: () => "/conta/pedidos/1" }));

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
  beforeEach(() => buscar.mockReset());

  it("soma os itens à Geladeira e avisa no toast, com 'Desfazer' fora do role=status", async () => {
    buscar.mockResolvedValue({ tipo: "ok", cervejas: [card("a"), card("b")] });
    abrir([
      { cervejaId: "a", quantidade: 2 },
      { cervejaId: "b", quantidade: 1 },
    ]);

    await tocar();

    expect(await screen.findByText("2 itens foram para a geladeira")).toBeInTheDocument();
    expect(total()).toBe("3");
    expect(screen.getByRole("button", { name: "Desfazer" }).closest("[role=status]")).toBeNull();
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
});
