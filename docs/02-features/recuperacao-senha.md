---
status: pronto
conferido: 2026-12-16
modulo: conta
card-notion: https://app.notion.com/p/3fd490a7ac7d814fbeded6d8c0143a57
prioridade: P0
criado: 2026-10-29
atualizado: 2026-12-16
issues:
  - "#42 LB-27"
tags:
  - feature
---

# Recuperação de senha

> [!info] Origem
> Derivada do card do Notion **LB-27** (#42) e da tela "Recuperar senha" do Figma. Depende de [[cadastro-login]]. Os e-mails ficam no visualizador de e-mails do Supabase local, como no cadastro. O Figma não tem a tela de nova senha: ela segue o visual de "Recuperar senha".

## História de usuário

- **Como** cliente que esqueceu a senha
- **Quero** receber um link por e-mail e definir uma senha nova
- **Para** voltar a entrar na minha conta

## Cenários

```gherkin
# language: pt
Funcionalidade: Recuperação de senha

  Cenário: Pedir o link de recuperação
    Dado uma conta confirmada com o e-mail "ana@exemplo.com"
    E que estou em "Recuperar senha"
    Quando informo "ana@exemplo.com" e toco em "Enviar link de recuperação"
    Então vejo o cartão "E-mail enviado!" com o aviso genérico de envio
    E chega um e-mail em português com o link para redefinir a senha

  Cenário: E-mail sem conta recebe o mesmo aviso
    Dado que não existe conta com o e-mail "ninguem@exemplo.com"
    Quando peço a recuperação para "ninguem@exemplo.com"
    Então vejo o mesmo aviso genérico de envio
    E nenhum e-mail é enviado

  Cenário: Definir a nova senha
    Dado que pedi a recuperação e abri o link do e-mail em menos de 1 hora
    Quando defino uma nova senha válida e a confirmo
    Então entro na conta e vou para a home
    E a senha antiga deixa de funcionar
    E a nova senha funciona na tela de entrar

  Esquema do Cenário: Link que não vale mais
    Dado um link de recuperação <situação>
    Quando abro o link
    Então vejo a tela de nova senha, sem nenhum aviso
    E ao salvar uma nova senha válida vejo o cartão "Link inválido ou expirado"
    E a senha da conta não muda
    E a ação "Pedir novo link" me leva a "Recuperar senha"

    Exemplos:
      | situação                         |
      | enviado há mais de 1 hora        |
      | já usado para trocar a senha     |
      | substituído por um pedido novo   |

  Esquema do Cenário: Nova senha inválida
    Dado que abri um link de recuperação válido
    Quando <alteração> e toco em "Salvar nova senha"
    Então vejo a mensagem <mensagem>
    E a senha não muda

    Exemplos:
      | alteração                                  | mensagem                                       |
      | escrevo a nova senha "abc123"              | "A senha precisa ter pelo menos 8 caracteres." |
      | escrevo uma confirmação diferente da senha | "As senhas não conferem."                      |
```

## Regras de negócio

- **Endereços:** `/recuperar-senha` (pedir o link) e `/nova-senha` (definir a nova senha, aberta pelo link).
- **Aviso genérico:** o mesmo para e-mail com ou sem conta; nunca revela se o e-mail está cadastrado.
- **Validade do link:** 1 hora ("como diz a tela do Figma": **superado em 29/11**; o design do Diego não mostra a validade na tela, então ela **só aparece no e-mail**). O link vale uma única vez; um pedido novo invalida o anterior.
- **Quando o link é gasto:** abrir `/nova-senha` pelo link não gasta nada, para que scanners de e-mail que abrem links não o invalidem (como na confirmação do cadastro, #167). Só o POST de salvar a nova senha usa o link. Por isso o link vencido, já usado ou substituído só é detectado ao salvar: aí aparece "Este link expirou ou já foi usado." com "Pedir novo link" (decisão técnica do Orchestrator, 2026-10-31).
- **Nova senha:** mesmas regras do cadastro (8 a 72 caracteres), com confirmação ([[cadastro-login]]).
- **Altura da tela de nova senha:** em 390x844, o conteúdo de `/nova-senha` (título, campos e botão "Salvar nova senha") fica agrupado, sem vão grande entre os blocos nem embaixo. O Diego pediu "tentar usar melhor o espaço em branco" e, na 2ª rodada, achou que o limite de 96 px deixou "espaçado demais" (2026-11-02). Critério (decisão do Orchestrator de 2026-11-02, técnica e reversível, sujeita à inspeção do Diego): vão de 24 a 48 px entre dois blocos vizinhos; o grupo de conteúdo fica centralizado na altura disponível, e o espaço livre se reparte em cima e embaixo, sem esticar os blocos; nenhum bloco se sobrepõe nem sai da tela; sem limite de vão embaixo. Sem texto novo.
- **Depois de trocar:** a pessoa entra na conta e vai para a home; as outras sessões abertas da conta são encerradas.
- **Token já emitido (risco aceito):** encerrar as outras sessões impede que elas sejam renovadas, mas o token de acesso que elas já têm continua aceito pela API até vencer, no máximo 1 hora (validade padrão do Supabase Auth). O mesmo vale para "Sair" ([[cadastro-login]]). Revogar na hora exigiria a API consultar o Supabase a cada requisição.
- **Pedidos repetidos:** um novo pedido para o mesmo e-mail só é aceito 60 segundos depois do anterior; antes disso, o aviso genérico aparece igual e nenhum e-mail novo sai.
- **Tela "Recuperar Senha"** (design exato do Diego, 29/11, `recuperar_senha_correto.png`, prevalece sobre o texto anterior e sobre o GPT; `/recuperar-senha`): botão de voltar (círculo com seta, à esquerda) que leva a `/entrar`; logo central; título **"Recuperar Senha"** em script ("Senha" em verde-limão, faíscas dos lados); o texto "Informe seu e-mail para receber um link de redefinição de senha."; o fio com o lúpulo; o campo **E-mail** (ícone, asterisco, placeholder "Ex.: seuemail@email.com"); o botão primário **"Enviar link de recuperação"** (com o ícone de envio); e, no fim, **"Lembrou sua senha? Entrar"** (o link leva a `/entrar`). Folhagens de lúpulo nos cantos. **Sem barra inferior de abas e sem contador** (decisão do Orchestrator, vetável: telas de acesso). Substitui o desenho do Figma, que tinha os cartões "Verifique sua caixa de entrada", "O link tem validade" e "Precisa de ajuda?" e o link "Voltar para o login": **esses cartões saem da tela** (a validade de 1 hora fica no e-mail; "Nosso suporte" sai).
- **Estado "E-mail enviado!"** (design exato): depois de enviar, aparece abaixo do botão um cartão com o ícone de envelope confirmado, o título **"E-mail enviado!"** e o texto. **A regra de neutralidade continua:** o texto é o aviso genérico, igual para e-mail com ou sem conta: **"Se houver uma conta com esse e-mail, você vai receber o link em instantes. Verifique sua caixa de entrada e também o spam."** O desenho diz "Enviamos um link para redefinir sua senha": **desvio vetável**, porque isso afirmaria que o e-mail existe. O título "E-mail enviado!" é o mesmo nos dois casos.
- **Tela "Nova Senha"** (design exato do Diego, 29/11, `nova_senha_correto.png`, prevalece sobre o texto anterior e sobre o GPT; `/nova-senha`): botão de voltar (leva a `/entrar`); logo central; título **"Nova Senha"** em script ("Senha" em verde-limão, faíscas dos lados); o texto "Defina uma nova senha para continuar acessando sua conta."; o fio com o lúpulo; os campos **"Nova senha"** ("Digite sua nova senha") e **"Confirmar nova senha"** ("Confirme sua nova senha"), cada um com ícone de cadeado e o **olho** que mostra e esconde; o cartão **"Requisitos da senha:"** com o selo de escudo; o botão primário **"✓ Salvar nova senha"**; folhagens nos cantos. **Sem barra inferior de abas e sem contador** (decisão do Orchestrator, vetável: telas de acesso).
- **Requisitos da senha** (decisão do Orchestrator, vetável): o desenho lista maiúscula, minúscula e número, que **não existem na regra** (8 a 72 caracteres, sem exigência de tipos, [[cadastro-login]]), e **não viram regra nova**. O cartão mostra **só "Mínimo de 8 caracteres"**, que ganha o ✓ verde quando a senha digitada tem 8 ou mais caracteres e fica com o círculo vazio antes disso.
- **Estado "Link inválido ou expirado"** (design exato): um cartão vermelho com o ícone de corrente quebrada, o título **"Link inválido ou expirado"**, o texto **"O link de redefinição de senha não é mais válido. Solicite um novo link para continuar."** e o botão de contorno **"Pedir novo link"**, que leva a `/recuperar-senha`. **O comportamento não muda:** o cartão só aparece **ao salvar** (abrir a página pelo link não gasta nem confere nada). Substitui o texto "Este link expirou ou já foi usado.". O estado de sucesso segue como está ("Senha alterada. Você já está na sua conta." e a ida à home).
- **Estados na mesma imagem:** o desenho junta os requisitos e o cartão de link inválido num quadro só; na tela real o cartão vermelho aparece **abaixo do botão** depois de uma tentativa de salvar com link inválido.

- **"Nosso suporte":** texto sem link (decisão do Diego, 2026-10-29). **Superado em 29/11:** o texto de suporte saiu da tela com o design novo.

## Textos

Aprovados pelo Diego em 2026-10-29 (pergunta 4), que autorizou acrescentar os textos necessários; os acrescentados pelo Spec estão marcados com *.

| Lugar | Texto proposto |
| --- | --- |
| Aviso genérico de envio | "Se houver uma conta com esse e-mail, você vai receber o link em instantes. Verifique sua caixa de entrada e também o spam." (título do cartão: "E-mail enviado!") |
| Título da tela de nova senha | "Nova senha" (mesmo estilo de "Recuperar senha") |
| Campos da nova senha | "Nova senha" / "Digite sua nova senha" e "Confirmar nova senha" / "Confirme sua nova senha" (design do Diego, 29/11) |
| Botão | "Salvar nova senha" |
| Link inválido | Título "Link inválido ou expirado", texto "O link de redefinição de senha não é mais válido. Solicite um novo link para continuar." e a ação "Pedir novo link" (design do Diego, 29/11; era "Este link expirou ou já foi usado.") |
| Assunto do e-mail | "Redefina sua senha da Leguelé Beer" |
| Corpo do e-mail * | "Recebemos um pedido para redefinir sua senha. O link vale por 1 hora." e o botão "Redefinir senha"; abaixo, "Se não foi você, ignore este e-mail." |
| Depois de salvar a nova senha * | "Senha alterada. Você já está na sua conta." |
| Falha de rede ou erro inesperado * | "Não foi possível concluir agora. Tente de novo em instantes." |

## Seams de teste

> [!info] Proposta, ainda não combinada com o Diego
> Tirada do plano de testes do card.

- **Schema da nova senha:** reaproveita o schema de senha do cadastro (teste unitário em `packages/shared`).
- **Formulários:** testes de componente com as mensagens.
- **Cenários desta spec:** E2E com o Supabase local, lendo o link no visualizador de e-mails; a validade de 1 hora é testada com a configuração de validade do Supabase local reduzida no ambiente de teste, sem esperar.

## Fora de escopo

- Recuperação por SMS.
- Troca de senha de dentro da conta (com a senha atual): [[conta-seguranca-suporte]].
- Envio real de e-mails por um provedor: LB-8 (#17).

## Decisões relacionadas

- [[cadastro-login]]: regras de senha e tela de entrar.
- [[identidade-visual]]

### Decisões do Diego (2026-11-02)

- **Nova senha:** "tentar usar melhor o espaço em branco". Regra "Altura da tela de nova senha" em "Regras de negócio", sem cenário novo (o limite de 6 vale).
- **Aprovada sem mudança:** Recuperar senha.
- **3ª rodada ("nova senha boa", "recuperar senha boa"):** as duas telas mantêm texto, logo e cor e passam a seguir a regra geral de [[identidade-visual]]: cabem em 390x844 sem rolagem vertical (o que pode exigir compactar padding e vãos de `/recuperar-senha`) e sem barra de rolagem visível, com rolagem possível em telas menores (360x600, zoom de 200%). O critério de vão da 2ª rodada continua valendo.
- **2ª rodada:** "ficou espaçado demais". O limite de 96 px sai; entra o critério do Orchestrator (24 a 48 px entre blocos, grupo centralizado, sem limite embaixo), sujeito à inspeção do Diego.

### Decisão do Orchestrator (2026-10-31)

- **Link gasto só ao salvar:** abrir a página do link não gasta nada, por segurança contra scanners de e-mail, como no #167. O link vencido ou já usado é detectado no POST de salvar a nova senha, e o aviso "Este link expirou ou já foi usado." com "Pedir novo link" aparece nessa hora.

## Decisões tomadas sem consulta

Decisões pequenas e fáceis de reverter, pela política de autonomia. Qualquer uma pode ser vetada.

- **Link de uso único** e invalidado por um pedido novo.
- **Outras sessões encerradas** depois de trocar a senha.
- **Intervalo de 60 segundos** entre pedidos para o mesmo e-mail.

## Tickets propostos

| Issue | Ajuste proposto | Motivo |
| --- | --- | --- |
| #42 LB-27 | Link para esta spec; critérios: os 5 cenários; validade de 1 hora (Figma); uso único; endereços `/recuperar-senha` e `/nova-senha` | O card não define validade, link usado nem senha inválida; os endereços do card (`/esqueci-senha`) mudam para casar com o título da tela |
