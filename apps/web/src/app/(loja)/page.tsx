import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BannerDaHome } from "@/components/home/banner-da-home";
import { FaixaDeCategoriasServidor } from "@/components/home/faixa-de-categorias-servidor";
import { FaixaDeConfianca } from "@/components/home/faixa-de-confianca";
import { DestaquesServidor } from "@/components/home/destaques-servidor";
import { DestaquesSkeleton } from "@/components/home/destaques-skeleton";
import { HeroiDaHome, Skeleton } from "@/components/ui";
import { COOKIE_ACESSO } from "@/lib/auth/cookies";
import { GUEST_COOKIE } from "@/lib/guest";
import { resolveHomeRoute } from "@/lib/home-route";
import { DESCRICAO_DO_SITE, metadadosDaPagina, NOME_DO_SITE } from "@/lib/metadados";

export const metadata: Metadata = metadadosDaPagina({
  titulo: NOME_DO_SITE,
  descricao: DESCRICAO_DO_SITE,
  caminho: "/",
});

type Props = { searchParams?: Promise<{ aviso?: string }> };

export default async function Home({ searchParams }: Props = {}) {
  const aviso = (await searchParams)?.aviso;
  const jar = await cookies();
  const route = resolveHomeRoute({
    hasSession: Boolean(jar.get(COOKIE_ACESSO)?.value),
    isGuest: jar.get(GUEST_COOKIE)?.value === "1",
  });
  if (route !== "/") redirect(route);

  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-2 px-4 pb-1 pt-0">
        {aviso === "senha-alterada" ? (
          <p
            role="status"
            className="rounded-2xl border border-primaria bg-superficie/70 px-4 py-3 text-center text-texto"
          >
            Senha alterada. Você já está na sua conta.
          </p>
        ) : null}
        <h1 className="sr-only">Leguelé Beer</h1>
        <HeroiDaHome className="flex-[1.2]" />
        <Suspense fallback={<Skeleton className="h-16 w-full rounded-campo" />}>
          <FaixaDeCategoriasServidor />
        </Suspense>
        <BannerDaHome />
        <Suspense fallback={<DestaquesSkeleton />}>
          <DestaquesServidor />
        </Suspense>
        <FaixaDeConfianca />
      </main>
    </>
  );
}
