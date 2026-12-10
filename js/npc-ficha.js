// js/npc-ficha.js: ficha completa de um NPC (js/npcs-dados.js) num modal, com tudo rolável:
// atributos, Per e Vontade, defesas, ataque e dano de cada arma, e perícias. O resultado fica no rodapé do modal.
// Usado pela página de NPCs e pela Área do mestre.
(function (root) {
  'use strict';

  var LOCAL = { equipado: 'em uso', levado: 'levado', guardado: 'guardado' };
  var TIPO_DANO = { cont: 'contusão', perf: 'perfuração' };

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
  function num(v) { return typeof v === 'number' ? String(v).replace('.', ',') : (v == null ? '—' : String(v)); }
  function sorteio() {
    if (root.crypto && root.crypto.getRandomValues) { var a = new Uint32Array(1); root.crypto.getRandomValues(a); return a[0] / 4294967296; }
    return Math.random();
  }

  // "1d-2 corte" → { expr: '1d-2', tipo: 'corte' }; "especial" → null
  function lerDano(texto) {
    var m = /^\s*(\d+d(?:[+-]\d+)?)\s*(.*)$/.exec(String(texto || ''));
    return m ? { expr: m[1], tipo: m[2].trim() } : null;
  }

  function criarFichaNpc(calc) {
    // 3d contra o NH; crítico e margem pelas regras do sistema
    function rolarTeste(nh) {
      var d = [0, 0, 0].map(function () { return 1 + Math.floor(sorteio() * 6); });
      var total = d[0] + d[1] + d[2];
      var a = calc.avaliarTeste(nh, total);
      var res = a.critico ? 'acerto crítico' : a.falha_critica ? 'falha crítica' : a.sucesso ? 'passou' : 'falhou';
      return { texto: d.join('+') + ' = ' + total + ' contra ' + nh + ': ' + res + ' (margem ' + (a.margem >= 0 ? a.margem : '−' + (-a.margem)) + ')', ok: a.sucesso, critico: a.critico || a.falha_critica };
    }
    // dano: mínimo 1, ou 0 para contusão
    function rolarDano(texto) {
      var d = lerDano(texto);
      if (!d) return null;
      var r = calc.rolarDados(d.expr, sorteio);
      if (!r) return null;
      var minimo = /^cont/.test(d.tipo) ? 0 : 1;
      var total = Math.max(minimo, r.total);
      var conta = r.dados.join('+') + (r.mod ? (r.mod > 0 ? '+' : '−') + Math.abs(r.mod) : '');
      return { texto: d.expr + ': ' + conta + ' = ' + total + (d.tipo ? ' de ' + (TIPO_DANO[d.tipo] || d.tipo) : '') + (total !== r.total ? ' (mínimo ' + minimo + ')' : ''), ok: true, dano: true };
    }

    var aoFechar = null;
    var dialogo = null, tituloEl, metaEl, corpoEl, saidaEl, acoesEl;
    function montar() {
      dialogo = el('dialog', 'guia npc-modal');
      dialogo.setAttribute('aria-labelledby', 'npc-modal-titulo');
      var topo = el('div', 'guia-topo npc-modal-topo');
      var tit = el('div', 'npc-modal-tit');
      tituloEl = el('h2', null, '');
      tituloEl.id = 'npc-modal-titulo';
      metaEl = el('span', 'guia-passo', '');
      tit.appendChild(metaEl);
      tit.appendChild(tituloEl);
      topo.appendChild(tit);
      topo.appendChild(botao('app-remover npc-modal-fechar', '×', 'Fechar ficha', function () { dialogo.close(); }));
      dialogo.appendChild(topo);
      corpoEl = el('div', 'guia-corpo npc-modal-corpo');
      corpoEl.tabIndex = 0;
      dialogo.appendChild(corpoEl);
      var pe = el('div', 'guia-pe npc-modal-pe');
      saidaEl = el('p', 'mestre-rolagem npc-modal-saida');
      saidaEl.setAttribute('aria-live', 'polite');
      pe.appendChild(saidaEl);
      acoesEl = el('div', 'npc-modal-acoes');
      pe.appendChild(acoesEl);
      dialogo.appendChild(pe);
      // tocar fora do modal fecha
      dialogo.addEventListener('click', function (ev) { if (ev.target === dialogo) dialogo.close(); });
      dialogo.addEventListener('close', function () { if (aoFechar) aoFechar(); });
      document.body.appendChild(dialogo);
    }
    function mostrar(rotulo, r) {
      if (!r) return;
      saidaEl.textContent = rotulo + ': ' + r.texto;
      saidaEl.className = 'mestre-rolagem npc-modal-saida ' + (r.dano ? 'dano' : r.ok ? 'ok' : 'falhou') + (r.critico ? ' critico' : '');
    }
    function botaoTeste(classe, texto, rotulo, nh) {
      var b = botao(classe, texto, 'Rolar ' + rotulo + ' (' + nh + ')', function () { mostrar(rotulo, rolarTeste(nh)); });
      b.title = 'Rolar 3d contra ' + nh;
      return b;
    }
    function botaoDano(texto, rotulo) {
      var b = botao('npc-rolar npc-rolar-dano', texto, 'Rolar dano ' + texto + ' de ' + rotulo, function () { mostrar('Dano de ' + rotulo, rolarDano(texto)); });
      b.title = 'Rolar ' + texto;
      return b;
    }
    function nomeComDetalhes(nome, item) {
      if (!item || !root.ItemUI) return el('span', null, nome);
      var b = el('button', 'app-item-nome app-item-nome-btn', nome);
      b.type = 'button';
      b.title = 'Ver detalhes de ' + item.nome;
      b.setAttribute('aria-haspopup', 'dialog');
      b.addEventListener('click', function () { root.ItemUI.abrir(item, { link: false }); });
      return b;
    }
    function secao(titulo, corpo) {
      var s = el('section', 'npc-secao');
      s.appendChild(el('h3', 'npc-secao-titulo', titulo));
      s.appendChild(corpo);
      return s;
    }

    function desenhar(n) {
      corpoEl.textContent = '';
      var v = n.valores;
      if (n.resumo) corpoEl.appendChild(el('p', 'mestre-criatura-resumo', n.resumo));

      // atributos e secundárias: os que são testes rolam
      var grade = el('div', 'mestre-numeros-ver npc-numeros');
      var desl = n.carga && n.carga.nivel ? n.carga.deslocamento : v.deslocamento;
      [['FOR', v.st, true], ['DES', v.dx, true], ['INT', v.iq, true], ['VIT', v.ht, true], ['Per', v.per, true], ['Vont', v.vontade, true],
        ['PV', v.pv], ['PF', v.pf], ['Vel', v.velocidade], ['Desl', desl]].forEach(function (x) {
        var c = x[2] ? botaoTeste('npc-numero npc-rolar', '', x[0] + ' de ' + n.nome, x[1]) : el('div', 'npc-numero');
        c.appendChild(el('span', 'npc-numero-rot', x[0]));
        c.appendChild(el('strong', null, num(x[1])));
        grade.appendChild(c);
      });
      corpoEl.appendChild(grade);

      // defesas
      var def = el('div', 'npc-defesas');
      var d = n.defesas;
      [['Esquiva', d.esquiva], ['Aparar', d.aparar], ['Bloqueio', d.bloqueio]].forEach(function (x) {
        if (x[1] == null) return;
        def.appendChild(botaoTeste('npc-rolar npc-defesa', x[0] + ' ' + x[1], x[0] + ' de ' + n.nome, x[1]));
      });
      corpoEl.appendChild(def);
      var linhas = ['NP ' + n.np, 'Dano por Força: GdP ' + n.dano_basico.gdp + ', GeB ' + n.dano_basico.geb];
      if (n.carga && n.carga.nivel) linhas.push('Carga ' + n.carga.nome.toLowerCase());
      corpoEl.appendChild(el('p', 'npc-linha-fina', linhas.join(' · ')));

      // ataques: um botão para acertar e um para cada dano
      var ul = el('ul', 'npc-ataques');
      n.armas.forEach(function (a) {
        var li = el('li');
        var info = el('div', 'npc-ataque-info');
        info.appendChild(el('strong', null, a.nome));
        var extra = [];
        if (a.pericia) extra.push(a.pericia);
        if (a.distancia) extra.push('à distância');
        else if (a.alcance && a.alcance !== '1') extra.push('alcance ' + a.alcance);
        if (a.aparar && a.aparar !== 'Não' && !a.distancia) extra.push('Aparar ' + a.aparar);
        if (extra.length) info.appendChild(el('span', 'npc-linha-fina', extra.join(' · ')));
        li.appendChild(info);
        var bots = el('div', 'npc-ataque-botoes');
        if (typeof a.nh === 'number') bots.appendChild(botaoTeste('npc-rolar npc-rolar-ataque', 'Atacar ' + a.nh, a.nome + ' de ' + n.nome, a.nh));
        (a.danos || [a.dano]).forEach(function (txt) {
          if (lerDano(txt)) bots.appendChild(botaoDano(txt, a.nome));
          else bots.appendChild(el('span', 'npc-linha-fina', txt));
        });
        li.appendChild(bots);
        ul.appendChild(li);
      });
      corpoEl.appendChild(secao('Ataques', ul));

      // perícias
      var lp = el('ul', 'npc-pericias');
      n.pericias.forEach(function (p) {
        var li = el('li');
        li.appendChild(nomeComDetalhes(p.nome, p.item));
        li.appendChild(botaoTeste('npc-rolar npc-rolar-pericia', String(p.nh), p.nome + ' de ' + n.nome, p.nh));
        lp.appendChild(li);
      });
      if (n.pericias.length) corpoEl.appendChild(secao('Perícias', lp));

      function listaTracos(lista) {
        var p = el('p', 'npc-tracos');
        lista.forEach(function (t, i) {
          if (i) p.appendChild(document.createTextNode(', '));
          p.appendChild(nomeComDetalhes(t.nome, t.item));
        });
        return p;
      }
      if (n.vantagens.length) corpoEl.appendChild(secao('Vantagens', listaTracos(n.vantagens)));
      if (n.desvantagens.length) corpoEl.appendChild(secao('Desvantagens', listaTracos(n.desvantagens)));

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
      if (n.equipamento.length || n.bolsa) corpoEl.appendChild(secao('Equipamento', le));
      if (n.tatica) corpoEl.appendChild(secao('Como age', el('p', null, n.tatica)));
      if (n.notas) corpoEl.appendChild(secao('Notas', el('p', 'mestre-notas-criatura', n.notas)));
    }

    // abrir(npc, { meta, acoes: [{ texto, rotulo, aoClicar }], aoFechar })
    function abrir(n, opcoes) {
      opcoes = opcoes || {};
      if (!dialogo) montar();
      tituloEl.textContent = n.nome;
      metaEl.textContent = opcoes.meta || '';
      saidaEl.textContent = '';
      saidaEl.className = 'mestre-rolagem npc-modal-saida';
      acoesEl.textContent = '';
      (opcoes.acoes || []).forEach(function (a) { acoesEl.appendChild(botao('btn btn-ghost', a.texto, a.rotulo, a.aoClicar)); });
      desenhar(n);
      aoFechar = opcoes.aoFechar || null;
      if (!dialogo.open) dialogo.showModal();
      corpoEl.scrollTop = 0;
      corpoEl.focus();
    }
    return { abrir: abrir, rolarTeste: rolarTeste, rolarDano: rolarDano, lerDano: lerDano };
  }

  root.criarFichaNpc = criarFichaNpc;
})(typeof window !== 'undefined' ? window : globalThis);
