# Homologação do CRM — módulo de clientes

Data da revisão: 26/12/2026  
Branch: `work/bahiacred-crm-foundation-2026-12-26`

## Escopo concluído nesta etapa

- Tela independente de clientes com pesquisa por nome, telefone, cidade, UF, e-mail e convênio.
- Ficha resumida sem CPF, documentos, dados bancários ou anexos.
- Cadastro e edição limitados aos campos básicos: nome, telefone, e-mail, cidade, UF, convênio e empresa/órgão.
- Atalho de WhatsApp com telefone normalizado.
- Gate de interface: botões de cadastro e edição somente aparecem para usuário cujo `canEdit()` retorna verdadeiro (perfil admin).
- Tratamento de falha de gravação sem apresentar sucesso falso.
- Suíte de testes em `tests/clientes-v2.test.js`: 6 verificações estáticas e 1 teste de execução simulada (lista, filtro e controle visual por perfil).
- Execução local da suíte: 7 testes aprovados, 0 falhas.
- Workflow de CI em `.github/workflows/crm-tests.yml`; uma execução GitHub Actions do commit de correção estática concluiu com sucesso. O commit com o teste de execução simulada também deve ser confirmado na execução mais recente.

## Validações feitas

- Código JavaScript foi validado sintaticamente.
- Revisão estática confirmou a ordem de carregamento do adaptador e do gate, o controle visual de edição, a lista de campos permitidos, a preservação do ID legado e o tratamento de falhas.
- Arquivos foram relidos do GitHub após gravação.
- A consulta read-only das policies de `public.docs` confirmou a policy `equipe ve vendas e clientes` como `PERMISSIVE FOR ALL`, incluindo as collections `clients`, `leads`, `imports`, `vendas` e `atendimentos`, liberada para `admin`, `financeiro` e `supervisao`.

## Bloqueio de segurança antes da publicação

A interface esconde os botões de edição para financeiro e supervisão, mas a policy de banco atualmente permite gravações nessas funções para a collection `clients`. Portanto, a regra de interface não é uma barreira de segurança suficiente: um cliente autenticado com essas funções pode tentar gravar diretamente pela API.

**Não publicar o módulo com cadastro/edição até corrigir e validar a RLS.** A correção deve separar a leitura das collections compartilhadas da escrita, mantendo o comportamento necessário para `leads`, `imports`, `vendas` e `atendimentos`, e restringindo INSERT/UPDATE/DELETE de `clients` ao administrador. Antes de aplicar, mapear também as dependências do sistema legado que gravam nessas collections.

Nenhuma policy ou dado de produção foi alterado nesta etapa.

## Homologação funcional pendente

Os testes estáticos não substituem o teste real de sessão. Antes de liberar:

1. Entrar com uma conta de administrador e criar um cliente fictício de teste (sem CPF, documento ou dados reais).
2. Confirmar que o registro aparece na lista e que a pesquisa o encontra.
3. Editar o mesmo registro e confirmar que os campos foram atualizados sem duplicar o ID.
4. Entrar com perfil financeiro e supervisão e confirmar leitura permitida, sem controles de edição; depois de corrigir RLS, confirmar que a API também rejeita gravações.
5. Remover o registro fictício de teste após a validação.
6. Conferir o comportamento de erro quando a sessão expira ou a conexão falha.

## CI

O workflow de testes foi adicionado. A execução GitHub Actions identificada para a suíte estática concluiu com sucesso. A versão ampliada da suíte, com o teste simulado adicional, passou localmente (7/7); é necessário confirmar o check do commit mais recente antes da liberação.

## Situação de publicação

- Branch de trabalho isolada.
- Nenhum merge em `main`.
- Nenhum deploy/publicação.
- Nenhuma alteração no Supabase.
- Storm e integrações atuais preservados.
