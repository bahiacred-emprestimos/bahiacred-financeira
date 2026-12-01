# Diagnóstico de autorização da aplicação (01/12/2026)

**Branch:** `feature/access-control-store-scope`  
**Escopo:** leitura de código e metadados/policies; nenhuma alteração no Supabase.  
**Produção:** `main` preservada.

## Achado estrutural principal

A aplicação atualmente publicada não consome diretamente as tabelas operacionais do schema `novo`. O arquivo `js/db-adapter.js` mantém a API antiga do sistema e lê/escreve os dados em `public.docs` (modelo genérico `col`, `id`, `data` JSONB). Já existem tabelas estruturadas no schema `novo`, incluindo `propostas`, `pessoas`, `agentes`, `usuarios` e `historico`.

Portanto, implementar permissões somente em `novo.propostas` não protegeria o fluxo atualmente usado pela interface: o adaptador continuaria operando sobre `public.docs`.

## Autenticação e perfil

- `js/gate.js` bloqueia a tela sem sessão e carrega o perfil via `db.perfil()`.
- `js/db-adapter.js` busca o perfil em `public.profiles` por `auth.uid()`.
- O papel carregado é colocado em `window.BAHIA_ME`, mas a interface também mantém verificações locais de permissões. Essas verificações são apenas UX; a segurança real precisa permanecer no RLS.
- A tabela `novo.usuarios` está vazia, enquanto `public.profiles` tem registros. A fonte canônica de identidade deve ser definida antes de criar novas policies dependentes de `novo.usuarios`.

## Policies observadas em `public.docs`

- `loans`: admin e financeiro têm acesso amplo; agente é limitado por `data.agentId) comparado ao `profiles.agent_id`.
- `agents`: leitura para usuário com função definida; escrita administrativa.
- `vendas`, `clients`, `imports`, `leads`, `atendimentos`: acesso atual concedido a admin, financeiro e supervisão. Não foi observada policy equivalente que conceda o acesso esperado ao agente.
- `desp`, `rcts`, `recs`, `dividas`, `metas`, `registro`, `snaps`, `config`: admin e financeiro.
- O modelo atual não representa associação de usuário a loja, nem escopo de supervisão por loja.
- As policies usam o papel retornado por `public.fn_funcao()`; a aplicação usa `public.profiles`, não `novo.usuarios`, para carregar a função.

## Consequência para o projeto

Há duas camadas operacionais coexistindo:
1. Interface e adaptador legado: `public.docs`.
2. Modelo relacional estruturado: schema `novo`.

Não se deve duplicar as regras de autorização nem presumir que a aplicação já foi migrada para `novo`. Primeiro é necessário mapear a correspondência dos dados e escolher a sequência de migração.

## Sequência segura recomendada

1. **Manter `public.profiles` como fonte provisória de autenticação**, pois é a fonte usada pelo login atual. Não popular `novo.usuarios` nem alterar funções sem reconciliação explícita dos usuários e seus agentes.
2. Criar modelo de lojas e vínculos de usuário/agente/supervisor em migration revisável, com chaves estrangeiras e unicidade adequadas.
3. Definir como `public.docs` será tratado durante a transição: manter com policies seguras e compatíveis, ou migrar cada coleção para tabelas relacionais. Não liberar leitura geral para fazer a interface funcionar.
4. Implementar escopo de vendedor/loja no banco, com verificação de leitura e escrita e prevenção de alteração indevida de responsável/loja.
5. Planejar migração do adaptador e da interface para tabelas relacionais por módulo, com testes de regressão.
6. Validar admin-vendedor, vendedor, supervisor e financeiro usando usuários e registros fictícios.
7. Homologar e só então solicitar autorização para aplicar migrations em produção.

## Não fazer nesta etapa

- Não alterar policies em produção.
- Não preencher `novo.usuarios` por suposição ou por correspondência aproximada de e-mail.
- Não conceder acesso amplo a `public.docs` para agentes.
- Não confiar em filtros JavaScript como mecanismo de segurança.
- Não migrar ou apagar coleções legadas sem plano de reconciliação, backup e rollback.

## Critério de conclusão

A mesma regra de acesso deve ser aplicada no banco para consultas diretas via API e refletida na interface: vendedor vê suas propostas e as da loja autorizada; supervisor vê somente lojas/equipes atribuídas; financeiro recebe somente o escopo financeiro; administrador mantém acesso integral e pode também vender.
