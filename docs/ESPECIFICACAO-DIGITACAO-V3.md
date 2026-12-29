# Digitação de propostas BahiaCred — versão 3

## Objetivo
Reiniciar a etapa de digitação em módulo isolado, com ficha dinâmica por banco + produto + operação. A organização operacional segue o fluxo de simulação, escolha de oferta, preenchimento, conferência, autorização e envio. A identidade visual é própria BahiaCred.

## Fonte do levantamento
Em 29/12/2026 foram consultados, em modo de preparação (sem envio), os requisitos do adaptador Storm para os seis bancos prioritários e três produtos. Os nomes e chaves dos campos são os retornados pelo adaptador; a disponibilidade varia por combinação.

## Combinações com perfil retornado
- Facta (120): INSS, CLT e FGTS.
- iCred (164): INSS e FGTS. CLT não possui endpoint de preparação para iCred.
- C6 Bank (141): INSS e CLT. FGTS não possui endpoint de preparação.
- Banco Mercantil (58): CLT. INSS e FGTS não possuem endpoint de preparação neste adaptador.
- Banrisul (106): INSS. CLT e FGTS não possuem endpoint de preparação.
- Happy Consig (198): INSS e CLT. FGTS não possui endpoint de preparação.

Combinação sem perfil não deve gerar campos presumidos. Deve permanecer indisponível até documentação/API autorizada ou mapeamento manual validado.

## Regras importantes levantadas
- Facta INSS: operações 1 (margem livre), 50 (entrantes), 16 (complementar), 2 (refinanciamento puro) e 18 (portabilidade + refinanciamento). A opção deve permanecer vinculada à oferta da mesma operação. Facta INSS aceita crédito em conta, sem PIX.
- C6 INSS: somente operações 1, 16 e 2; fora delas a digitação é recusada pelo adaptador. Refinanciamento exige matrícula com 10 dígitos, número de operação do C6 com zeros preservados e dados da tabela selecionada.
- iCred INSS: preservar opportunity_uuid e simulation_uuid na oferta; settleAmount somente quando aplicável ao portabilidade + refinanciamento.
- iCred FGTS: exige PIX; não aceita conta bancária.
- Happy CLT: reenviar o objeto retornado pela simulação CLT, incluindo id_simulacao e matrícula DataPrev; incluir estado civil conforme enum retornado.
- Facta CLT/FGTS: dados de pagamento variam por conta/PIX; apresentar somente campos compatíveis com a opção escolhida.
- C6 CLT e Mercantil CLT: perfil disponível no adaptador, mas não assumir API própria pronta nem transmissão habilitada.

## Estrutura funcional
1. Selecionar banco, produto e operação.
2. Carregar campos conforme o perfil mapeado.
3. Reaproveitar futuramente os dados do cliente e da oferta escolhida, sem pedir novamente o que já existe.
4. Mostrar campos condicionais de pagamento.
5. Validar obrigatórios e formatos.
6. Gerar resumo para conferência.
7. Exigir autorização humana antes de qualquer envio real.
8. Registrar retorno, protocolo/ADE e eventos quando o backend seguro estiver implementado.

## Limites da primeira entrega
- A tela é uma preparação local; não grava propostas, não chama endpoints de digitação e não transmite ao banco.
- Não há armazenamento de senhas ou tokens.
- A conferência visual não substitui validações do banco.
- A integração real depende de adaptadores backend, credenciais protegidas, RLS/escopo por loja e testes em ambiente autorizado.
- Não considerar uma combinação conectada apenas porque o adaptador Storm retornou os campos.

## Próxima sequência
1. Validar cada perfil com exemplos de payloads sem dados pessoais reais.
2. Implementar preenchimento automático a partir do cliente e da oferta escolhida.
3. Criar camada backend segura e trilha de auditoria.
4. Testar primeiro em sandbox/homologação ou simulação=true.
5. Habilitar envio real somente após autorização explícita e validação de cada banco.

## Segunda entrega — vínculo de cliente e payload local

- A tela consulta a coleção `clients` respeitando a sessão e as políticas de leitura existentes.
- É possível selecionar um cliente cadastrado; os campos pessoais disponíveis são copiados para a ficha sem substituir valores por inferências.
- A ficha do cliente ganhou o atalho “Iniciar digitação”, que abre o módulo com `clientId`.
- O módulo expõe `window.BahiaDigitacao.carregarOferta(oferta)` e escuta o evento `bahia:oferta-selecionada`. A oferta deve ser o objeto original retornado pela simulação escolhida, com IDs e metadados preservados.
- `window.BahiaDigitacao.montarPayload()` monta localmente o objeto `{produto,banco,dados}` para futura chamada ao adaptador. Não faz chamada de rede.
- O projeto ainda não possui, nesta branch, um fluxo de simulação CRM que selecione e entregue automaticamente uma oferta ao módulo. Portanto, o vínculo do cliente está funcional; a entrega automática da oferta depende da integração com a etapa de simulação, que deve chamar `carregarOferta` ou emitir o evento acima.
- Os dados não são gravados nem guardados em armazenamento persistente pelo novo módulo.

## Validação técnica
- Sintaxe do JavaScript do módulo validada após as alterações.
- Não foram criadas migrations, funções de backend, segredos, nem alterações de RLS.
- Nenhuma proposta real foi digitada ou transmitida.
