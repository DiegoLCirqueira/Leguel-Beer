import type { SecaoLegal } from "@/components/legal/legal-page";

// Data da versão de cada texto legal (AAAA-MM-DD). Atualize a do texto que mudar, junto com a versão
// correspondente em apps/api/src/modules/account/domain/legal-versions.ts.
export const TERMOS_ATUALIZADO_EM = "2026-12-15";
export const PRIVACIDADE_ATUALIZADA_EM = "2026-12-27";
export const ENTREGAS_ATUALIZADO_EM = "2026-11-14";

export const TERMOS: SecaoLegal[] = [
  {
    titulo: "Sobre este site.",
    texto:
      "Este é um projeto de portfólio, sem fins lucrativos: a cervejaria, os produtos, os preços e os dados da empresa são fictícios. Nenhum pedido é entregue e nenhum valor é cobrado: o pagamento é apenas visual, sem provedor de pagamento.",
  },
  {
    titulo: "Maioridade.",
    texto:
      "O site é destinado a maiores de 18 anos. Ao confirmar a maioridade na entrada, você declara ter 18 anos ou mais.",
  },
  {
    titulo: "Conta.",
    texto:
      "Para simular uma compra é preciso criar uma conta com nome, e-mail, data de nascimento (só para conferir a maioridade) e senha. Você é responsável pelos dados que informa e pela guarda da sua senha. Não use dados de cartão reais.",
  },
  {
    titulo: "Uso permitido.",
    texto:
      "É proibido usar o site para fins ilegais, tentar acessar contas de outras pessoas ou atrapalhar o funcionamento do serviço.",
  },
  {
    titulo: "Disponibilidade.",
    texto:
      "O site roda em planos gratuitos e pode ficar fora do ar, ser alterado ou ser desligado a qualquer momento, sem aviso.",
  },
  {
    titulo: "Mudanças nestes termos.",
    texto: "Estes termos podem mudar; a data da última atualização fica no topo da página.",
  },
];

export const PRIVACIDADE: SecaoLegal[] = [
  {
    titulo: "Quais dados coletamos.",
    texto:
      'Os que você informa ao criar a conta (nome, e-mail, data de nascimento, só para conferir a maioridade, e senha), o telefone, se você quiser informá-lo em "Dados pessoais", e, quando salvar um endereço de entrega, esse endereço, com a localização (latitude e longitude) e a distância até a cervejaria calculadas a partir dele. Ao fazer um pedido, guardamos o pedido (cervejas, quantidades, valores e andamento) e uma cópia do nome, do telefone (se você o informou) e do endereço de entrega usados na compra; essa cópia continua no pedido mesmo se você mudar o perfil ou excluir o endereço. A senha é guardada pelo serviço de autenticação apenas como hash; ninguém do projeto tem acesso a ela. Também guardamos as cervejas e as quantidades que você coloca na Geladeira: com a conta, elas ficam salvas na conta, para a Geladeira valer em outros aparelhos, e o navegador guarda uma cópia que é apagada quando você sai da conta; sem conta, ficam só no armazenamento do navegador deste aparelho.',
  },
  {
    titulo: "Para que usamos.",
    texto:
      "Só para o funcionamento do site: entrar na conta, simular pedidos, confirmar que você tem 18 anos ou mais (pela data de nascimento, ao finalizar o pedido), calcular o frete e enviar e-mails da conta (confirmação de cadastro e recuperação de senha).",
  },
  {
    titulo: "Com quem compartilhamos.",
    texto:
      "Com os serviços que hospedam e operam o site, só na medida necessária para ele funcionar: a Vercel (site e API) e o Supabase (banco de dados, autenticação e e-mails da conta; o banco fica em São Paulo, região sa-east-1). A hospedagem pode processar as requisições em servidores fora do Brasil. Também com o serviço de consulta de CEP (ViaCEP), que recebe apenas o CEP digitado; a distância do frete é calculada no nosso servidor, sem enviar o endereço a serviços de mapas. Não vendemos nem cedemos dados a terceiros.",
  },
  {
    titulo: "Cookies.",
    texto:
      "Usamos só o necessário para o site funcionar: lembrar que você confirmou ter 18 anos, manter você na conta (inclusive se escolher continuar conectado) ou navegando como convidado, guardar a sua Geladeira neste aparelho e as escolhas do pedido enquanto você finaliza. Não usamos cookies de publicidade nem de medição.",
  },
  {
    titulo: "Seus direitos.",
    texto:
      'Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir acesso, correção ou exclusão dos seus dados, inclusive a exclusão da conta e uma cópia dos seus dados. O site ainda não tem botão para excluir a conta: o pedido é feito por e-mail ao responsável, abaixo, informando o e-mail da conta, e respondemos em até 15 dias. A cópia dos seus dados você também pode baixar em "Minha Conta", no botão "Baixar meus dados".',
  },
  {
    titulo: "Por quanto tempo guardamos.",
    texto:
      "Enquanto a sua conta existir. Como este é um projeto de portfólio, ao encerrar o projeto os dados de demonstração são apagados.",
  },
  {
    titulo: "Responsável e contato.",
    texto:
      "O responsável pelos dados (controlador) é Diego Lins Cirqueira, autor do projeto. Pedidos sobre os seus dados vão para diegopantanalstudio@gmail.com.",
  },
  {
    titulo: "Mudanças nesta política.",
    texto: "A data da última atualização fica no topo da página.",
  },
];

export const ENTREGAS: SecaoLegal[] = [
  {
    titulo: "Como funciona.",
    texto:
      "Os pedidos feitos neste site não são entregues; esta página descreve como a entrega funcionaria.",
  },
  { titulo: "Área de entrega.", texto: "Só Maceió e região." },
  {
    titulo: "Frete.",
    texto:
      "Calculado pela distância até a cervejaria, com frete grátis para pedidos a partir de R$ 150.",
  },
  { titulo: "Retirada.", texto: "Não há retirada no local." },
];
