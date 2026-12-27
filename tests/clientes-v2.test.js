'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'clientes-v2.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'js/clientes-v2.js'), 'utf8');

test('página carrega autenticação e gate antes do módulo', () => {
  assert.ok(html.indexOf('js/db-adapter.js') < html.indexOf('js/gate.js'));
  assert.ok(html.indexOf('js/gate.js') < html.indexOf('js/clientes-v2.js'));
});

test('edição é liberada somente por canEdit do usuário autenticado', () => {
  assert.match(js, /var user=await window\.claude\.use\('user'\)/);
  assert.match(js, /canManage=!!\(user\.canEdit&&user\.canEdit\(\)\)/);
  assert.match(js, /if\(!canManage\)\{showState\('Somente administradores/);
  assert.match(js, /if\(!canManage\)\{\$\('editor-state'\)/);
});

test('campos graváveis permanecem na lista de dados básicos', () => {
  assert.match(js, /fields=\['nome','tel','email','cidade','uf','convenio','empresa'\]/);
  assert.match(js, /data\.criado=today\(\)/);
  assert.match(js, /doc\(c\.id\)\.update\(data\)/);
  assert.match(js, /doc\(id\)\.set\(data\)/);
});

test('conteúdo dinâmico é escapado antes de entrar no HTML', () => {
  assert.match(js, /function esc\(v\)/);
  assert.match(js, /replace\\(\\/\\[[&<>"]/);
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
