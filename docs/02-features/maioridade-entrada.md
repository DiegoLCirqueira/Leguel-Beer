---
status: pronto
conferido: 2026-12-16
modulo: acesso
card-notion: https://app.notion.com/p/3fd490a7ac7d81caab51c2698587fd52
prioridade: P0
criado: 2026-10-29
atualizado: 2026-11-02
issues:
  - "#97 LB-19"
tags:
  - feature
---

# Confirmação de maioridade na entrada

> [!info] Origem
> Derivada do card do Notion **LB-19** (#97), no escopo reduzido do [[mvp-corte]]: confirmação de maioridade na entrada do site, sem validação de documento. É a primeira tela do acesso ([[roteiro-mvp]]); depois dela vem a [[boas-vindas]]. A confirmação no checkout (LB-20, #98) é outra spec.

## História de usuário

- **Como** pessoa que abre o site da Leguelé Beer pela primeira vez
- **Quero** confirmar que tenho 18 anos ou mais antes de ver o site
- **Para** que a loja de bebida alcoólica só seja exibida a maiores de idade

## Cenários

```gherkin
# language: pt
Funcionalidade: Confirmação de maioridade na entrada

  Cenário: Maior de idade confirma e a resposta é lembrada
    Dado que abro o site pela primeira vez neste navegador
    E vejo a pergunta "Você tem 18 anos ou mais?" com o aviso "A venda de bebidas alcoólicas é proibida para menores de 18 anos (Lei nº 13.106/2015)."
    Quando toco em "Sim, tenho 18+"
    Então vejo a tela de boas-vindas
    E ao voltar ao site 29 dias depois a pergunta não aparece

  Cenário: Menor de idade não acessa o site
    Dado que abro o site pela primeira vez neste navegador
    Quando toco em "Não"
    Então vejo "Acesso não permitido" e o botão "Voltar para a página inicial"
    E não vejo os avisos "Aprecie com moderação" nem "Venda proibida para menores de 18 anos"
    E ao tocar em "Voltar para a página inicial" vejo a pergunta "Você tem 18 anos ou mais?" de novo
    E ao abrir /catalogo continuo vendo a pergunta de maioridade, sem o catálogo

  Cenário: Link direto volta para a página pedida depois da confirmação
    Dado que não confirmei a maioridade
    Quando abro um link de uma página do site, como /catalogo?categoria=ipa
    Então vejo a pergunta de maioridade
    E ao confirmar sou levado a /catalogo?categoria=ipa

  Cenário: Endereço de retorno externo é ignorado
    Dado que não confirmei a maioridade
    Quando abro a pergunta com um endereço de retorno de outro site
    E confirmo que tenho 18 anos ou mais
    Então continuo no site da Leguelé Beer, na tela de boas-vindas

  Cenário: Confirmação vencida pergunta de novo
    Dado que confirmei a maioridade há 31 dias neste navegador
    Quando abro o site
    Então vejo a pergunta "Você tem 18 anos ou mais?" de novo

  Cenário: Robôs de busca veem o site sem a pergunta
    Dado uma requisição de um robô de busca conhecido, sem confirmação de maioridade
    Quando ele abre /catalogo
    Então recebe a página do catálogo, sem a pergunta de maioridade
```

## Regras de negócio

- **Quando aparece:** em qualquer página do site, para quem ainda não confirmou a maioridade neste navegador. Arquivos estáticos (imagens, fontes, ícones) e a API não passam pela pergunta.
- **Validade:** a confirmação vale 30 dias no navegador. Depois disso, a pergunta volta.
- **Resposta "não":** mostra "Acesso não permitido", com o botão "Voltar para a página inicial", que volta para a pergunta de maioridade (decisão do Diego, 2026-10-30). A resposta não é lembrada; ao abrir o site de novo, a pergunta volta. Nenhuma página do site é exibida a quem respondeu "não". A tela não mostra os avisos do rodapé ("Aprecie com moderação" e "Venda proibida para menores de 18 anos"): ficam desnecessários nessa situação (decisão do Diego, 2026-11-02). A pergunta de maioridade também não mostra esses avisos (decisão do Diego, 2026-11-02, 2ª rodada): nenhuma tela desta spec mostra "Aprecie com moderação" nem "Venda proibida para menores de 18 anos".
- **Retorno:** depois de confirmar, a pessoa vai para a página que tentou abrir, com os mesmos parâmetros. Sem página pedida, ou quando ela é a home, vai para a [[boas-vindas]]. Só endereços do próprio site são aceitos como retorno; qualquer outro é ignorado.
- **Robôs de busca:** uma lista de user-agents conhecidos (ex.: Googlebot, Bingbot) passa sem a pergunta, para não atrapalhar a indexação.
- **Risco aceito:** o user-agent é informado pelo próprio navegador, então qualquer pessoa pode se passar por robô e pular a pergunta. É aceito porque a pergunta é uma confirmação declarada, sem validação; a compra continua exigindo conta e a confirmação no checkout (LB-20).
- **Sem documento:** não há validação de documento nem de data de nascimento na entrada.
- **Textos do card:** "Você tem 18 anos ou mais?" e "Acesso não permitido".

> [!info] Design exato do Diego (29/11), prevalece sobre o texto anterior e sobre o GPT
> Origem: `Imagens/design correto/maioridade_correto.png`. **Layout da pergunta:** fundo verde-escuro com folhagens de lúpulo nos quatro cantos (decorativas, `aria-hidden`); logo grande centralizado no alto; título **"Você tem 18 anos ou mais?"** em script, com **"18 anos"** em verde-limão e faíscas dos lados; texto "Para acessar o site e conhecer nossas cervejas artesanais, confirme sua idade."; fio com o lúpulo no meio; botão primário verde-limão **"Sim, tenho 18+"** (ícone "18+" à esquerda e seta à direita), com **nome acessível completo** (`aria-label` "Sim, tenho 18 anos ou mais"); botão de contorno **"Não"** com seta; e o **aviso** em cartão com o selo "18+": "A venda de bebidas alcoólicas é proibida para menores de 18 anos (Lei nº 13.106/2015)." **Sem barra inferior de abas e sem contador da Geladeira** (decisão do Orchestrator, vetável; é tela de acesso, como o login).
> - **Conflito resolvido a favor do design:** a decisão do Diego de 02/11 (2ª rodada) tirava todo aviso desta tela; o design de 29/11 traz o aviso da Lei nº 13.106/2015, que **entra só na pergunta**. Os avisos do rodapé "Aprecie com moderação" e "Venda proibida para menores de 18 anos" **continuam fora**.
> - **O que não muda (ADR-011):** o comportamento do "Não" ("Acesso não permitido", "Voltar para a página inicial", resposta não lembrada), o retorno à página pedida, a validade de 30 dias, os robôs de busca e o cookie. A tela "Acesso não permitido" **não tem design novo**: segue como está, no mesmo fundo e folhagens. O texto legal não muda.
> - **Para o Front:** novo visual e os textos dos botões e do apoio; E2E que procuram "Sim, tenho 18 anos ou mais" e a ausência de aviso. **Para o Back:** nada.

## Textos

Aprovados pelo Diego em 2026-10-29 (pergunta 4), que autorizou acrescentar os textos necessários; os acrescentados pelo Spec estão marcados com *. A tela segue o visual da [[boas-vindas]]: logo, folhagem e botões de [[identidade-visual]].

| Lugar | Texto proposto |
| --- | --- |
| Botão "sim" (primário) | "Sim, tenho 18+" (design do Diego, 29/11; era "Sim, tenho 18 anos ou mais") |
| Botão "não" (contorno) | "Não" |
| Aviso abaixo dos botões | Na pergunta: "A venda de bebidas alcoólicas é proibida para menores de 18 anos (Lei nº 13.106/2015)." (design do Diego, 29/11). Em "Acesso não permitido" e sem os avisos do rodapé: nenhum (decisão de 2026-11-02) |
| Texto de apoio em "Acesso não permitido" | "Este site é só para maiores de 18 anos." |
| Botão em "Acesso não permitido" (primário) | "Voltar para a página inicial" |
| Texto de apoio da pergunta | "Para acessar o site e conhecer nossas cervejas artesanais, confirme sua idade." (design do Diego, 29/11) |

## Seams de teste

> [!info] Proposta, ainda não combinada com o Diego
> Tirada do plano de testes do card.

- **Decisão de acesso:** função pura que recebe o caminho pedido, o cookie de confirmação (com a data) e o user-agent, e devolve "seguir", "perguntar com retorno" ou "liberar robô" (teste unitário).
- **Retorno seguro:** função pura que aceita só caminhos internos (teste unitário).
- **Cenários desta spec:** E2E com viewport de celular; a validade de 30 dias é testada com a data do cookie, sem esperar.

## Fora de escopo

- Validação de documento ou de data de nascimento.
- Confirmação de maioridade no checkout (LB-20, #98).
- Banner de cookies (LB-21, MVP+).

## Decisões relacionadas

- [[mvp-corte]]: escopo reduzido do E12.
- [[boas-vindas]]: a tela seguinte.
- [[identidade-visual]]: componentes da tela.

### Decisões do Diego (2026-11-02, 3ª rodada)

- **Aprovadas sem mudança:** a pergunta de maioridade e "Acesso não permitido".
- **Sem rolagem:** a pergunta e o acesso negado cabem em 390x844 sem rolagem vertical e sem barra de rolagem visível; regra geral em [[identidade-visual]] ("Telas e layout"). Sem cenário novo (limite de 6).

### Decisões do Diego (2026-11-02)

- **(Superada em 29/11 para a pergunta: o design traz o aviso da Lei nº 13.106/2015 nela; vale para "Acesso não permitido" e para os avisos do rodapé.)** **Pergunta também sem os avisos (2ª rodada):** "tire esse texto 'Aprecie com moderação. Venda proibida para menores de 18 anos' (da parte que é a pergunta), a parte de 'acesso não permitido' está boa". Muda a decisão anterior, que mantinha os avisos na pergunta. Sem cenário novo: a frase entra no cenário do caminho feliz, e a spec continua com 6 cenários.
- **(Vale para "Acesso não permitido"; superada em 29/11 só para a pergunta.)** **Acesso negado sem os avisos de consumo:** "retire o Aprecie com moderação e venda proibida para menores de 18 anos, fica desnecessário nessa situação". A tela "Acesso não permitido" fica só com o texto de apoio e o botão (a pergunta também ficou sem os avisos, na 2ª rodada). Entra como mais uma linha no cenário do menor de idade, que continua dentro do limite de 6.

### Decisões do Diego (2026-10-30)

- **Botão no acesso negado:** "adicionar botão de retornar pra página inicial quando o acesso ao site for negado". O botão "Voltar para a página inicial" volta para a pergunta de maioridade.

## Decisões tomadas sem consulta

Decisões pequenas e fáceis de reverter, pela política de autonomia. Qualquer uma pode ser vetada.

- **"Não" não é lembrado:** a pergunta volta na próxima visita, em vez de bloquear o navegador.
- **Retorno só para endereços internos:** evita redirecionamento aberto.
- **Home sem página pedida leva à boas-vindas;** link direto leva à página pedida.
- **Botão "Voltar para a página inicial" como primário:** é a única ação da tela de acesso negado. O cenário entrou no de menor de idade, porque a spec já tem 6 cenários.

## Tickets propostos

| Issue | Ajuste proposto | Motivo |
| --- | --- | --- |
| #97 LB-19 | Link para esta spec; critérios: os 6 cenários; "não" não é lembrado e mostra o botão "Voltar para a página inicial"; retorno só interno | O card não define o retorno externo, a validade vencida nem o que acontece depois do "não" |
