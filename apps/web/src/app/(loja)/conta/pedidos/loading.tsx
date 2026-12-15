import { EsqueletoDeConta } from "@/components/ui";

/** Carregamento da lista de pedidos: título e linhas, como a tela. */
export default function CarregandoPedidos() {
  return <EsqueletoDeConta aviso="Carregando seus pedidos" linhas={4} />;
}
