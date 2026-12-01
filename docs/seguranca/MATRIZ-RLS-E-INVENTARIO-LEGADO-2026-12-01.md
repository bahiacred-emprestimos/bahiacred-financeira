# Matriz de autorização e inventário do legado

**Data:** 01/12/2026  
**Status:** especificação técnica; não aplicada ao banco nem à aplicação.

## 1. Fluxo efetivamente usado pela aplicação atual

A leitura do código de produção confirma:

- `js/db-adapter.js` encapsula a tabela `public.docs` e expõe a API legada `collection(name).doc(id)`.
- `snapCol(col)` consulta `public.docs` por `col` e devolve `id,data`; `docRef.set/update/delete/get` grava e lê o JSONB.
- `db.perfil()` carrega `public.profiles` para o usuário autenticado.
- `js/gate.js` coloca `uid`, `funcao` e `agent_id` em `window.BAHIA_ME`. Esse objeto não pode ser usado como autoridade de segurança.
- A interface inscreve-se, no mínimo, nas coleções `clients`, `loans`, `agents`, `leads`, `metas`, `imports`, `atendimentos`, `vendas`, `snaps`, `desp`, `rcts`, `dividas`, `recs` e `registro`, além dos documentos `config/fin` e `config/geral`.

## 2. Limitação crítica do modelo JSONB

A tabela `public.docs` guarda coleções heterogêneas em `data jsonb`. O adaptador genérico não valida nem normaliza campos de responsável, loja, cliente ou proposta. A regra atual de `loans` verifica `data.agentId`, mas as coleções `clients`, `vendas`, `leads` e `atendimentos` não possuem uma policy de vendedor por loja identificada na auditoria.

Não é seguro criar uma policy genérica baseada em `data.agentId` para todas as coleções: o campo pode não existir, ter formato diferente ou não representar o responsável comercial. Também não é seguro permitir ao vendedor SELECT geral de `clients` apenas porque a interface filtra os cards.

**Decisão técnica:** o escopo por loja será aplicado primeiro às tabelas relacionais `novo.*`. As coleções legadas serão protegidas por policies específicas somente depois de inventariar o formato real de cada documento e definir uma chave de relacionamento verificável. Até lá, não ampliar acesso de vendedores ao legado.

## 3. Modelo relacional proposto

### `novo.lojas`
- `id uuid primary key`
- `nome text not null`
- `codigo text unique` (opcional)
- `ativa boolean not null default true`
- `criado_em timestamptz not null default now()`

### `novo.usuario_lojas`
- `usuario_id uuid not null references auth.users(id)`
- `agente_id uuid references novo.agentes(id)`
- `loja_id uuid not null references novo.lojas(id)`
- `papel text not null check (papel in ('vendedor','supervisor'))`
- `ativo boolean not null default true`
- chave única para usuário, loja e papel.

O papel administrativo permanece em `public.profiles.funcao`; a associação comercial a agente/loja é explícita e separada. Assim, um administrador também pode ter vínculo vendedor sem perder privilégios administrativos. O financeiro não ganha acesso por estar associado a uma loja.

### `novo.propostas`
Adicionar `loja_id uuid references novo.lojas(id)`, inicialmente anulável. Não preencher registros históricos automaticamente. A loja histórica deve ser definida por reconciliação auditável.

## 4. Regras de autorização RLS a implementar

Funções auxiliares devem ficar em schema não exposto, usar `auth.uid()`, ter `search_path` fixo, validar usuário ativo e evitar recursão de RLS. Se alguma função precisar de `SECURITY DEFINER`, deve ser mínima, propriedade controlada, sem SQL dinâmico, com EXECUTE revogado de `PUBLIC`/anon e concedido somente a `authenticated`; nunca aceitar um user_id arbitrário como identidade efetiva.

- **Admin:** `public.profiles.funcao = 'admin'`; leitura e gestão globais, inclusive possibilidade de criar proposta com seu próprio vínculo de agente.
- **Vendedor:** SELECT de proposta se `agente_id` for o agente explicitamente vinculado ao usuário **ou** se houver vínculo ativo do usuário com `loja_id` da proposta.
- **INSERT vendedor:** `agente_id` deve corresponder ao vínculo do próprio usuário e `loja_id` deve ser uma loja ativa à qual ele esteja vinculado.
- **UPDATE vendedor:** `USING` e `WITH CHECK` devem validar tanto o registro antigo quanto o novo; impedir troca de `agente_id` e `loja_id` para valores fora do vínculo. Transferências ficam reservadas ao admin ou fluxo de supervisão autorizado e auditado.
- **Supervisor:** SELECT somente de propostas das lojas vinculadas como supervisor; não recebe escrita por padrão.
- **Financeiro:** políticas próprias por campos/rotinas financeiras, sem leitura automática de CPF, dados bancários ou documentos de identificação.
- **Pessoas/telefones/endereços:** autorização derivada de existência de proposta acessível; se uma pessoa estiver ligada a propostas de várias lojas, a regra precisa evitar que a leitura de uma proposta exponha dados além do necessário. Avaliar separar dados cadastrais mínimos de dados sensíveis.
- **Dados bancários/documentos:** negar por padrão a vendedor/supervisor; criar acesso pontual somente quando a operação exigir e houver autorização registrada.
- **Histórico:** leitura conforme escopo da entidade; escrita por trigger/backend confiável, nunca pelo cliente com valores arbitrários.

## 5. Matriz de testes de segurança

| Identidade de teste | Ação | Resultado esperado |
|---|---|---|
| Admin sem vínculo comercial | Ler propostas de todas as lojas | Permitido |
| Admin com vínculo de vendedor | Criar proposta em nome próprio e consultar todas | Permitido |
| Vendedor A da loja 1 | Ler proposta própria da loja 1 | Permitido |
| Vendedor A da loja 1 | Ler proposta de outro vendedor da loja 1 | Permitido, conforme regra aprovada |
| Vendedor A da loja 1 | Ler proposta da loja 2 sem vínculo | Negado |
| Vendedor A da loja 1 | Inserir proposta com agente_id de B | Negado |
| Vendedor A da loja 1 | Inserir/alterar proposta com loja_id 2 | Negado |
| Vendedor A | Alterar agente_id ou loja_id para contornar RLS | Negado |
| Supervisor da loja 1 | Ler propostas da loja 1 | Permitido |
| Supervisor da loja 1 | Ler propostas da loja 2 | Negado |
| Financeiro | Acessar rotina financeira autorizada | Permitido |
| Financeiro | Gerenciar perfis, vínculos ou cadastro de lojas | Negado |
| Vendedor sem proposta acessível | Consultar CPF/telefone/endereço isolado | Negado |
| Usuário anônimo | Consultar qualquer tabela protegida | Negado |

Testar cada caso por API/PostgREST com sessões de usuários fictícios, além de testes SQL controlados. Não usar dados pessoais reais nem service_role para simular um usuário final.

## 6. Bloqueios antes de escrever/aplicar policies

1. Confirmar o tipo/valores reais de `public.profiles.agent_id` e como correspondem a `novo.agentes.id`; não inferir por nome ou e-mail.
2. Definir se `novo.usuario_lojas.usuario_id` representa Auth user e como o vínculo agente-usuário é mantido sem duplicidade.
3. Mapear o formato de cada coleção JSONB e seus relacionamentos antes de qualquer policy por loja no legado.
4. Corrigir o desenho das funções atuais `novo.fn_admin()` e `novo.fn_agente_id()` com base na fonte canônica confirmada; não depender de `novo.usuarios`, que está vazia.
5. Definir o fluxo seguro de transferência de propostas e a trilha de auditoria.
6. Executar testes negativos de RLS e revisar advisors antes de qualquer migration.

## 7. Fora do escopo desta etapa

- Nenhuma migration foi executada.
- Nenhuma policy existente foi alterada.
- Nenhum usuário, agente ou loja foi associado automaticamente.
- Nenhuma alteração foi feita em `main`, produção ou deploy.
