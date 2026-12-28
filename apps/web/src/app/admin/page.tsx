import { formatPriceBRL } from "@leguele/shared";
import {
  AlertTriangle,
  ArrowRight,
  ChartColumn,
  ChevronRight,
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
import { PedidosRecentes } from "@/components/admin/pedidos-recentes";
import { ProdutosDoResumo } from "@/components/admin/produtos-do-resumo";
import { buscarResumoDoAdmin } from "@/lib/admin/buscar-resumo";
import { listarCervejasDoAdmin } from "@/lib/admin/cervejas";
import { buscarEstoque } from "@/lib/admin/estoque";
import { listarFilaDoAdmin } from "@/lib/admin/pedidos";
import { montarProdutosDoResumo } from "@/lib/admin/produtos-do-resumo";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Administração | Leguelé Beer",
  robots: { index: false },
};

/** Cartão do resumo: compacto, com o destaque âmbar só quando é um alerta com algo a fazer. */
const cartao = (alerta = false) =>
  `flex flex-col gap-1 rounded-2xl border-2 p-3 ${
    alerta ? "border-aviso bg-aviso/10" : "border-primaria/70 bg-superficie/60"
  }`;

function Cartao({
  titulo,
  alerta = false,
  children,
}: {
  titulo: string;
  alerta?: boolean;
  children: ReactNode;
}) {
  return (
    <div role="group" aria-label={titulo} className={cartao(alerta)}>
      {children}
    </div>
  );
}

function Rotulo({
  icone,
  children,
  alerta = false,
}: {
  icone: ReactNode;
  children: ReactNode;
  alerta?: boolean;
}) {
  return (
    <p className={`flex items-center gap-1.5 text-sm font-semibold ${alerta ? "text-aviso" : ""}`}>
      {icone}
      {children}
    </p>
  );
}

// O proxy só deixa chegar aqui quem a API diz ser admin; os dados vêm sempre da API com o Bearer.
export default async function Admin() {
  const token = await lerTokenDeAcesso();
  if (!token) redirect("/entrar?retorno=%2Fadmin");
  const [resultado, estoque, cervejas, fila] = await Promise.all([
    buscarResumoDoAdmin(token),
    buscarEstoque(token),
    listarCervejasDoAdmin(token, { estado: "ativas" }),
    listarFilaDoAdmin(token, {}),
  ]);
  if (resultado.tipo === "sem-sessao") redirect("/entrar?retorno=%2Fadmin");

  return (
    <main className="flex flex-col gap-4">
      <header className="flex flex-col items-center text-center">
        <h1 className="font-titulo text-2xl leading-tight">Painel</h1>
        <p className="text-sm text-texto-suave">Gestão da sua cervejaria</p>
      </header>

      {resultado.tipo === "erro" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar o resumo.</p>
          <Link
            data-tentar-de-novo
            href="/admin"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <ResumoDoPainel resumo={resultado.resumo} />
      )}

      {estoque.tipo === "ok" && cervejas.tipo === "ok" ? (
        <ProdutosDoResumo linhas={montarProdutosDoResumo(estoque.itens, cervejas.cervejas)} />
      ) : (
        <p role="alert" className="text-center text-sm">
          Não foi possível carregar os produtos.
        </p>
      )}
      {fila.tipo === "ok" ? (
        <PedidosRecentes pedidos={fila.pedidos} />
      ) : (
        <p role="alert" className="text-center text-sm">
          Não foi possível carregar os pedidos recentes.
        </p>
      )}

      <Link
        href="/admin/numeros"
        className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-3"
      >
        <ChartColumn aria-hidden="true" className="size-6 shrink-0 text-primaria" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Pedidos em números</span>
          <span className="block text-sm text-texto-suave">
            Pedidos por status e cervejas mais pedidas
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-primaria" />
      </Link>

      <Link
        href="/admin/entrega"
        className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-3"
      >
        <Settings aria-hidden="true" className="size-6 shrink-0 text-primaria" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Configurações de entrega</span>
          <span className="block text-sm text-texto-suave">Origem, frete e raio de entrega</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-primaria" />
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
  const pendentes = resumo.pedidosPagosAguardandoPreparo;
  const icone = "size-5 shrink-0";
  return (
    <div className="grid grid-cols-2 gap-3">
      <Cartao titulo="Pedidos de hoje">
        <Rotulo icone={<ClipboardList aria-hidden="true" className={`${icone} text-primaria`} />}>
          Pedidos de hoje
        </Rotulo>
        <p className="text-2xl font-bold">{resumo.pedidosDeHoje}</p>
      </Cartao>
      <Cartao titulo="Faturamento hoje">
        <Rotulo icone={<Coins aria-hidden="true" className={`${icone} text-primaria`} />}>
          Faturamento hoje
        </Rotulo>
        <p className="break-words text-xl font-bold">{formatPriceBRL(resumo.faturamentoHoje)}</p>
      </Cartao>
      <Link href="/admin/estoque" className={cartao(baixo > 0)}>
        <Rotulo
          alerta={baixo > 0}
          icone={
            baixo > 0 ? (
              <AlertTriangle aria-hidden="true" className={icone} />
            ) : (
              <Boxes aria-hidden="true" className={`${icone} text-primaria`} />
            )
          }
        >
          Estoque baixo
        </Rotulo>
        <span className={`text-2xl font-bold ${baixo > 0 ? "text-aviso" : ""}`}>
          {baixo} {baixo === 1 ? "produto" : "produtos"}
        </span>
      </Link>
      <Cartao titulo="Pedidos pendentes" alerta={pendentes > 0}>
        <Rotulo
          alerta={pendentes > 0}
          icone={
            <Hourglass
              aria-hidden="true"
              className={`${icone} ${pendentes > 0 ? "" : "text-primaria"}`}
            />
          }
        >
          Pedidos pendentes
        </Rotulo>
        <p className={`text-2xl font-bold ${pendentes > 0 ? "text-aviso" : ""}`}>{pendentes}</p>
        <p className="text-xs text-texto-suave">pagos aguardando preparo</p>
        <Link
          href="/admin/pedidos?status=pago"
          className="mt-1 inline-flex min-h-11 items-center justify-center gap-1 rounded-xl bg-primaria px-3 text-sm font-semibold text-fundo"
        >
          Ver pedidos
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </Cartao>
    </div>
  );
}
