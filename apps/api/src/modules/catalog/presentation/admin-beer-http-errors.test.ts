import { describe, expect, it } from "vitest";
import { CodedHttpError } from "../../../common/errors/coded-http-error.js";
import { PhotoStorageUnavailableError } from "../domain/beer-photo.js";
import { withAdminBeerErrors } from "./admin-beer-http-errors.js";

describe("withAdminBeerErrors: armazenamento fora do ar", () => {
  it("PhotoStorageUnavailableError vira 503 STORAGE_UNAVAILABLE, com a mensagem do admin", async () => {
    const erro = await withAdminBeerErrors(() =>
      Promise.reject(new PhotoStorageUnavailableError()),
    ).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(CodedHttpError);
    expect(erro).toMatchObject({
      status: 503,
      code: "STORAGE_UNAVAILABLE",
      message: "Não conseguimos enviar a foto agora. Tente de novo em instantes.",
    });
  });

  it("um erro qualquer passa como está (segue 500 genérico adiante)", async () => {
    const original = new Error("outro");

    await expect(withAdminBeerErrors(() => Promise.reject(original))).rejects.toBe(original);
  });
});
