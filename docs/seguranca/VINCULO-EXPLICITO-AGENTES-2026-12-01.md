# Desenho do vínculo explícito de agentes — 01/12/2026

**Status:** proposta de estrutura; não aplicada ao Supabase.

## Por que separar os vínculos

A auditoria confirmou que existem três identificadores incompatíveis:
- public.profiles.agent_id: texto com referência ao cadastro legado;
- public.docs na coleção agents: documentos identificados por chave textual;
- novo.agentes.id: UUID relacional.

Os valores das vendas antigas apontam para a estrutura legada, não para os UUIDs relacionais. Portanto, não é correto converter o texto para UUID nem presumir equivalência pelo nome/e-mail.

## Estrutura proposta

1. novo.mapeamento_agentes_legado: relaciona um agente relacional a um documento da coleção legada agents, com unicidade dos dois lados, situação de validação, usuário responsável e data da validação.
2. novo.usuario_lojas: relaciona o usuário Auth ao agente relacional e à loja autorizada. O papel na loja diferencia vendedor e supervisor.
3. public.profiles.funcao: permanece como papel global (admin, financeiro, supervisao, agente); não deve ser substituído pelo papel comercial na loja.

## Regras obrigatórias

- A tabela de mapeamento nasce sem registros.
- Cada relação precisa ser confirmada por responsável autorizado, com evidência e trilha auditável.
- Mapeamento pendente ou bloqueado nunca pode participar de decisão de autorização.
- Não usar nome ou e-mail como prova de identidade.
- Não copiar automaticamente public.profiles.agent_id para novo.usuario_lojas.agente_id.
- Não liberar as coleções JSONB legadas por meio desta ponte sem policy específica e testes próprios.
- Tabelas novas permanecem com RLS habilitado e sem policies permissivas até a etapa de implementação.

## Arquivo SQL preparado

supabase/drafts/20261201_02_mapeamento_agentes_legado_rascunho.sql

É um rascunho aditivo, não executado. Cria apenas a estrutura de mapeamento e índices; não preenche dados, não altera policies existentes e não modifica a aplicação.

## Próximos passos

1. Revisar o DDL e os privilégios efetivos do schema novo.
2. Definir o procedimento de validação humana dos dois agentes existentes e dos usuários Auth correspondentes.
3. Projetar funções auxiliares de autorização baseadas em auth.uid() e policies RLS com USING/WITH CHECK.
4. Montar testes negativos com usuários fictícios e provar isolamento por agente e loja.
5. Somente depois solicitar autorização específica para aplicar migration em ambiente controlado.