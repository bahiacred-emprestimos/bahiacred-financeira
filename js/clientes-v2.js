(function(){
'use strict';
var $=function(id){return document.getElementById(id)},records=[],salesRecords=[],taskRecords=[],agentRecords=[],stop=null,salesStop=null,taskStop=null,agentStop=null,selected=null,canManage=false,clientBusy=false,salesAvailable=false,tasksAvailable=false,agentsAvailable=false,taskBusy=false,deepLinkClientId=(function(){try{return new URLSearchParams(window.location&&window.location.search||'').get('clientId')||''}catch(e){return ''}})();
var labels={nome:'Nome completo',tel:'Celular / WhatsApp',email:'E-mail',dataNascimento:'Data de nascimento',cidade:'Cidade',uf:'Estado',convenio:'Convênio',empresa:'Empresa / órgão'};
var fields=['nome','tel','email','dataNascimento','cidade','uf','convenio','empresa'];
function clean(v){return String(v==null?'':v).trim()}
function esc(v){return clean(v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function phoneUrl(v){var d=clean(v).replace(/\D/g,'');if(!d)return '';return 'https://wa.me/'+(d.length<=11?'55'+d:d)}
function date(v){if(!v)return '—';var s=String(v).slice(0,10);if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s.split('-').reverse().join('/');return s}
function today(){var d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function showState(message,error){$('client-state').textContent=message;$('client-state').className='client-state'+(error?' error':'')}
function searchable(c){return [c.nome,c.tel,c.cidade,c.uf,c.convenio,c.email].map(clean).join(' ').toLocaleLowerCase('pt-BR')}
function render(){
 var q=clean($('client-search').value).toLocaleLowerCase('pt-BR');
 var list=records.filter(function(c){return c.crmArquivado!==true&&(!q||searchable(c).includes(q))}).sort(function(a,b){return clean(a.nome).localeCompare(clean(b.nome),'pt-BR')});
 $('client-count').textContent=String(records.filter(function(c){return c.crmArquivado!==true}).length);
 if(!list.length){$('client-list').innerHTML='<div class="empty-client">'+(records.some(function(c){return c.crmArquivado!==true})?'Nenhum cliente corresponde à pesquisa.':'Nenhum cliente ativo disponível para este perfil.')+'</div>';return}
 $('client-list').innerHTML=list.map(function(c){
  var place=[clean(c.cidade),clean(c.uf)].filter(Boolean).join(' / ');
  return '<button class="client-row" type="button" data-client-id="'+esc(c.id)+'"><span class="client-avatar">'+esc((clean(c.nome)||'?').charAt(0).toUpperCase())+'</span><span class="client-main"><strong>'+esc(c.nome||'Cliente sem nome')+'</strong><small>'+esc(c.tel||'Telefone não informado')+(place?' · '+esc(place):'')+'</small></span><span class="client-convenio">'+esc(c.convenio||'Sem convênio')+'</span><span class="client-arrow">›</span></button>';
 }).join('');
}

function renderTasks(c){
 var host=$('client-tasks');if(!host)return;
 if(!tasksAvailable){host.innerHTML='<div class="timeline-empty">Tarefas indisponíveis: a política de acesso ainda precisa ser habilitada no banco.</div>';return}
 var items=taskRecords.filter(function(t){return clean(t.clientId)===clean(c.id)}).sort(function(a,b){return clean(a.dueDate).localeCompare(clean(b.dueDate))});
 if(!items.length){host.innerHTML='<div class="timeline-empty">Nenhum retorno agendado para este cliente.</div>';return}
 var now=today();
 host.innerHTML='<div class="task-list">'+items.map(function(t){
  var done=t.status==='done',cancelled=t.status==='cancelled',late=!done&&!cancelled&&clean(t.dueDate)<now;
  var state=done?'Concluída':cancelled?'Cancelada':late?'Atrasada':'Pendente';
  return '<article class="task-row '+(done?'task-done':'')+'"><div class="task-row-main"><strong>'+esc(t.title||'Retorno')+'</strong><small>'+esc(date(t.dueDate))+' · '+state+'</small>'+(t.description?'<p>'+esc(t.description)+'</p>':'')+'</div>'+(!done&&!cancelled?'<button type="button" class="task-complete" data-task-done="'+esc(t.id)+'">Concluir</button>':'')+'</article>';
 }).join('')+'</div>';
 host.querySelectorAll('[data-task-done]').forEach(function(btn){btn.addEventListener('click',function(){completeTask(btn.getAttribute('data-task-done'))})});
}
function taskAgentOptions(){return agentRecords.map(function(a){return '<option value="'+esc(a.id)+'">'+esc(a.nome||'Agente')+'</option>'}).join('')}
function refreshTaskAgentSelect(){var select=$('task-agent');if(!select)return;var current=select.value;select.innerHTML='<option value="">Selecione o responsável</option>'+taskAgentOptions();if(agentRecords.some(function(a){return a.id===current}))select.value=current;}
function openTaskForm(c){
 var host=$('client-task-form');if(!host||!canManage)return;
 var manager=window.BAHIA_ME&&window.BAHIA_ME.funcao!=='agente';
 host.innerHTML='<form id="new-task-form" class="task-form"><label>O que precisa ser feito?<input name="title" maxlength="120" required placeholder="Ex.: Retornar sobre a simulação"></label><div class="task-form-grid"><label>Data do retorno<input name="dueDate" type="date" min="'+today()+'" value="'+today()+'" required></label><label>Detalhes (opcional)<input name="description" maxlength="300" placeholder="Informação breve, sem dados sensíveis"></label></div>'+(manager?'<label>Responsável pelo retorno<select name="assignedAgentId" id="task-agent" required><option value="">'+(agentsAvailable?'Selecione o responsável':'Carregando equipe…')+'</option>'+taskAgentOptions()+'</select></label>':'')+'<div class="detail-actions"><button class="contact-btn support" type="submit">Agendar retorno</button><button class="contact-btn website" type="button" id="task-cancel">Cancelar</button></div><div id="task-form-state" class="client-state" role="status"></div></form>';
 host.hidden=false;
 if(manager&&agentsAvailable)refreshTaskAgentSelect();
 $('task-cancel').addEventListener('click',function(){host.hidden=true;host.innerHTML=''});
 $('new-task-form').addEventListener('submit',async function(ev){
  ev.preventDefault();if(taskBusy)return;
  var fd=new FormData($('new-task-form')),title=clean(fd.get('title')),dueDate=clean(fd.get('dueDate')),description=clean(fd.get('description')),me=window.BAHIA_ME||{},assigned=me.funcao==='agente'?(me.agent||''):clean(fd.get('assignedAgentId'));
  if(!title||!dueDate||!assigned){$('task-form-state').textContent='Informe a atividade, a data e o responsável pelo retorno.';return}
  var btn=$('new-task-form').querySelector('[type=submit]');btn.disabled=true;$('task-form-state').textContent='Salvando…';taskBusy=true;
  try{
   var id='task_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8),stamp=new Date().toISOString();
   var item={id:id,clientId:c.id,title:title,dueDate:dueDate,description:description,status:'pending',assignedAgentId:assigned,createdBy:me.uid||null,createdAt:stamp,updatedAt:stamp};
   await window.bahiaDB.collection('crm_tasks').doc(id).set(item);
   host.hidden=true;host.innerHTML='';showState('Retorno agendado com sucesso.',false);
  }catch(err){btn.disabled=false;$('task-form-state').textContent='Não foi possível agendar. A política de tarefas pode ainda não estar habilitada no banco.';showState('Falha ao agendar retorno. Nenhuma confirmação foi recebida.',true)}
  finally{taskBusy=false;if(selected)renderTasks(selected)}
 });
}
async function completeTask(id){
 if(taskBusy||!canManage)return;taskBusy=true;
 try{var me=window.BAHIA_ME||{},stamp=new Date().toISOString();await window.bahiaDB.collection('crm_tasks').doc(id).update({status:'done',completedAt:stamp,updatedAt:stamp,updatedBy:me.uid||null});showState('Tarefa concluída.',false)}
 catch(e){showState('Não foi possível concluir a tarefa. Verifique as permissões do banco.',true)}
 finally{taskBusy=false;if(selected)renderTasks(selected)}
}

function renderTimeline(c){
 var host=$('client-timeline');if(!host)return;
 if(!salesAvailable){host.innerHTML='<div class="timeline-empty">Histórico de operações indisponível para este perfil.</div>';return}
 var items=salesRecords.filter(function(v){return clean(v.clienteId)===clean(c.id)}).sort(function(a,b){return clean(b.criado||b.data).localeCompare(clean(a.criado||a.data))});
 if(!items.length){host.innerHTML='<div class="timeline-empty">Nenhuma operação vinculada a este cadastro foi encontrada. Contatos, conversas e tarefas ainda não possuem vínculo confirmado nesta etapa.</div>';return}
 host.innerHTML='<ol class="client-timeline">'+items.map(function(v){var label=clean(v.produto)||'Operação';var status=clean(v.statusProp||v.status)||'Registro';var when=date(v.criado||v.data);return '<li class="timeline-event"><span class="timeline-dot"></span><div><strong>'+esc(label)+'</strong><small>'+esc(status)+' · '+esc(when)+'</small></div></li>'}).join('')+'</ol>';
}
function detail(c){
 if(!c){$('client-detail').hidden=true;return}
 var fieldsToShow=['nome','tel','email','dataNascimento','cidade','uf','convenio','empresa','criado'];
 $('client-detail').innerHTML='<div class="detail-head"><div><div class="eyebrow">FICHA RESUMIDA</div><h3>'+esc(c.nome||'Cliente')+'</h3></div><button type="button" class="detail-close" id="detail-close" aria-label="Fechar ficha">×</button></div><div class="detail-grid">'+fieldsToShow.filter(function(k){return clean(c[k])}).map(function(k){return '<div class="detail-field"><small>'+esc(labels[k]||'Cadastro')+'</small><strong>'+esc((k==='criado'||k==='dataNascimento')?date(c[k]):c[k])+'</strong></div>'}).join('')+'</div><div class="detail-actions">'+(c.tel?'<a class="contact-btn support" target="_blank" rel="noopener noreferrer" href="'+phoneUrl(c.tel)+'">Abrir WhatsApp</a>':'')+'<a class="contact-btn support" href="digitacao-v3.html?clientId='+encodeURIComponent(c.id)+'">Iniciar digitação</a>'+(canManage?'<button class="contact-btn support" type="button" id="client-edit">Editar cadastro</button><button class="contact-btn archive" type="button" id="client-archive">Arquivar cadastro</button>':'')+'<a class="contact-btn website" href="app.html">Abrir sistema atual</a></div><section class="timeline-panel"><div class="eyebrow">HISTÓRICO DO CLIENTE</div><h4>Linha do tempo</h4><div id="client-timeline" class="timeline-content">Carregando histórico…</div></section><section class="timeline-panel task-panel"><div class="eyebrow">ACOMPANHAMENTO</div><h4>Tarefas e retornos</h4>'+(canManage?'<div class="detail-actions"><button type="button" class="contact-btn support" id="task-new">Agendar retorno</button></div>':'')+'<div id="client-task-form" hidden></div><div id="client-tasks" class="timeline-content">Carregando tarefas…</div></section>';
 renderTimeline(c);renderTasks(c);$('client-detail').hidden=false;$('client-editor').hidden=true;
 $('detail-close').addEventListener('click',function(){$('client-detail').hidden=true;selected=null});
 if(canManage){$('client-edit').addEventListener('click',function(){openEditor(c)});$('client-archive').addEventListener('click',function(){archiveClient(c)});$('task-new').addEventListener('click',function(){openTaskForm(c)})}
}
async function archiveClient(c){
 if(!canManage||clientBusy||!c||!c.id)return;
 var confirmed=window.confirm('Arquivar este cadastro? Ele sairá da lista ativa do novo CRM, mas os dados e o histórico serão preservados no banco e no sistema legado.');
 if(!confirmed)return;
 clientBusy=true;
 var btn=$('client-archive');if(btn)btn.disabled=true;
 showState('Arquivando cadastro…',false);
 try{
  var me=window.BAHIA_ME||{},stamp=new Date().toISOString();
  await window.bahiaDB.collection('clients').doc(c.id).update({crmArquivado:true,crmArquivadoAt:stamp,crmArquivadoBy:me.uid||null});
  $('client-detail').hidden=true;selected=null;
  showState('Cadastro arquivado. Os dados foram preservados.',false);
 }catch(err){
  if(btn)btn.disabled=false;
  showState('Não foi possível arquivar. Nenhuma confirmação foi recebida.',true);
 }finally{clientBusy=false}
}
function openEditor(c){
 if(!canManage){showState('Seu perfil não tem permissão para cadastrar ou editar clientes.',true);return}
 c=c||{};var isEdit=!!c.id;
 $('client-editor').innerHTML='<div class="detail-head"><div><div class="eyebrow">CADASTRO DE CLIENTE</div><h3>'+(isEdit?'Editar cliente':'Novo cliente')+'</h3></div><button type="button" class="detail-close" id="editor-close" aria-label="Fechar formulário">×</button></div><form id="client-form" class="client-form"><div class="editor-grid">'+fields.map(function(k){return '<label>'+labels[k]+'<input name="'+k+'" type="'+(k==='email'?'email':k==='dataNascimento'?'date':'text')+'" maxlength="'+(k==='nome'?160:180)+'" value="'+esc(k==='dataNascimento'?(c.dataNascimento||c.nasc||c.nascimento||c.data_nascimento||''):(c[k]||''))+'" '+(k==='nome'?'required':'')+' autocomplete="off"></label>'}).join('')+'</div><p class="editor-note">O formulário altera apenas esses campos. CPF, documentos e dados bancários permanecem no sistema atual.</p><div class="detail-actions"><button class="contact-btn support" type="submit">Salvar cadastro</button><button class="contact-btn website" type="button" id="editor-cancel">Cancelar</button></div><div id="editor-state" class="client-state" role="status"></div></form>';
 $('client-editor').hidden=false;
 function close(){ $('client-editor').hidden=true; }
 $('editor-close').addEventListener('click',close);$('editor-cancel').addEventListener('click',close);
 $('client-form').addEventListener('submit',async function(ev){
  ev.preventDefault();if(!canManage){$('editor-state').textContent='Acesso de edição não autorizado.';return}
  var data={};fields.forEach(function(k){data[k]=clean(new FormData($('client-form')).get(k))});
  if(!data.nome){$('editor-state').textContent='Informe o nome completo.';return}
  var btn=$('client-form').querySelector('[type=submit]');btn.disabled=true;$('editor-state').textContent='Salvando…';
  try{
   if(isEdit){await window.bahiaDB.collection('clients').doc(c.id).update(data)}
   else{var id='cli_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);data.id=id;data.criado=today();await window.bahiaDB.collection('clients').doc(id).set(data)}
   $('editor-state').textContent='Cadastro salvo.';close();showState('Cadastro salvo com sucesso.',false);$('client-detail').hidden=true;
  }catch(err){btn.disabled=false;$('editor-state').textContent='Não foi possível salvar. O banco pode ter bloqueado a operação pelas permissões do usuário.';showState('Falha ao salvar cadastro. Nenhum dado foi confirmado.',true)}
 });
}
function start(){
 if(!window.bahiaDB||!window.bahiaDB.collection){showState('Não foi possível iniciar a conexão com o banco.',true);return}
 if(canManage&&window.BAHIA_ME&&window.BAHIA_ME.funcao!=='agente')agentStop=window.bahiaDB.collection('agents').onSnapshot(function(snapshot){agentRecords=(snapshot.docs||[]).map(function(doc){var a=doc.data()||{};return {id:doc.id,nome:clean(a.nome)}}).filter(function(a){return !!a.id});agentsAvailable=true;refreshTaskAgentSelect()},function(){agentRecords=[];agentsAvailable=false;var select=$('task-agent');if(select){select.innerHTML='<option value="">Não foi possível carregar a equipe</option>';select.disabled=true}});
 taskStop=window.bahiaDB.collection('crm_tasks').onSnapshot(function(snapshot){taskRecords=(snapshot.docs||[]).map(function(doc){return Object.assign({},doc.data()||{},{id:doc.id})});tasksAvailable=true;if(selected)renderTasks(selected)},function(){taskRecords=[];tasksAvailable=false;if(selected)renderTasks(selected)});
 salesStop=window.bahiaDB.collection('vendas').onSnapshot(function(snapshot){salesRecords=(snapshot.docs||[]).map(function(doc){return Object.assign({},doc.data()||{},{id:doc.id})});salesAvailable=true;if(selected)renderTimeline(selected)},function(){salesRecords=[];salesAvailable=false;if(selected)renderTimeline(selected)});
 stop=window.bahiaDB.collection('clients').onSnapshot(function(snapshot){
  records=(snapshot.docs||[]).map(function(doc){var data=doc.data()||{};return Object.assign({},data,{id:doc.id,dataNascimento:data.dataNascimento||data.nasc||data.nascimento||data.data_nascimento||''})}).filter(function(c){return clean(c.nome)});
  showState('Dados carregados conforme as permissões do seu usuário.',false);render();if(deepLinkClientId){var target=records.find(function(c){return c.id===deepLinkClientId&&c.crmArquivado!==true});deepLinkClientId='';if(target){selected=target;detail(target)}else{showState('O cliente vinculado não foi encontrado ou não está disponível para seu perfil.',true)}}
 },function(){records=[];$('client-count').textContent='—';showState('Seu perfil não tem permissão para consultar esta base ou houve falha de conexão.',true);$('client-list').innerHTML=''});
}
document.addEventListener('DOMContentLoaded',async function(){
 $('client-search').addEventListener('input',render);
 $('client-list').addEventListener('click',function(e){var row=e.target.closest('[data-client-id]');if(!row)return;selected=records.find(function(c){return c.id===row.dataset.clientId});detail(selected)});
 try{
  var user=await window.claude.use('user');if(!user)return;
  canManage=!!(user.canManageClients&&user.canManageClients());
  if(canManage){$('client-new').hidden=false;$('access-tag').textContent='Edição: equipe';$('client-new').addEventListener('click',function(){openEditor(null)})}
  start();
 }catch(e){showState('Não foi possível validar sua sessão. Entre novamente no sistema.',true)}
});
window.addEventListener('beforeunload',function(){if(typeof stop==='function')stop();if(typeof salesStop==='function')salesStop();if(typeof taskStop==='function')taskStop();if(typeof agentStop==='function')agentStop()});
})();