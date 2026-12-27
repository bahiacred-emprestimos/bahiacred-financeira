-- Acesso mínimo à caixa de entrada do WhatsApp no CRM.
-- A ponte existente usa service_role; o navegador usa somente a sessão autenticada.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.wa_chat_visible(p_chat text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.docs d
    join public.profiles p on p.id = auth.uid()
    where d.col = 'wa_chats'
      and d.id = p_chat
      and p.ativo is true
      and (
        p.funcao in ('admin','supervisao')
        or (
          p.funcao = 'agente'
          and (
            coalesce(d.data->>'agenteId','') = ''
            or d.data->>'agenteId' = p.agent_id::text
          )
        )
      )
  );
$$;
revoke all on function private.wa_chat_visible(text) from public;
grant execute on function private.wa_chat_visible(text) to authenticated;

drop policy if exists "wa chats team access" on public.docs;
create policy "wa chats team access"
on public.docs for all to authenticated
using (
  col = 'wa_chats'
  and (
    fn_funcao() in ('admin','supervisao')
    or (fn_funcao() = 'agente' and (
      coalesce(data->>'agenteId','') = ''
      or data->>'agenteId' = (select p.agent_id::text from public.profiles p where p.id = auth.uid())
    ))
  )
)
with check (
  col = 'wa_chats'
  and (
    fn_funcao() in ('admin','supervisao')
    or (fn_funcao() = 'agente' and data->>'agenteId' = (select p.agent_id::text from public.profiles p where p.id = auth.uid()))
  )
);

drop policy if exists "wa messages team read" on public.docs;
create policy "wa messages team read"
on public.docs for select to authenticated
using (
  col = 'wa_msgs'
  and (
    fn_funcao() in ('admin','supervisao')
    or (fn_funcao() = 'agente' and private.wa_chat_visible(data->>'chat'))
  )
);

drop policy if exists "wa outbox own read" on public.docs;
create policy "wa outbox own read"
on public.docs for select to authenticated
using (
  col = 'wa_out'
  and data->>'createdBy' = auth.uid()::text
  and private.wa_chat_visible(data->>'chat')
);

drop policy if exists "wa outbox enqueue" on public.docs;
create policy "wa outbox enqueue"
on public.docs for insert to authenticated
with check (
  col = 'wa_out'
  and data->>'createdBy' = auth.uid()::text
  and private.wa_chat_visible(data->>'chat')
);

drop policy if exists "wa outbox own update" on public.docs;
create policy "wa outbox own update"
on public.docs for update to authenticated
using (
  col = 'wa_out'
  and data->>'createdBy' = auth.uid()::text
  and private.wa_chat_visible(data->>'chat')
)
with check (
  col = 'wa_out'
  and data->>'createdBy' = auth.uid()::text
  and private.wa_chat_visible(data->>'chat')
);
