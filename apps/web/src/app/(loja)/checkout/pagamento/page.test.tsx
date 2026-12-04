import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Error(`REDIRECT:${destino}`);
  },
}));

import Pagamento from "./page";

describe("/checkout/pagamento (rota antiga)", () => {
  it("não existe mais: leva à página única /checkout", () => {
    expect(() => Pagamento()).toThrow("REDIRECT:/checkout");
  });
});
