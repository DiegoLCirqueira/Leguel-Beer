---
tipo: roteiro
atualizado: 2026-12-24
tags:
  - inbox
---

# Roteiro de conferência das telas (para o Diego, no celular)

Checklist curto para a **conferência visual** pendente do [[plano-de-encerramento]] (seção 0.2). Cada linha é uma tela; marque **ok** ou **ajustar** e escreva o ajuste em poucas palavras. No fim, devolva a lista inteira numa mensagem só: a banda corrige em PRs pequenos, em lote por tema. A relação completa das telas e estados está em [[inventario-telas]].

## Como conferir

- **Site publicado:** `https://leguele-web.vercel.app`, no celular (ou no navegador com a janela estreita, ~390 px de largura).
- **Local:** `pnpm dev` na raiz, depois `http://localhost:3000` (o banco local precisa estar de pé: `pnpm db:start`). Útil para ver o que ainda não foi publicado.
- Entre como **cliente** para as telas de compra e como **admin** (o e-mail de `ADMIN_EMAIL`) só para a tela de admin. Dados de demonstração são fictícios; não use cartão real.
- Ordem sugerida: do primeiro acesso até a compra, como um cliente faria.

## O que olhar em toda tela

- **Visual:** alinhamento, espaços, tamanho dos toques (dedo cabe?), nada cortado nem sobreposto, igual ao design aprovado.
- **Texto:** erros de português, tom da marca, nada de "venda real", "entrega" ou "cliente" no sentido de comércio de verdade (é portfólio, sem fins lucrativos).
- **Contraste sobre foto:** texto e botões legíveis sobre as imagens (boas-vindas, início, produto, geladeira); nos dois extremos, foto clara e foto escura.
- **Fluxo:** o botão leva ao lugar certo, o "voltar" funciona, o estado de erro, de vazio e de carregando faz sentido.

## Telas

| # | Tela e rota | Olhar especialmente | Marque: ok / ajustar (e o que) |
| --- | --- | --- | --- |
| 1 | **Maioridade** `/maioridade` | Pergunta clara; "Tenho 18 anos ou mais" e a saída para menor; sem foto estourada; contraste do texto | |
| 2 | **Boas-vindas** `/boas-vindas` | Foto de fundo (desfocada) e contraste do título e dos botões; entrar e criar conta visíveis | |
| 3 | **Entrar** `/entrar` | Campos, erro de senha errada, link de recuperar senha. (O login **não muda** de design.) | |
| 4 | **Criar conta** `/criar-conta` | Nome, e-mail, data de nascimento, senha; mensagens de erro de cada campo; caixas de aceite dos Termos e da Privacidade; menor de 18 anos é barrado | |
| 5 | **Catálogo** `/catalogo` | As 16 cervejas, filtros, foto e preço de cada cartão, rolagem suave, barra de abas no rodapé | |
| 6 | **Produto** `/catalogo/<cerveja>` | Foto, amargor, notas de sabor, descrição, "Adicionar ao pedido"; contraste do texto sobre a foto | |
| 7 | **Geladeira** `/geladeira` | Itens, quantidades (+ e −), subtotal, vazia (mensagem), indicador de frete, botão para o resumo, sem rolagem inesperada | |
| 8 | **Finalizar pedido** `/checkout` | Resumo, escolha de **entrega ou retirada**, endereço, frete e total, aviso de que o pagamento é só visual | |
| 9 | **Pagamento confirmado** `/pedido/<id>/confirmado` | Mensagem de portfólio (sem cobrança), número do pedido, botão para "Meus pedidos" | |
| 10 | **Meus pedidos** `/conta/pedidos` (e o detalhe) | Lista do mais recente ao mais antigo, estado de cada pedido, lista vazia, detalhe com itens e valores | |
| 11 | **Conta e endereços** `/conta`, `/conta/enderecos` (e novo) | Dados da conta, avatar (ícone ou o chapéu, se você entregou), lista de endereços, **novo endereço** com CEP, erro de CEP inválido | |
| 12 | **Termos e Privacidade** `/termos`, `/privacidade` | Moldura e leitura no celular; **texto legal** com data de nascimento e aviso de portfólio (#611); data de atualização visível | |
| 13 | **Admin** `/admin` (como admin) | Painel, estoque, produtos, pedidos e entrega; usável no celular; **cliente comum não entra** (cai em 403 ou volta) | |

## Também vale uma olhada rápida

- **Início** `/` (herói com as três garrafas) e a **barra de abas** que acompanha as telas da loja.
- **Página não encontrada** (digite `/qualquer-coisa`) e a tela de **erro**.
- **Recuperar e nova senha** (`/recuperar-senha`, `/nova-senha`) e **Entregas** (`/entregas`).

## Pendências antigas que a conferência pode fechar

Do [[plano-de-encerramento]], item 8: "Retirada" e o "R$ 150" fixo (frete grátis) no texto, logo e arte, piso de 9 px nos textos pequenos, moldura da Geladeira, fotos de rótulos de terceiros (LB-124) e o **chapéu do avatar**. Para cada uma, escreva só **manter** ou **mudar para ...**.

## Como devolver

Uma mensagem numerada, por tela: `7: ajustar, o botão "Resumo" some atrás da barra de abas`. A banda agrupa por tema (visual, texto, contraste, fluxo) e abre PRs pequenos, respeitando o orçamento de deploys da Vercel (100 por dia). Texto legal e qualquer mudança de marca continuam decisões suas.
