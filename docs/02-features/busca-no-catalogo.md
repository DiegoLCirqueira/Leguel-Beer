---
status: rascunho
modulo: catalogo
card-notion: LB-37
prioridade: P3
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
---

# Busca no catálogo (LB-37)

> [!success] Feita (API, docs e web na `main`)
> API no **#683** (`cea2e1b0`), docs no **#686** (`e9e6ed86`) e web no **#687** (`41d13209`), todos na `main`. As seções "Cenários" e "Interface" abaixo descrevem o **desenho real**, conferido lendo o código da `main` no commit `41d13209`, sem rodar a tela. O que difere da proposta original está marcado.

> [!info] Mini-spec de decisão
> Escrita pelo Spec a pedido do Orchestrator (27/12). Cada ponto aberto traz as opções e a **recomendada**; o Orchestrator a aplica como decisão vetável (itens 1, 2 e 9 de "Decisões que são do Diego"). Conferido contra a `main` com `rg` em 27/12. Design: **não há tela de busca**; vale o padrão do catálogo ([[catalogo]]) e o estado vazio de `Imagens/figma/telas/25-catalogo-sem-resultado.png` (só pelo nome do arquivo; imagem não aberta).

## História de usuário

- **Como** cliente ou convidado no celular
- **Quero** digitar parte do nome, do estilo ou de um sabor e ver só as cervejas que combinam
- **Para** achar uma cerveja sem percorrer os filtros

## O que já existe (conferido)

- `GET /catalogo` aceita `categoria`, `teor`, `ibu`, `preco`, `disponiveis` e `ordem` (`catalogoQuerySchema`, em `packages/shared`); **não há parâmetro de busca**.
- O filtro roda **em memória** (`ListBeers` busca as cervejas ativas e chama `filterBeers`), então a busca **não precisa de índice nem de migration**. São 16 imagens de cerveja em `apps/web/public/cervejas` (o seed deve ter o mesmo número; não contei).
- Campos de texto da cerveja: `name`, `style`, `description`, `tastingNotes` e a categoria (`category.name`). **Não existe campo de ingredientes** (nem de lúpulo ou malte).
- O catálogo da loja (`/catalogo`) é renderizado no servidor e lê os filtros da URL; já tem "Nenhuma cerveja encontrada com esses filtros." e o botão "Limpar filtros", além de "Tentar de novo" para falha.
- A busca por nome do **admin** (`/admin/cervejas?busca=`) usa `contains` sem acento; é outra tela e não serve de base para a loja.
- **Antes da busca não existia lupa** em nenhuma tela da loja.

## Cenários (desenho real)

```gherkin
# language: pt
Funcionalidade: Busca no catálogo

  Cenário: Buscar pelo nome
    Dado que estou em "/catalogo"
    Quando digito "maré" no campo "Buscar cerveja" e toco em "Buscar"
    Então vejo só as cervejas cujo nome, estilo, categoria, descrição ou notas de sabor contêm "maré"
    E a URL fica "/catalogo?busca=mar%C3%A9"
    E a contagem existente mostra "N cervejas encontradas"

  Cenário: Acento e maiúscula não atrapalham
    Quando busco "MARE"
    Então "Maré Alta" aparece

  Cenário: Mais de uma palavra
    Quando busco "ipa citrico"
    Então vejo só as cervejas em que as duas palavras aparecem (em qualquer dos campos)

  Cenário: Busca junto com filtros
    Dado que filtrei a categoria "IPAs"
    Quando busco "citrico"
    Então o formulário leva a categoria, a ordem e os filtros em campos escondidos
    E vejo só IPAs que combinam com "citrico"

  Cenário: Sem resultado
    Quando busco "xyz"
    Então vejo "Nenhuma cerveja para “xyz”."
    E o botão "Limpar busca" tira só a busca e mantém os filtros

  Cenário: Termo curto demais
    Quando busco "a"
    Então a busca não filtra, o campo mantém "a" e mostra "Digite ao menos 2 letras"
    E o campo fica com aria-invalid e aria-describedby apontando para o aviso

  Cenário: Falha da API
    Dado que a API não responde
    Quando busco "ipa"
    Então vejo o aviso de falha do catálogo e "Tentar de novo" (o que já existe)

  Cenário: Buscadores
    Dado uma URL com "?busca="
    Então a página sai com noindex (o termo é da pessoa, não do catálogo)
```

## Pontos de decisão

### 1. Em quais campos buscar

- **A (recomendada):** `name`, `style`, nome da categoria, `description` e `tastingNotes`. O texto de descrição e de notas de sabor é o único lugar onde "maracujá" ou "caju" aparece, então cobre a ideia de "ingrediente" **sem migration**. Risco: uma palavra comum na descrição traz cerveja "de carona"; aceitável com um catálogo pequeno.
- B: só `name`, `style` e categoria. Mais preciso, mas "ingrediente" do card não funciona.
- C: campo estruturado de ingredientes no cadastro e no admin. Exige **migration em produção** (decisão do Diego, item 5) e retrabalho do cadastro; **não recomendado agora**.

### 2. Como casar o texto

- **A (recomendada):** sem acento e sem diferença de maiúscula (normalização NFD dos dois lados, na aplicação), todas as palavras digitadas precisam aparecer (E), mínimo de 2 letras, máximo de 60. Não depende da extensão `unaccent` do Postgres, que **não verifiquei** se existe no Supabase do projeto.
- B: `contains` do Prisma, sem acento. Quem digita "mare" não acha "Maré Alta".

### 3. Interface

- **A (a implementada, escolha do Front):** **campo e botão "Buscar" com ícone de lupa, sempre visíveis logo abaixo do cabeçalho do catálogo**. É um formulário `GET /catalogo` com `role="search"`, sem JavaScript obrigatório e sem busca a cada tecla. Campo `type="search"` com rótulo "Buscar cerveja" (escondido na tela, lido pelo leitor de tela), placeholder "Buscar cerveja", `maxLength` 60 e `autoComplete` desligado. Cada envio é uma navegação.
- **Foco (código da `main`):** campo e botão têm contorno de foco visível (`focus-visible:outline-2`, `outline-offset-2`, cor primária). Com termo de 1 letra, o campo recebe o foco sozinho (`autoFocus`), junto com o aviso "Digite ao menos 2 letras".
- **B (opção do Diego, não implementada): lupa colapsada** no cabeçalho que abre o campo ao tocar. Ocupa menos altura, mas exige JavaScript e um toque a mais; só vale se o Diego preferir o cabeçalho mais limpo (arte e texto são marca).
- C: busca ao vivo com atraso (debounce). Mais requisições na API da Vercel Hobby e mais código; **não recomendado**.

> [!info] Diferença da proposta original
> A mini-spec propunha a lupa colapsada (B acima) e "Nenhuma cerveja encontrada para “xyz”.". O Front implementou o campo sempre visível e o texto **"Nenhuma cerveja para “xyz”."** (sem "encontrada"). Registrado como decisão vetável (item 43).

## Regras de negócio

- A busca respeita o que o catálogo já faz: só cervejas ativas, esgotadas no fim, mesma ordem escolhida.
- `busca` entra no `catalogoQuerySchema` com `.catch(undefined)` como os outros filtros: valor inválido é ignorado, nunca erro.
- Página com `?busca=` leva `noindex` (não deve entrar em buscadores); o sitemap não muda.
- O termo vai na URL e pode aparecer no log de acesso da Vercel; **não gravamos histórico** de buscas nem associamos ao cliente.

## O que foi feito e o que falta

| Parte | O que | Estado |
| --- | --- | --- |
| `packages/shared` | `busca` no `catalogoQuerySchema` (`trim`, de 2 a 60 letras, `.catch(undefined)`) e no `paraQueryString` do web | #687 (`41d13209`), feito |
| API | filtro por texto no `filterBeers` (sem acento, todas as palavras, comparação por texto puro: `%`, `_`, `\` e parênteses valem como letra) | #683 (`cea2e1b0`), feito |
| Web | campo e botão "Buscar", "Digite ao menos 2 letras", "Nenhuma cerveja para “X”.", "Limpar busca" e `noindex` | #687 (`41d13209`), feito |
| Doc | [[catalogo]] e [[home-topo]] | #686 (`e9e6ed86`), feito |

Total do card: 5 pontos (LB-37). **Precisa do Diego:** os textos ("Buscar", "Buscar cerveja", "Digite ao menos 2 letras", "Nenhuma cerveja para “X”.", "Limpar busca") e, se quiser, a lupa colapsada (opção B da interface). O escopo "ingrediente" segue cobrindo só o texto livre (opção 1-A); campo estruturado exige migration em produção (item 42).

## Fora de escopo

- Sugestões enquanto digita, histórico, busca por voz, correção de digitação.
- Busca em pedidos, endereços ou admin.

## Decisões relacionadas

- [[catalogo]], [[home-topo]], [[erros-e-vazios]], [[mvp-corte]]
