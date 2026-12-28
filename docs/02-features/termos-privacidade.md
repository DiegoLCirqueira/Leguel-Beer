---
status: pronto
conferido: 2026-12-16
modulo: acesso
card-notion: https://app.notion.com/p/3fd490a7ac7d815c9785f1be8cd09271
prioridade: P1
criado: 2026-10-29
atualizado: 2026-12-16
issues:
  - "#100 LB-22"
tags:
  - feature
---

# Termos, privacidade e entregas

> [!info] Origem
> Derivada do card do Notion **LB-22** (#100), que o Diego puxou do MVP+ para o MVP em 2026-10-29, na fase 1 do acesso, antes do cadastro ([[roteiro-mvp]]): os links "Termos de Uso" e "Política de Privacidade" de "Criar sua conta" ([[cadastro-login]]) precisam de destino. A página do projeto no Notion registra que os dados da empresa (CNPJ, endereço) são fictícios e que os pagamentos rodam em modo de teste ([[visao]]).

## História de usuário

- **Como** pessoa que visita a Leguelé Beer (cliente, convidado ou recrutador)
- **Quero** ler os termos de uso, a política de privacidade e as regras de entrega
- **Para** saber as regras do site e o que acontece com os dados que eu informo

## Cenários

```gherkin
# language: pt
Funcionalidade: Termos, privacidade e entregas

  Cenário: Rodapé com avisos e links
    Dado que confirmei a maioridade e estou com sessão iniciada
    Quando abro /conta e rolo até o fim
    Então vejo "Aprecie com moderação" e "Venda proibida para menores de 18 anos"
    E vejo os links "Termos de Uso", "Política de Privacidade" e "Entregas"
    E não vejo a razão social nem o CNPJ da empresa
    E em /, /catalogo, /entregas, /entrar e /criar-conta não vejo o rodapé

  Cenário: Termos abertos do cadastro não apagam o formulário
    Dado que preenchi parte de "Criar conta"
    Quando toco em "Termos de Uso"
    Então os Termos de Uso abrem numa nova aba
    E na aba do cadastro os campos continuam preenchidos

  Cenário: Páginas legais abrem sem a pergunta de maioridade
    Dado que não confirmei a maioridade
    Quando abro /termos ou /privacidade
    Então vejo a página pedida, sem a pergunta de maioridade

  Cenário: Entregas mostra os cartões e a fórmula do frete
    Dado que abro /entregas
    Então vejo os cartões "Área de entrega", "Raio" e "Frete grátis"
    E vejo a fórmula do frete com a taxa base, o valor por km e o frete grátis a partir do valor configurado
    E não vejo "Prazo médio" nem valores de frete por região

  Cenário: Páginas mostram a data da última atualização
    Dado que abro /termos, /privacidade ou /entregas
    Quando a página carrega
    Então vejo "Última atualização:" seguido da data da versão do texto
```

## Regras de negócio

- **Páginas:** `/termos` (Termos de Uso), `/privacidade` (Política de Privacidade) e `/entregas` (Entregas). Conteúdo estático, versionado no repositório, com a data da última atualização.
- **Sem aviso de portfólio, salvo nas telas de pagamento:** nenhuma outra página do site mostra faixa, nota ou texto dizendo que o site é um projeto de portfólio (decisão do Diego, 2026-10-30). Exceção de 16/11: as telas de pagamento levam o aviso de projeto sem fins lucrativos ([[pagamento]], [[ADR-020-aviso-de-portfolio-no-pagamento]]). Segunda exceção, de 21/11 (recomendação vetável do Spec): o rodapé do e-mail de confirmação do pedido repete esse aviso ([[email-pedido]]); o site continua sem aviso fora disso.
- **Rodapé:** só em `/conta`, `/termos` e `/privacidade`; sem rodapé na loja (`/`, `/catalogo` e demais páginas de compra), em `/entregas` nem nas telas de acesso (ver "Rodapé fora da loja e de /entregas" e "Rodapé fora das telas de acesso"): os avisos (texto em "Textos", linha "Rodapé, avisos", fonte única também para o checkout), e os links para as três páginas. A linha da empresa (razão social, CNPJ e cidade) sai do rodapé (decisão do Diego, 2026-10-31).
  - **Rodapé discreto:** pequeno, praticamente um detalhe (decisão do Diego, 2026-10-31). Por isso os links do rodapé têm área de toque de 24 px (WCAG 2.5.8, nível AA), e não os 44 px dos botões. É deliberado: não aumentar para 44 px.
- **Sem pergunta de maioridade** em `/termos` e `/privacidade`, para quem quer ler antes de entrar ([[maioridade-entrada]]). `/entregas` segue a regra normal.
- **Sem avisos nas telas de maioridade:** nem a pergunta de maioridade nem "Acesso não permitido" ([[maioridade-entrada]]) mostram os avisos do rodapé (decisões do Diego, 2026-11-02: "Acesso não permitido" na 1ª rodada, a pergunta na 2ª). Os avisos ficam só em `/conta`, `/termos`, `/privacidade` e no resumo do checkout. Os Termos e a Privacidade, aprovados sem mudança na inspeção, não mudam.
- **Rodapé fora das telas de acesso:** o Diego pediu "retire o footer de todas as páginas" (2026-11-03) e, avisado de que o rodapé tem os avisos legais e os links de Termos, Privacidade e Entregas, escolheu a opção A ("1- A"): retirar só das telas de acesso (`/entrar`, `/criar-conta`, `/recuperar-senha`, `/nova-senha` e `/auth/confirmar`). Continuava na loja, em `/conta` e nas páginas legais (a loja e `/entregas` saíram em 2026-11-08). Maioridade, acesso negado e boas-vindas já não tinham rodapé. Isso substitui a regra "Rodapé e rolagem" de 2026-11-02 (conteúdo mais rodapé em 100dvh). Os links dos Termos e da Privacidade continuam no aceite de `/criar-conta` ([[cadastro-login]]).
- **Rodapé fora da loja e de /entregas:** o Diego aprovou na inspeção "Home, catálogo, entregas: ok (retire o footer)" (2026-11-08), já avisado em 2026-11-03 de que o rodapé tem os avisos legais e os links. Sem rodapé em `/`, `/catalogo`, demais páginas de compra e `/entregas`; continua em `/termos`, `/privacidade` e `/conta`. Os avisos ("Aprecie com moderação." e "Venda proibida para menores de 18 anos.") e os links legais continuam em `/conta` e no resumo do checkout (abaixo). Na loja, a barra inferior fixa fica sem rodapé acima dela. Substitui, para a loja e `/entregas`, a regra de 2026-11-03 que mantinha o rodapé ali.
- **Boas-vindas sem rodapé:** além da pergunta de maioridade, a [[boas-vindas]] também fica sem o rodapé, porque não tem rolagem (decisão do Diego, 2026-10-30). Os links legais continuam nas páginas que têm rodapé e no aceite do cadastro. Consequência da decisão de 2026-11-08 (o Diego aceitou ao tirar o rodapé da loja): o convidado só vê os avisos em `/termos`, `/privacidade` e no checkout, porque `/conta` exige login.
- **Links do cadastro** abrem em nova aba.
- **Checkout:** o resumo do pedido mostra o primeiro aviso do rodapé e o link dos Termos de Uso. Vale quando o checkout existir; o teste entra com o LB-55 (#31, [[checkout]]).
- **Revisão jurídica:** fora do escopo, como no card. Os textos são de um projeto de portfólio.

## Páginas Termos de Uso e Política de Privacidade (design exato do Diego, 29/11)

> [!info] `Imagens/design correto/termos_correto.png` e `privacidade_correto.png`, prevalecem sobre as specs antigas e sobre o GPT; rotas `/termos` e `/privacidade`
> **Regra do texto legal (item 7, intocável):** o texto real de cada página (as seis seções de "Termos de Uso (`/termos`)" e as sete de "Política de Privacidade (`/privacidade`)", em "Textos") **fica íntegro, palavra por palavra e na ordem atual**, com a mesma data de "Última atualização:". **Só a moldura visual muda** (título, cartões, folhagens, tipografia). As **cinco seções dos Termos e as seis da Privacidade do mockup** ("Aceitação dos Termos", "Coleta de Dados", "Seus Direitos (LGPD)"...) e os textos delas **são exemplo e não valem**: vale o que está em "Textos".
> - **Cabeçalho e barra** ([[layout-loja]]): ícone de pessoa à esquerda, logo central menor, sem ícone da Geladeira (contador no selo da aba), folhagens nos cantos; barra de 3 abas **sem aba ativa**. O **rodapé continua em `/termos` e `/privacidade`** (regra de rodapé acima; o desenho não o mostra), abaixo do conteúdo e acima da barra.
> - **Título:** ícone (documento nos Termos, cadeado em escudo na Privacidade), uma linha vertical e o título em script, "Termos de Uso" e "Política de Privacidade", com a última palavra em verde-limão; o texto de apoio do desenho ("Confira nossos termos e condições de uso para continuar utilizando o app." e "Entenda como coletamos, usamos, armazenamos e protegemos os seus dados.") e o fio com o lúpulo. Esses dois textos de apoio são **decoração de moldura, não texto legal**; a frase dos Termos diz "app", e o termo do projeto é "site": **troca "app" por "site"** (vetável). "Última atualização:" com a data fica logo abaixo do apoio, como hoje.
> - **Seções em cartões numerados:** cada seção real vira um cartão com contorno verde-limão, o número num círculo (1, 2, 3...), o título da seção **como está no texto legal** (ex.: "Sobre este site.") e a seta de abrir. Tocar no cartão abre o texto dessa seção. O desenho mostra o texto da seção aberta num painel; **na tela real o texto abre dentro do próprio cartão**, logo abaixo do título (um painel separado no fim da lista esconderia a relação entre título e texto, e o aberto no fim exigiria rolar). **A primeira seção já vem aberta**; as outras, fechadas; mais de uma pode ficar aberta.
> - **Leitura completa e acessibilidade** (nada some): (1) **todo o texto está no HTML** da página, também sem JavaScript (cada cartão é um `<details>`/`<summary>` ou botão com `aria-expanded` e `aria-controls`, e o texto fica no documento); (2) o texto de uma seção fechada **continua achável** pela busca da página e **abre sozinho** quando a busca o encontra; (3) um link com âncora (`/privacidade#secao-5`) **abre a seção alvo** e leva a ela; cada seção tem um `id` estável (`secao-1`, `secao-2`...) na ordem do texto; (4) ao **imprimir**, todas as seções saem abertas; (5) o foco do teclado passa de cartão em cartão com Tab, Enter e Espaço abrem e fecham, e o leitor de tela lê "Seção N, <título>, botão, recolhido/expandido"; (6) o alvo de toque do cartão tem 44 px; (7) `prefers-reduced-motion`: abrir e fechar sem animação. Os links que já existem no texto (e-mail do responsável, outras páginas) **continuam funcionando**.
> - **Sem a pergunta de maioridade** em `/termos` e `/privacidade`, como já era. **Os avisos do rodapé** seguem só onde a regra diz.
> - **Para o Front:** refazer `/termos` e `/privacidade` com este layout, **sem mudar os textos de `legal.ts`** nem as datas; os testes que conferem os textos das seções continuam valendo e ganha um teste de que o texto de todas as seções está no HTML. **Para o Back:** nada.

## Página Entregas (design exato do Diego, 29/11)

> [!info] `Imagens/design correto/entregas_correto.png`, prevalece sobre as specs antigas e sobre o GPT; rota `/entregas`
> **Regra do texto:** o texto da página Entregas (as quatro seções "Como funciona.", "Área de entrega.", "Frete." e "Retirada.", em "Textos") **fica íntegro e na mesma ordem**; o design só dá a moldura visual e organiza **dados reais** que já existem nas specs. **Cidades, prazos e valores do mockup são exemplo e não valem** (ver abaixo).
> - **Cabeçalho e barra** ([[layout-loja]]): ícone de pessoa à esquerda, logo central menor, sem ícone da Geladeira (contador no selo da aba), folhagens; barra de 3 abas **sem aba ativa**. Título **"Entregas"** em script com o ícone de caminhão e o texto "Saiba onde entregamos, prazos, valores e como funciona a entrega da sua cerveja." e o fio com o lúpulo. Sem rodapé (decisão de 2026-11-08, mantida).
> - **Três cartões-resumo**, com **dados reais** de [[enderecos-entrega]]: **"Área de entrega — Maceió e região"** (o texto da seção "Área de entrega."); **"Raio — até 25 km"** da cervejaria (no lugar de "Prazo médio"); **"Frete grátis — a partir de R$ 150,00"**. **Não há prazo de entrega no MVP** (LB-65 fora do escopo): o cartão "Prazo médio 30 a 60 min", a seção "Prazos de entrega" e o texto "Entrega expressa" do mockup **não entram** (decisão do Orchestrator: não inventar prazo).
> - **"Cidades atendidas":** cartão com a ilustração do litoral e a lista com ✓. A lista é **Maceió e as cidades vizinhas da tabela do adaptador local** ([[enderecos-entrega]]: Rio Largo, Satuba, Marechal Deodoro e Paripueira), que entram na área quando a linha reta dá até 25 km. O mockup lista Barra de São Miguel, Santa Luzia do Norte e Coqueiro Seco, que **não estão na tabela**: não valem. O texto da lista é conteúdo estático do site, **mantido igual à tabela** (**para o Back:** conferir quais cidades da tabela ficam dentro de 25 km e avisar o Front; a que ficar de fora sai da lista).
> - **"Valores de frete":** o mockup mostra três regiões com preços fixos (9,90, 12,90, 14,90), que **não existem** (o frete é por distância). A seção mostra a **fórmula real** em três cartões: **"Taxa base — R$ 5,00"**, **"Por km — R$ 1,50"** e **"Frete grátis — a partir de R$ 150,00"**, mais o texto "O valor é arredondado para cima de R$ 0,50 em R$ 0,50 e calculado pela distância até a cervejaria" (**valores atuais**: as configurações de entrega mudam no banco sem deploy ([[enderecos-entrega]], "Frete (LB-63 e LB-66)"), então a página **lê taxa base, valor por km, raio e frete grátis da API de configurações**, e usa os valores iniciais de `@leguele/shared` só se a leitura falhar; **o valor do frete grátis tem um só lugar** (a configuração) e vale para o cartão "Frete grátis" e para a fórmula. **O texto legal da seção "Frete." ("R$ 150") continua fixo e intocado** (item 7, do Diego): se a configuração do frete grátis mudar, o texto legal diverge dos cartões, e isso vira **pendência do Diego**, não mudança automática. **Para o Back:** uma leitura pública, só das quatro configurações, sem dados internos).
> - **"Como funciona?":** quatro passos com ícone e setas: **1. Escolha suas cervejas**, **2. Finalize o pedido**, **3. Acompanhe a entrega**, **4. Receba e aproveite!**. Abaixo, o texto real da seção "Como funciona." ("Os pedidos feitos neste site não são entregues; esta página descreve como a entrega funcionaria."), que **não sai**. A seção "Retirada." ("Não há retirada no local.") também fica, no fim.
> - **Mantido:** "Última atualização:" com a data da versão do texto; `/entregas` segue a regra normal de maioridade (a pergunta aparece). **Para o Front:** refazer `/entregas` com este layout; os testes que conferem os textos das seções continuam valendo. **Para o Back:** só a conferência da tabela de cidades.

## Textos

Escritos pelo Spec com a autorização do Diego de 2026-10-29 (pergunta 4: "adicione/crie o que for necessário").

### Rodapé

| Lugar | Texto |
| --- | --- |
| Rodapé, avisos | "Aprecie com moderação." e "Venda proibida para menores de 18 anos." |

### Termos de Uso (`/termos`)

1. **Sobre este site.** Este é um projeto de portfólio, sem fins lucrativos: a cervejaria, os produtos, os preços e os dados da empresa são fictícios. Nenhum pedido é entregue e nenhum valor é cobrado: o pagamento é apenas visual, sem provedor de pagamento.
2. **Maioridade.** O site é destinado a maiores de 18 anos. Ao confirmar a maioridade na entrada, você declara ter 18 anos ou mais.
3. **Conta.** Para simular uma compra é preciso criar uma conta com nome, e-mail, data de nascimento (só para conferir a maioridade) e senha. Você é responsável pelos dados que informa e pela guarda da sua senha. Não use dados de cartão reais.
4. **Uso permitido.** É proibido usar o site para fins ilegais, tentar acessar contas de outras pessoas ou atrapalhar o funcionamento do serviço.
5. **Disponibilidade.** O site roda em planos gratuitos e pode ficar fora do ar, ser alterado ou ser desligado a qualquer momento, sem aviso.
6. **Mudanças nestes termos.** Estes termos podem mudar; a data da última atualização fica no topo da página.

### Política de Privacidade (`/privacidade`)

1. **Quais dados coletamos.** Os que você informa ao criar a conta (nome, e-mail, data de nascimento, só para conferir a maioridade, e senha), o telefone, se você quiser informá-lo em "Dados pessoais", e, quando salvar um endereço de entrega, esse endereço, com a localização (latitude e longitude) e a distância até a cervejaria calculadas a partir dele. Ao fazer um pedido, guardamos o pedido (cervejas, quantidades, valores e andamento) e uma cópia do nome, do telefone (se você o informou) e do endereço de entrega usados na compra; essa cópia continua no pedido mesmo se você mudar o perfil ou excluir o endereço. A senha é guardada pelo serviço de autenticação apenas como hash; ninguém do projeto tem acesso a ela. Também guardamos as cervejas e as quantidades que você coloca na Geladeira: com a conta, elas ficam salvas na conta, para a Geladeira valer em outros aparelhos, e o navegador guarda uma cópia que é apagada quando você sai da conta; sem conta, ficam só no armazenamento do navegador deste aparelho.
2. **Para que usamos.** Só para o funcionamento do site: entrar na conta, simular pedidos, confirmar que você tem 18 anos ou mais (pela data de nascimento, ao finalizar o pedido), calcular o frete e enviar e-mails da conta (confirmação de cadastro e recuperação de senha).
3. **Com quem compartilhamos.** Com os serviços que hospedam e operam o site, só na medida necessária para ele funcionar: a Vercel (site e API) e o Supabase (banco de dados, autenticação e e-mails da conta; o banco fica em São Paulo, região sa-east-1). A hospedagem pode processar as requisições em servidores fora do Brasil. Também com o serviço de consulta de CEP (ViaCEP), que recebe apenas o CEP digitado; a distância do frete é calculada no nosso servidor, sem enviar o endereço a serviços de mapas. Não vendemos nem cedemos dados a terceiros.
4. **Cookies.** Usamos cookies necessários: a confirmação de maioridade (30 dias) e a sessão da conta.
5. **Seus direitos.** Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir acesso, correção ou exclusão dos seus dados, inclusive a exclusão da conta e uma cópia dos seus dados. O site ainda não tem botão para excluir a conta: o pedido é feito por e-mail ao responsável, abaixo, informando o e-mail da conta, e respondemos em até 15 dias. A cópia dos seus dados você também pode baixar em "Minha Conta", no botão "Baixar meus dados".
6. **Por quanto tempo guardamos.** Enquanto a sua conta existir. Como este é um projeto de portfólio, ao encerrar o projeto os dados de demonstração são apagados.
7. **Responsável e contato.** O responsável pelos dados (controlador) é Diego Lins Cirqueira, autor do projeto. Pedidos sobre os seus dados vão para diegopantanalstudio@gmail.com.
8. **Mudanças nesta política.** A data da última atualização fica no topo da página.

> [!info] Texto de 16/12 (reconciliação com o que o sistema guarda; decisão vetável do Orchestrator, por delegação do Diego, item 4 de 15/12)
> Acrescenta, em **Termos 1**, o aviso de portfólio e o pagamento "apenas visual, sem provedor" (corrige o "ambiente de teste do provedor", falso desde 15/11, [[ADR-020-aviso-de-portfolio-no-pagamento]] e [[ADR-024-fluxo-direto-a-pagamento-confirmado]]); e, na **Privacidade**: data de nascimento e finalidade (maioridade ao finalizar o pedido), pedidos e a cópia de nome, telefone e endereço (frase aprovada pelo Diego em 16/11, [[checkout]]), localização do endereço, operadores nomeados (Vercel e Supabase, banco em sa-east-1), exclusão e cópia dos dados por e-mail com prazo de 15 dias e retenção ("enquanto a conta existir; ao encerrar o projeto os dados de demonstração são apagados"). **Não promete** botão de excluir a conta. **Atualizado em 27/12:** a cópia dos dados já se baixa em "Minha Conta", no botão "Baixar meus dados" (#692, [[exportar-dados-da-conta]]), e o texto passou a dizer isso; a exclusão segue por e-mail, em até 15 dias. A retenção "ao encerrar o projeto" é um **compromisso do Diego** (apagar o banco e a conta do Auth no desligamento), registrado em [[plano-de-encerramento]]. A versão nova (`LEGAL_VERSIONS`) só é gravada em **cadastros novos**; contas antigas mantêm a versão que aceitaram e não há novo aceite (decisão de 12/11). Termos 3 também muda: o cadastro **não pede telefone** (ele entra depois, opcional, em "Dados pessoais").
>
> [!success] Decisão do Diego de 24/12 (item 7, LGPD): só o obrigatório
> A LGPD fica no que é obrigatório, lembrando que o projeto é de portfólio, sem fins lucrativos e sem venda real (pagamento só visual). Por isso **Termos 3** e **Privacidade 1** declaram a data de nascimento do cadastro com a finalidade ("só para conferir a maioridade"), e os textos acima já trazem essa redação. Não entram exigências de empresa real (encarregado/DPO, bases legais elaboradas, prazos contratuais, termos de venda): só transparência sobre os dados coletados, a finalidade, a retenção dos dados de demonstração e o contato. O e-mail de contato segue o do Diego. O `e2e/legal.spec.ts` **fixa** a data dos Termos (2026-12-15), ao contrário do que esta nota dizia antes.
>
> **Arquivos que mudam juntos, no mesmo dia (Front e Back, PR de código):**
>
> | Arquivo | O que muda |
> | --- | --- |
> | `apps/web/src/content/legal.ts` | os textos (Termos 1 e 3; Privacidade 1, 2, 3, 5 e o item novo de retenção, com a renumeração) e as constantes `TERMOS_ATUALIZADO_EM` e `PRIVACIDADE_ATUALIZADA_EM` |
> | `apps/api/src/modules/account/domain/legal-versions.ts` | `LEGAL_VERSIONS` (`termosVersao` e `privacidadeVersao`), com as mesmas datas |
> | `apps/web/src/content/legal.test.ts` | linhas 23 e 27, que fixam as duas datas (e testes para os textos novos, vistos falhar primeiro) |
> | `apps/api/src/modules/account/presentation/profile.controller.integration.test.ts` | linha 72, que fixa as versões do aceite |
>
> O `e2e/legal.spec.ts` fixa a data de cada página (Termos 15 de dezembro de 2026). Se o texto mudar sem as duas datas, o teste de `legal.test.ts` deve falhar.

### Entregas (`/entregas`)

1. **Como funciona.** Os pedidos feitos neste site não são entregues; esta página descreve como a entrega funcionaria.
2. **Área de entrega.** Só Maceió e região.
3. **Frete.** Calculado pela distância até a cervejaria, com frete grátis para pedidos a partir de R$ 150.
4. **Retirada.** Não há retirada no local.

## Seams de teste

> [!info] Proposta, ainda não combinada com o Diego
> Tirada do plano de testes do card.

- **Rodapé:** teste de componente com os textos e os links.
- **Liberação das páginas legais na pergunta de maioridade:** caso a mais na função pura de decisão de acesso de [[maioridade-entrada]] (teste unitário).
- **Cenários desta spec:** E2E com viewport de celular.

## Fora de escopo

- Revisão jurídica.
- Banner de consentimento de cookies (LB-21, MVP+): só há cookies necessários.
- Excluir a conta pelo próprio site (LB-23, MVP+); por ora, o pedido vai pelo contato do responsável. Baixar a cópia dos dados já existe ([[exportar-dados-da-conta]]).

## Decisões relacionadas

- [[cadastro-login]], [[maioridade-entrada]], [[checkout]], [[visao]], [[roteiro-mvp]]

### Decisões do Diego (2026-10-29)

- **Pergunta 5:** o LB-22 entra no MVP, na fase 1 do acesso, antes do LB-25.
- **Pergunta 4:** o Spec escreve os textos necessários.
- **LGPD:** Diego Lins Cirqueira é o responsável pelos dados (controlador), com o contato diegopantanalstudio@gmail.com na Política de Privacidade.
- **Pergunta 8:** razão social "Leguelé Beer Cervejaria Artesanal Ltda. (empresa fictícia)" e CNPJ 00.000.000/0001-00 (fictício), sempre marcados como fictícios.

### Decisões do Diego (2026-10-30)

- **Sem aviso de portfólio:** "quero que retire o 'Projeto de portfóio pagamentos em modo de teste', isso não deve aparecer em lugar algum já que é desnecessário". Saem a faixa do topo, a nota do rodapé e o item "Projeto de portfólio." de Entregas. O rodapé e as páginas legais continuam, e a empresa segue marcada como fictícia.

### Decisões do Diego (2026-11-12)

- **Dados pessoais e endereços na Política (opção A, LGPD, sem novo aceite):** "Quais dados coletamos" passa a citar a data de nascimento e os endereços com localização e distância; "Para que usamos", a maioridade e o frete; "Com quem compartilhamos", o serviço de consulta de CEP (ViaCEP), que recebe apenas o CEP digitado; a distância do frete é calculada no nosso servidor, sem enviar o endereço a serviços de mapas. Quem já tem conta não aceita de novo; muda só a data de "última atualização" de `/privacidade`, para o dia em que o texto entrar no site. O Front acerta o texto espelhado e a data junto com a primeira tela que coletar esses dados ([[dados-pessoais]] ou [[enderecos-entrega]]), e o Back atualiza a versão da Política no `LEGAL_VERSIONS` no mesmo dia. CPF não entra (desde 15/11, nunca: o pagamento é só visual, [[ADR-018-pagamento-simulado]]). Origem: perguntas 2 e 3 de 12/11.
- **Entregas "a partir de R$ 150":** o item 3 de `/entregas` passa a dizer "a partir de" (regra inclusiva de [[enderecos-entrega]]); a data de `/entregas` muda quando o Front aplicar o texto.

### Decisões do Diego (2026-11-11)

- **Geladeira na Política de Privacidade (opção A, LGPD):** "Quais dados coletamos" passa a citar as cervejas e as quantidades da Geladeira: salvas na conta do cliente logado, para valer em outros aparelhos, com cópia no navegador apagada ao sair; do convidado, só no armazenamento do navegador. Origem: pendência 1 de [[geladeira]]. O texto espelhado no site e a data de "última atualização" de `/privacidade` são acertados pelo Front no código.
- **Data da Política sem novo aceite (opção A, LGPD):** a mudança da Geladeira só muda a data de "última atualização" de `/privacidade`; quem já tem conta não precisa aceitar de novo. Cada página legal passa a ter a própria data: Privacidade 2026-11-11; Termos e Entregas continuam em 2026-10-31.

### Decisões do Diego (2026-11-08)

- **Sem rodapé na loja nem em /entregas:** "Home, catálogo, entregas: ok (retire o footer)". Rodapé só em `/conta`, `/termos` e `/privacidade`. O cenário "Rodapé com avisos e links" passou a abrir `/conta` e confere a ausência em `/`, `/catalogo`, `/entregas`, `/entrar` e `/criar-conta`.

### Decisões do Diego (2026-11-03)

- **Rodapé só fora das telas de acesso ("1- A"):** "retire o footer de todas as páginas". Retirado de `/entrar`, `/criar-conta`, `/recuperar-senha`, `/nova-senha` e `/auth/confirmar`; mantido na loja, em `/conta` e nas páginas legais. Sem cenário novo: o cenário "Rodapé com avisos e links" passou a abrir `/catalogo` e confere a ausência em `/entrar` e `/criar-conta`.

### Decisões do Diego (2026-10-31)

- **Rodapé enxuto:** 'o footer está com muita informação, retire o "Leguelé Beer Cervejaria Artesanal Ltda. (empresa fictícia) · CNPJ 00.000.000/0001-00 (fictício) · Maceió, AL" e ajuste o tamanho'. O rodapé fica só com o aviso de consumo e os links, sem a linha da empresa.
- **Empresa fora do site ("1- A"):** a razão social e o CNPJ fictícios não aparecem em nenhuma página do site. Os Termos já dizem que a empresa é fictícia, e a Política de Privacidade nomeia o responsável pelos dados e o contato. Substitui a parte "sempre marcados como fictícios" da pergunta 8 (2026-10-29), que só valia enquanto os dados apareciam no rodapé.
- **Rodapé discreto:** "o footer está MUITO grande, deve ser pequeno, praticamente um detalhe". Links do rodapé com área de toque de 24 px, de propósito.

## Decisões tomadas sem consulta

Decisões pequenas e fáceis de reverter, pela política de autonomia. Qualquer uma pode ser vetada.

- **Páginas legais sem a pergunta de maioridade.**
- **Links do cadastro em nova aba,** para não perder o formulário.
- **Termos e Entregas sem citar o portfólio (2026-10-30):** o item 1 dos Termos perde só a frase do portfólio e continua dizendo que a empresa e os produtos são fictícios, que nada é entregue e que os pagamentos são de teste, para o texto seguir verdadeiro. Em Entregas, o item 1 vira "Como funciona.", com o mesmo aviso de que os pedidos não são entregues.

> [!success] Texto aprovado pelo Diego (16/11, LGPD, recomendada)
> "Quais dados coletamos" ganha os dados guardados nos pedidos (cópia do nome, do telefone e do endereço usados na compra), conforme [[checkout]], "Dados pessoais no pedido". Entra no site junto com o checkout, sem novo aceite. O texto sobre o envio do CEP ao serviço de consulta de CEP (ViaCEP) e sobre o frete calculado no nosso servidor, sem enviar o endereço a serviços de mapas ("Com quem compartilhamos", [[enderecos-entrega]], "LGPD") também está aprovado.

## Tickets propostos

| Issue | Ajuste proposto | Motivo |
| --- | --- | --- |
| #100 LB-22 | Milestone movido para MVP em 2026-10-29 (decisão do Diego). Depois do merge desta spec: título "[LB-22] Publicar termos, privacidade e entregas", link para ela e critérios com os 4 cenários, sem aviso de portfólio | O Diego puxou o card para a fase 1 do acesso e depois retirou o aviso de portfólio (2026-10-30) |
