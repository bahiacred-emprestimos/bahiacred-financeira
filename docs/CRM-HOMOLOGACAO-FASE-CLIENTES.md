# Homologação do CRM — módulo de clientes

Data da revisão: 26/12/2026  
Branch: `work/bahiacred-crm-foundation-2026-12-26`

## Escopo concluído nesta etapa

- Tela independente de clientes com pesquisa por nome, telefone, cidade, UF, e-mail e convênio.
- Ficha resumida sem CPF, documentos, dados bancários ou anexos.
- Cadastro e edição limitados aos campos básicos: nome, telefone, e-mail, cidade, UF, convênio e empresa/órgão.
- Atalho de WhatsApp com telefone normalizado.
- Gate de interface: `canManageClients()` libera cadastro e edição para `admin`, `supervisao` e `agente`; `financeiro` permanece em consulta. A permissão global `canEdit()` continua exclusiva de `admin`, sem ampliar acessos nos demais módulos.
- Tratamento de falha de gravação sem apresentar sucesso falso.
- Suíte de testes em `tests/clientes-v2.test.js`: 6 verificações estáticas e 1 teste de execução simulada (lista, filtro e controle visual por perfil).
- Execução local da suíte: 7 testes aprovados, 0 falhas.
- Workflow de CI em `.github/workflows/crm-tests.yml`; execução GitHub Actions do commit `a66fa58` concluiu com sucesso, incluindo o teste simulado da suíte.

## Validações feitas

- Código JavaScript foi validado sintaticamente.
- Revisão estática confirmou a ordem de carregamento do adaptador e do gate, o controle visual de edição, a lista de campos permitidos, a preservação do ID legado e o tratamento de falhas.
- Arquivos foram relidos do GitHub após gravação.
- A policy permissiva legada `equipe ve vendas e clientes` continua existindo para as collections `clients`, `leads`, `imports`, `vendas` e `atendimentos`. Foi aplicada uma policy `RESTRICTIVE` adicional para `clients`, permitindo apenas `admin`, `supervisao` e `agente`; foi criada policy permissiva para que `agente` também consiga consultar e gravar clientes. A consulta posterior confirmou as duas policies específicas ativas.

## Regra de acesso aplicada e ressalva de compatibilidade

A regra aprovada foi aplicada na RLS de `public.docs` para a collection `clients`:
- `admin`, `supervisao` e `agente`: SELECT, INSERT, UPDATE e DELETE.
- `financeiro`: sem acesso à collection `clients` no banco, inclusive leitura.
- As demais collections da policy compartilhada não foram alteradas pela policy restritiva.

A permissão específica `canManageClients()` foi adicionada ao gate. A função global `canEdit()` permanece exclusiva do administrador para não ampliar permissões nos demais módulos.

**Atenção à compatibilidade:** como o sistema legado também grava na mesma collection `clients`, usuários financeiros que antes faziam gravações nessa base terão essas operações bloqueadas pelo banco, inclusive no app antigo. Antes de publicar, é necessário testar os fluxos do legado usados pelo financeiro e ajustar o fluxo de trabalho, se necessário. Não foi feita alteração em outras collections.

## Homologação funcional pendente

1. Entrar com administrador e confirmar consulta, cadastro e edição.
2. Entrar com supervisão e agente e confirmar consulta, cadastro e edição.
3. Entrar com financeiro e confirmar consulta negada no novo módulo e gravação negada pela API.
4. Testar no app legado os fluxos de clientes usados por agentes, supervisão e financeiro; verificar impactos da restrição global da collection.
5. Usar somente cadastro fictício, sem CPF, documento ou dados reais, e removê-lo após os testes.
6. Conferir o comportamento quando a sessão expira ou a conexão falha.
## Homologação funcional pendente

Os testes estáticos não substituem o teste real de sessão. Antes de liberar:

1. Entrar com uma conta de administrador e criar um cliente fictício de teste (sem CPF, documento ou dados reais).
2. Confirmar que o registro aparece na lista e que a pesquisa o encontra.
3. Editar o mesmo registro e confirmar que os campos foram atualizados sem duplicar o ID.
4. Entrar com perfil financeiro e supervisão e confirmar leitura permitida, sem controles de edição; depois de corrigir RLS, confirmar que a API também rejeita gravações.
5. Remover o registro fictício de teste após a validação.
6. Conferir o comportamento de erro quando a sessão expira ou a conexão falha.

## CI

O workflow `.github/workflows/crm-tests.yml` executou com sucesso no GitHub Actions (run `52042675511`) para a suíte com teste simulado. A suíte cobre o comportamento visual de administrador, supervisão, agente e financeiro; não substitui teste real com contas autenticadas.

## Situação de publicação

- Branch de trabalho isolada.
- Nenhum merge em `main`.
- Nenhum deploy/publicação.
- Policy RLS aplicada no Supabase para `clients`; nenhuma outra collection foi alterada.
- Storm e integrações atuais preservados.

## Ajuste de segurança — arquivamento de cadastro

Na revisão de interface, a ação inicialmente prevista como exclusão foi implementada como **arquivamento lógico**, com confirmação explícita. O registro recebe `crmArquivado`, data e usuário responsável; deixa de aparecer na lista ativa do novo CRM, mas permanece no banco e no sistema legado. Essa opção evita apagar fisicamente um cadastro que pode ter operações, tarefas ou histórico associado. Admin, supervisão e agente podem arquivar conforme o gate do módulo e a RLS já aplicada. A exclusão física não foi habilitada.

O contador e a pesquisa consideram somente clientes ativos. O botão fica disponível na ficha do cliente e apresenta aviso sobre preservação dos dados. O teste automatizado cobre permissão, confirmação e ausência de exclusão física.
