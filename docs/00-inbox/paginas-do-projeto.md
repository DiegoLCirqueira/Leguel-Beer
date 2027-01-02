---
tags: [inbox, andamento]
atualizado: 2027-01-01
---

# Páginas do projeto · 01/01/2027

> [!info] Pausa de 01/01
> [[fila-priorizada-telas-2026-12-31]] contém os resultados e lacunas de cada tela. O banner do catálogo vem primeiro. A alternativa na home é local. Conta ainda exige sessão autenticada. Cupons está simulado na web. Login social tem componentes sem provedor ativo. LB-79 tem proposta visual e implementação adiada. Nenhum PR aberto no corte.

## Base já implementada

Entrada e conta (Maioridade, Boas-vindas, Entrar, Criar conta, Confirmar e-mail, Recuperar/Nova senha, Conta, Dados pessoais, Endereços) · Legais (Termos, Privacidade, Entregas) · Loja (Início, Catálogo com busca, Produto, Geladeira, Checkout, Pagamento confirmado) · Pós-compra (Meus pedidos, Detalhe, Comprar novamente, linha do tempo) · Admin (Painel, Estoque, Cervejas, Pedidos, Entrega, Categorias) · Estados (404/500, esqueletos, vazios) · Baixar meus dados (LB-23, parte exportar)

## Próximas entregas

Começar pelo banner do catálogo e avatar. Conferir a ordem, as branches e as duas aprovações em [[handoff]]. Abas de produto, números do Admin, ajustes de Privacidade, aviso de cookies, chamada do Clube e Segurança e Suporte têm trabalho em branches. Conferir a publicação antes de marcar como entregue.

Cupons no checkout e no Admin, login social e exclusão de conta seguem em desenvolvimento ou preparação. Ver [[cupons]], [[inventario-telas]] e [[decisoes-pendentes-do-diego]].

## Revisão visual

O Front compara a tela com a spec, os componentes da marca e a arte aprovada. Se faltar referência ou se uma tela existente tiver problemas de hierarquia, leitura, toque, contraste ou coerência, registrar o problema e encaminhar ao Orchestrator.

O Orchestrator pede uma imagem por vez ao chat **Projeto Leguelé Beer**, com referência visual sem dados privados, viewport base 390 × 844 e requisitos da tela. O Front registra a versão e aprova ou indica correções específicas. Repetir no mesmo chat até a aprovação. Depois implementar em worktree próprio e comparar a captura com a arte entre 360 e 430 px, inclusive estados de erro, carregamento e vazio. Mudanças de escopo, marca e conteúdo continuam com Diego.

Primeira lacuna identificada em 30/12: lista e criação de cupons no Admin. O chat já tem artes de Início e Minha Conta. Evitar refazer telas aprovadas sem motivo documentado.

## Fora do escopo vigente

Offline, desktop dedicado, favoritos, Mix & Match, avaliações e várias fotos por cerveja.
