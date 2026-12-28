// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ENTREGAS_ATUALIZADO_EM,
  PRIVACIDADE,
  PRIVACIDADE_ATUALIZADA_EM,
  TERMOS,
  TERMOS_ATUALIZADO_EM,
} from "./legal";

const arquivoDaApi = resolve(process.cwd(), "../api/src/modules/account/domain/legal-versions.ts");

function versaoNaApi(campo: string): string | undefined {
  const linha = readFileSync(arquivoDaApi, "utf8")
    .split("\n")
    .find((l) => l.trim().startsWith(`${campo}:`));
  return linha?.split('"')[1];
}

describe("versão dos textos legais", () => {
  it("a Política de Privacidade vale desde a reconciliação com o que o sistema guarda (16/12)", () => {
    expect(PRIVACIDADE_ATUALIZADA_EM).toBe("2026-12-27");
  });

  it("os Termos valem desde o aviso de portfólio e do pagamento apenas visual, e as Entregas seguem na data do frete grátis a partir de R$ 150", () => {
    expect(TERMOS_ATUALIZADO_EM).toBe("2026-12-15");
    expect(ENTREGAS_ATUALIZADO_EM).toBe("2026-11-14");
  });

  it("a API grava como versão do aceite a mesma data que o site mostra em cada página", () => {
    expect(versaoNaApi("termosVersao")).toBe(TERMOS_ATUALIZADO_EM);
    expect(versaoNaApi("privacidadeVersao")).toBe(PRIVACIDADE_ATUALIZADA_EM);
  });

  it("a Política de Privacidade cita a Geladeira em Quais dados coletamos", () => {
    const secao = PRIVACIDADE.find((s) => s.titulo === "Quais dados coletamos.");

    expect(secao?.texto).toContain(
      "Também guardamos as cervejas e as quantidades que você coloca na Geladeira: com a conta, elas ficam salvas na conta, para a Geladeira valer em outros aparelhos, e o navegador guarda uma cópia que é apagada quando você sai da conta; sem conta, ficam só no armazenamento do navegador deste aparelho.",
    );
  });

  it("a Política de Privacidade diz que só o CEP digitado vai ao ViaCEP e que o frete não envia o endereço a mapas", () => {
    const secao = PRIVACIDADE.find((s) => s.titulo === "Com quem compartilhamos.");

    expect(secao?.texto).toContain(
      "serviço de consulta de CEP (ViaCEP), que recebe apenas o CEP digitado; a distância do frete é calculada no nosso servidor, sem enviar o endereço a serviços de mapas",
    );
  });

  it("os Termos dizem que é projeto de portfólio, sem fins lucrativos, e que o pagamento é apenas visual", () => {
    const secao = TERMOS.find((t) => t.titulo === "Sobre este site.");

    expect(secao?.texto).toBe(
      "Este é um projeto de portfólio, sem fins lucrativos: a cervejaria, os produtos, os preços e os dados da empresa são fictícios. Nenhum pedido é entregue e nenhum valor é cobrado: o pagamento é apenas visual, sem provedor de pagamento.",
    );
    expect(JSON.stringify(TERMOS)).not.toContain("ambiente de teste do provedor");
  });

  it("os Termos pedem nome, e-mail, data de nascimento e senha no cadastro, sem telefone", () => {
    const secao = TERMOS.find((t) => t.titulo === "Conta.");

    expect(secao?.texto).toContain(
      "com nome, e-mail, data de nascimento (só para conferir a maioridade) e senha",
    );
    expect(secao?.texto).not.toContain("telefone");
  });

  it("a Política de Privacidade tem as oito seções, com a retenção em 6", () => {
    expect(PRIVACIDADE.map((s) => s.titulo)).toEqual([
      "Quais dados coletamos.",
      "Para que usamos.",
      "Com quem compartilhamos.",
      "Cookies.",
      "Seus direitos.",
      "Por quanto tempo guardamos.",
      "Responsável e contato.",
      "Mudanças nesta política.",
    ]);
  });

  it("a Política de Privacidade cita data de nascimento, pedidos, cópia de nome, telefone e endereço, e a localização do endereço", () => {
    const texto = PRIVACIDADE[0]?.texto ?? "";

    expect(texto).toContain(
      "(nome, e-mail, data de nascimento, só para conferir a maioridade, e senha)",
    );
    expect(texto).toContain('o telefone, se você quiser informá-lo em "Dados pessoais"');
    expect(texto).toContain(
      "com a localização (latitude e longitude) e a distância até a cervejaria",
    );
    expect(texto).toContain(
      "guardamos o pedido (cervejas, quantidades, valores e andamento) e uma cópia do nome, do telefone (se você o informou) e do endereço de entrega usados na compra; essa cópia continua no pedido mesmo se você mudar o perfil ou excluir o endereço",
    );
  });

  it("a Política de Privacidade diz que a data de nascimento serve para confirmar a maioridade ao finalizar o pedido", () => {
    const secao = PRIVACIDADE.find((s) => s.titulo === "Para que usamos.");

    expect(secao?.texto).toContain(
      "confirmar que você tem 18 anos ou mais (pela data de nascimento, ao finalizar o pedido), calcular o frete",
    );
  });

  it("a Política de Privacidade nomeia a Vercel e o Supabase (banco em sa-east-1) como operadores", () => {
    const secao = PRIVACIDADE.find((s) => s.titulo === "Com quem compartilhamos.");

    expect(secao?.texto).toContain(
      "a Vercel (site e API) e o Supabase (banco de dados, autenticação e e-mails da conta; o banco fica em São Paulo, região sa-east-1). A hospedagem pode processar as requisições em servidores fora do Brasil.",
    );
  });

  it("a Política de Privacidade exclusão por e-mail em 15 dias, sem botão, e a cópia dos dados pelo botão da conta", () => {
    const secao = PRIVACIDADE.find((s) => s.titulo === "Seus direitos.");

    expect(secao?.texto).toContain("inclusive a exclusão da conta e uma cópia dos seus dados");
    expect(secao?.texto).toContain(
      'O site ainda não tem botão para excluir a conta: o pedido é feito por e-mail ao responsável, abaixo, informando o e-mail da conta, e respondemos em até 15 dias. A cópia dos seus dados você também pode baixar em "Minha Conta", no botão "Baixar meus dados".',
    );
  });

  it("a Política de Privacidade diz que os dados valem enquanto a conta existir e que os de demonstração são apagados ao encerrar o projeto", () => {
    const secao = PRIVACIDADE.find((s) => s.titulo === "Por quanto tempo guardamos.");

    expect(secao?.texto).toBe(
      "Enquanto a sua conta existir. Como este é um projeto de portfólio, ao encerrar o projeto os dados de demonstração são apagados.",
    );
  });

  it("a seção Cookies lista o que o site guarda e diz que não há publicidade nem medição (LB-21)", () => {
    const secao = PRIVACIDADE.find((s) => s.titulo === "Cookies.");

    expect(secao?.texto).toBe(
      "Usamos só o necessário para o site funcionar: lembrar que você confirmou ter 18 anos, manter você na conta (inclusive se escolher continuar conectado) ou navegando como convidado, guardar a sua Geladeira neste aparelho e as escolhas do pedido enquanto você finaliza. Não usamos cookies de publicidade nem de medição.",
    );
  });
});
