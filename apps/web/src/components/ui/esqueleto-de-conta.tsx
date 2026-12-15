import { Skeleton } from "./skeleton";

type Props = {
  /** Texto só para leitor de tela: o que está carregando. */
  aviso: string;
  /** Quantas linhas de lista desenhar. */
  linhas?: number;
  /** `div` quando a tela que o contém já tem o seu main (a vitrine); nas telas é o `main`. */
  elemento?: "main" | "div";
  /** Altura de cada linha (classe do Tailwind): `h-14` nos campos de formulário, mais alta na Geladeira. */
  alturaDaLinha?: string;
};

/** Esqueleto das telas da conta (título e linhas de lista), na mesma largura e espaçamento delas. */
export function EsqueletoDeConta({
  aviso,
  linhas = 3,
  elemento: Elemento = "main",
  alturaDaLinha = "h-20",
}: Props) {
  return (
    <Elemento className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2">
      <p role="status" className="sr-only">
        {aviso}
      </p>
      <Skeleton className="mx-auto h-10 w-56 max-w-full" />
      {Array.from({ length: linhas }, (_, i) => (
        <Skeleton key={i} className={`${alturaDaLinha} rounded-2xl`} />
      ))}
    </Elemento>
  );
}
