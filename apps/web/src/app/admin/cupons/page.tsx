import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CuponsDoAdmin } from "@/components/admin/cupons-do-admin";
import { ESTILO_BOTAO_VOLTAR } from "@/components/ui/estilo-botao-voltar";
import { buscarCupons } from "@/lib/admin/cupons";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const metadata: Metadata = {
  title: "Cupons | Leguelé Beer",
  robots: { index: false },
};

const IR_ENTRAR = "/entrar?retorno=%2Fadmin%2Fcupons";

/** Cupons de desconto: criar, ativar e desativar. A API confere o papel. */
export default async function Cupons() {
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const resultado = await buscarCupons(token);
  if (resultado.tipo === "sem-sessao") redirect(IR_ENTRAR);

  return (
    <main className="flex flex-col gap-4">
      <header className="grid grid-cols-[44px_1fr_44px] items-center gap-2">
        <Link href="/admin" aria-label="Voltar ao resumo" className={ESTILO_BOTAO_VOLTAR}>
          <ArrowLeft aria-hidden="true" className="size-5" />
        </Link>
        <h1 className="text-center font-titulo text-2xl leading-tight">Cupons</h1>
      </header>
      {resultado.tipo === "erro" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">Não foi possível carregar os cupons.</p>
          <Link
            data-tentar-de-novo
            href="/admin/cupons"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <CuponsDoAdmin cupons={resultado.cupons} />
      )}
    </main>
  );
}
