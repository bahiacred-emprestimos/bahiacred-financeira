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

## Atualização da avaliação — 28/12/2026

### Requisitos oficiais revisados

A documentação oficial de implantação consultada em 28/12/2026 indica Chatwoot v4.20.3 (lançada em 02/12/2026) e recomenda para produção:
- 4 ou mais núcleos de CPU;
- 8 GB de RAM como mínimo e 16 GB recomendados;
- 60 GB SSD;
- PostgreSQL 16 com pgvector;
- Redis 7 ou superior;
- Ubuntu 24.04 LTS ou equivalente.

A página de planos confirma Community Edition a US$ 0 por agente/mês, mas isso não inclui hospedagem, domínio, e-mail transacional, backups ou custos de infraestrutura.

### Decisão operacional sem cartão

- Não abrir cadastro em provedor que exija cartão enquanto o usuário não tiver um meio de pagamento adequado.
- Não assumir que Oracle Always Free será aprovado para conta individual brasileira nem que haverá capacidade de VM.
- Não usar Render Free como hospedagem de produção para uma caixa de entrada, por suspensão por inatividade e falta de armazenamento persistente adequado.
- Próximo caminho sem custo imediato: preparar e validar integração em ambiente local isolado quando um computador autorizado estiver ligado e disponível; isso serve para homologação, não para atendimento 24/7.
- O último inventário remoto de 28/12/2026 mostrou os dois computadores registrados offline. Nenhuma instalação foi iniciada.
- Enquanto não houver hospedagem persistente, manter Storm e canais atuais ativos. Não conectar o WhatsApp principal, não migrar conversas e não habilitar envio por Baileys.

### Próxima execução

1. Quando o laptop/desktop estiver online, verificar Docker Desktop/WSL2 e recursos disponíveis sem instalar nada automaticamente.
2. Se compatível, preparar ambiente local de teste com Chatwoot CE, PostgreSQL e Redis, sem dados reais e sem canal de produção.
3. Em paralelo, implementar apenas o desenho da integração server-side em branch de trabalho, usando dados sintéticos e sem segredos no frontend.
4. Só depois avaliar hospedagem persistente e migração.

### Fontes oficiais atualizadas

- https://www.chatwoot.com/deploy
- https://www.chatwoot.com/pricing/self-hosted-plans
- https://developers.chatwoot.com/self-hosted/deployment/architecture
- https://www.chatwoot.com/features/channels
