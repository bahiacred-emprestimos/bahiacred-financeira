# Etapa 1 — Modelo de lojas e vínculos (rascunho)

## Decisão de arquitetura
A fonte de autenticação usada hoje pela aplicação é `public.profiles`, ligada a `auth.users`. O cadastro operacional estruturado está em `novo`, mas `novo.usuarios` está vazio e não pode ser preenchido por suposição.

Para evitar duplicar identidade, o vínculo de loja usa diretamente `auth.users.id`. O papel global continua sendo lido de `public.profiles`; o papel na loja fica em `novo.usuario_lojas`. O vínculo com o vendedor operacional (`novo.agentes.id`) permanece separado e será reconciliado por usuário antes de liberar policies.

## Estrutura proposta
- `novo.lojas`: cadastro de lojas/unidades.
- `novo.usuario_lojas`: relação N:N entre usuário autenticado e loja, com papel local `agente`, `supervisao` ou `gerente`.
- `novo.propostas.loja_id`: loja responsável pela proposta. Começa nullable para não atribuir loja arbitrariamente às 14 propostas existentes.

## Segurança e sequência
1. Esta migration é apenas DDL aditivo e está em rascunho; não foi executada.
2. RLS é habilitado nas novas tabelas sem policies nesta primeira fase. Isso mantém o acesso direto bloqueado até a etapa de autorização.
3. Não criar policies permissivas adicionais em tabelas que já possuem policies: no PostgreSQL, policies permissivas são combinadas por OR e uma policy nova pode ampliar acesso sem querer.
4. A revisão seguinte precisa substituir/ajustar as policies antigas de `novo.propostas`, `novo.pessoas`, telefones, endereços e histórico, e também revisar `public.docs`, que ainda é usado pelo adaptador da interface.
5. Antes de preencher `loja_id`, reconciliar usuário → agente → loja e validar cada vínculo. Registros antigos sem loja permanecem sem escopo de loja até essa reconciliação.
6. Testar com contas fictícias e propostas fictícias; não usar CPF ou dados de clientes reais.

## Decisões de segurança
- Administrador mantém papel global e pode ter vínculo operacional de agente.
- Vendedor enxerga proposta própria ou proposta de loja à qual tenha vínculo ativo.
- Supervisor enxerga lojas explicitamente atribuídas.
- Financeiro recebe escopo financeiro próprio, não acesso administrativo geral.
- Transferência de proposta entre agentes/lojas exige autorização e gera histórico.
- Interface nunca substitui RLS.

## Arquivo SQL
`20261201_01_modelo_lojas_rascunho.sql` contém o DDL inicial. É material de revisão, não uma instrução para executar agora.
