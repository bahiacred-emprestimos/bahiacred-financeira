-- BahiaCred | Preflight automatizado do RLS
-- Executar SOMENTE em banco local descartavel/homologacao apos aplicar, nessa ordem,
-- os drafts 20261201_01, 20261201_02 e 20261201_03.
-- Este arquivo e somente leitura: nao cria fixtures nem altera dados.
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/20261201_rls_preflight.sql

begin read only;

do $$
declare
  v_missing text;
  v_table text;
  v_policy text;
begin
  -- Objetos estruturais obrigatorios.
  foreach v_table in array array[
    'lojas','usuario_lojas','mapeamento_agentes_legado','propostas',
    'pessoas','telefones','enderecos','agentes','instituicoes',
    'produtos','produto_instituicao','dados_bancarios','historico','usuarios'
  ] loop
    if to_regclass(format('novo.%I',v_table)) is null then
      raise exception 'Tabela obrigatoria ausente: novo.%',v_table;
    end if;
    if not coalesce((select c.relrowsecurity from pg_class c where c.oid=to_regclass(format('novo.%I',v_table))),false) then
      raise exception 'RLS nao habilitado em novo.%',v_table;
    end if;
  end loop;

  -- Grants: anon nao pode operar no schema relacional.
  if has_schema_privilege('anon','novo','USAGE') then
    raise exception 'anon ainda possui USAGE no schema novo';
  end if;
  if has_table_privilege('anon','novo.propostas','SELECT')
     or has_table_privilege('anon','novo.propostas','INSERT')
     or has_table_privilege('anon','novo.propostas','UPDATE')
     or has_table_privilege('anon','novo.propostas','DELETE') then
    raise exception 'anon ainda possui privilegio na tabela novo.propostas';
  end if;

  -- Dados espelhados legados nao podem ser expostos a roles da API.
  if has_table_privilege('authenticated','novo.docs_copia','SELECT')
     or has_table_privilege('authenticated','novo.docs_copia','INSERT')
     or has_table_privilege('authenticated','novo.docs_copia','UPDATE')
     or has_table_privilege('authenticated','novo.docs_copia','DELETE')
     or has_table_privilege('anon','novo.docs_copia','SELECT') then
    raise exception 'novo.docs_copia possui grants indevidos';
  end if;

  if not has_schema_privilege('authenticated','novo','USAGE') then
    raise exception 'authenticated nao possui USAGE no schema novo';
  end if;
  if not has_schema_privilege('authenticated','private','USAGE') then
    raise exception 'authenticated nao possui USAGE no schema private';
  end if;
  if has_schema_privilege('anon','private','USAGE') then
    raise exception 'anon possui USAGE no schema private';
  end if;

  if not has_table_privilege('authenticated','novo.instituicoes','SELECT')
     or not has_table_privilege('authenticated','novo.produtos','SELECT')
     or not has_table_privilege('authenticated','novo.produto_instituicao','SELECT') then
    raise exception 'authenticated nao possui leitura dos catalogos';
  end if;

  -- Nenhuma tabela operacional recebe DELETE fisico pela role authenticated.
  if has_table_privilege('authenticated','novo.propostas','DELETE')
     or has_table_privilege('authenticated','novo.pessoas','DELETE')
     or has_table_privilege('authenticated','novo.telefones','DELETE')
     or has_table_privilege('authenticated','novo.enderecos','DELETE') then
    raise exception 'authenticated possui DELETE fisico em tabela operacional';
  end if;

  -- Helpers privilegiados: somente authenticated pode executar.
  if has_function_privilege('anon','private.fn_admin()','EXECUTE')
     or has_function_privilege('anon','private.fn_funcao()','EXECUTE')
     or has_function_privilege('anon','private.fn_agente_id()','EXECUTE')
     or has_function_privilege('anon','private.fn_pode_acessar_proposta(uuid,uuid)','EXECUTE')
     or has_function_privilege('anon','private.fn_pode_editar_proposta(uuid,uuid)','EXECUTE') then
    raise exception 'anon consegue executar helper privado';
  end if;

  -- Policies finais esperadas.
  foreach v_policy in array array[
    'propostas_select_scoped','propostas_insert_scoped','propostas_update_scoped',
    'pessoas_select_scoped','pessoas_insert_seller','pessoas_update_scoped',
    'telefones_select_scoped','telefones_insert_seller','telefones_update_scoped',
    'enderecos_select_scoped','enderecos_insert_seller','enderecos_update_scoped',
    'agentes_admin_all','agentes_self_or_admin_select',
    'lojas_admin_all','lojas_member_select',
    'usuario_lojas_admin_all','usuario_lojas_self_select',
    'mapeamento_agentes_admin_all',
    'instituicoes_authenticated_select','instituicoes_admin_write',
    'produtos_authenticated_select','produtos_admin_write',
    'produto_instituicao_authenticated_select','produto_instituicao_admin_write',
    'dados_bancarios_admin_all','historico_admin_all','usuarios_admin_all'
  ] loop
    if not exists (select 1 from pg_policies p where p.schemaname='novo' and p.policyname=v_policy) then
      raise exception 'Policy final ausente: %',v_policy;
    end if;
  end loop;

  -- Nenhuma policy antiga permissiva conhecida pode sobreviver ao OR de policies.
  if exists (
    select 1 from pg_policies p
    where p.schemaname='novo'
      and p.policyname = any(array[
        'logado le instituicoes','logado le produtos','logado le produto_instituicao',
        'agente le propostas proprias','agente altera propostas proprias',
        'agente cria propostas proprias','agente le pessoas das suas propostas',
        'agente altera pessoas das suas propostas','agente cria pessoas',
        'agente le telefones das suas propostas','agente cria telefones',
        'agente le enderecos das suas propostas','agente cria enderecos',
        'agente ve o proprio cadastro'
      ])
  ) then
    raise exception 'Policy antiga conhecida ainda esta ativa';
  end if;

  -- Escrita dos catálogos deve continuar sob controle administrativo.
  if not exists (
    select 1 from pg_policies
    where schemaname='novo' and tablename='instituicoes'
      and policyname='instituicoes_admin_write' and cmd='ALL'
  ) then raise exception 'Policy de escrita administrativa de instituicoes ausente'; end if;
  if not exists (
    select 1 from pg_policies
    where schemaname='novo' and tablename='produtos'
      and policyname='produtos_admin_write' and cmd='ALL'
  ) then raise exception 'Policy de escrita administrativa de produtos ausente'; end if;
  if not exists (
    select 1 from pg_policies
    where schemaname='novo' and tablename='produto_instituicao'
      and policyname='produto_instituicao_admin_write' and cmd='ALL'
  ) then raise exception 'Policy de escrita administrativa de produto_instituicao ausente'; end if;
end $$;

rollback;
