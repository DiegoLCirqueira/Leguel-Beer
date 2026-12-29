---
status: pronto
modulo: conta
card-notion:
prioridade: P2
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
---

# Segurança e Suporte na Conta

> [!info] Origem
> Pedido do Orchestrator em 27/12, da lista do Front do que falta no perfil. Troca de senha com sessão aberta, que [[recuperacao-senha]] deixou para o perfil, e uma página simples de contato.

## História de usuário

- **Como** cliente logado
- **Quero** trocar a minha senha e saber como falar com a Leguelé
- **Para** cuidar da minha conta sem sair do site

## Cenários

```gherkin
# language: pt
Funcionalidade: Segurança e Suporte na Conta

  Cenário: Trocar a senha
    Dado que entrei com a senha "senha-antiga"
    Quando abro "Segurança", informo a senha atual, uma nova válida e a confirmação, e salvo
    Então vejo "Senha alterada." e continuo na conta
    E a senha antiga deixa de funcionar e a nova funciona
    E os meus outros aparelhos precisam entrar de novo

  Esquema do Cenário: Troca recusada
    Quando <situação> e salvo
    Então vejo "<mensagem>" e a senha não muda

    Exemplos:
      | situação                                   | mensagem                                             |
      | erro a senha atual                         | Senha atual incorreta.                               |
      | a nova tem 7 caracteres                    | A senha precisa ter pelo menos 8 caracteres.         |
      | a confirmação é diferente da nova          | As senhas não conferem.                              |
      | a nova é igual à atual                     | A nova senha precisa ser diferente da atual.         |
      | o serviço de login recusa por excesso      | Muitas tentativas. Aguarde um minuto e tente de novo. |
      | o serviço de login não responde            | Não foi possível concluir agora. Tente de novo em instantes. |

  Cenário: Não lembro a senha atual
    Dado que estou em "Segurança"
    Quando toco em "Esqueci minha senha"
    Então abro "Recuperar senha"

  Cenário: Ver o contato
    Quando abro "Suporte"
    Então vejo o e-mail de contato publicado na Política de Privacidade
    E ao tocar nele o aplicativo de e-mail abre com esse destinatário

  Cenário: Sem sessão
    Dado que não entrei na conta
    Quando abro "/conta/seguranca" ou "/conta/suporte"
    Então vou para "/entrar" e volto à página depois de entrar
```

## Regras de negócio

### Entrada na Conta

Duas linhas tocáveis em `/conta`, "Segurança" e "Suporte", com ícone e seta e pelo menos 44 px, depois de "Pedidos recentes" e antes da cópia dos dados.

### Segurança (`/conta/seguranca`)

- **Campos:** "Senha atual", "Nova senha" e "Confirmar nova senha", com mostrar e ocultar, e o botão "Salvar nova senha". Aceita gerenciador de senhas e colar.
- **Regras da senha:** as que já existem, 8 a 72 caracteres, sem exigir tipos.
- **A senha atual é obrigatória e conferida no servidor.** Sem isso, quem pegasse o celular desbloqueado tomaria a conta. O e-mail usado na conferência vem da sessão, nunca do formulário.
- **Depois de trocar:** a pessoa continua logada neste aparelho, com a mesma escolha de "Manter-me conectado", e as outras sessões são encerradas. Um acesso já emitido em outro aparelho pode durar até 1 hora, risco já aceito em [[recuperacao-senha]].
- **Estados:** salvando (botão desabilitado, sem envio duplo), erro por campo, erro geral em `role="alert"` e sucesso em `role="status"`. No sucesso os três campos ficam vazios; em erro, as senhas digitadas não voltam do servidor.
- **Senhas nunca** vão para log, endereço da página ou armazenamento do navegador.
- **Conta criada só com Google** ([[mvp-corte]], LB-26): não tem senha atual. Até haver login social isso não acontece; depois, "Esqueci minha senha" serve para criar a primeira.

### Suporte (`/conta/suporte`)

- **Conteúdo:** título "Suporte", o texto "Precisa de ajuda com a sua conta ou com um pedido? Escreva para a gente." e o e-mail como link.
- **E-mail:** o mesmo da Política de Privacidade ([[termos-privacidade]]), lido de um lugar só no código, para nunca divergir.
- **Sem canal novo:** nada de telefone, WhatsApp, chat, formulário, horário ou prazo de resposta.
- O link não leva dado da conta nem do pedido no assunto ou no corpo.

## Para o Front

- Só o site muda: **sem migration, sem rota nova na API e sem segredo**.
- O cliente de login do site já tem as três peças: entrar com senha, trocar a senha e encerrar as outras sessões. Conferir a senha atual entrando de novo **cria uma sessão nova**: é ela que deve ficar neste aparelho, e a anterior sai junto com as outras.
- `updatePassword` hoje só diz se deu certo. A senha igual à atual é barrada no formulário e no servidor do site, sem depender da resposta do Supabase.

## Seams de teste

- **Unidade:** ordem das chamadas; senha atual errada não chama a troca; falha ao encerrar as outras sessões não desfaz o sucesso.
- **Componente:** mensagens, envio duplo, campos vazios depois do sucesso.
- **E2E:** trocar, sair, entrar com a nova e falhar com a antiga; link do suporte.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Front | Segurança |
| 2 | Front | Suporte |

## Fora de escopo

- Trocar o e-mail, verificação em duas etapas, lista de aparelhos, aviso por e-mail da troca, perguntas frequentes.

## Decisões vetáveis

- Exigir a senha atual; textos; posição das linhas na Conta. Não há desenho do Diego para estas telas.

Candidatos a ADR: nenhum.

## Decisões relacionadas

- [[conta]], [[recuperacao-senha]], [[cadastro-login]], [[termos-privacidade]]
