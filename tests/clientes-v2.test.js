'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'clientes-v2.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'js/clientes-v2.js'), 'utf8');
const rls = fs.readFileSync(path.join(root, 'supabase/migrations/20261226000000_clients_role_access.sql'), 'utf8');

test('página carrega autenticação e gate antes do módulo', () => {
  assert.ok(html.indexOf('js/db-adapter.js') < html.indexOf('js/gate.js'));
  assert.ok(html.indexOf('js/gate.js') < html.indexOf('js/clientes-v2.js'));
});

test('edição depende do gate autenticado e exclui o perfil financeiro', () => {
  assert.match(js, /var user=await window\.claude\.use\('user'\)/);
  assert.match(js, /canManage=!!\(user\.canManageClients&&user\.canManageClients\(\)\)/);
  assert.match(js, /if\(!canManage\)\{showState\('Seu perfil não tem permissão/);
  assert.match(js, /if\(!canManage\)\{\$\('editor-state'\)/);
});

test('política RLS permite clientes somente a admin, supervisão e agente', () => {
  assert.match(rls, /as restrictive[\s\S]*col <> 'clients'[\s\S]*admin[\s\S]*supervisao[\s\S]*agente/);
  assert.match(rls, /with check[\s\S]*col <> 'clients'[\s\S]*admin[\s\S]*supervisao[\s\S]*agente/);
  assert.match(rls, /create policy \"clients agentes acesso\"[\s\S]*fn_funcao\(\) = 'agente'/);
});

test('campos graváveis permanecem na lista de dados básicos', () => {
  assert.match(js, /fields=\['nome','tel','email','cidade','uf','convenio','empresa'\]/);
  assert.match(js, /data\.criado=today\(\)/);
  assert.match(js, /doc\(c\.id\)\.update\(data\)/);
  assert.match(js, /doc\(id\)\.set\(data\)/);
});

test('conteúdo dinâmico é escapado antes de entrar no HTML', () => {
  assert.match(js, /function esc\(v\)/);
  assert.match(js, /replace\(\/\[[&<>"]/);
  assert.match(js, /esc\(c\.nome/);
  assert.match(js, /esc\(c\.tel/);
});

test('interface não renderiza CPF, documentos ou dados bancários', () => {
  assert.doesNotMatch(js, /labels\s*=\s*\{[^}]*cpf/i);
  assert.doesNotMatch(js, /fields\s*=\s*\[[^\]]*(cpf|documento|banco|agencia|conta)/i);
  assert.match(html, /não exibe CPF, documentos, dados bancários ou anexos/i);
});

test('falha de gravação é comunicada sem confirmar sucesso', () => {
  assert.match(js, /catch\(err\)[\s\S]*Falha ao salvar cadastro\. Nenhum dado foi confirmado/);
  assert.match(js, /btn\.disabled=false/);
});


test('execução simulada: carrega lista, filtra e respeita perfil admin', async () => {
  const vm = require('node:vm');
  async function boot(role) {
    const elements = new Map();
    const el = (id) => {
      if (!elements.has(id)) elements.set(id, {
        id, value: '', hidden: false, textContent: '', innerHTML: '', className: '',
        listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; }
      });
      return elements.get(id);
    };
    const docs = [
      { id: 'cli_teste_1', data: () => ({ nome: 'Cliente Alfa', tel: '71990000001', cidade: 'Salvador', uf: 'BA', convenio: 'INSS' }) },
      { id: 'cli_teste_2', data: () => ({ nome: 'Cliente Beta', tel: '71990000002', cidade: 'Feira de Santana', uf: 'BA', convenio: 'CLT' }) }
    ];
    const document = {
      getElementById: el,
      addEventListener(type, fn) { if (type === 'DOMContentLoaded') this.ready = fn; }
    };
    el('client-new').hidden = true;
    el('access-tag').textContent = 'Somente leitura';
    const window = {
      addEventListener() {},
      claude: { use: async () => ({ canManageClients: () => ['admin', 'supervisao', 'agente'].includes(role) }) },
      bahiaDB: { collection: () => ({ onSnapshot: (cb, onError) => { if (role === 'financeiro') { onError(new Error('RLS bloqueou clients')); } else { cb({ docs }); } return () => {}; } }) }
    };
    vm.runInNewContext(js, { document, window, console, Date, Math, String, Object });
    await document.ready();
    return { elements, el };
  }

  const admin = await boot('admin');
  assert.equal(admin.el('client-new').hidden, false);
  assert.equal(admin.el('access-tag').textContent, 'Edição: equipe');
  assert.equal(admin.el('client-count').textContent, '2');
  assert.match(admin.el('client-list').innerHTML, /Cliente Alfa/);
  assert.match(admin.el('client-list').innerHTML, /Cliente Beta/);
  admin.el('client-search').value = 'Salvador';
  admin.el('client-search').listeners.input();
  assert.match(admin.el('client-list').innerHTML, /Cliente Alfa/);
  assert.doesNotMatch(admin.el('client-list').innerHTML, /Cliente Beta/);

  const supervisor = await boot('supervisao');
  assert.equal(supervisor.el('client-new').hidden, false);
  const agent = await boot('agente');
  assert.equal(agent.el('client-new').hidden, false);

  const finance = await boot('financeiro');
  assert.equal(finance.el('client-new').hidden, true);
  assert.equal(finance.el('access-tag').textContent, 'Somente leitura');
  assert.equal(finance.el('client-count').textContent, '—');
  assert.match(finance.el('client-state').textContent, /não tem permissão para consultar/);
  assert.equal(finance.el('client-list').innerHTML, '');
});

test('linha do tempo usa somente operações vinculadas e não expõe campos financeiros ou sensíveis', () => {
  assert.match(js, /vendas/);
  assert.match(js, /v\.clienteId/);
  assert.match(js, /v\.produto/);
  assert.match(js, /v\.statusProp\|\|v\.status/);
  assert.doesNotMatch(js, /v\.(cpf|valor|banco|obs|hist|matricula)/);
  assert.match(js, /Contatos, conversas e tarefas ainda não possuem vínculo confirmado/);
});

test('tarefas usam coleção isolada, vínculo por cliente e controle de perfil', () => {
  assert.match(js, /collection\('crm_tasks'\)/);
  assert.match(js, /clientId:c\.id/);
  assert.match(js, /assignedAgentId:assigned/);
  assert.match(js, /me\.funcao==='agente'\?\(me\.agent\|\|''\)/);
  assert.match(js, /status:'pending'/);
  assert.match(js, /status:'done'/);
  assert.match(js, /function esc\(v\)/);
  assert.match(js, /task-new/);
  assert.match(js, /client-tasks/);
});

test('tarefas permitem atribuição explícita a agente por admin e supervisão',()=>{
  assert.match(js,/collection\('agents'\)/);
  assert.match(js,/name="assignedAgentId"/);
  assert.match(js,/assignedAgentId:assigned/);
  assert.match(js,/var id='task_'/);
  assert.match(js,/function taskAgentOptions\(\)/);
  assert.match(js,/agentStop/);
});

test('arquivamento exige permissão e confirmação, preservando o registro', () => {
  assert.match(js, /function archiveClient\(c\)/);
  assert.match(js, /window\.confirm\('Arquivar este cadastro\?/);
  assert.match(js, /doc\(c\.id\)\.update\(\{crmArquivado:true/);
  assert.match(js, /crmArquivado!==true/);
  assert.match(js, /if\(!canManage\|\|clientBusy\|\|!c\|\|!c\.id\)return/);
  assert.doesNotMatch(js, /doc\(c\.id\)\.delete\(\)/);
});

test('abre automaticamente a ficha indicada pelo parâmetro clientId',()=>{assert.match(js,/URLSearchParams\(window\.location&&window\.location\.search/);assert.match(js,/records\.find\(function\(c\)\{return c\.id===deepLinkClientId/);assert.match(js,/selected=target;deepLinkClientId='';if\(target\)\{selected=target;detail\(target\)\}/)});
