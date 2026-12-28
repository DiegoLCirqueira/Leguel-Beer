---
status: pronto
conferido: 2026-12-16
modulo: conta
card-notion: https://app.notion.com/p/3fd490a7ac7d81709d51f352c2257c0b
prioridade: P0
criado: 2026-10-29
atualizado: 2026-12-16
issues:
  - "#40 LB-25"
tags:
  - feature
---

# Cadastro e login com e-mail e senha

> [!info] Origem
> Derivada do card do Notion **LB-25** (#40) e da tela "Criar conta" (do Figma, depois o design do Diego de 29/11). O Supabase Auth roda local no desenvolvimento, com Supabase CLI e Docker, e os e-mails ficam presos no visualizador de e-mails do Supabase local; o projeto na nuvem e o envio real de e-mails ficam para o LB-8 (#17). O Figma não tem tela de entrar: ela segue o visual de "Criar sua conta". Login com Google e Facebook (LB-26) é MVP+ e fica fora.

## História de usuário

- **Como** convidado
- **Quero** criar uma conta e entrar nela com e-mail e senha
- **Para** poder finalizar compras e acompanhar meus pedidos

## Cenários

```gherkin
# language: pt
Funcionalidade: Cadastro e login com e-mail e senha

  Esquema do Cenário: Cadastro válido com confirmação por e-mail
    Dado que estou em "Criar conta"
    Quando preencho nome completo, e-mail, senha, a confirmação da senha e a data de nascimento de um maior de 18 anos
    E marco "Li e concordo com os Termos de Uso e Política de Privacidade da Leguelé Beer."
    E toco em "Criar conta"
    Então vejo a tela "Confirme seu e-mail" com o e-mail informado e o cartão "E-mail enviado!"
    E o e-mail de confirmação chega em português
    E ao abrir um link de confirmação <link> vejo a página com o botão "Confirmar minha conta"
    E ao tocar em "Confirmar minha conta" <resultado>

    Exemplos:
      | link     | resultado                                                                                                                                         |
      | válido   | entro na conta e meu perfil existe com o nome e a data de nascimento informados |
      | vencido  | vou para /entrar com o aviso "Este link de confirmação é inválido ou já venceu. Entre com seu e-mail e senha para receber um novo link." |
      | inválido | vou para /entrar com o aviso "Este link de confirmação é inválido ou já venceu. Entre com seu e-mail e senha para receber um novo link." |

  Cenário: E-mail já cadastrado
    Dado que já existe uma conta com o e-mail "ana@exemplo.com"
    Quando tento criar uma conta com "ana@exemplo.com"
    Então vejo "Este e-mail já tem conta. Entrar?"
    E "Entrar" me leva à tela de entrar com o e-mail preenchido

  Esquema do Cenário: Formulário de cadastro inválido
    Dado que estou em "Criar conta" com todos os campos válidos
    Quando <alteração>
    E toco em "Criar conta"
    Então vejo a mensagem <mensagem> junto do campo <campo>
    E nenhuma conta é criada

    Exemplos:
      | alteração                                 | campo              | mensagem                                      |
      | deixo o nome completo vazio               | Nome completo      | "Informe seu nome completo."                  |
      | escrevo o e-mail "ana@"                   | E-mail             | "Informe um e-mail válido."                   |
      | escrevo uma data de nascimento de quem tem 17 anos | Data de nascimento | "Você precisa ter 18 anos ou mais para criar a conta." |
      | escrevo a senha "abc123"                 | Senha              | "A senha precisa ter pelo menos 8 caracteres." |
      | escrevo uma confirmação diferente da senha | Confirmar senha    | "As senhas não conferem."                     |
      | desmarco o aceite dos termos              | aceite dos termos  | "Aceite os termos para criar sua conta."      |

  Esquema do Cenário: Entrar e "Manter-me conectado"
    Dado uma conta confirmada com o e-mail "ana@exemplo.com"
    Quando entro com o e-mail e a senha corretos e "Manter-me conectado" <estado>
    Então vou para a página de onde vim, ou para a home
    E depois de fechar e abrir o navegador <resultado>

    Exemplos:
      | estado     | resultado                       |
      | marcado    | continuo na conta               |
      | desmarcado | preciso entrar de novo          |

  Esquema do Cenário: Entrar sem sucesso não revela qual dado está errado
    Dado <conta>
    Quando tento entrar com o e-mail "ana@exemplo.com" e <senha>
    Então não entro na conta
    E vejo <aviso>

    Exemplos:
      | conta                                                | senha            | aviso                                                              |
      | uma conta confirmada com o e-mail "ana@exemplo.com"  | uma senha errada | "E-mail ou senha inválidos"                                        |
      | nenhuma conta com o e-mail "ana@exemplo.com"         | qualquer senha   | "E-mail ou senha inválidos"                                        |
      | uma conta com "ana@exemplo.com" ainda não confirmada | a senha correta  | "Confirme seu e-mail para entrar. Não recebeu?" e "Reenviar link" |

  Cenário: Sair da conta
    Dado que entrei na conta com "Manter-me conectado" marcado
    Quando toco em "Sair"
    Então vou para a tela de boas-vindas
    E ao abrir /conta sou levado à tela de entrar
    E a sessão encerrada não pode mais ser renovada
```

## Regras de negócio

### Criar conta (`/criar-conta`)

> [!info] Design exato do Diego (29/11), prevalece sobre o texto abaixo e sobre o GPT
> Origem: `Imagens/design correto/criar_conta_correto.png`. **O que muda:** sem telefone (vai para "Dados pessoais"); senha continua de 8 a 72 (só o placeholder muda); **data de nascimento** e o aviso "18+" (Lei nº 13.106/2015) no cadastro, e menor de 18 não cria conta; aceite "Li e concordo...". **Para o Front:** novo formulário, máscara e validação de data. **Para o Back (contrato, decisão do Orchestrator, vetável):** `POST /me/profile` e o `criarPerfilRequestSchema` (que segue `strictObject`) **trocam `telefone` por `dataNascimento`** (obrigatória, maior de 18, o mesmo schema do formulário); telefone no corpo dá 400 (campo desconhecido); `perfilResponseSchema.telefone` vira **nullable**; `orders.customer_phone` hoje é NOT NULL: **migration aditiva torna a coluna nullable** e o pedido copia o telefone **só se houver** ([[checkout]]); `editarPerfilRequestSchema` passa a aceitar **telefone opcional (vazio ou nulo vale; se preenchido, 10 ou 11 dígitos)** em "Dados pessoais" ([[dados-pessoais]]; decisão do Orchestrator, vetável, como no desenho "Telefone (opcional)"); a **data de nascimento segue obrigatória** e a maioridade, imposta no servidor. Testes Supertest: perfil só com nome, `dataNascimento` e aceite = 201; com `telefone` no corpo = 400; menor de 18 = 400; editar o perfil sem telefone = 200. A regra de senha não muda: nada em `shared` nem no `config.toml` do Supabase.

- **Campos do design** (design exato do Diego, 29/11, `criar_conta_correto.png`), todos obrigatórios: Nome completo, E-mail, Senha, Confirmar senha, Data de nascimento e o aceite "Li e concordo com os Termos de Uso e Política de Privacidade da Leguelé Beer." (com os dois links). **Telefone saiu do cadastro** (o design não o tem); ele passa a ser informado em "Dados pessoais" ([[dados-pessoais]]).
- **Nome completo:** não pode ficar vazio; até 120 caracteres. Placeholder "Ex.: João da Silva".
- **E-mail:** formato válido; comparado sem diferenciar maiúsculas e minúsculas. Placeholder "Ex.: seuemail@email.com".
- **Senha:** de **8** a 72 caracteres, sem alteração de regra (por segurança, decisão do Orchestrator). **Desvio do mockup, vetável:** o desenho mostra o placeholder "No mínimo 6 caracteres"; a tela usa **"No mínimo 8 caracteres"**. Sem exigência de tipos de caractere. O olho mostra e esconde a senha. **Confirmar senha:** igual à senha, placeholder "Repita sua senha", com o mesmo olho.
- **Data de nascimento:** "dd/mm/aaaa" com o ícone de calendário, mesma regra de data de [[dados-pessoais]] (existe, não é futura). **Menor de 18 anos não cria conta:** a mensagem "Você precisa ter 18 anos ou mais para criar a conta." aparece no campo e nada é criado. Logo abaixo do campo, **o aviso fixo** com o selo "18+": "É necessário ser maior de 18 anos." e "A venda de bebidas alcoólicas é proibida para menores de 18 anos (Lei nº 13.106/2015)." Quem passa fica com a data no perfil (sem pedir de novo no checkout, [[checkout]]). **"Menor de 18 não cria conta" é imposto no servidor:** a Server Action do cadastro valida a maioridade com o schema compartilhado **antes** do `signUp` do Supabase (nada é criado no Auth) e a API recusa de novo (400) ao criar o perfil; checar só no navegador não vale. Editar a data em "Dados pessoais" não libera menor: o pedido confere `UNDERAGE` e `BIRTH_DATE_REQUIRED` ([[checkout]]).
- **Título e cabeçalho:** o título é **"Criar conta"** em script ("conta" em verde-limão, com faíscas dos lados), o subtítulo "Faça parte da Leguelé Beer", um fio com o lúpulo e o texto "Crie sua conta para montar sua geladeira, acompanhar pedidos e muito mais." (substitui "Criar sua conta" e "Faça parte do nosso clube e viva experiências exclusivas!"). Cada campo tem ícone, rótulo e asterisco de obrigatório. O cabeçalho é o logo centralizado com folhagens nos cantos, **sem barra inferior de abas e sem contador da Geladeira** (decisão do Orchestrator, vetável: as telas de acesso seguem o login, que o Diego aprovou; o desenho mostra a barra (com "Produto" ativo, erro do desenho) e o contador, mas não valem aqui). **A tela de entrar não muda.**
- **Confirmação por e-mail:** obrigatória. Sem confirmar, a conta não entra.
  - **Página de confirmação (`/auth/confirmar`):** o link do e-mail abre uma página com o botão "Confirmar minha conta". Abrir o link não confirma nada: só o toque no botão envia um POST ao próprio site, e só então o site chama o `/verify` do Supabase Auth, entra na conta e cria o perfil. Motivo: scanners de e-mail que abrem links gastariam o link de uso único, e um link de outra conta aberto sem querer entraria na conta errada (login CSRF). Decisão técnica de segurança do Orchestrator (2026-10-31), apontada pelo Reviewer no #162.
  - **Link inválido ou vencido:** ao tocar em "Confirmar minha conta", a pessoa vai para `/entrar` com o aviso de link inválido ou vencido (ver "Textos"). Ao entrar com e-mail e senha, a conta ainda não confirmada mostra "Reenviar link" (decisão do Diego, 2026-10-31). Link sem token ou com `type` diferente de `signup` vai direto para `/entrar` com o mesmo aviso, sem mostrar o botão.
- **Tela "Confirme seu e-mail"** (design exato do Diego, 29/11, `boas_vindas_correto.png`, parte de cima; prevalece sobre o texto anterior e sobre o GPT): depois de "Criar conta" a pessoa vai a esta tela (substitui o aviso "Enviamos um link de confirmação para {e-mail}..."). Logo central e folhagens; título **"Confirme seu e-mail"** em script ("e-mail" em verde-limão); o texto "Enviamos um e-mail de confirmação para" e, em negrito, **o e-mail informado no cadastro**; o cartão **"E-mail enviado!"** com o envelope confirmado e "Confira sua caixa de entrada e clique no link para confirmar sua conta."; o botão de contorno **"Reenviar e-mail"** com a **contagem regressiva** (começa em 00:59 ao chegar na tela e o botão fica desabilitado até zerar, **respeitando o intervalo de 60 s** que já existe entre envios; ao zerar, fica habilitado e reinicia a contagem a cada reenvio); e o link **"E-mail errado? Voltar"**, que volta ao formulário "Criar conta" com os campos preenchidos, sem a senha. Depois de reenviar, vale o texto "Enviamos um novo link para {e-mail}.". Sem barra inferior de abas e sem contador (decisão do Orchestrator, vetável: telas de acesso). **Não muda nenhuma regra de e-mail nem de segurança** (link de uso único, confirmação só pelo botão, resposta neutra).
- **Segurança do "Reenviar e-mail"** (decisão do Orchestrator, vetável; **o botão não pede senha**): (1) o e-mail **vem do estado do servidor** guardado no cadastro, num **cookie HttpOnly assinado e de vida curta** (alguns minutos) gravado pela Server Action de "Criar conta", e **nunca do corpo da requisição nem da URL**; (2) o reenvio só vale para **a conta recém-criada e ainda não confirmada** daquele estado; conta já confirmada, estado vencido ou ausente recebe a mesma resposta; (3) a **resposta é neutra e igual em qualquer caso** ("Se for possível, enviamos um novo link para {e-mail}."), sem revelar se a conta existe ou está confirmada; (4) valem os **limites já existentes** do reenvio (1 por minuto e 30 por hora, [[qualidade-compra]]); (5) a **contagem regressiva do botão é só cosmética**: quem impõe os 60 s é o servidor, e um pedido antes disso recebe a mesma resposta neutra sem enviar. **O e-mail mostrado na tela** ("Enviamos um e-mail de confirmação para ...") **vem desse mesmo estado**, **fora da URL** (LGPD), e **"E-mail errado? Voltar" apaga esse estado** antes de voltar ao formulário.
- **Página "Confirmar e-mail"** (`/auth/confirmar`, design exato, parte de baixo): título **"Confirmar e-mail"** em script, o texto "Clique no botão abaixo para confirmar seu e-mail." e o botão "Confirmar minha conta" (como já é). **Estados** (o desenho os junta num quadro só; na tela real aparece **um por vez**): (a) **Confirmando:** cartão com o indicador de carregamento, "Confirmando seu e-mail..." e "Isso pode levar alguns segundos." enquanto o POST do botão roda; (b) **Confirmado:** cartão com o selo de confirmado, **"E-mail confirmado!"**, "Sua conta foi ativada com sucesso." e o botão primário **"Entrar"**; (c) **Link inválido ou expirado:** cartão âmbar com o triângulo de alerta, "Link inválido ou expirado." e "Solicite um novo link para confirmar seu e-mail." com o botão **"Reenviar"**. **Conflitos com a regra atual, resolvidos mantendo a segurança (vetável):** (b) a regra existente já deixa a pessoa **conectada** ao confirmar (cria a sessão e o perfil); então **"Entrar" leva à home já conectada**, sem pedir a senha de novo; (c) a regra existente leva a `/entrar` com o aviso de link inválido (o e-mail de um link inválido não é conhecido nem confiável): o cartão aparece e **"Reenviar" leva a `/entrar`**, onde "Reenviar link" já existe para a conta não confirmada (informando e-mail e senha). Link sem token ou com `type` diferente de `signup` segue indo direto a `/entrar` com o aviso, sem mostrar o botão.
- **"Boas-vindas" (`/boas-vindas`, Entrar / Criar conta / Continuar como convidado)** **não tem design novo** nesta rodada (o `boas_vindas_correto.png` é da confirmação de e-mail, não dessa tela): [[boas-vindas]] segue como está.
- **Perfil:** no primeiro acesso autenticado (depois de confirmar o e-mail), o site envia à API o nome, a data de nascimento e o aceite dos termos guardados no cadastro, e a API cria o perfil do cliente. Criar o perfil é idempotente: repetir o pedido não cria outro nem muda o que existe.
  - **A API não confia nesses dados:** valida nome, data de nascimento (maior de 18) e aceite com o mesmo schema compartilhado do formulário ([[contratos-compartilhados]]) e responde 400 `VALIDATION_ERROR` se forem inválidos. O e-mail e o id da conta vêm do token, nunca do corpo.
  - **Aceite registrado no servidor:** o perfil grava a data e a hora do aceite (pelo relógio da API) e as versões dos Termos de Uso e da Política de Privacidade em vigor, que são as datas de "Última atualização" de [[termos-privacidade]]. A versão vem da API, não do site.
  - **Admin:** se o e-mail confirmado da conta for o de `ADMIN_EMAIL`, a criação do perfil também grava o papel admin ([[guards-api]]).
- **API do perfil (decisões do Back, 2026-10-30):** `POST /me/profile` responde 201 na criação e 200 com o perfil existente (também em chamadas simultâneas); `GET /me/profile` responde 404 enquanto não há perfil. As versões dos Termos e da Política ficam em `LEGAL_VERSIONS` (`apps/api/src/modules/account/domain/legal-versions.ts`), hoje 2026-10-30; quem muda um texto legal atualiza a data lá junto. O perfil que o seed do admin cria só com o papel não conta como perfil: o primeiro `POST` o completa e mantém o papel admin. O papel admin vem do e-mail do token comparado com `ADMIN_EMAIL` (sem diferenciar maiúsculas), porque o Supabase só emite token para e-mail confirmado.
- **Prova do e-mail confirmado:** o Supabase local passa a exigir confirmação (`enable_confirmations = true` em `supabase/config.toml`; sem confirmar, não há token). Além disso, a API só concede admin se `auth.users.email_confirmed_at` da conta (lida pelo id do token, somente leitura, query parametrizada, no mesmo Postgres) estiver preenchido; senão o perfil nasce como cliente. A API não usa a chave de serviço e não confia em `user_metadata`, que o usuário edita. O papel do `DATABASE_URL` precisa de SELECT em `auth.users` (o `postgres` do Supabase local tem; conferido). Token sem a claim `email` é recusado com 401 em todas as rotas, porque o produto só tem conta de e-mail e senha.
- **Textos** (design do Diego, 29/11): "Criar conta", "Faça parte da Leguelé Beer", o texto de apoio acima, os rótulos "Nome completo", "E-mail", "Senha", "Confirmar senha" e "Data de nascimento", os placeholders do desenho, "Li e concordo com os Termos de Uso e Política de Privacidade da Leguelé Beer.", "Criar conta", "Já tem uma conta?" e "Entrar".
- **"Já tem uma conta? Entrar" no fim, na mesma linha:** a pergunta "Já tem uma conta?" e o link "Entrar" ficam lado a lado, na mesma linha (decisão do Diego, 2026-11-02), abaixo do botão "Criar conta", no fim do formulário. Na 3ª rodada o Diego disse: "a pergunta se já tem conta deve vir ao final e não no início". Isso substitui a posição no topo da 2ª rodada. Critério verificável: em 390x844, "Já tem uma conta? Entrar" está abaixo do botão "Criar conta" e a tela mantém o logo e rola em 390x844, sem barra de rolagem visível: `/criar-conta` é a única tela de acesso com rolagem vertical nessa medida (decisão do Diego, 2026-11-03, "1- c", que substitui a condição pendente). O Front pode compactar o formulário, sem encolher o logo e sem texto novo (são os textos do Figma).
- **Aceite dos Termos visível:** o Diego disse: "no fim da página (a caixinha marcável) está com visibilidade ruim". A caixa do aceite ("Eu aceito os Termos de Uso e a Política de Privacidade") precisa ficar bem visível. Critério verificável: o contorno da caixa tem contraste mínimo de 9:1 sobre o fundo (regra de [[identidade-visual]], 2026-11-03; acima dos 3:1 do WCAG 1.4.11 e dos campos de digitar) e a linha toda (caixa e texto) tem alvo de toque de 44 px. Usa os tokens existentes; se exigir cor nova, o Front propõe ao Diego (decisão do Orchestrator de 2026-11-02, reversível, sujeita a veto do Diego).
- **Texto do card:** "Este e-mail já tem conta. Entrar?". Isso revela que o e-mail tem conta; o card aceita esse risco no cadastro, e o login continua sem revelar.
- **Termos de Uso e Política de Privacidade:** os links abrem `/termos` e `/privacidade` ([[termos-privacidade]]). O LB-22 entrou no MVP, na fase 1 do acesso, antes deste card (decisão do Diego, 2026-10-29).

### Entrar (`/entrar`)

- Campos E-mail e Senha, "Manter-me conectado", "Esqueci minha senha" (leva à [[recuperacao-senha]]), botão "Entrar" e o link "Criar conta". Mesmo visual de "Criar conta" ([[identidade-visual]]).
- **Distribuição na altura:** em 390x844, o conteúdo de `/entrar` (título, campos, ações e o rodapé "Ainda não tem conta? Criar conta") fica agrupado, sem vão grande entre os blocos nem embaixo. O Diego pediu mais espaço na 1ª rodada ("da pra espalhar mais...") e, na 2ª, achou que o limite de 48 px embaixo ficou "espaçado demais" (2026-11-02). Critério (decisão do Orchestrator de 2026-11-02, técnica e reversível, sujeita à inspeção do Diego): vão de 24 a 48 px entre dois blocos vizinhos; o grupo de conteúdo fica centralizado na altura disponível, e o espaço livre se reparte em cima e embaixo, sem esticar os blocos; nenhum bloco se sobrepõe nem sai da tela; sem limite de vão embaixo. Sem texto novo.
- **Botão "Entrar" com seta:** o botão "Entrar" tem a mesma seta do botão da [[boas-vindas]]: mesmo ícone e mesmo traço, presa à borda direita do botão (decisão do Diego, 2026-11-03). Sem texto novo.
- **Divisor "ou":** entre o botão "Entrar" e o convite para criar conta há um divisor: linha, o texto "ou" e outra linha (decisão do Diego, 2026-11-03).
- **Convite em uma linha:** "Ainda não tem conta? Criar conta" fica numa linha só, em 390x844 (decisão do Diego, 2026-11-03). Sem cenário Gherkin novo: a spec já passa do limite de 6; a verificação é E2E.
- **"Manter-me conectado":** começa com o valor vindo da [[boas-vindas]], ou marcado quando a pessoa chega por outro caminho. Marcado: a sessão continua depois de fechar o navegador, por até 30 dias sem uso. Desmarcado: a sessão acaba ao fechar o navegador.
- **"30 dias sem uso" no site:** com a opção marcada, os cookies de sessão têm validade de 30 dias, renovada a cada requisição ao site; depois de 30 dias sem abrir o site, o navegador descarta os cookies e a pessoa entra de novo. Com a opção desmarcada, os cookies não têm validade e somem ao fechar o navegador. O tempo de inatividade nativo do Supabase Auth exige o plano Pro, que fere a restrição "tudo gratuito" ([[ADR-001-stack]]); por isso os 30 dias ficam no site (decisão do Orchestrator, 2026-10-29).
- **Risco aceito:** o refresh token não vence no Supabase. Um cookie copiado antes dos 30 dias continua valendo até a sessão ser renovada ou encerrada (por "Sair" ou pela troca de senha).
- **Depois de entrar:** volta à página de onde a pessoa veio (só endereços do próprio site), ou à home.
- **Erro de credencial:** sempre "E-mail ou senha inválidos", exista ou não a conta.
- **Aviso some ao editar:** o aviso vermelho de `/entrar` ("E-mail ou senha inválidos" ou "Não foi possível concluir agora. Tente de novo em instantes.") some assim que a pessoa edita o e-mail ou a senha, sem esperar um novo envio (decisão do Diego, 2026-11-01).
- **Sair:** o botão "Sair" fica no fim da tela de perfil e, até ela existir, no menu da conta. Encerra a sessão deste aparelho no Supabase Auth (a renovação deixa de funcionar), apaga os cookies e leva à [[boas-vindas]]. O token de acesso já emitido continua aceito pela API até vencer, no máximo 1 hora (risco aceito, igual ao de [[recuperacao-senha]]).

### Sessão e cookies

- **Onde fica o token:** só em cookies do site, nunca em `localStorage` nem em variável acessível ao JavaScript da página.
- **Atributos dos cookies de sessão:** `HttpOnly`, `Secure` (menos em `http://localhost` no desenvolvimento), `SameSite=Lax` e `Path=/`.
- **Consequência:** como o navegador não lê o token, o login, a renovação e as chamadas autenticadas à API saem do lado servidor do site (Server Components, Server Actions ou rotas do Next), que repassa o token à API em `Authorization: Bearer` ([[contratos-compartilhados]]).
- **Validade do token de acesso:** 1 hora (padrão do Supabase Auth). A renovação usa o refresh token, de uso único, com uma janela de reuso de 10 segundos no Supabase Auth (o mesmo refresh token ainda é aceito nesse intervalo, para renovações simultâneas de abas ou requisições paralelas).

### Limites de tentativa

Fonte única dos limites das rotas de acesso. Ficam na configuração versionada do Supabase local e precisam ser replicados no Supabase da nuvem no LB-8 (#17), como registra o [[roteiro-mvp]].

| Ação | Limite |
| --- | --- |
| Entrar e criar conta | 30 tentativas a cada 5 minutos por IP |
| Verificação de links (confirmação e recuperação) | 30 a cada 5 minutos por IP |
| Envio de e-mails (confirmação, reenvio e recuperação) | 1 por minuto para o mesmo e-mail e 30 por hora no total |
| Renovação de sessão | 150 a cada 5 minutos por IP |

A API ([[api-base]]) não recebe login nem cadastro: o limite global dela (100 requisições por minuto por IP) vale para as outras rotas.

### E-mails

- Modelos de confirmação em português, versionados com a configuração do Supabase local.
- No desenvolvimento e nos testes, os e-mails são lidos no visualizador de e-mails do Supabase local; nenhum e-mail sai para fora.

## Textos

Aprovados pelo Diego em 2026-10-29 (pergunta 4), que autorizou acrescentar os textos necessários; os acrescentados pelo Spec estão marcados com *. As mensagens dos campos estão no cenário "Formulário de cadastro inválido".

| Lugar | Texto proposto |
| --- | --- |
| Título da tela de entrar | "Entrar na sua conta" (mesmo estilo de "Criar conta") |
| Subtítulo da tela de entrar | Nenhum. O Diego pediu para retirar "Que bom te ver de novo!" (2026-11-03) |
| Placeholders de entrar | "Digite seu e-mail" e "Digite sua senha" (os do Figma) |
| Link | "Esqueci minha senha" |
| Rodapé de entrar | "Ainda não tem conta?" e "Criar conta" |
| Divisor de entrar | "ou" (entre linhas), acima do rodapé (decisão do Diego, 2026-11-03) |
| Aviso depois do cadastro | "Enviamos um link de confirmação para {e-mail}. Abra o e-mail para ativar sua conta." |
| Aviso de e-mail não confirmado | "Confirme seu e-mail para entrar. Não recebeu?" e a ação "Reenviar link" |
| Assunto do e-mail de confirmação | "Confirme sua conta na Leguelé Beer" |
| Corpo do e-mail de confirmação * | "Olá, {nome}! Toque no botão abaixo para ativar sua conta na Leguelé Beer." e o botão "Confirmar minha conta" |
| Botão da página de confirmação (`/auth/confirmar`) | "Confirmar minha conta" |
| Aviso de link de confirmação inválido ou vencido (em `/entrar`) | "Este link de confirmação é inválido ou já venceu. Entre com seu e-mail e senha para receber um novo link." |
| Depois de reenviar o link * | "Enviamos um novo link para {e-mail}." |
| Falha de rede ou erro inesperado * | "Não foi possível concluir agora. Tente de novo em instantes." |
| Senha visível ou escondida (leitor de tela) * | "Mostrar senha" e "Esconder senha" |

## Seams de teste

> [!info] Proposta, ainda não combinada com o Diego
> Tirada do plano de testes do card.

- **Schemas de cadastro e de entrar:** testes unitários em `packages/shared` (senha, e-mail, data de nascimento, confirmação, aceite).
- **Criar perfil idempotente:** caso de uso testado com repositório em memória; rota testada com Supertest e banco real (primeira chamada cria, a segunda não duplica).
- **Formulários:** testes de componente com as mensagens de erro.
- **Perfil com dados adulterados:** Supertest com nome ou data de nascimento inválidos no corpo (400) e conferência de que a data e as versões do aceite vêm da API.
- **Cookies:** teste unitário da função que monta as opções de cookie (com e sem "Manter-me conectado") e E2E conferindo `HttpOnly`, `SameSite` e a validade.
- **Cenários desta spec:** E2E com o Supabase local, lendo o e-mail de confirmação no visualizador de e-mails.

## Fora de escopo

- Login com Google e Facebook (LB-26, #41, MVP+): spec própria, [[login-social]].
- Recuperação de senha ([[recuperacao-senha]]).
- Proteção das rotas da API e do site ([[guards-api]]).
- Edição de perfil com nascimento e CPF (LB-29, #44).
- Envio real de e-mails por um provedor (SMTP) e projeto Supabase na nuvem: LB-8 (#17). Criar conta num provedor de e-mail é decisão do Diego.
- 2FA.

## Decisões relacionadas

- [[ADR-001-stack]]: Supabase Auth, com a API validando o JWT.
- [[api-base]]: formato de erro e template de módulo (a conta é o primeiro módulo).
- [[boas-vindas]], [[recuperacao-senha]], [[guards-api]], [[identidade-visual]]
- [[GLOSSARY]]: Cliente, Convidado, Perfil.
- [[termos-privacidade]]: destino dos links do aceite.

### Decisão do Orchestrator (2026-10-29)

- **"30 dias sem uso":** contados no site, pela validade dos cookies renovada a cada uso (opção A). O plano Pro do Supabase (opção B) fere a restrição "tudo gratuito" do [[ADR-001-stack]] e do [[ADR-002-hospedagem-api]]; a opção A mantém os 30 dias já aprovados. O limite do cookie copiado é risco aceito.

### Decisão do Orchestrator (2026-10-31)

- **Página com botão em `/auth/confirmar`:** o link do e-mail abre uma página, e só o POST do botão "Confirmar minha conta" chama o `/verify`. Protege contra scanners de e-mail que gastam o link e contra login CSRF (apontado pelo Reviewer no #162).

### Decisões do Diego (2026-11-02)

- **Entrar:** "da pra espalhar mais, dar mais espaço ao invés de deixar tudo colado no meio pra não ficar um espaço em branco muito grande em baixo de Criar conta". Regra "Distribuição na altura" em "Entrar".
- **Criar conta:** "coloque o Entrar ao lado do Já tem uma conta?" (mesma linha). Regra em "Criar conta".
- **Aprovadas sem mudança:** Confirmação do e-mail.

### Decisões do Diego (2026-11-03)

- **`/criar-conta` mantém o logo e rola ("1- c"):** única tela de acesso com rolagem em 390x844, sem barra visível. Regra em "Criar conta" e em [[identidade-visual]].

### Decisões do Diego (2026-11-02, 3ª rodada)

- **Sem scroll em todas as páginas:** "retire o scroll das páginas (todas)". `/criar-conta`, `/entrar` e `/auth/confirmar` cabem em 390x844 sem rolagem vertical e sem barra de rolagem visível; regra geral em [[identidade-visual]] ("Telas e layout").
- **Criar conta:** "tem no fim da página (a caixinha marcável) está com visibilidade ruim e a pergunta se já tem conta deve vir ao final e não no início". Regras "Já tem uma conta? Entrar no fim" e "Aceite dos Termos visível" em "Criar conta".
- **Aprovadas sem mudança:** Entrar ("entrar boa") e Confirmação do e-mail. Sem cenário Gherkin novo: a spec já passa do limite de 6.

### Decisões do Diego (2026-11-02, 2ª rodada)

- **Criar conta:** "a parte de 'já tem uma conta? Entrar' está muito escondida no fundo, reveja como pode fazer pra ficar mais visível". Critério: visível sem rolar em 390x844. Na 3ª rodada o Diego voltou atrás sobre a posição (link ao final, abaixo de "Criar conta"); ver a próxima seção.
- **Entrar:** "ficou espaçado demais". O limite de 48 px sai; entra o critério do Orchestrator (24 a 48 px entre blocos, grupo centralizado, sem limite embaixo), sujeito à inspeção do Diego. Sem cenário Gherkin novo: a spec já passa do limite de 6 cenários; as duas regras de layout ficam em "Regras de negócio", com E2E em viewport 390x844 (posição dos elementos).

### Decisões do Diego (2026-11-01)

- **Aviso vermelho de `/entrar` ("2- A"):** o aviso de credenciais inválidas ou de erro some assim que a pessoa edita o e-mail ou a senha, sem esperar novo envio. Sem cenário Gherkin novo: a spec já passa do limite de 6 cenários; a regra fica em "Entrar".

### Decisões do Diego (2026-10-31)

- **Link de confirmação inválido ou vencido ("1- A"):** a pessoa vai para `/entrar` com o aviso "Este link de confirmação é inválido ou já venceu. Entre com seu e-mail e senha para receber um novo link."

### Decisões do Diego (2026-10-29)

- **Pergunta 4:** textos propostos aprovados, com autorização para acrescentar os necessários.
- **Pergunta 5:** o LB-22 (Termos de Uso e Política de Privacidade) entra no MVP, na fase 1, antes deste card.

## Decisões tomadas sem consulta

Decisões pequenas e fáceis de reverter, pela política de autonomia. Qualquer uma pode ser vetada.

- **Todos os campos do Figma obrigatórios,** porque nenhum está marcado como opcional.
- **Senha de 8 a 72 caracteres,** sem regra de tipos de caractere (recomendação atual de segurança; 72 é o limite do hash do Supabase Auth).
- **Telefone com 10 ou 11 dígitos,** com DDD.
- **"Manter-me conectado":** até 30 dias sem uso quando marcado; termina ao fechar o navegador quando desmarcado.
- **Cookies `HttpOnly`** e chamadas autenticadas pelo lado servidor do site. A documentação do Supabase diz que `HttpOnly` não é necessário porque o cliente do navegador precisa ler o token; aqui o cliente do navegador não é usado, e o token fica fora do alcance de scripts injetados na página.
- **Limites de tentativa:** os valores da tabela, próximos dos padrões do Supabase Auth.
- **"Sair" na fase 1,** pedido pelo Reviewer, com o token de acesso valendo até 1 hora depois.
- **Tela de entrar no visual de "Criar conta",** já que o Figma não tem essa tela.
- **Conta sem confirmação não entra** (o card pede confirmação por e-mail).

## Tickets propostos

| Issue | Ajuste proposto | Motivo |
| --- | --- | --- |
| #40 LB-25 | Link para esta spec; critérios: os 6 cenários; campos do Figma (inclui telefone e aceite dos termos); senha de 8 a 72; "Manter-me conectado" com 30 dias; cookies `HttpOnly`; aceite gravado pela API; "Sair"; e-mails no Supabase local; envio real (Resend) movido para #17 | O card não tem telefone, aceite dos termos nem regras de senha, e cita o Resend, que depende de conta nova |
| #17 LB-8 | Acrescentar: configurar o envio de e-mails do Supabase Auth na nuvem (provedor a decidir pelo Diego) e replicar a tabela "Limites de tentativa" | Saiu do LB-25 |
