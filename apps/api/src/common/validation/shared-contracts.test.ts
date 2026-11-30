import { criarPerfilRequestSchema } from "@leguele/shared";
import { describe, expect, it } from "vitest";
import { ValidationError } from "../errors/validation-error.js";
import { zodDto } from "./zod-dto.js";
import { ZodValidationPipe } from "./zod-validation.pipe.js";

class CriarPerfilDto extends zodDto(criarPerfilRequestSchema) {}

describe("contratos compartilhados na API", () => {
  const pipe = new ZodValidationPipe();
  const metadata = { type: "body" as const, metatype: CriarPerfilDto };

  it("recusa o menor de 18 anos apontando o campo dataNascimento, com a mensagem do formulário", () => {
    let error: unknown;
    try {
      pipe.transform({ nome: "Ana", dataNascimento: "01/01/2020", aceite: true }, metadata);
    } catch (e) {
      error = e;
    }

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).issues).toEqual([
      {
        field: "dataNascimento",
        message: "Você precisa ter 18 anos ou mais para criar a conta.",
      },
    ]);
  });

  it("entrega o corpo válido com a data em AAAA-MM-DD", () => {
    expect(
      pipe.transform({ nome: "Ana", dataNascimento: "15/03/1992", aceite: true }, metadata),
    ).toEqual({ nome: "Ana", dataNascimento: "1992-03-15", aceite: true });
  });
});
