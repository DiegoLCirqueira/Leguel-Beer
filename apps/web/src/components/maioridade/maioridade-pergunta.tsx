"use client";

import { ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AvisoMaioridade,
  Button,
  FioComLupulo,
  Icone18Mais,
  TituloComFaiscas,
} from "@/components/ui";

type Props = {
  retorno: string;
  confirmar: (formData: FormData) => void | Promise<void>;
};

export function MaioridadePergunta({ retorno, confirmar }: Props) {
  const [negado, setNegado] = useState(false);
  const [voltou, setVoltou] = useState(false);
  const tituloNegado = useRef<HTMLHeadingElement>(null);
  const tituloPergunta = useRef<HTMLHeadingElement>(null);

  // O botão "Não" some ao negar: o foco vai para o novo título, para não se perder.
  useEffect(() => {
    if (negado) tituloNegado.current?.focus();
  }, [negado]);

  // O botão de voltar some ao voltar para a pergunta: o foco vai para o título dela.
  useEffect(() => {
    if (voltou && !negado) tituloPergunta.current?.focus();
  }, [voltou, negado]);

  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-fundo px-6 py-10 text-center [@media(max-height:700px)]:py-4">
      <Image
        src="/maioridade/fundo.webp"
        quality={90}
        alt=""
        fill
        sizes="100vw"
        priority
        className="pointer-events-none -z-20 select-none object-cover brightness-75"
      />
      <Image
        src="/maioridade/folhagem-topo.webp"
        alt=""
        width={420}
        height={351}
        priority
        sizes="160px"
        className="pointer-events-none absolute left-0 top-0 -z-10 w-48 max-w-[55%] select-none"
      />
      <Image
        src="/maioridade/folhagem-topo.webp"
        alt=""
        width={420}
        height={351}
        priority
        sizes="160px"
        className="pointer-events-none absolute right-0 top-0 -z-10 w-48 max-w-[55%] -scale-x-100 select-none"
      />
      <Image
        src="/maioridade/folhagem-base.webp"
        alt=""
        width={420}
        height={389}
        priority
        sizes="160px"
        className="pointer-events-none absolute bottom-0 right-0 -z-10 w-[clamp(3rem,calc((100dvh-472px)/1.85),10rem)] max-w-[45%] select-none"
      />
      <div className="flex w-full max-w-sm flex-col items-center gap-6 [@media(max-height:700px)]:gap-3">
        <Image
          src="/maioridade/logo.webp"
          quality={90}
          alt="Leguelé Beer"
          width={500}
          height={500}
          sizes="128px"
          priority
          className="size-32 [@media(max-height:700px)]:size-20"
        />
        {negado ? (
          <>
            <h1
              ref={tituloNegado}
              tabIndex={-1}
              className="font-titulo text-balance text-3xl text-texto outline-none"
            >
              Acesso não permitido
            </h1>
            <p className="text-texto-suave">Este site é só para maiores de 18 anos.</p>
            <Button
              onClick={() => {
                setVoltou(true);
                setNegado(false);
              }}
            >
              Voltar para a página inicial
            </Button>
          </>
        ) : (
          <>
            <TituloComFaiscas ref={tituloPergunta} focavel>
              <span className="text-balance">
                Você tem <span className="text-primaria">18 anos</span> ou mais?
              </span>
            </TituloComFaiscas>
            <p className="text-texto">
              Para acessar o site e conhecer nossas cervejas artesanais, confirme sua idade.
            </p>
            <FioComLupulo />
            <form action={confirmar} className="flex w-full flex-col gap-3">
              <input type="hidden" name="retorno" value={retorno} />
              <Button
                type="submit"
                aria-label="Sim, tenho 18 anos ou mais"
                iconLeft={<Icone18Mais />}
                pinIconRight
                iconRight={<ChevronRight aria-hidden="true" className="size-5" />}
              >
                Sim, tenho 18+
              </Button>
              <Button
                variant="outline"
                pinIconRight
                iconRight={<ChevronRight aria-hidden="true" className="size-5" />}
                onClick={() => setNegado(true)}
              >
                Não
              </Button>
            </form>
            <AvisoMaioridade comTitulo={false} />
            {/* Aviso informativo (LB-21): só há cookies necessários, então não há o que aceitar. */}
            <p className="text-xs text-texto">
              Usamos só os cookies necessários para o site funcionar.{" "}
              <Link href="/privacidade" className="font-semibold text-primaria underline">
                Política de Privacidade
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
