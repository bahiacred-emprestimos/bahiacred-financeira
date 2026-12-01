# Revisão estática dos drafts de autorização — 01/12/2026

**Status:** revisão estática e leitura de metadados concluídas; nenhum SQL executado.

## Achados confirmados no Supabase (somente leitura)

- As colunas usadas pelo draft 03 existem nas tabelas relacionais atuais: `novo.propostas` (`id`, `pessoa_id`, `agente_id`), `novo.pessoas` (`id`), `novo.telefones` e `novo.enderecos` (`pessoa_id`), além de `novo.agentes` (`id`, `ativo`, `inativo`).
- `novo.lojas`, `novo.usuario_lojas` e `novo.mapeamento_agentes_legado` ainda não existem no banco atual; são pré-requisitos dos drafts 01 e 02.
- O banco atual concede `DELETE` a `authenticated` em diversas tabelas relacionais e também mantém grants de `anon` em agentes, pessoas, telefones, endereços e propostas.
- As policies atuais incluem permissões antigas permissivas para os dados comerciais. O draft 03 remove as policies antigas conhecidas antes de criar as policies escopadas.
- Os catálogos `instituicoes`, `produtos` e `produto_instituicao` possuem policies de leitura para usuários autenticados; essas policies são preservadas para consulta de catálogo.
- `novo.docs_copia` não recebe grants no novo bloco de privilégios.
- `novo.historico.id` é identity ALWAYS; os demais IDs inspecionados usam UUID, sem dependência de sequence serial comum.

## Correção aplicada ao draft 03

O bloco de privilégios foi corrigido na branch para:

1. Revogar privilégios de schema de `PUBLIC`, `anon` e `authenticated`, concedendo novamente somente `USAGE` de `novo` e `private` a `authenticated`.
2. Revogar privilégios de todas as tabelas de `novo` de `PUBLIC`, `anon` e `authenticated` antes de qualquer concessão.
3. Conceder apenas `SELECT`, `INSERT` e `UPDATE` nas tabelas explicitamente listadas; nenhuma role de aplicação recebe `DELETE` nesta etapa.
4. Dar ao administrador, via RLS e grants, gestão de agentes, lojas, vínculos, mapeamento e catálogos, sem exclusão física.
5. Manter `novo.docs_copia` sem grants de aplicação.

## Limites e bloqueios antes de implantação

- Confirmar no Dashboard que o schema `private` não está em **Exposed schemas** da Data API.
- Validar os três drafts em banco isolado, aplicando na ordem 01, 02 e 03, com fixtures fictícias e testes negativos via PostgREST.
- Confirmar grants de sequences/default privileges e políticas de todas as tabelas no ambiente isolado.
- A aplicação atual ainda usa `public.docs`; os drafts protegem `novo`, não o legado JSONB. Não liberar usuários reais com base apenas nesta etapa.
- O fluxo de interface precisa selecionar agente e loja antes da proposta e inserir telefone/endereço somente depois da proposta, ou usar RPC transacional.
- Acesso do perfil financeiro permanece fora do escopo e exige matriz própria.

## Segurança operacional

- Nenhuma migration foi aplicada.
- Nenhum dado foi alterado.
- `main` não foi alterada.
- Nenhum PR foi mesclado e nenhum deploy foi realizado.
