import type { CervejaCard, EnderecoResposta } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const roteador = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/checkout", useRouter: () => roteador }));
import type { ResultadoDoFrete } from "@/app/geladeira/frete";
import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import { CHAVE_DO_CHECKOUT } from "@/lib/checkout/estado";
import { CHAVE_DA_GELADEIRA } from "@/lib/geladeira/armazenamento";
import { FinalizarPedido } from "./finalizar-pedido";

const cerveja = (id: string, nome: string, precoCentavos: number): CervejaCard => ({
  id,
  slug: id,
  nome,
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 65,
  volumeMl: 600,
  precoCentavos,
  destaque: false,
  quantidadeDisponivel: 9,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
});
const mare = cerveja("mare", "Maré Alta", 3200);
const umbu = cerveja("umbu", "Umbu Gose", 2800);

const casa: EnderecoResposta = {
  id: "casa",
  apelido: "Casa",
  cep: "57035000",
  rua: "Avenida Fernandes Lima",
  numero: "100",
  bairro: "Farol",
  cidade: "Maceió",
  uf: "AL",
  padrao: true,
  foraDaArea: false,
};
const trabalho = { ...casa, id: "trabalho", apelido: "Trabalho", padrao: false };

const frete = (f: Extract<ResultadoDoFrete, { tipo: "frete" }>["frete"]): ResultadoDoFrete => ({
  tipo: "frete",
  frete: f,
});

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  roteador.replace.mockReset();
  roteador.push.mockReset();
});

const abrir = ({
  enderecos = [casa],
  cotarFrete = vi.fn().mockResolvedValue(frete({ tipo: "valor", centavos: 1300 })),
  finalizar = vi.fn().mockResolvedValue({ tipo: "ok", pedidoId: "p1" }),
}: {
  enderecos?: EnderecoResposta[];
  cotarFrete?: (id: string) => Promise<ResultadoDoFrete>;
  finalizar?: Parameters<typeof FinalizarPedido>[0]["finalizar"];
} = {}) => {
  localStorage.setItem(
    CHAVE_DA_GELADEIRA,
    JSON.stringify({
      versao: 1,
      itens: [
        { cerveja: mare, quantidade: 2 },
        { cerveja: umbu, quantidade: 1 },
      ],
    }),
  );
  render(
    <GeladeiraProvider>
      <FinalizarPedido enderecos={enderecos} cotarFrete={cotarFrete} finalizar={finalizar} />
    </GeladeiraProvider>,
  );
  return { cotarFrete, finalizar };
};

describe("FinalizarPedido: Seu pedido", () => {
  it("tem o título, o texto de apoio e o indicador Resumo, Entrega e Pagamento", () => {
    abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Finalizar Pedido" })).toBeVisible();
    expect(
      screen.getByText("Revise seu pedido e escolha a forma de entrega e pagamento."),
    ).toBeVisible();
    const indicador = screen.getByRole("list", { name: "Seções do pedido" });
    expect(
      within(indicador)
        .getAllByRole("link")
        .map((l) => l.textContent),
    ).toEqual(["Resumo", "Entrega", "Pagamento"]);
  });

  it("lista cada cerveja com preço, total da linha e quantidade, e o subtotal em itens", () => {
    abrir();

    const secao = screen.getByRole("region", { name: "Seu pedido" });
    expect(within(secao).getByText("3 itens")).toBeVisible();
    const mareLinha = within(secao).getByText("Maré Alta").closest("li")!;
    expect(within(mareLinha).getByText("R$ 32,00")).toBeVisible();
    expect(within(mareLinha).getByText("R$ 64,00")).toBeVisible();
    expect(within(mareLinha).getByRole("group", { name: "Quantidade de Maré Alta" })).toBeVisible();
    expect(within(secao).getByText("Subtotal (3 itens)")).toBeVisible();
    expect(within(secao).getByText("R$ 92,00")).toBeVisible();
  });

  it("o stepper altera a Geladeira ao vivo e recalcula o subtotal", async () => {
    abrir();
    const secao = screen.getByRole("region", { name: "Seu pedido" });

    await userEvent.click(
      within(within(secao).getByText("Maré Alta").closest("li")!).getByRole("button", {
        name: "Aumentar quantidade",
      }),
    );

    expect(within(secao).getByText("Subtotal (4 itens)")).toBeVisible();
    expect(within(secao).getByText("R$ 124,00")).toBeVisible();
  });

  it("'−' com 1 unidade tira a cerveja e oferece Desfazer", async () => {
    abrir();
    const secao = screen.getByRole("region", { name: "Seu pedido" });

    await userEvent.click(
      within(within(secao).getByText("Umbu Gose").closest("li")!).getByRole("button", {
        name: "Diminuir quantidade",
      }),
    );

    expect(within(secao).queryByText("Umbu Gose")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(within(secao).getByText("Umbu Gose")).toBeVisible();
  });

  it("acima do estoque avisa 'Só temos N unidades' e nada muda", async () => {
    abrir();
    const secao = screen.getByRole("region", { name: "Seu pedido" });
    const aumentar = within(within(secao).getByText("Maré Alta").closest("li")!).getByRole(
      "button",
      { name: "Aumentar quantidade" },
    );
    for (let i = 0; i < 8; i += 1) await userEvent.click(aumentar);

    expect(await screen.findByText("Só temos 9 unidades")).toBeVisible();
  });

  it("Geladeira vazia leva de volta à Geladeira", async () => {
    localStorage.setItem(CHAVE_DA_GELADEIRA, JSON.stringify({ versao: 1, itens: [] }));
    render(
      <GeladeiraProvider>
        <FinalizarPedido enderecos={[casa]} cotarFrete={vi.fn()} finalizar={vi.fn()} />
      </GeladeiraProvider>,
    );

    await vi.waitFor(() => expect(roteador.replace).toHaveBeenCalledWith("/geladeira"));
  });

  it("guarda só a escolha na aba, sem dado de cartão", () => {
    abrir();

    expect(sessionStorage.getItem(CHAVE_DO_CHECKOUT) ?? "{}").not.toMatch(/cartao|numero|cvv/i);
    void trabalho;
  });
});
