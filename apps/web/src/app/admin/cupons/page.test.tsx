import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar } = vi.hoisted(() => ({ lerToken: vi.fn(), buscar: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/cupons", () => ({ buscarCupons: buscar }));
vi.mock("./actions", () => ({ criarCupomAction: vi.fn(), definirAtivacaoAction: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
  useRouter: () => ({ push: vi.fn() }),
}));

import Cupons from "./page";

const abrir = async () => render(await Cupons());
const IR = "REDIRECT:/entrar?retorno=%2Fadmin%2Fcupons";

beforeEach(() => {
  lerToken.mockResolvedValue("tok");
  buscar.mockReset().mockResolvedValue({ tipo: "ok", cupons: [] });
});

describe("/admin/cupons", () => {
  it("sem sessão, ou com a API respondendo 401, leva a entrar e volta aos cupons", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow(IR);

    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "sem-sessao" });
    await expect(abrir()).rejects.toThrow(IR);
  });

  it("mostra o título, a volta para o Resumo e a lista da API, sem aviso de demonstração", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Cupons" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao resumo" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByText("Nenhum cupom criado.")).toBeInTheDocument();
    expect(screen.queryByText(/simulad/i)).toBeNull();
    expect(buscar).toHaveBeenCalledWith("tok");
  });

  it("falha da API: alerta e 'Tentar de novo', sem dizer que não há cupons", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar os cupons.");
    const tentar = screen.getByRole("link", { name: "Tentar de novo" });
    expect(tentar).toHaveAttribute("href", "/admin/cupons");
    expect(tentar).toHaveAttribute("data-tentar-de-novo");
    expect(screen.queryByText("Nenhum cupom criado.")).toBeNull();
  });
});
