import { EsqueletoDeConta } from "@/components/ui";

/** Carregamento de Dados pessoais: quatro campos: o esqueleto no lugar do conteúdo, com a largura da tela. */
export default function CarregandoDadosPessoais() {
  return (
    <EsqueletoDeConta aviso="Carregando seus dados pessoais" linhas={4} alturaDaLinha="h-14" />
  );
}
