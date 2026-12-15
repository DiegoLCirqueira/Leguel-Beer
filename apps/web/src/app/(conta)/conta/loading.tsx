import { EsqueletoDeConta } from "@/components/ui";

/** Carregamento de Minha conta: dados, atalhos e pedidos recentes: o esqueleto no lugar do conteúdo, com a largura da tela. */
export default function CarregandoConta() {
  return <EsqueletoDeConta aviso="Carregando sua conta" linhas={3} />;
}
