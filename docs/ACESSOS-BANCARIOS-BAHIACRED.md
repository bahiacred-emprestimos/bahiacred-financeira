# Acessos bancários — plano de implantação segura

## Estado verificado no Storm em 29/12/2026

Consulta somente de leitura ao catálogo de bancos da empresa:

| Instituição | Registro principal | Situação no Storm |
|---|---:|---|
| Facta Financeira | ba_id 120 | Ativo |
| iCred Financeira | ba_id 164 | Ativo |
| C6 Bank | ba_id 141 | Ativo |
| Banco Mercantil do Brasil | ba_id 58 | Ativo |
| Banrisul | ba_id 106 | Ativo |
| Happy Consig | ba_id 198 | Ativo |

Observação: o catálogo também contém um registro separado “FACTA FINANCEIRA (INSS)” (ba_id 150) marcado como inativo. Não alterar esse registro sem confirmar se ele é necessário; o registro principal FACTA FINANCEIRA está ativo. A ativação no Storm não comprova que exista conexão direta do CRM com o banco.

## Estado no CRM

O Hub de Bancos existe como tela de preparação. Ele ainda não:
- autentica diretamente nos portais bancários;
- guarda credenciais bancárias;
- consulta ofertas ou envia propostas diretamente;
- verifica a validade de usuário/senha.

A tela foi atualizada para distinguir “ativo no Storm” de “conexão própria do CRM pendente”. Nenhuma credencial foi solicitada, coletada ou gravada.


## Auditoria do backend Supabase

Levantamento somente de leitura:
- A única Edge Function ativa encontrada é `admin-users`; ela administra perfis e não integra bancos.
- O CRM usa `public.docs` como armazenamento JSONB genérico. Essa tabela não deve receber senhas, tokens, cookies ou certificados bancários.
- Não foi identificada uma função de cofre de credenciais ou adaptador bancário implantado no Supabase.
- O Security Advisor aponta funções `SECURITY DEFINER` executáveis por `anon` e/ou `authenticated` e a proteção de senha vazada desativada. Esses avisos exigem revisão separada; não foram alterados para evitar impacto nos acessos atuais.
- A criação de tabela, alteração de RLS e implantação de Edge Function ficam pendentes de revisão e autorização, com teste antes de qualquer uso operacional.

## Arquitetura desejada

### Facta e iCred — API
1. Usar os conectores oficiais e credenciais autorizadas já existentes, quando os escopos e endpoints estiverem confirmados.
2. Guardar segredos exclusivamente no backend/secret manager.
3. Criar adaptadores independentes por instituição e modalidade.
4. Testar primeiro leitura/simulação em homologação ou operação sem transmissão.
5. Exigir conferência e autorização humana antes de qualquer digitação real.

### C6, Mercantil, Banrisul e Happy — usuário/senha
1. Preparar cadastro de credencial por instituição, usuário e loja.
2. Guardar a senha cifrada no backend; nunca no HTML, JavaScript, localStorage, tabela pública JSONB, logs ou Git.
3. Implementar autenticação somente por fluxo oficial permitido pelo banco.
4. Se houver MFA, CAPTCHA ou desafio de segurança, solicitar intervenção do operador; não contornar.
5. Se o banco não permitir automação, oferecer abertura do portal em nova guia e fluxo manual assistido.

## Modelo mínimo de configuração (sem segredos)

- bank_id / identificador interno;
- método: api ou portal_login;
- status: não_configurado, pendente_validacao, conectado, expirado, erro;
- escopo: loja e usuário autorizado;
- referência do segredo no cofre (não o segredo);
- última validação, último erro sanitizado e versão do adaptador.

## Próximas entregas

1. Revisar estrutura de backend e políticas RLS para isolar credenciais por loja/usuário.
2. Definir cofre de segredos e função backend de conexão; não usar public.docs para senhas.
3. Implementar tela de configuração sem exibir nem devolver senha já cadastrada.
4. Construir e testar adaptadores por banco, começando por Facta/iCred (API) e depois os portais autorizados.
5. Integrar os adaptadores à esteira mantendo simulação, conferência, autorização e auditoria.

## Limites operacionais

- Full Consig está fora do escopo desta etapa.
- Nenhuma ativação, desativação de banco no Storm ou transmissão de proposta foi realizada.
- Nenhuma migration, alteração de RLS ou deploy foi executado.
- Credenciais não devem ser enviadas por chat ou incluídas no repositório.
