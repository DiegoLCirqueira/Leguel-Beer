import type { Metadata } from "next";
import Image from "next/image";
import { BotaoVoltar } from "@/components/auth/botao-voltar";
import { CriarContaForm } from "@/components/auth/criar-conta-form";
import { FioComLupulo, TituloComFaiscas } from "@/components/ui";
import { criarContaAction } from "./actions";

export const metadata: Metadata = {
  title: "Criar conta | Leguelé Beer",
  robots: { index: false },
};

export default function CriarConta() {
  return (
    <>
      <main className="relative isolate flex min-h-dvh flex-col items-center overflow-hidden bg-fundo px-6 pb-12 pt-14">
        <Image
          src="/maioridade/fundo.webp"
          alt=""
          fill
          sizes="100vw"
          quality={90}
          priority
          className="pointer-events-none -z-20 select-none object-cover brightness-75"
        />
        <Image
          src="/maioridade/folhagem-topo.webp"
          alt=""
          width={420}
          height={351}
          sizes="160px"
          className="pointer-events-none absolute left-0 top-0 -z-10 w-40 max-w-[45%] select-none"
        />
        <Image
          src="/maioridade/folhagem-topo.webp"
          alt=""
          width={420}
          height={351}
          sizes="160px"
          className="pointer-events-none absolute right-0 top-0 -z-10 w-40 max-w-[45%] -scale-x-100 select-none"
        />
        <Image
          src="/maioridade/folhagem-base.webp"
          alt=""
          width={420}
          height={389}
          sizes="160px"
          className="pointer-events-none absolute bottom-0 right-0 -z-10 w-40 max-w-[45%] select-none"
        />
        <Image
          src="/maioridade/folhagem-base.webp"
          alt=""
          width={420}
          height={389}
          sizes="160px"
          className="pointer-events-none absolute bottom-0 left-0 -z-10 w-40 max-w-[45%] -scale-x-100 select-none"
        />

        <BotaoVoltar />

        <div className="flex w-full max-w-sm flex-col gap-6">
          <Image
            src="/acesso/logo-nome.webp"
            alt="Leguelé Beer"
            width={507}
            height={492}
            sizes="144px"
            quality={90}
            priority
            className="mx-auto w-36"
          />
          <header className="flex flex-col items-center gap-3 text-center">
            <TituloComFaiscas>
              Criar <span className="text-primaria">conta</span>
            </TituloComFaiscas>
            <p className="text-lg text-texto">Faça parte da Leguelé Beer</p>
            <FioComLupulo />
            <p className="text-texto">
              Crie sua conta para montar sua geladeira, acompanhar pedidos e muito mais.
            </p>
          </header>
          <CriarContaForm criar={criarContaAction} />
        </div>
      </main>
    </>
  );
}
