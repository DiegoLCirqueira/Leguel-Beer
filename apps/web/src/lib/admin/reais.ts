/** "24,90", "24.90", "R$ 1.234,50", "1.234" ou "25" viram centavos; o que não é um valor em reais vira `undefined`. */
export function reaisParaCentavos(texto: string): number | undefined {
  const limpo = texto.replace(/^R\$\s*/i, "").trim();
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+([.,]\d{1,2})?$/.test(limpo)) return undefined;
  const temMilhar = /^\d{1,3}(\.\d{3})+$/.test(limpo);
  const normal =
    limpo.includes(",") || temMilhar ? limpo.replaceAll(".", "").replace(",", ".") : limpo;
  const [inteiro = "0", fracao = ""] = normal.split(".");
  return Number(inteiro) * 100 + Number(fracao.padEnd(2, "0"));
}

/** Centavos no campo do formulário: "24,90". */
export function centavosParaCampo(centavos: number): string {
  return (centavos / 100).toFixed(2).replace(".", ",");
}
