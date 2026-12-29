# Hub de bancos e operação — BahiaCred

## Objetivo
Centralizar no CRM o trabalho diário de correspondente bancário e reduzir a troca de telas e assinaturas. O CRM é a fonte de verdade de clientes, oportunidades, tarefas e acompanhamento. Cada integração bancária é um conector independente, com estado, método e permissões próprios.

## Catálogo inicial de conectores

| Instituição | Método inicial | Estado |
|---|---|---|
| Facta | API | A validar: localizar e revisar o código/API já utilizado |
| iCred | API | A validar: localizar e revisar o código/API já utilizado |
| Banrisul | Acesso por usuário | Estrutura preparada; integração não implementada |
| REP | Acesso por usuário | Estrutura preparada; integração não implementada |
| C6 | Acesso por usuário | Estrutura preparada; integração não implementada |
| Outros | Configurável | Adicionar sem alterar o núcleo do CRM |

## Princípios de implementação
1. Um conector por instituição, sem misturar regras ou credenciais.
2. APIs oficiais/autorizadas primeiro. Automação de navegador somente quando permitida pelo banco e tecnicamente segura.
3. Credenciais e tokens nunca no frontend, repositório, logs ou documentos de cliente. Segredos apenas em backend/secret manager apropriado.
4. Nunca armazenar senhas bancárias em texto, copiar cookies de sessão ou contornar MFA, CAPTCHA ou controles de acesso.
5. Não enviar CPF, documentos, dados bancários ou informações de propostas para serviços externos sem necessidade, base legal e autorização.
6. Cada operação deve ter validação, trilha de auditoria, idempotência quando aplicável e confirmação humana antes de ações financeiras ou irreversíveis.
7. Falha de um banco não pode bloquear o CRM nem os demais conectores.
8. Separar ambiente de teste/homologação de produção. Não usar clientes reais para testes.
9. Mostrar claramente o estado: Planejado, Em análise, Em desenvolvimento, Homologação, Ativo ou Indisponível.
10. Não declarar integração ativa antes de teste autorizado de ponta a ponta.

## Contrato funcional comum
Cada conector deverá expor, quando suportado:
- identificação e estado da conexão;
- consulta de produtos/convênios disponíveis;
- simulação;
- consulta de proposta e andamento;
- envio de proposta/documentos somente após autorização;
- retorno padronizado de erros, protocolos e status;
- registro de auditoria sem segredos nem dados sensíveis desnecessários.

Os recursos efetivos variam por instituição e contrato. O CRM só exibirá ações realmente suportadas pelo conector.

## Arquitetura sugerida
- Interface: Hub de bancos no CRM, com cartões por instituição, método de acesso e estado.
- Camada de domínio: cliente, oportunidade, simulação, proposta, documentos e tarefas.
- Backend: adaptadores isolados por banco; autenticação e segredos somente no servidor.
- Auditoria: usuário responsável, instituição, ação, protocolo, horário, resultado e referência interna.
- Configuração: catálogo de instituições e capacidades sem hardcode de taxas, elegibilidade ou regras comerciais.

## Etapas
1. Inventariar o código existente no repositório e identificar a origem/licença de cada integração.
2. Reaproveitar somente código próprio ou autorizado, revisar dependências, segredos e compatibilidade.
3. Criar a tela Hub de bancos com estados honestos e sem credenciais.
4. Implementar e testar Facta e iCred primeiro, após localizar os conectores e confirmar documentação/credenciais de homologação.
5. Preparar Banrisul, REP e C6 como conectores por usuário, sem automação até confirmar os fluxos autorizados.
6. Integrar resultados à esteira de propostas e tarefas.
7. Homologar com dados fictícios e aprovação antes de qualquer ativação em produção.

## Pendências para liberar integrações
- Localizar os arquivos/códigos atuais de Facta e iCred e confirmar que podem ser reutilizados.
- Obter documentação técnica e ambiente de homologação de cada parceiro.
- Confirmar se “REP” é a denominação exata da instituição/plataforma a integrar.
- Definir quais operações cada contrato/API permite.
- Revisar RLS, escopo por usuário/loja e trilha de auditoria antes de armazenar resultados.

## Limites desta fase
Este documento é especificação. Não cria conexões bancárias, não guarda credenciais, não envia propostas e não altera banco de produção. A publicação e ativação dependem de testes e aprovação explícita.
