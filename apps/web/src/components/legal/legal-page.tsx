import type { ReactNode } from "react";
import { BotaoVoltarLegal } from "@/components/auth/botao-voltar-legal";
import { SiteFooter } from "@/components/site/site-footer";
import { FioComLupulo } from "@/components/ui";

export type SecaoLegal = { titulo: string; texto: string };

type Props = {
  titulo: string;
  // Frase de apoio sob o título e ícone ao lado dele (moldura do design); ambos opcionais.
  apoio?: string;
  icone?: ReactNode;
  // Data da versão do texto, no formato AAAA-MM-DD.
  atualizadoEm: string;
  secoes: SecaoLegal[];
  // Páginas dentro da loja (Entregas) não têm rodapé; Termos e Privacidade têm.
  semRodape?: boolean;
};

const formatarData = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" });

export function LegalPage({
  titulo,
  apoio,
  icone,
  atualizadoEm,
  secoes,
  semRodape = false,
}: Props) {
  const palavras = titulo.split(" ");
  const ultima = palavras.pop();
  return (
    <>
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 pb-12 pt-4 text-texto">
        <BotaoVoltarLegal />
        <header className="flex flex-col items-center gap-3 text-center">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-primaria">
            {icone}
            <h1 className="font-titulo min-w-0 text-balance text-3xl leading-tight text-texto [overflow-wrap:anywhere] min-[360px]:text-4xl">
              {palavras.length > 0 ? `${palavras.join(" ")} ` : ""}
              <span className="text-primaria">{ultima}</span>
            </h1>
          </div>
          {apoio ? <p className="text-texto">{apoio}</p> : null}
          <FioComLupulo />
          <p className="text-sm text-texto-suave">
            Última atualização:{" "}
            <time dateTime={atualizadoEm}>
              {formatarData.format(new Date(`${atualizadoEm}T00:00:00Z`))}
            </time>
          </p>
        </header>
        {secoes.map(({ titulo: tituloSecao, texto }, indice) => (
          <section
            key={tituloSecao}
            className="flex flex-col gap-2 rounded-2xl border-2 border-primaria/70 bg-superficie/50 p-4"
          >
            <h2 className="text-lg font-semibold text-primaria">{`${indice + 1}. ${tituloSecao}`}</h2>
            <p className="break-words leading-relaxed text-texto-suave">{texto}</p>
          </section>
        ))}
      </main>
      {semRodape ? null : <SiteFooter />}
    </>
  );
}
