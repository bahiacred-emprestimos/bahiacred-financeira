> **Status:** esta especificação anterior foi substituída, para a etapa de digitação, pelo módulo independente `digitacao-v3.html` e pela especificação `docs/ESPECIFICACAO-DIGITACAO-V3.md`. O conteúdo abaixo permanece como histórico de decisões gerais da esteira e de pós-venda; não deve ser usado como roteiro de implementação da nova tela de digitação.

# Esteira de propostas — BahiaCred

## Objetivo
Construir uma esteira própria para atendimento, simulação, digitação, acompanhamento e formalização de propostas. A experiência visual deve ter identidade BahiaCred: azul-marinho, branco e laranja, aparência profissional, navegação simples e responsiva.

A referência de experiência é a organização visual/operacional de plataformas como New Corban. Não copiar código, marca, telas proprietárias ou fluxos protegidos. A implementação deve usar código próprio da BahiaCred e integrações autorizadas.

## Fluxo principal
1. **Cliente** — localizar ou cadastrar pelo CPF; reaproveitar cadastro existente; sinalizar dados incompletos.
2. **Produto** — selecionar FGTS, CLT, INSS e demais linhas habilitadas.
3. **Banco** — mostrar somente bancos habilitados para o produto/operação e informar o tipo de conexão (API, usuário/senha, manual ou indisponível).
4. **Simulação** — enviar os parâmetros necessários ao conector; exibir ofertas retornadas sem inventar condições.
5. **Escolha da oferta** — selecionar a oferta; preservar identificadores e payloads exigidos para a digitação.
6. **Cadastro complementar** — formulário dinâmico por banco + produto + operação; pré-preencher dados já existentes; pedir somente campos ausentes.
7. **Conferência** — resumo completo e validação de obrigatórios, formatos e consistência.
8. **Autorização** — exigir confirmação humana antes de transmitir proposta real.
9. **Digitação** — enviar ao conector autorizado; impedir envio duplicado; registrar protocolo/ADE, banco, data e retorno.
10. **Acompanhamento** — status padronizados, pendências, histórico e próxima ação.
11. **Formalização** — guardar link/documentos e acompanhar assinatura sem expor credenciais.
12. **Pós-venda** — acompanhar liberação do crédito, confirmar recebimento com o cliente, registrar satisfação, tratar pendências e organizar novos contatos.
13. **Relacionamento e fidelização** — lembretes de acompanhamento, oportunidades futuras elegíveis, indicação de novos clientes e histórico de relacionamento, sempre respeitando consentimento e regras aplicáveis.

## Regras confirmadas no adaptador Storm (levantamento de campos)
Os requisitos abaixo foram consultados em modo de preparação de digitação. Não foi enviada nenhuma proposta.

### Facta Financeira — FGTS
Campos informados pelo adaptador: CPF, quantidade de parcelas, código da tabela, valor do contrato, ID da simulação, taxa, salário, nome, nascimento, RG, órgão/UF/data de emissão, nome do pai e da mãe, endereço completo, celular, sexo, naturalidade/UF e dados de pagamento.
Pagamento pode depender do tipo de conta ou PIX; campos condicionais de conta incluem banco FEBRABAN, agência, conta e dígito. A tela deve exibir apenas o grupo correspondente à forma de pagamento escolhida.

### Facta Financeira — CLT
Campos informados: CPF, quantidade de parcelas, código da tabela, valor do contrato, valor da parcela, matrícula, salário, dados pessoais/documentais, filiação, endereço, telefone, naturalidade e dados de pagamento. Aplicar os mesmos campos condicionais de conta/PIX conforme retorno do adaptador.

### Facta Financeira — INSS
Campos informados: CPF, operação, matrícula/benefício, dados pessoais, RG, filiação, endereço, contato, dados bancários, código da tabela e objeto da oferta. A operação deve permanecer idêntica à selecionada na simulação:
- 1: margem livre
- 2: refinanciamento puro
- 16: empréstimo complementar
- 18: portabilidade + refinanciamento
- 50: margem livre entrantes (quando habilitada)
Não assumir que toda operação está disponível para todo banco. A operação 17 (portabilidade pura) aparece nas regras gerais do adaptador, mas não deve ser habilitada para Facta sem validação específica.

### iCred Financeira — FGTS
Campos informados: CPF, ID de simulação, nome, nascimento, RG, nome da mãe, e-mail, celular, estado civil, endereço e PIX. A iCred FGTS exige PIX e não aceita conta bancária. Tipos de chave aceitos pelo retorno consultado: CPF, celular, chave aleatória e e-mail.

### iCred Financeira — INSS
Campos informados: CPF, ID da simulação, quantidade de parcelas, valor do contrato, dados pessoais, endereço, contato, forma de pagamento e objeto da oferta. Para PIX, exigir tipo e chave; para crédito em conta, exigir código FEBRABAN, agência, conta e dígito. O payload da oferta precisa preservar os identificadores opportunity_uuid e simulation_uuid; settleAmount somente quando aplicável à portabilidade + refinanciamento.

### iCred Financeira — CLT
A consulta do adaptador Storm retornou que a operação de preparação de digitação não está disponível para iCred CLT. Não criar campos presumidos. Marcar como "requisitos não confirmados" até obter documentação/API específica.

## Bancos no catálogo da operação
- Facta Financeira — API (credenciais e escopo técnico ainda precisam ser validados)
- iCred Financeira — API (credenciais e escopo técnico ainda precisam ser validados)
- C6 Bank — acesso por usuário/senha; requisitos por produto precisam ser confirmados
- Banco Mercantil — acesso por usuário/senha; requisitos por produto precisam ser confirmados
- Banrisul — acesso por usuário/senha; requisitos por produto precisam ser confirmados
- Happy Consig — acesso por usuário/senha; requisitos por produto precisam ser confirmados

A existência do banco no catálogo Storm não comprova que a integração/API esteja pronta. Não armazenar usuário, senha, token ou certificado no frontend, no Git ou em mensagens.

## Regras de segurança e integridade
- Nunca inventar dados pessoais, bancários, identificadores de simulação ou campos de oferta.
- Reaproveitar dados já cadastrados e solicitar apenas o que estiver ausente.
- Validar CPF, CEP, telefone, datas, valores e campos condicionais.
- Preservar a operação e o payload exatos da oferta simulada.
- Não transmitir proposta real sem conferência e autorização explícita do operador.
- Bloquear duplicidade e manter trilha de auditoria das tentativas e respostas.
- Segredos somente em backend/secret manager; nunca em HTML/JS público.
- Sem automação que burle MFA, CAPTCHA ou controles de acesso.
- Integrações não confirmadas devem aparecer como "em análise técnica", nunca como conectadas.

## Pós-venda inteligente e oportunidades de venda adicional

O pós-venda deve funcionar como uma camada contínua da esteira, alimentada pelos contratos e pelas regras vigentes de cada instituição — não como uma etapa manual isolada.

### Acompanhamento de parcelas
- Registrar contrato, banco, produto/modalidade, data de averbação/liberação, quantidade de parcelas, vencimentos e situação.
- Manter histórico de parcelas efetivamente pagas quando houver fonte confiável (retorno de API, arquivo/consulta autorizada ou atualização validada pelo operador).
- Não presumir pagamento apenas porque a parcela venceu. Distinguir: prevista, vencida, paga confirmada, em atraso, informação indisponível.
- Calcular quantas parcelas pagas estão confirmadas e projetar quando o cliente se aproximará de marcos comerciais, como 10, 11 e 12 parcelas, sem tratar esses marcos como regra universal.

### Motor de regras por banco e produto
Cada instituição terá uma ficha de regras versionada, com:
- banco e produto/modalidade;
- operação elegível (ex.: refinanciamento, portabilidade, complementar ou nova contratação);
- quantidade mínima de parcelas pagas, quando exigida;
- critérios adicionais (prazo decorrido, saldo devedor, margem, idade, convênio, situação do benefício/contrato e demais condições);
- fonte oficial/documentada da regra;
- data de vigência, data da última validação e responsável pela validação;
- nível de confiança: confirmado pelo banco, confirmado por documentação/API, ou pendente de validação.

O motor deve consultar as regras específicas do banco e da modalidade antes de gerar uma oportunidade. Não aplicar automaticamente a regra de 12 parcelas a todos os bancos. Se a regra estiver ausente, vencida ou sem fonte verificável, exibir "regra não confirmada" e encaminhar para conferência manual.

### Alertas e tarefas dentro do CRM
- Gerar alerta antecipado quando o contrato estiver próximo de cumprir um critério confirmado (por exemplo, faltando uma ou duas parcelas para o marco aplicável).
- Gerar alerta quando o marco for atingido e houver indicação de elegibilidade segundo as regras cadastradas.
- Exibir no painel/esteira: cliente, contrato, banco, parcelas pagas confirmadas, marco, data estimada/confirmada, operação potencial e motivo do alerta.
- Criar tarefa de contato com o cliente e permitir registrar resultado, retorno agendado e venda adicional.
- Evitar alertas repetidos: um alerta por marco/regra/contrato, com reabertura controlada se houver mudança relevante.
- O texto do alerta deve deixar claro que se trata de uma oportunidade para análise, não de aprovação ou garantia de crédito.

### Limites e segurança
- Nenhuma venda, simulação ou proposta deve ser iniciada automaticamente sem ação do operador.
- Não afirmar elegibilidade final sem consulta atualizada ao banco e validação de margem, saldo, convênio e demais critérios.
- Guardar histórico das versões de regras para explicar por que um alerta foi gerado.
- Permitir ao administrador atualizar ou desativar regras quando o banco alterar seus critérios.
- Priorizar integrações oficiais; sem API, permitir importação/atualização controlada de dados e conferência manual, sem burlar autenticação ou controles bancários.

## Relacionamento: aniversários e mensagens

O CRM também deve manter uma agenda inteligente de aniversários para fortalecer o relacionamento com a carteira.

### Visões e alertas
- Exibir uma lista de **aniversariantes do dia** na página inicial/painel e na agenda de relacionamento.
- Disponibilizar a visão de **aniversariantes do mês**, com busca e filtros por responsável, loja e situação do contato.
- Gerar lembrete diário para a equipe, destacando os clientes que fazem aniversário naquele dia.
- Permitir abrir o cadastro do cliente diretamente pelo lembrete e registrar que a mensagem foi enviada, por quem e quando.
- Evitar lembretes duplicados no mesmo dia; manter histórico anual de contatos de aniversário.
- Se a data de nascimento estiver ausente ou incompleta, não estimar: sinalizar cadastro pendente.

### Implementação inicial no CRM
- O painel geral possui visões de aniversariantes do dia e do mês.
- O cadastro de clientes aceita data de nascimento no campo dataNascimento e consulta também os campos legados nasc/nascimento/data_nascimento para compatibilidade.
- O atalho abre o WhatsApp com uma mensagem personalizada preenchida; o operador revisa e confirma o envio.
- O registro persistente de mensagem enviada e a integração automatizada com canal oficial permanecem etapas futuras, dependentes da validação de permissões e do conector de mensagens.

### Mensagem de aniversário
- Disponibilizar mensagem pronta, acolhedora e personalizável, usando o primeiro nome do cliente quando disponível.
- Permitir editar a mensagem antes do envio e registrar o resultado do contato.
- Preparar o envio pelo canal disponível (por exemplo, WhatsApp), mas exigir ação/confirmação do operador antes de enviar. Não disparar mensagens automaticamente sem autorização.
- Respeitar consentimento, preferências de contato, opt-out e regras aplicáveis de proteção de dados; não enviar para contato inválido ou cliente que pediu para não receber mensagens.
- O objetivo é relacionamento e cuidado com o cliente, sem transformar a mensagem de aniversário em oferta comercial automática.

## Auditoria de dados para integração do pós-venda
Levantamento somente de estrutura e contagens no Supabase, sem alterar registros:
- A base atual do CRM utiliza a coleção `public.docs` em JSONB, incluindo `clients`, `vendas` e `crm_tasks`.
- Os cadastros existentes guardam a data de nascimento no campo legado `nasc` (formato ISO); o painel de aniversários foi ajustado para ler esse campo e o cadastro novo utiliza `dataNascimento`.
- Os registros de `vendas` têm banco, produto, status e alguns campos de prazo/primeiro vencimento, mas a maior parte não tem prazo e não há histórico estruturado de parcelas efetivamente pagas.
- A estrutura `novo.propostas` existe, mas a consulta de contagem retornou zero registros no levantamento.
- Portanto, a tela de pós-venda foi criada inicialmente em modo demonstração. Não se deve transformar vencimento presumido em parcela paga nem apresentar contratos antigos como elegíveis.
- Antes de ligar a tela aos dados reais, definir como os contratos serão identificados e como as parcelas pagas serão confirmadas (API/documento bancário/importação validada), além de revisar RLS e escopo por loja/agente.

## Direção de interface
- Cabeçalho com marca BahiaCred, navegação lateral e indicador da etapa atual.
- Resumo persistente do cliente e da oferta selecionada.
- Formulário em seções curtas, com campos agrupados e validação junto ao campo.
- Indicador claro de dados completos, pendentes e não aplicáveis.
- Tela final de conferência antes de qualquer transmissão.
- Histórico cronológico e status legíveis: rascunho, aguardando dados, pronto para conferência, aguardando autorização, enviado, em análise, pendente, aprovado, recusado e formalização.
- Layout responsivo, acessível e com boa leitura; evitar excesso de informação numa única tela.

## Próximas etapas técnicas
1. Auditar os conectores e código próprio já existentes no repositório.
2. Modelar o cadastro de cliente, proposta, oferta, payload de digitação, protocolo e eventos.
3. Criar a tela de esteira em branch de desenvolvimento, sem mexer em produção.
4. Implementar primeiro um modo demonstração/mock sem transmissão real.
5. Validar cada banco/produto com documentação e ambiente autorizado antes de habilitar envio.
