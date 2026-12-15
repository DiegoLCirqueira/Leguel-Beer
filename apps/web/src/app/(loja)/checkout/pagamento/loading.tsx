import { EsqueletoDeConta } from "@/components/ui";

/** Carregamento de Pagamento: resumo e formas: o esqueleto no lugar do conteúdo, com a largura da tela. */
export default function CarregandoPagamento() {
  return <EsqueletoDeConta aviso="Carregando o pagamento" linhas={3} />;
}
