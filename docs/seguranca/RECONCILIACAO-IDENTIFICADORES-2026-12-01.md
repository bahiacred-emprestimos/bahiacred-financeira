# Reconciliação de identificadores comerciais — 01/12/2026

**Status:** diagnóstico somente leitura. Nenhum dado foi alterado; nenhuma migration ou policy foi aplicada.

## Resultado da verificação

A consulta foi limitada a tipos, preenchimento, formato e contagens de correspondência. Nenhum CPF, telefone, nome, endereço, dado bancário, e-mail ou identificador bruto foi exibido.

| Origem | Total | Preenchidos | Formato UUID | Correspondência com `novo.agentes.id` |
|---|---:|---:|---:|---:|
| `public.profiles.agent_id` | 2 | 1 | 0 | 0 |
| `public.docs` / `vendas.data.agenteId` | 14 | 14 | 0 | 0 |
| `public.docs` / `leads.data.agenteId` | 500 | 0 | 0 | 0 |

- `novo.agentes.id` é UUID; existem 2 agentes.
- O campo `public.profiles.agent_id` é texto. O único valor preenchido não corresponde ao UUID de `novo.agentes`.
- Os 14 valores de `vendas.data.agenteId` não são UUIDs e não correspondem a `novo.agentes.id`.
- Os 500 documentos de `leads` têm `agenteId` sem valor efetivo, apesar de a chave estar presente.
- Cruzamento adicional com a coleção legada `agents`: foi encontrada uma correspondência entre os identificadores legados de perfil/venda e o cadastro legado de agentes. Isso não estabelece, por si só, vínculo seguro com `auth.users` ou `novo.agentes`.

## Decisão técnica

1. Não preencher `novo.usuarios` automaticamente.
2. Não converter `agent_id` ou `agenteId` para UUID por tentativa.
3. Não usar nome ou e-mail como mecanismo de autorização.
4. Não atribuir loja ou responsável às propostas históricas sem reconciliação auditável.
5. Manter vendedores sem acesso ampliado ao legado até existir relacionamento explícito e policies específicas.

## Próxima implementação segura

- Definir uma tabela de mapeamento explícito entre usuário Auth, agente relacional e cadastro legado, com origem, responsável pela validação, data e trilha de auditoria.
- Criar rotinas auxiliares de autorização com identidade baseada exclusivamente em `auth.uid()`, `search_path` fixo e privilégios mínimos.
- Escrever policies específicas para propostas com validação de `USING` e `WITH CHECK`, incluindo bloqueio de troca indevida de agente/loja.
- Criar testes negativos com identidades fictícias antes de qualquer aplicação.

## Proteção do ambiente

- Branch de trabalho: `feature/access-control-store-scope`.
- Produção/`main`: não alteradas.
- Supabase: somente consultas de leitura.
- Nenhuma migration, policy, associação de usuário/agente/loja ou deploy foi executado.
