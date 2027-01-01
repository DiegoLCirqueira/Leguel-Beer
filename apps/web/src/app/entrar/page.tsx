import type { Metadata } from "next";
import Image from "next/image";
import { BotaoVoltar } from "@/components/auth/botao-voltar";
import { AvisoLoginSocial } from "@/components/auth/aviso-login-social";
import { EntrarForm } from "@/components/auth/entrar-form";
import { reenviarAction, entrarAction } from "./actions";

export const metadata: Metadata = {
  title: "Entrar | Leguelé Beer",
  robots: { index: false },
};

type Props = {
  searchParams: Promise<{
    retorno?: string;
    email?: string;
    "manter-conectado"?: string;
    aviso?: string;
  }>;
};

export default async function Entrar({ searchParams }: Props) {
  const busca = await searchParams;

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="relative isolate flex flex-1 flex-col items-center overflow-hidden bg-fundo px-6 pb-4 pt-5">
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

        <BotaoVoltar />

        <div className="my-auto flex w-full max-w-sm flex-col gap-6">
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
          <header className="flex flex-col gap-3">
            <h1 className="font-titulo text-balance text-4xl leading-tight text-texto">
              Entrar na sua <span className="text-primaria">conta</span>
            </h1>
          </header>
          {busca.aviso === "link-invalido" ? (
            <p
              role="alert"
              className="rounded-2xl border border-aviso bg-superficie/70 px-4 py-2 text-sm text-texto"
            >
              Este link de confirmação é inválido ou já venceu. Entre com seu e-mail e senha para
              receber um novo link.
            </p>
          ) : null}
          <AvisoLoginSocial aviso={busca.aviso} />
          <EntrarForm
            entrar={entrarAction.bind(null, busca.retorno)}
            reenviar={reenviarAction}
            emailInicial={busca.email}
            manterConectadoInicial={busca["manter-conectado"] !== "0"}
          />
        </div>
      </main>
    </div>
  );
}
