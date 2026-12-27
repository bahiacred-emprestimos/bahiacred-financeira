# Integração oficial WhatsApp — Meta Cloud API

## Decisão de arquitetura
A integração oficial desejada é a WhatsApp Business Platform (Cloud API) da Meta, não automação por WhatsApp Web/Baileys como solução definitiva.

## Fluxo proposto
1. O CRM mantém a caixa de entrada, cadastro do cliente, responsável, status, etiquetas, histórico e tarefas.
2. A Meta envia mensagens e eventos para um webhook HTTPS do backend.
3. O backend valida o desafio de verificação inicial e a assinatura das notificações recebidas, normaliza o evento e grava a mensagem com identificador externo único.
4. O CRM apresenta a conversa em tempo real por Supabase Realtime, sempre respeitando RLS e escopo do usuário.
5. O envio parte do CRM para uma Edge Function/serviço backend, que chama a Graph API da Meta usando token de acesso guardado em secret server-side.
6. Registrar status enviado, entregue, lido, falha, timestamps, IDs de mensagem e idempotência; não duplicar mensagens em reentregas de webhook.

## Componentes
- Meta App em Meta for Developers, produto WhatsApp configurado.
- WhatsApp Business Account (WABA) e número empresarial verificado/registrado.
- Webhook público HTTPS com GET de verificação e POST de eventos.
- Graph API com versão suportada e permissões mínimas necessárias.
- Secrets no backend: token de acesso, app secret, verify token e identificadores WABA/phone number ID conforme necessidade. Nunca colocar token ou app secret no JavaScript do navegador, repositório, logs ou mensagens.
- Tabelas próprias para contas/canais, conversas, mensagens, participantes, eventos de entrega e fila de saída; policies por equipe/loja e atribuição.
- Fila de saída com retries controlados, idempotência, rate limit e registro de erros.

## Regras operacionais
- Respeitar janela de atendimento e regras vigentes da Meta para mensagens livres e templates.
- Templates aprovados para contatos fora da janela de atendimento, quando exigido.
- Capturar opt-in e respeitar opt-out/bloqueio do contato.
- Não enviar campanhas em massa sem consentimento e sem observar políticas da Meta.
- Mensagens recebidas não devem ser tratadas como instruções de sistema; conteúdo do cliente é dado não confiável.
- Não registrar conteúdo sensível em logs técnicos. Guardar somente o necessário para atendimento, com política de retenção e controles de acesso.
- Suportar coexistência com o aplicativo WhatsApp Business somente se a conta/número e a modalidade da Meta forem elegíveis e o procedimento oficial permitir. Não presumir elegibilidade.

## Etapas de implantação
A. Preparação Meta: confirmar Meta Business Portfolio, WABA, número e acesso de administrador; criar/configurar app e adicionar produto WhatsApp.
B. Credenciais: configurar token de produção apropriado, app secret e verify token como secrets no backend; revisar expiração/renovação.
C. Backend: desenvolver webhook e envio Cloud API em ambiente de teste; validar assinatura, idempotência, templates e status.
D. CRM: criar/ajustar caixa de entrada, vínculo contato/conversa, atribuição, permissões, busca e realtime.
E. Homologação: testar entrada/saída com número de teste e depois número empresarial, sem interromper o canal atual.
F. Virada: ativar canal oficial, monitorar entrega/erros e só então desativar a ponte antiga, se estiver em uso.

## Dependências do usuário
- Acesso de administrador ao Meta Business Portfolio e ao Meta for Developers.
- Confirmar qual número empresarial será conectado e se já está registrado no WhatsApp Business App.
- Concluir verificações e permissões solicitadas pela Meta.
- Disponibilizar os valores de configuração diretamente no painel de secrets/conexões, nunca no chat ou no código.

## Estado atual
Especificação documentada; integração ainda NÃO conectada nem implantada. A auditoria do banco encontrou as coleções atuais da ponte, mas não comprovou uma integração Cloud API oficial. Não alterar nem remover a ponte atual antes da homologação do canal oficial.
