// Adaptador: mantém a mesma API que o sistema usava (db.collection(x).doc(y).set/get/update/delete/onSnapshot)
// e guarda tudo numa única tabela "docs" no Supabase (col, id, data jsonb).
(function () {
  var cfg = window.BAHIA_CONFIG || {};
  if (!window.supabase || !cfg.supabaseUrl || cfg.supabaseUrl.indexOf('COLE_AQUI') === 0) {
    console.error('Supabase não configurado: preencha js/config.js');
    return;
  }
  var sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  var listeners = {}; // coleção -> [fn]

  function split(path) {
    var p = String(path).split('/');
    return { col: p[0], id: p.slice(1).join('/') };
  }
  function snapCol(col) {
    return sb.from('docs').select('id,data').eq('col', col).then(function (r) {
      if (r.error) throw r.error;
      return (r.data || []).map(function (row) {
        return { id: row.id, data: function () { return row.data; } };
      });
    });
  }
  function notify(col) {
    (listeners[col] || []).forEach(function (fn) {
      snapCol(col).then(function (docs) { fn({ docs: docs }); })
        .catch(function (e) { console.error(e); });
    });
  }
  // Atualização em tempo real: quando qualquer linha muda, recarrega a coleção afetada
  sb.channel('docs-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, function (payload) {
      var row = payload.new || payload.old || {};
      if (row.col) notify(row.col);
    })
    .subscribe();

  function docRef(col, id) {
    return {
      id: id,
      set: function (obj) {
        return sb.from('docs').upsert({ col: col, id: id, data: obj, updated_at: new Date().toISOString() })
          .then(function (r) { if (r.error) throw r.error; });
      },
      update: function (obj) {
        return this.get().then(function (d) {
          var merged = Object.assign({}, d.exists ? d.data() : {}, obj);
          return docRef(col, id).set(merged);
        });
      },
      delete: function () {
        return sb.from('docs').delete().eq('col', col).eq('id', id)
          .then(function (r) { if (r.error) throw r.error; });
      },
      get: function () {
        return sb.from('docs').select('data').eq('col', col).eq('id', id).maybeSingle()
          .then(function (r) {
            if (r.error) throw r.error;
            var row = r.data;
            return { exists: !!row, data: function () { return row ? row.data : undefined; } };
          });
      },
      onSnapshot: function (cb, onErr) {
        var fn = function (s) {
          var d = (s.docs || []).find(function (x) { return x.id === id; });
          cb({ exists: !!d, data: function () { return d ? d.data() : undefined; } });
        };
        return collectionOn(col, fn, onErr);
      }
    };
  }

  function collectionOn(col, fn, onErr) {
    listeners[col] = listeners[col] || [];
    listeners[col].push(fn);
    snapCol(col).then(function (docs) { fn({ docs: docs }); }).catch(function (e) { if (onErr) onErr(e); });
    return function () {
      listeners[col] = (listeners[col] || []).filter(function (x) { return x !== fn; });
    };
  }

  var db = {
    collection: function (name) {
      return {
        doc: function (id) { return docRef(name, String(id)); },
        onSnapshot: function (cb, onErr) { return collectionOn(name, cb, onErr); }
      };
    },
    doc: function (path) {
      var r = split(path);
      return docRef(r.col, r.id);
    }
  };
  // Login: o app só carrega depois de entrar com e-mail e senha do Supabase.
  db.signIn = function (email, senha) {
    return sb.auth.signInWithPassword({ email: email, password: senha }).then(function (r) {
      if (r.error) throw r.error; return r.data;
    });
  };
  db.signOut = function () { return sb.auth.signOut(); };
  // Esqueci a senha: manda o link para o e-mail cadastrado (volta para index.html para criar a nova senha)
  db.resetPassword = function (email) {
    var base = location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '');
    return sb.auth.resetPasswordForEmail(email, { redirectTo: base + 'index.html' }).then(function (r) {
      if (r.error) throw r.error; return true;
    });
  };
  db.updatePassword = function (senha) {
    return sb.auth.updateUser({ password: senha }).then(function (r) {
      if (r.error) throw r.error; return true;
    });
  };
  db.manageUsers = async function (payload) {
    var r = await sb.functions.invoke('admin-users', { body: payload || {} });
    if (r.error) throw new Error((r.data && r.data.error) || r.error.message || 'Falha ao gerenciar usuários.');
    if (r.data && r.data.error) throw new Error(r.data.error);
    return r.data || {};
  };
  db.session = function () { return sb.auth.getSession().then(function (r) { return r.data.session; }); };
  db.perfil = function () {
    // Busca só o perfil do usuário logado (evita 'multiple rows' quando o admin enxerga todos)
    return sb.auth.getSession().then(function (ses) {
      var s = ses && ses.data && ses.data.session;
      if (!s) return null;
      return sb.from('profiles').select('nome,funcao,agent_id,ativo').eq('id', s.user.id).maybeSingle().then(function (r) {
        if (r.error) throw r.error; return r.data;
      });
    });
  };
  db.listClientsForEvidence = async function () {
    var r = await sb.from('docs').select('id,data').eq('col','clients');
    if (r.error) throw r.error;
    return (r.data || []).map(function (x) { return {id:x.id,nome:String((x.data||{}).nome||''),tel:String((x.data||{}).tel||''),fone:String((x.data||{}).fone||'')}; });
  };
  db.listSalesForClient = async function (clientId) {
    var client = await sb.from('docs').select('id,data').eq('col','clients').eq('id',String(clientId)).maybeSingle();
    if (client.error) throw client.error;
    if (!client.data) throw new Error('Cadastro de cliente não encontrado.');
    var cpf = String((client.data.data||{}).cpf||'').replace(/\\D/g,'');
    var r = await sb.from('docs').select('id,data').eq('col','vendas');
    if (r.error) throw r.error;
    return (r.data || []).map(function (x) { return Object.assign({}, x.data || {}, { id: x.id }); })
      .filter(function (p) {
        var saleCpf=String(p.cpf||'').replace(/\\D/g,'');
        return String(p.clienteId||'')===String(clientId) || (!!cpf && cpf.length===11 && saleCpf===cpf);
      }).map(function(p){p._needsClientLink=String(p.clienteId||'')!==String(clientId);return p;});
  };
  db.attachProposalEvidence = async function (proposal, clientId, blob, details) {
    if (!proposal || !proposal.id || !clientId || !blob) throw new Error('Proposta, cliente e arquivo são obrigatórios.');
    if (blob.type !== 'application/pdf' || blob.size > 25 * 1024 * 1024) throw new Error('O PDF precisa ter até 25 MB.');
    var auth = await sb.auth.getUser();
    if (auth.error || !auth.data.user) throw new Error('Sessão expirada. Entre novamente.');
    var pr = await sb.from('profiles').select('funcao,agent_id,ativo').eq('id',auth.data.user.id).single();
    if (pr.error || !pr.data || pr.data.ativo !== true) throw new Error('Perfil sem autorização ativa.');
    var agentId = String(proposal.agenteId || '');
    if (!agentId) throw new Error('A operação não possui agente responsável vinculado.');
    if (pr.data.funcao === 'agente' && String(pr.data.agent_id || '') !== agentId) throw new Error('Esta operação não pertence ao seu acesso.');
    var saleRow=await sb.from('docs').select('data').eq('col','vendas').eq('id',String(proposal.id)).single();
    var clientRow=await sb.from('docs').select('data').eq('col','clients').eq('id',String(clientId)).single();
    if(saleRow.error||clientRow.error)throw new Error('Não foi possível validar o vínculo entre cliente e operação.');
    var saleData=saleRow.data.data||{},clientData=clientRow.data.data||{};
    if(String(saleData.clienteId||'')!==String(clientId)){
      var saleCpf=String(saleData.cpf||'').replace(/\\D/g,''),clientCpf=String(clientData.cpf||'').replace(/\\D/g,'');
      if(!saleCpf||saleCpf.length!==11||saleCpf!==clientCpf)throw new Error('O CPF da operação não confere com o cadastro selecionado. Nenhum vínculo foi alterado.');
      if(!['admin','supervisao','financeiro'].includes(pr.data.funcao))throw new Error('Esta operação antiga precisa ser vinculada pelo administrador antes do anexo.');
      var linked=Object.assign({},saleData,{clienteId:String(clientId)});
      var linkResult=await sb.from('docs').update({data:linked,updated_at:new Date().toISOString()}).eq('col','vendas').eq('id',String(proposal.id));
      if(linkResult.error)throw linkResult.error;
    }
    var id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ('ev_' + Date.now() + '_' + Math.random().toString(36).slice(2));
    var path = agentId + '/' + String(proposal.id) + '/' + id + '.pdf';
    var bytes = await blob.arrayBuffer();
    var digest = await crypto.subtle.digest('SHA-256', bytes);
    var hash = Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2,'0'); }).join('');
    var upload = await sb.storage.from('dossie-evidencias').upload(path, blob, { contentType:'application/pdf', upsert:false });
    if (upload.error) throw upload.error;
    var row = {
      id:id, proposal_id:String(proposal.id), client_id:String(clientId), agent_id:agentId,
      category:'conversas', description:String(details && details.description || 'Exportação da conversa do WhatsApp'),
      original_name:String(details && details.originalName || 'conversa-whatsapp.pdf'),
      storage_path:path, mime_type:'application/pdf', size_bytes:blob.size, sha256:hash,
      source_chat_id:String(details && details.chatId || ''), created_by:auth.data.user.id
    };
    var saved = await sb.from('proposal_evidence').insert(row).select('id,proposal_id,created_at,original_name,sha256').single();
    if (saved.error) throw saved.error;
    await sb.from('proposal_evidence_events').insert({evidence_id:id,proposal_id:String(proposal.id),event_type:'uploaded',actor_id:auth.data.user.id,details:{sha256:hash,original_name:row.original_name}});
    return saved.data;
  };
  db.listSalesForDossier = async function () {
    var r = await sb.from('docs').select('id,data').eq('col','vendas').order('updated_at',{ascending:false});
    if (r.error) throw r.error;
    return (r.data || []).map(function (x) { return Object.assign({},x.data || {},{id:x.id}); });
  };
  db.listProposalEvidence = async function (proposalId) {
    var r = await sb.from('proposal_evidence').select('id,proposal_id,client_id,agent_id,category,description,original_name,mime_type,size_bytes,sha256,created_at,created_by,status,storage_path').eq('proposal_id',String(proposalId)).order('created_at',{ascending:false});
    if (r.error) throw r.error;
    return r.data || [];
  };
  db.openProposalEvidence = async function (item, eventType) {
    var auth = await sb.auth.getUser();
    if (auth.error || !auth.data.user) throw new Error('Sessão expirada.');
    var r = await sb.storage.from('dossie-evidencias').createSignedUrl(item.storage_path,120,eventType==='downloaded'?{download:item.original_name}:undefined);
    if (r.error) throw r.error;
    var ev = await sb.from('proposal_evidence_events').insert({evidence_id:item.id,proposal_id:item.proposal_id,event_type:eventType||'viewed',actor_id:auth.data.user.id,details:{}});
    if (ev.error) throw ev.error;
    return r.data.signedUrl;
  };
  db.storage = sb.storage; // anexos (bucket privado 'anexos')
  window.bahiaDB = db;
})();
