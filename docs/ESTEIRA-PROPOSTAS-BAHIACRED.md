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
