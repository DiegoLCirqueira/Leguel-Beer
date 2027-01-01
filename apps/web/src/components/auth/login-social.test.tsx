import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { LoginSocial } from "./login-social";

it("limpa o estado pendente ao retornar pelo cache de navegação", () => {
  render(<LoginSocial googleHref="/google" />);
  const link = screen.getByRole("link", { name: "Continuar com Google" });
  link.addEventListener("click", (event) => event.preventDefault());
  fireEvent.click(link);
  expect(link).toHaveAttribute("aria-busy", "true");
  fireEvent(window, new PageTransitionEvent("pageshow", { persisted: false }));
  expect(link).toHaveAttribute("aria-busy", "true");
  fireEvent(window, new PageTransitionEvent("pageshow", { persisted: true }));
  expect(link).not.toHaveAttribute("aria-busy");
  expect(link).not.toHaveAttribute("aria-disabled");
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});
