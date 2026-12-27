# Central de Atendimento — Fase inicial

**Branch:** `work/bahiacred-crm-foundation-2026-12-26`  
**Estado:** módulo isolado em homologação; não publicado.

## Entrega inicial
- Caixa de entrada com busca e filtros (todas, minhas, sem responsável, não lidas, em aberto e finalizadas).
- Visualização do histórico por conversa.
- Marcação como lida ao abrir.
- Atribuição pelo administrador/supervisão e opção do agente assumir conversa sem responsável.
- Status: Novo, Em atendimento, Aguardando cliente e Finalizado.
- Envio pela fila `wa_out`, com retorno de estado da fila.
- Mensagens recebidas e enviadas consultadas em `wa_msgs`.
- Indicadores de conversas abertas, não lidas e finalizadas.

## Fonte de dados e limites
A ponte local existente baseada em Baileys grava `wa_chats` e `wa_msgs` e consome `wa_out`. A auditoria confirmou apenas a existência de registros nessas coleções; isso não prova que o processo da ponte esteja ligado ou conectado neste momento. O envio só será efetivo se a ponte estiver ativa e autenticada.

A API oficial WhatsApp Business Platform/Meta Cloud API ainda não está conectada. A tela deixa essa condição explícita; não deve ser apresentada como integração oficial.

## Segurança
Migration `20261227000000_whatsapp_inbox_access.sql` aplicada ao Supabase `tdgftbgxzshogtyhitqw`.
- Admin e supervisão: acesso geral à caixa.
- Agente: conversas sem responsável ou atribuídas ao próprio agente; pode assumir conversa sem responsável.
- Financeiro: sem acesso.
- Mensagens filtradas pela conversa autorizada.
- Fila de saída: usuário autenticado lê apenas os próprios itens e só enfileira mensagens para conversa autorizada.
- Ponte continua usando a credencial server-side existente; nenhuma chave foi adicionada ao frontend.

## Homologação
- Testes automatizados locais: 30 aprovados, 0 falhas.
- Ainda falta teste visual autenticado da Central, envio/recebimento real e validação por sessão de agente.
- Não alterar conversas reais para teste; usar conversa controlada autorizada.
- Não publicar, fazer merge ou desligar Storm/WhatsApp atual antes da homologação.

## Próximas etapas
1. Abrir a Central no navegador autenticado e validar carregamento de conversas.
2. Testar filtros, histórico, atribuição e status com dados autorizados.
3. Testar envio/recebimento em contato de teste, confirmando a ponte.
4. Testar acesso com sessão de agente e confirmar isolamento.
5. Depois disso, avançar para anexos, áudio, etiquetas, respostas rápidas e integração oficial Meta.
