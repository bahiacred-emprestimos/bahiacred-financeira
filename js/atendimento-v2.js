(function(){
'use strict';
var $=function(id){return document.getElementById(id)},chats=[],messages=[],agents=[],outbox=[],selected='',role='',myAgent='',stops=[],busy=false,canManage=false;
function clean(v){return String(v==null?'':v).trim()}
function esc(v){return clean(v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function state(v,error){$('inbox-state').textContent=v;$('inbox-state').className='inbox-state'+(error?' error':'')}
function time(v){if(!v)return '';var d=new Date(v);return isNaN(d.getTime())?String(v):d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}
function chatById(id){return chats.find(function(c){return c.id===id})}
function visibleChats(){var q=clean($('chat-search').value).toLocaleLowerCase('pt-BR'),f=$('chat-filter').value;return chats.filter(function(c){var mine=myAgent&&clean(c.agenteId)===myAgent,unassigned=!clean(c.agenteId),done=c.status==='Finalizado',unread=Number(c.naoLidas||0)>0,hay=(clean(c.nome)+' '+clean(c.fone)).toLocaleLowerCase('pt-BR');return (!q||hay.includes(q))&&(f==='all'||(f==='mine'&&mine)||(f==='unassigned'&&unassigned)||(f==='unread'&&unread)||(f==='open'&&!done)||(f==='done'&&done))}).sort(function(a,b){return clean(b.ultimoTs).localeCompare(clean(a.ultimoTs))})}
function renderCounts(){$('count-open').textContent=String(chats.filter(function(c){return c.status!=='Finalizado'}).length);$('count-unread').textContent=String(chats.reduce(function(n,c){return n+Number(c.naoLidas||0)},0));$('count-done').textContent=String(chats.filter(function(c){return c.status==='Finalizado'}).length)}
function renderChats(){renderCounts();var items=visibleChats();if(!items.length){$('conversation-list').innerHTML='<div class="inbox-empty">'+(chats.length?'Nenhuma conversa corresponde ao filtro.':'Nenhuma conversa disponível para este perfil.')+'</div>';return}
 $('conversation-list').innerHTML=items.map(function(c){var id=c.id||c.chat,unread=Number(c.naoLidas||0)>0;return '<button type="button" class="conversation-row '+(id===selected?'selected':'')+'" data-chat="'+esc(id)+'"><span class="conversation-avatar">'+esc((clean(c.nome)||clean(c.fone)||'?').charAt(0).toUpperCase())+'</span><span class="conversation-main"><span class="conversation-line"><strong>'+esc(c.nome||c.fone||'Contato')+'</strong><small>'+esc(time(c.ultimoTs))+'</small></span><span class="conversation-preview">'+esc(c.ultimo||'Sem mensagens')+'</span><span class="conversation-meta"><small>'+esc(c.status||'Novo')+(c.agenteId?' · Com responsável':' · Sem responsável')+'</small>'+(unread?'<i class="unread-dot" title="Não lida"></i>':'')+'</span></span></button>'}).join('');
 $('conversation-list').querySelectorAll('[data-chat]').forEach(function(b){b.addEventListener('click',function(){openChat(b.getAttribute('data-chat'))})});
}
function renderMessages(){var c=chatById(selected);if(!c)return;var list=messages.filter(function(m){return clean(m.chat)===clean(c.chat||c.id)}).concat(outbox.filter(function(m){return clean(m.chat)===clean(c.chat||c.id)&&(m.status==='pendente'||m.status==='erro')})).sort(function(a,b){return clean(a.ts||a.criadoEm||a.enviadaEm).localeCompare(clean(b.ts||b.criadoEm||b.enviadaEm))});
 $('message-list').innerHTML=list.length?list.map(function(m){var outgoing=m.direcao==='saida'||m.status==='pendente'||m.status==='enviada'||m.status==='erro';return '<article class="message-bubble '+(outgoing?'out':'')+'"><p>'+esc(m.texto||'')+'</p><small>'+esc(time(m.ts||m.criadoEm||m.enviadaEm))+(m.status==='pendente'?' · Na fila':m.status==='erro'?' · Falha no envio':m.status==='enviada'?' · Enviada':'')+'</small></article>'}).join(''):'<div class="inbox-empty">Nenhuma mensagem encontrada para esta conversa.</div>';
 $('message-list').scrollTop=$('message-list').scrollHeight;
}
function proposalLabel(p){return [p.banco||'Banco não informado',p.produto||'Operação',p.ade?'ADE '+p.ade:'',p.statusProp||p.status||'',p._needsClientLink?'Vínculo será validado pelo CPF':''].filter(Boolean).join(' · ')}
async function exportConversationPdf(){
 var c=chatById(selected);if(!c)return;
 if(!c.clienteId){$('send-state').textContent='Esta conversa ainda não está vinculada a um cadastro de cliente. Faça o vínculo do cliente antes de anexar evidências.';$('send-state').className='send-state error';return}
 var list=messages.filter(function(m){return clean(m.chat)===clean(c.chat||c.id)}).concat(outbox.filter(function(m){return clean(m.chat)===clean(c.chat||c.id)&&(m.status==='pendente'||m.status==='erro')})).sort(function(a,b){return clean(a.ts||a.criadoEm||a.enviadaEm).localeCompare(clean(b.ts||b.criadoEm||b.enviadaEm))});
 if(!list.length){$('send-state').textContent='Não há mensagens para exportar.';return}
 $('send-state').textContent='Localizando as operações deste cliente…';$('send-state').className='send-state';
 try{
  var clients=await window.bahiaDB.listClientsForEvidence();
  var clientSel=$('evidence-client'),sel=$('evidence-proposal'),sales=[];
  clientSel.innerHTML='<option value="">Selecione o cliente</option>'+clients.map(function(p){return '<option value="'+escapeHtml(p.id)+'">'+escapeHtml((p.nome||'Cliente sem nome')+(p.tel?' · '+p.tel:''))+'</option>'}).join('');
  if(c.clienteId)clientSel.value=String(c.clienteId);
  async function refreshSales(clientId){
   sel.disabled=true;sel.innerHTML='<option value="">Carregando operações…</option>';sales=[];
   if(!clientId){sel.innerHTML='<option value="">Selecione primeiro o cliente</option>';return}
   sales=await window.bahiaDB.listSalesForClient(clientId);
   sel.innerHTML='<option value="">Selecione uma operação</option>'+sales.map(function(p,i){return '<option value="'+i+'">'+escapeHtml(proposalLabel(p))+'</option>'}).join('');
   sel.disabled=!sales.length;
   if(!sales.length)sel.innerHTML='<option value="">Nenhuma operação vinculada a este cadastro</option>';
  }
  await refreshSales(clientSel.value);
  clientSel.onchange=function(){refreshSales(clientSel.value).catch(function(e){$('evidence-state').textContent=e.message||'Falha ao localizar operações.'})};
  $('evidence-help').textContent=c.clienteId?'Confira o cadastro e selecione a operação.':'Esta conversa ainda não tem cliente vinculado. Selecione o cadastro correto para continuar.';
  $('evidence-dialog').showModal();
  $('evidence-confirm').onclick=async function(){
   var index=Number(sel.value);if(sel.value===''||!sales[index]){$('evidence-state').textContent='Selecione uma operação.';return}
   $('evidence-confirm').disabled=true;$('evidence-state').textContent='Preparando PDF e anexando ao dossiê…';
   try{
    var blob=buildConversationPdf(c,list);
    var name='conversa-'+String(c.fone||c.id).replace(/[^0-9a-z-]/gi,'')+'-'+new Date().toISOString().slice(0,10)+'.pdf';
    var chosenClient=clientSel.value;
    var saved=await window.bahiaDB.attachProposalEvidence(sales[index],chosenClient,blob,{chatId:c.chat||c.id,originalName:name,description:'Histórico de atendimento WhatsApp — '+(c.nome||'Cliente')});
    if(!c.clienteId){await window.bahiaDB.collection('wa_chats').doc(c.id).update({clienteId:chosenClient,clienteVinculadoEm:new Date().toISOString()});c.clienteId=chosenClient;}
    $('evidence-dialog').close();$('send-state').textContent='PDF anexado ao dossiê da operação '+(sales[index].ade||sales[index].id)+'. Hash SHA-256 registrado.';$('send-state').className='send-state';
   }catch(e){$('evidence-state').textContent=(e&&e.message)||'Não foi possível anexar o PDF.';$('evidence-state').className='send-state error'}
   finally{$('evidence-confirm').disabled=false}
  };
 }catch(e){$('send-state').textContent=(e&&e.message)||'Não foi possível localizar as operações.';$('send-state').className='send-state error'}
}
function buildConversationPdf(c,list){
 if(!window.jspdf||!window.jspdf.jsPDF)throw new Error('O gerador de PDF não carregou. Atualize a página e tente novamente.');
 var pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),pageW=210,margin=16,y=18;
 function textLine(txt,size,bold,color){pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);if(color)pdf.setTextColor.apply(pdf,color);var lines=pdf.splitTextToSize(String(txt||''),pageW-margin*2);lines.forEach(function(line){if(y>278){pdf.addPage();y=18}pdf.text(line,margin,y);y+=size*.48+1.8})}
 textLine('BAHIACRED SOLUÇÕES FINANCEIRAS',9,true,[7,20,91]);y+=2;
 textLine('Registro de conversa — WhatsApp',16,true,[7,20,91]);y+=2;
 textLine('Cliente: '+(c.nome||'Não informado'),10,true,[35,43,60]);
 textLine('Telefone: '+(c.fone||'Não informado'),9,false,[80,88,105]);
 textLine('Exportado em: '+new Date().toLocaleString('pt-BR')+' | Mensagens: '+list.length,9,false,[80,88,105]);y+=5;
 list.forEach(function(m){
  if(y>264){pdf.addPage();y=18}
  var outgoing=m.direcao==='saida'||m.status==='pendente'||m.status==='enviada'||m.status==='erro';
  var who=outgoing?(m.atendente||'BahiaCred / atendente'):(m.nomeContato||c.nome||'Cliente');
  var stamp=m.ts||m.criadoEm||m.enviadaEm||'';
  var d=stamp?new Date(stamp):null;
  var when=d&&!isNaN(d.getTime())?d.toLocaleString('pt-BR'):'Data não disponível na origem';
  var status=m.status==='pendente'?' · Na fila':m.status==='erro'?' · Falha no envio':m.status==='enviada'?' · Enviada':'';
  textLine(who+' — '+when+status,8,true,outgoing?[174,75,0]:[7,20,91]);
  textLine(m.texto||m.text||'[Mensagem sem conteúdo textual]',9,false,[35,43,60]);y+=3;
 });
 y+=3;textLine('Documento gerado a partir dos registros disponíveis no CRM. O histórico original não foi alterado. Datas ausentes na origem permanecem identificadas como indisponíveis. Este arquivo não certifica, isoladamente, autoria, entrega ou validade jurídica.',7,false,[90,96,110]);
 return pdf.output('blob');
}
function escapeHtml(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function agentOptions(c){return '<option value="">Sem responsável</option>'+agents.map(function(a){return '<option value="'+esc(a.id)+'" '+(clean(c.agenteId)===clean(a.id)?'selected':'')+'>'+esc(a.nome||'Agente')+'</option>'}).join('')}
function openChat(id){var c=chatById(id);if(!c)return;selected=id;if(Number(c.naoLidas||0)>0)updateChat({naoLidas:0,ultimaLeituraEm:new Date().toISOString()});$('chat-empty').hidden=true;$('chat-active').hidden=false;$('export-chat-pdf').disabled=false;$('chat-name').textContent=c.nome||'Contato';$('chat-phone').textContent=c.fone||'';
 $('chat-status').value=c.status||'Novo';$('message-text').disabled=c.status==='Finalizado';$('message-send').disabled=c.status==='Finalizado';$('message-text').placeholder=c.status==='Finalizado'?'Atendimento finalizado. Altere o status para responder.':'Digite sua mensagem…';$('chat-agent').hidden=!canManage;$('chat-agent').innerHTML=agentOptions(c);$('claim-chat').hidden=role!=='agente'||!!clean(c.agenteId);$('send-state').textContent='';renderChats();renderMessages();
}
async function updateChat(patch){var c=chatById(selected);if(!c||busy)return;busy=true;try{await window.bahiaDB.collection('wa_chats').doc(c.id).update(patch);$('send-state').textContent='Atendimento atualizado.'}catch(e){$('send-state').textContent='Não foi possível atualizar. Verifique as permissões.';$('send-state').className='send-state error'}finally{busy=false}}
async function sendMessage(ev){ev.preventDefault();var c=chatById(selected),text=clean($('message-text').value);if(!c||!text||busy)return;var btn=$('message-send');busy=true;btn.disabled=true;$('send-state').className='send-state';$('send-state').textContent='Colocando mensagem na fila…';try{var id='out_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),me=window.BAHIA_ME||{};await window.bahiaDB.collection('wa_out').doc(id).set({chat:c.chat||c.id,text:text,texto:text,status:'pendente',atendente:me.uid||'',createdBy:me.uid||'',agenteId:c.agenteId||myAgent||null,criadoEm:new Date().toISOString()});$('message-text').value='';$('send-state').textContent='Mensagem enfileirada. A entrega depende da ponte WhatsApp estar conectada.'}catch(e){$('send-state').textContent='Falha ao enfileirar. Nenhuma mensagem foi confirmada.';$('send-state').className='send-state error'}finally{busy=false;btn.disabled=false}}
function start(){var me=window.BAHIA_ME||{};role=me.funcao||'';myAgent=clean(me.agent);canManage=['admin','supervisao'].includes(role);
 if(role==='financeiro'){$('chat-active').hidden=true;$('chat-empty').innerHTML='<h3>Acesso não autorizado</h3><p>O perfil financeiro não possui acesso à central de atendimento.</p>';$('inbox-state').textContent='Acesso bloqueado para este perfil.';return}
 stops.push(window.bahiaDB.collection('wa_chats').onSnapshot(function(s){chats=(s.docs||[]).map(function(d){return Object.assign({},d.data()||{},{id:d.id})});state('Caixa de entrada atualizada conforme seu perfil.',false);renderChats();if(selected&&chatById(selected))openChat(selected)},function(){state('Não foi possível ler as conversas. Verifique as permissões da central.',true)}));
 stops.push(window.bahiaDB.collection('wa_msgs').onSnapshot(function(s){messages=(s.docs||[]).map(function(d){return Object.assign({},d.data()||{},{id:d.id})});if(selected)renderMessages()},function(){state('Mensagens indisponíveis para este perfil.',true)}));
 stops.push(window.bahiaDB.collection('wa_out').onSnapshot(function(s){outbox=(s.docs||[]).map(function(d){return Object.assign({},d.data()||{},{id:d.id})});if(selected)renderMessages()},function(){}));
 if(canManage)stops.push(window.bahiaDB.collection('agents').onSnapshot(function(s){agents=(s.docs||[]).map(function(d){return Object.assign({},d.data()||{},{id:d.id})});if(selected)openChat(selected)},function(){}));
}
window.addEventListener('beforeunload',function(){stops.forEach(function(fn){if(typeof fn==='function')try{fn()}catch(e){}})});
window.addEventListener('DOMContentLoaded',async function(){
 $('chat-search').addEventListener('input',renderChats);$('chat-filter').addEventListener('change',renderChats);$('message-form').addEventListener('submit',sendMessage);$('export-chat-pdf').addEventListener('click',exportConversationPdf);$('evidence-cancel').addEventListener('click',function(){$('evidence-dialog').close()});
 $('chat-status').addEventListener('change',function(){updateChat({status:$('chat-status').value,updatedAt:new Date().toISOString()})});
 $('chat-agent').addEventListener('change',function(){updateChat({agenteId:$('chat-agent').value||null,updatedAt:new Date().toISOString()})});
 $('claim-chat').addEventListener('click',function(){if(myAgent)updateChat({agenteId:myAgent,status:'Em atendimento',updatedAt:new Date().toISOString()})});
 try{var user=await window.claude.use('user');if(!user)return;start()}catch(e){state('Não foi possível iniciar. Entre novamente no sistema.',true)}
});
})();