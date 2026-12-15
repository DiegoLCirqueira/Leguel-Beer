import { FioComLupulo, TituloComFaiscas } from "@/components/ui";

/** Título "Nosso Catálogo" em script, texto de apoio e o fio com o lúpulo no meio (design do Diego). */
export function CabecalhoDoCatalogo() {
  return (
    <header className="flex flex-col items-center gap-2 text-center">
      <TituloComFaiscas>
        Nosso <span className="text-primaria">Catálogo</span>
      </TituloComFaiscas>
      <p className="text-sm text-texto min-[360px]:text-base">
        Cervejas artesanais, para todos os gostos.
      </p>
      <FioComLupulo />
    </header>
  );
}
