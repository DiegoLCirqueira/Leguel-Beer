import { formatPriceBRL } from "@leguele/shared";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardList,
  Coins,
  Hourglass,
  Settings,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { buscarResumoDoAdmin } from "@/lib/admin/buscar-resumo";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Administração | Leguelé Beer",
  robots: { index: false },
};

const CARTAO =
  "flex min-h-24 items-center gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-3";

function Cartao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={titulo} className={CARTAO}>
      {children}
    </div>
  );
}

// O proxy só deixa chegar aqui quem a API diz ser admin; os dados vêm sempre da API com o Bearer.
export default async function Admin() {
  const token = await lerTokenDeAcesso();
  if (!token) redirect("/entrar?retorno=%2Fadmin");
  const resultado = await buscarResumoDoAdmin(token);
  if (resultado.tipo === "sem-sessao") redirect("/entrar?retorno=%2Fadmin");

  return (
    <main className="flex flex-col gap-4">
      <header className="flex flex-col items-center gap-1 text-center">
        <h1 className="flex items-center gap-2 font-titulo text-4xl leading-tight">
          <BarChart3 aria-hidden="true" className="size-8 text-primaria" />
          Painel
        </h1>
        <p>Gestão da sua cervejaria</p>
      </header>

      {resultado.tipo === "erro" ? (
        <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
          <p>Não foi possível carregar o resumo.</p>
          <Link
            href="/admin"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <ResumoDoPainel resumo={resultado.resumo} />
      )}

      <Link
        href="/admin/entrega"
        className="inline-flex min-h-11 items-center justify-center gap-2 font-semibold text-primaria underline underline-offset-2"
      >
        <Settings aria-hidden="true" className="size-5" />
        Configurações de entrega
      </Link>
    </main>
  );
}

function ResumoDoPainel({
  resumo,
}: {
  resumo: {
    pedidosDeHoje: number;
    faturamentoHoje: number;
    cervejasComEstoqueBaixo: number;
    pedidosPagosAguardandoPreparo: number;
  };
}) {
  const baixo = resumo.cervejasComEstoqueBaixo;
  return (
    <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
      <Cartao titulo="Pedidos de hoje">
        <ClipboardList aria-hidden="true" className="size-9 shrink-0 text-primaria" />
        <div className="min-w-0">
          <p className="font-semibold">Pedidos de hoje</p>
          <p className="text-3xl font-bold">{resumo.pedidosDeHoje}</p>
        </div>
      </Cartao>
      <Cartao titulo="Faturamento hoje">
        <Coins aria-hidden="true" className="size-9 shrink-0 text-primaria" />
        <div className="min-w-0">
          <p className="font-semibold">Faturamento hoje</p>
          <p className="break-words text-2xl font-bold">{formatPriceBRL(resumo.faturamentoHoje)}</p>
        </div>
      </Cartao>
      <Link href="/admin/estoque" className={CARTAO}>
        <Boxes aria-hidden="true" className="size-9 shrink-0 text-primaria" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Estoque baixo</span>
          <span className="block text-2xl font-bold text-aviso">
            {baixo} {baixo === 1 ? "produto" : "produtos"}
          </span>
        </span>
        {baixo > 0 ? <AlertTriangle aria-hidden="true" className="size-6 text-aviso" /> : null}
      </Link>
      <Cartao titulo="Pedidos pendentes">
        <Hourglass aria-hidden="true" className="size-9 shrink-0 text-aviso" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Pedidos pendentes</p>
          <p className="text-3xl font-bold text-aviso">{resumo.pedidosPagosAguardandoPreparo}</p>
          <p className="text-xs text-texto-suave">pagos aguardando preparo</p>
          <Link
            href="/admin/pedidos?status=pago"
            className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primaria"
          >
            Ver pedidos
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </Cartao>
    </div>
  );
}
