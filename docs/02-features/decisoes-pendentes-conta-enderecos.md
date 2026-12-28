---
status: pronto
modulo: conta
criado: 2026-12-15
tags:
  - feature
---

# Decisões pendentes: conta e endereços

> [!info] Origem
> Ordem do Orchestrator de 15/12/2026: sete pontos de produto que o código na `main` ainda não cumpre ou que a spec deixou em aberto, vindos da reconciliação ([[conta]], [[dados-pessoais]], [[enderecos-entrega]]). Cada ponto traz **recomendação do Spec** e **alternativa**; o Orchestrator aplica a recomendação como decisão vetável. O ponto 7 é de marca e fica com o Diego (item 2 de "Decisões que são do Diego" no CLAUDE.md).

> [!success] Aplicadas em 16/12
> Os pontos 1 a 6 foram implementados com a **recomendação** (#538: pontos 1 a 5; #539: ponto 6). O ponto 7 (chapéu do avatar) foi liberado pelo Diego e aplicado em 27/12. O texto abaixo guarda o raciocínio e as alternativas.

Estado real da `main` em 15/12 (antes dessas entregas): a API de endereços já tem `PUT /me/enderecos/:id`, `POST :id/padrao` e `DELETE`; a de perfil, leitura e `PUT`. Faltam só telas.

## 1. Editar endereço

- **Hoje:** só existe "Novo endereço"; o formulário já aceita valores iniciais, mas nenhuma rota o usa.
- **Recomendação:** rota `/conta/enderecos/[id]/editar` com o mesmo formulário preenchido, botão "Editar" no cartão do endereço, "Salvar alterações" e "Cancelar" (volta à lista). Regras da API: mudou rua, número, bairro, cidade ou CEP, as coordenadas e a distância são recalculadas; falha do serviço de frete mantém o endereço anterior ([[enderecos-entrega]]). Endereço de outro cliente: "não encontrada".
- **Alternativa:** sem edição (excluir e cadastrar de novo). Menos tela, mas o cliente perde o apelido e o "principal" a cada correção de número.

```gherkin
# language: pt
Funcionalidade: Editar endereço

  Cenário: Corrigir o número
    Dado que tenho o endereço "Casa" na lista
    Quando toco em "Editar", troco o número para "250" e toco em "Salvar alterações"
    Então volto à lista com o número "250" e o selo de área recalculado

  Cenário: Endereço de outro cliente
    Dado o id de um endereço que não é meu
    Quando abro a tela de editar dele
    Então vejo a página "não encontrada"
```

## 2. Definir endereço principal

- **Hoje:** o cartão da lista tem o botão "Tornar padrão"; a spec dizia que ele sairia e que o principal se trocaria pela caixa "Definir como endereço principal" do editar.
- **Recomendação:** **manter os dois**: o botão no cartão (um toque, já funciona e tem teste) e a caixa no editar (desenho da tela 10). O texto do botão passa a ser **"Tornar principal"**, igual ao selo "Principal". A spec muda para o que o código faz.
- **Alternativa:** tirar o botão da lista e deixar só a caixa no editar (fiel ao desenho; exige o ponto 1 pronto antes e mais toques).

## 3. Apelido: Casa e Trabalho

- **Hoje:** campo de texto livre, vazio, sem sugestões (a spec pedia "Casa" pré-selecionado).
- **Recomendação:** o que a spec já diz, agora de fato: *combobox* com **"Casa"** pré-selecionado e as sugestões **"Casa"** e **"Trabalho"**, aceitando **digitação livre** (até 30 caracteres) e permitindo limpar. Sem mudança no contrato nem na API (apelido continua opcional).
- **Alternativa:** manter o texto livre vazio (menos código; perde o atalho de dois toques e a lista mostra "Endereço" quando o cliente não escreve nada).

## 4. UF como select

- **Hoje:** campo somente leitura com "AL"; o site manda sempre `uf: "AL"`.
- **Recomendação:** **não virar select.** Só Alagoas é aceita ([[enderecos-entrega]]), então um select teria uma opção só e convidaria a escolher o que a API recusa. Mantém o campo fixo "AL", somente leitura.
- **Alternativa:** select com as 27 UFs que, ao escolher outra, mostra "Por enquanto só entregamos em Alagoas." e não deixa salvar. Só vale se o Diego pretende abrir outros estados.

## 5. Aviso de fora da área

- **Hoje:** o endereço fora da área é salvo e ganha o selo "Fora da área" na lista; a Geladeira e o checkout mostram "Ainda não entregamos neste endereço". O formulário não avisa na hora de salvar.
- **Recomendação:** avisar **depois de salvar**, como a spec: ao voltar à lista, um aviso no topo (na implementação: "Endereço fora da área de entrega. No momento, ainda não atendemos esta região. Escolha outro endereço.") com o selo no cartão. O site nunca calcula a área; a API devolve o resultado. O frete é calculado no nosso servidor (`MAPS_ADAPTER=local`), sem custo de mapas.
- **Alternativa:** avisar **antes de salvar**, ao completar o CEP e o número, com uma consulta de cotação à API. Mais gentil, mas gasta uma chamada por tentativa (o limite por conta de [[qualidade-compra]] passa a contar) e o resultado só é confiável com rua e número completos.

## 6. Tela de dados pessoais

- **Hoje:** `/conta` mostra o cartão "Meus dados" só para leitura; não há botão "Editar" nem a rota `/conta/dados-pessoais`.
- **Recomendação:** implementar a spec [[dados-pessoais]] como está: botão "Editar" no cartão, tela com nome, telefone (opcional) e data de nascimento editáveis, e-mail só leitura, "Salvar alterações" ("Perfil atualizado") e "Cancelar". Sem CPF. Depois de salvar volta a `/conta`; se veio do checkout por falta da data, volta ao checkout. A API não muda.
- **Alternativa:** edição direta no cartão da Conta, sem tela nova. Menos navegação, mas foge do desenho da tela 19 e do fluxo do checkout.

## 7. Chapéu de lúpulo no avatar (decisão do Diego, marca)

- **Aplicado em 27/12:** o avatar da Conta mostra a arte do lúpulo de cartola, decorativa e sem foto do cliente. O texto abaixo guarda o raciocínio.
- **Arte de origem** (fora do repositório): `Imagens/figma/logos/logo-simbolo.png` (761 x 761, com transparência) e `logo-simbolo-removebg-preview.png` (500 x 500). O desenho de referência do avatar é `Imagens/design correto/conta_correto.png`; o `conta_rica_correto.png` mostra um ícone de pessoa, que não vale.
- **Antes:** o avatar usava um ícone de lúpulo da biblioteca de ícones.
- **Recomendação:** usar a **imagem da marca** (arte fixa, sem foto do cliente) assim que o Diego entregar o arquivo; até lá, manter o ícone atual e não bloquear nada.
- **Alternativa:** declarar o ícone como definitivo e tirar o "chapéu" da spec.

## Resumo para decidir

| # | Recomendação | Quem decide |
| --- | --- | --- |
| 1 | Tela de editar endereço | Vetável |
| 2 | Manter "Tornar principal" no cartão e a caixa no editar | Vetável |
| 3 | Apelido com "Casa", "Trabalho" e texto livre | Vetável |
| 4 | UF fixa "AL", sem select | Vetável |
| 5 | Avisar fora da área depois de salvar | Vetável |
| 6 | Tela de dados pessoais como na spec | Vetável |
| 7 | Arte do lúpulo de cartola no avatar (aplicada em 27/12) | Vetável |

Candidatos a ADR: nenhum.
