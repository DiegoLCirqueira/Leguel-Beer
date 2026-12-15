import { EsqueletoDeConta } from "@/components/ui";

/** Carregamento de Checkout: itens, endereço e resumo: o esqueleto no lugar do conteúdo, com a largura da tela. */
export default function CarregandoCheckout() {
  return <EsqueletoDeConta aviso="Carregando o checkout" linhas={3} />;
}
