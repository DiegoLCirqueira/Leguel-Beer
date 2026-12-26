import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode, Ref } from "react";
import { buttonVariants } from "./button";
import { FioComLupulo } from "./fio-com-lupulo";
import { TituloComFaiscas } from "./titulo-com-faiscas";

type Props = {
  icone: LucideIcon;
  titulo: string;
  /** Uma ou duas frases neutras: o que houve e o que fazer. Nunca o texto do erro. */
  texto?: string;
  /** Ação principal antes do "Voltar ao início", como "Tentar de novo". */
  acao?: ReactNode;
  /** Com `focarTitulo`, o título fica focável e o chamador leva o foco a ele (use `useFocoNoTitulo`). */
  tituloRef?: Ref<HTMLHeadingElement>;
  focarTitulo?: boolean;
};

/** Página de erro inteira (404, 500, erro global): marca do site, mensagem neutra e saída para o início. */
export function PaginaDeErro({
  icone: Icone,
  titulo,
  texto,
  acao,
  tituloRef,
  focarTitulo = false,
}: Props) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-6 py-10 text-center text-texto">
      <Icone aria-hidden="true" className="size-14 text-primaria" />
      <div className="w-full max-[359px]:[&_svg]:hidden [&_h1_span]:[overflow-wrap:anywhere]">
        <TituloComFaiscas ref={tituloRef} focavel={focarTitulo}>
          {titulo}
        </TituloComFaiscas>
      </div>
      <FioComLupulo />
      {texto ? <p className="text-texto-suave">{texto}</p> : null}
      <div className="flex w-full flex-col gap-3">
        {acao}
        <Link href="/" className={buttonVariants({ variant: acao ? "outline" : "primary" })}>
          Voltar ao início
        </Link>
      </div>
    </main>
  );
}
