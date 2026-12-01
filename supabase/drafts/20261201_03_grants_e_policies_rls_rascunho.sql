-- BahiaCred | Etapa 3: endurecimento de grants e RLS
-- RASCUNHO PARA REVISAO. NAO EXECUTAR DIRETAMENTE EM PRODUCAO.
-- PRE-REQUISITOS: aplicar e validar os drafts 20261201_01 e 20261201_02 em ambiente controlado.
-- Nao altera public.docs nem dados existentes. Sem backfill de loja_id ou de identidades.
-- Politica: admin global em public.profiles; vendedor/supervisor por novo.usuario_lojas.
-- Vendedor acessa propostas proprias OU propostas da(s) loja(s) ativas vinculadas.
-- Supervisor tem leitura por loja; financeiro permanece com escopo financeiro separado.

begin;

-- 1) Helpers privilegiados em schema NAO EXPOSTO a Data API.
-- Antes de aplicar, confirmar que "private" nao consta em Exposed schemas no Dashboard.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.fn_admin()
returns boolean language sql stable security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.ativo = true and p.funcao = 'admin'
  );
$function$;

create or replace function private.fn_funcao()
returns text language sql stable security definer
set search_path = ''
as $function$
  select p.funcao from public.profiles p
  where p.id = auth.uid() and p.ativo = true limit 1;
$function$;

create or replace function private.fn_agente_id()
returns uuid language sql stable security definer
set search_path = ''
as $function$
  select case when count(distinct ul.agente_id) = 1
    then (array_agg(distinct ul.agente_id))[1] else null end
  from novo.usuario_lojas ul
  join novo.agentes a on a.id = ul.agente_id
  where ul.usuario_id = auth.uid() and ul.ativo = true
    and ul.papel_na_loja = 'vendedor'
    and a.ativo = true and a.inativo = false;
$function$;

create or replace function private.fn_pode_acessar_proposta(
  p_agente_id uuid, p_loja_id uuid
)
returns boolean language sql stable security definer
set search_path = ''
as $function$
  select private.fn_admin()
    or exists (
      select 1
      from novo.usuario_lojas ul
      join novo.lojas l on l.id = ul.loja_id and l.ativa = true
      left join novo.agentes a on a.id = ul.agente_id
      where ul.usuario_id = auth.uid() and ul.ativo = true
        and (
          (ul.papel_na_loja = 'vendedor' and ul.agente_id = p_agente_id
            and a.ativo = true and a.inativo = false
            and (p_loja_id is null or ul.loja_id = p_loja_id))
          or (p_loja_id is not null and ul.loja_id = p_loja_id)
        )
    );
$function$;

create or replace function private.fn_pode_editar_proposta(
  p_agente_id uuid, p_loja_id uuid
)
returns boolean language sql stable security definer
set search_path = ''
as $function$
  select private.fn_admin()
    or exists (
      select 1
      from novo.usuario_lojas ul
      join novo.lojas l on l.id = ul.loja_id and l.ativa = true
      join novo.agentes a on a.id = ul.agente_id
      where ul.usuario_id = auth.uid() and ul.ativo = true
        and ul.papel_na_loja = 'vendedor'
        and ul.agente_id = p_agente_id
        and a.ativo = true and a.inativo = false
        -- Propostas legadas sem loja exigem intervenção administrativa até reconciliação.
        and p_loja_id is not null
        and ul.loja_id = p_loja_id
    );
$function$;

-- Wrappers invoker mantêm compatibilidade com policies antigas sem expor
-- SECURITY DEFINER no schema "novo" ou "public".
create or replace function novo.fn_admin()
returns boolean language sql stable security invoker
set search_path = ''
as $function$ select private.fn_admin(); $function$;

create or replace function novo.fn_agente_id()
returns uuid language sql stable security invoker
set search_path = ''
as $function$ select private.fn_agente_id(); $function$;

create or replace function public.fn_funcao()
returns text language sql stable security invoker
set search_path = ''
as $function$ select private.fn_funcao(); $function$;

-- Trigger function nao precisa de SECURITY DEFINER.
create or replace function novo.fn_bloquear_transferencia_proposta()
returns trigger language plpgsql security invoker
set search_path = ''
as $function$
begin
  if not private.fn_admin()
     and (new.agente_id is distinct from old.agente_id
       or new.loja_id is distinct from old.loja_id) then
    raise exception 'Somente administrador pode transferir proposta entre agentes ou lojas'
      using errcode = '42501';
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_bloquear_transferencia_proposta on novo.propostas;
create trigger trg_bloquear_transferencia_proposta
before update of agente_id, loja_id on novo.propostas
for each row execute function novo.fn_bloquear_transferencia_proposta();

-- Privilege boundary: private helpers are callable only by authenticated sessions
-- and private schema must remain absent from the API exposed-schema list.
revoke all on function private.fn_admin() from public, anon;
revoke all on function private.fn_funcao() from public, anon;
revoke all on function private.fn_agente_id() from public, anon;
revoke all on function private.fn_pode_acessar_proposta(uuid, uuid) from public, anon;
revoke all on function private.fn_pode_editar_proposta(uuid, uuid) from public, anon;
grant execute on function private.fn_admin() to authenticated;
grant execute on function private.fn_funcao() to authenticated;
grant execute on function private.fn_agente_id() to authenticated;
grant execute on function private.fn_pode_acessar_proposta(uuid, uuid) to authenticated;
grant execute on function private.fn_pode_editar_proposta(uuid, uuid) to authenticated;

revoke all on function novo.fn_admin() from public, anon;
revoke all on function novo.fn_agente_id() from public, anon;
revoke all on function public.fn_funcao() from public, anon;
grant execute on function novo.fn_admin() to authenticated;
grant execute on function novo.fn_agente_id() to authenticated;
grant execute on function public.fn_funcao() to authenticated;

-- 3) Schema/table grants: anon nao deve acessar o schema relacional.
-- Remover privilégios antigos e herdados antes de conceder o mínimo necessário.
-- PUBLIC também é revogado: anon e authenticated herdam privilégios concedidos a PUBLIC.
revoke all on schema novo from public, anon, authenticated;
grant usage on schema novo to authenticated;
revoke all privileges on all tables in schema novo from public, anon, authenticated;

-- Nenhuma role de aplicação recebe DELETE físico nesta etapa.
-- Operações de gestão usam SELECT/INSERT/UPDATE e políticas RLS específicas.
grant select, insert, update on
  novo.propostas, novo.pessoas, novo.telefones, novo.enderecos,
  novo.agentes, novo.lojas, novo.usuario_lojas, novo.mapeamento_agentes_legado,
  novo.dados_bancarios, novo.historico, novo.usuarios,
  novo.instituicoes, novo.produtos, novo.produto_instituicao
to authenticated;

-- Catálogos disponíveis para consulta por usuários autenticados; escrita continua
-- limitada pela policy admin_all. docs_copia permanece sem grants de aplicação.


-- 4) Remover policies antigas que, combinadas por OR, poderiam manter acesso excessivo.
drop policy if exists "admin le agentes" on novo.agentes;
drop policy if exists "admin tudo agentes" on novo.agentes;
drop policy if exists "agente ve o proprio cadastro" on novo.agentes;

drop policy if exists "admin le propostas" on novo.propostas;
drop policy if exists "admin tudo propostas" on novo.propostas;
drop policy if exists "agente altera propostas proprias" on novo.propostas;
drop policy if exists "agente cria propostas proprias" on novo.propostas;
drop policy if exists "agente le propostas proprias" on novo.propostas;

drop policy if exists "admin le pessoas" on novo.pessoas;
drop policy if exists "admin tudo pessoas" on novo.pessoas;
drop policy if exists "agente altera pessoas das suas propostas" on novo.pessoas;
drop policy if exists "agente cria pessoas" on novo.pessoas;
drop policy if exists "agente le pessoas das suas propostas" on novo.pessoas;

drop policy if exists "admin le telefones" on novo.telefones;
drop policy if exists "admin tudo telefones" on novo.telefones;
drop policy if exists "agente cria telefones" on novo.telefones;
drop policy if exists "agente le telefones das suas propostas" on novo.telefones;

drop policy if exists "admin le enderecos" on novo.enderecos;
drop policy if exists "admin tudo enderecos" on novo.enderecos;
drop policy if exists "agente cria enderecos" on novo.enderecos;
drop policy if exists "agente le enderecos das suas propostas" on novo.enderecos;

drop policy if exists "admin le dados bancarios" on novo.dados_bancarios;
drop policy if exists "admin tudo dados_bancarios" on novo.dados_bancarios;
drop policy if exists "admin le historico" on novo.historico;
drop policy if exists "admin tudo historico" on novo.historico;
drop policy if exists "admin le usuarios" on novo.usuarios;
drop policy if exists "admin tudo usuarios" on novo.usuarios;

drop policy if exists "admin le instituicoes" on novo.instituicoes;
drop policy if exists "admin tudo instituicoes" on novo.instituicoes;
drop policy if exists "logado le instituicoes" on novo.instituicoes;
drop policy if exists "admin le produtos" on novo.produtos;
drop policy if exists "admin tudo produtos" on novo.produtos;
drop policy if exists "logado le produtos" on novo.produtos;
drop policy if exists "admin le produto_instituicao" on novo.produto_instituicao;
drop policy if exists "admin tudo produto_instituicao" on novo.produto_instituicao;
drop policy if exists "logado le produto_instituicao" on novo.produto_instituicao;

-- 5) Policies: agentes, lojas, vinculos e mapeamento.
create policy agentes_admin_all on novo.agentes
for all to authenticated
using (novo.fn_admin()) with check (novo.fn_admin());

create policy agentes_self_or_admin_select on novo.agentes
for select to authenticated
using (novo.fn_admin() or id = novo.fn_agente_id());

create policy lojas_admin_all on novo.lojas
for all to authenticated
using (novo.fn_admin()) with check (novo.fn_admin());

create policy lojas_member_select on novo.lojas
for select to authenticated
using (
  exists (
    select 1 from novo.usuario_lojas ul
    where ul.usuario_id = auth.uid()
      and ul.loja_id = lojas.id
      and ul.ativo = true
  )
);

create policy usuario_lojas_admin_all on novo.usuario_lojas
for all to authenticated
using (novo.fn_admin()) with check (novo.fn_admin());

create policy usuario_lojas_self_select on novo.usuario_lojas
for select to authenticated
using (usuario_id = auth.uid() and ativo = true);

create policy mapeamento_agentes_admin_all on novo.mapeamento_agentes_legado
for all to authenticated
using (novo.fn_admin()) with check (novo.fn_admin());

-- 6) Propostas: leitura por agente OU loja; escrita apenas vendedor responsável.
create policy propostas_select_scoped on novo.propostas
for select to authenticated
using (private.fn_pode_acessar_proposta(agente_id, loja_id));

create policy propostas_insert_scoped on novo.propostas
for insert to authenticated
with check (
  novo.fn_admin()
  or (
    propostas.loja_id is not null
    and exists (
      select 1 from novo.usuario_lojas ul
      join novo.lojas l on l.id = ul.loja_id and l.ativa = true
      join novo.agentes a on a.id = ul.agente_id
      where ul.usuario_id = auth.uid()
        and ul.agente_id = propostas.agente_id
        and ul.ativo = true
        and ul.papel_na_loja = 'vendedor'
        and a.ativo = true and a.inativo = false
        and ul.loja_id = propostas.loja_id
    )
  )
);

create policy propostas_update_scoped on novo.propostas
for update to authenticated
using (private.fn_pode_editar_proposta(agente_id, loja_id))
with check (private.fn_pode_editar_proposta(agente_id, loja_id));

-- 7) Pessoas, telefones e enderecos: herdam acesso de propostas relacionadas.
create policy pessoas_select_scoped on novo.pessoas
for select to authenticated
using (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = pessoas.id
      and private.fn_pode_acessar_proposta(p.agente_id, p.loja_id)
  )
);

create policy pessoas_insert_seller on novo.pessoas
for insert to authenticated
with check (
  novo.fn_admin()
  or exists (
    select 1 from novo.usuario_lojas ul
    join novo.lojas l on l.id = ul.loja_id and l.ativa = true
    join novo.agentes a on a.id = ul.agente_id and a.ativo = true and a.inativo = false
    where ul.usuario_id = auth.uid()
      and ul.ativo = true
      and ul.papel_na_loja = 'vendedor'
  )
);

create policy pessoas_update_scoped on novo.pessoas
for update to authenticated
using (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = pessoas.id
      and private.fn_pode_editar_proposta(p.agente_id, p.loja_id)
  )
)
with check (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = pessoas.id
      and private.fn_pode_editar_proposta(p.agente_id, p.loja_id)
  )
);

create policy telefones_select_scoped on novo.telefones
for select to authenticated
using (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = telefones.pessoa_id
      and private.fn_pode_acessar_proposta(p.agente_id, p.loja_id)
  )
);

create policy telefones_insert_seller on novo.telefones
for insert to authenticated
with check (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = telefones.pessoa_id
      and private.fn_pode_editar_proposta(p.agente_id, p.loja_id)
  )
);

create policy telefones_update_scoped on novo.telefones
for update to authenticated
using (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = telefones.pessoa_id
      and private.fn_pode_editar_proposta(p.agente_id, p.loja_id)
  )
)
with check (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = telefones.pessoa_id
      and private.fn_pode_editar_proposta(p.agente_id, p.loja_id)
  )
);

create policy enderecos_select_scoped on novo.enderecos
for select to authenticated
using (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = enderecos.pessoa_id
      and private.fn_pode_acessar_proposta(p.agente_id, p.loja_id)
  )
);

create policy enderecos_insert_seller on novo.enderecos
for insert to authenticated
with check (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = enderecos.pessoa_id
      and private.fn_pode_editar_proposta(p.agente_id, p.loja_id)
  )
);

create policy enderecos_update_scoped on novo.enderecos
for update to authenticated
using (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = enderecos.pessoa_id
      and private.fn_pode_editar_proposta(p.agente_id, p.loja_id)
  )
)
with check (
  novo.fn_admin()
  or exists (
    select 1 from novo.propostas p
    where p.pessoa_id = enderecos.pessoa_id
      and private.fn_pode_editar_proposta(p.agente_id, p.loja_id)
  )
);

-- 8) Dados bancarios, historico e usuarios: somente admin.
create policy dados_bancarios_admin_all on novo.dados_bancarios
for all to authenticated
using (novo.fn_admin()) with check (novo.fn_admin());

create policy historico_admin_all on novo.historico
for all to authenticated
using (novo.fn_admin()) with check (novo.fn_admin());

create policy usuarios_admin_all on novo.usuarios
for all to authenticated
using (novo.fn_admin()) with check (novo.fn_admin());

-- 9) Catálogos: leitura para autenticados; escrita exclusiva do administrador.
create policy instituicoes_authenticated_select on novo.instituicoes
for select to authenticated using (true);
create policy instituicoes_admin_write on novo.instituicoes
for all to authenticated
using (novo.fn_admin()) with check (novo.fn_admin());

create policy produtos_authenticated_select on novo.produtos
for select to authenticated using (true);
create policy produtos_admin_write on novo.produtos
for all to authenticated
using (novo.fn_admin()) with check (novo.fn_admin());

create policy produto_instituicao_authenticated_select on novo.produto_instituicao
for select to authenticated using (true);
create policy produto_instituicao_admin_write on novo.produto_instituicao
for all to authenticated
using (novo.fn_admin()) with check (novo.fn_admin());

commit;

-- TESTES OBRIGATORIOS ANTES DE APLICAR:
-- A) anon nao consegue SELECT/INSERT/UPDATE/DELETE em nenhuma tabela novo.
-- B) admin global consegue administrar e tambem pode ter vinculo vendedor sem perder admin.
-- C) vendedor A le/edita proposta propria e le proposta de loja vinculada; nao ve outra loja.
-- D) vendedor B na mesma loja ve propostas da loja, mas nao consegue alterar agente_id/loja_id.
-- E) vendedor de outra loja nao le proposta/pessoa/telefone/endereco fora do escopo.
-- F) supervisor le propostas e dados relacionados somente das lojas vinculadas; nao altera propostas.
-- G) financeiro nao recebe acesso por estas policies a clientes, dados bancarios ou historico.
-- H) mapeamento legado e usuario_lojas so sao gerenciados por admin.
-- I) testar API direta/PostgREST, nao apenas filtros da interface.
-- J) testar usuario com mais de um agente ativo: fn_agente_id deve retornar NULL.
