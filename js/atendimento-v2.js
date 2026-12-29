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
function exportConversationPdf(){
 var c=chatById(selected);if(!c)return;
 var key=clean(c.chat||c.id);
 var list=messages.filter(function(m){return clean(m.chat)===key}).concat(outbox.filter(function(m){return clean(m.chat)===key})).sort(function(a,b){return clean(a.ts||a.criadoEm||a.enviadaEm).localeCompare(clean(b.ts||b.criadoEm||b.enviadaEm))});
 if(!list.length){$('send-state').textContent='Não há mensagens para exportar.';return}
 var rows=list.map(function(m){
  var outgoing=m.direcao==='saida'||m.status==='pendente'||m.status==='enviada'||m.status==='erro';
  var who=outgoing?'BahiaCred / atendente':(c.nome||'Cliente');
  var stamp=m.ts||m.criadoEm||m.enviadaEm||'';
  var d=stamp?new Date(stamp):null;
  var when=d&&!isNaN(d.getTime())?d.toLocaleString('pt-BR'):'Data não disponível na origem';
  var status=m.status==='pendente'?' · Na fila':m.status==='erro'?' · Falha no envio':m.status==='enviada'?' · Enviada':'';
  return '<article><header>'+escapeHtml(who)+'</header><time>'+escapeHtml(when+status)+'</time><p>'+escapeHtml(m.texto||m.text||'[Mensagem sem conteúdo textual]')+'</p></article>';
 }).join('');
 var title='Registro de conversa - '+(c.nome||c.fone||'Cliente');
 var doc='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>'+escapeHtml(title)+'</title><style>@page{size:A4;margin:18mm}body{font:12px Arial,sans-serif;color:#18213b}h1{font-size:19px;margin:0 0 6px} .meta{color:#59627a;font-size:10px;margin-bottom:18px}article{border:1px solid #dce1eb;border-radius:7px;padding:9px 11px;margin:0 0 9px;break-inside:avoid}article header{font-weight:bold;margin-bottom:4px}time{font-size:9px;color:#68738a}p{white-space:pre-wrap;overflow-wrap:anywhere;margin:7px 0 0;line-height:1.45}.notice{font-size:9px;color:#59627a;margin-top:18px;border-top:1px solid #dce1eb;padding-top:8px}@media print{body{print-color-adjust:exact}}</style></head><body><h1>'+escapeHtml(title)+'</h1><div class="meta">Telefone: '+escapeHtml(c.fone||'Não informado')+' · Exportado em '+escapeHtml(new Date().toLocaleString('pt-BR'))+' · Mensagens: '+list.length+'</div>'+rows+'<div class="notice">Exportação gerada a partir dos registros disponíveis no CRM. O conteúdo original da conversa não foi alterado. Mensagens sem data válida na origem são identificadas como “Data não disponível na origem”. Este documento, isoladamente, não certifica autoria, entrega ou validade jurídica.</div><script>window.addEventListener("load",function(){window.print()})<\/script></body></html>';
 var win=window.open('','_blank');if(!win){$('send-state').textContent='O navegador bloqueou a janela. Permita pop-ups para gerar o PDF.';$('send-state').className='send-state error';return}
 win.document.open();win.document.write(doc);win.document.close();
 $('send-state').textContent='Conversa preparada. Na impressão, escolha “Salvar como PDF”. O anexo automático à proposta ainda depende da área segura de evidências.';
 $('send-state').className='send-state';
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
 $('chat-search').addEventListener('input',renderChats);$('chat-filter').addEventListener('change',renderChats);$('message-form').addEventListener('submit',sendMessage);$('export-chat-pdf').addEventListener('click',exportConversationPdf);
 $('chat-status').addEventListener('change',function(){updateChat({status:$('chat-status').value,updatedAt:new Date().toISOString()})});
 $('chat-agent').addEventListener('change',function(){updateChat({agenteId:$('chat-agent').value||null,updatedAt:new Date().toISOString()})});
 $('claim-chat').addEventListener('click',function(){if(myAgent)updateChat({agenteId:myAgent,status:'Em atendimento',updatedAt:new Date().toISOString()})});
 try{var user=await window.claude.use('user');if(!user)return;start()}catch(e){state('Não foi possível iniciar. Entre novamente no sistema.',true)}
});
})();