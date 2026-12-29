---
tags: [inbox, andamento]
atualizado: 2026-12-29
---

# Páginas do projeto (cópia do cartão do canvas)

Cópia de 29/12 do cartão "Páginas do projeto": o que foi feito, o que está aprovado aguardando PR, em andamento, spec pronta, só do Diego e fora de escopo. Ver [[handoff]] e [[inventario-telas]].

> **Esta cópia é de 27/12 à noite.** Depois dela, os PRs #702 a #709 foram abertos (docs) e as branches de código aprovadas seguem sem PR; o [[handoff]] tem o estado atual.

[29 lines total]
## 📱 Páginas do projeto (atualizado 27/12 à noite pelo Orchestrator)

_Legenda: ✅ na main e em produção · 🟢 pronto e APROVADO pelo Reviewer, aguardando push/PR (travado: item 52) · 🔵 em andamento · 🟡 spec pronta, código ainda não · ⏳ na fila · 🧑 depende de você · ➖ fora do escopo_

### ✅ FEITO (main + produção)
Entrada e conta (Maioridade, Boas-vindas, Entrar, Criar conta, Confirmar e-mail, Recuperar/Nova senha, Conta, Dados pessoais, Endereços) · Legais (Termos, Privacidade, Entregas) · Loja (Início, Catálogo com busca, Produto, Geladeira, Checkout, Pagamento confirmado) · Pós-compra (Meus pedidos, Detalhe, Comprar novamente, linha do tempo) · Admin (Painel, Estoque, Cervejas, Pedidos, Entrega, Categorias) · Estados (404/500, esqueletos, vazios) · Baixar meus dados (LB-23, parte exportar)

### 🟢 PRONTO E APROVADO, SÓ FALTA SUBIR (item 52: login do git)
- Banner do catálogo (LB-32) `5fd8b9f4`
- Avatar da Conta com o lúpulo de cartola `8d87c035`
- Abas Descrição/Ingredientes/Harmonização: API `37f62888` + web `4eb2e129` (migration aditiva; textos só onde há dado)
- Números do admin (LB-78) `7fac2db3`, em /admin/numeros (só contagens)
- Privacidade corrigida + versão 27/12 `af98c7c5`
- Teste de limite das categorias `6a73257a` e README da API `2549485b`
- 10 specs de docs aprovadas (Clube, números, banners adiado, textos LB-43, cupons, excluir conta, cookies, login social, Segurança/Suporte, inventário)

### 🔵 EM ANDAMENTO
- LB-39 Clube "em breve" na home (Front; medindo se cabe na 1ª tela)
- Cupons LB-53/80 (Back; regra do shared pronta, falta migration, rotas e telas)
- Tela de números do admin (Front, depois da API)

### 🟡 SPEC PRONTA, CÓDIGO NA FILA (ordem)
Login Google (LB-26) · Excluir conta (LB-23, atrás de flag desligada) · Segurança (trocar senha) e Suporte · cupom no checkout e no admin · cookies (só aviso informativo)

### 🧑 SÓ VOCÊ (veja a nota "Decisões pendentes", itens 52 a 59)
Login do git (push) · OK da migration de cupons em produção · chave de serviço do Supabase para excluir conta · apps do Google/Meta nos consoles · textos de harmonização de 15 cervejas · conferência visual final

### ➖ FORA DO ESCOPO
Página offline · Desktop dedicado · Favoritos · Mix & Match · Avaliações · Várias fotos por cerveja
