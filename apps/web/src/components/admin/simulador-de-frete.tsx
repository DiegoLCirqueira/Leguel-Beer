"use client";

import { simularFreteSchema, type SimulacaoDeFrete } from "@leguele/shared";
import { useRef, useState, type FormEvent } from "react";
import { simularEntregaAction } from "@/app/admin/entrega/actions";
import { Button } from "@/components/ui";
import { centavosParaCampo, reaisParaCentavos } from "@/lib/admin/reais";

const CAMPO =
  "min-h-11 w-full rounded-xl border-2 border-borda bg-fundo/60 px-3 text-texto outline-none focus-visible:border-primaria";

const reais = (centavos: number) => `R$ ${centavosParaCampo(centavos)}`;
const km = (metros: number) => `${(metros / 1000).toFixed(1).replace(".", ",")} km`;

function mascararCep(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 8);
  return digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos;
}

/** Simulador: destino (a origem ou um endereço) e subtotal; mostra distância, frete e área. Não grava nada. */
export function SimuladorDeFrete() {
  const [usarOrigem, setUsarOrigem] = useState(true);
  const [endereco, setEndereco] = useState({
    cep: "",
    rua: "",
    numero: "",
    bairro: "",
    cidade: "",
  });
  const [subtotal, setSubtotal] = useState("");
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<SimulacaoDeFrete | null>(null);
  const [enviando, setEnviando] = useState(false);
  const emEnvio = useRef(false);

  async function simular(evento: FormEvent) {
    evento.preventDefault();
    if (emEnvio.current) return;
    setErro("");
    setResultado(null);
    const subtotalCentavos = reaisParaCentavos(subtotal || "0");
    const pedido = simularFreteSchema.safeParse({
      destino: usarOrigem ? { tipo: "origem" } : { tipo: "endereco", ...endereco },
      subtotalCentavos: subtotalCentavos ?? -1,
    });
    if (!pedido.success) {
      setErro(
        subtotalCentavos === undefined || subtotalCentavos > 1_000_000
          ? "Informe um subtotal de R$ 0,00 a R$ 10.000,00."
          : "Confira o CEP, a rua, o número, o bairro e a cidade.",
      );
      return;
    }
    emEnvio.current = true;
    setEnviando(true);
    try {
      const resposta = await simularEntregaAction(pedido.data);
      if (resposta.tipo === "ok") setResultado(resposta.simulacao);
      else if (resposta.tipo === "mapas-fora")
        setErro("Não conseguimos calcular o frete agora. Tente de novo em instantes.");
      else if (resposta.tipo === "endereco-nao-localizado")
        setErro("Não encontramos esse endereço em Alagoas. Confira o CEP, a rua e o número.");
      else setErro("Não foi possível simular. Tente de novo.");
    } catch {
      setErro("Não foi possível simular. Tente de novo.");
    } finally {
      emEnvio.current = false;
      setEnviando(false);
    }
  }

  const texto = (id: keyof typeof endereco, rotulo: string, maxLength: number) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`s-${id}`} className="text-sm font-semibold">
        {rotulo}
      </label>
      <input
        id={`s-${id}`}
        autoComplete="off"
        maxLength={maxLength}
        value={endereco[id]}
        onChange={(e) =>
          setEndereco((atual) => ({
            ...atual,
            [id]: id === "cep" ? mascararCep(e.target.value) : e.target.value,
          }))
        }
        className={CAMPO}
      />
    </div>
  );

  return (
    <form
      onSubmit={simular}
      noValidate
      aria-label="Simulador de frete"
      className="flex flex-col gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-4"
    >
      <h2 className="text-lg font-bold">Simulador de frete</h2>
      <p className="text-sm">Usa as configurações salvas. Não grava endereço.</p>
      <label className="flex min-h-11 items-center gap-2 font-semibold">
        <input
          type="checkbox"
          checked={usarOrigem}
          onChange={(e) => setUsarOrigem(e.target.checked)}
          className="size-5 accent-primaria"
        />
        Usar a origem como destino (teste)
      </label>
      {usarOrigem ? null : (
        <>
          {texto("cep", "CEP do destino", 9)}
          {texto("rua", "Rua do destino", 120)}
          {texto("numero", "Número do destino", 20)}
          {texto("bairro", "Bairro do destino", 80)}
          {texto("cidade", "Cidade do destino", 80)}
        </>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor="s-subtotal" className="text-sm font-semibold">
          Subtotal (R$)
        </label>
        <input
          id="s-subtotal"
          inputMode="decimal"
          autoComplete="off"
          value={subtotal}
          onChange={(e) => setSubtotal(e.target.value)}
          className={CAMPO}
        />
      </div>
      {erro ? (
        <p role="alert" className="text-sm text-erro">
          {erro}
        </p>
      ) : null}
      <Button type="submit" disabled={enviando}>
        Simular
      </Button>
      {resultado ? (
        <div role="status" className="flex flex-col gap-1 rounded-xl bg-fundo/60 p-3">
          {resultado.naArea ? (
            <>
              <p>Distância: {km(resultado.distanciaMetros)}</p>
              <p className="font-semibold">
                Frete: {resultado.gratis ? "Grátis" : reais(resultado.freteCentavos)}
              </p>
              <p>Dentro da área de entrega</p>
            </>
          ) : (
            <>
              {resultado.distanciaMetros === null ? null : (
                <p>Distância: {km(resultado.distanciaMetros)}</p>
              )}
              <p className="font-semibold">Fora da área de entrega</p>
            </>
          )}
        </div>
      ) : null}
    </form>
  );
}
