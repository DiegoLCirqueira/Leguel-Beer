import type { PerfilResponse } from "@leguele/shared";
import {
  CalendarDays,
  IdCard,
  Mail,
  Pencil,
  Phone,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui";
import Link from "next/link";
import { mascararTelefone } from "@/lib/mascara-telefone";

const dataBr = (iso: string) => iso.split("-").reverse().join("/");

function Linha({ Icone, rotulo, valor }: { Icone: LucideIcon; rotulo: string; valor?: string }) {
  return (
    <div className="grid grid-cols-[1.5rem_minmax(4.5rem,1fr)_minmax(0,1.2fr)] items-center gap-3 border-t border-borda py-2.5 first:border-t-0">
      <Icone aria-hidden="true" className="size-5 text-texto" />
      <dt className="text-sm text-texto-suave">{rotulo}</dt>
      <dd className="text-sm text-texto [overflow-wrap:anywhere]">{valor}</dd>
    </div>
  );
}

/** Cartão "Meus dados" da Conta: só leitura, com os dados reais do perfil. */
export function CartaoMeusDados({ perfil }: { perfil: PerfilResponse | null }) {
  return (
    <section
      aria-labelledby="titulo-meus-dados"
      className="rounded-3xl border-2 border-primaria/80 bg-superficie/60 p-4"
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 id="titulo-meus-dados" className="flex items-center gap-3 text-lg font-bold text-texto">
          <IdCard aria-hidden="true" className="size-7 text-primaria" />
          Meus dados
        </h2>
        <Link
          href="/conta/dados-pessoais"
          className={buttonVariants({ variant: "outline", size: "sm", className: "w-auto gap-2" })}
        >
          <Pencil aria-hidden="true" className="size-4" />
          Editar
        </Link>
      </div>
      {perfil ? (
        <dl>
          <Linha Icone={UserRound} rotulo="Nome" valor={perfil.nome} />
          <Linha Icone={Mail} rotulo="E-mail" valor={perfil.email} />
          <Linha
            Icone={CalendarDays}
            rotulo="Data de nascimento"
            valor={perfil.dataNascimento ? dataBr(perfil.dataNascimento) : undefined}
          />
          <Linha
            Icone={Phone}
            rotulo="Telefone (opcional)"
            valor={perfil.telefone ? mascararTelefone(perfil.telefone) : undefined}
          />
        </dl>
      ) : (
        <div className="flex flex-col items-start gap-1 text-sm text-texto-suave">
          <p role="alert">Não foi possível carregar seus dados agora.</p>
          <Link
            data-tentar-de-novo
            href="/conta"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      )}
    </section>
  );
}
