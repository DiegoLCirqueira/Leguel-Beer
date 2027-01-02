import { FioComLupulo, Skeleton, TituloComFaiscas } from "@/components/ui";

/** Carregamento de Minha conta com espaço reservado para o avatar e a saudação. */
export default function CarregandoConta() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <p role="status" className="sr-only">
        Carregando sua conta
      </p>
      <header className="flex flex-col items-center gap-3 text-center">
        <TituloComFaiscas>
          Minha <span className="text-primaria">Conta</span>
        </TituloComFaiscas>
        <FioComLupulo />
      </header>
      <div className="flex items-center gap-4">
        <Skeleton className="size-20 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-8 w-40 max-w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
      <Skeleton className="h-20 rounded-2xl" />
      <Skeleton className="h-20 rounded-2xl" />
    </main>
  );
}
