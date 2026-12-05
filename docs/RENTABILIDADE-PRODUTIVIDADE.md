# Módulo Rentabilidade e Produtividade

**Branch:** \`feature/rentabilidade-produtividade\`  
**Status:** implementação versionada para homologação; não publicada e não aplicada ao Supabase de produção.

## Configuração funcional aprovada

- Custos completos: despesas da coleção \`desp\` mais custos diretos individuais lançados no módulo.
- Acesso gerencial: administrador e supervisão.
- Colaboradores: sem acesso ao painel nem aos custos internos.
- Financeiro: não recebe acesso automático ao novo módulo.

## Como o painel calcula

1. **Produção:** vendas da competência selecionada, excluídas vendas canceladas, excluídas e Crédito do Cidadão.
2. **Comissão estimada:** regra comercial vigente calculada sobre as vendas atribuídas ao colaborador.
3. **Comissão recebida:** lançamentos de \`rcts\` com tipo \`Comissão de promotora\` e situação \`recebida\`.
4. **Outras receitas:** demais lançamentos de \`rcts\` recebidos na competência.
5. **Custos operacionais compartilhados:** despesas não canceladas da competência, excluindo itens classificados como investimento fora do resultado.
6. **Custos diretos individuais:** lançamentos na coleção \`rentab_custos\`, registrados pelo administrador.
7. **Rateio individual:** despesas gerais são distribuídas proporcionalmente à comissão estimada por colaborador; se não houver comissão estimada, usa-se o volume de vendas.
8. **Resultado individual:** comissão efetivamente recebida e vinculada ao colaborador, menos custo direto e rateio.
9. **Resultado empresarial:** receitas recebidas registradas menos despesas operacionais e custos diretos cadastrados.

## Vínculo de comissões

Registros antigos de \`rcts\` não identificam necessariamente o vendedor. O painel lista comissões recebidas sem responsável e permite ao administrador vinculá-las a um agente. Até que o vínculo seja feito, a receita conta no total da empresa, mas não no resultado individual.

## Controle de acesso

A migration \`supabase/drafts/20261205_01_rentabilidade_produtividade.sql\`:
- restringe \`public.fn_funcao()\` a sessões autenticadas;
- permite à supervisão somente SELECT nas coleções \`desp\` e \`rcts\`;
- permite à supervisão ler \`rentab_custos\`;
- permite somente ao administrador inserir, alterar e excluir \`rentab_custos\`.

O vendedor/agente não recebe policies de leitura para despesas, receitas ou custos do módulo. O acesso é imposto por RLS no banco, não apenas pela interface.

## Limitações e validações pendentes

- A base consultada tinha propostas relacionais sem comissão preenchida; o painel usa os lançamentos legados de vendas e receitas existentes, sem presumir que estimativa seja recebimento.
- O resultado é gerencial, condicionado à completude dos lançamentos. Não substitui DRE contábil, apuração tributária ou conciliação bancária.
- Não lançar novamente na coleção \`rentab_custos\` uma despesa que já esteja na aba Despesas; isso duplicaria o custo.
- Antes da produção, validar RLS com contas fictícias admin, supervisão, financeiro e agente; confirmar que o agente recebe zero linhas de despesas/receitas/custos e que supervisão não consegue gravar.
- Homologar em ambiente de teste antes de aplicar migration em produção e publicar a branch.

