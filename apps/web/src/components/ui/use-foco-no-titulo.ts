"use client";

import { useEffect, useRef } from "react";

/** Para a página de erro que é resultado de uma falha: leva o foco ao título quando ela monta. */
export function useFocoNoTitulo() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
