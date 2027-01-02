"use client";

import { formatPriceBRL, type AdminCoupon } from "@leguele/shared";
import { CalendarDays, Coins, Hash, Percent, Plus, Ticket, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { criarCupomAction, definirAtivacaoAction } from "@/app/admin/cupons/actions";
import { Button } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { validarCupom, type CamposDoCupom, type ErrosDoCupom } from "@/lib/admin/cupons-formulario";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";
import { cn } from "@/lib/utils";

const IR_ENTRAR = "/entrar?retorno=%2Fadmin%2Fcupons";

const statusLabels = {
  ativo: "Ativo",
  desativado: "Desativado",
  expirado: "Expirado",
  esgotado: "Esgotado",
};

function CouponCard({
  coupon,
  onChange,
}: {
  coupon: AdminCoupon;
  onChange: (coupon: AdminCoupon) => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [activationStatus, setActivationStatus] = useState("");

  async function changeActivation() {
    if (pending) return;
    setPending(true);
    setError("");
    setActivationStatus("");
    const r = await definirAtivacaoAction(coupon.id, !coupon.ativo).catch(
      () => ({ tipo: "erro" }) as const,
    );
    setPending(false);
    if (r.tipo === "sem-sessao") router.push(IR_ENTRAR);
    else if (r.tipo === "ok") {
      onChange(r.cupom);
      setActivationStatus(
        `Situação do cupom ${r.cupom.codigo}: ${statusLabels[r.cupom.situacao]}.`,
      );
    } else if (r.tipo === "limite") setError(MENSAGEM_DE_LIMITE);
    else if (r.tipo === "nao-encontrado") setError("Cupom não encontrado. Atualize a página.");
    else setError("Não foi possível alterar o cupom. Tente novamente.");
  }

  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/90 p-4">
      <div className="flex min-w-0 items-start gap-3">
        <Ticket aria-hidden="true" className="mt-1 size-6 shrink-0 text-primaria" />
        <div className="min-w-0 flex-1">
          <h2 className="break-all text-base font-bold leading-snug">{coupon.codigo}</h2>
          <p className="mt-1 text-lg font-bold text-primaria">
            {coupon.tipo === "percentual" ? coupon.valor + "%" : formatPriceBRL(coupon.valor)}
            {" de desconto"}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2 text-sm">
        <p className="flex items-center gap-2">
          <CalendarDays aria-hidden="true" className="size-5 shrink-0 text-primaria" />
          Válido até: {coupon.validoAte.split("-").reverse().join("/")}
        </p>
        <p className="flex items-center gap-2">
          <Users aria-hidden="true" className="size-5 shrink-0 text-primaria" />
          Usos: {coupon.usos}
          {coupon.limiteDeUsos !== null && " de " + coupon.limiteDeUsos}
        </p>
        {coupon.minimoCentavos !== null && (
          <p className="flex items-center gap-2">
            <Coins aria-hidden="true" className="size-5 shrink-0 text-primaria" />
            Compra mínima: {formatPriceBRL(coupon.minimoCentavos)}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primaria/30 pt-2">
        <span
          className={cn("text-sm font-semibold", {
            "text-primaria": coupon.situacao === "ativo",
            "text-texto-suave": coupon.situacao === "desativado",
            "text-aviso": coupon.situacao === "expirado" || coupon.situacao === "esgotado",
          })}
        >
          {statusLabels[coupon.situacao]}
        </span>
        <button
          type="button"
          role="switch"
          aria-label={"Ativação do cupom " + coupon.codigo}
          aria-checked={coupon.ativo}
          aria-busy={pending}
          aria-disabled={pending}
          onClick={changeActivation}
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria aria-disabled:opacity-60"
        >
          <span>Ativação{pending && "…"}</span>
          <span
            aria-hidden="true"
            className={cn(
              "flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5",
              coupon.ativo
                ? "justify-end border-primaria bg-primaria"
                : "justify-start border-texto-suave bg-fundo",
            )}
          >
            <span
              className={cn("size-4 rounded-full", coupon.ativo ? "bg-fundo" : "bg-texto-suave")}
            />
          </span>
        </button>
      </div>
      <p role="status" className="sr-only">
        {activationStatus}
      </p>
      {error && (
        <p role="alert" className="text-sm text-erro">
          {error}
        </p>
      )}
    </li>
  );
}

const initialFields: CamposDoCupom = {
  codigo: "",
  tipo: "percentual",
  valor: "",
  validoAte: "",
  minimoCentavos: "",
  limiteDeUsos: "",
};

function CouponForm({
  onCancel,
  onCreate,
}: {
  onCancel: () => void;
  onCreate: (coupon: AdminCoupon) => void;
}) {
  const router = useRouter();
  const [fields, setFields] = useState(initialFields);
  const [errors, setErrors] = useState<ErrosDoCupom>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const focusError = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const fixed = fields.tipo === "fixo";

  useEffect(() => {
    document.getElementById("coupon-code")?.focus();
  }, []);

  // Só depois de o fieldset voltar a habilitar é que o campo com erro aceita foco.
  useEffect(() => {
    if (saving || !focusError.current) return;
    focusError.current = false;
    form.current?.querySelector<HTMLInputElement>("[aria-invalid='true']")?.focus();
  }, [errors, saving]);

  function update<K extends keyof CamposDoCupom>(field: K, value: CamposDoCupom[K]) {
    setFields((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError("");
    const result = validarCupom(fields);
    if (!result.dados) {
      focusError.current = true;
      setErrors(result.erros);
      return;
    }
    setErrors({});
    setSaving(true);
    const r = await criarCupomAction(result.dados).catch(() => ({ tipo: "erro" }) as const);
    if (r.tipo === "ok") return onCreate(r.cupom);
    if (r.tipo === "sem-sessao") return router.push(IR_ENTRAR);
    if (r.tipo === "codigo-em-uso") {
      focusError.current = true;
      setErrors({ codigo: r.mensagem });
    } else {
      setError(
        r.tipo === "limite"
          ? MENSAGEM_DE_LIMITE
          : "Não foi possível criar o cupom. Tente novamente.",
      );
    }
    setSaving(false);
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-2xl border-2 border-primaria/70 bg-superficie/90 p-4"
    >
      <h2 className="font-titulo text-xl">Novo cupom</h2>
      <fieldset disabled={saving} className="flex min-w-0 flex-col gap-4">
        <Campo
          id="coupon-code"
          className="text-base"
          rotulo="Código"
          icone={Ticket}
          obrigatorio
          value={fields.codigo}
          onChange={(event) => update("codigo", event.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          erro={errors.codigo}
        />
        <div className="flex flex-col gap-1">
          <label htmlFor="coupon-type" className="flex items-center gap-2 font-semibold">
            <Percent aria-hidden="true" className="size-5 text-primaria" />
            Tipo de desconto
          </label>
          <select
            id="coupon-type"
            value={fields.tipo}
            onChange={(event) => {
              update("tipo", event.target.value === "fixo" ? "fixo" : "percentual");
              setErrors((previous) => ({
                ...previous,
                valor: undefined,
                minimoCentavos: undefined,
              }));
            }}
            className="min-h-11 rounded-xl border-2 border-primaria bg-fundo px-3 text-base focus-visible:outline-2 focus-visible:outline-primaria"
          >
            <option value="percentual">Percentual (%)</option>
            <option value="fixo">Valor fixo (R$)</option>
          </select>
        </div>
        <Campo
          id="coupon-value"
          className="text-base"
          rotulo={fixed ? "Desconto (R$)" : "Desconto (%)"}
          icone={fixed ? Coins : Percent}
          obrigatorio
          inputMode={fixed ? "decimal" : "numeric"}
          value={fields.valor}
          onChange={(event) => update("valor", event.target.value)}
          erro={errors.valor}
        />
        <Campo
          id="coupon-validity"
          className="text-base"
          rotulo="Válido até"
          icone={CalendarDays}
          obrigatorio
          type="date"
          value={fields.validoAte}
          onChange={(event) => update("validoAte", event.target.value)}
          erro={errors.validoAte}
        />
        <Campo
          id="coupon-minimum"
          className="text-base"
          rotulo="Compra mínima (R$)"
          icone={Coins}
          obrigatorio={fixed}
          inputMode="decimal"
          value={fields.minimoCentavos}
          onChange={(event) => update("minimoCentavos", event.target.value)}
          erro={errors.minimoCentavos}
        />
        <Campo
          id="coupon-limit"
          className="text-base"
          rotulo="Limite de usos (opcional)"
          icone={Hash}
          inputMode="numeric"
          value={fields.limiteDeUsos}
          onChange={(event) => update("limiteDeUsos", event.target.value)}
          erro={errors.limiteDeUsos}
        />
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-erro">
          {error}
        </p>
      )}
      <Button type="submit" loading={saving}>
        {saving ? "Salvando…" : error ? "Tentar de novo" : "Criar cupom"}
      </Button>
      <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>
        Cancelar
      </Button>
    </form>
  );
}

export function CuponsDoAdmin({ cupons }: { cupons: AdminCoupon[] }) {
  const [coupons, setCoupons] = useState(cupons);
  const [creating, setCreating] = useState(false);
  const [success, setSuccess] = useState("");
  const restoreNewCouponFocus = useRef(false);

  useEffect(() => {
    if (!creating && restoreNewCouponFocus.current) {
      document.getElementById("new-coupon")?.focus();
      restoreNewCouponFocus.current = false;
    }
  }, [creating]);

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className={cn("text-sm font-semibold text-primaria", !success && "sr-only")}>
        {success}
      </p>
      {creating ? (
        <CouponForm
          onCancel={() => setCreating(false)}
          onCreate={(coupon) => {
            setCoupons((previous) => [coupon, ...previous]);
            setCreating(false);
            setSuccess(`Cupom ${coupon.codigo} criado com sucesso.`);
          }}
        />
      ) : (
        <>
          <Button
            id="new-coupon"
            iconLeft={<Plus aria-hidden="true" className="size-5" />}
            onClick={() => {
              restoreNewCouponFocus.current = true;
              setSuccess("");
              setCreating(true);
            }}
          >
            Novo cupom
          </Button>
          {coupons.length === 0 ? (
            <EstadoVazio icone={Ticket} titulo="Nenhum cupom criado." />
          ) : (
            <ul className="flex flex-col gap-3" aria-label="Cupons cadastrados">
              {coupons.map((coupon) => (
                <CouponCard
                  key={coupon.id}
                  coupon={coupon}
                  onChange={(updated) =>
                    setCoupons((previous) =>
                      previous.map((item) => (item.id === updated.id ? updated : item)),
                    )
                  }
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
