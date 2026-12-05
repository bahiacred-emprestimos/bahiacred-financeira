-- BahiaCred Intelligence: modulo Rentabilidade e Produtividade v1
-- Receitas reconhecidas somente quando a comissao consta como paga (pago_em).
-- Custos empresariais e custos diretos por colaborador; acesso a despesas apenas admin.
create table if not exists novo.rentabilidade_acessos (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  ativo boolean not null default true,
  concedido_por uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create table if not exists novo.rentabilidade_despesas (
  id uuid primary key default gen_random_uuid(),
  competencia date not null,
  categoria text not null check (categoria in ('salarios','encargos','aluguel','sistemas','impostos','marketing','servicos','operacional','outros')),
  descricao text not null,
  valor numeric(14,2) not null check (valor >= 0),
  agente_id uuid references novo.agentes(id) on delete restrict,
  observacao text,
  criado_por uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint rentabilidade_competencia_mes check (extract(day from competencia) = 1)
);
create index if not exists rentabilidade_despesas_competencia_idx on novo.rentabilidade_despesas (competencia);
create index if not exists rentabilidade_despesas_agente_idx on novo.rentabilidade_despesas (agente_id, competencia);
create index if not exists propostas_pago_em_rentabilidade_idx on novo.propostas (pago_em, agente_id) where pago_em is not null;
alter table novo.rentabilidade_acessos enable row level security;
alter table novo.rentabilidade_despesas enable row level security;
drop policy if exists rentabilidade_acessos_admin_select on novo.rentabilidade_acessos;
create policy rentabilidade_acessos_admin_select on novo.rentabilidade_acessos for select to authenticated using (public.fn_funcao() = 'admin');
drop policy if exists rentabilidade_acessos_admin_write on novo.rentabilidade_acessos;
create policy rentabilidade_acessos_admin_write on novo.rentabilidade_acessos for all to authenticated using (public.fn_funcao() = 'admin') with check (public.fn_funcao() = 'admin');
drop policy if exists rentabilidade_despesas_admin_all on novo.rentabilidade_despesas;
create policy rentabilidade_despesas_admin_all on novo.rentabilidade_despesas for all to authenticated using (public.fn_funcao() = 'admin') with check (public.fn_funcao() = 'admin');
grant usage on schema novo to authenticated;
grant select, insert, update, delete on novo.rentabilidade_acessos to authenticated;
grant select, insert, update, delete on novo.rentabilidade_despesas to authenticated;
create or replace function novo.fn_rentabilidade_resumo(p_inicio date, p_fim date)
returns jsonb language plpgsql stable security definer
set search_path = pg_catalog, novo, public, auth
as $$
declare v_role text; v_autorizado boolean; v_resultado jsonb;
begin
 if p_inicio is null or p_fim is null or p_fim < p_inicio then raise exception 'Período inválido.'; end if;
 v_role := public.fn_funcao();
 select exists(select 1 from novo.rentabilidade_acessos a where a.usuario_id=auth.uid() and a.ativo) into v_autorizado;
 if coalesce(v_role,'') <> 'admin' and not v_autorizado then raise exception 'Acesso não autorizado ao módulo de rentabilidade.'; end if;
 with receitas as (
  select coalesce(sum(p.valor_comissao),0)::numeric(14,2) total,count(*)::integer contratos,
         coalesce(sum(p.valor),0)::numeric(14,2) volume
  from novo.propostas p where p.pago_em between p_inicio and p_fim
 ), receitas_agente as (
  select p.agente_id,coalesce(a.nome,'Agente não identificado') nome,
         coalesce(sum(p.valor_comissao),0)::numeric(14,2) comissao_recebida,
         count(*)::integer contratos_pagos,coalesce(sum(p.valor),0)::numeric(14,2) volume_credito
  from novo.propostas p left join novo.agentes a on a.id=p.agente_id
  where p.pago_em between p_inicio and p_fim group by p.agente_id,a.nome
 ), custos as (
  select coalesce(sum(d.valor),0)::numeric(14,2) total,
         coalesce(sum(d.valor) filter(where d.agente_id is null),0)::numeric(14,2) gerais,
         coalesce(sum(d.valor) filter(where d.agente_id is not null),0)::numeric(14,2) individuais
  from novo.rentabilidade_despesas d
  where d.competencia between date_trunc('month',p_inicio)::date and date_trunc('month',p_fim)::date
 ), custos_agente as (
  select d.agente_id,coalesce(sum(d.valor),0)::numeric(14,2) custo_direto
  from novo.rentabilidade_despesas d
  where d.agente_id is not null
   and d.competencia between date_trunc('month',p_inicio)::date and date_trunc('month',p_fim)::date
  group by d.agente_id
 )
 select jsonb_build_object(
  'periodo',jsonb_build_object('inicio',p_inicio,'fim',p_fim),
  'receita_comissoes_recebidas',r.total,'contratos_com_comissao_paga',r.contratos,
  'volume_credito_contratado',r.volume,'custos_totais',c.total,'custos_gerais',c.gerais,
  'custos_individuais',c.individuais,'resultado_empresarial_estimado',(r.total-c.total)::numeric(14,2),
  'margem_estimada_percentual',case when r.total>0 then round(((r.total-c.total)/r.total)*100,2) else 0 end,
  'colaboradores',coalesce((select jsonb_agg(jsonb_build_object(
   'agente_id',ra.agente_id,'nome',ra.nome,'contratos_com_comissao_paga',ra.contratos_pagos,
   'volume_credito_contratado',ra.volume_credito,'comissoes_recebidas',ra.comissao_recebida,
   'custos_diretos',coalesce(ca.custo_direto,0),
   'contribuicao_apos_custos_diretos',(ra.comissao_recebida-coalesce(ca.custo_direto,0))::numeric(14,2)
  ) order by ra.comissao_recebida desc) from receitas_agente ra left join custos_agente ca on ca.agente_id=ra.agente_id),'[]'::jsonb)
 ) into v_resultado from receitas r cross join custos c;
 return v_resultado;
end;
$$;
revoke all on function novo.fn_rentabilidade_resumo(date,date) from public;
grant execute on function novo.fn_rentabilidade_resumo(date,date) to authenticated;
