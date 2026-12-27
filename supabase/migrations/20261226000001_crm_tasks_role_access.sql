-- Tarefas e retornos do CRM: acesso por função e escopo do agente.
-- Revisar e aplicar separadamente; esta migration não é executada automaticamente.
drop policy if exists "crm tasks access by role" on public.docs;
create policy "crm tasks access by role"
on public.docs
for all
to public
using (
  col = 'crm_tasks'
  and (
    fn_funcao() in ('admin','supervisao')
    or (
      fn_funcao() = 'agente'
      and data ->> 'assignedAgentId' = (
        select p.agent_id from public.profiles p where p.id = auth.uid()
      )
    )
  )
)
with check (
  col = 'crm_tasks'
  and (
    fn_funcao() in ('admin','supervisao')
    or (
      fn_funcao() = 'agente'
      and data ->> 'assignedAgentId' = (
        select p.agent_id from public.profiles p where p.id = auth.uid()
      )
    )
  )
);
