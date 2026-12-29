# Diagnóstico do Supabase para a integração Chatwoot

**Projeto verificado:** `bahiacred-financeira` (`tdgftbgxzshogtyhitqw`).
**Data da inspeção:** 29/12/2026.
**Tipo de operação:** somente leitura. Nenhuma tabela, política, função ou segredo foi alterado.

## 1. Estado encontrado

- Projeto Supabase ativo e saudável, PostgreSQL 17.
- Edge Function existente: `admin-users`, com JWT obrigatório.
- Não existe Edge Function `chatwoot-contact` nem `chatwoot-webhook`.
- Tabelas relacionais relevantes: `novo.pessoas`, `novo.telefones`, `novo.usuarios`; todas com RLS ativo.
- Cadastro legado de clientes permanece em `public.docs`, coleção `clients`, com dados JSONB.
- Conversas legadas permanecem em `public.docs`, coleções `wa_chats`, `wa_msgs` e `wa_out`.
- Não há colunas `store_id` nas tabelas relacionais inspecionadas nem um campo de loja confirmado no contrato dos documentos `clients`.

## 2. Controles de acesso observados

- `public.profiles` permite que o usuário leia seu próprio perfil; administradores podem gerenciar perfis.
- A leitura de clientes em `public.docs` depende do papel. A política atual permite que usuários com função `agente` acessem documentos da coleção `clients`, mas não restringe esses documentos por agente ou loja.
- A política de `wa_chats` limita agentes por responsável e permite conversas sem responsável; supervisão/admin têm acesso amplo.
- A leitura de `wa_msgs` para agentes depende da função `private.wa_chat_visible`.
- O acesso às tabelas `novo.pessoas` e `novo.telefones` para agentes depende de propostas atribuídas ao agente.

**Implicação:** ainda não há evidência suficiente de isolamento por loja para permitir que uma integração privilegiada consulte clientes ou conversas. Não usar chave administrativa para contornar RLS nem copiar dados de clientes para o Chatwoot nesta etapa.

## 3. Avisos de segurança preexistentes

O Security Advisor retornou avisos já existentes:
- `novo.docs_copia` com RLS habilitado e sem políticas.
- Funções `SECURITY DEFINER` acessíveis a `anon` e/ou `authenticated`: `novo.fn_admin`, `novo.fn_agente_id`, `novo.fn_rentabilidade_resumo` e `public.fn_funcao`.
- Proteção contra senhas vazadas desabilitada.

Esses avisos não foram modificados nesta tarefa e não devem ser tratados como causados pela integração Chatwoot.

## 4. Bloqueios antes de escrever ou publicar endpoints

1. Confirmar o modelo definitivo de loja: como cada usuário, cliente, conversa e inbox pertence a uma loja.
2. Corrigir/validar as políticas de leitura de clientes para que agentes só vejam registros permitidos pelo escopo correto.
3. Definir se o vínculo será com `novo.pessoas` ou com a coleção legada `clients`; não manter duas fontes concorrentes.
4. Confirmar a versão e a configuração real do Chatwoot antes de implementar autenticação de API e validação de assinatura de webhook.
5. Configurar segredos apenas no ambiente seguro de homologação, nunca no repositório, frontend ou conversa.
6. Criar um ambiente Supabase de desenvolvimento/homologação separado do projeto operacional antes de publicar funções ou migrations.

## 5. Próxima sequência segura

1. Mapear o escopo de loja e as políticas RLS existentes sem consultar ou exportar valores pessoais.
2. Preparar migrations e Edge Functions na branch de desenvolvimento, sem aplicar no banco operacional.
3. Testar com usuários e clientes sintéticos em projeto isolado.
4. Revisar Security Advisor e testar tentativas de acesso entre lojas.
5. Somente depois configurar segredos e publicar endpoints em homologação.

## 6. Decisão desta etapa

**Não publicar Edge Functions no projeto operacional.** A ausência de isolamento por loja comprovado é um bloqueio de segurança. O próximo passo correto é fechar o modelo de autorização e homologação antes de conectar qualquer dado de cliente ao Chatwoot.
