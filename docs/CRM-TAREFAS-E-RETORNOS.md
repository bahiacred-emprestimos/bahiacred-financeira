# Tarefas e retornos — módulo inicial

## Escopo
- Criar tarefa vinculada a um cliente, com título, data de retorno e detalhe opcional curto.
- Listar tarefas na ficha do cliente, em ordem de vencimento.
- Marcar tarefas como concluídas.
- Identificar tarefas atrasadas.
- Sem exclusão física; status preserva histórico.

## Dados
Coleção nova `crm_tasks` em `public.docs`. Campos: `id`, `clientId`, `title`, `dueDate`, `description`, `status`, `assignedAgentId`, `createdBy`, `createdAt`, `updatedAt`, `completedAt`, `updatedBy`.

O vínculo usa somente o ID do cliente. Não copiar CPF, telefone, dados bancários ou documentos para a tarefa.

## Permissões aplicadas
- Admin e supervisão: leitura e gerenciamento de todas as tarefas.
- Agente: leitura e gerenciamento somente das tarefas atribuídas ao seu próprio `agent_id`.
- Financeiro: sem acesso ao módulo de clientes/tarefas.

A política SQL `crm tasks access by role` foi aplicada ao projeto Supabase `tdgftbgxzshogtyhitqw` e confirmada em `pg_policies`. Admin e supervisão consultam e gerenciam todas as tarefas; agente acessa apenas tarefas atribuídas ao seu `agent_id`; financeiro não tem acesso à coleção. Admin/supervisão escolhem o agente responsável no formulário de agendamento. A leitura da lista de agentes usa a coleção `agents`.

## Operação segura
- Desenvolvimento isolado na branch de trabalho.
- Não altera o atendimento atual, WhatsApp, New Corban, Meta, nem dados existentes.
- Testes automatizados não substituem homologação real por perfil.
