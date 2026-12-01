# Relatório de preflight RLS — 01/12/2026

**Branch:** `feature/access-control-store-scope`  
**Status:** revisão estática concluída; testes PostgreSQL funcionais ainda pendentes.  
**Produção:** nenhuma alteração. Nenhum SQL executado no Supabase.

## Correções feitas nesta rodada

1. Policies antigas de leitura geral dos catálogos foram incluídas na lista de remoção:
   - `logado le instituicoes`
   - `logado le produtos`
   - `logado le produto_instituicao`
2. Policies finais dos catálogos foram definidas:
   - leitura para `authenticated`;
   - escrita somente por administrador.
3. Edição de proposta legada sem `loja_id` foi bloqueada para vendedor. Até a reconciliação administrativa, esses registros ficam para consulta conforme o escopo de leitura; edição fica administrativa.
4. Criado `supabase/tests/20261201_rls_preflight.sql`, um preflight somente leitura para verificar tabelas, RLS, grants, helpers e policies depois da aplicação em banco descartável.

## Verificações estáticas executadas

- Os três drafts de DDL têm bloco transacional.
- Os cinco helpers privilegiados estão como `SECURITY DEFINER` com `search_path = ''`.
- Não há grant de `DELETE` às roles da aplicação no draft.
- As três policies de leitura de catálogos estão presentes.
- As três policies antigas de leitura ampla dos catálogos estão marcadas para remoção.
- A edição de proposta por vendedor exige `loja_id` explícita e igual à loja vinculada.
- O preflight de testes começa em transação `READ ONLY` e termina em `ROLLBACK`.

## Limitação atual

O repositório ainda não contém `supabase/config.toml` nem migrations de baseline; contém drafts e o preflight. O ambiente de execução disponível nesta sessão também não possui `psql`, Docker ou Supabase CLI. Portanto, não é correto afirmar que houve validação de sintaxe pelo PostgreSQL ou teste funcional de RLS.

## Próxima etapa gratuita

Preparar uma baseline local do schema atual, sem gravar no projeto remoto, usando Supabase CLI e Docker Desktop em máquina local. Depois:
1. executar os drafts em ordem no banco local descartável;
2. executar o preflight;
3. criar fixtures fictícias para admin, vendedor A, vendedor B, supervisor e financeiro;
4. testar leitura, escrita, isolamento por loja e bloqueio de transferência via SQL/PostgREST local.

**Não aplicar estes drafts no Supabase de produção, não mesclar PR e não fazer deploy nesta etapa.**
