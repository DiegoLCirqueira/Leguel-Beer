"use client";

import { enderecoFormSchema, type EnderecoResposta } from "@leguele/shared";
import {
  Building2,
  Check,
  CircleCheck,
  Hash,
  Home,
  MapPin,
  Navigation,
  Search,
  Tag,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import type { ResultadoDoSalvar } from "@/app/(loja)/conta/enderecos/actions";
import { Button, Campo, Checkbox } from "@/components/ui";
import type { ResultadoDoCep } from "@/lib/enderecos/cep";

export type FormularioProps = {
  buscarCep: (cep: string) => Promise<ResultadoDoCep>;
  salvar: (entrada: unknown, opcoes: { principal: boolean }) => Promise<ResultadoDoSalvar>;
  /** Recebe o que a lista deve avisar: fora da área, ou salvo sem ter virado o principal. */
  aoSalvar: (resultado: { foraDaArea: boolean; principalFalhou: boolean }) => void;
  aoCancelar: () => void;
  /** Endereço em edição; sem ele, o formulário é de um endereço novo. */
  inicial?: EnderecoResposta;
  /** O primeiro endereço da conta: a caixa "Definir como endereço principal" já vem marcada. */
  primeiro?: boolean;
};

type Valores = {
  apelido: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
};

const AVISOS_DO_CEP: Record<Exclude<ResultadoDoCep["tipo"], "ok" | "invalido">, string> = {
  "nao-encontrado": "CEP não encontrado.",
  "fora-de-alagoas": "Por enquanto só entregamos em Alagoas.",
  indisponivel: "Não foi possível buscar o CEP agora.",
};

/** "57035000" vira "57035-000": o que não é dígito sai e passa de 8 dígitos é cortado. */
function mascararCep(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 8);
  return digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos;
}

const valoresIniciais = (inicial?: EnderecoResposta): Valores => ({
  // Endereço novo já vem como "Casa"; em edição vale o que está guardado (pode estar vazio).
  apelido: inicial ? (inicial.apelido ?? "") : "Casa",
  cep: inicial ? mascararCep(inicial.cep) : "",
  rua: inicial?.rua ?? "",
  numero: inicial?.numero ?? "",
  complemento: inicial?.complemento ?? "",
  bairro: inicial?.bairro ?? "",
  cidade: inicial?.cidade ?? "",
});

/** Mensagem de cada campo, na ordem dos problemas (a primeira de cada campo vale). */
function errosPorCampo(problemas: { path: PropertyKey[]; message: string }[]) {
  const erros: Record<string, string> = {};
  for (const problema of problemas) {
    const campo = String(problema.path[0] ?? "");
    if (campo && !(campo in erros)) erros[campo] = problema.message;
  }
  return erros;
}

/** Formulário de endereço (tela 20): o CEP completo preenche rua, bairro e cidade; o resto é à mão. */
export function FormularioDeEndereco({
  buscarCep,
  salvar,
  aoSalvar,
  aoCancelar,
  inicial,
  primeiro = false,
}: FormularioProps) {
  const jaPrincipal = inicial?.padrao === true;
  const [principal, setPrincipal] = useState(jaPrincipal || primeiro);
  const [valores, setValores] = useState<Valores>(() => valoresIniciais(inicial));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [avisoDoCep, setAvisoDoCep] = useState<string | undefined>();
  const [erroGeral, setErroGeral] = useState<string | undefined>();
  const [buscando, setBuscando] = useState(false);
  const [cepEncontrado, setCepEncontrado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  // O CEP da busca mais recente: resposta de um CEP já trocado é descartada.
  const cepDaBusca = useRef("");

  // Campos de endereço que o cliente digitou: a resposta do CEP não os sobrescreve.
  const digitados = useRef(new Set<string>());

  const mudar = (campo: keyof Valores, valor: string) =>
    setValores((atual) => ({ ...atual, [campo]: valor }));
  const digitar = (campo: "rua" | "bairro" | "cidade", valor: string) => {
    if (valor) digitados.current.add(campo);
    else digitados.current.delete(campo);
    mudar(campo, valor);
  };

  async function procurar(cep: string) {
    cepDaBusca.current = cep;
    setBuscando(true);
    setAvisoDoCep(undefined);
    setCepEncontrado(false);
    let resultado: ResultadoDoCep;
    try {
      resultado = await buscarCep(cep);
    } catch {
      resultado = { tipo: "indisponivel" };
    }
    if (cepDaBusca.current !== cep) return;
    setBuscando(false);
    if (resultado.tipo === "ok") {
      setCepEncontrado(true);
      setValores((atual) => ({
        ...atual,
        rua: digitados.current.has("rua") ? atual.rua : resultado.rua,
        bairro: digitados.current.has("bairro") ? atual.bairro : resultado.bairro,
        cidade: digitados.current.has("cidade") ? atual.cidade : resultado.cidade,
      }));
      setErros((atual) => ({ ...atual, cep: "", rua: "", bairro: "", cidade: "" }));
      document.getElementById("numero")?.focus();
    } else if (resultado.tipo !== "invalido") {
      setAvisoDoCep(AVISOS_DO_CEP[resultado.tipo]);
    }
  }

  function buscarPeloBotao() {
    if (valores.cep.length === 9) void procurar(valores.cep);
    else setErros((atual) => ({ ...atual, cep: "Informe o CEP com 8 dígitos." }));
  }

  function mudarCep(digitado: string) {
    const cep = mascararCep(digitado);
    mudar("cep", cep);
    setErros((atual) => ({ ...atual, cep: "" }));
    setAvisoDoCep(undefined);
    setCepEncontrado(false);
    if (cep.length === 9) void procurar(cep);
    else {
      cepDaBusca.current = "";
      setBuscando(false);
    }
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErroGeral(undefined);
    const entrada = { ...valores, uf: "AL" };
    const validacao = enderecoFormSchema.safeParse(entrada);
    if (!validacao.success) {
      const novos = errosPorCampo(validacao.error.issues);
      setErros(novos);
      document.getElementById(Object.keys(novos)[0] ?? "")?.focus();
      return;
    }
    setErros({});
    setEnviando(true);
    try {
      const resultado = await salvar(entrada, { principal });
      if (resultado.tipo === "ok") {
        aoSalvar({
          foraDaArea: resultado.foraDaArea,
          principalFalhou: resultado.principalFalhou === true,
        });
      } else if (resultado.tipo === "invalido") setErros(resultado.erros);
      else if (resultado.tipo === "sem-sessao") {
        setErroGeral("Sua sessão acabou. Entre de novo para continuar.");
      } else setErroGeral(resultado.mensagem);
    } catch {
      setErroGeral("Não foi possível salvar agora. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form method="post" onSubmit={enviar} noValidate className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Campo
              id="cep"
              name="cep"
              rotulo="CEP"
              rotuloAcima
              obrigatorio
              icone={MapPin}
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="00000-000"
              value={valores.cep}
              onChange={(e) => mudarCep(e.target.value)}
              erro={erros.cep}
            />
          </div>
          <Button
            type="button"
            className="min-h-12 w-auto shrink-0 gap-2 px-4"
            disabled={buscando}
            iconLeft={<Search aria-hidden="true" className="size-5" />}
            onClick={buscarPeloBotao}
          >
            Buscar CEP
          </Button>
        </div>
        {buscando ? (
          <p role="status" className="px-2 text-sm text-texto-suave">
            Buscando o CEP...
          </p>
        ) : avisoDoCep ? (
          <p role="status" className="px-2 text-sm text-erro">
            {avisoDoCep}
          </p>
        ) : cepEncontrado ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded-2xl border border-primaria/60 bg-primaria/10 px-4 py-3"
          >
            <CircleCheck aria-hidden="true" className="size-8 shrink-0 text-primaria" />
            <div className="flex flex-col">
              <p className="font-bold text-primaria">Endereço encontrado!</p>
              <p className="text-sm text-texto">Preencha os demais campos.</p>
            </div>
          </div>
        ) : null}
      </div>
      <Campo
        id="rua"
        name="rua"
        rotulo="Rua"
        rotuloAcima
        obrigatorio
        icone={Navigation}
        autoComplete="address-line1"
        maxLength={120}
        value={valores.rua}
        onChange={(e) => digitar("rua", e.target.value)}
        erro={erros.rua}
      />
      <div className="grid grid-cols-2 gap-3">
        <Campo
          id="numero"
          name="numero"
          rotulo="Número"
          rotuloAcima
          obrigatorio
          icone={Hash}
          maxLength={10}
          value={valores.numero}
          onChange={(e) => mudar("numero", e.target.value)}
          erro={erros.numero}
        />
        <Campo
          id="complemento"
          name="complemento"
          rotulo="Complemento (opcional)"
          rotuloAcima
          icone={Building2}
          autoComplete="address-line2"
          placeholder="Ex.: Apto 101, Bloco A"
          maxLength={60}
          value={valores.complemento}
          onChange={(e) => mudar("complemento", e.target.value)}
          erro={erros.complemento}
        />
      </div>
      <Campo
        id="bairro"
        name="bairro"
        rotulo="Bairro"
        rotuloAcima
        obrigatorio
        icone={MapPin}
        maxLength={80}
        value={valores.bairro}
        onChange={(e) => digitar("bairro", e.target.value)}
        erro={erros.bairro}
      />
      <div className="grid grid-cols-[1fr_6rem] gap-3">
        <Campo
          id="cidade"
          name="cidade"
          rotulo="Cidade"
          rotuloAcima
          obrigatorio
          icone={Building2}
          autoComplete="address-level2"
          maxLength={80}
          value={valores.cidade}
          onChange={(e) => digitar("cidade", e.target.value)}
          erro={erros.cidade}
        />
        <Campo
          id="uf"
          name="uf"
          rotulo="UF"
          rotuloAcima
          obrigatorio
          icone={Home}
          value="AL"
          readOnly
        />
      </div>
      <Campo
        id="apelido"
        name="apelido"
        rotulo="Apelido do endereço"
        rotuloAcima
        icone={Tag}
        placeholder="Casa, Trabalho..."
        maxLength={30}
        list="sugestoes-de-apelido"
        autoComplete="off"
        value={valores.apelido}
        onChange={(e) => mudar("apelido", e.target.value)}
        erro={erros.apelido}
      />
      <datalist id="sugestoes-de-apelido">
        <option value="Casa" />
        <option value="Trabalho" />
      </datalist>
      <div className="flex items-start gap-3 px-1">
        <Checkbox
          id="principal"
          checked={principal}
          disabled={jaPrincipal}
          aria-describedby="principal-apoio"
          onChange={(e) => setPrincipal(e.target.checked)}
        />
        <div className="flex flex-col">
          <label htmlFor="principal" className="font-semibold">
            Definir como endereço principal
          </label>
          <span id="principal-apoio" className="text-sm text-texto-suave">
            Este será o seu endereço padrão de entrega.
          </span>
        </div>
      </div>
      {erroGeral ? (
        <p role="alert" className="px-2 text-sm text-erro">
          {erroGeral}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" disabled={enviando} onClick={aoCancelar}>
          Cancelar
        </Button>
        <Button
          type="submit"
          loading={enviando}
          disabled={enviando}
          iconLeft={<Check aria-hidden="true" className="size-5" />}
        >
          Salvar endereço
        </Button>
      </div>
    </form>
  );
}
