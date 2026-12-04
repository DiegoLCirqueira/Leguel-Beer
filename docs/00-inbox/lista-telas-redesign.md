# Lista sequencial do redesign (ordem do Diego, 29/11)

Regra: design do GPT -> validar -> Front implementa fiel -> checar todos os tamanhos -> GPT valida -> próxima. LOGIN (/entrar) NÃO muda. Páginas novas só depois da verificação do Diego nas existentes.

## Fase 1: existentes (design + implementação)
| # | Tela | Rota | Design | Implementação |
|---|---|---|---|---|
| 0 | Fundação (3 abas em pílula, cabeçalho com perfil) | (loja) | ok | #418 e #464 na main |
| 1 | Geladeira | /geladeira | ok (PNG) | pendente (B: sem rolagem, letreiro, Resumo >) |
| 2 | Início | / | ok (PNG) | pendente |
| 3 | Produto (detalhe) | /catalogo/[slug] | ok (PNG) | pendente |
| 4 | Finalizar pedido (1 página: resumo, entrega/retirada, pagamento visual) | /checkout (+ /checkout/pagamento) | ok (PNG) | pendente |
| 5 | Catálogo | /catalogo | GPT gerou 1ª versão com barra errada; refazer | pendente |
| 6 | Criar conta | /criar-conta | gerar | pendente |
| 7 | Maioridade | /maioridade | gerar | pendente |
| 8 | Conta | /conta | gerar | pendente |
| 9 | Meus endereços | /conta/enderecos | gerar | pendente |
| 10 | Novo endereço | /conta/enderecos/novo | gerar | pendente |
| 11 | Recuperar / Nova senha | /recuperar-senha, /nova-senha | gerar | pendente |
| 12 | Boas-vindas / Confirmar e-mail | /boas-vindas, /auth/confirmar | gerar | pendente |
| 13 | Entregas | /entregas | gerar | pendente |
| 14 | Termos e Privacidade (texto legal intocado, só moldura) | /termos, /privacidade | gerar | pendente |
| 15 | Admin | /admin | gerar | pendente |
| - | Login | /entrar | NÃO muda | - |

## Fase 2: ainda não criadas (só após o Diego verificar a fase 1)
Resumo da Geladeira, Pagamento (visual com aviso), Pedido confirmado, Meus pedidos, Detalhe do pedido.

## Atualização 29/11 noite
Designs das 15 telas existentes prontos em Imagens/design correto (exceto /boas-vindas e /entrar, que não mudam). Fase 2 (GPT gerando): Resumo da Geladeira, Pagamento visual, Pedido confirmado, Meus pedidos, Detalhe do pedido. Implementação (Front): fundação OK (#418); falta B Geladeira, C Início, D Produto, E Finalizar, depois as demais na ordem da lista.

## Designs completos (29/11, 23h)
Fase 2 também com design salvo em Imagens/design correto: resumo_geladeira_correto, pagamento_correto, pedido_confirmado_correto, meus_pedidos_correto, detalhe_pedido_correto. Specs da Fase 2 e implementação só depois da verificação do Diego nas existentes. Implementação: B Geladeira (#432 em ajuste visual), depois C Início, D Produto, E Finalizar, 5 Catálogo, 6 Criar conta, 7 Maioridade, 8 Conta, 9-10 Endereços, 11 Recuperar/Nova senha, 12 Confirmar e-mail, 13 Entregas, 14 Termos/Privacidade, 15 Admin.

## Estado em 1/12 (Spec)
- **Specs das 17 telas e do layout da loja: na `main`** (#413 a #442, #447, #449, #455 a #462), com as notas do Diego de 1/12 acima dos designs onde conflitam: navegação de 3 abas em pílula (perfil à esquerda, sem ícone da Geladeira no cabeçalho, contador no selo), Início, Produto, Geladeira e Resumo, Pagamento confirmado.
- **Fase 2 liberada só para:** Resumo da Geladeira, "Pagamento confirmado", Conta rica, Meus pedidos e Detalhe do pedido. As telas de pagamento com cartão/"Voltar" e as demais seguem sem reespecificação.
- **Código na `main`:** fundação (#418), Geladeira (#432, #448, #452), Início (#444), Criar conta (#454), navegação de 3 abas (#464); API: data de nascimento (#443), descrição e notas de sabor (#445), pedido com entrega ou retirada (#450), resumo do admin (#451), configuração de Entregas (#453), filtro por status (#463) e confirmar pagamento simulado do cliente (#465). **Falta no Front:** Produto, Finalizar pedido, Pagamento confirmado, Catálogo, Maioridade, Conta rica, Meus pedidos, Detalhe, Endereços, Recuperar/Nova senha, Confirmar e-mail, Entregas, Termos e Privacidade e Admin.
