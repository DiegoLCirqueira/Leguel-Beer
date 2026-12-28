"use client";

import { criarCervejaSchema, editarCervejaSchema, type CervejaDoAdmin } from "@leguele/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  cloneElement,
  isValidElement,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { criarCervejaAction, editarCervejaAction } from "@/app/admin/cervejas/actions";
import { Button } from "@/components/ui";
import { centavosParaCampo, reaisParaCentavos } from "@/lib/admin/reais";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";

type Categoria = { slug: string; nome: string };

const CAMPO =
  "min-h-11 w-full rounded-xl border-2 border-borda bg-fundo/60 px-3 text-texto outline-none focus-visible:border-primaria";

const MENSAGEM_POR_CAMPO: Record<string, string> = {
  nome: "Informe o nome.",
  categoriaSlug: "Escolha a categoria.",
  estilo: "Informe o estilo.",
  precoCentavos: "Informe um preço maior que zero.",
};

function Linha({
  id,
  rotulo,
  erro,
  children,
}: {
  id: string;
  rotulo: string;
  erro: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {rotulo}
      </label>
      {erro && isValidElement<Record<string, unknown>>(children)
        ? cloneElement(children, { "aria-invalid": true, "aria-describedby": `${id}-erro` })
        : children}
      {erro ? (
        <p id={`${id}-erro`} className="text-sm text-erro">
          {erro}
        </p>
      ) : null}
    </div>
  );
}

/** Campos na ordem da tela (campo do contrato, id do controle): o foco vai ao primeiro com erro. */
const ORDEM_DOS_CAMPOS: ReadonlyArray<readonly [string, string]> = [
  ["nome", "c-nome"],
  ["categoriaSlug", "c-categoria"],
  ["estilo", "c-estilo"],
  ["descricao", "c-descricao"],
  ["notasDeSabor", "c-notas"],
  ["ingredientes", "c-ingredientes"],
  ["harmonizacao", "c-harmonizacao"],
  ["precoCentavos", "c-preco"],
  ["precoAnteriorCentavos", "c-anterior"],
  ["volumeMl", "c-volume"],
  ["teorAlcoolico", "c-teor"],
  ["ibu", "c-ibu"],
  ["estoqueMinimo", "c-minimo"],
  ["estoqueInicial", "c-inicial"],
];

/** Texto da falha ao salvar: a recusa da API, o limite de escritas ou o aviso genérico. */
function mensagemDaFalha(r: { tipo: string; mensagem?: string }): string {
  if (r.tipo === "recusado" && r.mensagem) return r.mensagem;
  if (r.tipo === "limite") return MENSAGEM_DE_LIMITE;
  return "Não foi possível salvar. Tente de novo.";
}

/** Cadastro e edição de cerveja. Preço em reais, teor com vírgula; a API confere o resto. */
export function FormularioDeCerveja({
  categorias,
  categoriasIndisponiveis = false,
  tentarDeNovoHref,
  cerveja,
}: {
  categorias: Categoria[];
  /** GET /admin/categorias falhou: o seletor avisa e oferece tentar de novo. */
  categoriasIndisponiveis?: boolean;
  tentarDeNovoHref?: string;
  cerveja?: CervejaDoAdmin;
}) {
  const roteador = useRouter();
  const editando = cerveja !== undefined;
  const [nome, setNome] = useState(cerveja?.nome ?? "");
  const [categoriaSlug, setCategoriaSlug] = useState(cerveja?.categoria.slug ?? "");
  const [estilo, setEstilo] = useState(cerveja?.estilo ?? "");
  const [descricao, setDescricao] = useState(cerveja?.descricao ?? "");
  const [notas, setNotas] = useState(cerveja?.notasDeSabor ?? "");
  const [ingredientes, setIngredientes] = useState(cerveja?.ingredientes ?? "");
  const [harmonizacao, setHarmonizacao] = useState(cerveja?.harmonizacao ?? "");
  const [preco, setPreco] = useState(cerveja ? centavosParaCampo(cerveja.precoCentavos) : "");
  const [precoAnterior, setPrecoAnterior] = useState(
    cerveja?.precoAnteriorCentavos ? centavosParaCampo(cerveja.precoAnteriorCentavos) : "",
  );
  const [volume, setVolume] = useState(cerveja ? String(cerveja.volumeMl) : "");
  const [teor, setTeor] = useState(cerveja ? String(cerveja.teorAlcoolico).replace(".", ",") : "");
  const [ibu, setIbu] = useState(cerveja ? String(cerveja.ibu) : "");
  const [estoqueInicial, setEstoqueInicial] = useState("");
  const [estoqueMinimo, setEstoqueMinimo] = useState(String(cerveja?.estoqueMinimo ?? 6));
  const [destaque, setDestaque] = useState(cerveja?.destaque ?? false);
  const [ativa, setAtiva] = useState(cerveja?.ativa ?? true);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [recusa, setRecusa] = useState("");
  const [enviando, setEnviando] = useState(false);
  // Trava síncrona: dois envios no mesmo tick leem o estado antigo, então só o ref os barra.
  const emEnvio = useRef(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (emEnvio.current) return;
    setRecusa("");
    const novosErros: Record<string, string> = {};
    const inteiro = (texto: string) => (texto.trim() === "" ? undefined : Number(texto.trim()));
    const anterior = precoAnterior.trim() === "" ? undefined : reaisParaCentavos(precoAnterior);
    if (precoAnterior.trim() !== "" && anterior === undefined) {
      novosErros.precoAnteriorCentavos = "Preço inválido.";
    }
    const bruto = {
      nome,
      categoriaSlug,
      estilo,
      ...(descricao.trim() ? { descricao } : {}),
      ...(notas.trim() ? { notasDeSabor: notas } : {}),
      // Vão mesmo vazios: na edição a API mantém o campo ausente e só limpa com vazio ou null.
      ingredientes,
      harmonizacao,
      precoCentavos: reaisParaCentavos(preco),
      ...(anterior !== undefined ? { precoAnteriorCentavos: anterior } : {}),
      volumeMl: inteiro(volume),
      teorAlcoolico: teor.trim() === "" ? undefined : Number(teor.trim().replace(",", ".")),
      ibu: inteiro(ibu),
      ...(editando ? {} : { estoqueInicial: inteiro(estoqueInicial) }),
      estoqueMinimo: inteiro(estoqueMinimo),
      destaque,
      ativa,
    };
    const lido = (editando ? editarCervejaSchema : criarCervejaSchema).safeParse(bruto);
    if (!lido.success) {
      for (const problema of lido.error.issues) {
        const campo = String(problema.path[0] ?? "");
        if (novosErros[campo]) continue;
        novosErros[campo] =
          MENSAGEM_POR_CAMPO[campo] ??
          (campo === "precoAnteriorCentavos" && /preço anterior/i.test(problema.message)
            ? problema.message
            : "Confira este campo.");
      }
    }
    setErros(novosErros);
    if (!lido.success || Object.keys(novosErros).length > 0) {
      const primeiro = ORDEM_DOS_CAMPOS.find(([campo]) => novosErros[campo]);
      if (primeiro) document.getElementById(primeiro[1])?.focus();
      return;
    }

    emEnvio.current = true;
    setEnviando(true);
    try {
      if (editando) {
        const r = await editarCervejaAction(cerveja.id, lido.data);
        if (r.tipo === "ok") roteador.refresh();
        else setRecusa(mensagemDaFalha(r));
      } else {
        const r = await criarCervejaAction(lido.data);
        if (r.tipo === "ok") roteador.push(`/admin/cervejas/${r.id}`);
        else setRecusa(mensagemDaFalha(r));
      }
    } catch {
      setRecusa("Não foi possível salvar. Tente de novo.");
    } finally {
      emEnvio.current = false;
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={enviar}
      noValidate
      className="flex flex-col gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-4"
    >
      <Linha id="c-nome" rotulo="Nome *" erro={erros.nome}>
        <input
          id="c-nome"
          maxLength={80}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className={CAMPO}
        />
      </Linha>
      <Linha id="c-categoria" rotulo="Categoria *" erro={erros.categoriaSlug}>
        <select
          id="c-categoria"
          value={categoriaSlug}
          onChange={(e) => setCategoriaSlug(e.target.value)}
          className={CAMPO}
        >
          <option value="">Escolha</option>
          {categorias.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.nome}
            </option>
          ))}
        </select>
        {categoriasIndisponiveis ? (
          <div className="flex flex-wrap items-center gap-x-3">
            <p role="status" className="text-sm text-texto">
              Não foi possível carregar as categorias.
            </p>
            {tentarDeNovoHref ? (
              <Link
                data-tentar-de-novo
                href={tentarDeNovoHref}
                className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
              >
                Tentar de novo
              </Link>
            ) : null}
          </div>
        ) : null}
      </Linha>
      <Linha id="c-estilo" rotulo="Estilo *" erro={erros.estilo}>
        <input
          id="c-estilo"
          maxLength={40}
          value={estilo}
          onChange={(e) => setEstilo(e.target.value)}
          className={CAMPO}
        />
      </Linha>
      <Linha id="c-descricao" rotulo="Descrição (opcional)" erro={erros.descricao}>
        <textarea
          id="c-descricao"
          maxLength={200}
          rows={3}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          className={`${CAMPO} py-2`}
        />
      </Linha>
      <Linha id="c-notas" rotulo="Notas de sabor (opcional)" erro={erros.notasDeSabor}>
        <input
          id="c-notas"
          maxLength={160}
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          className={CAMPO}
        />
      </Linha>
      <Linha id="c-ingredientes" rotulo="Ingredientes (opcional)" erro={erros.ingredientes}>
        <textarea
          id="c-ingredientes"
          maxLength={500}
          rows={3}
          value={ingredientes}
          onChange={(e) => setIngredientes(e.target.value)}
          className={`${CAMPO} py-2`}
        />
      </Linha>
      <Linha id="c-harmonizacao" rotulo="Harmonização (opcional)" erro={erros.harmonizacao}>
        <textarea
          id="c-harmonizacao"
          maxLength={500}
          rows={3}
          value={harmonizacao}
          onChange={(e) => setHarmonizacao(e.target.value)}
          className={`${CAMPO} py-2`}
        />
      </Linha>
      <Linha id="c-preco" rotulo="Preço (R$) *" erro={erros.precoCentavos}>
        <input
          id="c-preco"
          inputMode="decimal"
          value={preco}
          onChange={(e) => setPreco(e.target.value)}
          className={CAMPO}
        />
      </Linha>
      <Linha
        id="c-anterior"
        rotulo="Preço anterior (R$, opcional)"
        erro={erros.precoAnteriorCentavos}
      >
        <input
          id="c-anterior"
          inputMode="decimal"
          value={precoAnterior}
          onChange={(e) => setPrecoAnterior(e.target.value)}
          className={CAMPO}
        />
      </Linha>
      <div className="grid grid-cols-2 gap-3">
        <Linha id="c-volume" rotulo="Volume (ml) *" erro={erros.volumeMl}>
          <input
            id="c-volume"
            inputMode="numeric"
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
            className={CAMPO}
          />
        </Linha>
        <Linha id="c-teor" rotulo="Teor alcoólico (%) *" erro={erros.teorAlcoolico}>
          <input
            id="c-teor"
            inputMode="decimal"
            value={teor}
            onChange={(e) => setTeor(e.target.value)}
            className={CAMPO}
          />
        </Linha>
        <Linha id="c-ibu" rotulo="IBU *" erro={erros.ibu}>
          <input
            id="c-ibu"
            inputMode="numeric"
            value={ibu}
            onChange={(e) => setIbu(e.target.value)}
            className={CAMPO}
          />
        </Linha>
        <Linha id="c-minimo" rotulo="Estoque mínimo" erro={erros.estoqueMinimo}>
          <input
            id="c-minimo"
            inputMode="numeric"
            value={estoqueMinimo}
            onChange={(e) => setEstoqueMinimo(e.target.value)}
            className={CAMPO}
          />
        </Linha>
      </div>
      {editando ? null : (
        <Linha id="c-inicial" rotulo="Estoque inicial *" erro={erros.estoqueInicial}>
          <input
            id="c-inicial"
            inputMode="numeric"
            value={estoqueInicial}
            onChange={(e) => setEstoqueInicial(e.target.value)}
            className={CAMPO}
          />
        </Linha>
      )}
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={destaque}
          onChange={(e) => setDestaque(e.target.checked)}
          className="size-5 accent-primaria"
        />
        Destaque na home
      </label>
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={ativa}
          onChange={(e) => setAtiva(e.target.checked)}
          className="size-5 accent-primaria"
        />
        Disponível no catálogo
      </label>
      {recusa ? (
        <p role="alert" className="text-sm text-erro">
          {recusa}
        </p>
      ) : null}
      <Button type="submit" loading={enviando}>
        Salvar produto
      </Button>
    </form>
  );
}
