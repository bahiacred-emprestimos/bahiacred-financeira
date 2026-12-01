-- BahiaCred | Etapa 1: estrutura de lojas e vínculos
-- RASCUNHO PARA REVISAO. NAO EXECUTAR EM PRODUCAO.
-- DDL aditivo: nao migra registros, nao altera policies existentes e nao preenche loja_id.
-- Antes de aplicar: validar nomes, grants, backup e estrategia de rollback.

begin;

create table if not exists novo.lojas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  codigo text unique,
  ativa boolean not null default true,
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now(),
  constraint lojas_nome_nao_vazio check (length(trim(nome)) > 0)
);

-- Um usuario pode atuar em mais de uma loja, mas somente por vinculo explicito.
create table if not exists novo.usuario_lojas (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  loja_id uuid not null references novo.lojas(id) on delete restrict,
  papel_na_loja text not null default 'agente'
    check (papel_na_loja in ('agente','supervisao','gerente')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  criado_por uuid references auth.users(id) on delete set null,
  primary key (usuario_id, loja_id)
);

-- Loja de origem da proposta. Nullable nesta fase para preservar propostas antigas.
alter table novo.propostas
  add column if not exists loja_id uuid
  references novo.lojas(id) on delete restrict;

create index if not exists propostas_loja_id_idx
  on novo.propostas (loja_id);

create index if not exists usuario_lojas_loja_ativa_idx
  on novo.usuario_lojas (loja_id, ativo)
  where ativo = true;

-- RLS ligado sem policies nesta etapa: nega acesso direto a usuarios autenticados
-- ate que as policies finais sejam revisadas e publicadas em migration separada.
alter table novo.lojas enable row level security;
alter table novo.usuario_lojas enable row level security;

comment on table novo.lojas is
  'Unidades/lojas BahiaCred. Acesso sera controlado por RLS.';
comment on table novo.usuario_lojas is
  'Vinculos explicitos de usuarios autenticados a lojas e papel operacional.';
comment on column novo.propostas.loja_id is
  'Loja de responsabilidade da proposta; nullable durante a migracao legada.';

commit;
