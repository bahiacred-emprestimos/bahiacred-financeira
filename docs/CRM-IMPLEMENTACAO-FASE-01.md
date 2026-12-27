# BahiaCred CRM — Execução da Fase 1

**Branch:** `work/bahiacred-crm-foundation-2026-12-26`  
**Escopo:** preparar a evolução do CRM sem interromper o sistema atualmente utilizado.

## Objetivo desta fase

Evoluir o sistema existente de forma incremental, preservando autenticação, dados e rotinas que já funcionam. A primeira entrega de código deverá ser feita em módulos isolados e validada antes de qualquer incorporação ao fluxo principal.

## Constatações técnicas confirmadas

- A aplicação principal está concentrada em `app.html`, com aproximadamente 962 KB e grande parte da interface e das regras em JavaScript embutidas.
- O projeto usa Supabase para autenticação, persistência e Storage.
- O adaptador atual mantém compatibilidade com a API `db.collection(...)` e persiste documentos em `public.docs`.
- A aplicação possui navegação lateral e módulos existentes para painel, CRM, atendimento, clientes, vendas, empréstimos, financeiro, relatórios, equipe e conta.
- Há dados reais em produção. Portanto, qualquer mudança de esquema, políticas RLS ou lógica de gravação precisa de migração controlada e testes específicos.
- A integração atual de WhatsApp não será alterada nesta fase. A API oficial da Meta será configurada posteriormente, conforme decisão do responsável.

## Decisões de implementação

1. Não reescrever o arquivo principal de uma só vez.
2. Não criar tabelas ou alterar políticas RLS sem revisão de impacto e autorização específica.
3. Não usar dados reais de clientes em protótipos, exemplos ou logs.
4. Não incluir chaves secretas no navegador, HTML, JavaScript público ou repositório.
5. Não ativar deploy, merge para `main`, migração de dados ou mudança de canal de atendimento nesta fase.
6. Manter o Storm e os canais atuais disponíveis até a validação funcional do CRM evoluído.

## Sequência técnica

### 1. Fundação visual e navegação
- Consolidar tokens de identidade visual BahiaCred: azul-marinho, branco e laranja.
- Padronizar cabeçalho, navegação lateral, área de conteúdo, estados de carregamento, mensagens de erro e responsividade.
- Preservar os identificadores e ações dos módulos existentes.
- Validar navegação em desktop e celular.

### 2. Componentização incremental
- Extrair primeiro componentes de baixo risco para arquivos separados.
- Manter contratos de integração com o código legado.
- Carregar os novos módulos sem duplicar inicialização do Supabase nem listeners globais.

### 3. Segurança e permissões
- Harmonizar os papéis existentes antes de introduzir novos: atualmente o banco aceita `admin`, `financeiro`, `supervisao` e `agente`.
- Desenhar a matriz final para atendente e operador sem contornar as constraints ou as policies atuais.
- Testar acesso com contas de cada perfil e dados sintéticos.
- Revisar URLs assinadas do Storage e acesso às coleções de WhatsApp antes de ampliar o uso.

### 4. CRM e atendimento
- Melhorar ficha do cliente, linha do tempo, tarefas, propostas e histórico.
- Preparar a camada de conversas para receber a API oficial da Meta futuramente, sem iniciar o cadastro ou a migração do número agora.

### 5. Testes e liberação
- Testar autenticação, leitura, gravação, edição, exclusão autorizada, escopo por agente e backup.
- Revisar erros de console e rede.
- Só propor PR/deploy depois de apresentar as alterações e resultados dos testes.

## Critérios para considerar a Fase 1 concluída

- Navegação preservada e responsiva.
- Nenhuma alteração involuntária nos dados de produção.
- Nenhuma credencial exposta no frontend ou no Git.
- Permissões existentes mantidas até que a nova matriz seja validada.
- Alterações isoladas em branch de trabalho, sem deploy automático para produção.
