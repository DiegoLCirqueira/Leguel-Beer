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
- **Não existe lupa** em nenhuma tela da loja.

## Cenários (recomendada)

```gherkin
# language: pt
Funcionalidade: Busca no catálogo

  Cenário: Buscar pelo nome
    Dado que estou em "/catalogo"
    Quando busco "maré"
    Então vejo só as cervejas cujo nome, estilo, categoria, descrição ou notas de sabor contêm "maré"
    E a URL fica "/catalogo?busca=mar%C3%A9"

  Cenário: Acento e maiúscula não atrapalham
    Quando busco "MARE"
    Então "Maré Alta" aparece

  Cenário: Busca junto com filtros
    Dado que filtrei a categoria "IPAs"
    Quando busco "citrico"
    Então vejo só IPAs que combinam com "citrico"

  Cenário: Sem resultado
    Quando busco "xyz"
    Então vejo "Nenhuma cerveja encontrada para “xyz”."
    E o botão "Limpar busca" volta ao catálogo com os mesmos filtros

  Cenário: Termo curto demais
    Quando busco "a"
    Então a busca não filtra e o campo avisa "Digite ao menos 2 letras"

  Cenário: Falha da API
    Dado que a API não responde
    Quando busco "ipa"
    Então vejo o aviso de falha do catálogo e "Tentar de novo" (o que já existe)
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

- **A (recomendada):** lupa no cabeçalho do catálogo que abre um campo `type="search"` num formulário `GET /catalogo` com `role="search"` e rótulo "Buscar cerveja". Sem JavaScript obrigatório e sem busca a cada tecla (cada envio é uma navegação, o que cabe no limite de requisições). A contagem "N cervejas" fica num `role="status"` fora de links.
- B: busca ao vivo com atraso (debounce). Mais requisições na API da Vercel Hobby e mais código; **não recomendado**.

## Regras de negócio

- A busca respeita o que o catálogo já faz: só cervejas ativas, esgotadas no fim, mesma ordem escolhida.
- `busca` entra no `catalogoQuerySchema` com `.catch(undefined)` como os outros filtros: valor inválido é ignorado, nunca erro.
- Página com `?busca=` leva `noindex` (não deve entrar em buscadores); o sitemap não muda.
- O termo vai na URL e pode aparecer no log de acesso da Vercel; **não gravamos histórico** de buscas nem associamos ao cliente.

## O que falta fazer

| Parte | O que | Tamanho |
| --- | --- | --- |
| `packages/shared` | `busca` no `catalogoQuerySchema` e no `paraQueryString` do web | pequeno |
| API | filtro por texto em `filterBeers` e testes (acento, E, mínimo, junto com filtros) | pequeno |
| Web | lupa, campo, "Limpar busca", estado vazio e `noindex` | médio |
| Doc | atualizar [[catalogo]] e [[home-topo]] (hoje listam busca como fora) | pequeno |

Total do card: 5 pontos (LB-37). **Precisa do Diego:** só a escolha do escopo "ingrediente" (opção 1-A cobre pelo texto; 1-C é migration).

## Fora de escopo

- Sugestões enquanto digita, histórico, busca por voz, correção de digitação.
- Busca em pedidos, endereços ou admin.

## Decisões relacionadas

- [[catalogo]], [[home-topo]], [[erros-e-vazios]], [[mvp-corte]]
