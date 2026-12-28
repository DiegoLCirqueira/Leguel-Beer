---
status: pronto
modulo: catalogo
card-notion: LB-39
prioridade: P2
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
---

# Chamada do Clube na home (LB-39)

> [!info] Opção B aplicada (27/12), vetável pelo Diego
> O Orchestrator mandou seguir com a **opção B** deste rascunho: "Em breve" neutro, sem promessa e sem link. O Clube em si (planos, preço, assinatura) continua Pós-MVP ([[mvp-corte]], épico E14). As opções descartadas estão no fim.

## História de usuário

- **Como** visitante na home
- **Quero** saber que a Leguelé prepara um clube
- **Para** conhecer a novidade sem ser levado a algo que ainda não existe

## Cenários

```gherkin
# language: pt
Funcionalidade: Chamada "Em breve" do Clube na home

  Cenário: Ver a chamada
    Dado que abro a home num celular de 412 x 915
    Então vejo "Clube do Leguelé" com o selo "Em breve"
    E não vejo preço, plano, desconto, benefício nem data

  Cenário: A chamada não é tocável
    Dado que abro a home num celular de 412 x 915
    Quando toco na chamada ou navego pela home com o teclado
    Então nada acontece e a chamada não recebe foco

  Cenário: A home continua cabendo na primeira tela
    Dado que abro a home num celular de 412 x 915 com destaques
    Então a chamada e a faixa "Direto de Maceió/AL" ficam inteiras acima da barra de abas
    E a página não rola na vertical por causa da chamada

  Esquema do Cenário: Telas com menos de 880 px de altura
    Dado que abro a home num celular de <tela>
    Então a chamada não aparece
    E a home fica igual à de antes da chamada, com a mesma altura

    Exemplos:
      | tela      |
      | 390 x 844 |
      | 360 x 640 |

  Cenário: Home sem destaques
    Dado que nenhuma cerveja ativa está em destaque
    Quando abro a home num celular de 412 x 915
    Então a chamada continua visível
```

## Regras de negócio

- **Texto exato:** "Clube do Leguelé" (o nome da tela de design) e o selo "Em breve". Nada mais. É marca, vetável pelo Diego.
- **Sem link, sem botão, sem foco, sem rota `/clube`** e sem parecer clicável (sem seta, sem cursor de mão). Texto simples, sem `role="status"` nem `role="alert"`.
- **Lugar:** uma linha entre os destaques e a faixa de confiança.
- **Altura:** uma linha só, com até 32 px. O espaço sai do herói, que é flexível; o herói não fica menor que o mínimo atual (`min-h-[13.5rem]`).
- **Só aparece com 880 px de altura ou mais** (decisão do Orchestrator em 27/12, vetável). Abaixo disso some por CSS, sem ocupar espaço e sem ser lida pelo leitor de tela. Vale a altura **visível** do navegador: num celular grande, as barras do navegador podem deixá-la abaixo de 880 px e esconder a chamada.
  - **Por quê:** a home tem o compromisso de caber na primeira tela. Medido com os dados reais do seed, em 390 x 844 sobram só cerca de 3 px, e a chamada precisa de até 32 px.
- Conteúdo estático: sem chamada à API e sem dado do cliente.
- Sai da home, ou muda, quando o épico do Clube for planejado.

> [!question] Alternativa que fica com o Diego
> Aceitar que a home **role** e mostrar a chamada em **todo** celular. Ganho: mais gente vê o Clube. Custo: a home deixa de caber na primeira tela em aparelhos como o de 390 x 844, e os testes que garantem isso mudam. **Recomendada: manter como está**, porque a chamada só anuncia algo que ainda não existe.

## Referência visual

`Imagens/figma/telas/10-clube-do-leguele.png` (fora do repositório; imagem aberta em 27/12). **Vale só:** o nome "Clube do Leguelé", a **coroa** em contorno verde-limão e o fio claro em volta do cartão, com os tokens de `globals.css`.

**Não vale, porque promete o que não existe:** os planos Mensal (R$ 39,90), Trimestral (R$ 109,90) e Anual (R$ 379,90), "Assinar agora", "Quero assinar", "Benefícios exclusivos!", os seis benefícios (descontos, frete grátis, acesso antecipado, edições limitadas, pontos e conteúdos) e a barra com "Mix & Match" e "Carrinho". O desenho ainda diverge da [[visao]], que fala em plano **Semestral**, não Anual: fica para o épico.

## Seams de teste

- **Componente** (Vitest): mostra os dois textos; não tem link, botão nem `tabindex`; axe sem violação.
- **E2E:** em 412 x 915, a chamada aparece e tudo cabe acima da barra de abas (estende `home-destaques.spec.ts`); em 390 x 844 e 360 x 640, a chamada não aparece e os testes atuais seguem sem mudança; no limite, 879 px esconde e 880 px mostra.

## Fatia

| Dono | O que entrega |
| --- | --- |
| Front | Componente em `components/ui`, com vitrine em `/dev/tokens`, e o uso na home (1 ponto) |

## Fora de escopo

- Tela, planos, preço, assinatura e cobrança do Clube (E14, Pós-MVP).
- Lista de espera por e-mail: coleta dado pessoal.
- Banner com a arte do Clube ([[banner-da-home]]).

## Opções descartadas

- **A. Não fazer agora:** válida, mas o Orchestrator pediu a chamada.
- **C. Chamada com benefícios:** promete regras que a [[visao]] deixa em aberto.
- **D. "Em breve" com lista de espera:** exige guardar e tratar e-mail (LGPD).

Candidatos a ADR: nenhum.

## Decisões relacionadas

- [[visao]], [[mvp-corte]], [[home-topo]], [[destaques-home]], [[banner-da-home]]
