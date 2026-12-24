import type { Page } from "@playwright/test";
import { expect, test } from "./support/maior-de-idade";

/** Limite de Tabs por tela: sobra para o catálogo (filtros, ordenação, cards e rodapé). */
const MAXIMO_DE_TABS = 70;

interface Foco {
  descricao: string;
  indicador: boolean;
  /** O foco voltou a um elemento já visitado nesta volta. */
  repetido: boolean;
}

/**
 * Lê o elemento focado agora e diz se ele mostra um indicador de foco: contorno (`outline`) ou
 * sombra (`box-shadow`) no próprio elemento, ou, quando um campo de formulário esconde o contorno e a moldura
 * acende no lugar (`focus-within`), o mesmo numa moldura que o contém.
 */
async function focoAtual(page: Page): Promise<Foco> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return { descricao: "body", indicador: true, repetido: false };
    // Cada elemento focado leva uma marca: ao achar um já marcado, a volta completa terminou.
    const repetido = el.hasAttribute("data-foco-visto");
    el.setAttribute("data-foco-visto", "");
    const mostra = (e: Element) => {
      const cs = getComputedStyle(e);
      // O site só usa `transition-colors` e `transition-transform`: `outline-style`, `outline-width`
      // e `box-shadow` mudam na hora, então ler logo após o Tab não pega valor intermediário.
      const contorno = cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0;
      const sombra = cs.boxShadow !== "none" && cs.boxShadow !== "";
      return contorno || sombra;
    };
    let indicador = mostra(el);
    const campo = el.matches("input, select, textarea");
    for (
      let pai = el.parentElement, nivel = 0;
      campo && !indicador && pai && nivel < 3;
      nivel += 1
    ) {
      if (pai.matches(":focus-within") && mostra(pai)) indicador = true;
      pai = pai.parentElement;
    }
    const nome = el.getAttribute("aria-label") ?? el.textContent ?? el.getAttribute("name") ?? "";
    return {
      descricao: `${el.tagName.toLowerCase()} "${nome.trim().replace(/\s+/g, " ").slice(0, 40)}"`,
      indicador,
      repetido,
    };
  });
}

/**
 * Percorre a tela com Tab e devolve os elementos que receberam foco sem nenhum indicador.
 * Para ao fechar a volta (elemento já marcado) ou ao sair da página; se esgotar os
 * MAXIMO_DE_TABS sem fechar a volta, só confere o que viu: o limite não falha o teste.
 */
async function semIndicador(page: Page): Promise<{ total: number; faltam: string[] }> {
  const faltam: string[] = [];
  let total = 0;
  for (let i = 0; i < MAXIMO_DE_TABS; i += 1) {
    await page.keyboard.press("Tab");
    const foco = await focoAtual(page);
    if (foco.descricao === "body" || foco.repetido) break;
    total += 1;
    if (!foco.indicador) faltam.push(foco.descricao);
  }
  return { total, faltam };
}

test.describe("Foco visível no teclado (390x844)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const rota of ["/entrar", "/catalogo", "/geladeira"]) {
    test(`${rota}: todo elemento que recebe foco por Tab mostra um indicador`, async ({ page }) => {
      await page.goto(rota);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      // Sem esperar o conteúdo, o Tab percorreria só o cabeçalho e a mutação nos cards passaria por timing.
      if (rota === "/catalogo") await expect(page.getByRole("article").first()).toBeVisible();

      const { total, faltam } = await semIndicador(page);

      expect(total, "a tela deveria ter elementos focáveis").toBeGreaterThan(3);
      expect(faltam, "focados sem contorno nem sombra").toEqual([]);
    });
  }
});
