import { describe, expect, it, vi } from "vitest";
import { AdminCoupons } from "./admin-coupons.js";

const input = {
  codigo: "VERAO15",
  tipo: "percentual" as const,
  valor: 15,
  validoAte: "2030-02-28",
};
const now = () => new Date("2030-03-01T02:59:59Z");
it("informa o campo do código em disputa sem sobrescrever o cupom", async () => {
  const repo = {
    create: vi.fn().mockResolvedValue(null),
    list: vi.fn().mockResolvedValue([]),
    setActive: vi.fn().mockResolvedValue(null),
  };
  await expect(new AdminCoupons(repo, now).create(input)).rejects.toMatchObject({
    issues: [{ field: "codigo", message: "Código já em uso." }],
  });
});

describe("situação dos cupons", () => {
  const base = {
    id: "id",
    codigo: "TESTE",
    tipo: "percentual" as const,
    valor: 10,
    validoAte: "2030-03-01",
    minimoCentavos: null,
    limiteDeUsos: 5,
    usos: 0,
    ativo: true,
  };
  const repo = (overrides = {}) => ({
    create: vi.fn(),
    list: vi.fn().mockResolvedValue([]),
    setActive: vi.fn(),
    ...overrides,
  });

  it("lista datas e limites no fuso local, indicando expirado e esgotado", async () => {
    const repository = repo({
      list: vi.fn().mockResolvedValue([
        { ...base, validoAte: "2030-02-27" },
        { ...base, usos: 5 },
        { ...base, ativo: false },
      ]),
    });
    const result = await new AdminCoupons(repository, now).list();
    expect(result.map(({ situacao }) => situacao)).toEqual(["expirado", "esgotado", "desativado"]);
  });

  it("vale até 23:59 do dia em Maceió e expira à meia-noite", async () => {
    const repository = repo({
      list: vi.fn().mockResolvedValue([{ ...base, validoAte: "2030-02-28" }]),
    });
    const situationAt = async (instant: string) =>
      (await new AdminCoupons(repository, () => new Date(instant)).list())[0]?.situacao;

    await expect(situationAt("2030-03-01T02:59:59Z")).resolves.toBe("ativo");
    await expect(situationAt("2030-03-01T03:00:00Z")).resolves.toBe("expirado");
  });

  it("aplica a ativação e retorna null quando o cupom não existe", async () => {
    const repository = repo({ setActive: vi.fn().mockResolvedValue({ ...base, ativo: false }) });
    const service = new AdminCoupons(repository, now);
    await expect(service.setActive("id", false)).resolves.toMatchObject({ situacao: "desativado" });
    repository.setActive.mockResolvedValueOnce(null);
    await expect(service.setActive("missing", true)).resolves.toBeNull();
  });
});
