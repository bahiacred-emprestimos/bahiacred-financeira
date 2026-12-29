# Plano do CRM próprio da BahiaCred

## Objetivo
Construir um CRM/ERP operacional próprio para correspondente bancário, reaproveitando a base atual da BahiaCred e reduzindo gradualmente a dependência de assinaturas de CRM, atendimento e controles paralelos.

A experiência deve ser inspirada nos fluxos comuns de plataformas do mercado CORBAN (incluindo esteira, consultas, atendimento, automações, comissões e indicadores), sem copiar código, identidade visual, textos ou componentes proprietários de terceiros.

## Princípios
- Uma ficha única por cliente, conectada a atendimentos, oportunidades, simulações, propostas, documentos, tarefas, contratos e comissões.
- Uma esteira configurável por produto/modalidade e parceiro, com histórico de mudanças.
- Painel baseado somente em dados reais e no escopo de acesso do usuário.
- Interface responsiva, simples, rápida e com identidade BahiaCred (azul-marinho, branco e laranja).
- Produtos, modalidades, etapas, checklists e parceiros configuráveis sem alteração de código.
- Segurança desde a fundação: menor privilégio, segregação por usuário/equipe/loja, trilha de auditoria e proteção de dados pessoais.
- Construção incremental, com homologação antes de qualquer substituição do sistema atual.
- Evitar custos recorrentes e serviços pagos sempre que houver alternativa sustentável.

## Mapa funcional desejado

### 1. Painel
- Tarefas e retornos vencidos/para hoje.
- Leads e oportunidades por etapa.
- Propostas por situação.
- Produção e comissões somente quando os dados estiverem conciliados.
- Atalhos para iniciar atendimento, cadastrar cliente e registrar oportunidade.

### 2. Clientes e prospecção
- Cadastro único e deduplicação por identificadores tratados com segurança.
- Telefones, origem do lead, consentimentos e preferências de contato.
- Histórico cronológico de contatos e operações.
- Campanhas, distribuição e responsável pela carteira.

### 3. Produtos e modalidades
Catálogo inicial:
- INSS: aposentados, pensionistas e BPC/LOAS.
- Servidores públicos federais, estaduais e municipais.
- CLT / Crédito do Trabalhador.
- FGTS.
- Crédito por conta de energia.
- Crédito pessoal.
- Bolsa Família.
- Seguros.
- Consórcios.
- Financiamento de veículos.
- Empréstimo com garantia de veículo.
- Outras linhas cadastráveis.

Taxas, elegibilidade, prazos, margens e regras bancárias não devem ser fixados no código. Devem ser parametrizados por parceiro/produto e validados na fonte autorizada.

### 4. Simulações e propostas
- Uma oportunidade pode ter várias simulações e propostas.
- Registro de parceiro/banco, modalidade, valores, condições, validade e responsável.
- Esteira configurável: novo, em análise, pendência, aprovado, formalização, pago, cancelado ou recusado (nomes ajustáveis).
- Linha do tempo, documentos exigidos, pendências e próxima ação.
- Nenhum envio ou operação bancária automática sem autorização explícita e integração homologada.

### 5. Atendimento
- Caixa de entrada unificada como módulo separado, mas ligada à ficha do cliente.
- Integração oficial WhatsApp/Meta quando viável.
- Histórico, responsável, etiquetas, respostas rápidas e transferência para humano.
- Não ativar fila de envio nem conectar número real durante desenvolvimento.

### 6. Agenda e tarefas
- Tarefa sempre ligada, quando aplicável, a cliente e oportunidade/proposta.
- Responsável, prioridade, prazo, status, próxima ação e histórico.
- Retornos e lembretes configuráveis por produto e etapa.

### 7. Financeiro e comissões
- Comissões previstas, recebidas, estornadas e divergências.
- Regras versionadas por parceiro, produto e período.
- Despesas, fluxo de caixa e relatórios.
- Conciliação com extratos/relatórios antes de apresentar valores como realizados.

### 8. Equipe e segurança
- Perfis de administrador, supervisão, agente e financeiro, com permissões explícitas.
- Escopo por loja/equipe e propriedade de registros.
- Auditoria de consulta e alteração de dados sensíveis.
- Nenhum usuário deve enxergar carteiras de outras equipes sem permissão.

### 9. Integrações bancárias e parceiros
Ordem de preferência:
1. API oficial/documentada do banco ou parceiro, com credenciais próprias e autorização formal.
2. Webhooks ou arquivos de retorno oficiais, com validação, idempotência e auditoria.
3. Automação assistida de navegador apenas quando permitida pelo parceiro, com sessão segura e confirmação humana para ações críticas.

Regras obrigatórias:
- Nunca armazenar senhas bancárias em texto puro ou no navegador.
- Não contornar MFA, CAPTCHA, controles antifraude ou termos de uso.
- Não simular uma integração inexistente.
- Separar credenciais por parceiro e ambiente; manter segredos apenas no backend.
- Registrar consentimento/autorização do cliente e finalidade de cada consulta.
- Começar com consulta/atualização de status em ambiente de homologação; escrita/averbação somente após autorização e testes específicos.
- Ter desligamento individual por integração e trilha de auditoria.

## Arquitetura e preservação
- Repositório: bahiacred-emprestimos/bahiacred-financeira.
- Branch de trabalho: work/bahiacred-crm-foundation-2026-12-26.
- Supabase atual permanece como base a ser auditada; não executar migrações, mudanças de RLS ou operações de produção sem aprovação.
- Reaproveitar clientes, agenda e adaptadores existentes depois de mapear a origem dos dados e as permissões.
- Não duplicar cadastros nem migrar dados até validar chaves, conflitos e políticas de acesso.
- Não alterar a publicação atual nem fazer merge/deploy sem aprovação expressa.

## Fases de execução

### Fase 0 — inventário e proteção
- Confirmar branch, arquivos, publicação e dependências.
- Mapear dados, permissões, RLS e pontos de risco.
- Identificar módulos existentes para evitar duplicação.
- Criar ambiente de homologação sem dados reais.

### Fase 1 — fundação operacional
- Navegação unificada e painel coerente.
- Catálogo de produtos/modalidades configurável.
- Ficha única do cliente.
- Oportunidades e esteira de propostas.
- Tarefas e retornos integrados.
- Testes automatizados e revisão de permissões.

### Fase 2 — operação comercial
- Atendimento integrado ao CRM.
- Campanhas e distribuição de leads.
- Documentos e checklists.
- Financeiro e comissões com conciliação.

### Fase 3 — integrações
- WhatsApp oficial.
- Integrações com bancos/parceiros, uma por vez.
- Homologação, auditoria e monitoramento de cada integração.
- Automação de tarefas repetitivas permitidas.

### Fase 4 — substituição gradual de assinaturas
- Medir estabilidade e custos reais.
- Treinar equipe e validar rotinas.
- Migrar módulos apenas quando o equivalente próprio estiver testado.
- Cancelar serviços antigos somente depois de confirmar que não são mais necessários.

## Critério de conclusão
Um módulo só pode ser marcado como pronto quando tiver fluxo completo, validação de dados, permissões testadas, tratamento de erro, auditoria e testes documentados. Interface visual isolada não significa módulo operacional.
