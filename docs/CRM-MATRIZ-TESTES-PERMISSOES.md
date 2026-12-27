# Matriz de testes de permissões — BahiaCred CRM

Data da auditoria: 26/12/2026  
Escopo: leitura de metadados, policies RLS, constraints, Security Advisor e Edge Function existente. Nenhum dado pessoal foi consultado. Nenhuma policy, tabela, função ou configuração de produção foi alterada.

## Limite dos testes
Esta é uma matriz estática inferida das policies e do código. Não foram executadas chamadas autenticadas como cada perfil, pois não há sessões/usuários de teste controlados disponíveis. Portanto, nenhum resultado abaixo deve ser interpretado como teste dinâmico aprovado.

Legenda:
- **Inferido; teste dinâmico pendente** — a policy sugere o acesso, mas precisa ser validado com sessão daquele perfil.
- **Sem policy identificada / bloqueado** — não foi localizada policy que conceda o acesso.
- **Não configurado no modelo atual** — o papel/recurso não está contemplado de forma consistente.
- **A confirmar** — regra incompleta ou ambígua.

## Constatações de segurança
1. RLS está habilitado em `public.docs`, `public.profiles` e nas tabelas consultadas do schema `novo`.
2. `novo.docs_copia` está com RLS habilitado e sem policy identificada. A leitura/escrita via usuário autenticado tende a ficar bloqueada; confirmar se a tabela é arquivo histórico, cópia de segurança ou parte do fluxo ativo.
3. Policies de `public.docs` estão declaradas para `PUBLIC`, mas suas expressões verificam `fn_funcao()` e restringem coleções. Isso não equivale a acesso irrestrito; ainda assim, recomenda-se trocar o alvo para `authenticated` após testes e revisão de compatibilidade.
4. O papel `atendente` não aparece nas policies encontradas. O papel `operador` também não está comprovado como papel ativo do banco.
5. O papel `supervisao` tem acesso às coleções de equipe em `public.docs`, mas não tem policies próprias nas tabelas relacionais `novo`; essas tabelas dão acesso geral a catálogos ou restringem leitura/escrita a admin/agente.
6. `admin-users` aceita apenas `financeiro` e `supervisao` para criação; a listagem também só mostra esses dois perfis. Isso não cobre agente/atendente/operador e precisa ser alinhado com a matriz definitiva de cargos.
7. A Edge Function `admin-users` exige JWT e valida usuário, perfil admin ativo antes de usar service role. O segredo de serviço permanece no servidor. A função permite listar, criar e inativar usuários; a inativação de Auth pode falhar depois de marcar o perfil inativo, situação que precisa de tratamento transacional/compensação.
8. Security Advisor reporta execução de funções SECURITY DEFINER por anon/authenticated: `novo.fn_admin()`, `novo.fn_agente_id()`, `novo.fn_rentabilidade_resumo(date,date)` e `public.fn_funcao()`. Também reporta proteção contra senhas vazadas desativada. Não revogar EXECUTE nem alterar funções sem mapear dependências e testar RPCs.
9. Não há evidência de policy para as coleções de WhatsApp `wa_chats`, `wa_msgs` e `wa_out` no conjunto de policies de `public.docs`; a ponte existente usa credencial privilegiada no servidor. A futura integração Meta deve ter tabela/rotas próprias, validação de webhook e controle por perfil.

## Matriz por perfil e recurso

| Perfil | Clientes e leads | Empréstimos/contratos | Vendas | Financeiro | Anexos | Conversas WhatsApp | Equipe/usuários | Configurações |
|---|---|---|---|---|---|---|---|---|
| Administrador | Inferido; teste dinâmico pendente | Inferido; teste dinâmico pendente | Inferido; teste dinâmico pendente | Inferido; teste dinâmico pendente | A confirmar (Storage) | Sem policy identificada para coleções WhatsApp; testar fluxo servidor | Inferido para profiles; admin-users limitado | Inferido; teste dinâmico pendente |
| Financeiro | Inferido; teste dinâmico pendente | Inferido; teste dinâmico pendente | Inferido; teste dinâmico pendente | Inferido; teste dinâmico pendente | A confirmar (Storage) | Sem policy identificada | Sem acesso administrativo de usuários; confirmar necessidade | Inferido para coleções de config; teste dinâmico pendente |
| Supervisão | Inferido; teste dinâmico pendente | Sem policy identificada em novo.propostas; public.docs loans não inclui supervisão | Inferido; teste dinâmico pendente | Sem policy identificada para coleções financeiras | A confirmar (Storage) | Sem policy identificada | Sem policy administrativa identificada | Sem policy geral identificada; exceção de config Crefaz |
| Agente | A confirmar: public.docs não libera clients/leads; novo.pessoas limita às próprias propostas | Inferido: próprios contratos em public.docs e propostas próprias em novo | Sem policy identificada em public.docs vendas | Sem policy identificada | A confirmar (Storage) | Sem policy identificada | Leitura do próprio cadastro em novo.agentes | Acesso pontual à config Crefaz; demais não identificado |
| Atendente | Sem policy identificada / bloqueado | Sem policy identificada / bloqueado | Sem policy identificada / bloqueado | Sem policy identificada / bloqueado | A confirmar (Storage) | Sem policy identificada | Não configurado no modelo atual | Sem policy identificada |
| Operador | Não configurado no modelo atual | Não configurado no modelo atual | Não configurado no modelo atual | Não configurado no modelo atual | Não configurado no modelo atual | Não configurado no modelo atual | Não configurado no modelo atual | Não configurado no modelo atual |

## Casos dinâmicos obrigatórios antes de mudar RLS
Para cada perfil, executar com usuário de teste dedicado e dados fictícios:
1. SELECT, INSERT, UPDATE e DELETE em cada domínio permitido e negado.
2. Tentativa de acessar registro de outro agente alterando ID/filtro (IDOR).
3. Tentativa de alterar `agent_id`, `funcao`, `ativo` e proprietário do registro.
4. Tentativa de chamar RPC SECURITY DEFINER diretamente pela API REST.
5. Acesso a Storage: listar bucket, baixar, enviar, substituir e excluir anexo.
6. Realtime: verificar se eventos de outro agente/perfil são entregues.
7. Sessão desativada: validar bloqueio de token/sessão já emitido.
8. WhatsApp: validar isolamento por caixa/atendente e trilha de auditoria.

## Recomendações — ordem de menor risco
1. Definir a matriz funcional oficial (admin, financeiro, supervisão, agente, atendente e operador) e esclarecer se operador é cargo ou permissão.
2. Criar usuários fictícios por perfil em ambiente de teste; nunca usar clientes reais para teste de acesso.
3. Revisar e restringir EXECUTE das funções SECURITY DEFINER, preservando as chamadas internas necessárias.
4. Ativar proteção contra senhas vazadas após avaliar impacto de autenticação.
5. Definir policies explícitas para Storage e para mensagens/conversas Meta; não usar service role no navegador.
6. Alinhar `public.profiles`, `novo.usuarios` e Edge Function `admin-users` antes de ampliar criação de usuários.
7. Manter as policies atuais até a bateria dinâmica passar e existir plano de rollback.

## Critério de aceite
Nenhum perfil acessa dados de outro agente/loja sem autorização; permissões de leitura e escrita são testadas separadamente; anexos, realtime, RPCs e conversas respeitam o mesmo escopo; logs não registram conteúdo sensível.
