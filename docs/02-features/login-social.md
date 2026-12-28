---
status: pronto
modulo: conta
card-notion: LB-26
prioridade: P2
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
---

# Entrar com Google e Facebook (LB-26)

> [!info] Origem e recomendação
> Liberado pelo Diego em 27/12. Cabe no plano gratuito do Supabase, que [inclui provedores sociais](https://supabase.com/pricing). **Recomendo entregar o Google primeiro**: o Facebook pede publicar um aplicativo na Meta e pode não devolver o e-mail.

## História de usuário

- **Como** cliente no celular
- **Quero** entrar com a conta que já uso
- **Para** não criar mais uma senha

## Cenários

```gherkin
# language: pt
Funcionalidade: Entrar com Google e Facebook

  Cenário: Primeiro acesso com o Google
    Dado que não tenho conta na Leguelé
    Quando toco em "Continuar com Google" e autorizo
    Então abro "Completar cadastro" com o meu nome preenchido
    E, ao informar a data de nascimento e aceitar os Termos e a Privacidade, entro na conta

  Cenário: Quem já tem conta volta para onde estava
    Dado que já completei o cadastro e estava em "Finalizar pedido"
    Quando entro com o Google
    Então volto a "Finalizar pedido" com a minha Geladeira

  Cenário: Mesmo e-mail de uma conta com senha
    Dado uma conta confirmada com senha e o e-mail "ana@exemplo.com"
    Quando entro com o Google que usa "ana@exemplo.com"
    Então entro na mesma conta, com os mesmos pedidos e endereços
    E a senha continua funcionando

  Cenário: Cadastro não completado
    Dado que autorizei o Google, mas saí antes de completar o cadastro
    Quando tento abrir "Minha Conta" ou "Finalizar pedido"
    Então vou para "Completar cadastro"
    E a API não aceita pedido desta conta

  Esquema do Cenário: Autorização que não dá certo
    Quando <situação>
    Então volto a "Entrar" com "<mensagem>", sem sessão

    Exemplos:
      | situação                                  | mensagem                                                                        |
      | cancelo na tela do provedor               | Login cancelado.                                                                |
      | o código do retorno venceu ou já foi usado | Não foi possível entrar agora. Tente de novo.                                  |
      | o provedor não devolve e-mail             | Sua conta não tem um e-mail disponível. Entre com e-mail e senha.               |

  Cenário: Menor de 18 anos
    Dado que estou em "Completar cadastro"
    Quando informo uma data de nascimento de menos de 18 anos
    Então vejo a mesma recusa do cadastro comum e a conta não é liberada
```

## Regras de negócio

- **Botões:** "Continuar com Google" (e "Continuar com Facebook" na segunda fase) em **Entrar** e **Criar conta**, abaixo do formulário, separados por "ou". A boas-vindas não muda. Botão de provedor não configurado **não aparece**.
- **Como o site sabe o que está configurado:** por uma lista no servidor do site (variável de ambiente, por exemplo `LOGIN_SOCIAL=google`), que não é segredo. Vazia ou ausente: nenhum botão e nenhum "ou". A rota de ida recusa provedor fora da lista. Só entra na lista depois de ativado e testado no painel do Supabase.
- **Ao tocar:** botão com indicador e os dois desabilitados até sair da página.
- **Fluxo obrigatório: código com PKCE** (S256), todo no servidor do site.
  - **Nunca o fluxo implícito:** nenhum token no endereço da página nem ao alcance do JavaScript. Um retorno com token e sem código é tratado como falha.
  - **O verificador** nasce no servidor a cada tentativa e fica num cookie `HttpOnly`, `SameSite=Lax`, `Secure` em produção, com validade de 5 minutos. `Lax` é necessário porque a volta vem de outro site.
  - O cookie é apagado no retorno, com sucesso ou falha. Sem ele, o código não é trocado e a pessoa vê "Não foi possível entrar agora. Tente de novo."
  - O destino depois do login fica nesse mesmo cookie ou em outro igual, não no endereço de retorno.
- **O botão é um link (GET)** para uma rota do próprio site, que cria o verificador e redireciona ao provedor. Não é formulário: a política `form-action 'self'` pode barrar o redirecionamento, e ela **não** deve ser afrouxada por causa disso. O link não pode ser pré-carregado (sem `prefetch`), e a resposta sai sem cache.
- **Conta sem senha:** em Segurança, quem nunca criou uma senha **não vê** os campos de senha: vê "Você entra com o Google." e "Criar uma senha", que leva a "Recuperar senha" e confirma pelo e-mail. Ao excluir a conta, refaz o login com o Google no lugar da senha.
  - **Quem decide é o servidor:** a conta tem senha quando `auth.users.encrypted_password` não é nulo nem vazio. A API devolve ao site só um sim ou não (proposta: `temSenha` na leitura do perfil), nunca o hash, nem em log.
  - **Nunca pela lista de provedores do token.** O Back simulou no Supabase local, em 27/12: a conta só com Google que cria uma senha continua com `providers: ["google"]`, sem identidade de e-mail, e mesmo assim entra com a senha.
  - **Criou a senha:** a partir daí, Segurança mostra "Senha atual" e ela é obrigatória, e excluir a conta também pede a senha.
  - A troca confere isso de novo no servidor do site ao salvar. Se a leitura falhar, mostra erro com "Tentar de novo"; nunca libera a troca sem a senha atual.
  - Isto completa a spec de Segurança, que não previa mudança na API: esse campo entra com a LB-26.
- **Completar cadastro:** tela nova, porque o provedor não informa nascimento nem aceite. Nome editável, data de nascimento e aceite, com as regras de [[cadastro-login]] e [[dados-pessoais]]. Tem "Sair".
- **Dados pedidos ao provedor:** só nome e e-mail. A foto não é usada: o avatar é a arte da marca.
- **Volta à página de origem:** só para endereço interno, pela mesma proteção que o login já usa.
- **Mesmo e-mail:** o Supabase [une sozinho](https://supabase.com/docs/guides/auth/auth-identity-linking) contas de mesmo e-mail confirmado. A senha de um cadastro nunca confirmado é descartada nessa união, o que impede alguém de reservar o e-mail de outra pessoa.
- **Sessão:** igual a "Manter-me conectado", 30 dias.
- **Admin:** nada muda; o papel segue a regra do e-mail confirmado.
- **Erros:** o detalhe técnico do provedor não aparece na tela nem leva dado pessoal ao log.

## O que o Diego precisa criar

Tudo gratuito, segundo a documentação lida em 27/12. **Os segredos vão direto no painel do Supabase**, nunca em arquivo, conversa, PR ou variável da Vercel.

O endereço de retorno é o mesmo nos dois consoles: `https://<projeto>.supabase.co/auth/v1/callback`.

### Google ([guia](https://supabase.com/docs/guides/auth/social-login/auth-google))

1. No Google Cloud, criar um projeto e abrir **Google Auth Platform**.
2. **Branding:** nome do aplicativo, e-mail de suporte, endereço do site e links da Privacidade e dos Termos.
3. **Audience:** externo e **publicado**. Em modo de teste, só entram até 100 pessoas cadastradas e a autorização [vence em 7 dias](https://support.google.com/cloud/answer/15549945).
4. **Data Access:** `openid`, e-mail e perfil. Nada além.
5. **Clients:** criar um do tipo aplicativo web, com o endereço do site em origens e o endereço de retorno acima.
6. No Supabase, em Authentication, ativar **Google** e colar o Client ID e o Client Secret.

### Facebook, na segunda fase ([guia](https://supabase.com/docs/guides/auth/social-login/auth-facebook))

1. Em Meta for Developers, criar um aplicativo com o caso de uso de autenticação e criação de contas.
2. Deixar `public_profile` e `email` prontos para uso e cadastrar o endereço de retorno.
3. Preencher ícone, Privacidade, Termos e domínio, e [publicar](https://developers.facebook.com/docs/development/release/). Antes disso, só entra quem tem papel no aplicativo.
4. No Supabase, ativar **Facebook** e colar o App ID e o App Secret.

### No Supabase, para os dois

Incluir `<endereço do site>/auth/callback` na lista de endereços de retorno permitidos.

### Texto legal

A Privacidade precisa dizer que, ao usar esses botões, o Google ou a Meta informa nome e e-mail à Leguelé.

> [!warning] Aparência no plano gratuito
> O domínio próprio do Supabase é pago. No gratuito, a tela do Google deve mostrar o endereço `supabase.co` em vez de "Leguelé Beer". É inferência a partir da documentação, não testei. Não impede o uso.

## Pontos a verificar antes do código

Não confirmei:

- O comportamento com uma conta **real** do Google: o Back simulou a identidade no banco local. Conferir também se o login pelo Google renova a hora usada para excluir a conta (LB-23).
- As rotas HTTP para iniciar a autorização e trocar o código. O site usa um cliente próprio, sem a biblioteca do Supabase, e a documentação lida só mostra a biblioteca. O código do retorno [vale 5 minutos, uma vez, no mesmo navegador](https://supabase.com/docs/guides/auth/sessions/pkce-flow).
- Se o Google exige verificação da marca para mostrar nome e logo.
- Se a Meta exige um endereço de instruções para exclusão de dados. Se sim, `/conta/excluir` pode servir ([[auditoria-lgpd]]).

## Seams de teste

- **Unidade:** retorno com sucesso, cancelado, código inválido, sem o cookie do verificador, com token no lugar do código, sem e-mail e destino externo recusado; provedor fora da lista recusado; atributos do cookie.
- **Componente:** botões por provedor configurado, como link; Segurança com e sem senha, e com a leitura em falha; "Completar cadastro".
- **API:** conta sem perfil não cria pedido; `temSenha` verdadeiro na conta só com Google que criou senha, falso antes disso, e o hash nunca sai na resposta.
- **E2E:** com um provedor simulado. O login real é conferido à mão, em produção, pelo Diego.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Diego | Console do Google e provedor no Supabase |
| 2 | Back | `temSenha` na leitura do perfil |
| 3 | Front | Ida, retorno, "Completar cadastro" e o botão do Google |
| 4 | Diego e Front | Facebook e texto legal |

As fatias 2 e 3 podem ser feitas antes da 1: sem provedor configurado, o botão não aparece.

## Fora de escopo

- Apple e outros provedores; ligar e desligar provedores na Conta; login em um toque (One Tap); foto do provedor.

## Decisões vetáveis

- **Risco aceito (Orchestrator, 27/12):** com a conta do Google já aberta no aparelho, refazer o login pode não pedir a senha do Google. Por isso "Confirmar com o Google", ao excluir a conta, não prova quem segura o aparelho. Aceito por ser portfólio, sem venda real (LB-23).
- Google antes do Facebook; botões abaixo do formulário; textos.

Candidatos a ADR: nenhum.

## Decisões relacionadas

- [[cadastro-login]], [[dados-pessoais]], [[boas-vindas]], [[auditoria-lgpd]], [[termos-privacidade]]
