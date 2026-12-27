# Agenda geral de tarefas e retornos

## Escopo implementado
- Página independente `agenda-v2.html`, ligada ao CRM novo.
- Agrupamento das tarefas por data de vencimento.
- Indicadores de pendentes, atrasadas, concluídas e total visível.
- Filtros por texto, status e intervalo de datas.
- Conclusão de tarefas com registro de data e usuário da alteração.
- Nome do cliente resolvido pelo ID da tarefa; sem copiar dados pessoais para a tarefa.

## Permissões e dependências
- Admin e supervisão consultam todas as tarefas.
- Agente consulta e conclui apenas tarefas atribuídas ao próprio `agent_id`, conforme RLS.
- Financeiro não acessa a agenda.
- Depende da migration `20261226000001_crm_tasks_role_access.sql`, ainda não aplicada ao Supabase. Até sua aplicação, a interface informa indisponibilidade.
- A agenda não cria tarefas; o agendamento continua sendo feito na ficha do cliente.

## Segurança e publicação
- Página isolada; não altera o app legado nem integrações.
- Não cria dados de teste na produção.
- Desenvolvida na branch de trabalho; não houve merge, deploy ou publicação.
- Testes automatizados estáticos não substituem homologação real de RLS por perfil.