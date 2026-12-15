import { EsqueletoDeConta } from "@/components/ui";

/** Carregamento de Pagamento confirmado: resumo do pedido: o esqueleto no lugar do conteúdo, com a largura da tela. */
export default function CarregandoConfirmacao() {
  return <EsqueletoDeConta aviso="Carregando a confirmação do pedido" linhas={2} />;
}
