# Central Bancária — estratégia de integrações BahiaCred

## Objetivo
Criar no CRM uma Central Bancária que reúna, por parceiro, o acesso operacional, os produtos disponíveis, consultas, simulações, acompanhamento de propostas e histórico de integração. A central deve ser útil mesmo antes de todos os bancos oferecerem integração automática.

## Regra de implementação
Não copiar código-fonte, telas, credenciais ou componentes proprietários do New Corban, Storm ou de outro sistema. Reutilizar somente código de propriedade da BahiaCred e documentação/API/SDK disponibilizados legitimamente pelos bancos e parceiros. Implementar adaptadores próprios, desacoplados do CRM.

## Catálogo inicial de parceiros

| Parceiro | Situação inicial | Caminho |
|---|---|---|
| Facta | API informada pela BahiaCred | Primeira integração candidata; validar documentação, escopos, ambiente, autenticação e autorização |
| iCred | API informada pela BahiaCred | Primeira integração candidata; validar documentação, escopos, ambiente, autenticação e autorização |
| Banrisul | Acesso operacional informado | Cadastrar como acesso ao portal; sem declarar API até confirmação documental |
| REP | Parceiro/portal a confirmar | Cadastrar como acesso operacional; confirmar nome oficial, produtos e forma de acesso |
| C6 | Acesso operacional informado | Cadastrar como acesso ao portal; validar se há API CORBAN disponível e autorizada |
| Outros | Configurável | Permitir incluir parceiro sem alterar código |

Os estados exibidos na interface devem distinguir claramente: API disponível e homologada; API em configuração; acesso por usuário/portal (manual ou assistido); aguardando documentação/autorização; indisponível/desativado.

Não exibir “integrado” só porque existe usuário e senha. Login no portal não é integração de API.

## Experiência do operador
1. Abrir a ficha do cliente.
2. Selecionar produto/modalidade.
3. Ver os parceiros habilitados para aquele produto.
4. Abrir a integração ou o acesso do parceiro.
5. Registrar simulação/proposta e seu identificador externo.
6. Acompanhar status, pendências, documentos e próxima ação.
7. Consultar histórico de eventos e retorno da integração.

O CRM deve manter uma ficha unificada do cliente e uma linha do tempo de todas as operações, mesmo quando a execução acontece no portal externo.

## Arquitetura proposta
- bank_partners: catálogo de parceiros e metadados públicos/configuráveis.
- bank_products: relação entre parceiro e modalidade.
- bank_connections: estado da conexão por ambiente, sem segredos no frontend.
- bank_operations: operação vinculada ao cliente e ao produto.
- bank_events: eventos/status recebidos, com idempotência e auditoria.
- bank_credentials: segredos somente em armazenamento seguro server-side, nunca em public.docs nem no navegador.
- Adaptadores server-side independentes por parceiro: Facta, iCred e futuros conectores.

Esses nomes são proposta lógica, não autorização para criar tabelas em produção. Primeiro implementar protótipo e validar políticas, depois desenhar migração em homologação.

## Segurança e conformidade
- Nunca solicitar ou salvar senha bancária do operador no CRM como texto livre.
- Nunca salvar senha de cliente, token MFA, código SMS ou código de autenticação.
- Usar credenciais técnicas/API fornecidas oficialmente pelo parceiro, com escopo mínimo e rotação.
- Não automatizar CAPTCHA, MFA ou controles antifraude, nem contornar termos de uso.
- Exigir confirmação humana para envio de proposta, contratação, averbação ou qualquer ação financeira irreversível.
- Guardar apenas dados necessários, com acesso por função/loja e trilha de auditoria.
- Usar dados fictícios em desenvolvimento e homologação.
- Separar produção e homologação, com desligamento individual por parceiro.

## Sequência de entrega
### Etapa 1 — Central Bancária visual e operacional
- Catálogo configurável de parceiros.
- Situação real de cada conexão.
- Abertura de portal externo em nova aba quando autorizado.
- Registro manual de simulação, protocolo, proposta, status e pendências.
- Vínculo com cliente, produto e tarefa.

### Etapa 2 — Facta API
- Obter e revisar documentação oficial fornecida à BahiaCred.
- Confirmar autenticação, endpoints, escopos, limites, ambiente de teste e termos.
- Construir adaptador server-side e testes com credenciais sandbox.
- Começar com consulta/simulação; qualquer escrita depende de homologação e confirmação.

### Etapa 3 — iCred API
Mesma sequência de descoberta, revisão, sandbox, testes e homologação.

### Etapa 4 — Portais e demais parceiros
Banrisul, REP, C6 e outros entram por cadastro configurável. A integração automática só será implementada quando houver API/documentação e autorização adequadas. Caso contrário, o CRM oferece fluxo assistido e registro de protocolo/status, sem capturar senhas nem fingir automação.

## Critérios de aceite
- O operador consegue localizar o parceiro e entender o tipo de acesso.
- A operação fica ligada ao cliente e produto corretos.
- Erros e indisponibilidade não apagam dados nem duplicam propostas.
- Cada evento é auditável e idempotente.
- Permissões impedem acesso indevido entre agentes/lojas.
- Nenhuma credencial ou dado sensível aparece em logs, HTML, JavaScript público ou Git.
- Integração só recebe status “homologada” após testes documentados com o parceiro.