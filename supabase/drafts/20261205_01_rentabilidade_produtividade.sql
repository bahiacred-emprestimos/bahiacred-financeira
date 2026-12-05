-- BahiaCred | Rentabilidade e produtividade
-- RASCUNHO PARA HOMOLOGAÇÃO. NÃO APLICAR DIRETAMENTE EM PRODUÇÃO.
-- O app publicado usa public.docs (col/id/data); esta migration preserva esse modelo.
-- Supervisor recebe leitura somente de despesas, receitas e custos do módulo.
-- Somente admin pode criar/alterar/excluir custos individuais e vincular comissões.

begin;

-- A função é usada por policies RLS. Mantém execução para sessões autenticadas,
-- mas remove a execução desnecessária por PUBLIC/anon.
revoke execute on function public.fn_funcao() from public, anon;
grant execute on function public.fn_funcao() to authenticated;

-- Supervisão pode consultar apenas os lançamentos necessários ao painel gerencial.
-- Não recebe acesso geral às demais coleções financeiras.
drop policy if exists rentabilidade_supervisao_le_despesas on public.docs;
create policy rentabilidade_supervisao_le_despesas
on public.docs
for select
to authenticated
using (
  col = 'desp'
  and (select public.fn_funcao()) = 'supervisao'
);

drop policy if exists rentabilidade_supervisao_le_receitas on public.docs;
create policy rentabilidade_supervisao_le_receitas
on public.docs
for select
to authenticated
using (
  col = 'rcts'
  and (select public.fn_funcao()) = 'supervisao'
);

-- Custos diretos por colaborador. O conteúdo continua no adaptador legado,
-- mas possui coleção própria e autorização explícita no banco.
drop policy if exists rentabilidade_custos_admin_all on public.docs;
create policy rentabilidade_custos_admin_all
on public.docs
for all
to authenticated
using (
  col = 'rentab_custos'
  and (select public.fn_funcao()) = 'admin'
)
with check (
  col = 'rentab_custos'
  and (select public.fn_funcao()) = 'admin'
);

drop policy if exists rentabilidade_custos_gestor_select on public.docs;
create policy rentabilidade_custos_gestor_select
on public.docs
for select
to authenticated
using (
  col = 'rentab_custos'
  and (select public.fn_funcao()) in ('admin', 'supervisao')
);

comment on policy rentabilidade_supervisao_le_despesas on public.docs is
  'Permite que supervisores autorizados consultem despesas para o painel de rentabilidade; sem escrita.';
comment on policy rentabilidade_supervisao_le_receitas on public.docs is
  'Permite que supervisores autorizados consultem receitas recebidas para o painel de rentabilidade; sem escrita.';
comment on policy rentabilidade_custos_admin_all on public.docs is
  'Somente administrador gerencia custos diretos individuais da equipe.';
comment on policy rentabilidade_custos_gestor_select on public.docs is
  'Administrador e supervisão podem ler os custos diretos usados no painel gerencial.';

commit;
