# Matriz de autorização e plano de testes RLS — 01/12/2026

**Status:** desenho e SQL draft preparados; não executados.

## Comportamento proposto

| Perfil | Leitura de propostas | Edição de propostas | Gestão |
|---|---|---|---|
| Administrador | Todas | Todas; pode também vender | Usuários, agentes, lojas e vínculos; sem exclusão física via API nesta etapa |
| Vendedor | Próprias e todas da(s) loja(s) ativas vinculadas | Somente propostas do próprio agente com loja vinculada; propostas legadas sem loja ficam somente para leitura até reconciliação administrativa; não pode trocar agente ou loja | Sem gestão administrativa |
| Supervisor | Propostas das lojas atribuídas | Sem edição de propostas nesta versão | Sem gestão administrativa |
| Financeiro | Sem acesso automático às tabelas comerciais nesta migration | Sem edição comercial | Permissões financeiras serão definidas em política própria |

## Proteção dos dados relacionados

- Pessoas: leitura/edição quando houver proposta acessível no escopo do usuário.
- Telefones e endereços: leitura/edição derivadas das propostas acessíveis; inserção exige proposta já vinculada.
- Dados bancários e histórico: somente administrador nesta etapa.
- Mapeamento legado e vínculos usuário-loja: somente administrador.
- Exclusão física (`DELETE`) não é concedida a nenhuma role de aplicação nesta etapa, inclusive administrador; usar inativação/arquivamento ou fluxo administrativo auditado.

## Proteções técnicas incluídas no SQL draft

- Helpers `SECURITY DEFINER` isolados no schema `private`, com `search_path` vazio e referências qualificadas.
- Wrappers compatíveis em `novo` e `public` usam `SECURITY INVOKER`.
- Identidade sempre derivada de `auth.uid()`; não há parâmetro para escolher outro usuário.
- Privilégios antigos são revogados de `PUBLIC`, `anon` e `authenticated` antes dos grants mínimos; `anon` não recebe acesso ao schema `novo` nem execução das funções auxiliares.
- `authenticated` recebe somente `SELECT`, `INSERT` e `UPDATE` nas tabelas explicitamente listadas; catálogos `instituicoes`, `produtos` e `produto_instituicao` têm leitura para autenticados e escrita restrita a administrador; `novo.docs_copia` permanece sem grants.
- RLS de propostas considera agente e loja; `WITH CHECK` valida a nova linha.
- Trigger impede que vendedor altere `agente_id` ou `loja_id` da proposta.
- Criação de proposta exige vínculo ativo de vendedor, agente ativo e loja explícita.
- Supervisor recebe leitura por loja, sem edição de propostas.

## Testes negativos obrigatórios

1. Sessão `anon`: nenhuma operação de leitura ou escrita no schema `novo`.
2. Admin: acesso administrativo total; também pode criar proposta com vínculo comercial de vendedor sem perder privilégios globais.
3. Vendedor A: lê/edita sua proposta; lê propostas da loja vinculada; não edita proposta de outro agente.
4. Vendedor B na mesma loja: lê as propostas da loja, mas não altera proposta de outro vendedor.
5. Vendedor de outra loja: não lê proposta nem dados pessoais vinculados a propostas fora de seu escopo.
6. Supervisor: lê propostas das lojas atribuídas e não consegue inserir/alterar propostas.
7. Troca de `agente_id` ou `loja_id` via UPDATE/API direta: bloqueada para vendedor.
8. Usuário inativo, agente inativo ou vínculo inativo: acesso negado.
9. Usuário vinculado a mais de um agente: helper legado retorna NULL em caso de ambiguidade; a autorização usa o vínculo da loja explícita.
10. Financeiro: não ganha acesso a pessoas, telefones, endereços, dados bancários ou histórico por esta migration.
11. Mapeamento legado pendente/bloqueado: nunca concede autorização.
12. Testes executados via PostgREST/API direta, não apenas por filtros da interface.

## Pontos de integração que precisam ser ajustados/testados

- O fluxo de criação deve selecionar loja e agente responsável antes de inserir a proposta.
- O fluxo atual pode criar pessoa antes da proposta; essa inserção é permitida a vendedor ativo, mas os dados da pessoa só ficam visíveis após associação a uma proposta acessível.
- Telefone/endereço só podem ser inseridos depois que a proposta da pessoa existir. Se a aplicação atualmente grava esses dados antes, a ordem do fluxo deverá ser ajustada ou implementada uma RPC transacional específica.
- Vendedor consegue visualizar propostas de colegas da mesma loja, mas não editá-las nesta versão. Mudança dessa regra exige decisão explícita e nova matriz de testes.
- O schema `private` precisa permanecer fora da lista de schemas expostos na Data API.
- A aplicação atual usa `public.docs`; esta migration protege o schema relacional `novo`, não substitui a auditoria/policies do legado JSONB.

## Ordem segura de implantação futura

1. Validar os três drafts em branch/ambiente isolado e confirmar que `private` não está exposto na Data API.
2. Ajustar fluxo da interface para loja/agente obrigatórios e ordem de criação dos dados relacionados.
3. Criar usuários/lojas/agentes fictícios em ambiente de teste e executar toda a matriz negativa.
4. Revisar privilégios herdados, policies das demais tabelas e Supabase Security Advisors.
5. Aplicar em ambiente de homologação com backup e plano de rollback.
6. Só depois solicitar autorização específica para produção.

## Arquivos

- `supabase/drafts/20261201_01_modelo_lojas_rascunho.sql`
- `supabase/drafts/20261201_02_mapeamento_agentes_legado_rascunho.sql`
- `supabase/drafts/20261201_03_grants_e_policies_rls_rascunho.sql`
- `supabase/tests/20261201_rls_preflight.sql` — verificações estruturais e de grants, somente leitura, para ambiente local descartável

Nenhuma migration foi aplicada ao projeto Supabase. Nenhum dado foi alterado.