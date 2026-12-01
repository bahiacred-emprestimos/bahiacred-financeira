# Homologação local gratuita — Windows

**Objetivo:** testar os drafts de lojas e RLS em um Supabase local descartável, sem criar branch paga e sem executar DDL no projeto de produção.

## 1. Pré-requisitos no notebook

Instalar:
- Git for Windows;
- Docker Desktop para Windows (com WSL 2 habilitado);
- Node.js LTS.

Após instalar o Docker Desktop, abrir o aplicativo e aguardar o status **Engine running**.

No PowerShell, conferir:

```powershell
git --version
node --version
npm --version
docker version
```

Se `docker version` não mostrar Client e Server, não continuar.

## 2. Baixar a branch de trabalho

No PowerShell:

```powershell
git clone https://github.com/bahiacred-emprestimos/bahiacred-financeira.git
cd bahiacred-financeira
git switch feature/access-control-store-scope
git status
```

Confirmar que a branch exibida é `feature/access-control-store-scope`. Não usar `main` para este trabalho.

## 3. Instalar/usar Supabase CLI sem instalação global

A CLI pode ser executada via npx:

```powershell
npx supabase --version
```

Inicializar a configuração local do Supabase no repositório:

```powershell
npx supabase init
```

Se o comando informar que já existe configuração, não usar `--force`; verificar o conteúdo antes de qualquer substituição.

## 4. Obter baseline somente de estrutura (sem dados)

Para reproduzir as tabelas, funções e policies atuais, é necessária uma exportação de schema, sem dados de clientes. A CLI pode autenticar e vincular o projeto no terminal local:

```powershell
npx supabase login
npx supabase link --project-ref tdgftbgxzshogtyhitqw
```

A senha do banco, se solicitada, deve ser digitada somente no prompt local do terminal. Nunca enviar senha, token ou arquivo `.env` pelo chat.

Exportar apenas a estrutura dos schemas necessários:

```powershell
npx supabase db dump --linked --schema public,novo,private -f supabase/tests/baseline_schema.sql
```

**Revisão obrigatória antes de importar:** confirmar que o arquivo contém somente DDL e metadados de schema, sem INSERT/COPY ou dados de clientes. Não exportar dados, storage, Auth users ou documentos.

## 5. Iniciar o Supabase local

```powershell
npx supabase start
```

Isso cria containers locais e usa recursos do notebook. Não cria branch nem banco pago no Supabase Cloud.

## 6. Aplicação dos drafts no banco local

A aplicação dos drafts será feita somente depois de revisar a baseline exportada e confirmar a ordem de execução:

1. `supabase/tests/baseline_schema.sql`
2. `supabase/drafts/20261201_01_modelo_lojas_rascunho.sql`
3. `supabase/drafts/20261201_02_mapeamento_agentes_legado_rascunho.sql`
4. `supabase/drafts/20261201_03_grants_e_policies_rls_rascunho.sql`
5. `supabase/tests/20261201_rls_preflight.sql`

Não executar os drafts no projeto remoto. Antes da aplicação local, revisar dependências, nomes das policies, schemas e compatibilidade da baseline. Se algum draft falhar, parar e corrigir; não prosseguir parcialmente.

## 7. Testes funcionais que ainda serão adicionados

Usar somente fixtures artificiais:
- administrador que também atua como vendedor;
- vendedor A;
- vendedor B;
- supervisor da loja A;
- financeiro;
- duas lojas fictícias;
- propostas fictícias próprias, de colega da mesma loja e de outra loja.

Critérios de aceite:
- admin consulta e administra todas as lojas/propostas, podendo também vender;
- vendedor consulta as próprias propostas e as propostas da loja autorizada;
- vendedor não altera propostas de outro vendedor;
- vendedor não edita proposta legada sem loja definida;
- supervisor consulta apenas lojas atribuídas e não edita propostas;
- financeiro não recebe acesso comercial por herança de papel;
- usuário de uma loja não acessa dados de outra loja;
- anon não acessa tabelas nem helpers privados;
- nenhuma role da aplicação recebe DELETE físico.

## Segurança e custos

- Não executar migrations, SQL de alteração, merge ou deploy no projeto Cloud.
- Não copiar dados reais de `public.docs`, clientes, CPF, telefone, propostas ou documentos.
- Não compartilhar credenciais no chat.
- Docker Desktop usa recursos locais; não há cobrança de branch Supabase por hora.
- A exportação de schema é somente leitura no projeto remoto.
