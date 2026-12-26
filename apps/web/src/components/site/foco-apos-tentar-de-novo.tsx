"use client";

import { useEffect } from "react";

const SELETOR = "[data-tentar-de-novo]";
const PRAZO_MS = 10_000;

/**
 * Foco depois de um "Tentar de novo" de tela de servidor. O link aponta para a mesma URL: se a nova
 * carga dá certo, o link some e o foco cairia no body. Aqui, quando o link some e a página tem
 * título, o foco vai ao título; se a tentativa falha de novo, o link continua e o foco fica nele.
 * Monte uma vez no layout; marque o link com `data-tentar-de-novo`.
 */
export function FocoAposTentarDeNovo() {
  useEffect(() => {
    let observador: MutationObserver | undefined;
    let prazo: ReturnType<typeof setTimeout> | undefined;

    const encerrar = () => {
      observador?.disconnect();
      observador = undefined;
      if (prazo) clearTimeout(prazo);
      prazo = undefined;
    };

    const aoMudar = () => {
      if (document.querySelector(SELETOR)) return;
      const titulo = document.querySelector<HTMLElement>("main h1");
      if (!titulo) return;
      encerrar();
      titulo.tabIndex = -1;
      titulo.focus();
    };

    const aoClicar = (evento: MouseEvent) => {
      if (!(evento.target instanceof Element) || !evento.target.closest(SELETOR)) return;
      encerrar();
      observador = new MutationObserver(aoMudar);
      observador.observe(document.body, { childList: true, subtree: true });
      prazo = setTimeout(encerrar, PRAZO_MS);
    };

    document.addEventListener("click", aoClicar);
    return () => {
      document.removeEventListener("click", aoClicar);
      encerrar();
    };
  }, []);

  return null;
}
