import { LogOut, User } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { sairAction } from "@/app/sair/actions";
import { AbasDoAdmin } from "@/components/admin/abas-do-admin";
import { FocoAposTentarDeNovo } from "@/components/site/foco-apos-tentar-de-novo";

/** Moldura da área de admin: selo "Admin", Sair e as abas do Painel; sem a barra inferior da loja. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-fundo text-texto">
      <Image
        src="/maioridade/fundo.webp"
        alt=""
        fill
        sizes="100vw"
        quality={90}
        className="pointer-events-none -z-20 select-none object-cover brightness-75"
      />
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-10 pt-4">
        <header className="flex items-center justify-between gap-2">
          <span className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-primaria/80 bg-fundo/60 px-3 text-sm font-semibold">
            <User aria-hidden="true" className="size-5 text-primaria" />
            Admin
          </span>
          <Image
            src="/acesso/logo-nome.webp"
            alt="Leguelé Beer"
            width={507}
            height={492}
            sizes="72px"
            className="w-16"
          />
          <form action={sairAction}>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-primaria/80 bg-fundo/60 px-3 text-sm font-semibold"
            >
              <LogOut aria-hidden="true" className="size-5 text-primaria" />
              Sair
            </button>
          </form>
        </header>
        <FocoAposTentarDeNovo />
        <AbasDoAdmin />
        {children}
      </div>
    </div>
  );
}
