"use client";

import {
  criarCategoriaSchema,
  editarCategoriaSchema,
  type CategoriaDoAdmin,
} from "@leguele/shared";
import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  apagarCategoriaAction,
  criarCategoriaAction,
  editarCategoriaAction,
} from "@/app/admin/categorias/actions";
import { Button } from "@/components/ui";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";

const CAMPO =
  "min-h-11 w-full rounded-xl border-2 border-borda bg-fundo/60 px-3 text-texto outline-none focus-visible:border-primaria";
const BOTAO_DE_TEXTO =
  "inline-flex min-h-11 items-center gap-1 rounded-full px-2 font-semibold text-primaria underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria disabled:no-underline disabled:opacity-50";
const FALHA = "Não foi possível salvar. Tente de novo.";
const MENSAGEM_DA_ORDEM = "Informe uma ordem de 0 a 999.";

const cervejas = (n: number) => `${n} ${n === 1 ? "cerveja" : "cervejas"}`;

/** "" é "sem ordem" (undefined); número inteiro vira número; o resto vira NaN e o schema recusa. */
function lerOrdem(texto: string): number | undefined {
  const t = texto.trim();
  if (t === "") return undefined;
  return /^\d+$/.test(t) ? Number(t) : Number.NaN;
}

type Falha = { tipo: string; mensagem?: string };

/** O texto de uma falha que não é de campo: o 429 tem a mensagem da casa, o resto é genérico. */
const IR_ENTRAR = "/entrar?retorno=%2Fadmin%2Fcategorias";

const textoDaFalha = (r: Falha) => (r.tipo === "limite" ? MENSAGEM_DE_LIMITE : FALHA);

function MensagemDoCampo({ id, texto }: { id: string; texto?: string }) {
  return texto ? (
    <p id={id} className="text-sm text-erro">
      {texto}
    </p>
  ) : null;
}

/** Categorias do catálogo: lista com ordem e totais, nova categoria, editar nome e ordem, apagar vazia. */
export function CategoriasDoAdmin({ categorias }: { categorias: CategoriaDoAdmin[] }) {
  const roteador = useRouter();
  const [nome, setNome] = useState("");
  const [ordem, setOrdem] = useState("");
  const [erros, setErros] = useState<{ nome?: string; ordem?: string }>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const emEnvio = useRef(false);

  const [editando, setEditando] = useState<string | null>(null);
  const [valores, setValores] = useState({ nome: "", ordem: "" });
  const [errosDaEdicao, setErrosDaEdicao] = useState<{ nome?: string; ordem?: string }>({});
  const [confirmando, setConfirmando] = useState<string | null>(null);

  // Foco depois da renderização (o campo ou botão pode ter acabado de aparecer); o objeto novo a cada pedido
  // faz o foco repetir mesmo quando o alvo é o mesmo.
  const [foco, setFoco] = useState<{ id: string } | null>(null);
  const focar = (id: string) => setFoco({ id });
  useEffect(() => {
    if (foco) document.getElementById(foco.id)?.focus();
  }, [foco]);

  async function criar(evento: FormEvent) {
    evento.preventDefault();
    if (emEnvio.current) return;
    setAviso(null);
    setErroGeral(null);
    const entrada = { nome, ...(ordem.trim() === "" ? {} : { ordem: lerOrdem(ordem) }) };
    const lido = criarCategoriaSchema.safeParse(entrada);
    if (!lido.success) {
      const novos: { nome?: string; ordem?: string } = {};
      for (const problema of lido.error.issues) {
        const campo = problema.path[0];
        if (campo === "nome") novos.nome ??= problema.message;
        if (campo === "ordem") novos.ordem ??= MENSAGEM_DA_ORDEM;
      }
      setErros(novos);
      focar(novos.nome ? "nova-categoria-nome" : "nova-categoria-ordem");
      return;
    }
    setErros({});
    emEnvio.current = true;
    setEnviando(true);
    try {
      const r = await criarCategoriaAction(lido.data);
      if (r.tipo === "ok") {
        setNome("");
        setOrdem("");
        setAviso("Categoria criada.");
        roteador.refresh();
      } else if (r.tipo === "recusado") {
        setErros({ nome: r.mensagem });
        focar("nova-categoria-nome");
      } else {
        tratarFalha(r);
      }
    } catch {
      setErroGeral(FALHA);
    } finally {
      emEnvio.current = false;
      setEnviando(false);
    }
  }

  /** 401 no meio da sessão leva a entrar; 404 avisa e recarrega; o resto é texto geral. */
  function tratarFalha(r: Falha) {
    if (r.tipo === "sem-sessao") {
      roteador.push(IR_ENTRAR);
    } else if (r.tipo === "nao-encontrada") {
      setErroGeral("Esta categoria não existe mais.");
      roteador.refresh();
    } else {
      setErroGeral(textoDaFalha(r));
    }
  }

  function abrirEdicao(c: CategoriaDoAdmin) {
    setConfirmando(null);
    setErroGeral(null);
    setErrosDaEdicao({});
    setValores({ nome: c.nome, ordem: String(c.ordem) });
    setEditando(c.id);
    focar(`edit-nome-${c.id}`);
  }

  function fecharEdicao(c: CategoriaDoAdmin) {
    setEditando(null);
    setErrosDaEdicao({});
    focar(`editar-${c.id}`);
  }

  async function salvar(c: CategoriaDoAdmin) {
    if (emEnvio.current) return;
    setErroGeral(null);
    const mudou: { nome?: string; ordem?: number } = {};
    if (valores.nome !== c.nome) mudou.nome = valores.nome;
    const nova = lerOrdem(valores.ordem);
    if (nova === undefined || Number.isNaN(nova) || nova !== c.ordem) {
      mudou.ordem = nova ?? Number.NaN;
    }
    if (mudou.nome === undefined && mudou.ordem === undefined) {
      fecharEdicao(c);
      return;
    }
    const lido = editarCategoriaSchema.safeParse(mudou);
    if (!lido.success) {
      const novos: { nome?: string; ordem?: string } = {};
      for (const problema of lido.error.issues) {
        const campo = problema.path[0];
        if (campo === "nome") novos.nome ??= problema.message;
        if (campo === "ordem") novos.ordem ??= MENSAGEM_DA_ORDEM;
      }
      setErrosDaEdicao(novos);
      focar(novos.nome ? `edit-nome-${c.id}` : `edit-ordem-${c.id}`);
      return;
    }
    setErrosDaEdicao({});
    emEnvio.current = true;
    setEnviando(true);
    try {
      const r = await editarCategoriaAction(c.id, lido.data);
      if (r.tipo === "ok") {
        setEditando(null);
        focar(`editar-${c.id}`);
        roteador.refresh();
      } else if (r.tipo === "recusado") {
        setErrosDaEdicao({ nome: r.mensagem });
        focar(`edit-nome-${c.id}`);
      } else {
        tratarFalha(r);
      }
    } catch {
      setErroGeral(FALHA);
    } finally {
      emEnvio.current = false;
      setEnviando(false);
    }
  }

  async function apagar(c: CategoriaDoAdmin) {
    if (emEnvio.current) return;
    setErroGeral(null);
    emEnvio.current = true;
    setEnviando(true);
    try {
      const r = await apagarCategoriaAction(c.id);
      if (r.tipo === "ok") {
        setConfirmando(null);
        roteador.refresh();
        focar("titulo-categorias");
      } else if (r.tipo === "recusado") {
        // A categoria pode ter ganhado cerveja desde que a lista foi carregada.
        setErroGeral(r.mensagem);
        roteador.refresh();
      } else {
        tratarFalha(r);
      }
    } catch {
      setErroGeral(FALHA);
    } finally {
      emEnvio.current = false;
      setEnviando(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={criar}
        noValidate
        className="flex flex-col gap-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-4"
      >
        <h2 className="text-lg font-bold">Nova categoria</h2>
        <div className="flex flex-col gap-1">
          <label htmlFor="nova-categoria-nome" className="text-sm font-semibold">
            Nome da nova categoria
          </label>
          <input
            id="nova-categoria-nome"
            autoComplete="off"
            value={nome}
            onChange={(e) => {
              setNome(e.target.value);
              setAviso(null);
            }}
            aria-invalid={erros.nome ? true : undefined}
            aria-describedby={erros.nome ? "nova-categoria-nome-erro" : undefined}
            className={CAMPO}
          />
          <MensagemDoCampo id="nova-categoria-nome-erro" texto={erros.nome} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="nova-categoria-ordem" className="text-sm font-semibold">
            Ordem (opcional)
          </label>
          <input
            id="nova-categoria-ordem"
            inputMode="numeric"
            autoComplete="off"
            value={ordem}
            onChange={(e) => setOrdem(e.target.value)}
            aria-invalid={erros.ordem ? true : undefined}
            aria-describedby={erros.ordem ? "nova-categoria-ordem-erro" : undefined}
            className={CAMPO}
          />
          <MensagemDoCampo id="nova-categoria-ordem-erro" texto={erros.ordem} />
        </div>
        <Button type="submit" variant="primary" loading={enviando}>
          Criar categoria
        </Button>
        <p role="status" className="text-sm text-texto-suave">
          {aviso}
        </p>
      </form>

      {erroGeral ? (
        <p role="alert" className="text-center">
          {erroGeral}
        </p>
      ) : null}

      <section aria-labelledby="titulo-categorias" className="flex flex-col gap-2">
        <h2 id="titulo-categorias" tabIndex={-1} className="text-lg font-bold">
          Categorias
        </h2>
        {categorias.length === 0 ? (
          <p className="text-texto-suave">Nenhuma categoria ainda.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {categorias.map((c) => {
              const motivo = `motivo-${c.id}`;
              return (
                <li
                  key={c.id}
                  aria-labelledby={`nome-${c.id}`}
                  className="flex flex-col gap-2 rounded-xl border border-primaria/50 px-3 py-2"
                >
                  {editando === c.id ? (
                    <div className="flex flex-col gap-2">
                      <span id={`nome-${c.id}`} className="sr-only">
                        {c.nome}
                      </span>
                      <div className="flex flex-col gap-1">
                        <label htmlFor={`edit-nome-${c.id}`} className="text-sm font-semibold">
                          {`Nome de ${c.nome}`}
                        </label>
                        <input
                          id={`edit-nome-${c.id}`}
                          autoComplete="off"
                          value={valores.nome}
                          onChange={(e) => setValores({ ...valores, nome: e.target.value })}
                          aria-invalid={errosDaEdicao.nome ? true : undefined}
                          aria-describedby={
                            errosDaEdicao.nome ? `edit-nome-${c.id}-erro` : undefined
                          }
                          className={CAMPO}
                        />
                        <MensagemDoCampo id={`edit-nome-${c.id}-erro`} texto={errosDaEdicao.nome} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor={`edit-ordem-${c.id}`} className="text-sm font-semibold">
                          {`Ordem de ${c.nome}`}
                        </label>
                        <input
                          id={`edit-ordem-${c.id}`}
                          inputMode="numeric"
                          autoComplete="off"
                          value={valores.ordem}
                          onChange={(e) => setValores({ ...valores, ordem: e.target.value })}
                          aria-invalid={errosDaEdicao.ordem ? true : undefined}
                          aria-describedby={
                            errosDaEdicao.ordem ? `edit-ordem-${c.id}-erro` : undefined
                          }
                          className={CAMPO}
                        />
                        <MensagemDoCampo
                          id={`edit-ordem-${c.id}-erro`}
                          texto={errosDaEdicao.ordem}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="primary"
                          loading={enviando}
                          onClick={() => salvar(c)}
                          aria-label={`Salvar ${c.nome}`}
                        >
                          Salvar
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => fecharEdicao(c)}
                          aria-label={`Cancelar edição de ${c.nome}`}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-baseline justify-between gap-3">
                        <span id={`nome-${c.id}`} className="font-semibold">
                          {c.nome}
                        </span>
                        <span className="text-sm text-texto-suave">{`Ordem ${c.ordem}`}</span>
                      </div>
                      <p className="text-sm text-texto-suave">
                        {c.totalDeCervejas > 0
                          ? `${cervejas(c.totalDeCervejas)} (${c.cervejasAtivas} ${c.cervejasAtivas === 1 ? "ativa" : "ativas"})`
                          : cervejas(0)}
                      </p>
                      {confirmando === c.id ? (
                        <div className="flex flex-col gap-2">
                          <p>{`Apagar a categoria ${c.nome}?`}</p>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="primary"
                              loading={enviando}
                              onClick={() => apagar(c)}
                              aria-label={`Confirmar: apagar ${c.nome}`}
                            >
                              Apagar
                            </Button>
                            <Button
                              type="button"
                              id={`manter-${c.id}`}
                              variant="outline"
                              onClick={() => {
                                setConfirmando(null);
                                focar(`apagar-${c.id}`);
                              }}
                              aria-label={`Cancelar: manter ${c.nome}`}
                            >
                              Manter
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            id={`editar-${c.id}`}
                            type="button"
                            onClick={() => abrirEdicao(c)}
                            aria-label={`Editar ${c.nome}`}
                            className={BOTAO_DE_TEXTO}
                          >
                            <Pencil aria-hidden="true" className="size-4" />
                            Editar
                          </button>
                          <button
                            id={`apagar-${c.id}`}
                            type="button"
                            disabled={c.totalDeCervejas > 0}
                            aria-describedby={c.totalDeCervejas > 0 ? motivo : undefined}
                            onClick={() => {
                              setErroGeral(null);
                              setConfirmando(c.id);
                              focar(`manter-${c.id}`);
                            }}
                            aria-label={`Apagar ${c.nome}`}
                            className={BOTAO_DE_TEXTO}
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                            Apagar
                          </button>
                          {c.totalDeCervejas > 0 ? (
                            <span id={motivo} className="text-sm text-texto-suave">
                              {`Tem ${cervejas(c.totalDeCervejas)}; passe ${c.totalDeCervejas === 1 ? "a" : "todas"} para outra categoria antes.`}
                            </span>
                          ) : null}
                        </div>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
