"use client";

import type { AjusteDaGeladeira, CervejaCard } from "@leguele/shared";
import {
  createContext,
  useCallback,
  useEffect,
  useContext,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type { ContaDaGeladeira, ResultadoDaConta } from "@/lib/geladeira/conta";
import {
  CHAVE_DA_CONTA,
  CHAVE_PENDENTE,
  apagarGeladeiraLocal,
  gravarGeladeiraLocal,
  gravarMarca,
  lerGeladeiraLocal,
  lerMarca,
} from "@/lib/geladeira/armazenamento";
import { resolverAoEntrar } from "@/lib/geladeira/ao-entrar";
import {
  adicionar as adicionarOp,
  adicionarVarias as adicionarVariasOp,
  reverterAdicoes as reverterAdicoesOp,
  type AdicaoFeita,
  alterarQuantidade as alterarOp,
  desfazer as desfazerOp,
  reverterAdicao as reverterAdicaoOp,
  GELADEIRA_VAZIA,
  aplicarResposta,
  paraRequest,
  quantidadeTotal,
  remover as removerOp,
  type Desfazer,
  type EstadoDaGeladeira,
  type Resultado,
} from "@/lib/geladeira/estado";

export type GeladeiraContexto = {
  /** `false` até ler a cópia local: o contador só aparece depois, para o HTML não divergir. */
  pronta: boolean;
  estado: EstadoDaGeladeira;
  quantidadeTotal: number;
  /**
   * `true` quando a conta já respondeu a primeira vez (ou não há conta): só então a cópia local é a
   * Geladeira de verdade. Antes, uma cópia vazia pode ser só o outro aparelho ainda sem sincronizar.
   */
  resolvida: boolean;
  /** A busca da conta falhou (erro ou tempo esgotado): não se sabe o que a conta tem. */
  falhouAoBuscar: boolean;
  /** A busca falhou por 429 (limite de requisições): o aviso pede para esperar um minuto. */
  falhouPorLimite: boolean;
  /** A busca da conta está em andamento (para o "Tentar de novo" mostrar que está tentando). */
  buscando: boolean;
  /** Busca a conta outra vez depois de uma falha. */
  tentarDeNovo: () => void;
  /** Sobe a cada vez que a conta passa a ter a Geladeira mostrada (busca ou envio concluídos). */
  sincronizacoes: number;
  /** Avisos de preço e quantidade da última resposta da conta (a tela da Geladeira os mostra). */
  ajustes: AjusteDaGeladeira[];
  /** Esquece os avisos (a tela os mostra uma vez e, ao sair dela, eles somem). */
  limparAjustes: () => void;
  /** `geracao` é a da Geladeira logo depois do toque: o "Desfazer" só vale se ela não mudou. */
  adicionar: (cerveja: CervejaCard, quantidade?: number) => Resultado & { geracao: number };
  /** Soma várias de uma vez (a recompra); `geracao` e `feitos` servem ao "Desfazer" do grupo. */
  adicionarVarias: (pares: { cerveja: CervejaCard; quantidade: number }[]) => {
    feitos: AdicaoFeita[];
    geracao: number;
  };
  /** Desfaz o grupo de uma vez, só se a Geladeira não mudou de identidade desde o toque. */
  reverterAdicoes: (feitos: AdicaoFeita[], geracao: number) => void;
  alterarQuantidade: (cervejaId: string, quantidade: number) => Resultado;
  remover: (cervejaId: string) => Desfazer | null;
  desfazer: (d: Desfazer) => void;
  /** O "Desfazer" de um adicionar: reverte só aquela cerveja, e só se nada mudou nela desde o toque. */
  reverterAdicao: (
    cervejaId: string,
    quantidades: { antes: number; depois: number },
    geracao: number,
  ) => void;
};

const semAssinatura = () => () => {};

const Contexto = createContext<GeladeiraContexto | null>(null);

export function useGeladeira(): GeladeiraContexto {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useGeladeira precisa estar dentro do GeladeiraProvider.");
  return contexto;
}

/** Resposta da `conta` estável se a conta do layout sumir entre uma chamada e outra. */
const SEM_CONTA = Promise.resolve<ResultadoDaConta>({ tipo: "erro" });

export function GeladeiraProvider({
  children,
  conta: contaDoLayout,
}: {
  children: ReactNode;
  /** Sem `conta` (testes, telas sem sessão) a Geladeira é só local. */
  conta?: ContaDaGeladeira;
}) {
  // O layout é um Server Component: a cada atualização do servidor o objeto `conta` (e as referências
  // das ações) chega novo. Se ele entrasse nas dependências dos efeitos, cada atualização repetiria a
  // busca da conta, que atualiza de novo, num laço. A `conta` daqui é estável e chama a mais recente.
  const contaAtual = useRef(contaDoLayout);
  useEffect(() => {
    contaAtual.current = contaDoLayout;
  });
  const temConta = contaDoLayout !== undefined;
  const conta = useMemo<ContaDaGeladeira | undefined>(
    () =>
      temConta
        ? {
            buscar: () => contaAtual.current?.buscar() ?? SEM_CONTA,
            enviar: (pedido) => contaAtual.current?.enviar(pedido) ?? SEM_CONTA,
            validar: (pedido) => contaAtual.current?.validar(pedido) ?? SEM_CONTA,
          }
        : undefined,
    [temConta],
  );
  // A cópia local só existe no navegador: lida uma vez ao montar (no servidor fica vazia).
  const [estado, setEstado] = useState<EstadoDaGeladeira>(() => lerGeladeiraLocal());
  // `false` no HTML do servidor e na hidratação; `true` depois: o contador só aparece então.
  const pronta = useSyncExternalStore(
    semAssinatura,
    () => true,
    () => false,
  );
  // Sempre o estado mais novo, para os resultados síncronos das operações (limite, desfazer).
  const atual = useRef(estado);
  // Conta as mudanças locais, para descartar a resposta antiga de um buscar que ficou em voo.
  const versao = useRef(0);
  const [ajustes, setAjustes] = useState<AjusteDaGeladeira[]>([]);
  const [sincronizacoes, setSincronizacoes] = useState(0);
  const [respondeu, setRespondeu] = useState(false);
  const [falhouAoBuscar, setFalhouAoBuscar] = useState(false);
  const [falhouPorLimite, setFalhouPorLimite] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [buscando, setBuscando] = useState(false);
  const tentarDeNovo = useCallback(() => {
    setBuscando(true);
    setTentativa((n) => n + 1);
  }, []);
  // Entrar e sair redirecionam: a mudança de página é o sinal para olhar a sessão de novo.
  const pagina = usePathname();
  // Geração da identidade/modo (convidado ou conta, página, sessão): sobe a cada mudança que torna
  // antiga uma resposta em voo. A chamada guarda a geração em que saiu e só vale se ainda for a atual.
  const geracao = useRef(0);
  const novaGeracao = useCallback(() => {
    geracao.current += 1;
  }, []);

  const aplicar = useCallback((proximo: EstadoDaGeladeira) => {
    atual.current = proximo;
    setEstado(proximo);
    gravarGeladeiraLocal(proximo);
  }, []);

  // Sessão acabou (saída da conta, ou outra conta no mesmo navegador): a cópia local é da conta anterior.
  const sairDaConta = useCallback(() => {
    novaGeracao();
    apagarGeladeiraLocal();
    gravarMarca(CHAVE_DA_CONTA, false);
    atual.current = GELADEIRA_VAZIA;
    setEstado(GELADEIRA_VAZIA);
    setAjustes([]);
  }, [novaGeracao]);

  // Manda a Geladeira inteira para a conta. Só falha de envio de mudança local deixa pendente.
  const enviar = useCallback(async () => {
    if (!conta) return;
    const resultado = await conta.enviar(paraRequest(atual.current)).catch(() => undefined);
    if (resultado?.tipo === "ok") {
      gravarMarca(CHAVE_PENDENTE, false);
      gravarMarca(CHAVE_DA_CONTA, true);
      setAjustes(resultado.resposta.ajustes);
      setSincronizacoes((n) => n + 1);
    } else if (resultado?.tipo === "sem-sessao") {
      if (lerMarca(CHAVE_DA_CONTA)) sairDaConta();
      else gravarMarca(CHAVE_PENDENTE, false);
    } else if (lerMarca(CHAVE_DA_CONTA)) {
      gravarMarca(CHAVE_PENDENTE, true);
    }
  }, [conta, sairDaConta]);

  // Depois de uma mudança: com a conta, manda tudo (ou reenvia o que ficou pendente).
  const sincronizar = useCallback(() => {
    versao.current += 1;
    novaGeracao();
    if (conta && lerMarca(CHAVE_DA_CONTA)) void enviar();
  }, [conta, enviar, novaGeracao]);

  // Convidado: ao abrir, a API confere preço e estoque da Geladeira local (não grava nada) e o que ela
  // devolve vira a Geladeira, com os avisos. Falha da validação deixa tudo como estava.
  const validarConvidado = useCallback(async () => {
    if (!conta || atual.current.itens.length === 0) return;
    const dela = geracao.current;
    const resultado = await conta.validar(paraRequest(atual.current)).catch(() => undefined);
    // Mudança de identidade, de página ou local enquanto a chamada estava em voo: a resposta é de
    // outro momento e é descartada, nem preço nem aviso.
    if (resultado?.tipo !== "ok" || dela !== geracao.current) return;
    setAjustes(resultado.resposta.ajustes);
    aplicar(aplicarResposta(atual.current, resultado.resposta));
  }, [conta, aplicar]);

  // A cada página (inclusive depois de entrar ou sair, que redirecionam): com sessão, aplica a regra
  // ao entrar; sem sessão, apaga a cópia de quem acabou de sair.
  useEffect(() => {
    if (!conta) return;
    novaGeracao();
    let ativo = true;
    let falhou = false;
    let limite = false;
    (async () => {
      const sincronizada = lerMarca(CHAVE_DA_CONTA);
      if (sincronizada && lerMarca(CHAVE_PENDENTE)) return enviar();
      const antes = versao.current;
      const resultado = await conta.buscar().catch(() => undefined);
      // Erro ou tempo esgotado: a conta não respondeu, e uma cópia vazia não prova Geladeira vazia.
      if (!resultado || resultado.tipo === "erro" || resultado.tipo === "limite") falhou = true;
      if (resultado?.tipo === "limite") limite = true;
      if (!ativo || !resultado) return;
      if (resultado.tipo === "sem-sessao") {
        if (sincronizada) return sairDaConta();
        // A API só é chamada ao abrir a Geladeira, não a cada página.
        return pagina === "/geladeira" ? validarConvidado() : undefined;
      }
      // Erro ou conta sem perfil: nada muda e nada fica pendente (a cópia local não vale mais que a conta).
      if (resultado.tipo !== "ok") return;
      // Mudança feita enquanto o buscar estava em voo: a resposta é antiga.
      if (sincronizada && versao.current !== antes) return;
      // Um envio em voo pode ter falhado enquanto o buscar rodava: a mudança local pendente vale mais.
      if (sincronizada && lerMarca(CHAVE_PENDENTE)) return;
      gravarMarca(CHAVE_DA_CONTA, true);
      // A conta passa a mandar: qualquer validação do convidado em voo ficou para trás.
      novaGeracao();
      setAjustes(resultado.resposta.ajustes);
      setSincronizacoes((n) => n + 1);
      const daConta = aplicarResposta(GELADEIRA_VAZIA, resultado.resposta);
      if (sincronizada) return aplicar(daConta);
      const { geladeira, enviarParaConta } = resolverAoEntrar({
        convidado: atual.current,
        conta: daConta,
      });
      aplicar(geladeira);
      if (enviarParaConta) await enviar();
    })().finally(() => {
      if (!ativo) return;
      setBuscando(false);
      setFalhouAoBuscar(falhou);
      setFalhouPorLimite(limite);
      setRespondeu(!falhou);
    });
    return () => {
      ativo = false;
    };
  }, [conta, enviar, aplicar, sairDaConta, validarConvidado, novaGeracao, pagina, tentativa]);

  // Estável: a tela o usa na limpeza de um efeito.
  const limparAjustes = useCallback(() => setAjustes([]), []);

  const contexto = useMemo<GeladeiraContexto>(
    () => ({
      pronta,
      estado,
      quantidadeTotal: quantidadeTotal(estado),
      resolvida: !temConta || respondeu,
      falhouAoBuscar,
      falhouPorLimite,
      buscando,
      tentarDeNovo,
      sincronizacoes,
      ajustes,
      limparAjustes,
      adicionar: (cerveja, quantidade) => {
        const resultado = adicionarOp(atual.current, cerveja, quantidade);
        if (resultado.estado !== atual.current) {
          aplicar(resultado.estado);
          sincronizar();
        }
        return { ...resultado, geracao: geracao.current };
      },
      adicionarVarias: (pares) => {
        const { estado: proximo, feitos } = adicionarVariasOp(atual.current, pares);
        if (proximo !== atual.current) {
          aplicar(proximo);
          sincronizar();
        }
        return { feitos, geracao: geracao.current };
      },
      reverterAdicoes: (feitos, daGeracao) => {
        if (daGeracao !== geracao.current) return;
        const proximo = reverterAdicoesOp(atual.current, feitos);
        if (proximo !== atual.current) {
          aplicar(proximo);
          sincronizar();
        }
      },
      alterarQuantidade: (cervejaId, quantidade) => {
        const resultado = alterarOp(atual.current, cervejaId, quantidade);
        if (resultado.estado !== atual.current) {
          aplicar(resultado.estado);
          sincronizar();
        }
        return resultado;
      },
      remover: (cervejaId) => {
        const { estado: proximo, desfazer: d } = removerOp(atual.current, cervejaId);
        if (d) {
          aplicar(proximo);
          sincronizar();
        }
        return d;
      },
      desfazer: (d) => {
        aplicar(desfazerOp(atual.current, d));
        sincronizar();
      },
      reverterAdicao: (cervejaId, quantidades, daGeracao) => {
        // Login, logout, chegada da conta ou outra mudança local desde o toque: o Desfazer não vale mais.
        if (daGeracao !== geracao.current) return;
        const proximo = reverterAdicaoOp(atual.current, cervejaId, quantidades);
        if (proximo !== atual.current) {
          aplicar(proximo);
          sincronizar();
        }
      },
    }),
    [
      pronta,
      estado,
      temConta,
      respondeu,
      falhouAoBuscar,
      falhouPorLimite,
      buscando,
      tentarDeNovo,
      sincronizacoes,
      ajustes,
      limparAjustes,
      aplicar,
      sincronizar,
    ],
  );

  return <Contexto.Provider value={contexto}>{children}</Contexto.Provider>;
}
