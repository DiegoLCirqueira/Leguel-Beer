import { Skeleton } from "@/components/ui";

/** Carregamento das telas do admin: o layout (selo, Sair e abas) já está na tela; aqui só o conteúdo. */
export default function CarregandoAdmin() {
  return (
    <main className="flex flex-col gap-4">
      <p role="status" className="sr-only">
        Carregando
      </p>
      <Skeleton className="mx-auto h-8 w-40" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <Skeleton className="h-14 rounded-2xl" />
    </main>
  );
}
