-- Dossie de evidencias BahiaCred CRM
create table if not exists public.proposal_evidence (
 id uuid primary key default gen_random_uuid(), proposal_id text not null, client_id text not null,
 agent_id text not null, category text not null default 'conversas', description text not null default '',
 original_name text not null, storage_path text not null unique, mime_type text not null,
 size_bytes bigint not null check(size_bytes>0), sha256 text not null, source_chat_id text,
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 status text not null default 'ativo' check(status in ('ativo','arquivado','sinalizado'))
);
alter table public.proposal_evidence enable row level security;
create policy proposal_evidence_read on public.proposal_evidence for select to authenticated using (
 fn_funcao() in ('admin','supervisao','financeiro') or
 (fn_funcao()='agente' and agent_id=(select p.agent_id from public.profiles p where p.id=auth.uid()))
);
create policy proposal_evidence_insert on public.proposal_evidence for insert to authenticated with check (
 created_by=auth.uid() and
 (fn_funcao() in ('admin','supervisao','financeiro') or
  (fn_funcao()='agente' and agent_id=(select p.agent_id from public.profiles p where p.id=auth.uid()))) and
 exists(select 1 from public.docs d where d.col='vendas' and d.id=proposal_id
  and d.data->>'clienteId'=client_id and d.data->>'agenteId'=agent_id)
);
create policy vendas_agent_read_own on public.docs for select to authenticated using (
 col='vendas' and fn_funcao()='agente' and
 data->>'agenteId'=(select p.agent_id from public.profiles p where p.id=auth.uid())
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values(
 'dossie-evidencias','dossie-evidencias',false,26214400,
 array['application/pdf','image/jpeg','image/png','image/webp','audio/mpeg','audio/mp4','audio/wav','video/mp4','video/quicktime']
) on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy dossie_evidencias_read on storage.objects for select to authenticated using(
 bucket_id='dossie-evidencias' and (
  fn_funcao() in ('admin','supervisao','financeiro') or
  (fn_funcao()='agente' and (storage.foldername(name))[1]=(select p.agent_id from public.profiles p where p.id=auth.uid())
   and exists(select 1 from public.docs d where d.col='vendas' and d.id=(storage.foldername(name))[2]
    and d.data->>'agenteId'=(select p.agent_id from public.profiles p where p.id=auth.uid())))
 ));
create policy dossie_evidencias_insert on storage.objects for insert to authenticated with check(
 bucket_id='dossie-evidencias' and (
  fn_funcao() in ('admin','supervisao','financeiro') or
  (fn_funcao()='agente' and (storage.foldername(name))[1]=(select p.agent_id from public.profiles p where p.id=auth.uid())
   and exists(select 1 from public.docs d where d.col='vendas' and d.id=(storage.foldername(name))[2]
    and d.data->>'agenteId'=(select p.agent_id from public.profiles p where p.id=auth.uid())))
 ));
create table if not exists public.proposal_evidence_events(
 id uuid primary key default gen_random_uuid(), evidence_id uuid not null references public.proposal_evidence(id),
 proposal_id text not null, event_type text not null check(event_type in ('uploaded','viewed','downloaded')),
 actor_id uuid not null references auth.users(id), details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
alter table public.proposal_evidence_events enable row level security;
create policy proposal_evidence_events_read on public.proposal_evidence_events for select to authenticated using(
 fn_funcao() in ('admin','supervisao','financeiro') or
 (fn_funcao()='agente' and exists(select 1 from public.proposal_evidence e where e.id=evidence_id
  and e.agent_id=(select p.agent_id from public.profiles p where p.id=auth.uid())))
);
create policy proposal_evidence_events_insert on public.proposal_evidence_events for insert to authenticated with check(
 actor_id=auth.uid() and exists(select 1 from public.proposal_evidence e where e.id=evidence_id
  and e.proposal_id=proposal_id and (fn_funcao() in ('admin','supervisao','financeiro') or
   (fn_funcao()='agente' and e.agent_id=(select p.agent_id from public.profiles p where p.id=auth.uid()))))
);
