(function(){
'use strict';
var $=function(id){return document.getElementById(id)},records=[],stop=null,selected=null;
var labels={nome:'Nome',tel:'Telefone',email:'E-mail',cidade:'Cidade',uf:'Estado',convenio:'Convênio',empresa:'Empresa / órgão',criado:'Cadastro'};
function clean(v){return String(v==null?'':v).trim()}
function esc(v){return clean(v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function phoneUrl(v){var d=clean(v).replace(/\\D/g,'');if(!d)return '';return 'https://wa.me/'+(d.length<=11?'55'+d:d)}
function date(v){if(!v)return '—';var s=String(v).slice(0,10);if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s.split('-').reverse().join('/');return s}
function showState(message,error){$('client-state').textContent=message;$('client-state').className='client-state'+(error?' error':'')}
function searchable(c){return [c.nome,c.tel,c.cidade,c.uf,c.convenio,c.email].map(clean).join(' ').toLocaleLowerCase('pt-BR')}
function render(){
 var q=clean($('client-search').value).toLocaleLowerCase('pt-BR');
 var list=records.filter(function(c){return !q||searchable(c).includes(q)}).sort(function(a,b){return clean(a.nome).localeCompare(clean(b.nome),'pt-BR')});
 $('client-count').textContent=String(records.length);
 if(!list.length){$('client-list').innerHTML='<div class="empty-client">'+(records.length?'Nenhum cliente corresponde à pesquisa.':'Nenhum registro disponível para este perfil.')+'</div>';return}
 $('client-list').innerHTML=list.map(function(c){
  var place=[clean(c.cidade),clean(c.uf)].filter(Boolean).join(' / ');
  return '<button class="client-row" type="button" data-client-id="'+esc(c.id)+'"><span class="client-avatar">'+esc((clean(c.nome)||'?').charAt(0).toUpperCase())+'</span><span class="client-main"><strong>'+esc(c.nome||'Cliente sem nome')+'</strong><small>'+esc(c.tel||'Telefone não informado')+(place?' · '+esc(place):'')+'</small></span><span class="client-convenio">'+esc(c.convenio||'Sem convênio')+'</span><span class="client-arrow">›</span></button>';
 }).join('');
}
function detail(c){
 if(!c){$('client-detail').hidden=true;return}
 var fields=['nome','tel','email','cidade','uf','convenio','empresa','criado'];
 $('client-detail').innerHTML='<div class="detail-head"><div><div class="eyebrow">FICHA RESUMIDA</div><h3>'+esc(c.nome||'Cliente')+'</h3></div><button type="button" class="detail-close" id="detail-close" aria-label="Fechar ficha">×</button></div><div class="detail-grid">'+fields.filter(function(k){return clean(c[k])}).map(function(k){return '<div class="detail-field"><small>'+labels[k]+'</small><strong>'+esc(k==='criado'?date(c[k]):c[k])+'</strong></div>'}).join('')+'</div><div class="detail-actions">'+(c.tel?'<a class="contact-btn support" target="_blank" rel="noopener noreferrer" href="https://wa.me/55'+clean(c.tel).replace(/\D/g,'')+'">Abrir WhatsApp</a>':'')+'<a class="contact-btn website" href="app.html">Abrir sistema atual</a></div>';
 $('client-detail').hidden=false;
 $('detail-close').addEventListener('click',function(){$('client-detail').hidden=true;selected=null});
}
function start(){
 if(!window.bahiaDB||!window.bahiaDB.collection){showState('Não foi possível iniciar a conexão com o banco.',true);return}
 stop=window.bahiaDB.collection('clients').onSnapshot(function(snapshot){
  records=(snapshot.docs||[]).map(function(doc){var data=doc.data()||{};return Object.assign({},data,{id:doc.id})}).filter(function(c){return clean(c.nome)});
  showState('Dados carregados conforme as permissões do seu usuário.',false);render();
 },function(){records=[];$('client-count').textContent='—';showState('Seu perfil não tem permissão para consultar esta base ou houve falha de conexão.',true);$('client-list').innerHTML=''});
}
document.addEventListener('DOMContentLoaded',async function(){
 $('client-search').addEventListener('input',render);
 $('client-list').addEventListener('click',function(e){var row=e.target.closest('[data-client-id]');if(!row)return;selected=records.find(function(c){return c.id===row.dataset.clientId});detail(selected)});
 try{var user=await window.claude.use('user');if(!user)return;start()}catch(e){showState('Não foi possível validar sua sessão. Entre novamente no sistema.',true)}
});
window.addEventListener('beforeunload',function(){if(typeof stop==='function')stop()});
})();