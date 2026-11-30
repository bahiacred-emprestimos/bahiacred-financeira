# Diagnóstico técnico — Portal Crefaz (crefazon.com.br)
**BahiaCred Soluções Financeiras · Fases 1 e 2 · 30/11/2026**

> **Escopo e método.** Fase 1: leitura da tela de login e do código público da aplicação (pacote `main.99424277.js`). Fase 2: navegação **somente leitura** no Chrome da loja, com o login aberto pela equipe (perfil de agente vinculado à promotora). Foram abertas: Início, Pré-Análise (vazia), Acompanhamento (filtros e listagem), uma proposta **já paga** (visualização), Integrações e Impressão. **Nada foi simulado, digitado, enviado, cancelado ou alterado.** Dados de clientes vistos na tela não foram copiados para este relatório.
>
> Legenda: ✅ confirmado logado · 🔎 identificado no código · ❓ a validar

> **Nota de publicação (30/11/2026).** Versão para o repositório: sem dados de clientes, credenciais, tokens ou nomes de colaboradores. Por diretriz do projeto, a implementação seguirá por **automação de navegador (Playwright)**, sem depender de API, Promobank ou integração paga; as menções à integração oficial ficam apenas como alternativa futura.

---

## 1. Resumo executivo
1. O perfil de correspondente tem **4 telas**: Nova Proposta (Pré-Análise), Acompanhamento, Impressão de contratos e Integrações (token Promobank). ✅
2. O fluxo é **Pré-Análise → Seleção de Oferta → Cadastro → Assinatura/Autorização → Análise → Pagamento**, com **38 status** possíveis. ✅
3. O Acompanhamento só consulta **até 10 dias por vez** e exporta **CSV/PDF**. É a melhor fonte para alimentar o CRM da BahiaCred. ✅
4. **Não há API pública** para correspondente. Há um **token para o sistema Promobank** (validade curta). ✅
5. **Sessão única por login**: automação e operador não podem usar o mesmo usuário ao mesmo tempo. 🔎
6. Recomendação: **assistente no navegador** (pré-preenche e monitora; humano envia).

---

## 2. Arquitetura
| Item | Achado | |
|---|---|---|
| Front-end | SPA React + Ant Design (validação Yup) | 🔎 |
| API | `https://api.crefazon.com.br/api` e `https://api-integracao.crefazon.com.br/api` | 🔎 |
| Autenticação | Token Bearer em `localStorage.authToken`; permissões por tela/botão em `localStorage.permissoes` | ✅ |
| Sessão | Única por usuário (HTTP 409 `activeSession`) | 🔎 |
| Anti-bot | Google reCAPTCHA | 🔎 |
| Motor de crédito | Crivo (consulta bureau/SPC na pré-análise) | 🔎 |
| Parceiros no código | NeoEnergia (código de barras da fatura), AcertPix (OCR da fatura), BMP (dados bancários), RBM (cobrança), CsPrime (documentos), **Promobank** (token) | 🔎/✅ |

---

## 3. Login e autenticação
**Tela `/login`** ✅ — Usuário (`login`, obrigatório) · Senha (`senha`, obrigatório) · ENTRAR · ESQUECEU SUA SENHA?

Fluxo de segurança 🔎: login → (sessão ativa? aviso) → escolha de envio do token → perguntas de segurança → troca/redefinição de senha → conta bloqueada/desbloqueio → página de sistema indisponível.

Regra para a automação: **o login é sempre humano**. A automação usa a sessão já aberta e não contorna CAPTCHA, token nem perguntas de segurança.

---

## 4. Menu e permissões do perfil correspondente ✅
Menu visível: **Início · Crédito › Proposta (Nova Proposta, Acompanhamento, Impressão de contratos) · Integrações (Geração de Token)**. Os demais módulos do código (BackOffice, Blocklist, Comissão, Pessoa, Relatórios, Cadastro) **não aparecem** para este perfil.

| Tela | Permissão |
|---|---|
| Nova Proposta (Pré-Análise) | Visualizar / Editar / Criar |
| Oferta de Produtos | Visualizar (consultar, consultar valores, cadastrar, cadastrar Crefaz Mais) |
| Proposta de Crédito | Visualizar / Editar |
| Proposta Crefaz Mais | Visualizar / Editar |
| Acompanhamento | Visualizar |
| Impressão de contrato | Visualizar / Editar |
| Integrações › Token | Visualizar / Editar |

Botões liberados no Acompanhamento: avançar assinatura, cadastrar proposta, **cancelar**, cancelar Crefaz Mais, impressão de documentos, imprimir contrato, **link de assinatura**, **reenviar proposta**, **reenvio de autorização**, seleção de modalidade, situação da proposta, tooltip do motivo.
Na Proposta de Crédito: cadastrar, selecionar outro produto, cancelar, **central de comunicação (criar mensagem)**, reenviar SMS, visualizar arquivos.

⚠️ Para a automação, os botões **cancelar, reenviar proposta, avançar assinatura e cadastrar** são irreversíveis e ficam **bloqueados**: só o humano clica.

---

## 5. Produtos ✅
Lista do filtro de produto: **Boleto · Crédito do Trabalhador · CDC · Energia · CP Refin · CP Cheque · Luz em Dia · CDC Energia · Financiamento Crefaz · Débito em Conta · CP Veículo**, além do pacote de serviços **Crefaz Mais** (aba própria).

O código também mostra Consignado Privado e CP Auto (veículo em garantia: placa, chassi, Renavam, leilão). ❓ Quais produtos são oferecidos de fato a cada CPF só aparece na tela de Oferta (não aberta, para não disparar nova consulta).

Regras de Energia já conhecidas (roteiro V17): 21 a 84a11m29d · R$ 400 a R$ 4.000 (Neoenergia/Coelba até R$ 2.400) · prazos 8 a 24 meses · 1 contrato por CPF · só digital.

---

## 6. Fluxo da proposta e campos

```
[1] PRÉ-ANÁLISE ─► [2] SELEÇÃO OFERTA ─► [3] AGUARD. CADASTRO ─► [4] AUTORIZAÇÃO / ASSINATURA
                                                                          │
[8] OPERAÇÃO PAGA ◄─ [7] FILA PAGAMENTO ◄─ [6] VALIDAÇÃO / CHECAGEM ◄─ [5] ANÁLISE
            (pendências podem voltar para Proposta Pendente / Atuação Cliente)
```

### 6.1 Pré-Análise (`/pre-analise`) ✅
| Campo | Comportamento |
|---|---|
| CPF | Único campo liberado no início; máscara 000.000.000-00; dígito validado |
| Nome | Liberado após o CPF; mínimo 2 palavras |
| Data de Nascimento | Seletor de data |
| Telefone | Celular validado |
| Classificação | Lista — **regra BahiaCred: sempre "Outros"** |
| CEP · Estado · Cidade | CEP validado; estado e cidade em lista |
| Botão | **AVANÇAR** (aciona a análise Crivo/SPC) |

⚠️ "Avançar" é consulta real em nome do cliente e cria a proposta. Só com autorização do cliente.

### 6.2 Seleção de Oferta / Simulação 🔎
Produto · CIA/conveniada · órgão · tabela de juros · dia de recebimento · 1º vencimento · valor solicitado (≥ mínimo) ou valor da parcela · prazo (≤ máximo). O resultado traz renda, débitos, prestação máxima, limite do cliente, limite da parcela e valor liberado. Regra BahiaCred: sem data de leitura da fatura, usar a data do dia.

### 6.3 Proposta de Crédito (`/proposta-credito/{nº}`) ✅
Seções, na ordem da tela:
1. **Importação de Arquivo** — modalidade do contrato (Físico/Digital), lista de anexos com data e tipo, "Clique para anexar", **ENVIAR DOCUMENTOS**
2. **Dados de operação** — produto, nº proposta, valor solicitado, prazo/prestação (ex.: "12x de R$ …"), valor liberado, renda estimada
3. **Dados da Fatura de Energia** — CIA elétrica, código débito em conta, data de leitura
4. **Dados pessoais** — CPF, nome, nascimento, RG/CNH, órgão emissor, UF e data de emissão, sexo, estado civil, nacionalidade, UF e cidade de naturalidade, grau de instrução, PEP, nome da mãe
5. **Contato** — e-mail, telefone, tipo de telefone (+ botão TELEFONE para adicionar)
6. **Endereço** — CEP, logradouro, número, bairro, UF, cidade, complemento
7. **Dados bancários** — banco, agência, conta + dígito, tipo de conta, tipo de operação, tempo de conta
8. **Referências pessoais** — nome, tipo de referência, telefone (+ botão REFERÊNCIA; roteiro exige 2)
9. **Referências profissionais** — empresa/órgão, classificação profissional, profissão, tempo no emprego, telefone RH, PIS/PASEP, renda, outras rendas, tipo, patrimônio declarado
10. **Informações da matriz** — nome da matriz, login do agente, supervisor comercial e celular
11. **Informações do vendedor** — nome e celular
12. **Central de Comunicação** — mensagens trocadas entre analistas Crefaz e o agente (campo de texto + ENVIAR)

Botão final: **CADASTRAR** (transmite; uso exclusivo do humano).
Em proposta paga, a tela fica só leitura (1 de 69 campos editável).

Validações (código): todos os itens das seções 4, 6 e 7 são obrigatórios, exceto complemento; cônjuge obrigatório quando o estado civil exige; agência aceita só números ou "X"; renda e profissão obrigatórias. Padrões BahiaCred: grau de instrução não informado = **Ensino médio**; estado civil não informado = **Solteiro(a)**.

---

## 7. Documentos ✅
- Primeiro escolher a **modalidade do contrato (Físico/Digital)**: o sistema bloqueia o anexo sem isso.
- Cada arquivo precisa de **tipo**. Tipos vistos: **DOCUMENTO DE IDENTIFICAÇÃO · FATURA DE ENERGIA · OUTROS** (código também prevê comprovantes de residência, renda e atividade).
- Os anexos ficam listados com data e hora; **ENVIAR DOCUMENTOS** transmite.
- Assinatura e selfie do cliente vão por **link SMS** (botões "link de assinatura", "reenviar SMS", "reenvio de autorização").
- Checklist BahiaCred: RG frente e verso legível · e-mail válido · conta em nome do titular · 2 referências com telefone · fatura completa, nominal, até 60 dias.

---

## 8. Acompanhamento, status e pendências ✅
**Tela `/acompanhamento-proposta`** — abas **FINANCEIROS** e **CREFAZ MAIS**; botões CADASTRAR PROPOSTA, IMPRIMIR CONTRATO, **PDF, CSV**, FILTRAR.

Filtros: Status · Produto · Tipo de data (Cadastro/Alteração) · período · **pesquisa dinâmica** (CPF, nº da proposta ou nome).
**Limite: período máximo de 10 dias por consulta** (o sistema avisa "Prazo máximo para consulta: 10 dias"). O padrão abre com ontem e hoje.

Colunas: Status · Cadastro · Alteração · CPF · Cliente · Produto · Modalidade · Matriz · Login · Nome Usuário · Valor · Nº Proposta. O status é um link que abre a proposta; há ícone de motivo e atalho para impressão.

**Status possíveis (38):**
| Grupo | Status |
|---|---|
| Entrada | Pré-análise · Seleção Oferta · Aguard. Cadastro · Consulta Margem |
| Análise | Aguard. Análise · Em Análise · Análise Promotora · Aguard. Checagem |
| **Pendência (ação BahiaCred/cliente)** | **Proposta Pendente · Atuação Cliente · Contato Pendente · Validação Pendente · Pagamento Pendente · Pendente Garantia** |
| Contato Crefaz | Fila Contato · Ligando |
| Formalização | **Aguard. Assinatura · Autorização Cliente** · Aguard. Validação · Análise Validação · Aguard. Validação Dados Bancários · Validação Dados Bancários · Processando Reapresentação |
| Garantia/veículo | Aguard. Vistoria · Análise Vistoria · Aguard. Análise Vistoria · Aguard. Checagem Garantia · Aguard. Análise Garantia · Análise Garantia |
| Consignado | Aguard. Averbação · Aguard. Averbação - Consignado |
| Final | Aprovado · Aguard. Efetivação · Fila Pagamento · **Operação Paga** · Negada · Cancelada |
| Erro | Falha de Comunicação |

Na amostra dos últimos 10 dias apareceram: Operação Paga, Seleção Oferta, Cancelada e Negada.

---

## 9. Integrações ✅
**Geração de Token**: "Utilize o token abaixo para acessar ao sistema **Promobank**", com data de expiração curta e botão COPIAR TOKEN. Fora do escopo da implementação atual (diretriz: sem Promobank).
⚠️ O token dá acesso à conta do correspondente: não colar em grupos nem salvar em texto aberto.

**Impressão de documentos**: escolha de produto e impressão de contrato/boletos por proposta.

---

## 10. Recomendações de implementação

### Assistente no navegador (Playwright)
| Etapa | Automação faz | Humano faz |
|---|---|---|
| Pré-Análise | Monta os dados a partir dos dados internos da BahiaCred | Confirma autorização do cliente e clica AVANÇAR |
| Proposta | Pré-preenche todas as seções com os padrões BahiaCred | Revisa, anexa e clica CADASTRAR / ENVIAR DOCUMENTOS |
| Acompanhamento | Lê a lista em janelas de 10 dias e atualiza o Supabase | — |
| Pendências | Detecta status de pendência e lê a Central de Comunicação | Resolve com o cliente |
| Alertas | Avisa o responsável: pendência, aguard. assinatura, aprovado, operação paga | — |

### Não fazer
Chamar a API interna com o token copiado do navegador. Viola os termos de uso, pode bloquear o login e gera risco de LGPD.

### Modelo de dados (Supabase)
- `crefaz_propostas`: nº proposta, CPF, produto, modalidade, CIA, valor solicitado, valor liberado, prazo, parcela, status, grupo do status, login do agente, data de cadastro, data de alteração, sincronizado_em
- `crefaz_status_historico`: nº proposta, status anterior, status novo, data
- `crefaz_pendencias`: nº proposta, tipo, mensagem da central, resolvida (s/n)
- Ligação com o cliente BahiaCred pelo CPF.

### Riscos e cuidados
| Risco | Mitigação |
|---|---|
| Sessão única derruba o operador | **Login exclusivo** para a automação |
| Limite de 10 dias na consulta | Sincronizar em janelas móveis de 10 dias + busca por nº de proposta |
| Mudança de layout | Ler por rótulos de texto; alerta quando a leitura falhar |
| Pré-análise = consulta SPC | Registrar a autorização do cliente antes |
| Token Promobank expira | Fora do escopo; nunca expor |
| O login usado no mapeamento é de uma pessoa da equipe | Cada operador com seu login; a automação com o login dela |

---

## 11. Pendências de mapeamento (Fase 3, com um cliente real autorizado)
1. Tela de **Seleção de Oferta**: listas de produtos, CIAs e tabelas de juros por CPF. Não foi aberta, para não disparar nova consulta.
2. Opções da lista **Classificação** e dos tipos de documento completos.
3. Conteúdo do **CSV** exportado (colunas reais).
4. Tela de **situação/motivo** da proposta (histórico de status).

*Nenhuma proposta foi transmitida, contratada, cancelada ou alterada nesta análise.*
