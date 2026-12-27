'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'agenda-v2.html'),'utf8');
const js=fs.readFileSync(path.join(root,'js/agenda-v2.js'),'utf8');
const css=fs.readFileSync(path.join(root,'css/agenda-v2.css'),'utf8');
const rls=fs.readFileSync(path.join(root,'supabase/migrations/20261226000001_crm_tasks_role_access.sql'),'utf8');

test('agenda carrega banco e gate antes do módulo',()=>{
 assert.ok(html.indexOf('js/db-adapter.js')<html.indexOf('js/gate.js'));
 assert.ok(html.indexOf('js/gate.js')<html.indexOf('js/agenda-v2.js'));
 assert.match(html,/agenda-status/);assert.match(html,/agenda-from/);assert.match(html,/agenda-to/);
});
test('agenda consulta coleção crm_tasks e agrupa por data',()=>{
 assert.match(js,/collection\('crm_tasks'\)/);assert.match(js,/groups\[k\]/);
 assert.match(js,/dueDate/);assert.match(js,/stat-pending/);assert.match(js,/stat-late/);assert.match(js,/stat-done/);
});
test('filtros incluem texto, status e intervalo de datas',()=>{
 assert.match(js,/agenda-search/);assert.match(js,/agenda-status/);assert.match(js,/agenda-from/);assert.match(js,/agenda-to/);
 assert.match(js,/filter==='open'/);assert.match(js,/filter===s/);
});
test('financeiro não acessa agenda e gestão fica restrita a perfis autorizados',()=>{
 assert.match(js,/role==='financeiro'/);assert.match(js,/\['admin','supervisao','agente'\]\.includes\(role\)/);
 assert.match(js,/!canManage\)return/);
});
test('conclusão preserva trilha de auditoria',()=>{
 assert.match(js,/status:'done'/);assert.match(js,/completedAt:stamp/);assert.match(js,/updatedBy:me\.uid/);
});
test('dados dinâmicos são escapados e a interface mantém identidade responsiva',()=>{
 assert.match(js,/function esc\(v\)/);assert.match(js,/esc\(t\.title/);assert.match(js,/esc\(client\)/);
 assert.match(css,/@media/);assert.match(html,/não acessa tarefas nem a base de clientes/);
});
test('migration define escopo por função e agente atribuído',()=>{
 assert.match(rls,/fn_funcao\(\) in \('admin','supervisao'\)/);
 assert.match(rls,/fn_funcao\(\) = 'agente'/);assert.match(rls,/assignedAgentId/);
});
test('JavaScript da agenda é sintaticamente válido',()=>{assert.doesNotThrow(()=>new vm.Script(js))});

test('link da tarefa abre a ficha do cliente vinculado',()=>{assert.match(js,/clientes-v2\.html\?clientId=/);assert.match(js,/encodeURIComponent\(t\.clientId\)/);assert.match(js,/Abrir ficha/)});
