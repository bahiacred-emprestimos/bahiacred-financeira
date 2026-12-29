(function(){
'use strict';
var contracts=[
 {id:'demo-01',client:'Cliente demonstração 01',bank:'Facta',product:'INSS · Consignado',paid:10,total:84,rule:'Pendente de validação',state:'near'},
 {id:'demo-02',client:'Cliente demonstração 02',bank:'iCred',product:'FGTS · Antecipação',paid:5,total:10,rule:'Pendente de validação',state:'pending'},
 {id:'demo-03',client:'Cliente demonstração 03',bank:'C6 Bank',product:'INSS · Refinanciamento',paid:18,total:84,rule:'Pendente de validação',state:'pending'},
 {id:'demo-04',client:'Cliente demonstração 04',bank:'Banrisul',product:'INSS · Portabilidade',paid:11,total:96,rule:'Pendente de validação',state:'near'}
];
var rules=[
 {bank:'Facta',product:'INSS / FGTS / CLT',source:'Fonte oficial ainda não vinculada.',status:'Aguardando validação'},
 {bank:'iCred',product:'INSS / FGTS',source:'Documentação e retorno de API precisam ser conferidos.',status:'Aguardando validação'},
 {bank:'C6 Bank',product:'Produtos habilitados',source:'Critérios por convênio e modalidade não cadastrados.',status:'Aguardando validação'},
 {bank:'Banco Mercantil',product:'Produtos habilitados',source:'Critérios por convênio e modalidade não cadastrados.',status:'Aguardando validação'},
 {bank:'Banrisul',product:'Produtos habilitados',source:'Critérios por convênio e modalidade não cadastrados.',status:'Aguardando validação'},
 {bank:'Happy Consig',product:'Produtos habilitados',source:'Critérios por convênio e modalidade não cadastrados.',status:'Aguardando validação'}
];
function $(id){return document.getElementById(id)}
function renderAlerts(){
 var filter=$('alert-filter').value;
 var items=contracts.filter(function(c){return filter==='all'||(filter==='near'&&c.state==='near')||(filter==='pending'&&c.state==='pending')});
 $('opportunity-list').innerHTML=items.map(function(c){
  var pending=c.state==='pending';
  return '<article class="opportunity '+(pending?'pending':'')+'"><strong>'+c.client+'</strong><p>'+c.bank+' · '+c.product+' · '+c.paid+' de '+c.total+' parcelas registradas como pagas no exemplo.</p><div class="opportunity-meta"><span>'+(pending?'Regra não confirmada':'Próximo marco ilustrativo')+'</span><span>Conferir no banco antes de ofertar</span></div></article>';
 }).join('')||'<div class="birthday-empty">Nenhum alerta para este filtro.</div>';
}
function renderContracts(){
 $('contract-rows').innerHTML=contracts.map(function(c){
  return '<tr><td><strong>'+c.client+'</strong><small>ID demonstração: '+c.id+'</small></td><td>'+c.bank+'<br>'+c.product+'</td><td>'+c.paid+' / '+c.total+'</td><td>'+c.rule+'</td><td><span class="status-tag '+(c.state==='near'?'near':'')+'">'+(c.state==='near'?'Conferir marco':'Regra pendente')+'</span></td></tr>';
 }).join('');
}
function renderRules(){
 $('bank-rules').innerHTML=rules.map(function(r){
  return '<article class="rule-card"><h4>'+r.bank+'</h4><p><strong>Produtos:</strong> '+r.product+'</p><p><strong>Fonte:</strong> '+r.source+'</p><span class="rule-state">'+r.status+'</span></article>';
 }).join('');
}
document.addEventListener('DOMContentLoaded',async function(){
 try{var user=await window.claude.use('user');if(!user)return;}catch(e){return;}
 $('alert-filter').addEventListener('change',renderAlerts);
 renderAlerts();renderContracts();renderRules();
});
})();