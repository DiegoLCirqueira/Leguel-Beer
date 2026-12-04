import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";

/** Herói da home (spec home-topo): chamada fixa, sem rotação, com a arte decorativa à direita. */
export function HeroiDaHome({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="heroi-titulo"
      className={cn(
        "relative isolate flex min-h-[13.5rem] w-full items-center overflow-hidden rounded-3xl border border-borda bg-superficie",
        className,
      )}
    >
      <Image
        src="/home/heroi.webp"
        alt=""
        width={640}
        height={800}
        sizes="(min-width: 448px) 224px, 50vw"
        priority
        className="absolute inset-y-0 right-0 -z-10 h-full w-1/2 object-cover object-center [mask-image:linear-gradient(to_right,transparent,black_35%)]"
      />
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
