import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Page } from "@playwright/test";

const fonteDoAxe = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);

/** Roda o axe na página real (com contraste) e devolve as violações, uma linha cada. */
export async function violacoes(page: Page): Promise<string[]> {
  await page.evaluate(fonteDoAxe);
  const achadas = await page.evaluate(async () => {
    // @ts-expect-error o axe é injetado na página acima
    const r = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    return r.violations.map(
      (v: { id: string; nodes: { target: unknown[] }[] }) =>
        `${v.id}: ${v.nodes.map((n) => String(n.target)).join(" | ")}`,
    );
  });
  return achadas;
}
