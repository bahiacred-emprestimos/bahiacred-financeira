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
  function start(){
    var me=window.BAHIA_ME||{};
    setText('profile-role',labels[me.funcao]||'Usuário');
    setText('profile-initial',(labels[me.funcao]||'U').charAt(0));
    setText('load-state','Painel conectado. Os indicadores respeitam as permissões do seu usuário.');
    subscribeCount('clients','count-clients');
    subscribeCount('leads','count-leads');
    subscribeCount('vendas','count-vendas');
    subscribeCount('agents','count-agents');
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