import { dataDoPedido } from "@leguele/shared";
import { ArrowLeft, History } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EstadoVazio } from "@/components/ui";
import { FormularioDeAjuste } from "@/components/admin/formulario-de-ajuste";
import { buscarEstoque, buscarHistoricoDoEstoque } from "@/lib/admin/estoque";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Ajuste de estoque | Leguelé Beer",
  robots: { index: false },
};

const ROTULO = {
  entrada: "Entrada",
  perda: "Perda",
  correcao: "Correção",
  venda: "Venda",
  cancelamento: "Cancelamento",
} as const;

type Props = {
  params: Promise<{ cervejaId: string }>;
  searchParams: Promise<{ tipo?: string; quantidade?: string }>;
};

/** O ajuste rápido do Resumo (− e +) abre aqui já preenchido; o que não for válido é ignorado. */
function ajusteInicial({ tipo, quantidade }: { tipo?: string; quantidade?: string }) {
  const tipoValido = tipo === "perda" || tipo === "entrada" ? tipo : undefined;
  const quantidadeValida = quantidade && /^[1-9]\d{0,5}$/.test(quantidade) ? quantidade : "";
  return { tipo: tipoValido ?? "entrada", quantidade: tipoValido ? quantidadeValida : "" } as const;
}

/** Ajuste e histórico de uma cerveja; a API confere o papel e as regras (físico, reservado). */
export default async function AjusteDoEstoque({ params, searchParams }: Props) {
  const { cervejaId } = await params;
  const inicial = ajusteInicial(await searchParams);
  const entrar = `/entrar?retorno=${encodeURIComponent(`/admin/estoque/${cervejaId}`)}`;
  const token = await lerTokenDeAcesso();
  if (!token) redirect(entrar);
  const [estoque, historico] = await Promise.all([
    buscarEstoque(token),
    buscarHistoricoDoEstoque(token, cervejaId),
  ]);
  if (estoque.tipo === "sem-sessao" || historico.tipo === "sem-sessao") redirect(entrar);
  if (historico.tipo === "nao-encontrado") notFound();
  const item = estoque.tipo === "ok" ? estoque.itens.find((i) => i.cervejaId === cervejaId) : null;
  if (estoque.tipo === "ok" && !item) notFound();

  return (
    <main className="flex flex-col gap-4">
      <Link
        href="/admin/estoque"
        className="inline-flex min-h-11 items-center gap-1 font-semibold text-primaria"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        Estoque
      </Link>
      <h1 className="break-words text-center font-titulo text-2xl leading-tight">
        {item?.nome ?? "Ajuste de estoque"}
      </h1>
      {item ? (
        <p className="text-center text-sm">
          Físico {item.fisico} · Reservado {item.reservado} · Disponível {item.disponivel} · Mínimo{" "}
          {item.minimo}
        </p>
      ) : null}
      <FormularioDeAjuste cervejaId={cervejaId} inicial={inicial} />
      <h2 className="text-lg font-bold">Histórico</h2>
      {historico.tipo === "erro" ? (
        <p role="alert">Não foi possível carregar o histórico.</p>
      ) : historico.movimentos.length === 0 ? (
        <EstadoVazio
          icone={History}
          titulo="Nenhum movimento ainda."
          texto="Entradas, perdas e correções aparecem aqui."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {historico.movimentos.map((m) => (
            <li
              key={m.id}
              className="flex flex-col gap-0.5 rounded-xl border border-primaria/50 bg-superficie/50 px-3 py-2 text-sm"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-semibold">{ROTULO[m.tipo]}</span>
                <span className="font-bold">
                  {m.quantidade > 0 ? `+${m.quantidade}` : m.quantidade}
                </span>
              </span>
              <span className="text-texto-suave">
                {m.numeroDoPedido ?? m.motivo} · {dataDoPedido(m.criadoEm)}
              </span>
              <span>Saldo {m.saldoFisico}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
