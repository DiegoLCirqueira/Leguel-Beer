"use client";

import { configuracoesDeEntregaSchema, type ConfiguracoesDeEntregaDoAdmin } from "@leguele/shared";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { salvarEntregaAction } from "@/app/admin/entrega/actions";
import { Button } from "@/components/ui";
import { centavosParaCampo, reaisParaCentavos } from "@/lib/admin/reais";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";

const CAMPO =
  "min-h-11 w-full rounded-xl border-2 border-borda bg-fundo/60 px-3 text-texto outline-none focus-visible:border-primaria";

/** Campos na ordem da tela (chave do erro, id do campo): o foco vai ao primeiro com erro. */
const ORDEM_DOS_CAMPOS = [
  ["cep", "cep"],
  ["rua", "rua"],
  ["numero", "numero"],
  ["bairro", "bairro"],
  ["cidade", "cidade"],
  ["taxaBaseCentavos", "taxaBase"],
  ["valorPorKmCentavos", "valorPorKm"],
  ["raioMaximoKm", "raioMaximoKm"],
  ["freteGratisMinimoCentavos", "freteGratisMinimo"],
] as const;

const MENSAGENS = {
  taxaBaseCentavos: "Informe um valor de R$ 0,00 a R$ 100,00.",
  valorPorKmCentavos: "Informe um valor de R$ 0,00 a R$ 100,00.",
  raioMaximoKm: "Informe um raio de 1 a 100 km.",
  freteGratisMinimoCentavos: "Informe um valor de R$ 0,00 a R$ 10.000,00.",
  cep: "Informe o CEP com 8 dígitos.",
  rua: "Informe a rua.",
  numero: "Informe o número.",
  bairro: "Informe o bairro.",
  cidade: "Informe a cidade.",
} as const;

const SEM_MAPAS = "Não conseguimos calcular o frete agora. Tente de novo em instantes.";

/** "57035000" vira "57035-000": o que não é dígito sai e passa de 8 dígitos é cortado. */
function mascararCep(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 8);
  return digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos;
}

type Valores = {
  taxaBase: string;
  valorPorKm: string;
  raioMaximoKm: string;
  freteGratisMinimo: string;
  cep: string;
  rua: string;
  numero: string;
  bairro: string;
  cidade: string;
};

const valoresIniciais = (c: ConfiguracoesDeEntregaDoAdmin): Valores => ({
  taxaBase: centavosParaCampo(c.taxaBaseCentavos),
  valorPorKm: centavosParaCampo(c.valorPorKmCentavos),
  raioMaximoKm: String(c.raioMaximoKm),
  freteGratisMinimo: centavosParaCampo(c.freteGratisMinimoCentavos),
  cep: c.origem ? mascararCep(c.origem.cep) : "",
  rua: c.origem?.rua ?? "",
  numero: c.origem?.numero ?? "",
  bairro: c.origem?.bairro ?? "",
  cidade: c.origem?.cidade ?? "",
});

/** Configurações de entrega: origem como endereço, taxa base, valor por km, raio e frete grátis. */
export function FormularioDeEntrega({ inicial }: { inicial: ConfiguracoesDeEntregaDoAdmin }) {
  const roteador = useRouter();
  const [valores, setValores] = useState<Valores>(() => valoresIniciais(inicial));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Trava síncrona: dois envios no mesmo tick leem o estado antigo, então só o ref os barra.
  const emEnvio = useRef(false);

  const mudar = (campo: keyof Valores, valor: string) => {
    setValores((atual) => ({ ...atual, [campo]: valor }));
    setAviso(null);
  };

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (emEnvio.current) return;
    setAviso(null);
    const raio = valores.raioMaximoKm.trim();
    const entrada = {
      origem: {
        cep: valores.cep,
        rua: valores.rua,
        numero: valores.numero,
        bairro: valores.bairro,
        cidade: valores.cidade,
      },
      taxaBaseCentavos: reaisParaCentavos(valores.taxaBase) ?? -1,
      valorPorKmCentavos: reaisParaCentavos(valores.valorPorKm) ?? -1,
      raioMaximoKm: /^\d+$/.test(raio) ? Number(raio) : -1,
      freteGratisMinimoCentavos: reaisParaCentavos(valores.freteGratisMinimo) ?? -1,
    };
    const lido = configuracoesDeEntregaSchema.safeParse(entrada);
    if (!lido.success) {
      const novos: Record<string, string> = {};
      for (const problema of lido.error.issues) {
        const campo = String(problema.path[problema.path.length - 1] ?? "");
        if (campo in MENSAGENS && !(campo in novos)) {
          novos[campo] = MENSAGENS[campo as keyof typeof MENSAGENS];
        }
      }
      setErros(novos);
      const primeiro = ORDEM_DOS_CAMPOS.find(([erro]) => novos[erro]);
      if (primeiro) document.getElementById(`e-${primeiro[1]}`)?.focus();
      return;
    }
    setErros({});
    emEnvio.current = true;
    setEnviando(true);
    try {
      const resultado = await salvarEntregaAction(lido.data);
      if (resultado.tipo === "ok") {
        setAviso({ tipo: "ok", texto: "Configurações salvas." });
        roteador.refresh();
      } else if (resultado.tipo === "mapas-fora") {
        setAviso({ tipo: "erro", texto: SEM_MAPAS });
      } else if (resultado.tipo === "endereco-nao-localizado") {
        setAviso({
          tipo: "erro",
          texto: "Não encontramos esse endereço em Alagoas. Confira o CEP, a rua e o número.",
        });
      } else {
        setAviso({
          tipo: "erro",
          texto:
            resultado.tipo === "limite"
              ? MENSAGEM_DE_LIMITE
              : "Não foi possível salvar. Tente de novo.",
        });
      }
    } catch {
      setAviso({ tipo: "erro", texto: "Não foi possível salvar. Tente de novo." });
    } finally {
      emEnvio.current = false;
      setEnviando(false);
    }
  }

  const campo = (
    id: keyof Valores,
    rotulo: string,
    erro: keyof typeof MENSAGENS,
    extras: { inputMode?: "numeric" | "decimal"; maxLength?: number } = {},
  ) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`e-${id}`} className="text-sm font-semibold">
        {rotulo}
      </label>
      <input
        id={`e-${id}`}
        autoComplete="off"
        value={valores[id]}
        onChange={(e) => mudar(id, id === "cep" ? mascararCep(e.target.value) : e.target.value)}
        aria-invalid={erros[erro] ? true : undefined}
        aria-describedby={erros[erro] ? `e-${id}-erro` : undefined}
        className={CAMPO}
        {...extras}
      />
      {erros[erro] ? (
        <p id={`e-${id}-erro`} className="text-sm text-erro">
          {erros[erro]}
        </p>
      ) : null}
    </div>
  );

  return (
    <form
      onSubmit={enviar}
      noValidate
      aria-label="Configurações de entrega"
      className="flex flex-col gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-4"
    >
      <h2 className="text-lg font-bold">Origem das entregas</h2>
      {campo("cep", "CEP", "cep", { inputMode: "numeric", maxLength: 9 })}
      {campo("rua", "Rua", "rua", { maxLength: 120 })}
      {campo("numero", "Número", "numero", { maxLength: 20 })}
      {campo("bairro", "Bairro", "bairro", { maxLength: 80 })}
      {campo("cidade", "Cidade", "cidade", { maxLength: 80 })}
      <h2 className="mt-2 text-lg font-bold">Frete</h2>
      {campo("taxaBase", "Taxa base (R$)", "taxaBaseCentavos", { inputMode: "decimal" })}
      {campo("valorPorKm", "Valor por km (R$)", "valorPorKmCentavos", { inputMode: "decimal" })}
      {campo("raioMaximoKm", "Raio máximo (km)", "raioMaximoKm", { inputMode: "numeric" })}
      {campo("freteGratisMinimo", "Mínimo para frete grátis (R$)", "freteGratisMinimoCentavos", {
        inputMode: "decimal",
      })}
      {aviso ? (
        <p
          role={aviso.tipo === "erro" ? "alert" : "status"}
          className={aviso.tipo === "erro" ? "text-sm text-erro" : "text-sm font-semibold"}
        >
          {aviso.texto}
        </p>
      ) : null}
      <Button type="submit" loading={enviando}>
        Salvar
      </Button>
    </form>
  );
}
