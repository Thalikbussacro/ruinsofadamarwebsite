// js/npcs.js: página NPCs prontos (Cofre). Lista os NPCs de data/adamar/npcs.json calculados pelo motor
// da ficha (js/npcs-dados.js), com busca, filtros, rolagem de ataques e perícias, "☆ Mesa" (Área do mestre)
// e "Copiar para o cofre" (vira um personagem editável).
(function () {
  'use strict';
  var base = window.GURPS;
  if (!base || !window.Sistemas || !window.criarCalculo || !window.criarCriador || !window.NpcsAdamar) return;
  var G = window.Sistemas.obter('adamar-rpg');
  var calc = window.criarCalculo(G.regras);
  var cr = window.criarCriador(G, calc);
  var N = window.NpcsAdamar;
  var arquivo = window.criarArquivo ? window.criarArquivo(window.localStorage) : null;
  var dados = (G.adamar || {}).npcs || {};
  var NPCS = N.calcular(G, cr);
  var GRUPOS = dados.grupos || {};
  var AMEACAS = dados.ameacas || {};
  var MESTRE = 'adamar-mestre';
  var LOCAL = { equipado: 'em uso', levado: 'levado', guardado: 'guardado' };

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function botao(classe, texto, rotulo, aoClicar) {
    var b = el('button', classe, texto);
    b.type = 'button';
    if (rotulo) b.setAttribute('aria-label', rotulo);
    b.addEventListener('click', aoClicar);
    return b;
  }
  function semAcento(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function num(v) { return typeof v === 'number' ? String(v).replace('.', ',') : (v == null ? '—' : String(v)); }

  var avisoEl = document.getElementById('n-aviso');
  var tempoAviso = null;
  function avisar(msg) {
    avisoEl.textContent = msg;
    avisoEl.classList.add('visivel');
    clearTimeout(tempoAviso);
    tempoAviso = setTimeout(function () { avisoEl.classList.remove('visivel'); }, 2400);
  }

  // ---------- rolagem: 3d contra o NH, crítico pelas regras do sistema ----------
  function sorteio() {
    if (window.crypto && window.crypto.getRandomValues) { var a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0] / 4294967296; }
    return Math.random();
  }
  function rolar(nh) {
    var dados3 = [0, 0, 0].map(function () { return 1 + Math.floor(sorteio() * 6); });
    var total = dados3[0] + dados3[1] + dados3[2];
    var a = calc.avaliarTeste(nh, total);
    var res = a.critico ? 'acerto crítico' : a.falha_critica ? 'falha crítica' : a.sucesso ? 'passou' : 'falhou';
    return { texto: dados3.join('+') + ' = ' + total + ' contra ' + nh + ': ' + res + ' (margem ' + (a.margem >= 0 ? a.margem : '−' + (-a.margem)) + ')', ok: a.sucesso, critico: a.critico || a.falha_critica };
  }
  function botaoRolar(rotulo, nh, saida) {
    return botao('btn btn-ghost mestre-rolar', 'Rolar', 'Rolar ' + rotulo, function () {
      var r = rolar(nh);
      saida.textContent = rotulo + ': ' + r.texto;
      saida.className = 'mestre-rolagem ' + (r.ok ? 'ok' : 'falhou') + (r.critico ? ' critico' : '');
    });
  }
  function nomeComDetalhes(nome, item) {
    if (!item || !window.ItemUI) return el('span', null, nome);
    var b = el('button', 'app-item-nome app-item-nome-btn', nome);
    b.type = 'button';
    b.title = 'Ver detalhes de ' + item.nome;
    b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', function () { window.ItemUI.abrir(item, { link: false }); });
    return b;
  }

  // ---------- filtros ----------
  var filtro = { grupo: '', ameaca: '', busca: '' };
  function chips(id, opcoes, chave) {
    var box = document.getElementById(id);
    var todos = [['', chave === 'grupo' ? 'Todos' : 'Qualquer ameaça']].concat(Object.keys(opcoes).map(function (k) { return [k, opcoes[k]]; }));
    todos.forEach(function (o) {
      var b = botao('chip chip-p', o[1], null, function () {
        filtro[chave] = o[0];
        Array.prototype.forEach.call(box.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
        desenhar();
      });
      b.setAttribute('aria-pressed', String(o[0] === ''));
      box.appendChild(b);
    });
  }
  chips('n-grupos', GRUPOS, 'grupo');
  chips('n-ameacas', AMEACAS, 'ameaca');
  var busca = document.getElementById('n-busca');
  busca.addEventListener('input', function () { filtro.busca = semAcento(busca.value.trim()); desenhar(); });

  function textoBusca(n) {
    if (!n._busca) {
      n._busca = semAcento([n.nome, n.resumo, n.nome_grupo, n.tatica, n.notas]
        .concat(n.pericias.map(function (p) { return p.nome; }), n.vantagens.concat(n.desvantagens).map(function (t) { return t.nome; }), n.equipamento.map(function (e) { return e.nome; }))
        .join(' '));
    }
    return n._busca;
  }
  function visiveis() {
    return NPCS.filter(function (n) {
      if (filtro.grupo && n.grupo !== filtro.grupo) return false;
      if (filtro.ameaca && n.ameaca !== filtro.ameaca) return false;
      return !filtro.busca || textoBusca(n).indexOf(filtro.busca) !== -1;
    });
  }

  // ---------- ações ----------
  function porNaMesa(n) {
    var estado;
    try { estado = JSON.parse(localStorage.getItem(MESTRE) || 'null'); } catch (e) { estado = null; }
    estado = estado || {};
    estado.mesa = estado.mesa || [];
    var iguais = estado.mesa.filter(function (m) { return m.criatura === n.id; }).length;
    estado.mesa.push({ uid: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), criatura: n.id, pv: n.valores.pv, nome: n.nome + (iguais ? ' ' + (iguais + 1) : '') });
    if (iguais === 1) estado.mesa.forEach(function (m) { if (m.criatura === n.id && m.nome === n.nome) m.nome = n.nome + ' 1'; });
    try { localStorage.setItem(MESTRE, JSON.stringify(estado)); } catch (e) { avisar('Sem espaço neste navegador.'); return; }
    avisar(n.nome + ' na mesa da Área do mestre (' + (iguais + 1) + ')');
  }
  function copiarParaCofre(n) {
    if (!arquivo) return;
    try {
      arquivo.salvar(N.fichaDoCofre(n.fonte, cr), Date.now());
      avisar(n.nome + ' copiado para Meus personagens');
    } catch (e) { avisar('Não deu para salvar: sem espaço neste navegador.'); }
  }

  // ---------- ficha do NPC ----------
  function secao(titulo, corpo) {
    var s = el('section', 'npc-secao');
    s.appendChild(el('h3', 'npc-secao-titulo', titulo));
    s.appendChild(corpo);
    return s;
  }
  function blocoNumeros(n) {
    var v = n.valores;
    var dl = el('dl', 'mestre-numeros-ver');
    [['FOR', v.st], ['DES', v.dx], ['INT', v.iq], ['VIT', v.ht], ['PV', v.pv], ['Vont', v.vontade], ['Per', v.per], ['PF', v.pf], ['Vel', v.velocidade], ['Desl', n.carga && n.carga.nivel ? n.carga.deslocamento : v.deslocamento]]
      .forEach(function (x) {
        var d = el('div');
        d.appendChild(el('dt', null, x[0]));
        d.appendChild(el('dd', null, num(x[1])));
        dl.appendChild(d);
      });
    return dl;
  }
  function textoDefesas(n, curto) {
    var d = n.defesas;
    var np = curto ? 'NP ' + (parseInt(n.np, 10) || 0) + (/;/.test(n.np) ? ' no máximo' : '') : 'NP ' + n.np;
    return ['Esquiva ' + d.esquiva, d.aparar != null ? 'Aparar ' + d.aparar : '', d.bloqueio != null ? 'Bloqueio ' + d.bloqueio : '', np].filter(Boolean).join(' · ');
  }
  function corpoFicha(n) {
    var box = el('div', 'mestre-criatura-corpo npc-ficha');
    var saida = el('p', 'mestre-rolagem');
    saida.setAttribute('aria-live', 'polite');

    box.appendChild(blocoNumeros(n));
    box.appendChild(el('p', 'mestre-defesas', textoDefesas(n)));
    var extra = ['Dano por Força: GdP ' + n.dano_basico.gdp + ', GeB ' + n.dano_basico.geb];
    if (n.carga && n.carga.nivel) extra.push('Carga ' + n.carga.nome.toLowerCase());
    box.appendChild(el('p', 'npc-linha-fina', extra.join(' · ')));

    // ataques
    var ul = el('ul', 'mestre-ataques');
    n.armas.forEach(function (a) {
      var li = el('li');
      var t = el('span', 'mestre-ataque-texto');
      t.appendChild(el('strong', null, a.nome));
      var resto = ' NH ' + a.nh + ' · ' + a.dano;
      if (a.distancia) resto += ' · à distância';
      else if (a.alcance && a.alcance !== '1') resto += ' · alcance ' + a.alcance;
      if (a.aparar && a.aparar !== 'Não' && !a.distancia) resto += ' · Aparar ' + a.aparar;
      t.appendChild(document.createTextNode(resto));
      li.appendChild(t);
      if (typeof a.nh === 'number') li.appendChild(botaoRolar(a.nome + ' de ' + n.nome, a.nh, saida));
      ul.appendChild(li);
    });
    box.appendChild(secao('Ataques', ul));
    box.appendChild(saida);

    // perícias
    var lp = el('ul', 'npc-pericias');
    n.pericias.forEach(function (p) {
      var li = el('li');
      li.appendChild(nomeComDetalhes(p.nome, p.item));
      var lado = el('span', 'npc-pericia-lado');
      lado.appendChild(el('span', 'mestre-nh-valor', String(p.nh)));
      lado.appendChild(botaoRolar(p.nome + ' de ' + n.nome, p.nh, saida));
      li.appendChild(lado);
      lp.appendChild(li);
    });
    box.appendChild(secao('Perícias', lp));

    // traços
    function listaTracos(lista) {
      var p = el('p', 'npc-tracos');
      lista.forEach(function (t, i) {
        if (i) p.appendChild(document.createTextNode(', '));
        p.appendChild(nomeComDetalhes(t.nome, t.item));
      });
      return p;
    }
    if (n.vantagens.length) box.appendChild(secao('Vantagens', listaTracos(n.vantagens)));
    if (n.desvantagens.length) box.appendChild(secao('Desvantagens', listaTracos(n.desvantagens)));

    // equipamento e bolsa
    var le = el('ul', 'npc-equip');
    n.equipamento.forEach(function (e) {
      var li = el('li');
      li.appendChild(nomeComDetalhes((e.quantidade > 1 ? e.quantidade + '× ' : '') + e.nome, e.item));
      li.appendChild(el('span', 'npc-local', LOCAL[e.local] || ''));
      le.appendChild(li);
    });
    if (n.bolsa) {
      var lb = el('li');
      lb.appendChild(el('span', null, 'Bolsa: ' + n.bolsa + ' coroas'));
      le.appendChild(lb);
    }
    if (n.equipamento.length || n.bolsa) box.appendChild(secao('Equipamento', le));

    if (n.tatica) box.appendChild(secao('Como age', el('p', null, n.tatica)));
    if (n.notas) box.appendChild(secao('Notas', el('p', 'mestre-notas-criatura', n.notas)));
    return box;
  }

  var abertos = {};
  function desenhar() {
    var box = document.getElementById('n-lista');
    box.textContent = '';
    var lista = visiveis();
    document.getElementById('n-conta').textContent = lista.length + (lista.length === 1 ? ' NPC' : ' NPCs');
    if (!lista.length) { box.appendChild(el('p', 'mestre-vazio', 'Nenhum NPC com esse filtro.')); return; }
    var grupoAtual = '';
    lista.forEach(function (n) {
      if (!filtro.grupo && n.grupo !== grupoAtual) {
        grupoAtual = n.grupo;
        box.appendChild(el('h2', 'mestre-sub', n.nome_grupo));
      }
      var card = el('div', 'mestre-card mestre-criatura npc-card ameaca-' + String(n.ameaca).replace(' ', '-') + (abertos[n.id] ? ' aberta' : ''));
      card.id = 'npc-' + n.id;
      var topo = el('div', 'mestre-criatura-topo');
      var abrir = el('button', 'mestre-criatura-abrir');
      abrir.type = 'button';
      abrir.setAttribute('aria-expanded', String(!!abertos[n.id]));
      var nomes = el('span', 'mestre-pericia-nomes');
      nomes.appendChild(el('strong', null, n.nome));
      nomes.appendChild(el('span', 'mestre-pericia-meta', (AMEACAS[n.ameaca] || '') + ' · PV ' + n.valores.pv + ' · ' + textoDefesas(n, true)));
      nomes.appendChild(el('span', 'mestre-criatura-resumo', n.resumo));
      abrir.appendChild(nomes);
      abrir.addEventListener('click', function () { abertos[n.id] = !abertos[n.id]; desenhar(); });
      topo.appendChild(abrir);
      topo.appendChild(botao('btn btn-ghost mestre-por', '☆ Mesa', 'Pôr ' + n.nome + ' na mesa do mestre', function () { porNaMesa(n); }));
      card.appendChild(topo);
      if (abertos[n.id]) {
        card.appendChild(corpoFicha(n));
        var acoes = el('div', 'mestre-acoes');
        if (arquivo) acoes.appendChild(botao('btn-link', 'Copiar para o cofre', 'Copiar ' + n.nome + ' para Meus personagens', function () { copiarParaCofre(n); }));
        card.appendChild(acoes);
      }
      box.appendChild(card);
    });
  }

  // #npc-lobo abre direto o NPC
  var alvo = (location.hash || '').replace(/^#npc-/, '');
  if (alvo && NPCS.some(function (n) { return n.id === alvo; })) abertos[alvo] = true;
  desenhar();
  if (alvo && abertos[alvo]) {
    var c = document.getElementById('npc-' + alvo);
    if (c) c.scrollIntoView();
  }
})();
