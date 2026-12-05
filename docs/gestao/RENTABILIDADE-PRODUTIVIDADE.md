# Rentabilidade e Produtividade — BahiaCred Intelligence

## Estado desta entrega (05/12/2026)

A camada de dados do módulo foi criada no Supabase e a migration correspondente foi versionada em:
`supabase/migrations/20261205_modulo_rentabilidade_produtividade_v1.sql`.

Esta entrega ainda **não representa a tela do módulo no sistema**. A integração da interface, menu e fluxo administrativo de cadastro de despesas/permissões deve ser feita na próxima etapa, usando a sessão Supabase já existente no app.

## Regras aprovadas pelo negócio

- Custos completos: salários, encargos, aluguel, sistemas, impostos, marketing, serviços, despesas operacionais e outros.
- Gestores podem consultar somente quando o administrador conceder acesso.
- Colaboradores comuns não recebem acesso ao painel nem aos indicadores individuais.
- O administrador mantém acesso integral.

## Estruturas criadas

### `novo.rentabilidade_despesas`
Armazena despesas por competência mensal. Use sempre o primeiro dia do mês em `competencia`.
- `categoria`: salários, encargos, aluguel, sistemas, impostos, marketing, serviços, operacional ou outros.
- `valor`: valor monetário não negativo.
- `agente_id`: nulo para custo geral da empresa; preenchido para custo diretamente atribuível a um colaborador.

### `novo.rentabilidade_acessos`
Lista de usuários autorizados pelo administrador a consultar o módulo. O identificador é o UUID do usuário autenticado no Supabase.

### `novo.fn_rentabilidade_resumo(p_inicio, p_fim)`
Retorna JSON com comissões recebidas, volume de crédito, custos, resultado empresarial estimado e detalhamento por colaborador. Somente administradores e usuários com autorização ativa podem executar.

## Critérios financeiros importantes

- Receita é reconhecida por `novo.propostas.valor_comissao` somente quando `novo.propostas.pago_em` está preenchido dentro do período. Proposta digitada ou contrato sem comissão paga não é receita recebida.
- `novo.propostas.valor` é apresentado como volume de crédito contratado, nunca como faturamento da BahiaCred.
- Despesas são somadas por competência mensal, entre os meses abrangidos pelo período consultado.
- Custos com `agente_id` preenchido são custos diretos. Custos sem `agente_id` são custos gerais.
- A contribuição individual atualmente exibida é comissão recebida menos custos diretos atribuídos. Não deve ser chamada de lucro líquido individual enquanto os custos gerais não forem rateados por critério aprovado.
- O resultado empresarial estimado é comissões recebidas menos todas as despesas cadastradas no período.
- O resultado depende do preenchimento correto das despesas e dos dados de comissão/pagamento no cadastro de propostas. Não substitui escrituração contábil.

## Segurança

- RLS habilitada nas duas tabelas novas.
- Leitura e escrita direta das despesas e da lista de acessos restritas a `public.fn_funcao() = 'admin'`.
- A função agregadora valida o administrador ou autorização ativa antes de devolver dados.
- Não conceder acesso às tabelas de despesas diretamente a gestores ou colaboradores.
- A tela do colaborador não deve incluir a função RPC nem dados de rentabilidade.

## Próxima etapa de interface

1. Incluir aba "Rentabilidade e Produtividade" no menu, visível somente para admin e gestores autorizados.
2. Criar tela administrativa para cadastrar despesas mensais e atribuir custo direto a agente.
3. Criar tela para o administrador conceder/revogar acesso de gestor.
4. Exibir filtros de período, comissões recebidas, contratos com comissão paga, volume de crédito, despesas por categoria, resultado empresarial e tabela de contribuição por colaborador.
5. Testar com contas reais: administrador, gestor autorizado, gestor sem autorização e colaborador comum.
6. Validar RLS e RPC em sessão autenticada para garantir negação aos perfis não autorizados.
