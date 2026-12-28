"use client";

import type { CervejaCard, EnderecoResposta } from "@leguele/shared";
import { ArrowRight, Inbox, Link2, Lock, SearchX, UserRound } from "lucide-react";
import { useState } from "react";
import type { ItemLocal } from "@/lib/geladeira/estado";
import {
  AvisoDePortfolio,
  AvisosDaGeladeira,
  HeroiDaHome,
  BarraDoResumo,
  BarraFixa,
  BlocoDePreco,
  BottomSheet,
  Button,
  CardCerveja,
  CartaoDeEndereco,
  OpcaoDeEndereco,
  AvisoMaioridade,
  Icone18Mais,
  Campo,
  Checkbox,
  FioComLupulo,
  Abas,
  TituloComFaiscas,
  CervejaNaoEncontrada,
  CategoryChips,
  IconeDaCategoria,
  DivisorOu,
  EsqueletoDeConta,
  EstadoVazio,
  PaginaDeErro,
  LinhaDoPedido,
  LinhaDoResumo,
  LojaHeader,
  LojaTabBar,
  MolduraDaGeladeira,
  ProdutoHeader,
  Stepper,
  Skeleton,
  SeloDoStatus,
  StyleBadge,
  Toast,
  TotaisDoResumo,
} from "@/components/ui";

const swatches = [
  { name: "fundo", className: "bg-fundo" },
  { name: "superficie", className: "bg-superficie" },
  { name: "superficie-elevada", className: "bg-superficie-elevada" },
  { name: "veu", className: "bg-veu" },
  { name: "fantasma", className: "bg-fantasma" },
  { name: "sombra", className: "bg-sombra" },
  { name: "borda", className: "bg-borda" },
  { name: "borda-campo", className: "bg-borda-campo" },
  { name: "texto", className: "bg-texto" },
  { name: "texto-suave", className: "bg-texto-suave" },
  { name: "primaria", className: "bg-primaria" },
  { name: "sucesso", className: "bg-sucesso" },
  { name: "erro", className: "bg-erro" },
  { name: "aviso", className: "bg-aviso" },
  { name: "status-preparo", className: "bg-status-preparo" },
  { name: "status-entrega", className: "bg-status-entrega" },
];

const enderecoExemplo: EnderecoResposta = {
  id: "1",
  apelido: "Casa",
  cep: "57035000",
  rua: "Avenida Fernandes Lima",
  numero: "100",
  bairro: "Farol",
  cidade: "Maceió",
  uf: "AL",
  padrao: true,
  foraDaArea: false,
};

const cervejaExemplo: CervejaCard = {
  id: "1",
  slug: "mare-alta-ipa",
  nome: "Maré Alta IPA",
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPA", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 65,
  volumeMl: 500,
  precoCentavos: 3200,
  destaque: true,
  quantidadeDisponivel: 12,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
};

/** O estilo mais longo do seed: a pílula fica numa linha, com reticências. */
const cervejaEstiloLongo: CervejaCard = {
  ...cervejaExemplo,
  id: "3",
  slug: "avermelhou",
  nome: "Avermelhou",
  estilo: "Red Ale (hibisco e frutas vermelhas)",
  categoria: { slug: "malt", nome: "Malt", ordem: 3 },
};

const cervejaEsgotada: CervejaCard = {
  ...cervejaExemplo,
  id: "2",
  slug: "cupuacu-ale",
  nome: "Cupuaçu Ale",
  estilo: "Fruit Ale",
  categoria: { slug: "frutas", nome: "Frutas", ordem: 2 },
  teorAlcoolico: 5,
  precoCentavos: 2650,
  quantidadeDisponivel: 0,
  esgotada: true,
};

const itensDaMoldura: ItemLocal[] = [
  { cerveja: cervejaExemplo, quantidade: 6 },
  { cerveja: cervejaEsgotada, quantidade: 1 },
  // Prateleira cheia (4 cervejas de 1 unidade, nomes longos): confere que cada placa cabe na coluna.
  ...["Ponta Verde Pilsen", "Jaraguá Premium Lager", "Pajuçara Extra Lager", "Maceió Clássica"].map(
    (nome, i): ItemLocal => ({
      cerveja: {
        ...cervejaExemplo,
        id: `lager-${i}`,
        slug: `lager-${i}`,
        nome,
        categoria: { slug: "lager", nome: "Lager", ordem: 4 },
      },
      quantidade: 1,
    }),
  ),
];

const categories = [
  { id: "todas", label: "Todas", count: 16, icon: <IconeDaCategoria slug="todas" /> },
  { id: "ipas", label: "IPAs", count: 4, icon: <IconeDaCategoria slug="ipa" /> },
  { id: "frutas", label: "Frutas", count: 4, icon: <IconeDaCategoria slug="frutas" /> },
  { id: "malt", label: "Malt", count: 4, icon: <IconeDaCategoria slug="malt" /> },
  { id: "lager", label: "Lager", count: 4, icon: <IconeDaCategoria slug="lager" /> },
];

const badges = [
  { slug: "ipa", name: "IPA" },
  { slug: "frutas", name: "Frutas" },
  { slug: "malt", name: "Malt" },
  { slug: "lager", name: "Lager" },
  { slug: "categoria-nova", name: "Neutro" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-medium text-texto-suave">{title}</h2>
      {children}
    </section>
  );
}

// Vitrine para conferência visual dos componentes; usada só em /dev/tokens.
export function ComponentShowcase() {
  const [category, setCategory] = useState("todas");
  const [quantidade, setQuantidade] = useState(1);
  const [aceite, setAceite] = useState(false);
  const [sheetAberto, setSheetAberto] = useState(false);
  const [toastAberto, setToastAberto] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Section title="Botões">
        <Button
          iconLeft={<UserRound className="size-5" />}
          iconRight={<ArrowRight className="size-5" />}
        >
          Entrar
        </Button>
        <Button variant="outline">Criar conta</Button>
        <Button variant="ghost" iconLeft={<Link2 className="size-5" />}>
          Continuar como convidado
        </Button>
        <div className="flex flex-wrap gap-3">
          <Button size="sm">Adicionar</Button>
          <Button loading>Carregando</Button>
          <Button disabled variant="ghost">
            Desabilitado
          </Button>
        </div>
      </Section>
      <Section title="Campo de digitar (clique para ver o foco)">
        <Campo
          id="campo-exemplo"
          rotulo="Senha de exemplo"
          icone={Lock}
          placeholder="Digite sua senha"
        />
        <Campo
          id="campo-exemplo-erro"
          rotulo="Campo com erro"
          icone={Lock}
          erro="Mensagem de erro de exemplo"
        />
      </Section>
      <Section title="Campo com rótulo acima, aviso 18+ e título com faíscas">
        <TituloComFaiscas>
          Criar <span className="text-primaria">conta</span>
        </TituloComFaiscas>
        <FioComLupulo />
        <Campo id="campo-acima" rotulo="Nome completo" icone={UserRound} rotuloAcima obrigatorio />
        <AvisoMaioridade />
        <AvisoMaioridade comTitulo={false} />
        <TituloComFaiscas focavel>
          Foco por <span className="text-primaria">código</span>
        </TituloComFaiscas>
        <Icone18Mais />
      </Section>
      <Section title="Checkbox">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-texto">
          <Checkbox checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
          Checkbox de exemplo
        </label>
      </Section>
      <Section title="Divisor ou">
        <DivisorOu />
      </Section>
      <Section title="Cabeçalho e barra inferior da loja">
        <LojaHeader className="px-0" />
        <div className="relative h-20 overflow-hidden rounded-2xl border border-borda">
          <LojaTabBar count={2} className="absolute" />
        </div>
      </Section>
      <Section title="Página de produto: preço, cabeçalho, barra fixa e não encontrada">
        <BlocoDePreco precoCentavos={3200} precoAnteriorCentavos={3690} descontoPercentual={13} />
        <ProdutoHeader />
        <div className="relative h-24 overflow-hidden rounded-2xl border border-borda">
          <BarraFixa className="absolute">
            <Button disabled>Adicionar à geladeira</Button>
          </BarraFixa>
        </div>
        <CervejaNaoEncontrada />
      </Section>
      <Section title="Card de cerveja (disponível e esgotado) e stepper">
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
          <CardCerveja cerveja={cervejaExemplo} />
          <CardCerveja cerveja={cervejaEsgotada} />
          <CardCerveja cerveja={cervejaEstiloLongo} />
        </div>
        <Stepper
          valor={quantidade}
          aoAlterar={setQuantidade}
          max={12}
          rotulo="Quantidade de exemplo"
        />
      </Section>
      <Section title="Entrega: opção de endereço">
        <ul className="flex flex-col gap-3">
          <OpcaoDeEndereco
            endereco={enderecoExemplo}
            grupo="vitrine-entrega"
            selecionado
            aoEscolher={() => {}}
          />
          <OpcaoDeEndereco
            endereco={{ ...enderecoExemplo, id: "3", apelido: "Trabalho", padrao: false }}
            grupo="vitrine-entrega"
            selecionado={false}
            aoEscolher={() => {}}
          />
        </ul>
      </Section>
      <Section title="Meus endereços: cartão de endereço">
        <ul className="flex flex-col gap-3">
          <CartaoDeEndereco endereco={enderecoExemplo} />
          <CartaoDeEndereco
            endereco={{
              ...enderecoExemplo,
              id: "2",
              apelido: undefined,
              padrao: false,
              foraDaArea: true,
            }}
          />
        </ul>
      </Section>
      <Section title="Pagamento: aviso de portfólio">
        <AvisoDePortfolio />
      </Section>
      <Section title="Home: herói">
        <HeroiDaHome />
      </Section>
      <Section title="Geladeira: moldura, prateleiras, garrafas e fantasmas">
        <MolduraDaGeladeira itens={itensDaMoldura} />
      </Section>
      <Section title="Geladeira: resumo (linha, totais, barra) e avisos">
        <AvisosDaGeladeira
          ajustes={[
            {
              tipo: "preco-mudou",
              cervejaId: cervejaExemplo.id,
              nome: cervejaExemplo.nome,
              precoVistoCentavos: 3000,
              precoAtualCentavos: 3200,
            },
            { tipo: "indisponivel", cervejaId: "2", nome: "Umbu Gose" },
          ]}
        />
        <ul>
          <LinhaDoResumo
            item={{ cerveja: cervejaExemplo, quantidade }}
            aoAlterar={setQuantidade}
            aoRemover={() => undefined}
          />
        </ul>
        <ul>
          <LinhaDoPedido item={{ cerveja: cervejaExemplo, quantidade }} aoAlterar={setQuantidade} />
        </ul>
        <TotaisDoResumo
          quantidadeTotal={quantidade}
          subtotalCentavos={quantidade * cervejaExemplo.precoCentavos}
        />
        <BarraDoResumo
          quantidadeTotal={quantidade}
          subtotalCentavos={quantidade * cervejaExemplo.precoCentavos}
          aoVerResumo={() => undefined}
        />
      </Section>
      <Section title="Bottom sheet, toast e skeleton">
        <div className="flex flex-wrap gap-3">
          <Button size="sm" variant="outline" onClick={() => setSheetAberto(true)}>
            Abrir bottom sheet
          </Button>
          <Button size="sm" variant="outline" onClick={() => setToastAberto(true)}>
            Mostrar toast
          </Button>
        </div>
        <div data-testid="exemplo-skeleton" className="flex flex-col gap-2">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <div data-testid="exemplo-esqueleto-de-conta">
          <EsqueletoDeConta aviso="Carregando seus pedidos" linhas={2} elemento="div" />
        </div>
        <div data-testid="exemplo-estado-vazio">
          <EstadoVazio
            icone={Inbox}
            titulo="Nenhum pedido ainda."
            texto="Os pedidos da loja aparecem aqui."
          />
        </div>
        <div
          data-testid="exemplo-pagina-de-erro"
          className="rounded-2xl border border-borda [&>main]:min-h-0"
        >
          <PaginaDeErro
            icone={SearchX}
            titulo="Página não encontrada"
            texto="Não encontramos o que você procurou."
          />
        </div>
        <BottomSheet
          aberto={sheetAberto}
          aoFechar={() => setSheetAberto(false)}
          titulo="Filtros e ordenação"
          rodape={<Button onClick={() => setSheetAberto(false)}>Aplicar</Button>}
        >
          <div className="flex flex-col gap-3 pb-3">
            {Array.from({ length: 8 }, (_, i) => (
              <Campo
                key={i}
                id={`sheet-campo-${i}`}
                rotulo={`Campo ${i + 1}`}
                icone={Lock}
                placeholder="Exemplo de conteúdo que rola"
              />
            ))}
          </div>
        </BottomSheet>
        {toastAberto ? (
          <Toast
            mensagem="Munich Lager foi para a geladeira"
            acao={{ rotulo: "Desfazer", aoAcionar: () => undefined }}
            aoFechar={() => setToastAberto(false)}
          />
        ) : null}
      </Section>
      <Section title="Selo do status do pedido">
        <div className="flex flex-wrap gap-2">
          {(
            [
              "aguardando-pagamento",
              "pago",
              "em-preparo",
              "saiu-para-entrega",
              "entregue",
              "cancelado",
            ] as const
          ).map((status) => (
            <SeloDoStatus key={status} status={status} />
          ))}
        </div>
      </Section>
      <Section title="Badges de estilo">
        <div className="flex flex-wrap gap-2">
          {badges.map((badge) => (
            <StyleBadge key={badge.slug} {...badge} />
          ))}
        </div>
      </Section>
      <Section title="Chips de categoria">
        <CategoryChips items={categories} value={category} onChange={setCategory} />
      </Section>
      <Section title="Chips de categoria (pílula, só texto)">
        <CategoryChips
          variante="pilula"
          items={categories.map(({ id, label }) => ({ id, label }))}
          value={category}
          onChange={setCategory}
        />
      </Section>
      <Section title="Abas">
        <Abas
          rotulo="Exemplo de abas"
          itens={[
            { id: "um", rotulo: "Descrição", conteudo: "Conteúdo da primeira aba." },
            { id: "dois", rotulo: "Ingredientes", conteudo: "Conteúdo da segunda aba." },
            { id: "tres", rotulo: "Harmonização", conteudo: "Conteúdo da terceira aba." },
          ]}
        />
      </Section>
      <Section title="Cores">
        <ul className="grid grid-cols-2 gap-2 text-xs">
          {swatches.map((swatch) => (
            <li key={swatch.name} className="flex items-center gap-2">
              <span
                className={`size-6 rounded-md border border-borda ${swatch.className}`}
                aria-hidden="true"
              />
              {swatch.name}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
