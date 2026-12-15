import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";

/** Herói da home (spec home-topo): chamada fixa, sem rotação, com as três garrafas oficiais (Jaraguá, Carnaval e Cajupá) sobre madeira e lúpulo, à direita. */
export function HeroiDaHome({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="heroi-titulo"
      className={cn(
        "relative isolate flex min-h-[13.5rem] w-full items-center overflow-hidden rounded-3xl border border-borda bg-superficie",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 -z-10 w-[58%] [mask-image:linear-gradient(to_right,transparent,black_35%)]"
      >
        <Image
          src="/loja/fundo-barris.webp"
          alt=""
          width={900}
          height={600}
          sizes="(min-width: 448px) 260px, 58vw"
          priority
          className="size-full object-cover object-center opacity-50"
        />
        <Image
          src="/loja/folhagem-base-direita.webp"
          alt=""
          width={360}
          height={333}
          sizes="120px"
          priority
          className="absolute -bottom-2 -right-2 w-28"
        />
        <div className="absolute inset-x-0 bottom-3 flex items-end justify-end pr-2">
          <Image
            src="/cervejas/jaragua-hazy-ipa.webp"
            alt=""
            width={196}
            height={600}
            sizes="64px"
            priority
            className="relative z-10 -mr-1.5 h-36 w-auto max-[359px]:h-28 drop-shadow-[0_6px_6px_var(--color-sombra)]"
          />
          <Image
            src="/cervejas/leguele-carnaval.webp"
            alt=""
            width={117}
            height={430}
            sizes="64px"
            priority
            className="relative z-20 -mr-1.5 h-44 w-auto max-[359px]:h-36 drop-shadow-[0_6px_6px_var(--color-sombra)]"
          />
          <Image
            src="/cervejas/cajupa-sour.webp"
            alt=""
            width={119}
            height={391}
            sizes="64px"
            priority
            className="relative z-10 h-36 w-auto max-[359px]:h-28 drop-shadow-[0_6px_6px_var(--color-sombra)]"
          />
        </div>
      </div>
      <div className="flex w-[66%] flex-col items-start gap-2 p-3">
        <span className="whitespace-nowrap rounded-full border border-primaria px-2.5 py-1 text-xs font-semibold uppercase text-primaria">
          Cervejas artesanais
        </span>
        <h2 id="heroi-titulo" className="font-titulo text-[26px] leading-[1.05] text-texto">
          Sabor de verdade em <span className="text-primaria">cada gole!</span>
        </h2>
        <p className="text-sm text-texto-suave">
          Cervejas artesanais feitas com os melhores ingredientes e muito mais sabor.
        </p>
        <Link
          href="/geladeira"
          className={cn(
            buttonVariants({ variant: "primary" }),
            "h-auto min-h-11 w-auto whitespace-nowrap px-3 py-2 text-center text-[13px] leading-tight max-[359px]:whitespace-normal",
          )}
        >
          Montar minha Geladeira
          <ArrowRight aria-hidden="true" className="size-5" />
        </Link>
      </div>
    </section>
  );
}
