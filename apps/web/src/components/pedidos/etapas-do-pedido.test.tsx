import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EtapasDoPedido } from "./etapas-do-pedido";

const ligacoes = () =>
  [...document.querySelectorAll("[data-ligacao]")].map((l) => l.getAttribute("data-ligacao"));

describe("EtapasDoPedido: a linha entre as etapas", () => {
  it("em preparo: verde até a etapa atual e cinza depois dela", () => {
    render(<EtapasDoPedido pedido={{ status: "em-preparo", historico: [] }} />);

    expect(ligacoes()).toEqual(["alcancada", "alcancada", "futura", "futura"]);
  });

  it("aguardando pagamento: a linha toda fica cinza", () => {
    render(<EtapasDoPedido pedido={{ status: "aguardando-pagamento", historico: [] }} />);

    expect(ligacoes()).toEqual(["futura", "futura", "futura", "futura"]);
  });

  it("entregue: a linha toda fica verde", () => {
    render(<EtapasDoPedido pedido={{ status: "entregue", historico: [] }} />);

    expect(ligacoes()).toEqual(["alcancada", "alcancada", "alcancada", "alcancada"]);
  });

  it("cancelado: verde até onde chegou e vermelha até o Cancelado", () => {
    render(
      <EtapasDoPedido
        pedido={{
          status: "cancelado",
          historico: [
            { status: "aguardando-pagamento", em: "2026-11-09T19:30:00.000Z" },
            { status: "pago", em: "2026-11-09T19:31:00.000Z" },
          ],
        }}
      />,
    );

    expect(ligacoes()).toEqual(["alcancada", "cancelada"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("a linha é só decoração: fica fora da árvore de acessibilidade e a lista segue com 5 etapas", () => {
    render(<EtapasDoPedido pedido={{ status: "em-preparo", historico: [] }} />);

    for (const l of document.querySelectorAll("[data-ligacao]")) {
      expect(l).toHaveAttribute("aria-hidden", "true");
    }
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByRole("list", { name: "Andamento do pedido" })).toBeInTheDocument();
  });

  it("o círculo de cada etapa tem fundo sólido: a linha não aparece por baixo dele", () => {
    render(
      <EtapasDoPedido
        pedido={{
          status: "cancelado",
          historico: [
            { status: "aguardando-pagamento", em: "2026-11-09T19:30:00.000Z" },
            { status: "pago", em: "2026-11-09T19:31:00.000Z" },
          ],
        }}
      />,
    );
    const { unmount } = render(<EtapasDoPedido pedido={{ status: "em-preparo", historico: [] }} />);

    for (const circulo of document.querySelectorAll("li > span:not([data-ligacao]) > span")) {
      // Sem uma cor de fundo opaca (fundo da página ou o verde cheio), a linha apareceria por baixo.
      expect(circulo.className).toMatch(/bg-fundo|--color-fundo|(^|\s)bg-primaria(\s|$)/);
    }
    unmount();
  });
});

describe("EtapasDoPedido: rótulos em telas estreitas", () => {
  it("o rótulo encolhe com a largura da tela (de 11 a 12 px) para 'Aguardando' caber na 1ª célula", () => {
    render(<EtapasDoPedido pedido={{ status: "em-preparo", historico: [] }} />);

    const rotulo = screen.getByText("Aguardando pagamento");
    expect(rotulo.className).toContain("text-[clamp(11px,3vw,12px)]");
  });
});
