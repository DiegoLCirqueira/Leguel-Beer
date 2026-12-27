import { GradeDeCervejas } from "@/components/geladeira/grade-de-cervejas";
import { buscarDoMesmoEstilo } from "@/lib/catalogo/mesmo-estilo";

/** Rodapé da ficha: outras cervejas da mesma categoria. Sem sugestões (ou com a API fora), o bloco some. */
export async function SugestoesDoMesmoEstilo({
  categoria,
  slugAtual,
}: {
  categoria: string;
  slugAtual: string;
}) {
  const itens = await buscarDoMesmoEstilo(categoria, slugAtual);
  if (itens.length === 0) return null;

  return (
    <section aria-labelledby="titulo-do-mesmo-estilo" className="flex flex-col gap-3">
      <h2 id="titulo-do-mesmo-estilo" className="text-lg font-bold text-texto">
        Do mesmo estilo
      </h2>
      <GradeDeCervejas itens={itens} />
    </section>
  );
}
