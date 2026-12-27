# Linha do tempo do cliente — etapa inicial

**Branch:** `work/bahiacred-crm-foundation-2026-12-26`  
**Escopo:** módulo isolado de clientes; sem deploy, merge ou gravação em produção.

## O que foi implementado
- Linha do tempo exibida dentro da ficha do cliente.
- Fonte inicial: registros da coleção `vendas` cujo campo `clienteId` corresponda exatamente ao ID do cliente aberto.
- Exibe somente produto, status e data do registro.
- Não exibe CPF, valores, banco, observações, matrícula ou dados bancários.
- A consulta é somente leitura e respeita as políticas RLS existentes.
- Se o perfil não tiver acesso a vendas, a tela informa indisponibilidade sem simular dados.

## Limites confirmados na base
- A coleção `atendimentos` não possui registros encontrados nesta verificação.
- Não foi localizada coleção `tarefas` nem `propostas` independente.
- As coleções `leads` e `wa_chats` não têm vínculo confirmado com o ID da coleção `clients` na amostra consultada.
- Conversas e tarefas não são exibidas até que exista vínculo confiável e política de acesso revisada.

## Segurança e validação
- Nenhuma migration ou policy foi aplicada.
- Nenhum dado de cliente foi criado, atualizado ou excluído.
- Testes automatizados verificam o vínculo por ID e a exclusão de campos sensíveis da renderização.
- Testes simulados não substituem homologação com sessões reais por perfil.
