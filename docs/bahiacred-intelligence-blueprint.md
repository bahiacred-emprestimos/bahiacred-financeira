# BahiaCred Intelligence — Plano de Fundação

**Status:** planejamento inicial / diagnóstico  
**Data:** 2026-11-29  
**Repositório:** `bahiacred-emprestimos/bahiacred-financeira`  
**Branch de trabalho:** `work/bahiacred-intelligence-2026-11-29`

## 1. Objetivo

Evoluir a aplicação existente da BahiaCred para uma plataforma própria de inteligência e operações financeiras, preservando o sistema atual e mantendo o Storm como CRM/canal oficial de atendimento.

A plataforma deve ser preparada para múltiplas instituições, produtos, usuários e, futuramente, múltiplas lojas/empresas. A primeira implantação será exclusivamente para a BahiaCred.

## 2. Escopo inicial de produtos

### Crefaz
- Crédito pessoal com cobrança/pagamento vinculado à conta de energia.
- Mapear elegibilidade, concessionárias atendidas, campos, simulação, documentos, transmissão e acompanhamento no portal do correspondente.
- Portal informado: https://crefazon.com.br/login

### Crefisa
- Crédito pessoal para aposentados e pensionistas do INSS, conforme produto e regras vigentes.
- Crédito pessoal para servidores efetivos e aposentados do serviço público, conforme convênios e regras vigentes.
- Modalidade específica para beneficiários do Bolsa Família: **exclusiva da Crefisa**, com fluxo e critérios próprios. Não encaminhar essa modalidade a outras instituições.
- Não presumir elegibilidade ou disponibilidade sem validação no portal e nas regras oficiais.

### Banco Mercantil
- Produtos para aposentados e pensionistas do INSS.
- Público BPC/LOAS deve ter elegibilidade e produto verificados separadamente antes de ser habilitado.
- Não tratar BPC/LOAS automaticamente como aposentadoria ou pensão.

## 3. Princípios de arquitetura

1. **Preservar produção:** não alterar `main`, o sistema publicado ou o Storm durante o diagnóstico e a construção inicial.
2. **Mudanças isoladas:** desenvolver nesta branch e validar antes de qualquer publicação.
3. **Sem CRM duplicado:** Storm permanece responsável pelas conversas e pelo histórico de atendimento; a BahiaCred mantém dados e histórico operacional das propostas, referenciando a conversa de origem.
4. **Integrações desacopladas:** cada instituição terá seu próprio adaptador, regras, estados e validações. Não misturar critérios entre bancos.
5. **Automação responsável:** respeitar termos dos portais, autorização do cliente, MFA, CAPTCHA, assinatura e etapas que exijam ação humana. Não contornar controles.
6. **Segurança:** credenciais bancárias fora do GitHub e do frontend; usar cofre/segredos no backend. Dados de clientes minimizados, acesso por função e isolamento por empresa.
7. **Resiliência:** fila persistente, idempotência, logs sem dados sensíveis e conferência de status antes de repetir uma transmissão incerta.
8. **Custo controlado:** priorizar recursos já contratados e ferramentas gratuitas; nenhuma contratação de API da Storm, servidor, plano ou serviço pago sem orçamento e autorização.

## 4. Papéis das ferramentas

- **ChatGPT:** coordenação técnica, análise, documentação, revisão e alterações versionadas no GitHub quando os conectores permitirem.
- **Claude Desktop:** apoio na execução local e navegação assistida em portais, quando conectado ao ambiente.
- **Playwright:** automação de navegador para fluxos permitidos, com intervenção humana quando exigida.
- **GitHub:** fonte versionada do código e documentação.
- **Supabase:** autenticação, banco de dados e armazenamento, sujeito a auditoria de segurança e limites do plano existente.
- **Storm:** CRM e atendimento oficial; integração futura somente por mecanismo autorizado e tecnicamente disponível.

As APIs de modelos (Anthropic/OpenAI) são integrações distintas dos aplicativos Desktop e podem gerar cobrança por uso. Não presumir que o uso de Desktop forneça API gratuita.

## 5. Diagnóstico inicial do repositório

- Aplicação atual concentrada em `app.html`, com aproximadamente 942 KB.
- `index.html` é a tela de entrada.
- `js/config.js` contém URL e chave publicável do Supabase; nenhuma chave secreta deve ser versionada.
- `js/db-adapter.js` implementa adaptador para a tabela `public.docs` e autenticação Supabase.
- `js/gate.js` controla sessão, perfil e acesso ao app.
- Há diretório `docs/` com scripts SQL legados e diretório `whatsapp-bridge/`.
- A ponte `whatsapp-bridge` documentada usa Baileys/QR e não é integração oficial da Meta. Não ativar nem substituir o Storm por ela.
- Há branches existentes `main` e `feature/bahiacred-intelligence-foundation`. Esta branch de trabalho foi criada a partir de `main` para manter as mudanças isoladas.

## 6. Etapas de execução

### Etapa A — Fundação e auditoria
- Confirmar estrutura, dependências, pontos de entrada e forma de publicação.
- Revisar autenticação, RLS, Storage e permissões do Supabase sem consultar dados pessoais de clientes.
- Definir ambientes de desenvolvimento e produção.
- Não aplicar migrations nem alterar dados de produção nesta etapa.

### Etapa B — Mapeamento operacional
Para cada banco/produto, registrar:
- portal e método de acesso;
- autenticação e eventuais fatores adicionais;
- critérios de elegibilidade e convênios;
- telas, campos, validações e mensagens;
- regras e resultados de simulação;
- documentos e consentimentos;
- transmissão, protocolo, status, pendências e cancelamento;
- ações automatizáveis e pontos de aprovação humana.

Ordem: Crefaz, Crefisa, Mercantil. Mapear Bolsa Família como produto exclusivo Crefisa.

### Etapa C — Modelo de dados e regras
- Cadastro único de cliente com minimização de dados.
- Catálogo de instituições, produtos, públicos e regras versionadas.
- Propostas, simulações, documentos, consentimentos, eventos e auditoria.
- Isolamento por empresa/loja desde o desenho inicial.
- Regras configuráveis, com origem, data de vigência e responsável pela validação.

### Etapa D — Módulos e automação
- Criar interface própria por instituição, compartilhando componentes comuns.
- Implementar adaptadores independentes e fila de execução.
- Começar com consulta/simulação; habilitar transmissão somente após validação e autorização.
- Tratar indisponibilidade, autenticação expirada, duplicidade e falhas com segurança.

### Etapa E — Integração Storm e operação 24/7
- Primeiro validar capacidades e limites dos conectores MCP já disponíveis.
- Integração assíncrona permanente exige API/webhook ou mecanismo oficial equivalente; MCP interativo, sozinho, não garante processamento contínuo.
- Executor 24/7 hospedado pode gerar custo; só decidir após estimar alternativas gratuitas e limites reais.

## 7. Critérios de aceite

- Nenhuma mudança não autorizada em produção ou no Storm.
- Nenhuma credencial ou dado real de cliente em commits, logs ou exemplos.
- Fluxos documentados e revisados com o correspondente.
- Simulações conferidas contra o portal oficial.
- Transmissões protegidas contra duplicidade e precedidas de consentimento válido.
- Testes com dados fictícios antes de qualquer piloto real.
- Custos e limitações explícitos antes de contratar ou ativar serviço pago.

## 8. Pendências para a próxima sessão

1. Confirmar que Claude Desktop e Playwright estão conectados e podem controlar o navegador local.
2. Fazer mapeamento assistido da Crefaz no portal do correspondente, sem compartilhar senha ou códigos no chat.
3. Confirmar se o portal permite ambiente de teste ou consultas sem transmissão.
4. Depois, mapear Crefisa e Mercantil com as mesmas fichas operacionais.
