---
status: pronto
modulo: entrega
card-notion: https://app.notion.com/p/3fd490a7ac7d8112990dd5d423575b82
prioridade: P0
criado: 2026-11-12
issues:
  - "#45 LB-30"
  - "#48 LB-62"
  - "#49 LB-63"
  - "#50 LB-64"
  - "#52 LB-66"
tags:
  - feature
---

# Endereços e entrega

> [!info] Origem
> Item 4 da [[sequencia-telas]] (grupos E e F, parte da entrega). Derivada dos cards do Notion **LB-30** (#45, endereços com busca por CEP), **LB-62** (#48, spike de geocodificação e rota), **LB-63** (#49, frete por distância), **LB-64** (#50, área de entrega) e **LB-66** (#52, frete grátis), e das telas 20 (Meus endereços) e 29 (Endereço fora da área). Dados pessoais e maioridade ficam em [[dados-pessoais]]. As perguntas de produto foram ao Diego em 12/11 pelo Orchestrator; as respostas estão em "Decisões do Diego". Os termos seguem o [[GLOSSARY]].

> [!info] Decisão de 26/11 (o Diego mandou aplicar as recomendadas): no MVP de portfólio os mapas são **locais**
> O MVP não usa serviço externo de geocodificação nem de rota: sem Geoapify, sem conta, sem chave. A API usa um **adaptador local, determinístico e sem rede**, atrás das mesmas portas (`Geocoder` e `RouteCalculator`): as coordenadas vêm de uma aproximação pelo CEP e pelo bairro de Maceió e a distância é a **linha reta** até a origem (opção C da pergunta 5, com o mesmo raio de 25 km e o mesmo cálculo de frete). O "não configurado" (503 `MAPS_UNAVAILABLE`, fail-closed) continua para quando a variável do adaptador faltar. O adaptador real (Geoapify ou outro, com conta e chave do Diego) é **pós-MVP**: troca só o adaptador. Efeitos nesta spec: a pergunta 11 (conta em serviço de mapas) fica sem efeito no MVP; o limite de criar e editar endereço continua, como proteção contra abuso; o texto da Política sobre "serviços de mapas" só passa a valer quando o adaptador real entrar (o ViaCEP, que recebe o CEP, continua sendo um serviço real). **Endereços de Alagoas fora de Maceió:** o adaptador tem uma tabela pequena com o ponto central das cidades vizinhas (por exemplo Rio Largo, Satuba, Marechal Deodoro e Paripueira), que entram na área se a linha reta der até 25 km; qualquer outra cidade de Alagoas usa o ponto central do estado, a distância dá bem acima de 25 km e o endereço é **salvo com o selo "Fora da área"** (nunca "não encontramos este endereço", porque o endereço existe). Fora de Alagoas vale a regra desta spec (decisão 8: só Alagoas). A distância em linha reta é **aproximada**: o frete do portfólio não é o de uma rota real. Vetável pelo Diego.

## História de usuário

- **Como** cliente
- **Quero** guardar meus endereços de entrega, escolher um padrão e saber o frete antes de pagar
- **Para** receber as cervejas em casa sabendo quanto vou pagar, ou saber logo se a loja ainda não entrega onde estou

## Cenários

```gherkin
# language: pt
Funcionalidade: Endereços e entrega

  Esquema do Cenário: Buscar o endereço pelo CEP
    Dado que estou adicionando um endereço em "Meus endereços"
    Quando informo o CEP <cep>
    Então <resultado>

    Exemplos:
      | cep                         | resultado                                                                                      |
      | 57035-000                   | rua, bairro, cidade "Maceió" e UF "AL" são preenchidos e o cursor vai para o número           |
      | 57999-999 (inexistente)     | vejo "CEP não encontrado." e posso preencher rua, bairro e cidade à mão                        |
      | 01432-000 (de São Paulo)    | vejo "Por enquanto só entregamos em Alagoas." e não consigo salvar                             |
      | 57035-000 com o serviço de CEP fora do ar | vejo "Não foi possível buscar o CEP agora." e posso preencher à mão              |

  Cenário: Salvar o primeiro endereço
    Dado que não tenho endereço salvo
    Quando abro "Meus Endereços"
    Então vejo "Nenhum endereço cadastrado", o texto "Adicione um endereço para agilizar seus próximos pedidos." e o botão "Adicionar endereço"
    Quando preencho CEP, rua, número, bairro e cidade de um endereço em Maceió e toco em "Salvar endereço"
    Então o endereço aparece na lista com o selo "Principal"
    E a latitude e a longitude dele ficam gravadas

  Esquema do Cenário: Frete pelo endereço padrão
    Dado a cervejaria como origem, taxa base de R$ 5,00, R$ 1,50 por km, raio de 25 km e frete grátis a partir de R$ 150,00
    E meu endereço padrão a <distancia> de rota da cervejaria
    E o subtotal da Geladeira de <subtotal>
    Quando abro o resumo da Geladeira
    Então vejo no frete <frete>

    Exemplos:
      | distancia | subtotal  | frete     |
      | 5,2 km    | R$ 90,50  | R$ 13,00  |
      | 5,2 km    | R$ 149,99 | R$ 13,00  |
      | 5,2 km    | R$ 150,00 | Grátis    |
      | 25 km     | R$ 90,50  | R$ 42,50  |

  Cenário: Endereço fora da área de entrega
    Dado que meu endereço padrão está a 26 km de rota da cervejaria
    Quando abro "Meus endereços"
    Então vejo o selo "Fora da área" nesse endereço
    E no resumo da Geladeira vejo "Ainda não entregamos neste endereço" no lugar do frete
    E o checkout não avança com esse endereço

  Cenário: Trocar o endereço padrão
    Dado que tenho os endereços "Casa" (principal) e "Trabalho"
    Quando edito "Trabalho" e ligo "Definir como endereço principal"
    Então "Trabalho" passa a ter o selo "Principal" e "Casa" deixa de ter
    E o frete do resumo da Geladeira passa a usar "Trabalho"

  Cenário: Escolher o endereço vindo do checkout
    Dado que tenho "Casa" (principal) e "Trabalho" e abri "Meus Endereços" pela página Finalizar pedido
    Quando toco no cartão "Trabalho"
    Então volto a Finalizar pedido com "Trabalho" escolhido só para esse pedido
    E "Casa" continua com o selo "Principal"

  Cenário: Endereços de outro cliente
    Dado que o cliente B tem um endereço salvo
    Quando eu, cliente A, peço à API para ler, alterar ou excluir esse endereço
    Então recebo "não encontrado"
    E o endereço do cliente B não muda
```

## Regras de negócio

### Endereços (LB-30)

- **Tela** `/conta/enderecos` ("Meus endereços", tela 20), aberta por "Meus endereços" em `/conta`. Exige conta.
- **Lista** (design exato do Diego, 29/11, `enderecos_correto.png`, prevalece sobre o texto anterior e sobre o GPT): título **"Meus Endereços"** em script ("Endereços" em verde-limão, faíscas dos lados), o texto "Gerencie os endereços de entrega dos seus pedidos." e um fio com o lúpulo. Cada endereço é um cartão com o ícone de pino, o **apelido** em destaque (sem apelido, "Endereço"), o selo **"Principal"** (pílula verde-limão com estrela) no endereço principal, "rua, número", "bairro, cidade – UF" e "CEP: 00000-000"; à direita, separados por um fio, dois botões quadrados: **editar** (lápis, contorno verde-limão) e **excluir** (lixeira, contorno vermelho). O selo "Fora da área" (regra de área) continua aparecendo junto ao selo, quando for o caso. Abaixo da lista, o botão primário **"+ Adicionar endereço"** (largura toda). O desenho mostra **"Principal"** onde esta spec dizia "Padrão": **vale "Principal" na tela**; o termo "endereço padrão" segue nas regras e na API.
- **Lista e vazio são estados da mesma tela:** o desenho mostra a lista com dois endereços e, mais abaixo, o estado vazio no mesmo quadro; na tela real **aparece um ou o outro**, conforme o cliente tenha ou não endereço.
- **Escolher o endereço vindo do checkout:** quando a pessoa chega por "Entrega ou retirada" em [[checkout]] (`/conta/enderecos?escolher=1`), **tocar num cartão devolve esse endereço ao checkout só para aquele pedido** (o principal não muda) e volta à página Finalizar pedido; editar e excluir continuam nos botões do cartão. Aberta por "Meus endereços" em [[conta]], tocar no cartão não faz nada: só os botões agem.
- **Trocar o principal** (reconciliado em 16/12, #538): de **dois jeitos**: pelo botão **"Tornar principal"** no cartão da lista (um toque; o antigo "Tornar padrão" mudou de nome) e pela caixa **"Definir como endereço principal"** do formulário de editar (design da tela 10).
- **Lista vazia** (design exato): ilustração de mapa com pino, o título **"Nenhum endereço cadastrado"**, o texto "Adicione um endereço para agilizar seus próximos pedidos." e o botão de contorno **"+ Adicionar endereço"**, que abre o formulário (substitui "Você ainda não tem endereço salvo." com o formulário aberto). Com a lista vazia o botão cheio da lista não aparece (só o do estado vazio).
- **Cabeçalho e barra** ([[layout-loja]]): ícone de pessoa à esquerda (a Conta), logo central menor, sem ícone da Geladeira, e folhagens; a barra de 3 abas **sem aba ativa** (contador no selo da Geladeira). O formulário "Adicionar novo endereço" tem design próprio (tela 10), descrito na seção "Formulário".
- **Formulário "Novo Endereço"** (design exato do Diego, 29/11, `novo_endereco_correto.png`, prevalece sobre o texto anterior e sobre o GPT; `/conta/enderecos/novo`): título **"Novo Endereço"** em script ("Endereço" em verde-limão), o texto "Cadastre um endereço para receber seus pedidos." e o fio com o lúpulo; ícone de pessoa à esquerda, logo central e a barra de 3 abas sem aba ativa (contador no selo da Geladeira) ([[layout-loja]]). **A imagem do desenho junta vários estados num só quadro** (CEP encontrado, fora da área e erro de campo): são **estados do mesmo formulário**, não campos repetidos; o formulário tem **um** campo "Número". Campos, na ordem do desenho, cada um com ícone, rótulo e asterisco nos obrigatórios: **CEP** com o botão **"Buscar CEP"** (lupa) ao lado; **Rua**; **Número** e **Complemento (opcional)** lado a lado ("Ex.: Apto 101, Bloco A"); **Bairro**; **Cidade** e **UF** (seletor, só AL) lado a lado; **Apelido do endereço**; a caixa **"Definir como endereço principal"** ("Este será o seu endereço padrão de entrega."); e, no fim, **"Cancelar"** (contorno, volta à lista sem salvar) e **"✓ Salvar endereço"** (primário). A edição usa o mesmo formulário com o título "Editar Endereço" e os dados preenchidos. Em edição de endereço já principal, a caixa vem marcada e não pode ser desmarcada (sempre há um principal); com o primeiro endereço, vem marcada.
- **Estados do formulário** (design exato): (a) **CEP encontrado:** um aviso verde com o ícone de confirmado, "Endereço encontrado!" e "Preencha os demais campos." (rua, bairro, cidade e UF já vêm preenchidos pelo CEP; faltam número, complemento e apelido); o cursor vai para o número. (b) **Fora da área de entrega:** **o formulário não mostra este aviso antes de salvar.** Ao tocar em "Salvar endereço", a API calcula a área (coordenadas e distância; o site nunca calcula). Se estiver fora, **a regra existente continua**: o endereço é salvo com o selo "Fora da área" e o app **volta à lista** de "Meus Endereços", com o endereço novo e o selo, e mostra um aviso (`role="status"`) com o texto e o estilo do desenho (âmbar, ícone de caminhão): **"Endereço fora da área de entrega. No momento, ainda não atendemos esta região. Escolha outro endereço."** O checkout não avança com esse endereço. (c) **Erro de campo:** borda e texto vermelhos, ícone de alerta e a mensagem abaixo do campo; o desenho mostra o Número vazio: **"Informe o número do endereço."** (era "Informe o número."). (d) **CEP não encontrado** e **fora de Alagoas** seguem os textos existentes (abaixo), no mesmo estilo de aviso.
- **Apelido** (design: campo com ícone, que vem como **"Casa"** e abre uma lista; **decisão do Orchestrator, vetável**): **continua opcional no contrato** (até 30 caracteres; nada muda em `shared` nem na API). O formulário já vem com **"Casa" pré-selecionado**, oferece as sugestões **"Casa"** e **"Trabalho"**, aceita **digitação livre** (ex.: "Casa da praia") e **permite limpar** o campo; sem apelido, a lista mostra "Endereço". O asterisco do desenho não vale para este campo. É um *combobox* com **nome acessível** "Apelido do endereço", que aceita digitar e escolher uma sugestão pelo teclado.
- **Regras dos campos** (as de antes, sem mudar):
  - **CEP**, obrigatório, 8 dígitos, máscara "00000-000"; a busca roda ao completar os 8 dígitos e pelo botão de busca.
  - **Rua**, **número** e **bairro**, obrigatórios, até 120, 10 e 80 caracteres; **complemento** opcional, até 60.
  - **Cidade** e **UF**: preenchidas pelo CEP ou à mão; a UF só pode ser AL.
  - **Alagoas pelo CEP também:** o schema compartilhado (site e API) só aceita CEP da faixa de Alagoas, que começa com 57 (57000-000 a 57999-999), além da UF AL. Digitar AL com CEP de outra UF não passa.
  - Mensagens por campo: "Informe o CEP.", "Informe a rua.", "Informe o número do endereço.", "Informe o bairro.", "Informe a cidade.".
- **Busca por CEP:** um serviço público de CEP (o card cita o ViaCEP) preenche rua, bairro, cidade e UF. CEP inexistente ou serviço fora do ar (ou mais de 5 s sem resposta) não impedem o preenchimento à mão. CEP fora da faixa de Alagoas (ou busca que devolve outra UF): "Por enquanto só entregamos em Alagoas.".
- **Coordenadas:** ao salvar (e ao editar rua, número, bairro, cidade ou CEP), a API calcula a latitude e a longitude do endereço pelo serviço escolhido no spike (LB-62) e as grava. Se o serviço não achar o endereço, nada é salvo e aparece "Não encontramos este endereço. Confira a rua, o número e o CEP.". O site nunca manda coordenadas: elas vêm da API.
- **Serviço de mapas fora do ar:** a API espera no máximo 8 s pela geocodificação e pela rota. Erro ou tempo esgotado: nada é salvo, a API responde 503 `MAPS_UNAVAILABLE` e o site mostra "Não conseguimos calcular o frete agora. Tente de novo em instantes." (texto confirmado pelo Diego, segunda rodada de 12/11). Na edição, o endereço anterior continua salvo como estava (coordenadas e distância inclusive) até uma edição dar certo.
- **Limite de salvar e editar:** criar e editar endereço têm limite próprio por conta (não por IP), para proteger a cota do serviço de mapas ([[qualidade-compra]], limite de requisições). Acima do limite, a API responde 429 sem chamar o serviço de mapas e nada é salvo.
- **Sem rota até a cervejaria** (o serviço acha o endereço, mas não há caminho de carro): o endereço é salvo com o selo "Fora da área".
- **Linha reta só por decisão do spike:** se o spike LB-62 concluir que não há rota gratuita, a distância passa a ser em linha reta para todos os endereços, por configuração. Nunca há troca silenciosa para linha reta numa requisição em que o serviço de rota falhou.
- **Padrão:** cada cliente tem exatamente um endereço padrão quando tem algum. O primeiro endereço vira padrão (na tela, o selo "Principal"); a troca é pela caixa "Definir como endereço principal" do formulário de editar; excluir o padrão torna padrão o endereço salvo mais recentemente; excluir o último deixa a lista vazia.
- **Limite:** até 5 endereços por cliente. Com 5, "Adicionar endereço" fica desabilitado com a dica "Você pode guardar até 5 endereços.".
- **Posse:** a API só lê, altera e exclui endereços do cliente da sessão; endereço de outro cliente responde 404, como se não existisse.
- **"Usar minha localização"** (tela 20) fica fora do MVP. Ver "Decisões do Diego", pergunta 7.

> [!success] Reconciliado em 16/12: os pontos de 15/12 entraram no #538
> **Editar endereço** (`/conta/enderecos/[id]/editar`), **"Tornar principal"** no cartão (e a caixa no editar), **apelido** com "Casa", "Trabalho" e texto livre e **UF fixa AL** (sem select) estão na `main`. O **aviso de fora da área** vem **depois de salvar**, por `?aviso=fora-da-area` na URL da lista (combina com `?aviso=principal-falhou`), porque a action redireciona para a lista, que é Server Component sem estado compartilhado. Se só o `POST /:id/padrao` falha depois de criar o endereço, o formulário sai para a lista com o aviso, para não duplicar. Editar endereço de outro cliente cai em **404**. Escolhas em [[decisoes-pendentes-conta-enderecos]]. O apelido é um campo de texto com **lista de sugestões** ("Casa" e "Trabalho", por `datalist`), "Casa" pré-preenchido **só no endereço novo** (na edição vale o que está guardado, mesmo vazio). Os avisos reais da lista são: "Endereço fora da área de entrega. No momento, ainda não atendemos esta região. Escolha outro endereço." e, se só o "tornar principal" falha, "O endereço foi salvo, mas não foi possível torná-lo o principal. Use Tornar principal no cartão.".

### Área de entrega (LB-64)

- **Área de entrega:** endereços a até 25 km de distância de rota da cervejaria (inclusive). Acima disso, o endereço está fora da área.
- Endereço fora da área pode ser salvo: ganha o selo "Fora da área" e não serve para o checkout.
- Fora da área, o resumo da Geladeira mostra "Ainda não entregamos neste endereço" no lugar do frete, e o checkout (item 5) mostra a tela 29 com "Alterar endereço" (botão primário verde, que leva a "Meus endereços") e "Voltar ao catálogo", sem avançar para o pagamento.
- A API confere a área de novo ao criar o pedido (item 5) e recusa endereço fora dela com 422 `OUT_OF_DELIVERY_AREA`.

### Frete (LB-63 e LB-66)

- **Origem:** a cervejaria, um ponto fixo e fictício em Maceió guardado nas configurações de entrega.
- **Valor:** taxa base + valor por km × distância de rota em km, arredondado para cima ao próximo múltiplo de R$ 0,50. Com os valores iniciais: R$ 5,00 + R$ 1,50 por km (5,2 km dá R$ 12,80, que vira R$ 13,00).
- **Frete grátis:** subtotal de R$ 150,00 ou mais (inclusive). O subtotal é sempre calculado pela API a partir da Geladeira revalidada (preços atuais e quantidades disponíveis), nunca recebido no corpo do pedido nem da cotação; cupom e desconto de assinante são MVP+ e Pós-MVP.
- **Configurações de entrega** no banco, uma só linha: origem (latitude e longitude), taxa base, valor por km, raio máximo e mínimo para frete grátis, com os valores iniciais acima pelo seed. Mudam sem novo deploy; a tela de admin para elas fica para o item 8.
- **Configuração ausente:** se a linha das configurações de entrega faltar (banco sem seed ou apagada), a cotação, o salvar endereço (distância) e a criação do pedido respondem 503 `DELIVERY_SETTINGS_MISSING` no formato de erro da API, sem stack nem detalhe interno, e nada é gravado; o site mostra o mesmo texto do serviço de mapas fora do ar; o log registra a falta da configuração.
- **Uma regra só:** o cálculo é uma função pura compartilhada, usada pela cotação e pela criação do pedido. O frete gravado no pedido é recalculado pela API na hora, com as configurações em vigor e o subtotal revalidado por ela.
- **Cotação:** a API recebe só o id de um endereço do cliente da sessão; o subtotal vem da Geladeira da conta ([[geladeira]], LB-47), revalidada pela API. Devolve o frete, se é grátis e se está na área. Para o convidado, a Geladeira continua com "Informe seu endereço para calcular o frete" ([[geladeira]]).
- **No resumo da Geladeira** (cliente com endereço padrão): a linha do frete mostra o valor ou "Grátis", e o Total passa a somar o frete. Sem endereço salvo: "Cadastre um endereço para calcular o frete", com link para "Meus endereços".
- **Recálculo que falha no resumo:** se a origem mudou e o recálculo da distância responde 503 `MAPS_UNAVAILABLE`, a linha do frete mostra "Não conseguimos calcular o frete agora. Tente de novo em instantes.", o Total fica sem frete e o checkout não avança com esse endereço até uma cotação dar certo. A distância antiga (da origem anterior) não é usada. A próxima abertura do resumo tenta de novo.
- **Distância de rota:** calculada pela API ao salvar o endereço e guardada com ele, junto com a origem usada no cálculo. Se a origem das configurações mudar, a próxima cotação (ou criação de pedido) desse endereço recalcula e guarda a distância nova, na própria requisição, sem processo em segundo plano ([[ADR-002-hospedagem-api]]). Mudar o endereço também recalcula. Prazo de entrega fica fora (LB-65, adiável).

### Spike de geocodificação e rota (LB-62)

- Pergunta: qual serviço gratuito transforma endereços de Maceió em coordenadas e dá a distância de rota de carro, dentro do plano gratuito e sem cartão.
- Timebox de 3 h, com 10 endereços de bairros de Maceió e 3 de cidades vizinhas; compara rota com linha reta.
- Se nenhum serviço gratuito der rota, a distância passa a ser em linha reta, com o mesmo raio (ver "Decisões do Diego", perguntas 5 e 11).
- **Minimização dos dados (LGPD), critério de aceite do spike e dos adaptadores:**
  - O serviço de CEP recebe só o CEP.
  - O serviço de mapas recebe só o necessário: rua, número, bairro, cidade, UF e CEP para a geocodificação, e só as coordenadas de origem e destino para a rota. Nunca nome, e-mail, telefone, data de nascimento, id do cliente, token de sessão, apelido nem complemento.
  - Os logs da API não registram endereço completo nem coordenadas do cliente.
  - Os testes (red primeiro) capturam a requisição enviada a cada serviço e os logs, e falham se aparecer qualquer campo fora dessa lista.
  - Antes de usar dados reais, o spike registra os termos de uso, a retenção dos dados e se há transferência internacional de cada serviço candidato. A decisão de não pedir novo aceite (pergunta 3) continua valendo; se o spike achar algo que a Política não cobre, volta ao Diego.
- O resultado vai na descrição do PR do spike; se a escolha atender aos três critérios de ADR, o Back escreve o ADR no mesmo PR.

### LGPD

> [!success] Aprovado pelo Diego (16/11, recomendada): o texto da Política sobre o envio do CEP e do endereço aos serviços de CEP e de mapas ([[termos-privacidade]]).

- O endereço já está na Política de Privacidade; entram as coordenadas e o envio do CEP e do endereço aos serviços de CEP e de mapas ("Com quem compartilhamos"). Ver "Decisões do Diego", pergunta 3, e [[termos-privacidade]].
- Endereços não aparecem completos em listas do admin.

### Fora de escopo

- "Usar minha localização" e mapa com pino (pergunta 7).
- Endereços fora de Alagoas e lista de espera para novas regiões.
- Prazo de entrega (LB-65), frete dinâmico por horário ou chuva, retirada com local físico (a opção "Retirada" do checkout é só um rótulo do design, sem local, e tem frete zero, [[checkout]]).
- Tela de admin das configurações de entrega (item 8).
- Etapa Entrega do checkout (item 5, [[checkout]]): usa esta spec, mas a tela é do LB-55.

## Referência visual

- **Tela 20 (Meus endereços):** título com ícone, subtítulo "Gerencie seus endereços de entrega", cards com ícone, selo "Padrão" e editar, botão "Adicionar novo endereço" e o formulário "Novo endereço" (**substituída em 29/11** por `enderecos_correto.png` e `novo_endereco_correto.png`: selo "Principal", botões de editar e excluir, "Adicionar endereço" e o formulário "Novo Endereço"). Sem o par "Buscar por CEP" / "Usar minha localização" (a busca fica no campo CEP), sem busca e sem a lista de cidades em select (cidade e UF vêm do CEP). Exemplos do design em São Paulo trocados por Maceió.
- **Tela 29 (Endereço fora da área):** decisão já registrada em [[sequencia-telas]]: texto "Ainda não entregamos neste endereço" e botão primário verde. O exemplo do design (Farol, Maceió) estaria dentro da área; o E2E usa um endereço fora do raio.
- Normalizado ao padrão aprovado (regra da revisão em [[sequencia-telas]]).

## Seams de teste

> [!info] Proposta do Spec, aplicada como recomendação (12/11), vetável pelo Diego

- **Frete** (shared, unitário): tabela da função de frete, com arredondamento (12,80 → 13,00; 13,00 → 13,00; 13,01 → 13,50), R$ 149,99 e R$ 150,00, raio de 25 km e 25,01 km, configurações diferentes (cenário 2 do LB-63: o valor por km mudou e a cotação muda).
- **Endereço** (shared, unitário): schema com CEP, UF só AL, CEP fora da faixa 57 recusado mesmo com UF AL (ex.: 01432-000 com AL) e limites de tamanho.
- **CEP e mapas** (API): portas para o serviço de CEP e o de geocodificação e rota; adaptadores testados com respostas gravadas (sucesso, não encontrado, sem rota, erro e tempo esgotado), sem rede no CI; captura da requisição enviada e dos logs contra a lista de campos permitidos (minimização); edição com o serviço fora do ar mantém o endereço anterior.
- **Endereços** (API): casos de uso com repositório em memória (um padrão por cliente, primeiro vira padrão, excluir o padrão, limite de 5); rotas com Supertest e banco real (sem token 401, endereço de outro cliente 404, coordenadas vindas do serviço fake). Sem a linha de configurações de entrega, salvar endereço responde 503 `DELIVERY_SETTINGS_MISSING`, sem stack, e nada é gravado.
- **Cotação** (API): caso de uso com configurações e distância fakes; subtotal tirado da Geladeira da conta revalidada (um subtotal mandado no corpo é ignorado); origem mudada recalcula e guarda a distância nova; HTTP com endereço de outro cliente (404). Sem a linha de configurações de entrega, a cotação responde 503 `DELIVERY_SETTINGS_MISSING`, sem stack.
- **Telas** (componente): busca por CEP nos quatro casos, selos, lista vazia e limite.
- **E2E** (celular, 360 × 640): salvar o primeiro endereço com o CEP e os mapas simulados pela API de teste; frete no resumo da Geladeira; endereço fora da área.

## Fatias, com dono e ordem

| # | Card | Dono | O que entrega |
| --- | --- | --- | --- |
| 1 | LB-62 (#48), spike | Back | Escolha do serviço de geocodificação e rota, com a tabela de precisão e limites na descrição do PR; ADR se couber |
| 2 | Contrato (LB-30, LB-63, LB-64, LB-66) | Back | PR só em `@leguele/shared`: schema de endereço e a função pura de frete e área, com a tabela de testes |
| 3 | LB-63, LB-64, LB-66 (#49, #50, #52), API | Back | Configurações de entrega (migration, seed e repositório) |
| 4 | LB-30 (#45), API | Back | Modelo de endereço (migration), CRUD do cliente da sessão, padrão, limite, CEP e geocodificação ao salvar, e cotação de frete; 503 `DELIVERY_SETTINGS_MISSING`, sem stack, se a configuração de entrega faltar |
| 4b | LB-30, LB-63 e LB-64 (#45, #49, #50) | Back | **Adaptador local de mapas** (decisão de 26/11): `Geocoder` e `RouteCalculator` determinísticos e sem rede (CEP e bairro de Maceió para as coordenadas, linha reta para a distância), escolhido por variável de ambiente no lugar do `UnconfiguredMaps`; testes de unidade e a distância dentro e fora dos 25 km. O adaptador real fica pós-MVP |
| 5 | LB-30 (#45), site | Front | `/conta/enderecos` com busca por CEP, lista, selos, padrão e exclusão |
| 6 | LB-63, LB-64 no site | Front | Frete e "fora da área" no resumo da Geladeira; a tela 29 entra com o checkout (item 5) |

A fatia 1 vem antes das 3 e 4. A 2 pode andar junto com a 1. A 5 depende da 4; a 6, da 4 e da 5.

Candidatos a ADR: a escolha do serviço de geocodificação e rota (fatia 1), se atender aos três critérios.

## Decisões relacionadas

- [[dados-pessoais]], [[geladeira]], [[checkout]], [[termos-privacidade]] (página Entregas)
- [[mvp-corte]], [[sequencia-telas]], [[ADR-002-hospedagem-api]], [[ADR-009-guard-global-fechado]], [[ADR-010-validacao-com-zod]]

## Decisões do Diego

Perguntas de 12/11, levadas pelo Orchestrator. Resposta do Diego: "todas as recomendadas".

3. **Política de Privacidade: A.** Texto e data de `/privacidade` atualizados, sem novo aceite. Ver "Texto novo de /privacidade" abaixo.
5. **Área de entrega e origem: A.** Raio de 25 km pela distância de rota, a partir de um ponto fictício de Maceió escolhido pelo Back no seed (ex.: Jaraguá). Se o spike LB-62 não achar rota gratuita, vale a opção C: linha reta, com o mesmo raio.
6. **Valores do frete: sim.** Taxa base de R$ 5,00, R$ 1,50 por km, arredondamento para cima em R$ 0,50 e frete grátis a partir de R$ 150,00, no banco, sem tela de admin no item 4.
7. **"Usar minha localização": A.** Fora do MVP: só CEP e número, com as coordenadas calculadas pela API ao salvar.
8. **Regras dos endereços: A.** Apelido livre opcional, até 5 endereços, exclusão permitida, o primeiro vira padrão, excluir o padrão torna padrão o mais recente, só Alagoas.
9. **Endereço fora da área: A.** Pode salvar, com o selo "Fora da área"; o checkout não avança com ele.
11. **Conta em serviço de mapas: sim.** O Back pode criar conta e chave só em plano gratuito sem cartão; senão, linha reta (C da pergunta 5). A chave fica só no `.env` da API (fora do git), com a chave sem valor no `.env.example`.

As perguntas 1, 2, 4 e 10 estão em [[dados-pessoais]].

### Texto novo de /privacidade (pergunta 3)

Fonte única em [[termos-privacidade]] ("Decisões do Diego (2026-11-12)"). Nesta spec, a parte dos endereços:

- "Quais dados coletamos" troca "quando usar o checkout, endereço de entrega" por: "os endereços de entrega que você salvar, com a localização (latitude e longitude) e a distância até a cervejaria calculadas a partir deles".
- "Para que usamos" ganha: "calcular o frete".
- "Com quem compartilhamos" ganha: "os serviços de CEP e de mapas, que recebem o CEP e o endereço para preencher o endereço e calcular a distância".
- Sem novo aceite: muda só a data de "última atualização" de `/privacidade` e a versão da Política no `LEGAL_VERSIONS` da API, no dia em que o texto entrar no site.

### Segunda rodada (12/11)

Achados do Reviewer no #257, levados pelo Orchestrator. Resposta do Diego: "recomendados".

1. **Texto de erro com mapas fora do ar: A.** "Não conseguimos calcular o frete agora. Tente de novo em instantes.", ao salvar ou editar endereço (nada é salvo) e na linha do frete quando o recálculo falha.
2. **Data de nascimento de menor (LGPD, art. 14): A.** Ver [[dados-pessoais]].
3. **Frete grátis na visão: A.** [[visao]] passa a dizer "a partir de R$ 150".

### Texto "a partir de R$ 150" no site (para o Front)

O site ainda diz "acima de R$ 150". Ajuste de texto numa fatia do Front deste item (a fatia 6, que já mexe no frete da Geladeira), com os testes junto:

- `apps/web/src/content/legal.ts:87` (/entregas): "com frete grátis para pedidos a partir de R$ 150.", e `ENTREGAS_ATUALIZADO_EM` com a data em que o texto mudar.
- `apps/web/src/app/entregas/page.test.tsx:21`: o mesmo texto.
- `apps/web/src/components/produto/produto-conteudo.tsx:96` e `produto-conteudo.test.tsx:76`: "Frete grátis em compras a partir de R$ 150,00" ([[produto]]).

## Decisões tomadas sem consulta

Recomendações aplicadas pelo Spec em 12/11; qualquer uma pode ser vetada.

- **Geocodificação falhou, nada é salvo:** assim todo endereço salvo tem coordenadas e frete calculável.
- **Mapas fora do ar:** espera máxima de 8 s; na edição, o endereço anterior é mantido; no resumo, sem frete e sem checkout até a cotação dar certo.
- **Sem rota:** o endereço é salvo como "Fora da área".
- **Distância guardada com o endereço e a origem usada**, recalculada na próxima cotação quando a origem muda ou quando o endereço muda (evita chamar o serviço de mapas a cada abertura da Geladeira).
- **Frete no resumo da Geladeira pelo endereço padrão**, como a [[geladeira]] já previa para o item 4; sem endereço, "Cadastre um endereço para calcular o frete".
- **Busca de CEP com tempo máximo de 5 s** antes de liberar o preenchimento à mão.
- **Limites de tamanho dos campos** (apelido 30, rua 120, número 10, bairro 80, complemento 60).
- **Textos novos:** "CEP não encontrado." (do card), "Por enquanto só entregamos em Alagoas.", "Não foi possível buscar o CEP agora.", "Não encontramos este endereço. Confira a rua, o número e o CEP.", "Você ainda não tem endereço salvo.", "Você pode guardar até 5 endereços.", "Cadastre um endereço para calcular o frete" e as mensagens por campo; **no design de 29/11:** "Meus Endereços", "Nenhum endereço cadastrado", "Adicione um endereço para agilizar seus próximos pedidos.", "Adicionar endereço" e o selo "Principal" ("Tornar padrão" saiu).

## Tickets propostos

Reconciliação das issues #45, #48, #49, #50 e #52, a pedir ao Orchestrator depois do merge desta spec (aprovação permanente para reconciliar issue com spec mergeada): link para esta spec, os cenários e as regras de cada card, "Usar minha localização" fora do #45 e a tela 29 e a checagem no pedido (#50) dependentes do item 5. No #52, usar "a partir de R$ 150,00" (inclusive), não "acima de". Nenhuma issue nova.
