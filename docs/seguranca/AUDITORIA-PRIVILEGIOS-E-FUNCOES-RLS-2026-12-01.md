# Auditoria de privilégios e funções RLS — 01/12/2026

**Escopo:** leitura somente; nenhuma alteração no banco.

## Achados prioritários

1. `novo.fn_admin()` é `SECURITY DEFINER`, usa `search_path=novo, public`, consulta `novo.usuarios` e está executável por `anon` e `authenticated`. Como `novo.usuarios` está vazio, o mecanismo atual não reconhece os administradores cadastrados em `public.profiles`.
2. `novo.fn_agente_id()` é `SECURITY DEFINER` e resolve o agente por comparação de e-mail entre `auth.users` e `novo.agentes`. Essa associação não é adequada como identidade/autorização permanente.
3. `public.fn_funcao()` é `SECURITY DEFINER`, tem `search_path=public` e está executável por `anon` e `authenticated`. A função deve ter execução restrita a `authenticated`, após revisão de dependências.
4. Há privilégios de tabela concedidos a `anon` em `novo.agentes`, `novo.pessoas`, `novo.telefones`, `novo.enderecos` e `novo.propostas` (incluindo DML). As policies atuais são destinadas a `authenticated`; a combinação deve ser saneada explicitamente. Não considerar RLS como substituto de privilégios mínimos.
5. `authenticated` possui privilégios DML amplos em tabelas relacionais, incluindo `DELETE`; a RLS limita linhas, mas a matriz final deve conceder apenas operações realmente necessárias.
6. Policies de `public.docs` usam o papel `PUBLIC` e incluem leitura ampla da coleção `agents` para qualquer usuário com função não nula. Isso deve ser revisto por coleção e papel; não abrir acesso de vendedor a clientes, vendas ou leads sem atribuição segura.

## Implicações para o modelo aprovado

- Administrador deve ser reconhecido a partir da fonte global de identidade validada, sem depender de `novo.usuarios` vazio.
- Um administrador pode também possuir vínculo comercial de vendedor; papel administrativo e vínculo comercial são dimensões independentes.
- Vendedor e supervisor devem obter agente/lojas a partir de vínculos explícitos vinculados a `auth.uid()`.
- Financeiro deve receber policies próprias e restritas aos dados financeiros necessários.
- Proposta deve validar tanto `USING` quanto `WITH CHECK`, impedindo troca indevida de `agente_id` ou `loja_id` pelo próprio vendedor.
- Dados pessoais relacionados devem ser visíveis somente quando houver proposta acessível. Dados bancários e histórico sensível permanecem restritos até definição de necessidade operacional.

## Diretriz de correção (não aplicada)

1. Fixar `search_path` seguro nas funções `SECURITY DEFINER` e qualificar referências de schema.
2. Revogar `EXECUTE` de `PUBLIC`/`anon` nas funções auxiliares internas; conceder somente a `authenticated` quando necessário.
3. Revogar privilégios de tabela de `anon` no schema `novo`; conceder a `authenticated` somente operações necessárias, sempre em conjunto com RLS.
4. Auditar privilégios herdados de `PUBLIC`, grants de schema e sequences, além de policies permissivas.
5. Substituir `fn_agente_id()` por resolução baseada em vínculo explícito validado e `auth.uid()`.
6. Criar matriz RLS por papel e testes negativos antes de qualquer aplicação.

## Limites

Esta auditoria não alterou grants, funções, policies, dados, `main`, deploy ou ambiente Supabase. A correção permanece em planejamento até revisão do SQL e autorização específica.