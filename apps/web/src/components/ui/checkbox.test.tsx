import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Checkbox } from "./checkbox";

function Controlado() {
  const [marcado, setMarcado] = useState(false);
  return (
    <label>
      <Checkbox checked={marcado} onChange={(e) => setMarcado(e.target.checked)} />
      Aceito
    </label>
  );
}

describe("Checkbox", () => {
  it("é uma caixa de marcar de verdade, ligada ao rótulo, que o clique alterna", async () => {
    render(<Controlado />);

    const caixa = screen.getByRole("checkbox", { name: "Aceito" });
    expect(caixa).not.toBeChecked();
    await userEvent.click(caixa);

    expect(caixa).toBeChecked();
  });

  it("repassa id, name, aria e disabled ao input", () => {
    render(
      <Checkbox
        id="aceite"
        name="aceite"
        aria-describedby="aceite-erro"
        aria-invalid
        disabled
        readOnly
        checked={false}
      />,
    );

    const caixa = screen.getByRole("checkbox");
    expect(caixa).toHaveAttribute("id", "aceite");
    expect(caixa).toHaveAttribute("name", "aceite");
    expect(caixa).toHaveAttribute("aria-describedby", "aceite-erro");
    expect(caixa).toHaveAttribute("aria-invalid", "true");
    expect(caixa).toBeDisabled();
  });

  it("o visto é decorativo (aria-hidden) e aparece só com a caixa marcada (peer-checked)", () => {
    const { container } = render(<Checkbox defaultChecked />);

    const visto = container.querySelector("svg");
    expect(visto).toHaveAttribute("aria-hidden", "true");
    expect(visto).toHaveClass("hidden", "peer-checked:block");
  });

  it("sem opções a caixa tem 24 px, canto md e borda 2; com tamanho e estilo próprios, usa os dados", () => {
    const { container, rerender } = render(<Checkbox />);
    expect(container.firstElementChild).toHaveClass("size-6");
    expect(screen.getByRole("checkbox")).toHaveClass("rounded-md", "border-2");

    rerender(<Checkbox caixaStyle={{ width: 18, height: 20 }} inputStyle={{ borderWidth: 3 }} />);

    expect(container.firstElementChild).not.toHaveClass("size-6");
    expect(container.firstElementChild).toHaveStyle({ width: "18px", height: "20px" });
    expect(screen.getByRole("checkbox")).not.toHaveClass("rounded-md");
    expect(screen.getByRole("checkbox")).toHaveStyle({ borderWidth: "3px" });
  });

  it("aceita classes extras na caixa e no visto", () => {
    const { container } = render(
      <Checkbox inputClassName="bg-superficie" vistoClassName="inset-[12%] size-[76%]" />,
    );

    expect(screen.getByRole("checkbox")).toHaveClass("bg-superficie", "border-primaria");
    expect(container.querySelector("svg")).toHaveClass("inset-[12%]", "size-[76%]");
    expect(container.querySelector("svg")).not.toHaveClass("inset-[15%]");
  });
});
