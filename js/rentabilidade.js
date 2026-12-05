/* BahiaCred | Rentabilidade e Produtividade
 * Módulo gerencial. Depende dos dados já carregados pelo app legado.
 * Segurança dos dados é aplicada no RLS de public.docs, não neste módulo.
 */
(function () {
  if (typeof TABS === 'undefined' || typeof TPERM === 'undefined') return;
  if (!TABS.some(function (x) { return x[0] === 'rentab'; })) {
    TABS.push(['rentab', '📊 Rentabilidade']);
  }
  TPERM.sup = TPERM.sup || [];
  if (TPERM.sup.indexOf('rentab') < 0) TPERM.sup.push('rentab');

  var custos = [];
  var stopCustos = null;
  var mes = (typeof hoje === 'function' ? hoje() : new Date().toISOString().slice(0, 10)).slice(0, 7);
  var renderBase = render;
  var erroCustos = '';

  function dinheiro(n) { return fmt(Number(n) || 0); }
  function soma(arr, fn) {
    return arr.reduce(function (t, x) { return t + (Number(fn(x)) || 0); }, 0);
  }
  function comp(v) { return String(v || '').slice(0, 7); }
  function nomeAgente(id) {
    var a = (AG || []).find(function (x) { return String(x.id) === String(id); });
    return a ? a.nome : 'Não identificado';
  }
  function agentesAtivos() {
    return (AG || []).filter(function (a) { return !a.inativo && a.ativo !== false; });
  }
  function despesasDoMes() {
    return (DS || []).filter(function (d) {
      if (comp(d.comp) !== mes || d.status === 'cancelada') return false;
      try { return typeof dcl !== 'function' || dcl(d) !== 'Investimento (fora do resultado)'; }
      catch (_) { return true; }
    });
  }
  function vendasDoMes() {
    return (VD || []).filter(function (v) {
      if (v.excl || v.status === 'Cancelado' || (typeof cidOf === 'function' && cidOf(v.produto))) return false;
      var dt = typeof vDt === 'function' ? vDt(v) : (v.data || v.criado || '');
      return comp(dt) === mes;
    });
  }
  function receitasDoMes() {
    return (RT || []).filter(function (r) {
      return r.status === 'recebida' && comp(r.comp) === mes;
    });
  }
  function ensureCustos() {
    if (!db || stopCustos) return;
    try {
      stopCustos = db.collection('rentab_custos').onSnapshot(function (s) {
        custos = (s.docs || []).map(function (d) { return JSON.parse(JSON.stringify(d.data())); });
        erroCustos = '';
        if (tab === 'rentab') render();
      }, function (e) {
        erroCustos = (e && e.message) || 'Não foi possível carregar os custos individuais.';
        if (tab === 'rentab') render();
      });
    } catch (e) {
      erroCustos = (e && e.message) || 'Não foi possível carregar os custos individuais.';
    }
  }
  function mesesDisponiveis() {
    var out = [];
    var d = new Date();
    d.setDate(1);
    for (var i = 0; i < 12; i++) {
      var y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0');
      out.push(y + '-' + m);
      d.setMonth(d.getMonth() - 1);
    }
    if (out.indexOf(mes) < 0) out.unshift(mes);
    return out;
  }
  function calcular() {
    var agentes = agentesAtivos();
    var vendas = vendasDoMes();
    var receitas = receitasDoMes();
    var despesas = despesasDoMes();
    var comissoes = receitas.filter(function (r) { return r.tipo === 'Comissão de promotora'; });
    var outrasReceitas = receitas.filter(function (r) { return r.tipo !== 'Comissão de promotora'; });
    var custosDiretos = custos.filter(function (c) { return comp(c.competencia) === mes && c.agenteId; });
    var custoCompartilhado = soma(despesas, function (d) { return d.valor; });
    var custoDiretoTotal = soma(custosDiretos, function (c) { return c.valor; });
    var comissaoEstimadaTotal = soma(vendas, function (v) {
      return typeof vcom === 'function' ? vcom(v) : 0;
    });
    var pesoTotal = comissaoEstimadaTotal;
    if (!(pesoTotal > 0)) pesoTotal = soma(vendas, function (v) { return v.valor; });
    var porAgente = agentes.map(function (a) {
      var vv = vendas.filter(function (v) { return String(v.agenteId || '') === String(a.id); });
      var rr = comissoes.filter(function (r) { return String(r.agenteId || '') === String(a.id); });
      var cc = custosDiretos.filter(function (c) { return String(c.agenteId) === String(a.id); });
      var estimada = soma(vv, function (v) { return typeof vcom === 'function' ? vcom(v) : 0; });
      var peso = pesoTotal > 0 ? estimada / pesoTotal : (vendas.length ? vv.length / vendas.length : 0);
      var rateio = custoCompartilhado * peso;
      var recebida = soma(rr, function (r) { return r.valor; });
      var direta = soma(cc, function (c) { return c.valor; });
      var meta = Number(a.meta || a.meta_mensal || 0);
      var producao = soma(vv, function (v) { return v.valor; });
      return {
        id: a.id, nome: a.nome, qtd: vv.length, producao: producao,
        estimada: estimada, recebida: recebida, direta: direta,
        rateio: rateio, resultado: recebida - direta - rateio,
        meta: meta, metaPct: meta > 0 ? producao / meta * 100 : null
      };
    });
    var comissaoSemAgente = comissoes.filter(function (r) { return !r.agenteId; });
    var receitaComissao = soma(comissoes, function (r) { return r.valor; });
    var receitaOutras = soma(outrasReceitas, function (r) { return r.valor; });
    var totalDespesas = custoCompartilhado + custoDiretoTotal;
    var receitaTotal = receitaComissao + receitaOutras;
    return {
      agentes: porAgente.sort(function (a, b) { return b.producao - a.producao; }),
      vendas: vendas, comissoes: comissoes, semAgente: comissaoSemAgente,
      producao: soma(vendas, function (v) { return v.valor; }),
      estimada: comissaoEstimadaTotal, receitaComissao: receitaComissao,
      receitaOutras: receitaOutras, receitaTotal: receitaTotal,
      despesas: custoCompartilhado, custosDiretos: custoDiretoTotal,
      totalDespesas: totalDespesas, resultado: receitaTotal - totalDespesas,
      custosDiretosItens: custosDiretos
    };
  }
  function cartao(titulo, valor, classe, detalhe) {
    return '<div class="c"><div class="k">' + titulo + '</div><div class="v ' + (classe || '') + '">' + dinheiro(valor) + '</div>' +
      (detalhe ? '<div class="sub">' + detalhe + '</div>' : '') + '</div>';
  }
  function custoForm() {
    var opts = agentesAtivos().map(function (a) {
      return '<option value="' + esc(a.id) + '">' + esc(a.nome) + '</option>';
    }).join('');
    modal('<b>Registrar custo direto de colaborador</b>' +
      '<div class="sub">Use para salário, encargos, benefícios ou outro custo individual. Não repita aqui despesas já lançadas na aba Despesas.</div>' +
      '<label>Colaborador *</label><select id="rc_ag"><option value="">Selecione</option>' + opts + '</select>' +
      '<label>Descrição *</label><input id="rc_desc" placeholder="Ex.: salário, encargos, benefício">' +
      '<div class="r2"><div><label>Categoria</label><select id="rc_cat"><option>Salário</option><option>Encargos</option><option>Benefícios</option><option>Comissão paga</option><option>Outros</option></select></div>' +
      '<div><label>Competência *</label><input id="rc_comp" type="month" value="' + mes + '"></div></div>' +
      '<label>Valor (R$) *</label><input id="rc_val" inputmode="decimal" data-mask="money" placeholder="0,00">' +
      '<div id="rc_err" class="late"></div><div class="bt"><button data-a="rentab-save-cost">Salvar custo</button><button class="s" data-a="x">Cancelar</button></div>');
  }
  function rentabPage() {
    ensureCustos();
    if (!db) return '<h2>Rentabilidade e produtividade</h2><div class="c sub">Aguardando conexão com o banco.</div>';
    if (erroCustos) return '<h2>Rentabilidade e produtividade</h2><div class="c late">' + esc(erroCustos) + '</div>';
    var r = calcular();
    var isAdmin = rl() === 'admin';
    var periodOpts = mesesDisponiveis().map(function (m) {
      return '<option value="' + m + '" ' + (m === mes ? 'selected' : '') + '>' + m.slice(5, 7) + '/' + m.slice(0, 4) + '</option>';
    }).join('');
    var html = '<div class="row"><div><h2 style="margin:0">Rentabilidade e produtividade</h2><div class="sub">Visão gerencial · competência selecionada</div></div>' +
      (isAdmin ? '<button data-a="rentab-new-cost">+ Custo de colaborador</button>' : '') + '</div>' +
      '<div class="c" style="margin-top:10px"><label>Competência</label><select id="rentab_mes" data-a="rentab-period">' + periodOpts + '</select></div>' +
      '<div class="g">' +
      cartao('Produção em vendas', r.producao, '', r.vendas.length + ' venda(s) sem cancelamentos') +
      cartao('Comissão estimada', r.estimada, 'soon', 'Estimativa pelas regras comerciais cadastradas') +
      cartao('Comissão efetivamente recebida', r.receitaComissao, 'ok', 'Receitas lançadas como recebidas') +
      cartao('Outras receitas recebidas', r.receitaOutras, '', 'Não inclui comissão prevista') +
      cartao('Custos operacionais', r.despesas, 'late', 'Despesas registradas por competência') +
      cartao('Custos diretos da equipe', r.custosDiretos, 'late', 'Lançamentos individuais adicionais') +
      cartao('Resultado operacional', r.resultado, r.resultado >= 0 ? 'ok' : 'late', 'Receitas recebidas menos custos registrados') +
      '</div>' +
      '<div class="c"><b>Resultado por colaborador</b><div class="sub">Rateio das despesas gerais proporcional à comissão estimada; se não houver comissão estimada, usa o volume de vendas. Custos diretos são descontados do respectivo colaborador.</div>' +
      (r.agentes.length ? '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px;white-space:nowrap"><tr style="text-align:left;color:var(--mut)"><th>Colaborador</th><th>Vendas</th><th>Produção</th><th>Com. estimada</th><th>Com. recebida</th><th>Custo direto</th><th>Rateio</th><th>Resultado</th><th>Meta</th></tr>' +
        r.agentes.map(function (a) {
          return '<tr style="border-top:1px solid var(--bd)"><td style="padding:7px 6px 7px 0"><b>' + esc(a.nome) + '</b></td><td>' + a.qtd + '</td><td>' + dinheiro(a.producao) + '</td><td>' + dinheiro(a.estimada) + '</td><td>' + dinheiro(a.recebida) + '</td><td>' + dinheiro(a.direta) + '</td><td>' + dinheiro(a.rateio) + '</td><td class="' + (a.resultado >= 0 ? 'ok' : 'late') + '"><b>' + dinheiro(a.resultado) + '</b></td><td>' + (a.metaPct === null ? 'Sem meta' : a.metaPct.toFixed(0).replace('.', ',') + '%') + '</td></tr>';
        }).join('') + '</table></div>' : '<div class="sub">Nenhum colaborador ativo cadastrado.</div>') + '</div>' +
      '<div class="c"><b>Comissões recebidas sem colaborador vinculado</b><div class="sub">Vincule cada recebimento ao vendedor correto. Sem esse vínculo, a receita entra no resultado da empresa, mas não é atribuída ao resultado individual.</div>' +
      (r.semAgente.length ? r.semAgente.map(function (x) {
        var idx = RT.indexOf(x);
        var choices = agentesAtivos().map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.nome) + '</option>'; }).join('');
        return '<div class="p" style="align-items:flex-end"><span><b>' + esc(x.desc || x.promotora || 'Comissão recebida') + '</b><br><span class="sub">' + dinheiro(x.valor) + ' · ' + esc(comp(x.comp)) + '</span></span>' +
          (isAdmin ? '<span style="display:flex;gap:5px;align-items:center"><select id="rentab_agent_' + idx + '" style="max-width:145px"><option value="">Vendedor</option>' + choices + '</select><button class="sm" data-a="rentab-link-receipt" data-index="' + idx + '">Vincular</button></span>' : '<span class="sub">Aguardando vínculo</span>') + '</div>';
      }).join('') : '<div class="sub">Todas as comissões recebidas estão vinculadas ou não há recebimentos neste mês.</div>') + '</div>' +
      (isAdmin ? '<div class="c"><b>Custos diretos cadastrados</b>' +
        (r.custosDiretosItens.length ? r.custosDiretosItens.map(function (c) {
          return '<div class="p"><span>' + esc(c.descricao || c.categoria || 'Custo') + ' · ' + esc(nomeAgente(c.agenteId)) + '</span><span>' + dinheiro(c.valor) + ' <button class="d sm" data-a="rentab-del-cost" data-id="' + esc(c.id) + '">Excluir</button></span></div>';
        }).join('') : '<div class="sub">Nenhum custo individual lançado nesta competência.</div>') + '</div>' : '') +
      '<div class="sub" style="margin:8px 2px">Importante: este é um indicador gerencial baseado nos lançamentos existentes. Não substitui DRE contábil, apuração tributária ou conciliação bancária. Despesas não registradas e comissões ainda não vinculadas podem alterar o resultado.</div>';
    return html;
  }
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'rentab_mes') {
      mes = e.target.value || mes;
      render();
    }
  });
  document.addEventListener('click', async function (e) {
    var b = e.target.closest('[data-a]');
    if (!b) return;
    var a = b.dataset.a;
    if (a === 'rentab-new-cost') {
      if (rl() !== 'admin') return;
      custoForm();
    } else if (a === 'rentab-save-cost') {
      if (rl() !== 'admin') return;
      var agent = document.getElementById('rc_ag').value;
      var desc = document.getElementById('rc_desc').value.trim();
      var value = num(document.getElementById('rc_val').value);
      var competence = document.getElementById('rc_comp').value;
      var err = document.getElementById('rc_err');
      if (!agent || !desc || !(value > 0) || !competence) {
        err.textContent = 'Informe colaborador, descrição, competência e valor.';
        return;
      }
      b.disabled = true;
      try {
        var item = {
          id: uid(), agenteId: agent, descricao: desc,
          categoria: document.getElementById('rc_cat').value,
          competencia: competence, valor: value,
          criadoEm: new Date().toISOString(), criadoPor: myId || null
        };
        await db.collection('rentab_custos').doc(item.id).set(item);
        close_();
        render();
      } catch (ex) {
        err.textContent = 'Não foi possível salvar. Verifique a autorização e tente novamente.';
        b.disabled = false;
      }
    } else if (a === 'rentab-del-cost') {
      if (rl() !== 'admin') return;
      var id = b.dataset.id;
      if (typeof ask === 'function') {
        ask('Excluir este custo individual do relatório?', async function () {
          await db.collection('rentab_custos').doc(id).delete();
          render();
        });
      }
    } else if (a === 'rentab-link-receipt') {
      if (rl() !== 'admin') return;
      var ix = Number(b.dataset.index), receipt = (RT || [])[ix];
      var sel = document.getElementById('rentab_agent_' + ix);
      if (!receipt || !sel || !sel.value) return;
      try {
        await rsave(Object.assign({}, receipt, { agenteId: sel.value }));
        render();
      } catch (_) {}
    } else if (a === 'rentab-period') {
      mes = b.value || mes;
      render();
    }
  });
  render = function () {
    renderBase();
    if (tab === 'rentab') {
      ensureCustos();
      var app = document.getElementById('app');
      if (app) app.innerHTML = rentabPage();
    }
  };
  if (typeof gate === 'function' && gate()) render();
})();