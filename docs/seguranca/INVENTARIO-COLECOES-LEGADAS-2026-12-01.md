# Resultado da inspeção estrutural das coleções legadas

**Data:** 01/12/2026  
**Método:** consultas agregadas somente de metadados e nomes de chaves JSON; nenhum CPF, telefone, nome, endereço ou conteúdo documental foi consultado.  
**Ambiente:** leitura do projeto Supabase existente; nenhuma escrita.

## Contagens por coleção

| Coleção | Registros |
|---|---:|
| leads | 500 |
| agents | 2 |
| vendas | 14 |
| clients | 4 |
| imports | 11 |
| metas | 1 |
| config | 2 |
| registro | 1 |
| wa_chats | 1 |
| wa_msgs | 2 |

As coleções `loans`, `atendimentos`, `snaps`, `desp`, `rcts`, `dividas` e `recs` não apareceram na contagem atual. Isso não significa que devam ser removidas; apenas não tinham linhas no momento da consulta.

## Chaves de atribuição observadas

- `leads`: os 500 registros possuem a chave `agenteId`.
- `vendas`: os 14 registros possuem `agenteId`; também possuem `agenteNome` e `vendedorTxt`.
- `clients`: os 4 registros não apresentam chave `agenteId` na estrutura observada. Contêm dados cadastrais e financeiros sensíveis, incluindo CPF, endereço, telefone e dados bancários.
- `agents`: 2 registros, com chaves `id`, `email`, `nome`, `cod`, entre outras.
- `imports`: guarda metadados de importação e nome de usuário, não uma atribuição comercial padronizada.

A estrutura de `leads` e `vendas` permite iniciar a investigação de relacionamento pelo `agenteId`, mas ainda não prova que esse identificador corresponda ao UUID de `novo.agentes` nem que possa ser convertido sem reconciliação.

## Divergência de identidade confirmada

- `public.profiles`: 2 perfis ativos.
- Um perfil tem `agent_id` preenchido.
- Nenhum `public.profiles.agent_id` corresponde, por comparação textual, a `novo.agentes.id::text`.

Portanto, a relação entre perfil autenticado, agente legado e agente relacional ainda não está comprovada. Não criar FK, preencher vínculos ou escrever policy com base nessa suposição.

## Impacto direto na implementação

1. **Leads e vendas:** candidatas a uma policy por agente/loja após comprovar o domínio e o formato de `agenteId` e definir se propostas de mesma loja são visíveis entre vendedores.
2. **Clientes:** não liberar a coleção para vendedores. Como não existe atribuição por agente na estrutura observada e ela contém dados sensíveis, primeiro será necessário criar relacionamento explícito entre cliente e proposta/lead autorizada ou migrar para tabelas relacionais.
3. **Importações:** manter acesso administrativo; definir necessidade de supervisão separadamente. Não expor histórico de importação indiscriminadamente.
4. **Financeiro:** manter as policies atuais como baseline até inventariar cada coleção e validar o mínimo privilégio.
5. **WhatsApp:** `wa_chats` e `wa_msgs` têm registros, mas não foram incluídas na matriz funcional atual. Exigem desenho próprio de autorização por conversa/cliente antes de liberar acesso.
6. **Schema novo:** os registros de `novo.propostas` não têm `loja_id`; preencher esse campo somente depois de conciliar o agente e a loja de cada operação.

## Próxima sequência técnica

1. Inspecionar apenas os identificadores comerciais não sensíveis (`agenteId`, `id`, `agent_id`) e validar seu formato/relacionamento.
2. Definir o cadastro de lojas e os vínculos Auth user ↔ agente ↔ loja sem inferências por e-mail.
3. Preparar policies por tabela relacional e, em etapa separada, por coleção JSONB legada.
4. Construir testes negativos com usuários fictícios.
5. Submeter migration e políticas para revisão; aplicar somente após autorização explícita.

**Conclusão:** a camada legada tem dados sensíveis sem atribuição uniforme. A implementação correta exige autorização por relacionamento, não apenas filtros de tela ou uma policy genérica baseada em JSON.
