import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NovoEndereco } from "@/components/enderecos/novo-endereco";
import { FioComLupulo, TituloComFaiscas } from "@/components/ui";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { buscarEnderecos } from "@/lib/enderecos/buscar";

export const metadata: Metadata = {
  title: "Novo endereço | Leguelé Beer",
  robots: { index: false },
};

/** Novo endereço (tela 20): quem autoriza é a API; sem sessão, entra e volta para cá. */
export default async function NovoEnderecoPagina() {
  const token = await lerTokenDeAcesso();
  if (!token) redirect("/entrar?retorno=%2Fconta%2Fenderecos%2Fnovo");
  // O primeiro endereço da conta já vem como principal; se a lista não carregar, vem desmarcado.
  const lista = await buscarEnderecos(token);
  const primeiro = lista.tipo === "ok" && lista.enderecos.length === 0;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col items-center gap-3 text-center">
        <TituloComFaiscas>
          Novo <span className="text-primaria">Endereço</span>
        </TituloComFaiscas>
        <p>Cadastre um endereço para receber seus pedidos.</p>
        <FioComLupulo />
      </header>
      <NovoEndereco primeiro={primeiro} />
    </main>
  );
}
