# Controle de acesso por vendedor e loja

**Status:** desenho técnico para revisão; não aplicado ao Supabase.  
**Branch:** `feature/access-control-store-scope`

## Regra funcional aprovada

- Administrador: acesso integral e pode também registrar propostas em nome próprio como vendedor.
- Vendedor: consulta e opera propostas próprias e propostas da(s) loja(s) às quais esteja vinculado.
- Supervisão: consulta a produção e as propostas das lojas/equipes sob sua responsabilidade.
- Financeiro: acesso somente aos dados necessários às rotinas financeiras; não recebe automaticamente poderes administrativos.
- Nenhum vendedor pode acessar propostas de outra loja sem vínculo ou autorização explícita.

## Modelo de autorização proposto

1. Cadastro de lojas com identificador estável e situação ativa/inativa.
2. Vínculo explícito entre usuário/agente e loja, permitindo mais de uma loja somente quando autorizado.
3. Cada proposta registra:
   - `agente_id`: vendedor responsável pela operação;
   - `loja_id`: loja à qual a proposta pertence no momento da criação.
4. A regra de leitura do vendedor é: responsável pela proposta **OU** membro ativo da loja da proposta.
5. O acesso a pessoas, telefones, endereços e documentos derivados deve seguir a mesma autorização da proposta relacionada. Não basta proteger somente a tabela de propostas.
6. Supervisores recebem vínculos explícitos às lojas/equipes supervisionadas.
7. Administrador pode ter simultaneamente identidade administrativa e vínculo de vendedor. Sua produção deve ser atribuída ao seu `agente_id`, sem reduzir o acesso administrativo.

## Auditoria técnica já identificada

- `novo.propostas` já possui `agente_id` e políticas para leitura/alteração/criação de propostas próprias.
- `novo.agentes` não possui vínculo estruturado com loja.
- `novo.usuarios` possui `agente_id`, mas atualmente não tem registros; não deve ser tratada como fonte operacional confiável até reconciliar com `public.profiles` e `novo.agentes`.
- A função atual `novo.fn_agente_id()` associa usuário ao agente pelo e-mail. Recomenda-se usar vínculo explícito e validado entre Auth user e agente, evitando depender de e-mail como chave de autorização.
- As políticas de pessoas, telefones e endereços hoje verificam existência de proposta própria, mas ainda não contemplam o escopo por loja.
- Existem duas estruturas de perfil (`public.profiles` e `novo.usuarios`) e funções de autorização distintas. É necessário definir uma única fonte confiável de papel/perfil antes de alterar policies.
- A tabela `novo.historico` existe, mas as políticas atuais são administrativas; a gravação de auditoria deve ocorrer por mecanismo seguro no banco/backend.

## Plano de implementação seguro

1. Definir a fonte canônica de identidade, papel, agente e loja; migrar/validar os vínculos sem expor dados pessoais.
2. Criar o modelo de lojas e vínculos de usuários/agentes/supervisores.
3. Adicionar `loja_id` às propostas com estratégia de preenchimento e validação dos registros existentes.
4. Reescrever as policies RLS em todas as tabelas relacionadas, incluindo operações de INSERT/UPDATE/DELETE e prevenção de troca indevida de `agente_id` ou `loja_id`.
5. Garantir que administrador possa vender sem perder acesso integral.
6. Testar com usuários fictícios: admin-vendedor, vendedor da loja A, vendedor da loja B, supervisor e financeiro.
7. Verificar tentativas de leitura cruzada, alteração de responsável/loja, acesso a dados pessoais e acesso por API direta.
8. Somente depois da revisão, propor migration para produção. Não aplicar automaticamente.

## Critérios de aceite

- Vendedor A enxerga suas propostas e as propostas da loja vinculada, mas não de outra loja.
- Vendedor B não acessa clientes/documentos de propostas fora do próprio escopo.
- Administrador enxerga toda a base e consegue registrar produção própria.
- Supervisor enxerga somente as lojas/equipes atribuídas.
- Financeiro enxerga apenas o necessário ao processo financeiro.
- Restrições são garantidas por RLS no banco, não apenas por filtros da interface.
- Histórico de alterações de responsável, loja e status é auditável.
- Nenhuma alteração é aplicada em produção antes de homologação e autorização.
