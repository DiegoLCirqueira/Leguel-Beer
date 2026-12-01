import type { LucideIcon } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  rotulo: string;
  icone: LucideIcon;
  erro?: string;
  /** Controle à direita do campo, como o olho da senha. */
  acao?: ReactNode;
  /** Variante do cadastro: ícone e rótulo em cima, fora do contorno, que fica só com o valor. */
  rotuloAcima?: boolean;
  /** Mostra o asterisco do rótulo e marca o campo como obrigatório. */
  obrigatorio?: boolean;
};

/** Campo do Figma: ícone à esquerda, rótulo em negrito e o valor embaixo, dentro de um contorno. */
export function Campo({
  id,
  rotulo,
  icone: Icone,
  erro,
  acao,
  rotuloAcima = false,
  obrigatorio = false,
  className,
  ...input
}: Props) {
  const idErro = `${id}-erro`;

  const asterisco = obrigatorio ? (
    <span aria-hidden="true" className="ml-1 text-primaria">
      *
    </span>
  ) : null;

  return (
    <div className="flex flex-col gap-1">
      {rotuloAcima ? (
        <div className="flex items-center gap-2 px-1">
          <Icone aria-hidden="true" className="size-5 shrink-0 text-primaria" />
          <span>
            <label htmlFor={id} className="text-base font-semibold text-texto">
              {rotulo}
            </label>
            {asterisco}
          </span>
        </div>
      ) : null}
      <div
        data-testid="campo-contorno"
        className={cn(
          "flex items-center gap-3 rounded-2xl border bg-superficie/70 px-4 py-2.5 focus-within:border-primaria focus-within:ring-2 focus-within:ring-primaria/40",
          erro ? "border-erro" : "border-borda-campo",
        )}
      >
        {rotuloAcima ? null : (
          <Icone aria-hidden="true" className="size-6 shrink-0 text-primaria" />
        )}
        <div className="min-w-0 flex-1">
          {rotuloAcima ? null : (
            <label htmlFor={id} className="block text-sm font-semibold text-texto">
              {rotulo}
            </label>
          )}
          <input
            id={id}
            required={obrigatorio || undefined}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? idErro : undefined}
            className={cn(
              "block min-h-6 w-full bg-transparent text-sm text-texto outline-none placeholder:text-texto-suave",
              className,
            )}
            {...input}
          />
        </div>
        {acao}
      </div>
      {erro ? (
        <p id={idErro} className="px-2 text-sm text-erro">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
