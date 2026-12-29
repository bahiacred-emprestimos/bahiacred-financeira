# Plano de integração Chatwoot + BahiaCred CRM

**Status:** avaliação técnica inicial; sem implantação, sem alteração de produção e sem conexão de canais.

## Objetivo

Usar o Chatwoot Community Edition como central omnichannel de conversas e manter o BahiaCred CRM como sistema de cadastro, operação comercial, propostas, tarefas e acompanhamento.

## Estado atual confirmado no repositório

- A branch de trabalho já contém uma Central de Atendimento própria (atendimento-v2.html e js/atendimento-v2.js).
- Essa central lê wa_chats e wa_msgs e enfileira saídas em wa_out.
- A ponte WhatsApp existente usa Baileys (conexão não oficial via sessão vinculada).
- A documentação do módulo informa que a API oficial da Meta ainda não está conectada.
- A busca no repositório não encontrou integração Chatwoot existente.
- O repositório descreve GitHub Pages como hospedagem do site; isso não executa a stack Rails/Redis/PostgreSQL do Chatwoot.

## Arquitetura proposta

1. **Chatwoot Community Edition:** caixa de entrada, canais, conversas, atribuições, etiquetas, respostas rápidas e histórico de atendimento.
2. **BahiaCred CRM:** fonte de verdade para clientes, propostas, vendas, tarefas, responsáveis e dados operacionais.
3. **Camada de integração server-side:** serviço/Edge Function com credenciais guardadas em segredo, nunca no navegador.
4. **Webhooks Chatwoot → integração:** receber eventos de contato, conversa e mensagem; validar assinatura HMAC, registrar idempotência e relacionar contato/conversa ao cliente.
5. **CRM → Chatwoot:** criar/atualizar contato e atributos comerciais permitidos via API; abrir a conversa correspondente a partir da ficha do cliente.
6. **Experiência no CRM:** botão “Abrir atendimento” e painel de contexto do cliente; evitar duplicar a caixa de entrada enquanto o Chatwoot já fornece a interface completa.

## Regras de segurança e dados

- Não enviar CPF, documentos, dados bancários, margem consignável ou detalhes de propostas ao Chatwoot por padrão.
- Usar telefone normalizado e um identificador interno opaco para relacionar registros.
- Guardar tokens/API keys apenas no servidor ou em Supabase Vault/Secrets.
- Validar assinatura dos webhooks e impedir reprocessamento duplicado.
- Aplicar autorização por função/loja no CRM; não confiar apenas em permissões de agente do Chatwoot.
- Definir política de retenção, acesso e exclusão de conversas antes de migrar dados reais.
- Não manter duas pontes enviando pelo mesmo número. A migração do número deve ser planejada e homologada.

## Hospedagem — avaliação inicial

- **GitHub Pages:** não serve para hospedar Chatwoot; é apenas estático.
- **Render Free:** inadequado para produção: serviços dormem após inatividade, não têm disco persistente no plano gratuito e o Postgres gratuito expira.
- **Oracle Cloud Always Free:** candidato apenas após confirmação de elegibilidade. A FAQ oficial atual informa que o Free Trial de US$ 300 não está disponível para contas individuais no Brasil e orienta procurar Oracle Sales/Cloud Support para adesão ao Free Tier. Não presumir que o cadastro self-service será aprovado. Recursos Always Free têm limites, capacidade variável e podem sofrer recuperação por inatividade; não tratar como SLA de produção.
- O Chatwoot exige uma stack persistente (web, workers, PostgreSQL e Redis). A documentação atual recomenda dimensionamento de produção superior ao de um serviço web gratuito básico.

## Canais

- **WhatsApp:** Community Edition auto-hospedada inclui caixa de entrada WhatsApp via WhatsApp Cloud API. A conexão oficial exige configuração de app Meta, IDs, token e webhook. Não usar Baileys/QR como substituto.
- **Instagram/Facebook:** exigem configuração de app Meta, ativos empresariais, permissões e webhooks; validar aprovação e elegibilidade antes de prometer ativação.
- **Chat do site:** pode ser adicionado pelo widget do Chatwoot após a instalação.

## Etapas de execução

1. Confirmar se já existe conta OCI e verificar se há recursos Always Free elegíveis.
2. Preparar uma instância de teste isolada, com limites de orçamento e alertas; não provisionar recursos pagos.
3. Instalar Chatwoot Community Edition e validar HTTPS, SMTP, backups, atualizações e recuperação.
4. Configurar primeiro um inbox de teste, sem número/canal de produção.
5. Implementar integração server-side com webhook assinado e API, sem expor tokens no frontend.
6. Validar vínculo de contato e conversa ao cadastro de teste no CRM.
7. Homologar usuários/perfis, logs, retenção, anexos e fluxo de atendimento.
8. Só então planejar migração do WhatsApp e ativação de Instagram/Facebook. Manter Storm e canais atuais até aprovação final.

## Bloqueios atuais

- Computadores registrados no Desktop Commander estão offline; não foi possível executar instalação local.
- Não há conta/VM Oracle provisionada. Para usuário individual no Brasil, confirmar com Oracle Sales/Cloud Support o caminho de adesão ao Free Tier antes de iniciar cadastro; a promoção de teste de US$ 300 não está disponível para contas individuais brasileiras.
- Não foram fornecidos nem configurados acessos Meta/Chatwoot.
- Nenhum canal foi conectado e nenhum dado de cliente foi migrado.

## Fontes oficiais consultadas

- https://www.chatwoot.com/open-source
- https://www.chatwoot.com/deploy
- https://developers.chatwoot.com/api-reference/webhooks/add-a-webhook
- https://developers.chatwoot.com/self-hosted/deployment/architecture
- https://docs.oracle.com/pt-br/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm
- https://render.com/docs/free