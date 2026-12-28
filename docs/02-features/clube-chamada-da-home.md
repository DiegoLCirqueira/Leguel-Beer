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
    Dado que abro a home num celular de 390 x 844
    Então vejo "Clube do Leguelé" com o selo "Em breve"
    E não vejo preço, plano, desconto, benefício nem data

  Cenário: A chamada não é tocável
    Quando toco na chamada ou navego pela home com o teclado
    Então nada acontece e a chamada não recebe foco

  Esquema do Cenário: A home continua cabendo na primeira tela
    Dado que abro a home num celular de <tela> com destaques
    Então a chamada e a faixa "Direto de Maceió/AL" ficam inteiras acima da barra de abas
    E a página não rola na vertical por causa da chamada

    Exemplos:
      | tela      |
      | 390 x 844 |
      | 412 x 915 |

  Cenário: Tela baixa
    Dado que abro a home num celular de 360 x 640
    Então a chamada não aparece
    E a altura da página é a mesma de antes da chamada

  Cenário: Home sem destaques
    Dado que nenhuma cerveja ativa está em destaque
    Quando abro a home num celular de 390 x 844
    Então a chamada continua visível
```

## Regras de negócio

- **Texto exato:** "Clube do Leguelé" (o nome da tela de design) e o selo "Em breve". Nada mais. É marca, vetável pelo Diego.
- **Sem link, sem botão, sem foco, sem rota `/clube`** e sem parecer clicável (sem seta, sem cursor de mão). Texto simples, sem `role="status"` nem `role="alert"`.
- **Lugar:** uma linha entre os destaques e a faixa de confiança.
- **Altura:** uma linha só, com até 32 px. O espaço sai do herói, que é flexível; o herói não fica menor que o mínimo atual (`min-h-[13.5rem]`).
- **Telas com menos de 800 px de altura:** a chamada some por CSS. Nelas a home não tem folga, e esconder é melhor do que empurrar os destaques. O limite de 800 px é ponto de partida: o Front ajusta medindo, desde que os cenários de tamanho passem.
- Conteúdo estático: sem chamada à API e sem dado do cliente.
- Sai da home, ou muda, quando o épico do Clube for planejado.

> [!warning] Não medido
> Não medi se 32 px cabem em 390 x 844. Se o herói já estiver no mínimo nessa tela, o Front reduz os espaços entre os blocos; se ainda assim não couber, para e avisa o Orchestrator, em vez de deixar a home rolar.

## Referência visual

`Imagens/figma/telas/10-clube-do-leguele.png` (fora do repositório; imagem aberta em 27/12). **Vale só:** o nome "Clube do Leguelé", a **coroa** em contorno verde-limão e o fio claro em volta do cartão, com os tokens de `globals.css`.

**Não vale, porque promete o que não existe:** os planos Mensal (R$ 39,90), Trimestral (R$ 109,90) e Anual (R$ 379,90), "Assinar agora", "Quero assinar", "Benefícios exclusivos!", os seis benefícios (descontos, frete grátis, acesso antecipado, edições limitadas, pontos e conteúdos) e a barra com "Mix & Match" e "Carrinho". O desenho ainda diverge da [[visao]], que fala em plano **Semestral**, não Anual: fica para o épico.

## Seams de teste

- **Componente** (Vitest): mostra os dois textos; não tem link, botão nem `tabindex`; axe sem violação.
- **E2E:** estende os testes de `home-destaques.spec.ts` que já medem 390 x 844 e 412 x 915 contra a barra de abas; acrescenta 360 x 640 sem a chamada.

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
