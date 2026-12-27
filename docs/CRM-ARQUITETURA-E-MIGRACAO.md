# BahiaCred CRM — arquitetura e plano de migração

**Status:** documento de planejamento técnico  
**Data:** 26/12/2026  
**Repositório:** `bahiacred-emprestimos/bahiacred-financeira`  
**Branch de trabalho:** `work/bahiacred-crm-foundation-2026-12-26`  
**Projeto Supabase:** `bahiacred-financeira` (`tdgftbgxzshogtyhitqw`)

> Este documento não executa migração nem altera o banco. O sistema atual e o Storm devem permanecer disponíveis até a validação integral do CRM substituto.

## 1. Objetivo

Evoluir a aplicação existente para um CRM operacional da BahiaCred, preservando clientes, histórico, propostas, documentos e trilhas de auditoria. A evolução deve ser incremental, reversível e compatível com a operação atual.

## 2. Situação identificada na auditoria

- O repositório contém uma aplicação web existente com autenticação Supabase, painel, clientes/leads, vendas/parcelas, atendimento e módulos financeiros.
- O adaptador atual persiste diferentes coleções funcionais em `public.docs`, o que mantém compatibilidade com a aplicação antiga, mas limita integridade relacional, consultas e permissões granulares.
- O schema `novo` já possui entidades relacionais, incluindo pessoas, telefones, endereços, propostas, agentes, produtos e instituições.
- Há duas referências de perfil/usuário: `public.profiles` e `novo.usuarios`. A segunda estava vazia na leitura realizada. As funções administrativas do schema `novo` consultam essa estrutura, enquanto a Edge Function `admin-users` valida o administrador por `public.profiles`.
- O bucket `anexos` é privado. O fluxo atual do frontend gera URLs assinadas com validade longa; o prazo deve ser reduzido e os acessos precisam ser autorizados por registro/cliente.
- Foi localizada uma ponte de WhatsApp baseada em Baileys/QR. Ela não deve ser considerada integração oficial da Meta.
- A existência de API utilizável do New Corban não foi comprovada nesta auditoria. A integração dependerá de documentação e credenciais oficiais disponibilizadas pelo fornecedor.
- O Supabase apontou alertas relativos a funções SECURITY DEFINER executáveis por papéis amplos e à proteção contra senhas comprometidas desativada. Esses pontos exigem análise de dependências antes de correção.

## 3. Arquitetura-alvo

### 3.1 Camadas

1. **Interface CRM:** aplicação web atual evoluída, identidade visual BahiaCred (azul-marinho, branco e laranja), menu lateral e contexto do cliente.
2. **Autenticação e autorização:** Supabase Auth como identidade única; perfil, função, escopo de loja e permissões explícitas no banco.
3. **Dados operacionais:** tabelas relacionais por domínio, com chaves estrangeiras, índices, validação e RLS.
4. **Arquivos:** Supabase Storage privado, metadados vinculados ao cliente/operação e URLs assinadas de curta duração.
5. **Integrações:** adaptadores isolados para WhatsApp Business Platform, New Corban e serviços MCP; segredos apenas no servidor.
6. **Agentes de IA:** ferramentas com escopo mínimo, autorização por usuário, logs, limites de uso e aprovação humana para ações financeiras ou irreversíveis.

### 3.2 Domínios de dados propostos

| Domínio | Entidades principais | Observação |
|---|---|---|
| Identidade | auth.users, profiles, roles, permissions, user_store_access | Uma identidade por pessoa; evitar cadastros paralelos |
| Clientes | pessoas, telefones, enderecos, consentimentos | CPF e dados sensíveis com acesso mínimo |
| Atendimento | canais, conversas, mensagens, participantes, tarefas | Preservar histórico e origem de cada mensagem |
| Crédito | propostas, simulações, produtos, instituições, contratos | Relacionar cliente, operador e instituição |
| Documentos | documentos, versões, storage_path, finalidade | Arquivo privado e acesso por autorização |
| Operação | eventos, status_history, integrações, tentativas | Idempotência e trilha de auditoria |
| Financeiro | comissões, recebimentos, despesas, conciliações | Separar valores previstos, pagos e pendentes |
| IA/MCP | agentes, ferramentas, credenciais_ref, execuções, aprovações | Nunca armazenar segredo em tabela acessível ao frontend |

Os nomes acima representam o modelo lógico desejado; não são instrução para criar tabelas sem revisão do esquema físico existente.

## 4. Perfis e permissões

Perfis funcionais previstos:
- **Administrador:** configuração global, equipe, integrações e auditoria.
- **Supervisor:** gestão operacional e acompanhamento da equipe conforme escopo autorizado.
- **Atendente:** clientes, atendimento e tarefas permitidas.
- **Operador:** simulações, propostas e operações autorizadas.
- **Financeiro:** comissões, despesas, recebimentos e relatórios financeiros.

As permissões devem ser verificadas no servidor e reforçadas por RLS. O frontend pode ocultar ações, mas nunca deve ser a única barreira de segurança. A regra de escopo por loja/equipe deve ser definida antes da implantação multiusuário.

## 5. Estratégia de migração sem perda

### Fase A — inventário e mapeamento
- Catalogar coleções e campos usados por cada tela.
- Mapear cada tipo de documento de `public.docs` para a entidade relacional correspondente.
- Identificar duplicidades por identificadores estáveis; não deduplicar apenas por nome.
- Registrar contagens por categoria e datas, sem expor CPF, telefone ou conteúdo de mensagens nos relatórios.

### Fase B — modelo e segurança
- Definir a fonte única de perfil e a compatibilidade temporária com as funções existentes.
- Desenhar RLS por cliente, loja e função.
- Revisar SECURITY DEFINER, search_path, grants e exposição a anon/authenticated.
- Revisar Storage e reduzir validade de URLs assinadas.
- Criar testes de acesso permitido e negado para cada perfil.

### Fase C — compatibilidade
- Criar camada de serviço/repositório para ler e gravar o modelo novo.
- Manter leitura do legado durante transição.
- Evitar escrita dupla não transacional. Se necessária, usar fila/outbox com idempotência e reconciliação.
- Não remover nem renomear `public.docs` durante a fase de compatibilidade.

### Fase D — migração controlada
- Fazer cópia/backup verificável antes de qualquer escrita.
- Migrar primeiro um conjunto pequeno e controlado.
- Comparar contagens, vínculos, documentos e totais financeiros.
- Reconciliar diferenças antes de ampliar o lote.
- Manter plano de rollback e janela de manutenção documentada.

### Fase E — virada
- Executar testes de aceitação com usuários reais autorizados.
- Validar login, permissões, atendimento, propostas, anexos, financeiro e relatórios.
- Só então decidir a troca do fluxo principal.
- Manter o Storm ativo até a operação nova ser comprovadamente estável.

## 6. Integrações

### WhatsApp
Priorizar a WhatsApp Business Platform oficial e verificar elegibilidade para coexistência com o aplicativo atual. A ponte Baileys/QR deve ser tratada como legado experimental e não como base de produção. Preservar consentimento, opt-out, templates e logs de entrega.

### New Corban
Não presumir API. Solicitar documentação, escopos, autenticação, limites, ambiente de homologação e autorização do fornecedor. Sem API oficial, oferecer abertura do New Corban em fluxo assistido, sem automação de credenciais ou scraping.

### MCP e IA
Cada conector deve ter credenciais no servidor, escopo mínimo, registro de chamadas e limites. A IA pode consultar e preparar operações; ações que alterem propostas, dados bancários, contratos ou pagamentos exigem confirmação humana e trilha de auditoria.

## 7. Critérios mínimos de aceite

- Nenhum cliente, proposta, conversa ou documento perdido.
- Totais e vínculos reconciliados entre origem e destino.
- RLS testada com todos os perfis, inclusive tentativas de acesso cruzado.
- Nenhum segredo no frontend, repositório ou logs.
- Arquivos privados com autorização por cliente/operação e URL de curta duração.
- Operações de integração idempotentes e auditáveis.
- Exportação e restauração de backup testadas.
- Plano de rollback testado antes da virada.

## 8. Fora do escopo desta etapa

- Alterar tabelas, policies, funções ou dados no Supabase.
- Publicar ou substituir a aplicação em produção.
- Mesclar branches antigas ou publicar mudanças em `main`.
- Ativar integração WhatsApp, New Corban ou MCP sem documentação e autorização.
- Cancelar o Storm.

## 9. Próxima tarefa técnica

Construir uma matriz de rastreabilidade **tela → coleção/campo → tabela/coluna → regra de acesso → teste**, começando por clientes, propostas, conversas e documentos. A matriz deve ser revisada antes de qualquer migração ou alteração de schema.
