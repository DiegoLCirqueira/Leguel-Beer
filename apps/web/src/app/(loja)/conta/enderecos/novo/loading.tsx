import { EsqueletoDeConta } from "@/components/ui";

/** Carregamento de Novo endereço: campos do formulário: o esqueleto no lugar do conteúdo, com a largura da tela. */
export default function CarregandoNovoEndereco() {
  return (
    <EsqueletoDeConta aviso="Carregando o formulário de endereço" linhas={5} alturaDaLinha="h-14" />
  );
}
