---
tipo: arquitetura
status: ativa
atualizado: 2026-12-16
---

# Roteiro de demonstração: 5 minutos (16/12/2026)

Roteiro para apresentar o portfólio em produção, na ordem em que o visitante vive o site e depois o painel do admin. Complementa a [[checklist-producao]] (o ambiente está pronto?) e o [[runbook-de-incidentes]] (algo quebrou?). Sem senha nem segredo aqui.

> [!warning] Nada é cobrado
> O pagamento é só visual ([[ADR-020-aviso-de-portfolio-no-pagamento]], mantido pelo [[ADR-024-fluxo-direto-a-pagamento-confirmado]]): não há gateway, cobrança, dado de cartão nem Pix real. "Cartão, Pix e Boleto" são só o rótulo da escolha, e a tela de "Pagamento confirmado" traz o aviso de projeto sem fins lucrativos. Mesmo assim, **não digite dado real** (CPF, cartão, endereço de verdade) durante a demonstração: use os dados de teste abaixo.

## Endereços

- Site: `https://leguele-web.vercel.app`
- API (só para mostrar, se perguntarem): `https://leguele-api.vercel.app/health` (devolve `status`, `database` e `version`) e a documentação de erros em `apps/api/README.md`.
- Código: repositório `DiegoLCirqueira/Leguel-Beer`.

## Contas de demonstração

| Papel | Uso | Senha |
| --- | --- | --- |
| Cliente de demonstração | passos 2 a 8 | **combinar com o Diego** |
| Admin | passos 9 a 12 | **combinar com o Diego** |

- Combinar com o Diego, antes, quais e-mails serão usados e quem digita a senha. Nunca escrever a senha em nota, mensagem, commit, PR ou tela compartilhada.
- O cadastro novo pede **confirmar o e-mail** (o link volta para `/auth/confirmar`), então demonstrar o cadastro só com um e-mail que se consiga abrir na hora. Mais seguro: mostrar a tela de cadastro (`/criar-conta`) sem enviar e entrar com a conta de demonstração já confirmada.

## Antes de começar (2 minutos, fora do palco)

1. Rodar `~/leguele/scripts/smoke-producao.sh`: tem de dar 4 de 4 OK.
2. `https://leguele-api.vercel.app/health` com `database: up` (também acorda o banco; ver o risco de pausa em [[limites-e-custos-free]]).
3. Abrir os dois projetos na Vercel: último deploy **Ready**, sem "rate limited".
4. Entrar uma vez com a conta de demonstração e conferir que há **cerveja com estoque** (Admin > Estoque): sem estoque o pedido do passo 6 falha. Se faltar, repor pelo admin antes.
5. Deixar a Geladeira do cliente **vazia** e sem pedido pendente (um pedido aguardando pagamento bloqueia o seguinte, `PENDING_ORDER`).
6. Janela do navegador em tamanho de celular (o site é mobile-first), em aba anônima ou perfil limpo, para o portão de idade aparecer.

## Roteiro (5 minutos)

| Min | Passo | URL | O que mostrar |
| --- | --- | --- | --- |
| 0:00 | 1. Maioridade | `/maioridade` | O portão de 18+ que aparece na primeira visita (qualquer página redireciona para `/maioridade?retorno=...`). Tocar em **"Sim, tenho 18 anos ou mais"** (o outro botão é "Não") |
| 0:30 | 2. Cadastro ou entrada | `/criar-conta`, `/entrar` | Formulário de cadastro (Nome completo, E-mail, Senha, Confirmar senha, Data de nascimento e a caixa "Li e concordo com os Termos de Uso e Política de Privacidade"; links para `/termos` e `/privacidade`) e botão **"Criar conta"**; entrar com a conta de demonstração pelo botão **"Entrar"** (título "Entrar na sua conta") |
| 1:00 | 3. Catálogo | `/catalogo` | Vitrine das cervejas, destaque, selo Esgotado; abrir uma cerveja em `/catalogo/<slug>` (ex.: `jaragua-hazy-ipa`) |
| 1:30 | 4. Geladeira | `/geladeira` | Adicionar 2 cervejas com o "+" (botão **"Adicionar"** em cada card) ou "Adicionar ao pedido" na página da cerveja; a Geladeira é o carrinho e fica salva na conta. Com itens, aparece o botão **"Resumo"** (leva ao checkout) |
| 2:00 | 5. Endereço e frete | `/conta/enderecos/novo`, `/checkout` | Cadastrar o endereço de teste (CEP de Alagoas, abaixo; botões **"Buscar CEP"** e **"Salvar endereço"**, título "Novo Endereço"); ao salvar, volta para "Meus Endereços" (`/conta/enderecos`), então abrir `/checkout` em seguida; o frete aparece calculado, e fora da área de entrega o sistema avisa |
| 2:30 | 6. Pedido | `/checkout` | Título "Finalizar Pedido": escolher **Entrega** (o endereço cadastrado aparece como opção) ou Retirada, a forma de pagamento (**Cartão**, **Pix** ou **Boleto**, só rótulo) e tocar em **"Finalizar pedido"** |
| 3:00 | 7. Pagamento confirmado | `/pedido/<id>/confirmado` | Título "Pagamento confirmado" com o aviso de projeto sem fins lucrativos; links "Meus pedidos" e "Voltar ao catálogo"; estoque já baixou |
| 3:30 | 8. Meus pedidos | `/conta/pedidos` | A lista ("Meus pedidos", com o filtro "Filtrar por status") e, ao tocar no pedido, o "Detalhe do pedido" (`/conta/pedidos/<id>`), com o acompanhamento |
| 4:00 | 9. Admin: Resumo | `/admin` | Título "Painel" (menu: Resumo, Produtos, Estoque, Pedidos): cartão "Pedidos de hoje", que já mostra o pedido recém-criado |
| 4:15 | 10. Admin: Estoque | `/admin/estoque` | O saldo da cerveja comprada diminuiu e o movimento ficou no histórico |
| 4:30 | 11. Admin: Pedidos | `/admin/pedidos` | A fila; abrir o pedido ("Pedido #LB...") e avançar o status pelos botões **"Iniciar preparo"**, depois **"Saiu para entrega"** e **"Marcar como entregue"** (o botão "Cancelar pedido" fica fora da demonstração) |
| 4:45 | 12. Admin: Entrega | `/admin/entrega` | Não há item no menu: chegar pelo cartão **"Configurações de entrega"** no fim de `/admin` (ou pela URL). Título "Configurações de entrega": taxa base, valor por km, raio máximo e o botão "Simular"; não tocar em "Salvar" |

Dados de teste do passo 5: CEP de Maceió/AL, que começa com 57 (por exemplo `57035-000`), rua e número inventados. O CEP é consultado no ViaCEP só com os 8 dígitos; o endereço **não** vai a nenhum serviço de mapas (cálculo local no servidor).

Se sobrar tempo: `/admin/cervejas` (cadastro, foto e destaque) e o `/health` da API.

## O que NÃO clicar nem fazer

- **Não** cancelar o pedido do cliente: o cliente não cancela pela API; quem cancela é o admin, e o cancelamento devolve estoque. Só faça se for combinado e esteja claro o efeito.
- **Não** apagar nem desativar cerveja, nem zerar estoque, nem editar o frete em `/admin/entrega` na hora (afeta quem for testar depois). Mostrar sem salvar.
- **Não** colar chaves, tokens ou a senha do admin em tela compartilhada; **não** abrir as variáveis de ambiente da Vercel ou do Supabase durante a apresentação.
- **Não** usar o Swagger em produção (`/docs` não existe lá, de propósito).
- **Não** apertar "Redeploy" na Vercel nem rodar migration ao vivo.
- **Não** prometer envio, e-mail ou cobrança: a resposta de confirmar o pagamento diz `emailEnviado: false` (sem provedor de e-mail no MVP).

## Plano B

| Sintoma | O que fazer |
| --- | --- |
| Smoke falha ou `/live` fora | Esperar 1 minuto e rodar de novo (já houve falha só por suspensão do Mac). Se persistir, [[runbook-de-incidentes]] |
| Site abre, mas catálogo ou Geladeira vazios | API ou banco fora: `/health`; se `database` não for `up`, ver se o projeto do Supabase está **Paused** (painel, "Restore project", alguns minutos); ver [[limites-e-custos-free]] |
| Deploy ruim logo antes (erro de execução, página de erro) | **Rollback:** Vercel > projeto afetado > Deployments > último deploy bom > Promote to Production. Não gasta cota de deploy. Quem faz: Orchestrator ou Diego. Depois conferir o smoke ([[checklist-producao]], seção 10) |
| "rate limited" na Vercel | Não há como forçar deploy; o que está no ar continua funcionando. Não fazer merge durante a apresentação |
| Cadastro novo não recebe o e-mail de confirmação | Usar a conta de demonstração já confirmada |
| Pedido falha por estoque ou por pedido pendente | Admin > Estoque (repor) ou concluir o pedido pendente; senão, mostrar o restante pelo admin |
| Nada funciona | Mostrar o repositório e o `README.md` raiz (5 passos para rodar local), o CI verde da `main` e as notas desta pasta; a demonstração local roda com `pnpm dev` ([[checklist-producao]] não se aplica) |

## Depois da demonstração

- Anotar o pedido de teste criado e, se for o caso, deixar a Geladeira vazia e o estoque reposto para a próxima vez.
- Conferir que ninguém deixou a senha em lugar visível e avisar o Diego se a conta de demonstração precisar de troca.
