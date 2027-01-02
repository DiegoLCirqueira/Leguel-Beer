import type { CervejaCard, EnderecoResposta, GeladeiraRequest } from "@leguele/shared";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";

const roteador = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/checkout", useRouter: () => roteador }));
import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import { CHAVE_DO_CHECKOUT } from "@/lib/checkout/estado";
import { CHAVE_DA_GELADEIRA } from "@/lib/geladeira/armazenamento";
import type { ContaDaGeladeira, ResultadoDaConta } from "@/lib/geladeira/conta";
import { FinalizarPedido } from "./finalizar-pedido";

const mare: CervejaCard = {
  id: "mare",
  slug: "mare",
  nome: "Maré Alta",
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 65,
  volumeMl: 600,
  precoCentavos: 5000,
  destaque: false,
  quantidadeDisponivel: 9,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
};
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
/** A conta devolve o que recebeu: 1 cerveja de R$ 50,00. */
const resposta = (quantidade: number): ResultadoDaConta => ({
  tipo: "ok",
  resposta: {
    itens: [{ cerveja: mare, quantidade, totalCentavos: quantidade * 5000 }],
    quantidadeTotal: quantidade,
    subtotalCentavos: quantidade * 5000,
    ajustes: [],
  },
});
const contaFalsa = (): ContaDaGeladeira => ({
  buscar: vi.fn().mockResolvedValue(resposta(2)),
  enviar: vi.fn(async (r: GeladeiraRequest) => resposta(r.itens[0]?.quantidade ?? 0)),
  validar: vi.fn().mockResolvedValue({ tipo: "erro" }),
});
const ok = (subtotalCentavos = 10000, descontoCentavos = 1000) => ({
  tipo: "ok",
  previa: { cupom: "LEGUELE10", subtotalCentavos, descontoCentavos },
});

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  roteador.push.mockReset();
});

const abrir = ({
  aplicarCupom = vi.fn().mockResolvedValue(ok()),
  finalizar = vi.fn().mockResolvedValue({ tipo: "ok", pedidoId: "p1" }),
  conta,
}: {
  aplicarCupom?: ReturnType<typeof vi.fn>;
  finalizar?: ReturnType<typeof vi.fn>;
  conta?: ContaDaGeladeira;
} = {}) => {
  localStorage.setItem(
    CHAVE_DA_GELADEIRA,
    JSON.stringify({ versao: 1, itens: [{ cerveja: mare, quantidade: 2 }] }),
  );
  const vista = render(
    <GeladeiraProvider {...(conta ? { conta } : {})}>
      <FinalizarPedido
        enderecos={[casa]}
        cotarFrete={vi
          .fn()
          .mockResolvedValue({ tipo: "frete", frete: { tipo: "valor", centavos: 1300 } })}
        finalizar={finalizar as never}
        aplicarCupom={aplicarCupom as never}
      />
    </GeladeiraProvider>,
  );
  return { ...vista, aplicarCupom, finalizar };
};

const campo = () => screen.getByRole("textbox", { name: "Cupom de desconto" });
const aplicar = async (codigo = " leguele10 ") => {
  await userEvent.type(campo(), codigo);
  await userEvent.click(screen.getByRole("button", { name: "Aplicar" }));
};
const resumo = () => screen.getByRole("region", { name: "Seu pedido" });
const entrega = () => screen.getByRole("region", { name: "Entrega ou retirada" });
const botaoFinalizar = () => screen.getByRole("button", { name: /Finalizar pedido/ });
const guardado = () => JSON.parse(sessionStorage.getItem(CHAVE_DO_CHECKOUT) ?? "{}").cupom;

describe("cupom em Finalizar pedido", () => {
  it("vazio: campo e Aplicar (desligado sem texto), sem linha de desconto nem violações do axe", async () => {
    const { container } = abrir();

    expect(campo()).toHaveValue("");
    expect(screen.getByRole("button", { name: "Aplicar" })).toBeDisabled();
    expect(screen.queryByText(/Desconto \(/)).toBeNull();
    const { violations } = await axe.run(container, {
      rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
    });
    expect(violations).toEqual([]);
  });

  it("o botão Aplicar ocupa só o seu texto: o campo fica com a largura que sobra", () => {
    abrir();

    const botao = screen.getByRole("button", { name: "Aplicar" });
    expect(botao).toHaveClass("w-auto", "shrink-0");
    expect(botao).not.toHaveClass("w-full");
  });

  it("aplicado: linha com o desconto da API, total menor, Remover com foco e código enviado ao finalizar", async () => {
    const { aplicarCupom, finalizar } = abrir();
    expect(await within(entrega()).findByText("R$ 13,00")).toBeVisible();

    await aplicar();

    expect(aplicarCupom).toHaveBeenCalledTimes(1);
    expect(aplicarCupom).toHaveBeenCalledWith("LEGUELE10");
    expect(within(resumo()).getByText("Desconto (LEGUELE10)")).toBeVisible();
    expect(within(resumo()).getByText("- R$ 10,00")).toBeVisible();
    expect(within(entrega()).getByText("R$ 103,00")).toBeVisible();
    expect(screen.getByRole("button", { name: "Remover cupom LEGUELE10" })).toHaveFocus();
    expect(guardado()).toBe("LEGUELE10");

    await userEvent.click(botaoFinalizar());
    expect(finalizar).toHaveBeenCalledWith(
      expect.objectContaining({ cupom: "LEGUELE10", totalVistoCentavos: 10300 }),
    );
  });

  it("aplicando: Aplicar e Finalizar esperam a resposta", async () => {
    let responder!: (r: unknown) => void;
    abrir({
      aplicarCupom: vi.fn().mockReturnValue(new Promise((resolve) => (responder = resolve))),
    });
    await within(entrega()).findByText("R$ 13,00");

    await aplicar();

    expect(screen.getByRole("button", { name: "Aplicar" })).toBeDisabled();
    expect(botaoFinalizar()).toBeDisabled();

    await act(async () => responder(ok()));
    expect(botaoFinalizar()).toBeEnabled();
  });

  it("Remover tira o desconto, esquece o código e devolve o foco ao campo", async () => {
    abrir();
    await within(entrega()).findByText("R$ 13,00");
    await aplicar();

    await userEvent.click(screen.getByRole("button", { name: "Remover cupom LEGUELE10" }));

    expect(screen.queryByText(/Desconto \(/)).toBeNull();
    expect(within(entrega()).getByText("R$ 113,00")).toBeVisible();
    expect(guardado()).toBeUndefined();
    expect(campo()).toHaveFocus();
  });

  it.each([
    [{ tipo: "recusado", mensagem: "Cupom expirado." }, "Cupom expirado."],
    [{ tipo: "erro" }, "Não foi possível aplicar o cupom. Tente de novo."],
    [{ tipo: "limite" }, "Muitas tentativas. Aguarde um minuto."],
  ])(
    "não vale (%o): alerta ligado ao campo, texto fica e dá para finalizar sem cupom",
    async (r, texto) => {
      const { finalizar } = abrir({ aplicarCupom: vi.fn().mockResolvedValue(r) });
      await within(entrega()).findByText("R$ 13,00");

      await aplicar("velho10");

      expect(screen.getByRole("alert")).toHaveTextContent(texto);
      expect(campo()).toHaveAccessibleDescription(texto);
      expect(campo()).toHaveValue("velho10");
      await userEvent.click(botaoFinalizar());
      expect(finalizar.mock.calls[0]?.[0]).not.toHaveProperty("cupom");
    },
  );

  it("sessão vencida ao aplicar leva a entrar", async () => {
    abrir({ aplicarCupom: vi.fn().mockResolvedValue({ tipo: "sem-sessao" }) });

    await aplicar();

    expect(roteador.push).toHaveBeenCalledWith("/entrar?retorno=%2Fcheckout");
  });

  it("ao recarregar, o código guardado é conferido de novo", async () => {
    sessionStorage.setItem(CHAVE_DO_CHECKOUT, JSON.stringify({ cupom: "LEGUELE10" }));

    const { aplicarCupom } = abrir();

    expect(await within(resumo()).findByText("- R$ 10,00")).toBeVisible();
    expect(aplicarCupom).toHaveBeenCalledWith("LEGUELE10");
  });

  it("mudou a quantidade: confere de novo depois que a conta recebe a Geladeira", async () => {
    const aplicarCupom = vi.fn().mockResolvedValueOnce(ok()).mockResolvedValue(ok(15000, 1500));
    abrir({ aplicarCupom, conta: contaFalsa() });
    await within(entrega()).findByText("R$ 13,00");
    await aplicar();

    await userEvent.click(within(resumo()).getByRole("button", { name: "Aumentar quantidade" }));

    expect(await within(resumo()).findByText("- R$ 15,00")).toBeVisible();
    expect(within(entrega()).getByText("R$ 148,00")).toBeVisible();
  });

  it("deixou de valer ao finalizar (409): sai do resumo, total volta e a mensagem fica no campo", async () => {
    const finalizar = vi.fn().mockResolvedValue({
      tipo: "recusado",
      codigo: "COUPON_REJECTED",
      mensagem: "Cupom inválido.",
    });
    abrir({ finalizar });
    await within(entrega()).findByText("R$ 13,00");
    await aplicar();

    await userEvent.click(botaoFinalizar());

    expect(screen.getByRole("alert")).toHaveTextContent("Cupom inválido.");
    expect(campo()).toHaveFocus();
    expect(screen.queryByText(/Desconto \(/)).toBeNull();
    expect(within(entrega()).getByText("R$ 113,00")).toBeVisible();
    expect(guardado()).toBeUndefined();
  });
});
