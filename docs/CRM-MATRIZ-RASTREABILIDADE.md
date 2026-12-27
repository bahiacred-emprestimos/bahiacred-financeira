# Matriz de rastreabilidade do CRM BahiaCred

Data da auditoria: 26/12/2026  
Branch: `work/bahiacred-crm-foundation-2026-12-26`  
Escopo: leitura do código e do esquema do Supabase. Este documento não altera a aplicação nem o banco.

## 1. Como interpretar

- **Confirmado**: evidência direta no código, esquema ou consulta de metadados.
- **Parcial**: existe estrutura ou dado, mas a ligação com a tela/fluxo ainda não foi comprovada.
- **A confirmar**: não há evidência suficiente; não implementar migração com base em suposição.
- Os quantitativos abaixo são contagens agregadas. Nenhum dado pessoal foi incluído.

## 2. Arquitetura de dados observada

O adaptador `js/db-adapter.js` mantém a API legada `db.collection(nome).doc(id)` e persiste os registros em `public.docs`, com chave composta (`col`, `id`) e conteúdo JSONB em `data`. O realtime também escuta alterações nessa tabela.

A tabela `public.docs` tem as colunas:
- `col` (text)
- `id` (text)
- `data` (jsonb)
- `updated_at` (timestamptz)

A estrutura relacional `novo` já existe, mas a aplicação atual ainda consulta o adaptador genérico. Não foi encontrada evidência de que as telas principais leiam e gravem diretamente nas tabelas relacionais `novo`.

## 3. Coleções encontradas em produção

Consulta agregada de `public.docs` em 26/12/2026:

| Coleção | Registros | Uso / interpretação |
|---|---:|---|
| `agents` | 2 | Cadastro/lista de agentes; a tela de equipe precisa ser validada. |
| `clients` | 4 | Cadastro de clientes. |
| `config` | 3 | Configurações do sistema. |
| `imports` | 11 | Importações e lotes. |
| `leads` | 500 | Captação e prospecção de leads. |
| `metas` | 1 | Metas. |
| `registro` | 1 | Registro auxiliar; finalidade exata a confirmar. |
| `vendas` | 14 | Vendas e operações registradas. |
| `wa_chats` | 1 | Conversas WhatsApp; integração e cobertura a validar. |
| `wa_msgs` | 2 | Mensagens WhatsApp; integração e cobertura a validar. |

A ausência de uma coleção nesta lista não prova que a tela não exista: ela pode usar estado local, outra coleção ainda vazia ou dados calculados.

## 4. Matriz tela → coleção → destino relacional

| Área/tela identificada no app | Coleção atual / origem | Destino relacional candidato | Situação |
|---|---|---|---|
| Painel | Agregações de clientes, vendas, empréstimos e financeiro; consultas exatas a confirmar | Views/consultas sobre pessoas, propostas, despesas e demais domínios | Parcial |
| Crefaz | Fluxo específico; persistência exata a confirmar | propostas + instituições/produtos, com integração externa isolada | A confirmar |
| CRM | `leads`, `clients`, possivelmente `atendimentos` | pessoas, telefones, endereços e histórico | Parcial |
| Ligações | Persistência exata a confirmar | histórico/atividade de contato, possivelmente nova tabela de interações | A confirmar |
| Atendimento | `wa_chats`, `wa_msgs`; `atendimentos` aparece nas regras antigas, mas não na contagem atual | conversas e mensagens em tabelas próprias; vínculo com pessoa e canal | Parcial |
| Mailing | `leads` e/ou `imports`; regra exata a confirmar | pessoas + origem/campanha; tabela de campanhas/interações a definir | Parcial |
| Aumento INSS | Fluxo específico; coleção exata a confirmar | propostas + histórico; campos específicos em `extras` somente enquanto não houver modelagem | A confirmar |
| Vendas | `vendas` (14 registros) | propostas e, se necessário, contratos/operações em tabela própria | Parcial |
| Cobranças | Origem exata a confirmar; pode derivar de parcelas em vendas/empréstimos | contratos, parcelas e recebimentos em tabelas próprias | A confirmar |
| Empréstimos e clientes | Coleções legadas `loans` e `clients` previstas no código; `loans` não apareceu na contagem atual | pessoas + propostas; contratos/parcelas ainda precisam de modelo confirmado | Parcial |
| Clientes | `clients` (4 registros) | `novo.pessoas`, `novo.telefones`, `novo.enderecos`, `novo.dados_bancarios` | Parcial |
| Relatório | Agregações de coleções; fontes exatas a confirmar | Views seguras por perfil e período | A confirmar |
| Gestão à Vista | `metas` (1 registro) e dados agregados | metas + propostas/vendas + agentes | Parcial |
| Despesas | Coleção `desp` prevista nas políticas do esquema; não apareceu na contagem atual | `novo.rentabilidade_despesas` | Parcial |
| Financeiro | `desp`, `rcts`, `recs`, `dividas` previstos no esquema; não confirmados na contagem atual | despesas, recebimentos, comissões e conciliação; parte do modelo ainda precisa ser definida | A confirmar |
| Consolidado | Agregações financeiras; origem exata a confirmar | Views de rentabilidade e financeiro | A confirmar |
| Auditoria | Não comprovado no app; `novo.historico` existe, sem evidência de gravação ativa | `novo.historico` + trilha de auditoria para mudanças em documentos | Parcial |
| Validação | Fluxo/tabela exata a confirmar | regras de validação e histórico; não criar tabela antes de mapear campos | A confirmar |
| Equipe | `agents` (2 registros) e `public.profiles` (perfis de autenticação) | `public.profiles` + `novo.usuarios` + `novo.agentes` | Parcial |
| Minha conta | `public.profiles` lida pelo adaptador | `public.profiles` como fonte de autorização, sincronizada com `novo.usuarios` | Confirmado no login |
| Anexos | Storage bucket privado `anexos` | Storage + metadados vinculados ao registro; regra de expiração de URL precisa revisão | Parcial |

## 5. Estrutura relacional existente

| Tabela | Campos-chave observados | Relações e uso proposto |
|---|---|---|
| `novo.pessoas` | id, cpf, nome, data_nascimento, sexo, mãe/pai, PEP, extras | Cadastro mestre de pessoa/cliente |
| `novo.telefones` | id, pessoa_id, numero, origem, validado | Telefones ligados à pessoa |
| `novo.enderecos` | id, pessoa_id, CEP, logradouro, número, complemento, bairro, cidade, UF | Endereços ligados à pessoa |
| `novo.dados_bancarios` | pessoa_id, conta, cartão, PIX, renda, órgão, cargo, empresa | Dados bancários/profissionais; acesso altamente restrito |
| `novo.propostas` | pessoa_id, agente_id, instituição/produto, valor, parcelas, situação, datas, comissão, origem, observação, extras | Propostas e operações de crédito |
| `novo.agentes` | código, nome, e-mail, comissão, meta, ativo | Cadastro operacional de agentes |
| `novo.usuarios` | id, nome, função, agente_id, ativo | Usuários vinculados ao Auth |
| `novo.produtos` | código, nome, família, ativo | Catálogo de produtos |
| `novo.instituicoes` | tipo, nome, código, situação, api_status, ativo | Bancos/financeiras e estado de integração |
| `novo.produto_instituicao` | produto_id, instituicao_id, situação | Habilitação de produto por instituição |
| `novo.historico` | tabela, registro_id, ação, usuário, antes/depois, ocorrido_em | Trilha de auditoria |
| `novo.rentabilidade_despesas` | competência, categoria, descrição, valor, agente, criador | Despesas/rentabilidade |
| `novo.rentabilidade_acessos` | usuário, ativo, concedido_por, datas | Controle de acesso à rentabilidade |
| `novo.docs_copia` | col, id, data, copiado_em | Cópia/apoio de dados legados; finalidade operacional precisa ser confirmada |

**Atenção:** campos de CPF, dados bancários, documentos e dados pessoais não devem ser copiados para relatórios, logs de diagnóstico ou respostas de agentes. O acesso a esses campos deve ser mínimo e por necessidade operacional.

## 6. Identidade e permissões

O login atual:
1. autentica por Supabase Auth;
2. consulta o perfil do usuário em `public.profiles`;
3. exige `funcao` preenchida e `ativo = true`;
4. libera edição e administração no frontend somente para função `admin`.

O esquema atual aceita em `public.profiles` e `novo.usuarios` as funções `admin`, `financeiro`, `supervisao` e `agente`. O requisito de cinco perfis inclui **Atendente** e precisa de decisão de modelagem: criar a quinta função ou definir Atendente como permissão/escopo separado. Não alterar constraints antes de validar todas as policies e a Edge Function `admin-users`.

A autorização real deve ser aplicada no banco (RLS), não apenas escondendo menus no navegador. Revisar o escopo de `public.docs`, pois uma linha JSONB pode conter dados de várias naturezas.

## 7. Integrações e dependências

- **WhatsApp:** há uma ponte baseada em QR/Baileys no repositório, identificada como não oficial. Não usar como integração definitiva de produção. Planejar API oficial da Meta e coexistência quando elegível.
- **New Corban:** não há comprovação de API/documentação oficial nesta auditoria. Manter o fluxo nativo do New Corban até confirmar interface oficial; não automatizar captura de senha, scraping ou digitação não autorizada.
- **Crefaz:** há uma pasta `crefaz-bridge`; revisar seu funcionamento e limites antes de qualquer conexão operacional.
- **MCP/IA:** nenhum agente deve receber acesso irrestrito ao banco. Definir ferramentas por função, escopo mínimo, confirmação humana para operações e trilha de auditoria.

## 8. Pendências para fechar a rastreabilidade

1. Extrair do código de cada módulo a lista exata de coleções e campos lidos/escritos, sem expor valores pessoais.
2. Conferir políticas RLS completas e testes por perfil para cada tabela/coleção.
3. Mapear contratos, parcelas, recebimentos, cobranças, conversas, mensagens, tarefas e documentos; parte desses domínios não tem tabela relacional dedicada confirmada.
4. Definir estratégia de deduplicação entre `clients`, `leads`, `vendas` e `novo.pessoas`, sem apagar ou sobrescrever registros.
5. Validar backups e reconciliação por contagem antes de qualquer migração.
6. Revisar links assinados de anexos: o código atual gera URL com validade de 365 dias; preferir URLs curtas emitidas sob demanda.
7. Criar testes automatizados de isolamento por usuário, agente e função antes de liberar perfis adicionais.

## 9. Próxima etapa técnica

Fechar o inventário tela/campo com leitura focada dos módulos de `app.html` e validar RLS. Depois disso, preparar um plano de migração incremental com tabelas de correspondência e consultas de reconciliação. Nenhuma alteração de schema, migração de dados, deploy, merge ou troca do sistema atual está autorizada por este documento.
