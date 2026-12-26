import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormularioDeEntrega } from "@/components/admin/formulario-de-entrega";
import { SimuladorDeFrete } from "@/components/admin/simulador-de-frete";
import { buscarEntrega } from "@/lib/admin/entrega";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Configurações de entrega | Leguelé Beer",
  robots: { index: false },
};

const IR_ENTRAR = "/entrar?retorno=%2Fadmin%2Fentrega";

/** Configurações de entrega e simulador; a API confere o papel e calcula as coordenadas da origem. */
export default async function Entrega() {
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const resultado = await buscarEntrega(token);
  if (resultado.tipo === "sem-sessao") redirect(IR_ENTRAR);

  return (
    <main className="flex flex-col gap-4">
      <Link
        href="/admin"
        className="inline-flex min-h-11 items-center gap-1 font-semibold text-primaria"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        Resumo
      </Link>
      <h1 className="text-center font-titulo text-2xl leading-tight">Configurações de entrega</h1>
      {resultado.tipo === "erro" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar as configurações.</p>
          <Link
            data-tentar-de-novo
            href="/admin/entrega"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <>
          {resultado.configuracoes.origem ? null : (
            <p role="note" className="text-center text-sm">
              A origem ainda não foi informada. Preencha o endereço para calcular o frete.
            </p>
          )}
          <FormularioDeEntrega inicial={resultado.configuracoes} />
          <SimuladorDeFrete />
        </>
      )}
    </main>
  );
}
