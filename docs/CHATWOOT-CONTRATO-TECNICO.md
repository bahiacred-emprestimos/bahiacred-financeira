# Contrato técnico — integração Chatwoot + BahiaCred CRM

**Status:** especificação de implementação; ainda não ativa.
**Escopo:** preparar a integração server-side sem instalar serviços, conectar canais, migrar dados reais ou alterar a aplicação em produção.

## 1. Decisão de arquitetura

- Chatwoot será responsável pela caixa de entrada, conversas, mensagens, atribuições, etiquetas e respostas rápidas.
- BahiaCred CRM/Supabase continuará sendo a fonte de verdade para cadastro de clientes, propostas, contratos, vendas, tarefas e permissões por loja.
- O navegador do CRM nunca receberá o token de API do Chatwoot nem a chave service role do Supabase.
- A integração será implementada em funções server-side (preferencialmente Supabase Edge Functions), somente depois de confirmar o schema real e configurar os segredos no ambiente de homologação.

## 2. Fluxos autorizados para a primeira versão

### CRM → Chatwoot

1. Usuário autenticado abre a ficha de um cliente.
2. O backend verifica sessão, perfil e escopo de loja.
3. O backend procura o contato no Chatwoot por telefone normalizado.
4. Se não existir, cria contato com nome de exibição e telefone.
5. O backend devolve somente o identificador e a URL da conversa/inbox que o usuário tem permissão para abrir.
6. Toda operação é registrada em log sem conteúdo sensível.

### Chatwoot → CRM

1. Chatwoot envia webhook para endpoint HTTPS.
2. Endpoint valida o segredo/assinatura configurado e valida o formato do evento.
3. Evento recebe chave de idempotência; eventos repetidos não criam mensagens ou atividades duplicadas.
4. Backend resolve o contato por identificador externo opaco e telefone normalizado.
5. Backend registra apenas metadados mínimos necessários para relacionar conversa e cliente.
6. Falha de validação retorna erro e não altera dados.

## 3. Dados permitidos e proibidos

**Permitidos inicialmente:** identificador interno opaco do cliente, nome de exibição, telefone de contato, identificador do contato Chatwoot, identificador da conversa, inbox, responsável, status, timestamps e IDs de mensagens.

**Proibidos por padrão:** CPF, RG, fotos/documentos, dados bancários, benefício, margem consignável, matrícula, dados de empregador, valores/condições de propostas, contratos e qualquer segredo de autenticação.

Conteúdo integral de mensagens não será replicado ao CRM na primeira versão. O CRM poderá abrir a conversa no Chatwoot, respeitando autenticação e autorização.

## 4. Contrato de endpoints proposto

Os nomes abaixo são internos e ilustrativos; não criar chamadas no frontend antes de implementar e testar os endpoints.

- `POST /functions/v1/chatwoot-contact`: recebe `customer_id`; autentica usuário; valida loja; retorna `contact_id` e, quando disponível, URL de abertura.
- `POST /functions/v1/chatwoot-webhook`: recebe eventos do Chatwoot; valida segredo; aplica idempotência; persiste vínculo mínimo.
- `GET /functions/v1/chatwoot-health`: verificação operacional sem revelar URLs privadas, tokens, IDs de conta ou dados de clientes.

Toda resposta deve evitar expor credenciais, stack traces, conteúdo de mensagens ou dados pessoais desnecessários.

## 5. Segredos e configuração

Configuração exclusivamente server-side, por ambiente:

- `CHATWOOT_BASE_URL`
- `CHATWOOT_API_TOKEN`
- `CHATWOOT_ACCOUNT_ID`
- `CHATWOOT_WEBHOOK_SECRET`

Esses nomes são placeholders. Não inserir valores em Git, arquivos `.env` versionados, HTML, JavaScript do navegador, logs ou documentação. Não solicitar que o usuário cole segredos no chat. Configurar somente no painel seguro do ambiente quando a instância de teste existir.

## 6. Persistência e idempotência

Antes de criar tabelas ou migrations, inspecionar o schema real e verificar convenções existentes. Proposta lógica mínima:

- vínculo cliente ↔ contato Chatwoot, com unicidade por ambiente/conta e cliente;
- vínculo conversa Chatwoot ↔ cliente, com unicidade por ambiente/conta e conversa;
- registro de eventos processados, com chave única de idempotência, tipo, timestamp e resultado;
- auditoria de ações administrativas sem armazenar tokens nem corpo integral de mensagens.

As tabelas devem ter RLS habilitado e políticas coerentes com o escopo de loja. O webhook não deve aceitar `customer_id` ou `store_id` como autoridade fornecida pelo payload externo; o backend resolve os vínculos usando dados já verificados.

## 7. Requisitos de segurança

- Validar assinatura HMAC conforme o mecanismo suportado pela versão instalada do Chatwoot; não presumir cabeçalho ou algoritmo sem conferir a documentação/versão.
- Comparar assinaturas em tempo constante quando aplicável.
- Validar timestamp e rejeitar payloads malformados ou excessivos.
- Implementar idempotência antes de efeitos persistentes.
- Limitar taxa e tamanho de requisições.
- Aplicar RBAC e escopo de loja em todas as operações iniciadas pelo CRM.
- Não permitir que webhook externo escolha usuário, loja ou permissões.
- Redigir logs para não conter telefone completo, conteúdo de mensagem, tokens ou dados financeiros.
- Usar HTTPS e segredos distintos por ambiente.
- Não conectar o mesmo número a dois sistemas de envio.

## 8. Plano de homologação sem clientes reais

1. Criar ambiente isolado e usar contatos fictícios.
2. Confirmar autenticação e escopo de loja.
3. Testar criação e busca de contato por telefone normalizado.
4. Testar eventos de conversa/mensagem com assinatura válida, inválida e ausente.
5. Reenviar o mesmo evento e confirmar que não há duplicação.
6. Testar tentativa de acessar cliente de outra loja.
7. Confirmar que payloads/logs não contêm CPF, dados bancários, propostas ou tokens.
8. Testar indisponibilidade do Chatwoot, timeout e repetição segura.
9. Somente após aprovação, planejar ativação de canais de teste.

## 9. Bloqueios para implementação executável

- Instância Chatwoot ainda não existe; portanto não há URL, account ID, token ou webhook secret.
- O schema real das tabelas de clientes/lojas precisa ser inspecionado antes de escrever migrations.
- Nenhum canal Meta/WhatsApp deve ser conectado nesta etapa.
- Não executar deploy, migration, merge ou alteração na branch principal sem autorização específica.

## 10. Critério de conclusão desta etapa

A integração só será considerada implementada quando os endpoints estiverem codificados, cobertos por testes, configurados com segredos no ambiente de homologação e validados com dados sintéticos. Este documento, isoladamente, é preparação técnica, não integração ativa.
