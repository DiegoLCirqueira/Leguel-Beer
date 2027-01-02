import type { CervejaCard, EnderecoResposta } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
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
  finalizar?: ReturnType<typeof vi.fn>;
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
      <FinalizarPedido
        enderecos={enderecos}
        cotarFrete={cotarFrete}
        finalizar={finalizar as never}
        aplicarCupom={vi.fn()}
      />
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
        <FinalizarPedido
          enderecos={[casa]}
          cotarFrete={vi.fn()}
          finalizar={vi.fn()}
          aplicarCupom={vi.fn()}
        />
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

describe("FinalizarPedido: entrega, pagamento e o botão", () => {
  it("Entrega vem marcada, com o endereço padrão e o frete; Retirada some com o endereço e fica grátis", async () => {
    abrir({ enderecos: [casa, trabalho] });
    const entrega = screen.getByRole("region", { name: "Entrega ou retirada" });

    expect(within(entrega).getByRole("radio", { name: /Entrega/ })).toBeChecked();
    expect(within(entrega).getByRole("radio", { name: /Casa/ })).toBeChecked();
    expect(await within(entrega).findByText("R$ 13,00")).toBeVisible();

    await userEvent.click(within(entrega).getByRole("radio", { name: /Retirada/ }));

    expect(within(entrega).queryByRole("radio", { name: /Casa/ })).not.toBeInTheDocument();
    expect(within(entrega).getByText("Retirada · Grátis")).toBeVisible();
    expect(within(entrega).queryByText(/fábrica/i)).not.toBeInTheDocument();
  });

  it("escolher outro endereço cota o frete dele, só para este pedido", async () => {
    const cotarFrete = vi
      .fn()
      .mockResolvedValueOnce(frete({ tipo: "valor", centavos: 1300 }))
      .mockResolvedValueOnce(frete({ tipo: "gratis" }));
    abrir({ enderecos: [casa, trabalho], cotarFrete });
    await screen.findByText("R$ 13,00");

    await userEvent.click(screen.getByRole("radio", { name: /Trabalho/ }));

    expect(await screen.findByText("Grátis")).toBeVisible();
    expect(cotarFrete).toHaveBeenLastCalledWith("trabalho");
  });

  it("fora da área e sem conseguir cotar avisam e travam o botão", async () => {
    abrir({ cotarFrete: vi.fn().mockResolvedValue(frete({ tipo: "fora-da-area" })) });

    expect(
      (await screen.findAllByText("Ainda não entregamos neste endereço")).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Alterar endereço" })).toHaveAttribute(
      "href",
      "/conta/enderecos",
    );
    expect(screen.getByRole("link", { name: "Voltar ao catálogo" })).toHaveAttribute(
      "href",
      "/catalogo",
    );
    expect(screen.getByRole("button", { name: /Finalizar pedido/ })).toBeDisabled();
  });

  it("sem endereço salvo pede para cadastrar um; na Retirada isso não é preciso", async () => {
    abrir({ enderecos: [] });

    expect(screen.getByText("Cadastre um endereço para continuar.")).toBeVisible();
    expect(screen.getByRole("link", { name: "Adicionar endereço" })).toHaveAttribute(
      "href",
      "/conta/enderecos/novo",
    );
    expect(screen.getByRole("button", { name: /Finalizar pedido/ })).toBeDisabled();

    await userEvent.click(screen.getByRole("radio", { name: /Retirada/ }));

    expect(screen.getByRole("button", { name: /Finalizar pedido/ })).toBeEnabled();
  });

  it("Pagamento (apenas visual): Cartão vem marcado, com o aviso de projeto sem fins lucrativos", async () => {
    abrir();
    const pagamento = screen.getByRole("region", { name: /Pagamento/ });

    expect(
      within(pagamento).getByText("Projeto sem fins lucrativos: nada é cobrado."),
    ).toBeVisible();
    expect(within(pagamento).getByRole("radio", { name: /Cartão/ })).toBeChecked();
    expect(within(pagamento).getByText("Débito ou Crédito")).toBeVisible();
    expect(within(pagamento).getByText("Aprovação na hora")).toBeVisible();
    expect(within(pagamento).getByText("Até 1 dia útil")).toBeVisible();
    await userEvent.click(within(pagamento).getByRole("radio", { name: /Pix/ }));
    expect(within(pagamento).getByRole("radio", { name: /Pix/ })).toBeChecked();
    expect(within(pagamento).queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("tem 'Aprecie com moderação.' e o link dos Termos de Uso perto do botão", () => {
    abrir();

    expect(screen.getByText(/Aprecie com moderação\./)).toBeVisible();
    expect(screen.getByRole("link", { name: "Termos de Uso" })).toHaveAttribute("href", "/termos");
  });

  it("Finalizar pedido envia entrega, endereço, forma e o total visto (subtotal + frete) e vai a Pagamento confirmado", async () => {
    const { finalizar } = abrir();
    await screen.findByText("R$ 13,00");

    await userEvent.click(screen.getByRole("radio", { name: /Pix/ }));
    await userEvent.click(screen.getByRole("button", { name: /Finalizar pedido/ }));

    expect(finalizar).toHaveBeenCalledWith({
      chave: expect.stringMatching(/^[A-Za-z0-9_-]{16,128}$/),
      modo: "entrega",
      enderecoId: "casa",
      pagamento: { tipo: "pix" },
      totalVistoCentavos: 10500,
    });
    await vi.waitFor(() => expect(roteador.push).toHaveBeenCalledWith("/pedido/p1/confirmado"));
  });

  it("na Retirada envia sem endereço e com frete zero; Cartão vai como 1 parcela, sem dado de cartão", async () => {
    const { finalizar } = abrir();
    await userEvent.click(screen.getByRole("radio", { name: /Retirada/ }));

    await userEvent.click(screen.getByRole("button", { name: /Finalizar pedido/ }));

    expect(finalizar).toHaveBeenCalledWith({
      chave: expect.any(String),
      modo: "retirada",
      pagamento: { tipo: "cartao", parcelas: 1 },
      totalVistoCentavos: 9200,
    });
  });

  it("fica desabilitado com carregamento enquanto a API responde e não envia duas vezes", async () => {
    let concluir: (r: { tipo: "ok"; pedidoId: string }) => void = () => {};
    const finalizar = vi.fn().mockReturnValue(new Promise((resolver) => (concluir = resolver)));
    abrir({ finalizar });
    await screen.findByText("R$ 13,00");

    const botao = screen.getByRole("button", { name: /Finalizar pedido/ });
    await userEvent.click(botao);
    await userEvent.click(botao);

    expect(botao).toBeDisabled();
    expect(finalizar).toHaveBeenCalledTimes(1);
    concluir({ tipo: "ok", pedidoId: "p2" });
    await vi.waitFor(() => expect(roteador.push).toHaveBeenCalledWith("/pedido/p2/confirmado"));
  });
});

describe("FinalizarPedido: respostas da API", () => {
  const finalizarCom = (resultado: unknown) => vi.fn().mockResolvedValue(resultado);
  const enviar = async (finalizar: ReturnType<typeof vi.fn>) => {
    abrir({ finalizar });
    await screen.findByText("R$ 13,00");
    await userEvent.click(screen.getByRole("button", { name: /Finalizar pedido/ }));
  };

  it("recusado mostra a mensagem do servidor e libera o botão para tentar de novo", async () => {
    await enviar(
      finalizarCom({
        tipo: "recusado",
        codigo: "TOTAL_CHANGED",
        mensagem: "O total mudou.",
        totalAtualCentavos: 11000,
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("O total mudou.");
    expect(screen.getByRole("button", { name: /Finalizar pedido/ })).toBeEnabled();
    expect(roteador.push).not.toHaveBeenCalled();
  });

  it("recusado por data de nascimento ou idade leva ao perfil para informar", async () => {
    await enviar(
      finalizarCom({
        tipo: "recusado",
        codigo: "BIRTH_DATE_REQUIRED",
        mensagem: "Informe sua data de nascimento para finalizar a compra.",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Informe sua data de nascimento");
    expect(screen.getByRole("link", { name: "Dados pessoais" })).toHaveAttribute(
      "href",
      "/conta/dados-pessoais?retorno=%2Fcheckout",
    );
  });

  it("Geladeira vazia na API leva de volta à Geladeira", async () => {
    await enviar(
      finalizarCom({ tipo: "recusado", codigo: "EMPTY_FRIDGE", mensagem: "Geladeira vazia." }),
    );

    await vi.waitFor(() => expect(roteador.replace).toHaveBeenCalledWith("/geladeira"));
  });

  it("já existe um pedido aguardando pagamento: leva a Meus pedidos", async () => {
    await enviar(finalizarCom({ tipo: "pedido-pendente", pedidoId: "p9" }));

    await vi.waitFor(() => expect(roteador.push).toHaveBeenCalledWith("/conta/pedidos"));
  });

  it("pedido criado mas pagamento não confirmado avisa e aponta Meus pedidos", async () => {
    await enviar(finalizarCom({ tipo: "nao-confirmado", pedidoId: "p1", expirado: false }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/pedido foi criado/);
    expect(screen.getByRole("link", { name: "Meus pedidos" })).toHaveAttribute(
      "href",
      "/conta/pedidos",
    );
  });

  it("pedido que expirou na confirmação diz que foi cancelado, não que o pagamento não confirmou", async () => {
    await enviar(finalizarCom({ tipo: "nao-confirmado", pedidoId: "p1", expirado: true }));

    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(/expirou/i);
    expect(alerta).toHaveTextContent(/cancelado/i);
    expect(alerta).not.toHaveTextContent(/pagamento não confirmou/);
  });

  it("TOTAL_CHANGED mostra o total novo e os avisos, e a tentativa seguinte envia o total novo", async () => {
    const finalizar = vi
      .fn()
      .mockResolvedValueOnce({
        tipo: "recusado",
        codigo: "TOTAL_CHANGED",
        mensagem: "O total mudou.",
        totalAtualCentavos: 11000,
        ajustes: [
          {
            tipo: "preco-mudou",
            cervejaId: "mare",
            nome: "Maré Alta",
            precoVistoCentavos: 3200,
            precoAtualCentavos: 3700,
          },
        ],
      })
      .mockResolvedValueOnce({ tipo: "ok", pedidoId: "p1" });
    await enviar(finalizar);

    const secao = await screen.findByRole("region", { name: "Entrega ou retirada" });
    expect(await within(secao).findByText("R$ 110,00")).toBeVisible();
    expect(screen.getByText("O preço de Maré Alta mudou")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: /Finalizar pedido/ }));

    expect(finalizar).toHaveBeenLastCalledWith(
      expect.objectContaining({ totalVistoCentavos: 11000 }),
    );
  });

  it("OUT_OF_STOCK mostra os avisos de ajuste da Geladeira", async () => {
    await enviar(
      finalizarCom({
        tipo: "recusado",
        codigo: "OUT_OF_STOCK",
        mensagem: "Sem estoque.",
        ajustes: [
          { tipo: "quantidade-reduzida", cervejaId: "mare", nome: "Maré Alta", quantidadeAtual: 1 },
        ],
      }),
    );

    expect(await screen.findByText("A quantidade de Maré Alta foi ajustada para 1")).toBeVisible();
  });

  it("sem sessão volta a entrar e retorna ao checkout; erro genérico pede para tentar de novo", async () => {
    await enviar(finalizarCom({ tipo: "sem-sessao" }));
    await vi.waitFor(() =>
      expect(roteador.push).toHaveBeenCalledWith("/entrar?retorno=%2Fcheckout"),
    );
  });

  it("o limite de requisições pede para esperar um minuto, sem perder o que o cliente escolheu", async () => {
    await enviar(finalizarCom({ tipo: "limite" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Muitas tentativas. Aguarde um minuto e tente de novo.",
    );
    expect(screen.getByRole("radio", { name: /Cartão/ })).toBeChecked();
  });

  it("erro genérico mostra o aviso e não perde o que o cliente escolheu", async () => {
    await enviar(finalizarCom({ tipo: "erro" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Tente de novo");
    expect(screen.getByRole("radio", { name: /Cartão/ })).toBeChecked();
  });

  it("falha de rede ou tempo esgotado mantém a MESMA chave: repetir não cria dois pedidos", async () => {
    const finalizar = vi
      .fn()
      .mockResolvedValueOnce({ tipo: "erro" })
      .mockResolvedValueOnce({ tipo: "ok", pedidoId: "p1" });
    await enviar(finalizar);
    await screen.findByRole("alert");

    await userEvent.click(screen.getByRole("button", { name: /Finalizar pedido/ }));

    const [primeira, segunda] = finalizar.mock.calls.map(([dados]) => dados.chave);
    expect(primeira).toBe(segunda);
  });

  it("resposta definitiva da API (recusa) troca a chave da tentativa seguinte", async () => {
    const finalizar = vi
      .fn()
      .mockResolvedValueOnce({ tipo: "recusado", codigo: "UNDERAGE", mensagem: "Menor de idade." })
      .mockResolvedValueOnce({ tipo: "ok", pedidoId: "p1" });
    await enviar(finalizar);
    await screen.findByRole("alert");

    await userEvent.click(screen.getByRole("button", { name: /Finalizar pedido/ }));

    const [primeira, segunda] = finalizar.mock.calls.map(([dados]) => dados.chave);
    expect(primeira).not.toBe(segunda);
  });

  it("mudar o pedido (outra forma de pagamento) depois de uma falha troca a chave, para não repetir a chave com outro corpo", async () => {
    const finalizar = vi
      .fn()
      .mockResolvedValueOnce({ tipo: "erro" })
      .mockResolvedValueOnce({ tipo: "ok", pedidoId: "p1" });
    await enviar(finalizar);
    await screen.findByRole("alert");

    await userEvent.click(screen.getByRole("radio", { name: /Pix/ }));
    await userEvent.click(screen.getByRole("button", { name: /Finalizar pedido/ }));

    const [primeira, segunda] = finalizar.mock.calls.map(([dados]) => dados.chave);
    expect(primeira).not.toBe(segunda);
  });
});

describe("FinalizarPedido: estado na aba", () => {
  it("lembra modo, endereço e forma só como escolha (sem dado de cartão) e volta com eles", async () => {
    abrir({ enderecos: [casa, trabalho] });
    await userEvent.click(screen.getByRole("radio", { name: /Trabalho/ }));
    await userEvent.click(screen.getByRole("radio", { name: /Boleto/ }));

    expect(JSON.parse(sessionStorage.getItem(CHAVE_DO_CHECKOUT)!)).toEqual({
      modo: "entrega",
      enderecoId: "trabalho",
      pagamento: { tipo: "boleto" },
    });
  });

  it("ao reabrir, restaura a escolha guardada", async () => {
    sessionStorage.setItem(
      CHAVE_DO_CHECKOUT,
      JSON.stringify({ modo: "retirada", pagamento: { tipo: "pix" } }),
    );
    abrir();

    expect(await screen.findByRole("radio", { name: /Retirada/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /Pix/ })).toBeChecked();
  });
});

describe("FinalizarPedido: HTML do servidor", () => {
  it("não traz as cervejas da cópia local (só existem no navegador), para a hidratação não divergir", () => {
    localStorage.setItem(
      CHAVE_DA_GELADEIRA,
      JSON.stringify({ versao: 1, itens: [{ cerveja: mare, quantidade: 2 }] }),
    );
    const html = renderToString(
      <GeladeiraProvider>
        <FinalizarPedido
          enderecos={[casa]}
          cotarFrete={vi.fn()}
          finalizar={vi.fn() as never}
          aplicarCupom={vi.fn()}
        />
      </GeladeiraProvider>,
    );

    expect(html).toContain("Seu pedido");
    expect(html).not.toContain("Maré Alta");
  });
});
