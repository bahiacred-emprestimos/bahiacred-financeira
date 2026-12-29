# Dossiê de evidências da contratação — BahiaCred CRM

## Objetivo
Cada proposta da esteira deve possuir uma área própria de documentos e evidências, vinculada de forma inequívoca ao cliente, à proposta, ao banco, ao produto e ao contrato quando houver. A finalidade é manter um histórico organizado e íntegro do atendimento, das informações apresentadas, das autorizações do cliente e da formalização da operação.

O dossiê é um recurso de organização e preservação documental. Não garante, por si só, validade jurídica nem impede questionamentos judiciais. A força probatória depende da autenticidade, contexto, integridade, licitude da coleta e dos demais elementos do caso.

## Abas previstas

1. **Identificação do cliente** — documentos de identificação e comprovantes cadastrais estritamente necessários.
2. **Comprovante de residência** — comprovante e, quando necessário, observação sobre titularidade ou endereço declarado.
3. **Autorização e consentimento** — evidências de autorização para consulta, simulação, tratamento de dados e contratação, conforme a etapa e a exigência aplicável. Registrar o texto/termo apresentado e a versão correspondente, quando houver.
4. **Conversas e atendimento** — capturas de tela e exportações relevantes de conversas, com contexto, data e canal.
5. **Áudios e vídeos** — gravações recebidas ou produzidas licitamente, com identificação de origem, data e contexto. Não presumir que uma gravação isolada substitui formalidades ou consentimentos exigidos.
6. **Proposta e contrato** — proposta, CCB/contrato, resumo das condições, comprovantes de assinatura/aceite e documentos emitidos pelo banco.
7. **Comprovantes e outros** — comprovantes de envio, protocolos, retornos bancários e anexos adicionais classificados.

## Tipos de arquivo
Aceitar, conforme limites definidos no backend: PDF, JPG/JPEG, PNG, WEBP, MP3, M4A, WAV, MP4 e MOV. Validar MIME type real, extensão, tamanho máximo e integridade no servidor. Não confiar apenas no nome ou no tipo declarado pelo navegador.

## Metadados obrigatórios por evidência
- ID único do arquivo/evidência.
- ID da proposta e ID do cliente.
- Categoria e descrição curta.
- Nome original do arquivo e nome interno aleatório.
- MIME type verificado, tamanho e hash criptográfico SHA-256.
- Data/hora de recebimento ou captura, se conhecida, separada da data/hora de upload.
- Data/hora do upload no servidor.
- Usuário autenticado que anexou o arquivo.
- Origem/canal informado (loja, WhatsApp, e-mail, banco, cliente ou outro).
- Observação de contexto, sem alterar o conteúdo original.
- Estado: ativo, substituído, arquivado ou sinalizado.

## Integridade e trilha de auditoria
- Preservar o arquivo original; não sobrescrever silenciosamente nem editar a evidência original.
- Correções devem gerar nova versão/novo registro, mantendo o histórico anterior.
- Registrar eventos de upload, visualização, download, classificação, substituição, arquivamento e exclusão autorizada.
- Guardar timestamp do servidor e identidade do usuário responsável em cada evento.
- Calcular SHA-256 no backend após o recebimento e permitir conferência posterior.
- Exportar dossiê com índice, metadados, cronologia e arquivos originais; incluir hashes no índice.
- Não declarar que um hash prova autoria ou consentimento: ele ajuda a demonstrar que o arquivo não foi alterado desde o cálculo.

## Segurança e LGPD
- Armazenar arquivos em bucket privado do Supabase Storage, nunca em bucket público.
- Acesso por URL assinada de curta duração, gerada após autorização do backend; não persistir URLs públicas.
- Aplicar isolamento por loja/organização e permissões do usuário, validando tanto a proposta quanto o cliente no backend.
- RLS nas tabelas e políticas de Storage coerentes com o modelo real de acesso; não usar apenas o fato de o usuário estar autenticado como autorização.
- Não colocar arquivos, documentos, dados pessoais, tokens ou URLs assinadas no GitHub, logs, localStorage ou telemetria.
- Não permitir acesso direto a objetos de outra loja por manipulação de IDs ou caminhos.
- Limitar formatos e tamanhos; validar conteúdo no servidor e considerar varredura antimalware.
- Definir política de retenção, descarte e bloqueio de exclusão quando houver obrigação legal, regulatória ou litígio.
- Coletar somente dados necessários, informar finalidade e base legal aplicável, restringir acesso e manter registro de operações de tratamento.
- Não gravar chamadas ou conversas sem observar os requisitos legais e informar os envolvidos quando aplicável.

## Experiência na esteira
- A aba **Evidências** deve existir dentro de cada proposta, acessível durante digitação, conferência e acompanhamento.
- Mostrar categorias, quantidade de anexos, data do último registro e pendências documentais.
- Permitir anexar múltiplos arquivos e incluir descrição/contexto.
- Permitir filtrar por categoria e visualizar cronologicamente.
- Exibir claramente quem anexou e quando.
- Mostrar alerta de pendências sem bloquear automaticamente a proposta, salvo regra específica do banco ou decisão operacional.
- Após formalização, manter o dossiê ligado ao contrato e disponível no histórico do cliente conforme permissões.

## Regras operacionais
- Separar evidência de autorização para consulta, autorização de contratação e contrato formalizado: são eventos diferentes.
- Não permitir que o operador marque “cliente autorizou” sem registrar a evidência ou a justificativa e o método de confirmação.
- Não fabricar, reconstruir ou alterar prints, áudios, vídeos, documentos ou datas.
- Se um arquivo for recebido posteriormente, registrar a data real de recebimento quando conhecida e a data de upload separadamente.
- Evidências não substituem a validação do banco, a assinatura exigida, nem a orientação jurídica.

## Implementação por etapas
1. **Interface:** abas e componentes de anexos dentro de cada proposta, com categorias e estados.
2. **Persistência segura:** tabela de metadados, bucket privado e políticas de acesso por loja/usuário.
3. **Auditoria:** eventos append-only, hash SHA-256 no backend e histórico de versões.
4. **Consulta e exportação:** visualização controlada e exportação do dossiê com índice/cronologia.
5. **Testes:** testar isolamento entre lojas, acesso negado a usuários sem permissão, formatos inválidos, arquivos grandes, expiração de URLs e trilha de auditoria.

## Estado atual — etapa implementada
- Bucket privado `dossie-evidencias`, limite de 25 MB e tipos de arquivo permitidos configurados.
- Tabela `proposal_evidence` com metadados, SHA-256, vínculo à proposta/cliente/agente e política RLS.
- Tabela `proposal_evidence_events` para registrar anexação e abertura de evidências.
- Políticas de Storage para acesso por função e escopo do agente; sem acesso público e sem política de exclusão.
- Central de Atendimento com ação **Gerar PDF e anexar**, seleção explícita do cliente quando a conversa ainda não está vinculada e seleção da operação correspondente.
- Página **Dossiê de evidências** para consultar operações e abrir PDFs por URL assinada de curta duração.

### Limitações ainda identificadas
- O PDF de conversa é gerado a partir das mensagens textuais atualmente disponíveis no CRM; anexos de mídia originais não são incorporados automaticamente.
- A data/hora e o nome do remetente são preservados quando existem na origem; não são reconstruídos quando faltam.
- A trilha registra anexação, visualização e solicitação de download. A gestão de retenção e descarte ainda precisa de evolução.
- Operações antigas sem `clienteId` podem ser localizadas por correspondência exata de CPF. O vínculo é gravado somente após seleção explícita da operação e validação de CPF no backend do CRM; operações sem CPF correspondente ou sem agente responsável continuam bloqueadas.
- A pré-visualização Vercel ainda não foi publicada porque a conta conectada não tem permissão para criar o projeto de preview.

Não utilizar o dossiê como garantia isolada de validade jurídica.
