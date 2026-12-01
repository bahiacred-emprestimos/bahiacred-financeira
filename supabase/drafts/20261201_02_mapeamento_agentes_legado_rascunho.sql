-- BahiaCred | Etapa 2: ponte auditavel entre agentes relacionais e legado
-- RASCUNHO PARA REVISAO. NAO EXECUTAR EM PRODUCAO.
-- Nenhum vinculo e inserido automaticamente. IDs legados nao sao convertidos para UUID.

begin;

create table if not exists novo.mapeamento_agentes_legado (
  id uuid primary key default gen_random_uuid(),
  agente_id uuid not null references novo.agentes(id) on delete restrict,
  colecao_legada text not null default 'agents'
    check (colecao_legada = 'agents'),
  documento_legado_id text not null
    check (length(trim(documento_legado_id)) > 0),
  situacao text not null default 'pendente'
    check (situacao in ('pendente','validado','bloqueado')),
  origem_validacao text,
  validado_por uuid references auth.users(id) on delete set null,
  validado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint mapeamento_agente_legado_unico
    unique (colecao_legada, documento_legado_id),
  constraint mapeamento_agente_relacional_unico
    unique (agente_id),
  constraint mapeamento_validacao_consistente
    check (
      (situacao = 'validado' and validado_por is not null and validado_em is not null)
      or situacao <> 'validado'
    )
);

create index if not exists mapeamento_agentes_legado_status_idx
  on novo.mapeamento_agentes_legado (situacao);

alter table novo.mapeamento_agentes_legado enable row level security;

comment on table novo.mapeamento_agentes_legado is
  'Ponte auditavel entre novo.agentes e IDs de documentos da colecao legada agents. Nao usar para autorizar ate validacao explicita e policy revisada.';
comment on column novo.mapeamento_agentes_legado.documento_legado_id is
  'ID textual do documento legado; nao e UUID e nao deve ser convertido automaticamente.';
comment on column novo.mapeamento_agentes_legado.situacao is
  'Pendente por padrao. Somente mapeamentos validados por pessoa autorizada podem ser considerados em reconciliacao.';

commit;
