-- Acesso à coleção public.docs (col = 'clients') por perfil.
-- Regra aprovada: admin, supervisao e agente podem ler/escrever; financeiro não acessa.
-- A política restritiva neutraliza a política permissiva legada que também incluía financeiro,
-- sem alterar as permissões das demais coleções da tabela docs.

drop policy if exists "clients equipe nao financeira" on public.docs;
create policy "clients equipe nao financeira"
  on public.docs
  as restrictive
  for all
  to public
  using (
    col <> 'clients'
    or fn_funcao() = any (array['admin'::text, 'supervisao'::text, 'agente'::text])
  )
  with check (
    col <> 'clients'
    or fn_funcao() = any (array['admin'::text, 'supervisao'::text, 'agente'::text])
  );

drop policy if exists "clients agentes acesso" on public.docs;
create policy "clients agentes acesso"
  on public.docs
  as permissive
  for all
  to public
  using (col = 'clients' and fn_funcao() = 'agente'::text)
  with check (col = 'clients' and fn_funcao() = 'agente'::text);
