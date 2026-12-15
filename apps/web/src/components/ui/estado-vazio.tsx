import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  icone: LucideIcon;
  titulo: string;
  /** Uma linha de apoio: o que fazer ou quando algo aparece aqui. */
  texto?: string;
  /** Ação opcional, como um link "Limpar filtros". */
  acao?: ReactNode;
};

/** Estado vazio de uma lista: ícone, título, apoio e uma ação opcional, centralizados. */
export function EstadoVazio({ icone: Icone, titulo, texto, acao }: Props) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-primaria/50 px-4 py-8 text-center">
      <Icone aria-hidden="true" className="size-8 text-primaria" />
      <p className="font-semibold">{titulo}</p>
      {texto ? <p className="text-sm text-texto-suave">{texto}</p> : null}
      {acao}
    </div>
  );
}
