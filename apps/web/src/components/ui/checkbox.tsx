import { Check } from "lucide-react";
import type { CSSProperties, InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "style"> & {
  /** Estilo da caixa (ex.: tamanho em unidades do container); sem ele a caixa tem 24 px. */
  caixaStyle?: CSSProperties;
  /** Estilo do input (ex.: canto e borda); sem ele o canto é md e a borda 2. */
  inputStyle?: CSSProperties;
  inputClassName?: string;
  vistoClassName?: string;
};

/** Caixa de marcar da marca: input nativo (acessível pelo rótulo) com o visto decorativo por cima. */
export function Checkbox({
  caixaStyle,
  inputStyle,
  inputClassName,
  vistoClassName,
  className,
  ...props
}: CheckboxProps) {
  return (
    <span
      style={caixaStyle}
      className={cn("relative block shrink-0", caixaStyle ? null : "size-6", className)}
    >
      <input
        {...props}
        type="checkbox"
        style={inputStyle}
        className={cn(
          "peer absolute inset-0 size-full cursor-pointer appearance-none border-primaria checked:bg-primaria focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria",
          inputStyle ? null : "rounded-md border-2 bg-superficie",
          inputClassName,
        )}
      />
      <Check
        aria-hidden="true"
        strokeWidth={3}
        className={cn(
          "pointer-events-none absolute inset-[15%] hidden size-[70%] text-texto-na-primaria peer-checked:block",
          vistoClassName,
        )}
      />
    </span>
  );
}
