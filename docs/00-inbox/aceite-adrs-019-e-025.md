---
tipo: decisao
status: concluido
atualizado: 2027-01-02
tags:
  - inbox
  - adr
---

# Aceite dos ADRs 019 e 025 (texto para o Diego)

> [!success] 02/01/2027
> Os dois foram aceitos pelo Orchestrator, por delegação de Diego. Com isso são 23 ADRs aceitos e dois substituídos. O texto abaixo é o registro da proposta, como foi escrito antes do aceite.

> [!note] Conferência de 01/01/2027
> Naquela data ambos seguiam propostos. O prazo de dezembro é histórico. Não havia aceite registrado. Ver [[revisao-adrs-2027-01-01]] e [[decisoes-pendentes-do-diego]].

Na data da proposta, dois ADRs estavam **propostos**. Aceitar muda **só o campo `status`** (de `proposto` para `aceito`) e a data; nenhum texto de decisão é editado. Se discordar de algum, a decisão muda por um ADR novo, e o antigo vira `substituído`. Isto está no [[plano-de-encerramento]] (item 6, até 20/12). **Esta nota não aceita nada:** quem aceita é o Diego, que responde "aceito" ou "veto" por ADR.

## ADR-019: criação do pedido serializada por cliente

- **Link:** [[ADR-019-criacao-do-pedido-serializada-por-cliente]] (proposto pelo Back em 16/11).
- **Em uma frase:** criar pedido roda numa transação do Postgres que primeiro trava o cliente (`pg_advisory_xact_lock`) e depois as cervejas, em ordem de id.
- **O que você ganha:** no máximo um pedido "Aguardando pagamento" por cliente (mesmo com duas abas e chaves diferentes), nenhuma venda além do estoque e a mesma chave repetindo a mesma resposta, tudo no banco, sem Redis nem fila (compatível com [[ADR-002-hospedagem-api]]).
- **O que custa:** a transação segura uma conexão por alguns milissegundos e a Geladeira revalidada e a cotação do frete usam transações próprias (duas conexões por criação, com o pool atual); se um número "#LB" colidir, a transação é refeita até 3 vezes.
- **Já comprovado desde a proposta:** teste de ponta a ponta do fluxo do pedido e do **duplo clique** (mesma chave e chaves de duas abas deixam um pedido só; mutações vistas falharem, `94ef97c4`), a produção em uso desde 15/12 e o README da API com o fluxo e o `PENDING_ORDER` (`7cb1536a`).
- **Recomendação do Spec:** **aceitar.** A decisão é difícil de reverter, está validada por testes e não há alternativa melhor sem serviço novo (a restrição única parcial não cobre os 30 minutos de validade).
- **Se vetar:** o Back propõe outra estratégia de serialização; o pedido não pode ficar sem garantia contra a venda em dobro.

## ADR-025: limites de requisição em memória, por instância

- **Link:** [[ADR-025-limites-de-requisicao-em-memoria-por-instancia]] (proposto pelo Spec em 16/12).
- **Em uma frase:** os limites por IP e por conta (30 por minuto nas escritas do admin, 10 por minuto em pedido e endereço) guardam a contagem na memória de **cada instância** da função na Vercel, sem Redis.
- **O que você ganha:** zero custo e zero conta nova (item 4 da política de autonomia), compatível com o ambiente sem processos de longa duração; freia rajada e protege a cota do frete e o banco.
- **O que custa:** o número "30 por minuto" vale **por instância quente**, não no total; instância fria começa em zero. Serve como sinal, não como garantia de teto exato, e o 429 aparece no log ([[observabilidade-producao]]).
- **Recomendação do Spec:** **aceitar para a entrega de 23/12** (portfólio, sem pedido nem pagamento real). Se um dia entrar tráfego ou pedido real, um ADR novo escolhe o armazenamento compartilhado, e isso será decisão de custo do Diego.
- **Se vetar:** a alternativa é Redis gerenciado, Upstash ou tabela no banco, que é serviço ou custo novo; não cabe no Hobby sem decisão sua.

## Como responder

"ADR-019: aceito" e "ADR-025: aceito" (ou "veto" com o motivo). Depois, o Orchestrator abre um PR de docs que só troca `status: proposto` por `status: aceito`, com a data, e atualiza o [[mapa-do-projeto]]; o Reviewer confere que **nenhuma outra linha** do ADR mudou.
