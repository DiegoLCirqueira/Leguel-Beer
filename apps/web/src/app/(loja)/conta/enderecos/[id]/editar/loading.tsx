import { EsqueletoDeConta } from "@/components/ui";

/** Carregamento de Editar endereço: campos do formulário: o esqueleto no lugar do conteúdo, com a largura da tela. */
export default function CarregandoEdicaoDeEndereco() {
  return <EsqueletoDeConta aviso="Carregando o endereço" linhas={5} alturaDaLinha="h-14" />;
}
