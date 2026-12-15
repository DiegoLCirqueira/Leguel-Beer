const FUSO_DA_LOJA = "America/Maceio";

const formatador = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO_DA_LOJA,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function partes(data: Date) {
  return Object.fromEntries(formatador.formatToParts(data).map(({ type, value }) => [type, value]));
}

const diaDe = (p: Record<string, string>) => `${p["year"]}-${p["month"]}-${p["day"]}`;

/** "Hoje, 16:31", "Ontem, 21:14" ou "09/11, 19:14", sempre no fuso de Maceió. */
export function dataRecenteDoPedido(iso: string, agora: Date = new Date()): string {
  const pedido = partes(new Date(iso));
  const hora = `${pedido["hour"]}:${pedido["minute"]}`;
  const dia = diaDe(pedido);
  if (dia === diaDe(partes(agora))) return `Hoje, ${hora}`;
  if (dia === diaDe(partes(new Date(agora.getTime() - 24 * 60 * 60 * 1000)))) {
    return `Ontem, ${hora}`;
  }
  return `${pedido["day"]}/${pedido["month"]}, ${hora}`;
}
