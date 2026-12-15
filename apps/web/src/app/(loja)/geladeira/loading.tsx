import { EsqueletoDeConta } from "@/components/ui";

/** Carregamento de Geladeira: um bloco alto no lugar das prateleiras: o esqueleto no lugar do conteúdo, com a largura da tela. */
export default function CarregandoGeladeira() {
  return <EsqueletoDeConta aviso="Carregando a Geladeira" linhas={1} alturaDaLinha="h-[50dvh]" />;
}
