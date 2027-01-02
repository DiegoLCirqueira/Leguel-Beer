---
tags: [inbox, decisoes]
atualizado: 2027-01-02
---

# Decisões do Diego

Desde 02/01/2027 o Orchestrator decide o que aprovar no projeto e só chama Diego quando for muito necessário. Histórico em [[decisoes-historico-ate-2027-01-01]].

## Só Diego resolve (nada disso trava a fila atual)

| Assunto | O que falta | Enquanto isso |
| --- | --- | --- |
| Login Google e Facebook (LB-26) | Criar os apps no Google e na Meta e pôr os segredos no Supabase | Provedor sem configuração fica oculto |
| Receitas (LB-43) | 15 harmonizações e ingredientes de Carnaval, Maceió IPA, Kölsch e Comendador; conferir rótulos de Cupuaçu, Cajupá e Avermelhou, que mostram outras marcas | Fica "a confirmar", sem inventar |
| Excluir conta em produção (LB-23) | Chave de serviço, se o banco recusar apagar no Auth | Flag desligada, exclusão por e-mail |
| Monitor de /health e backup do Supabase | Conta no serviço gratuito; plano e local dos dumps | Smoke manual |
| Mudanças em workflow do CI | Credencial com escopo `workflow`, ou editar pela interface | CI atual |
| Encerramento do projeto | Data e forma de apagar os dados de demonstração | Sem data |

## Decididas em 02/01 (vetáveis)

| Assunto | Decisão | Por quê |
| --- | --- | --- |
| [[ADR-019-criacao-do-pedido-serializada-por-cliente]] | Aceito | Coberto por testes, em produção desde 15/12 |
| [[ADR-025-limites-de-requisicao-em-memoria-por-instancia]] | Aceito | Sem custo; suficiente para portfólio |
| Migration de cupons em produção | Aprovada, só com backup antes, as duas revisões e API e site prontos | Não apaga dado; troca uma regra da tabela de pedidos. Depois do primeiro pedido com desconto, só se corrige para a frente |
| Migration LB-43 | Segue autorizada, com backup e [[roteiro-migration-lb43]] | Aditiva |
| Arte do avatar | Usado o lúpulo de cartola, o mesmo mascote do logo (#714) | A origem do arquivo não está anotada; se não for sua, me diga |
| Banner | Fica o do topo do catálogo; o da home vira alternativa guardada | A home cabe sem rolar |
| Texto da Privacidade (download dos dados) | Correção aprovada, sem novo aceite | O texto atual está errado desde o #692 |
| Exclusão de conta | Flag desligada | Permissões não validadas |
| LB-79 e majors de dependências | Adiados | Sem ganho agora |
| Merge | DevOps executa por ordem do Orchestrator, com as quatro condições do [[ADR-006-merge-por-agentes]] | Regra vigente |

As decisões vetáveis anteriores (itens 36 a 61 do histórico) ficam confirmadas como aplicadas.
