// js/mestre.js: Área do mestre: perícias por grupo (o que dá para rolar), o NH de quem está na sessão,
// criaturas prontas e do narrador, e uma mesa com o que vai ser usado. Tudo guardado neste navegador.
(function () {
  'use strict';
  var G = window.GURPS;
  if (!G || !G.pericias || !window.criarCalculo || !window.criarCriador || !window.criarArquivo) return;
  var R = G.regras;
  var calc = window.criarCalculo(R);
  var ARMAZENAMENTO = 'adamar-mestre';
  var arquivo = window.criarArquivo(window.localStorage);
  var UI = window.ItemUI || {};
  var GRUPOS = UI.GRUPOS || {};
  var ORDEM_GRUPOS = ['combate', 'corpo', 'natureza', 'oficio', 'social', 'saber', 'ladinagem', 'misterio', 'tecnologia'];
  var STATUS = { livre: 'Livre', narrador: 'Com o narrador', bloqueado: 'Bloqueada', nao: 'Não existe' };
  var SIGLA = { st: 'FOR', dx: 'DES', iq: 'INT', ht: 'VIT', per: 'Per', vontade: 'Vont' };
  var SIGLA_PERICIA = { ST: 'FOR', DX: 'DES', IQ: 'INT', HT: 'VIT' };
  var TIPO_CRIATURA = { pessoa: 'Pessoa', animal: 'Animal', outro: 'Outro' };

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
  function porId(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; }
  function num(v) { return typeof v === 'number' ? String(v).replace('.', ',') : (v == null ? '—' : String(v)); }

  // ---------- estado guardado ----------
  var estado;
  try { estado = JSON.parse(localStorage.getItem(ARMAZENAMENTO) || 'null'); } catch (e) { estado = null; }
  estado = estado || {};
  estado.fixadas = estado.fixadas || [];      // ids de perícias
  estado.mesa = estado.mesa || [];            // { uid, criatura, pv, nome }
  estado.grupo = estado.grupo || [];          // ids de personagens do cofre na sessão
  estado.criaturas = estado.criaturas || [];  // criaturas do narrador
  estado.notas = estado.notas || '';
  function guardar() { try { localStorage.setItem(ARMAZENAMENTO, JSON.stringify(estado)); } catch (e) { /* sem armazenamento */ } }

  var avisoEl = document.getElementById('m-aviso');
  var tempoAviso = null;
  function avisar(msg) {
    avisoEl.textContent = msg;
    avisoEl.classList.add('visivel');
    clearTimeout(tempoAviso);
    tempoAviso = setTimeout(function () { avisoEl.classList.remove('visivel'); }, 2200);
  }

  // ---------- abas ----------
  var botoesAba = Array.prototype.slice.call(document.querySelectorAll('.mestre-abas [data-aba]'));
  var secoes = Array.prototype.slice.call(document.querySelectorAll('.mestre-aba'));
  function mostrarAba(id) {
    botoesAba.forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-aba') === id)); });
    secoes.forEach(function (s) { s.hidden = s.getAttribute('data-aba') !== id; });
    try { sessionStorage.setItem(ARMAZENAMENTO + '-aba', id); } catch (e) { /* sem armazenamento */ }
  }
  botoesAba.forEach(function (b) { b.addEventListener('click', function () { mostrarAba(b.getAttribute('data-aba')); }); });

  // ---------- grupo: personagens do cofre, cada um no motor do seu sistema ----------
  var motores = {};
  function motor(id) {
    id = id || 'gurps';
    if (!motores[id]) {
      var g = window.Sistemas ? window.Sistemas.obter(id) : G;
      var c = window.criarCalculo(g.regras);
      motores[id] = { G: g, criador: window.criarCriador(g, c) };
    }
    return motores[id];
  }
  var personagens = [];
  function carregarPersonagens() {
    personagens = arquivo.listar().map(function (x) {
      var ficha = arquivo.obter(x.id);
      if (!ficha) return null;
      try {
        var m = motor(ficha.sistema);
        var f = m.criador.carregar(ficha);
        var r = m.criador.resumir(f);
        var nh = {};
        r.pericias.forEach(function (p) {
          if (!p.pericia || p.nh == null) return;
          if (nh[p.pericia.id] == null || p.nh > nh[p.pericia.id].nh) nh[p.pericia.id] = { nh: p.nh, esp: p.sel.especializacao || '' };
        });
        return { id: x.id, nome: x.nome, conceito: x.conceito, r: r, G: m.G, nh: nh };
      } catch (e) { return null; }
    }).filter(Boolean);
    // quem saiu do cofre sai do grupo
    estado.grupo = estado.grupo.filter(function (id) { return personagens.some(function (p) { return p.id === id; }); });
  }
  function noGrupo() { return personagens.filter(function (p) { return estado.grupo.indexOf(p.id) !== -1; }); }
  // NH de um personagem numa perícia: treinado, sem treino ou não pode
  function nhDe(pers, periciaId) {
    if (pers.nh[periciaId]) return { nh: pers.nh[periciaId].nh, como: 'treinado', esp: pers.nh[periciaId].esp };
    var p = porId(pers.G.pericias, periciaId);
    if (!p) return { nh: null, como: 'fora do sistema' };
    var st = pers.r.combate.sem_treino_como(p);
    return st == null ? { nh: null, como: 'não pode' } : { nh: st.nh, como: 'sem treino', via: viaTexto(st.via) };
  }
  function desenharGrupo() {
    var box = document.getElementById('m-lista-grupo');
    box.textContent = '';
    if (!personagens.length) {
      var vazio = el('p', 'mestre-vazio');
      vazio.appendChild(document.createTextNode('Nenhum personagem no cofre deste navegador. '));
      var a = el('a', null, 'Abrir o cofre');
      a.href = 'personagens.html';
      vazio.appendChild(a);
      box.appendChild(vazio);
    }
    personagens.forEach(function (p) {
      var v = p.r.valores, d = p.r.combate.defesas;
      var lab = el('label', 'mestre-card mestre-pers');
      var caixa = el('input');
      caixa.type = 'checkbox';
      caixa.checked = estado.grupo.indexOf(p.id) !== -1;
      caixa.addEventListener('change', function () {
        if (caixa.checked) estado.grupo.push(p.id); else estado.grupo = estado.grupo.filter(function (x) { return x !== p.id; });
        guardar();
        atualizarContas();
        desenharPericias();
        desenharMesa();
      });
      lab.appendChild(caixa);
      var txt = el('span', 'mestre-pers-texto');
      txt.appendChild(el('strong', null, p.nome));
      if (p.conceito) txt.appendChild(el('span', 'mestre-pers-conceito', p.conceito));
      txt.appendChild(el('span', 'mestre-pers-num', 'ST ' + v.st + ' · DX ' + v.dx + ' · IQ ' + v.iq + ' · HT ' + v.ht + ' · PV ' + v.pv + ' · Per ' + v.per + ' · Vont ' + v.vontade + ' · Esquiva ' + d.esquiva));
      lab.appendChild(txt);
      box.appendChild(lab);
    });
  }

  // ---------- perícias ----------
  var buscaP = document.getElementById('m-busca');
  var soAdamar = document.getElementById('m-so-adamar');
  var soSemTreino = document.getElementById('m-so-sem-treino');
  var abertasP = {};
  function alternar(b) { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); desenharPericias(); }
  soAdamar.addEventListener('click', function () { alternar(soAdamar); });
  soSemTreino.addEventListener('click', function () { alternar(soSemTreino); });
  buscaP.addEventListener('input', function () { desenharPericias(); });
  // "pela DX−4" ou "pela Espada de Lâmina Larga−4"
  function viaTexto(c) { return UI.caminhoTexto ? UI.caminhoTexto(c) : ''; }
  function textoSemTreino(p) {
    if (UI.semTreinoTexto) return UI.semTreinoTexto(p);
    var cs = (p.predefinidos || {}).caminhos || [];
    if (!cs.length) return null;
    return cs.map(function (c) {
      var mod = c.mod ? (c.mod > 0 ? '+' : '−') + Math.abs(c.mod) : '';
      if (c.tipo === 'atributo') return (SIGLA[c.atributo] || c.atributo) + mod;
      var o = porId(G.pericias, c.id);
      return (o ? o.nome : c.id) + mod;
    }).join(' ou ');
  }
  function fixarPericia(id) {
    var i = estado.fixadas.indexOf(id);
    if (i === -1) { estado.fixadas.push(id); avisar(porId(G.pericias, id).nome + ' na mesa'); } else estado.fixadas.splice(i, 1);
    guardar();
    atualizarContas();
    desenharPericias();
    desenharMesa();
  }
  function estrela(ativa, rotulo, aoClicar) {
    var b = botao('mestre-estrela' + (ativa ? ' ativa' : ''), ativa ? '★' : '☆', (ativa ? 'Tirar da mesa: ' : 'Pôr na mesa: ') + rotulo, aoClicar);
    b.setAttribute('aria-pressed', String(ativa));
    return b;
  }
  // linha de NH do grupo (ordenada: quem rola melhor primeiro)
  function nhsDoGrupo(periciaId) {
    return noGrupo().map(function (pers) { var x = nhDe(pers, periciaId); x.nome = pers.nome; return x; })
      .sort(function (a, b) { return (b.nh == null ? -99 : b.nh) - (a.nh == null ? -99 : a.nh); });
  }
  function listaNH(periciaId) {
    var ul = el('ul', 'mestre-nhs');
    nhsDoGrupo(periciaId).forEach(function (x) {
      var li = el('li', 'nh-' + (x.como === 'treinado' ? 'treinado' : x.nh == null ? 'nao' : 'sem-treino'));
      li.appendChild(el('span', 'mestre-nh-nome', x.nome + (x.esp ? ' (' + x.esp + ')' : '')));
      li.appendChild(el('span', 'mestre-nh-valor', x.nh == null ? x.como : x.nh + (x.como === 'sem treino' ? ' sem treino' + (x.via ? ' (' + x.via + ')' : '') : '')));
      ul.appendChild(li);
    });
    return ul;
  }
  function linhaPericia(p) {
    var li = el('li', 'mestre-pericia st-' + p.adamar + (abertasP[p.id] ? ' aberta' : ''));
    var topo = el('div', 'mestre-pericia-topo');
    var abrir = el('button', 'mestre-pericia-abrir');
    abrir.type = 'button';
    abrir.setAttribute('aria-expanded', String(!!abertasP[p.id]));
    var ic = window.iconeSvg && window.iconeSvg(p.icone, 'icone-item');
    if (ic) abrir.appendChild(ic);
    var nomes = el('span', 'mestre-pericia-nomes');
    nomes.appendChild(el('strong', null, p.nome));
    var st = textoSemTreino(p);
    nomes.appendChild(el('span', 'mestre-pericia-meta', (SIGLA_PERICIA[p.atributo] || p.atributo) + '/' + p.dificuldade + ' · ' + (st ? 'sem treino: ' + st : 'sem treino: não pode')));
    var nhs = nhsDoGrupo(p.id);
    if (p.adamar !== 'livre' || (nhs.length && nhs[0].nh != null)) {
      var marcas = el('span', 'mestre-marcas');
      if (p.adamar !== 'livre') marcas.appendChild(el('span', 'mestre-st st-' + p.adamar, STATUS[p.adamar]));
      if (nhs.length && nhs[0].nh != null) marcas.appendChild(el('span', 'mestre-melhor', 'melhor: ' + nhs[0].nome.split(' ')[0] + ' ' + nhs[0].nh + (nhs[0].como === 'sem treino' ? ' sem treino' : '')));
      nomes.appendChild(marcas);
    }
    abrir.appendChild(nomes);
    abrir.addEventListener('click', function () { abertasP[p.id] = !abertasP[p.id]; desenharPericias(); });
    topo.appendChild(abrir);
    topo.appendChild(estrela(estado.fixadas.indexOf(p.id) !== -1, p.nome, function () { fixarPericia(p.id); }));
    li.appendChild(topo);
    if (abertasP[p.id]) {
      var corpo = el('div', 'mestre-pericia-corpo');
      if (p.resumo) corpo.appendChild(el('p', null, p.resumo));
      if (nhs.length) corpo.appendChild(listaNH(p.id));
      else corpo.appendChild(el('p', 'mestre-vazio', 'Marcar quem está na sessão (aba Grupo) para ver o NH de cada um.'));
      if (UI.abrir) corpo.appendChild(botao('btn-link', 'Ver a explicação completa', null, function () { UI.abrir(p); }));
      li.appendChild(corpo);
    }
    return li;
  }
  function desenharPericias() {
    var box = document.getElementById('m-lista-pericias');
    box.textContent = '';
    var q = semAcento(buscaP.value.trim());
    var filtroAdamar = soAdamar.getAttribute('aria-pressed') === 'true';
    var filtroST = soSemTreino.getAttribute('aria-pressed') === 'true';
    var lista = G.pericias.filter(function (p) {
      if (filtroAdamar && (p.adamar === 'nao')) return false;
      if (filtroST && !textoSemTreino(p)) return false;
      if (q && semAcento(p.nome + ' ' + (p.resumo || '')).indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
    if (!lista.length) { box.appendChild(el('p', 'mestre-vazio', 'Nenhuma perícia com esses filtros.')); return; }
    ORDEM_GRUPOS.forEach(function (g) {
      var doGrupo = lista.filter(function (p) { return p.grupo === g; });
      if (!doGrupo.length) return;
      var det = el('details', 'mestre-grupo');
      det.open = !!q || doGrupo.length <= 3 || estado['aberto_' + g];
      det.addEventListener('toggle', function () { if (!q) { estado['aberto_' + g] = det.open; guardar(); } });
      var sum = el('summary');
      sum.appendChild(el('span', null, GRUPOS[g] || g));
      sum.appendChild(el('span', 'mestre-conta', String(doGrupo.length)));
      det.appendChild(sum);
      var ul = el('ul', 'mestre-pericias');
      doGrupo.forEach(function (p) { ul.appendChild(linhaPericia(p)); });
      det.appendChild(ul);
      box.appendChild(det);
    });
  }

  // ---------- criaturas ----------
  // ficha completa de um NPC pronto num modal, com tudo rolável (js/npc-ficha.js)
  var fichaNpc = window.criarFichaNpc ? window.criarFichaNpc(window.criarCalculo(motor('adamar-rpg').G.regras)) : null;
  function abrirFichaNpc(id, extra) {
    var n = porId(NPCS, id);
    if (!n || !fichaNpc) return false;
    fichaNpc.abrir(n, { meta: n.nome_grupo + (extra && extra !== n.nome ? ' · na mesa como ' + extra : ''), acoes: [{ texto: '☆ Mesa', rotulo: 'Pôr ' + n.nome + ' na mesa', aoClicar: function () { porNaMesa(criatura(n.id)); } }] });
    return true;
  }
  // prontas: os NPCs de data/adamar/npcs.json calculados pelo motor da ficha (js/npcs-dados.js)
  var NPCS = window.NpcsAdamar ? window.NpcsAdamar.calcular(motor('adamar-rpg').G, motor('adamar-rpg').criador) : [];
  var PRONTAS = NPCS.map(function (n) { return Object.assign({ pronta: true, grupo_nome: n.nome_grupo }, n.criatura); });
  var ANTIGOS = (window.NpcsAdamar || {}).ANTIGOS || {};
  function todasCriaturas() { return PRONTAS.concat(estado.criaturas); }
  function criatura(id) { return porId(todasCriaturas(), id) || (ANTIGOS[id] ? porId(PRONTAS, ANTIGOS[id]) : null); }
  var abertasC = {};
  var buscaC = document.getElementById('m-busca-criatura');
  buscaC.addEventListener('input', function () { desenharCriaturas(); });
  function novoUid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function linhaNumeros(c) {
    var a = c.atributos || {};
    return [['FOR', a.st], ['DES', a.dx], ['INT', a.iq], ['VIT', a.ht], ['PV', c.pv], ['Vont', c.vontade], ['Per', c.per], ['PF', c.pf], ['Vel', c.vel], ['Desl', c.desl]];
  }
  function blocoNumeros(c) {
    var dl = el('dl', 'mestre-numeros-ver');
    linhaNumeros(c).forEach(function (x) {
      if (x[1] == null || x[1] === '') return;
      var d = el('div');
      d.appendChild(el('dt', null, x[0]));
      d.appendChild(el('dd', null, num(x[1])));
      dl.appendChild(d);
    });
    return dl;
  }
  function textoDefesas(c) {
    return ['Esquiva ' + num(c.esquiva), c.aparar != null ? 'Aparar ' + num(c.aparar) : '', c.bloqueio != null ? 'Bloqueio ' + num(c.bloqueio) : '', c.rd && c.rd !== '0' ? 'RD ' + c.rd : 'RD 0']
      .filter(Boolean).join(' · ');
  }
  // 3d contra o NH, com crítico e margem pelas regras do livro
  function sorteio() {
    if (window.crypto && window.crypto.getRandomValues) { var a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0] / 4294967296; }
    return Math.random();
  }
  function rolar(nh) {
    var dados = [0, 0, 0].map(function () { return 1 + Math.floor(sorteio() * 6); });
    var total = dados[0] + dados[1] + dados[2];
    var a = calc.avaliarTeste(nh, total);
    var res = a.critico ? 'acerto crítico' : a.falha_critica ? 'falha crítica' : a.sucesso ? 'acertou' : 'errou';
    return { texto: dados.join('+') + ' = ' + total + ' contra ' + nh + ': ' + res + ' (margem ' + (a.margem >= 0 ? a.margem : '−' + (-a.margem)) + ')', ok: a.sucesso, critico: a.critico || a.falha_critica };
  }
  function listaAtaques(c, comRolagem, saida) {
    var ul = el('ul', 'mestre-ataques');
    (c.ataques || []).forEach(function (at) {
      var li = el('li');
      var t = el('span', 'mestre-ataque-texto');
      t.appendChild(el('strong', null, at.nome));
      t.appendChild(document.createTextNode(' NH ' + num(at.nh) + ' · ' + (at.dano || '') + (at.nota ? ' · ' + at.nota : '')));
      li.appendChild(t);
      if (comRolagem) {
        var bots = el('div', 'npc-ataque-botoes');
        if (typeof at.nh === 'number') {
          bots.appendChild(botao('npc-rolar npc-rolar-ataque', 'Atacar ' + at.nh, 'Rolar ataque de ' + at.nome + ' de ' + c.nome, function () {
            var r = rolar(at.nh);
            saida.textContent = at.nome + ': ' + r.texto;
            saida.className = 'mestre-rolagem ' + (r.ok ? 'ok' : 'falhou') + (r.critico ? ' critico' : '');
          }));
        }
        // dano: cada "NdX±M tipo" do texto vira um botão ("2d corte ou 1d+1 cont" dá dois)
        String(at.dano || '').split(/\s+ou\s+|;|\//).forEach(function (txt) {
          txt = txt.trim();
          if (!fichaNpc || !fichaNpc.lerDano(txt)) return;
          bots.appendChild(botao('npc-rolar npc-rolar-dano', txt, 'Rolar dano ' + txt + ' de ' + at.nome, function () {
            var r = fichaNpc.rolarDano(txt);
            saida.textContent = 'Dano de ' + at.nome + ': ' + r.texto;
            saida.className = 'mestre-rolagem dano';
          }));
        });
        if (bots.childNodes.length) li.appendChild(bots);
      }
      ul.appendChild(li);
    });
    return ul;
  }
  function detalhesCriatura(c, semAtaques) {
    var box = el('div', 'mestre-criatura-corpo');
    box.appendChild(blocoNumeros(c));
    box.appendChild(el('p', 'mestre-defesas', textoDefesas(c)));
    if (!semAtaques) {
      var saida = el('p', 'mestre-rolagem');
      saida.setAttribute('aria-live', 'polite');
      box.appendChild(listaAtaques(c, true, saida));
      box.appendChild(saida);
    }
    if (c.pericias) box.appendChild(el('p', null, 'Perícias: ' + c.pericias));
    if (c.tracos) box.appendChild(el('p', null, 'Traços: ' + c.tracos));
    if (c.notas) box.appendChild(el('p', 'mestre-notas-criatura', c.notas));
    return box;
  }
  function porNaMesa(c) {
    var iguais = estado.mesa.filter(function (m) { return m.criatura === c.id; }).length;
    estado.mesa.push({ uid: novoUid(), criatura: c.id, pv: c.pv, nome: c.nome + (iguais ? ' ' + (iguais + 1) : '') });
    // o primeiro ganha número quando chega o segundo
    if (iguais === 1) estado.mesa.forEach(function (m) { if (m.criatura === c.id && m.nome === c.nome) m.nome = c.nome + ' 1'; });
    guardar();
    atualizarContas();
    desenharMesa();
    desenharCriaturas();
    avisar(c.nome + ' na mesa');
  }
  function desenharCriaturas() {
    var box = document.getElementById('m-lista-criaturas');
    box.textContent = '';
    var q = semAcento(buscaC.value.trim());
    var lista = todasCriaturas().filter(function (c) { return !q || semAcento(c.nome + ' ' + (c.resumo || '')).indexOf(q) !== -1; });
    if (!lista.length) { box.appendChild(el('p', 'mestre-vazio', 'Nenhuma criatura com esse nome.')); return; }
    var grupoAtual = null;
    lista.forEach(function (c) {
      var grupo = c.pronta ? (c.grupo_nome || '') : 'Minhas criaturas';
      if (grupo !== grupoAtual) { grupoAtual = grupo; if (grupo) box.appendChild(el('h3', 'mestre-sub mestre-sub-grupo', grupo)); }
      var card = el('div', 'mestre-card mestre-criatura' + (abertasC[c.id] ? ' aberta' : ''));
      var topo = el('div', 'mestre-criatura-topo');
      var abrir = el('button', 'mestre-criatura-abrir');
      abrir.type = 'button';
      abrir.setAttribute('aria-expanded', String(!!abertasC[c.id]));
      var nomes = el('span', 'mestre-pericia-nomes');
      var titulo = el('strong', null, c.nome);
      nomes.appendChild(titulo);
      nomes.appendChild(el('span', 'mestre-pericia-meta', (c.grupo_nome || TIPO_CRIATURA[c.tipo] || '') + (c.pronta ? '' : ' · minha') + ' · PV ' + num(c.pv) + ' · ' + textoDefesas(c)));
      if (c.resumo) nomes.appendChild(el('span', 'mestre-criatura-resumo', c.resumo));
      abrir.appendChild(nomes);
      abrir.addEventListener('click', function () { abertasC[c.id] = !abertasC[c.id]; desenharCriaturas(); });
      topo.appendChild(abrir);
      var naMesa = estado.mesa.filter(function (m) { return m.criatura === c.id; }).length;
      var por = botao('btn btn-ghost mestre-por', naMesa ? '+ outro (' + naMesa + ')' : '☆ Mesa', 'Pôr ' + c.nome + ' na mesa', function () { porNaMesa(c); });
      topo.appendChild(por);
      card.appendChild(topo);
      if (abertasC[c.id]) {
        card.appendChild(detalhesCriatura(c));
        var acoes = el('div', 'mestre-acoes');
        if (c.pronta && fichaNpc) acoes.appendChild(botao('btn-link', 'Ficha completa', 'Ficha completa de ' + c.nome, function () { abrirFichaNpc(c.id); }));
        acoes.appendChild(botao('btn-link', 'Copiar e editar', null, function () {
          var copia = JSON.parse(JSON.stringify(c));
          delete copia.pronta;
          delete copia.grupo_nome;
          copia.id = novoUid();
          copia.nome = c.nome + ' (cópia)';
          abrirEditor(copia, true);
        }));
        if (!c.pronta) {
          acoes.appendChild(botao('btn-link', 'Editar', null, function () { abrirEditor(c, false); }));
          acoes.appendChild(botao('btn-link mestre-apagar', 'Apagar', null, function () {
            if (!confirm('Apagar ' + c.nome + '?')) return;
            estado.criaturas = estado.criaturas.filter(function (x) { return x.id !== c.id; });
            estado.mesa = estado.mesa.filter(function (m) { return m.criatura !== c.id; });
            guardar(); atualizarContas(); desenharCriaturas(); desenharMesa();
          }));
        }
        card.appendChild(acoes);
      }
      box.appendChild(card);
    });
  }

  // editor de criatura
  var editor = document.getElementById('m-editor');
  var form = document.getElementById('m-editor-form');
  var editando = null, ehNova = false;
  var CAMPOS_NUM = ['pv', 'vontade', 'per', 'pf', 'vel', 'desl', 'esquiva', 'aparar', 'bloqueio'];
  function abrirEditor(c, nova) {
    editando = c; ehNova = nova;
    document.getElementById('m-editor-titulo').textContent = nova ? 'Nova criatura' : 'Editar ' + c.nome;
    var f = form.elements;
    f.nome.value = c.nome || '';
    f.tipo.value = c.tipo || 'pessoa';
    f.resumo.value = c.resumo || '';
    ['st', 'dx', 'iq', 'ht'].forEach(function (k) { f[k].value = (c.atributos || {})[k] != null ? c.atributos[k] : ''; });
    CAMPOS_NUM.forEach(function (k) { f[k].value = c[k] != null ? c[k] : ''; });
    f.rd.value = c.rd || '';
    f.ataques.value = (c.ataques || []).map(function (a) { return [a.nome, a.nh, a.dano, a.nota].filter(function (x) { return x != null && x !== ''; }).join(' | '); }).join('\n');
    f.pericias.value = c.pericias || '';
    f.tracos.value = c.tracos || '';
    f.notas.value = c.notas || '';
    editor.showModal();
    f.nome.focus();
  }
  function lerNumero(v) { var n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = form.elements;
    if (!f.nome.value.trim()) { f.nome.focus(); return; }
    var c = editando;
    c.nome = f.nome.value.trim();
    c.tipo = f.tipo.value;
    c.resumo = f.resumo.value.trim();
    c.atributos = {};
    ['st', 'dx', 'iq', 'ht'].forEach(function (k) { c.atributos[k] = lerNumero(f[k].value); });
    CAMPOS_NUM.forEach(function (k) { c[k] = lerNumero(f[k].value); });
    if (c.esquiva == null) c.esquiva = 0;
    c.rd = f.rd.value.trim() || '0';
    c.ataques = f.ataques.value.split('\n').map(function (l) {
      var p = l.split('|').map(function (x) { return x.trim(); });
      if (!p[0]) return null;
      return { nome: p[0], nh: lerNumero(p[1]), dano: p[2] || '', nota: p.slice(3).join(' | ') };
    }).filter(Boolean);
    c.pericias = f.pericias.value.trim();
    c.tracos = f.tracos.value.trim();
    c.notas = f.notas.value.trim();
    if (ehNova) estado.criaturas.push(c);
    guardar();
    editor.close();
    abertasC[c.id] = true;
    desenharCriaturas();
    desenharMesa();
    avisar(c.nome + ' salva');
  });
  document.getElementById('m-editor-cancelar').addEventListener('click', function () { editor.close(); });
  document.getElementById('m-nova-criatura').addEventListener('click', function () {
    abrirEditor({ id: novoUid(), nome: '', tipo: 'pessoa', atributos: { st: 10, dx: 10, iq: 10, ht: 10 }, pv: 10, vontade: 10, per: 10, pf: 10, vel: 5, desl: 5, esquiva: 8, rd: '0', ataques: [] }, true);
  });

  // ---------- mesa ----------
  var notas = document.getElementById('m-notas');
  notas.value = estado.notas;
  notas.addEventListener('input', function () { estado.notas = notas.value; guardar(); });
  function estadoPV(pv, max) {
    if (pv <= -max) return { texto: 'morto?', classe: 'morto' };
    if (pv <= 0) return { texto: 'caído: teste de HT a cada turno', classe: 'caido' };
    if (pv < max / 3) return { texto: 'muito ferido: metade do Desl e da Esquiva', classe: 'grave' };
    if (pv < max) return { texto: 'ferido', classe: 'ferido' };
    return { texto: 'inteiro', classe: 'inteiro' };
  }
  function desenharMesa() {
    var boxC = document.getElementById('m-mesa-criaturas');
    boxC.textContent = '';
    estado.mesa = estado.mesa.filter(function (m) { return criatura(m.criatura); });
    if (!estado.mesa.length) boxC.appendChild(el('p', 'mestre-vazio', 'Nenhuma criatura. Na aba Criaturas, "☆ Mesa" traz uma para cá; cada toque traz mais uma.'));
    estado.mesa.forEach(function (m) {
      var c = criatura(m.criatura);
      var max = c.pv || 0;
      var card = el('div', 'mestre-card mestre-instancia');
      var topo = el('div', 'mestre-criatura-topo');
      var nomeIn = el('input', 'mestre-instancia-nome');
      nomeIn.value = m.nome;
      nomeIn.setAttribute('aria-label', 'Nome nesta cena');
      nomeIn.addEventListener('input', function () { m.nome = nomeIn.value; guardar(); });
      topo.appendChild(nomeIn);
      topo.appendChild(botao('app-remover', '×', 'Tirar ' + m.nome + ' da mesa', function () {
        estado.mesa = estado.mesa.filter(function (x) { return x !== m; });
        guardar(); atualizarContas(); desenharMesa(); desenharCriaturas();
      }));
      card.appendChild(topo);
      var pvLinha = el('div', 'mestre-pv');
      var st = estadoPV(m.pv, max);
      var pvTxt = el('span', 'mestre-pv-valor ' + st.classe);
      pvTxt.appendChild(el('strong', null, 'PV ' + m.pv));
      pvTxt.appendChild(document.createTextNode(' / ' + max + ' · ' + st.texto));
      function mudarPV(d) { return function () { m.pv += d; guardar(); desenharMesa(); }; }
      pvLinha.appendChild(botao('passo-botao', '−', 'Tirar 1 PV de ' + m.nome, mudarPV(-1)));
      pvLinha.appendChild(pvTxt);
      pvLinha.appendChild(botao('passo-botao', '+', 'Devolver 1 PV a ' + m.nome, mudarPV(1)));
      card.appendChild(pvLinha);
      card.appendChild(el('p', 'mestre-defesas', textoDefesas(c)));
      var saida = el('p', 'mestre-rolagem');
      card.appendChild(listaAtaques(c, true, saida));
      card.appendChild(saida);
      if (c.pronta && fichaNpc && porId(NPCS, c.id)) {
        var acoesM = el('div', 'mestre-acoes mestre-acoes-mesa');
        acoesM.appendChild(botao('btn-link', 'Ficha completa', 'Ficha completa de ' + m.nome, function () { abrirFichaNpc(c.id, m.nome); }));
        card.appendChild(acoesM);
      } else {
        var mais = el('details', 'mestre-mais');
        mais.appendChild(el('summary', null, 'Ficha completa'));
        mais.appendChild(detalhesCriatura(c, true));
        card.appendChild(mais);
      }
      boxC.appendChild(card);
    });

    var boxP = document.getElementById('m-mesa-pericias');
    boxP.textContent = '';
    estado.fixadas = estado.fixadas.filter(function (id) { return porId(G.pericias, id); });
    if (!estado.fixadas.length) boxP.appendChild(el('p', 'mestre-vazio', 'Nenhuma perícia. Na aba Perícias, a ☆ traz uma para cá.'));
    estado.fixadas.forEach(function (id) {
      var p = porId(G.pericias, id);
      var card = el('div', 'mestre-card mestre-fixada');
      var topo = el('div', 'mestre-criatura-topo');
      var nomes = el('span', 'mestre-pericia-nomes');
      nomes.appendChild(el('strong', null, p.nome));
      var stt = textoSemTreino(p);
      nomes.appendChild(el('span', 'mestre-pericia-meta', (SIGLA_PERICIA[p.atributo] || p.atributo) + '/' + p.dificuldade + ' · ' + (stt ? 'sem treino: ' + stt : 'sem treino: não pode')));
      topo.appendChild(nomes);
      topo.appendChild(botao('app-remover', '×', 'Tirar ' + p.nome + ' da mesa', function () { fixarPericia(id); }));
      card.appendChild(topo);
      if (noGrupo().length) card.appendChild(listaNH(id));
      boxP.appendChild(card);
    });
  }
  document.getElementById('m-limpar-mesa').addEventListener('click', function () {
    if (!estado.mesa.length && !estado.fixadas.length) return;
    if (!confirm('Tirar todas as criaturas e perícias da mesa? As notas ficam.')) return;
    estado.mesa = []; estado.fixadas = [];
    guardar(); atualizarContas(); desenharMesa(); desenharPericias(); desenharCriaturas();
  });

  function atualizarContas() {
    var n = estado.mesa.length + estado.fixadas.length;
    document.getElementById('m-conta-mesa').textContent = n ? String(n) : '';
    document.getElementById('m-conta-grupo').textContent = estado.grupo.length ? String(estado.grupo.length) : '';
  }

  carregarPersonagens();
  guardar();
  desenharGrupo();
  desenharPericias();
  desenharCriaturas();
  desenharMesa();
  atualizarContas();
  var abaSalva = null;
  try { abaSalva = sessionStorage.getItem(ARMAZENAMENTO + '-aba'); } catch (e) { abaSalva = null; }
  mostrarAba(abaSalva || (estado.mesa.length || estado.fixadas.length ? 'mesa' : 'pericias'));
})();
