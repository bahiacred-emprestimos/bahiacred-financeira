# Integração Crefaz — BahiaCred

## Estado desta entrega
Esta branch adiciona a entrada visual do módulo Crefaz ao app, sem alterar a branch `main` nem publicar em produção. A tela informa corretamente que a integração ainda não está ativa.

## Arquitetura obrigatória
- O login BahiaCred continua sendo o único login dos colaboradores.
- Um serviço Node.js persistente, hospedado em VPS, mantém um único contexto de navegador Playwright para a conta Crefaz.
- A tela do navegador central precisa ser transmitida aos colaboradores por uma solução de browser streaming/remoting com autenticação individual. Um simples iframe do portal não é suficiente e pode ser bloqueado por políticas anti-iframe/CSP.
- As ações que não puderem ocorrer em paralelo devem passar por uma fila global/mutex. A sessão central não pode ser compartilhada por múltiplas instâncias concorrentes do Chromium.
- O backend valida o JWT Supabase de cada colaborador e consulta o perfil ativo antes de permitir o acesso. Ações e operador devem ser auditados.
- Credenciais Crefaz, cookies, tokens e chave de criptografia ficam exclusivamente no servidor, em segredo criptografado. Nunca no frontend, GitHub, localStorage ou banco público.
- Não utilizar Supabase Edge Functions para manter Chromium persistente: Edge Functions não são um host de navegador persistente.

## Bloqueios antes de ativar
1. Contratar/configurar VPS (nenhum servidor foi provisionado nesta entrega).
2. Escolher e configurar um componente de streaming de navegador seguro (por exemplo, uma solução baseada em noVNC/Guacamole ou produto equivalente), com autenticação por usuário e isolamento de sessão.
3. Confirmar que o uso automatizado/compartilhado é permitido pela Crefaz e validar CAPTCHA, MFA, limites de sessão e expiração.
4. Fazer teste real com a conta autorizada do correspondente. Não assumir que o limite de uma tela pode ser contornado: a integração deve respeitar as regras do portal.
5. Só depois habilitar a operação. Até lá, a tela do módulo permanece apenas informativa.

## Escala para mais de cinco colaboradores
O número de usuários autenticados na BahiaCred pode ser maior que cinco. Isso não significa cinco operações simultâneas no portal. Se a Crefaz mantém uma única sessão, todos os operadores usam o mesmo navegador central; operações incompatíveis precisam ser serializadas e o acesso à tela deve ser coordenado. A capacidade real depende do streaming, do servidor e das regras do portal, e precisa ser medida em teste.

## Como continuar
- Implantar o serviço de navegador/streaming na VPS.
- Criar endpoints protegidos para status, aquisição/liberação de uso e auditoria.
- Ligar a tela da BahiaCred ao serviço via HTTPS e WebSocket seguro.
- Testar primeiro com o administrador, depois com dois operadores, e só então com cinco ou mais.
