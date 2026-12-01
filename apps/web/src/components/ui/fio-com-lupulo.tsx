import { Hop } from "lucide-react";

/** Fio fino com o lúpulo no meio, que separa o cabeçalho do conteúdo. */
export function FioComLupulo() {
  return (
    <div aria-hidden="true" className="flex w-full items-center gap-3 text-primaria">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-primaria/70" />
      <Hop className="size-6 shrink-0" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-primaria/70" />
    </div>
  );
}
