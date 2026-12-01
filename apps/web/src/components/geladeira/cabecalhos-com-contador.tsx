"use client";

import { LojaTabBar } from "@/components/ui";
import { useGeladeira } from "./geladeira-provider";

/** Barra de abas da loja com o contador real: a soma das unidades, só depois de ler a cópia local. */
export function LojaTabBarComContador({ className }: { className?: string }) {
  const { pronta, quantidadeTotal } = useGeladeira();
  return <LojaTabBar count={pronta ? quantidadeTotal : undefined} className={className} />;
}
