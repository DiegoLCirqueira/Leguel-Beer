/** Volta à lista; os avisos do que aconteceu ao salvar vão na URL (a API é quem calcula a área). */
export function destinoDepoisDeSalvar({
  foraDaArea,
  principalFalhou,
}: {
  foraDaArea: boolean;
  principalFalhou: boolean;
}): string {
  const avisos = new URLSearchParams();
  if (foraDaArea) avisos.append("aviso", "fora-da-area");
  if (principalFalhou) avisos.append("aviso", "principal-falhou");
  const consulta = avisos.toString();
  return consulta ? `/conta/enderecos?${consulta}` : "/conta/enderecos";
}
