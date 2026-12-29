(function(){
  'use strict';
  var $=function(id){return document.getElementById(id)};
  var unsubscribers=[];
  var labels={admin:'Administrador',financeiro:'Financeiro',supervisao:'Supervisão',agente:'Agente'};
  function setText(id,value){var el=$(id);if(el)el.textContent=value}
  function subscribeCount(collection,target){
    var el=$(target); if(!el)return;
    try{
      var stop=window.bahiaDB.collection(collection).onSnapshot(function(snapshot){
        setText(target,String((snapshot.docs||[]).length));
        el.dataset.state='ok';
      },function(){
        setText(target,'—');
        el.title='Não foi possível consultar esta informação com o perfil atual.';
      });
      if(typeof stop==='function')unsubscribers.push(stop);
    }catch(e){setText(target,'—')}
  }
  var birthdayMode='today',clientRecords=[];
  function birthdayDate(c){
    var raw=c.dataNascimento||c.nasc||c.nascimento||c.data_nascimento||'';
    var s=String(raw).slice(0,10),m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(m)return {month:Number(m[2]),day:Number(m[3])};
    m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if(m)return {month:Number(m[2]),day:Number(m[1])};
    return null;
  }
  function birthdayPhone(v){var d=String(v||'').replace(/\D/g,'');if(d.length<10)return '';return d.length<=11?'55'+d:d;}
  function birthdayMessage(name){
    var first=String(name||'').trim().split(/\s+/)[0]||'';
    return 'Olá, '+first+'! 🎉 A equipe BahiaCred deseja a você um feliz aniversário! Que seu novo ciclo seja cheio de saúde, paz, conquistas e alegrias. Conte sempre com a gente! 💙🧡';
  }
  function safeText(v){return String(v==null?'':v).replace(/[&<>"']/g,function(x){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]})}
  function renderBirthdays(){
    var now=new Date(),month=now.getMonth()+1,day=now.getDate();
    var items=clientRecords.filter(function(c){
      if(c.crmArquivado===true)return false;
      var d=birthdayDate(c);return !!d&&d.month===month&&(birthdayMode==='month'||d.day===day);
    }).sort(function(a,b){
      var da=birthdayDate(a),db=birthdayDate(b);return da.day-db.day||String(a.nome||'').localeCompare(String(b.nome||''),'pt-BR');
    });
    var summary=$('birthday-summary'),list=$('birthday-list');if(!summary||!list)return;
    summary.textContent=birthdayMode==='today'?(items.length?items.length+' cliente(s) fazem aniversário hoje.':'Nenhum aniversário cadastrado para hoje.'):(items.length?items.length+' aniversário(s) neste mês.':'Nenhum aniversário cadastrado neste mês.');
    if(!items.length){list.innerHTML='<div class="birthday-empty">Quando houver aniversários cadastrados, eles aparecerão aqui.</div>';return;}
    list.innerHTML=items.map(function(c){
      var d=birthdayDate(c),phone=birthdayPhone(c.tel),msg=birthdayMessage(c.nome);
      var link=phone?'https://wa.me/'+phone+'?text='+encodeURIComponent(msg):'';
      return '<article class="birthday-item"><div class="birthday-avatar">🎂</div><div class="birthday-person"><strong>'+safeText(c.nome||'Cliente')+'</strong><small>'+(birthdayMode==='month'?'Dia '+String(d.day).padStart(2,'0')+'/'+String(d.month).padStart(2,'0')+' · ':'')+(c.tel?'WhatsApp disponível':'Telefone não informado')+'</small></div>'+(link?'<a class="birthday-send" href="'+link+'" target="_blank" rel="noopener noreferrer">Preparar mensagem ↗</a>':'<span class="birthday-missing">Completar telefone</span>')+'</article>';
    }).join('');
  }
  function subscribeBirthdays(){
    try{
      var stop=window.bahiaDB.collection('clients').onSnapshot(function(snapshot){
        clientRecords=(snapshot.docs||[]).map(function(doc){return Object.assign({},doc.data()||{},{id:doc.id})});
        renderBirthdays();
      },function(){
        clientRecords=[];var summary=$('birthday-summary'),list=$('birthday-list');
        if(summary)summary.textContent='Não foi possível consultar os aniversários com este perfil.';
        if(list)list.innerHTML='';
      });
      if(typeof stop==='function')unsubscribers.push(stop);
    }catch(e){setText('birthday-summary','Aniversários indisponíveis no momento.')}
  }
  function start(){
    var me=window.BAHIA_ME||{};
    setText('profile-role',labels[me.funcao]||'Usuário');
    setText('profile-initial',(labels[me.funcao]||'U').charAt(0));
    setText('load-state','Painel conectado. Os indicadores respeitam as permissões do seu usuário.');
    subscribeCount('clients','count-clients');
    subscribeCount('leads','count-leads');
    subscribeCount('vendas','count-vendas');
    subscribeCount('agents','count-agents');
    subscribeBirthdays();
    $('birthday-today').addEventListener('click',function(){birthdayMode='today';$('birthday-today').classList.add('active');$('birthday-month').classList.remove('active');$('birthday-today').setAttribute('aria-pressed','true');$('birthday-month').setAttribute('aria-pressed','false');renderBirthdays()});
    $('birthday-month').addEventListener('click',function(){birthdayMode='month';$('birthday-month').classList.add('active');$('birthday-today').classList.remove('active');$('birthday-month').setAttribute('aria-pressed','true');$('birthday-today').setAttribute('aria-pressed','false');renderBirthdays()});
  }
  window.addEventListener('beforeunload',function(){unsubscribers.forEach(function(fn){try{fn()}catch(e){}})});
  window.addEventListener('DOMContentLoaded',async function(){
    try{
      var user=await window.claude.use('user');
      if(!user)return;
      start();
    }catch(e){
      setText('load-state','Não foi possível iniciar o painel. Entre novamente no sistema.');
      console.error('BahiaCred CRM foundation:',e);
    }
  });
})();