// js/npcs.js: página NPCs prontos (Cofre). Lista os NPCs de data/adamar/npcs.json calculados pelo motor
// da ficha (js/npcs-dados.js), com busca e filtros; a ficha abre num modal com tudo rolável (js/npc-ficha.js); "☆ Mesa" (Área do mestre)
// e "Copiar para o cofre" (vira um personagem editável).
(function () {
  'use strict';
  var base = window.GURPS;
  if (!base || !window.Sistemas || !window.criarCalculo || !window.criarCriador || !window.NpcsAdamar || !window.criarFichaNpc) return;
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

  var avisoEl = document.getElementById('n-aviso');
  var tempoAviso = null;
  function avisar(msg) {
    avisoEl.textContent = msg;
    avisoEl.classList.add('visivel');
    clearTimeout(tempoAviso);
    tempoAviso = setTimeout(function () { avisoEl.classList.remove('visivel'); }, 2400);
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

  function textoDefesas(n) {
    var d = n.defesas;
    var np = 'NP ' + (parseInt(n.np, 10) || 0) + (/;/.test(n.np) ? ' no máximo' : '');
    return ['Esquiva ' + d.esquiva, d.aparar != null ? 'Aparar ' + d.aparar : '', d.bloqueio != null ? 'Bloqueio ' + d.bloqueio : '', np].filter(Boolean).join(' · ');
  }

  // ---------- ficha do NPC: modal (js/npc-ficha.js) ----------
  var fichaNpc = window.criarFichaNpc(calc);
  function abrirFicha(n) {
    var acoes = [{ texto: '☆ Mesa', rotulo: 'Pôr ' + n.nome + ' na mesa do mestre', aoClicar: function () { porNaMesa(n); } }];
    if (arquivo) acoes.push({ texto: 'Copiar para o cofre', rotulo: 'Copiar ' + n.nome + ' para Meus personagens', aoClicar: function () { copiarParaCofre(n); } });
    fichaNpc.abrir(n, { meta: n.nome_grupo + ' · ' + (AMEACAS[n.ameaca] || ''), acoes: acoes, aoFechar: function () {
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    } });
    if (history.replaceState) history.replaceState(null, '', '#npc-' + n.id);
  }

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
      var card = el('div', 'mestre-card mestre-criatura npc-card ameaca-' + String(n.ameaca).replace(' ', '-'));
      card.id = 'npc-' + n.id;
      var topo = el('div', 'mestre-criatura-topo');
      var abrir = el('button', 'mestre-criatura-abrir');
      abrir.type = 'button';
      abrir.setAttribute('aria-haspopup', 'dialog');
      var nomes = el('span', 'mestre-pericia-nomes');
      nomes.appendChild(el('strong', null, n.nome));
      nomes.appendChild(el('span', 'mestre-pericia-meta', (AMEACAS[n.ameaca] || '') + ' · PV ' + n.valores.pv + ' · ' + textoDefesas(n)));
      nomes.appendChild(el('span', 'mestre-criatura-resumo', n.resumo));
      abrir.appendChild(nomes);
      abrir.addEventListener('click', function () { abrirFicha(n); });
      topo.appendChild(abrir);
      topo.appendChild(botao('btn btn-ghost mestre-por', '☆ Mesa', 'Pôr ' + n.nome + ' na mesa do mestre', function () { porNaMesa(n); }));
      card.appendChild(topo);
      box.appendChild(card);
    });
  }

  // #npc-lobo abre direto a ficha do NPC
  desenhar();
  var alvo = (location.hash || '').replace(/^#npc-/, '');
  NPCS.forEach(function (n) {
    if (n.id !== alvo) return;
    var c = document.getElementById('npc-' + n.id);
    if (c) c.scrollIntoView();
    abrirFicha(n);
  });
})();
