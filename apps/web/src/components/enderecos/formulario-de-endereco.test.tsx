import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FormularioDeEndereco } from "./formulario-de-endereco";

const buscarCep = vi.fn();
const salvar = vi.fn();
const aoSalvar = vi.fn();
const aoCancelar = vi.fn();

const abrir = (inicial?: Parameters<typeof FormularioDeEndereco>[0]["inicial"], primeiro = false) =>
  render(
    <FormularioDeEndereco
      buscarCep={buscarCep}
      salvar={salvar}
      aoSalvar={aoSalvar}
      aoCancelar={aoCancelar}
      inicial={inicial}
      primeiro={primeiro}
    />,
  );

const existente = {
  id: "e1",
  apelido: "Trabalho",
  cep: "57035000",
  rua: "Avenida Fernandes Lima",
  numero: "100",
  bairro: "Farol",
  cidade: "Maceió",
  uf: "AL",
  padrao: false,
  foraDaArea: false,
} as const;

const achado = {
  tipo: "ok",
  rua: "Avenida Fernandes Lima",
  bairro: "Farol",
  cidade: "Maceió",
  uf: "AL",
} as const;

describe("FormularioDeEndereco", () => {
  beforeEach(() => {
    for (const f of [buscarCep, salvar, aoSalvar, aoCancelar]) f.mockReset();
    buscarCep.mockResolvedValue(achado);
    salvar.mockResolvedValue({ tipo: "ok" });
  });

  it("sem JavaScript o envio nativo usa POST para manter os dados pessoais fora da URL", () => {
    const html = renderToStaticMarkup(
      <FormularioDeEndereco
        buscarCep={buscarCep}
        salvar={salvar}
        aoSalvar={aoSalvar}
        aoCancelar={aoCancelar}
      />,
    );
    const documento = new DOMParser().parseFromString(html, "text/html");
    const botao = documento.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(botao?.form?.method).toBe("post");
    expect(botao?.hasAttribute("formmethod")).toBe(false);
  });

  it("tem os campos do endereço, com a UF fixa em AL", () => {
    abrir();

    for (const rotulo of [
      "Apelido do endereço",
      "CEP",
      "Rua",
      "Número",
      "Complemento (opcional)",
      "Bairro",
      "Cidade",
    ]) {
      expect(screen.getByLabelText(rotulo)).toBeInTheDocument();
    }
    expect(screen.getByLabelText("UF")).toHaveValue("AL");
    expect(screen.getByLabelText("UF")).toHaveAttribute("readonly");
  });

  it("aplica a máscara 00000-000 ao CEP", async () => {
    abrir();

    await userEvent.type(screen.getByLabelText("CEP"), "57035");
    expect(screen.getByLabelText("CEP")).toHaveValue("57035");
    await userEvent.type(screen.getByLabelText("CEP"), "0");
    expect(screen.getByLabelText("CEP")).toHaveValue("57035-0");
  });

  it("ao completar os 8 dígitos, busca o CEP, preenche rua, bairro e cidade e leva o cursor ao número", async () => {
    abrir();

    await userEvent.type(screen.getByLabelText("CEP"), "57035000");

    expect(buscarCep).toHaveBeenCalledWith("57035-000");
    await waitFor(() => expect(screen.getByLabelText("Rua")).toHaveValue("Avenida Fernandes Lima"));
    expect(screen.getByLabelText("Bairro")).toHaveValue("Farol");
    expect(screen.getByLabelText("Cidade")).toHaveValue("Maceió");
    expect(screen.getByLabelText("Número")).toHaveFocus();
  });

  it("CEP inexistente mostra 'CEP não encontrado.' e deixa preencher à mão", async () => {
    buscarCep.mockResolvedValue({ tipo: "nao-encontrado" });
    abrir();

    await userEvent.type(screen.getByLabelText("CEP"), "57999999");

    expect(await screen.findByText("CEP não encontrado.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Rua"), "Rua A");
    expect(screen.getByLabelText("Rua")).toHaveValue("Rua A");
  });

  it("serviço de CEP fora do ar mostra 'Não foi possível buscar o CEP agora.'", async () => {
    buscarCep.mockResolvedValue({ tipo: "indisponivel" });
    abrir();

    await userEvent.type(screen.getByLabelText("CEP"), "57035000");

    expect(await screen.findByText("Não foi possível buscar o CEP agora.")).toBeInTheDocument();
  });

  it("CEP de fora de Alagoas avisa e não deixa salvar", async () => {
    buscarCep.mockResolvedValue({ tipo: "fora-de-alagoas" });
    abrir();

    await userEvent.type(screen.getByLabelText("CEP"), "01432000");
    expect(await screen.findByText("Por enquanto só entregamos em Alagoas.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Salvar endereço" }));
    expect(salvar).not.toHaveBeenCalled();
  });

  it("enviar vazio mostra a mensagem de cada campo obrigatório e não salva", async () => {
    abrir();

    await userEvent.click(screen.getByRole("button", { name: "Salvar endereço" }));

    for (const mensagem of [
      "Informe o CEP.",
      "Informe a rua.",
      "Informe o número.",
      "Informe o bairro.",
      "Informe a cidade.",
    ]) {
      expect(screen.getByText(mensagem)).toBeInTheDocument();
    }
    expect(salvar).not.toHaveBeenCalled();
  });

  it("salva com os dados preenchidos e avisa a tela", async () => {
    abrir();
    await userEvent.type(screen.getByLabelText("CEP"), "57035000");
    await userEvent.type(screen.getByLabelText("Número"), "100");

    await userEvent.click(screen.getByRole("button", { name: "Salvar endereço" }));

    await waitFor(() => expect(aoSalvar).toHaveBeenCalled());
    expect(salvar).toHaveBeenCalledWith(
      {
        apelido: "Casa",
        cep: "57035-000",
        rua: "Avenida Fernandes Lima",
        numero: "100",
        complemento: "",
        bairro: "Farol",
        cidade: "Maceió",
        uf: "AL",
      },
      { principal: false },
    );
  });

  it("avisa a tela se o endereço salvo ficou fora da área", async () => {
    salvar.mockResolvedValue({ tipo: "ok", foraDaArea: true });
    abrir();
    await userEvent.type(screen.getByLabelText("CEP"), "57035000");
    await userEvent.type(screen.getByLabelText("Número"), "100");

    await userEvent.click(screen.getByRole("button", { name: "Salvar endereço" }));

    await waitFor(() =>
      expect(aoSalvar).toHaveBeenCalledWith({ foraDaArea: true, principalFalhou: false }),
    );
  });

  it("se o endereço foi salvo mas não ficou principal, avisa a tela em vez de manter o formulário", async () => {
    salvar.mockResolvedValue({ tipo: "ok", foraDaArea: false, principalFalhou: true });
    abrir();
    await userEvent.type(screen.getByLabelText("CEP"), "57035000");
    await userEvent.type(screen.getByLabelText("Número"), "100");

    await userEvent.click(screen.getByRole("button", { name: "Salvar endereço" }));

    await waitFor(() =>
      expect(aoSalvar).toHaveBeenCalledWith({ foraDaArea: false, principalFalhou: true }),
    );
    expect(salvar).toHaveBeenCalledTimes(1);
  });

  it("o formulário não mostra aviso de fora da área antes de salvar", async () => {
    abrir();
    await userEvent.type(screen.getByLabelText("CEP"), "57035000");

    expect(screen.queryByText(/fora da área/i)).not.toBeInTheDocument();
  });

  describe("apelido", () => {
    it("em endereço novo vem como Casa, com Casa e Trabalho como sugestões e nome acessível", () => {
      const { container } = abrir();

      const campo = screen.getByRole("combobox", { name: "Apelido do endereço" });
      expect(campo).toHaveValue("Casa");
      const opcoes = [...container.querySelectorAll("datalist option")].map((o) =>
        o.getAttribute("value"),
      );
      expect(opcoes).toEqual(["Casa", "Trabalho"]);
      expect(campo.getAttribute("list")).toBe(container.querySelector("datalist")?.id);
    });

    it("aceita digitação livre e permite limpar; vazio vai em branco e a API o descarta", async () => {
      abrir();
      const campo = screen.getByRole("combobox", { name: "Apelido do endereço" });
      await userEvent.clear(campo);
      expect(campo).toHaveValue("");
      await userEvent.type(campo, "Casa da praia");
      expect(campo).toHaveValue("Casa da praia");
      await userEvent.clear(campo);
      await userEvent.type(screen.getByLabelText("CEP"), "57035000");
      await userEvent.type(screen.getByLabelText("Número"), "100");

      await userEvent.click(screen.getByRole("button", { name: "Salvar endereço" }));

      await waitFor(() => expect(salvar).toHaveBeenCalled());
      expect(salvar.mock.calls[0]?.[0].apelido).toBe("");
    });

    it("em edição mostra o apelido guardado, sem forçar Casa", () => {
      abrir({ ...existente, apelido: undefined });

      expect(screen.getByRole("combobox", { name: "Apelido do endereço" })).toHaveValue("");
    });
  });

  describe("Definir como endereço principal", () => {
    it("o primeiro endereço vem marcado", () => {
      abrir(undefined, true);

      expect(
        screen.getByRole("checkbox", { name: "Definir como endereço principal" }),
      ).toBeChecked();
    });

    it("do segundo em diante vem desmarcado, e marcar manda principal: true", async () => {
      abrir();
      const caixa = screen.getByRole("checkbox", { name: "Definir como endereço principal" });
      expect(caixa).not.toBeChecked();
      await userEvent.click(caixa);
      await userEvent.type(screen.getByLabelText("CEP"), "57035000");
      await userEvent.type(screen.getByLabelText("Número"), "100");

      await userEvent.click(screen.getByRole("button", { name: "Salvar endereço" }));

      await waitFor(() => expect(salvar).toHaveBeenCalled());
      expect(salvar.mock.calls[0]?.[1]).toEqual({ principal: true });
    });

    it("editando o que já é principal, vem marcada e não pode ser desmarcada", () => {
      abrir({ ...existente, padrao: true });

      const caixa = screen.getByRole("checkbox", { name: "Definir como endereço principal" });
      expect(caixa).toBeChecked();
      expect(caixa).toBeDisabled();
    });

    it("editando outro endereço, vem desmarcada", () => {
      abrir(existente);

      expect(
        screen.getByRole("checkbox", { name: "Definir como endereço principal" }),
      ).not.toBeChecked();
    });

    it("explica o efeito", () => {
      abrir();

      expect(screen.getByText("Este será o seu endereço padrão de entrega.")).toBeInTheDocument();
    });
  });

  it("erro ao salvar mostra a mensagem e mantém o que foi digitado", async () => {
    salvar.mockResolvedValue({
      tipo: "erro",
      mensagem: "Não encontramos este endereço. Confira a rua, o número e o CEP.",
    });
    abrir();
    await userEvent.type(screen.getByLabelText("CEP"), "57035000");
    await userEvent.type(screen.getByLabelText("Número"), "100");

    await userEvent.click(screen.getByRole("button", { name: "Salvar endereço" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não encontramos este endereço.");
    expect(screen.getByLabelText("Número")).toHaveValue("100");
    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("na edição vem preenchido e 'Cancelar' fecha sem salvar", async () => {
    abrir({
      id: "e1",
      apelido: "Casa",
      cep: "57035000",
      rua: "Rua A",
      numero: "5",
      bairro: "Farol",
      cidade: "Maceió",
      uf: "AL",
      padrao: true,
      foraDaArea: false,
    });

    expect(screen.getByLabelText("CEP")).toHaveValue("57035-000");
    expect(screen.getByLabelText("Rua")).toHaveValue("Rua A");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(aoCancelar).toHaveBeenCalled();
    expect(salvar).not.toHaveBeenCalled();
  });

  it("a busca do CEP não sobrescreve o que o cliente já digitou", async () => {
    abrir();
    await userEvent.type(screen.getByLabelText("Rua"), "Rua que eu digitei");

    await userEvent.type(screen.getByLabelText("CEP"), "57035000");

    await waitFor(() => expect(screen.getByLabelText("Bairro")).toHaveValue("Farol"));
    expect(screen.getByLabelText("Rua")).toHaveValue("Rua que eu digitei");
    expect(screen.getByLabelText("Cidade")).toHaveValue("Maceió");
  });

  it("o botão 'Buscar CEP' busca o CEP completo e avisa quando falta dígito", async () => {
    abrir();
    await userEvent.type(screen.getByLabelText("CEP"), "5703");

    await userEvent.click(screen.getByRole("button", { name: "Buscar CEP" }));
    expect(screen.getByText("Informe o CEP com 8 dígitos.")).toBeInTheDocument();
    expect(buscarCep).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText("CEP"), "5000");
    buscarCep.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Buscar CEP" }));

    expect(buscarCep).toHaveBeenCalledWith("57035-000");
  });

  it("CEP encontrado mostra o aviso 'Endereço encontrado!' e ele some ao mudar o CEP", async () => {
    abrir();

    await userEvent.type(screen.getByLabelText("CEP"), "57035000");

    const aviso = await screen.findByRole("status");
    expect(aviso).toHaveTextContent("Endereço encontrado!");
    expect(aviso).toHaveTextContent("Preencha os demais campos.");
    await userEvent.type(screen.getByLabelText("CEP"), "{backspace}");
    expect(screen.queryByText("Endereço encontrado!")).not.toBeInTheDocument();
  });

  it("CEP não encontrado não mostra o aviso de endereço encontrado", async () => {
    buscarCep.mockResolvedValue({ tipo: "nao-encontrado" });
    abrir();

    await userEvent.type(screen.getByLabelText("CEP"), "57999999");

    expect(await screen.findByText("CEP não encontrado.")).toBeInTheDocument();
    expect(screen.queryByText("Endereço encontrado!")).not.toBeInTheDocument();
  });

  it("'Buscar CEP' tem a lupa e os campos obrigatórios têm asterisco", () => {
    const { container } = abrir();

    const buscar = screen.getByRole("button", { name: "Buscar CEP" });
    expect(buscar.querySelector("svg")).not.toBeNull();
    expect(screen.getByLabelText("Rua")).toBeRequired();
    expect(screen.getByLabelText("Complemento (opcional)")).not.toBeRequired();
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
  });

  it("Cancelar vem antes de Salvar endereço, lado a lado", () => {
    abrir();

    const cancelar = screen.getByRole("button", { name: "Cancelar" });
    const salvarBotao = screen.getByRole("button", { name: "Salvar endereço" });

    expect(
      cancelar.compareDocumentPosition(salvarBotao) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(cancelar.parentElement).toBe(salvarBotao.parentElement);
  });
});
