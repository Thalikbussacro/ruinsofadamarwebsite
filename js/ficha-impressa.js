// js/ficha-impressa.js: a ficha do personagem para imprimir em A4, duas páginas, preto e branco.
// Página 1 é a de jogar (atributos, PV e PF para marcar, combate, proteção, vantagens e desvantagens);
// página 2 tem perícias, equipamento, carga, sociedade, história e quadros em branco para lápis (achados, coroas, anotações).
// FichaImpressa.imprimir(ficha, resumo, G, criador) monta a folha e chama a impressão.
// FichaImpressa.ligar(fn) faz o Ctrl+P da página imprimir a folha: fn() devolve { ficha, resumo, G, criador } ou null.
// FichaImpressa.pdf(ficha, resumo, G, criador) fotografa a mesma folha e abre a janela "Ficha em PDF" com
// Compartilhar (vai direto para o compartilhar do celular quando dá) e Baixar PDF.
// O PDF usa js/vendor/html2canvas.min.js e js/vendor/jspdf.umd.min.js, carregados só no primeiro toque.
// Na tela a folha não aparece; na impressão só ela aparece (body.com-impressa).
(function () {
  'use strict';

  // pasta das bibliotecas, a partir do endereço deste arquivo (funciona em qualquer página)
  var VENDOR = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? new URL('vendor/', s).href : 'js/vendor/';
  })();

  var ALTURA_MM = 271; // A4 (297 mm) menos as margens de @page (12 mm em cima e embaixo), com folga de arredondamento
  var DENSIDADES = ['', 'fi-d1', 'fi-d2', 'fi-d3']; // cada uma diminui a letra um pouco

  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    return n;
  }
  function num(v) { return String(v).replace('.', ','); }
  function sinal(v) { return v > 0 ? '+' + v : String(v).replace('-', '−'); }
  function fmt(v) { return Number(v || 0).toLocaleString('pt-BR'); }
  function curto(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; }

  function caixa(titulo, classe) {
    var b = el('section', 'fi-caixa' + (classe ? ' ' + classe : ''));
    if (titulo) b.appendChild(el('h3', 'fi-titulo', titulo));
    return b;
  }
  function tabela(cabecas, linhas, classe, vazias) {
    var t = el('table', 'fi-tabela' + (classe ? ' ' + classe : ''));
    var th = el('thead'), tr = el('tr');
    cabecas.forEach(function (c) { tr.appendChild(el('th', null, c)); });
    th.appendChild(tr);
    t.appendChild(th);
    var tb = el('tbody');
    linhas.forEach(function (l) {
      var r = el('tr');
      l.forEach(function (c) {
        var td = el('td');
        if (c && c.nodeType) td.appendChild(c); else td.textContent = c == null ? '' : c;
        r.appendChild(td);
      });
      tb.appendChild(r);
    });
    // linhas em branco para escrever a lápis
    for (var i = 0; i < (vazias || 0); i++) {
      var rv = el('tr', 'fi-lapis');
      cabecas.forEach(function () { rv.appendChild(el('td', null, ' ')); });
      tb.appendChild(rv);
    }
    t.appendChild(tb);
    return t;
  }
  // lista longa: duas tabelas lado a lado (as linhas em branco vão para a segunda)
  function tabelaDupla(cabecas, linhas, classe, vazias, limite) {
    if (linhas.length <= limite) return tabela(cabecas, linhas, classe, vazias);
    var d = el('div', 'fi-duas');
    var meio = Math.ceil((linhas.length + (vazias || 0)) / 2);
    d.appendChild(tabela(cabecas, linhas.slice(0, meio), classe, 0));
    d.appendChild(tabela(cabecas, linhas.slice(meio), classe, Math.max(0, meio - (linhas.length - meio))));
    return d;
  }
  // quadradinhos para riscar (PV, PF); acima de 40 fica só o campo do valor atual
  function quadrinhos(n) {
    var d = el('div', 'fi-quadros');
    for (var i = 0; i < Math.min(n, 40); i++) d.appendChild(el('span'));
    return d;
  }
  // linhas de verdade (o fundo listrado some em alguns PDFs); sobram linhas, a caixa corta o que não cabe
  function linhasLapis(classe, n) {
    var d = el('div', 'fi-linhas' + (classe ? ' ' + classe : ''));
    for (var i = 0; i < (n || 45); i++) d.appendChild(el('i'));
    return d;
  }
  function campo(rotulo, valor, classe) {
    var d = el('div', 'fi-campo' + (classe ? ' ' + classe : ''));
    d.appendChild(el('small', null, rotulo));
    d.appendChild(el('strong', null, valor == null || valor === '' ? ' ' : String(valor)));
    return d;
  }

  function montar(f, r, G, criador) {
    var R = G.regras, v = r.valores, cb = r.combate;
    var termos = G.termos || {};
    function termo(t) { return termos[t] || t; }
    var jogo = criador.estadoEmJogo ? criador.estadoEmJogo(f, r) : { dinheiro: r.dinheiro_restante, pontos: 0 };

    var folha = el('div', 'fi');
    folha.id = 'ficha-impressa';
    folha.setAttribute('aria-hidden', 'true');

    // ---------------- página 1 ----------------
    var p1 = el('div', 'fi-pagina');
    folha.appendChild(p1);

    var topo = el('header', 'fi-topo');
    var retrato = el('div', 'fi-retrato');
    var src = f.retrato || (window.avatarUrl ? window.avatarUrl(f, 'redondo') : ''); // brasão redondo, como o retrato
    if (src) { var img = el('img'); img.src = src; img.alt = ''; retrato.appendChild(img); }
    topo.appendChild(retrato);
    var quem = el('div', 'fi-quem');
    quem.appendChild(el('h1', f.nome ? null : 'fi-sem-nome', f.nome || '\u00a0')); // sem nome: linha para escrever
    if (f.conceito) quem.appendChild(el('p', 'fi-conceito', f.conceito));
    var dados = [
      f.jogador ? 'Jogador: ' + f.jogador : 'Jogador: ________________',
      [f.era, f.origem].filter(Boolean).join(' · '),
      [f.idade ? f.idade + ' anos' : '', f.altura, f.peso_corporal].filter(Boolean).join(' · ')
    ].filter(Boolean);
    quem.appendChild(el('p', 'fi-dados', dados.join('   ·   ')));
    topo.appendChild(quem);
    var pts = el('div', 'fi-pontos');
    pts.appendChild(campo('Pontos', f.orcamento + (r.pontos_ganhos ? ' + ' + r.pontos_ganhos : '')));
    pts.appendChild(campo('Guardados', r.restante));
    pts.appendChild(campo('Ganhos na mesa', '', 'fi-escrever'));
    topo.appendChild(pts);
    p1.appendChild(topo);

    // atributos, secundárias e PV/PF para marcar
    var linha1 = el('div', 'fi-linha fi-l-atr');
    var atr = caixa('Atributos', 'fi-atributos');
    [['ST', v.st], ['DX', v.dx], ['IQ', v.iq], ['HT', v.ht]].forEach(function (a) {
      var d = el('div', 'fi-atr');
      d.appendChild(el('small', null, termo(a[0])));
      d.appendChild(el('strong', null, String(a[1])));
      atr.appendChild(d);
    });
    linha1.appendChild(atr);
    var sec = caixa('Secundárias', 'fi-secundarias');
    [['Vontade', v.vontade], ['Percepção', v.per], ['Velocidade', num(v.velocidade)], ['Deslocamento', v.deslocamento],
      ['Base de carga', num(r.base_carga) + ' kg'], ['Dano ' + termo('GdP'), cb ? cb.dano_basico.gdp : '—'], ['Dano GeB', cb ? cb.dano_basico.geb : '—']].forEach(function (s) {
      var d = el('div', 'fi-par');
      d.appendChild(el('span', null, s[0]));
      d.appendChild(el('strong', null, String(s[1])));
      sec.appendChild(d);
    });
    linha1.appendChild(sec);
    var vida = caixa('Vida e fôlego', 'fi-vida');
    [['PV', 'Pontos de Vida', v.pv], ['PF', 'Pontos de Fadiga', v.pf]].forEach(function (x) {
      var d = el('div', 'fi-reserva');
      var cab = el('div', 'fi-reserva-cab');
      cab.appendChild(el('strong', null, x[0] + ' ' + x[2]));
      cab.appendChild(el('span', null, 'Atual:'));
      cab.appendChild(el('span', 'fi-escrever fi-escrever-curto', ' '));
      d.appendChild(cab);
      d.appendChild(quadrinhos(x[2]));
      vida.appendChild(d);
    });
    vida.appendChild(el('p', 'fi-nota', 'Riscar um quadrinho por ponto perdido. Abaixo de 1/3: deslocamento e esquiva pela metade.'));
    linha1.appendChild(vida);
    p1.appendChild(linha1);

    // combate
    if (cb) {
      var com = caixa('Combate', 'fi-combate');
      var def = el('div', 'fi-defesas');
      def.appendChild(campo('Esquiva', cb.defesas.esquiva));
      def.appendChild(campo('Aparar', cb.defesas.aparar != null ? cb.defesas.aparar : '—'));
      def.appendChild(campo('Bloqueio', cb.defesas.bloqueio != null ? cb.defesas.bloqueio : '—'));
      def.appendChild(campo('Carga', cb.carga.nome + ' · ' + num(cb.peso_total) + ' kg'));
      def.appendChild(campo('Deslocamento com carga', cb.carga.deslocamento));
      com.appendChild(def);
      var armas = cb.armas.map(function (a) {
        return [a.nome, a.pericia || '—', a.nh == null ? '—' : String(a.nh), a.dano || '—', a.alcance || '—', a.aparar == null ? '—' : String(a.aparar)];
      });
      com.appendChild(tabela(['Ataque', 'Perícia', termo('NH'), 'Dano', 'Alcance', 'Aparar'], armas, 'fi-armas', 2));
      p1.appendChild(com);
    }

    // proteção por local e o que lembrar na mesa
    var linha2 = el('div', 'fi-linha fi-l-locais');
    var LOCAIS = [
      ['Olhos', -9, []], ['Crânio', -7, ['crânio']], ['Rosto', -5, ['rosto']], ['Pescoço', -5, ['pescoço']],
      ['Tronco', 0, ['tronco', 'corpo']], ['Órgãos vitais', -3, ['tronco', 'corpo']], ['Virilha', -3, ['virilha', 'corpo']],
      ['Braços', -2, ['braços', 'membros']], ['Mãos', -4, ['mãos']], ['Pernas', -2, ['pernas', 'membros']], ['Pés', -4, ['pés']]
    ];
    var pr = (cb && cb.protecao) || {};
    var loc = caixa('Locais de acerto', 'fi-locais');
    loc.appendChild(tabela(['Local', 'Mirar', termo('RD')], LOCAIS.map(function (l) {
      var rd = l[2].reduce(function (t, k) { return t + ((pr[k] && pr[k].rd) || 0); }, 0);
      return [l[0], l[1] ? sinal(l[1]) : '0', rd ? String(rd) : '—'];
    })));
    linha2.appendChild(loc);

    var tracos = el('div', 'fi-tracos');
    var vant = r.tracos.filter(function (x) { return x.traco && x.custo >= 0; });
    var desv = r.tracos.filter(function (x) { return x.traco && x.custo < 0; });
    function nomeTraco(x) {
      var t = x.traco, e = x.sel.escolha || {}, c = t.custo_estruturado || {};
      var n = t.nome;
      if (c.tipo === 'niveis') n += ' ' + (e.nivel || 0);
      var vr = criador.nomeVariante ? criador.nomeVariante(t, e.opcao) : null;
      if (c.tipo === 'opcoes' && vr && vr !== t.nome) n += ' (' + vr + ')';
      if (e.autocontrole && R.autocontrole && e.autocontrole !== R.autocontrole.padrao) n += ' (' + e.autocontrole + ')';
      if (x.sel.nota) n += ': ' + x.sel.nota;
      return n;
    }
    function listaTracos(lista, extras) {
      var ul = el('ul', 'fi-lista-tracos');
      lista.forEach(function (x) {
        var li = el('li');
        var cab = el('div', 'fi-traco-cab');
        cab.appendChild(el('strong', null, nomeTraco(x)));
        cab.appendChild(el('span', null, sinal(x.custo)));
        li.appendChild(cab);
        var ef = criador.efeitosDoTraco ? criador.efeitosDoTraco(x.sel) : [];
        var txt = ef.length ? ef.map(function (e) { return e.texto + (e.tipo === 'condicional' ? ' (quando valer)' : ''); }).join(' ') : (x.traco.resumo || '');
        if (txt) li.appendChild(el('p', null, curto(txt, 170)));
        ul.appendChild(li);
      });
      (extras || []).forEach(function (x) {
        var li = el('li');
        var cab = el('div', 'fi-traco-cab');
        cab.appendChild(el('strong', null, x[0]));
        cab.appendChild(el('span', null, x[1]));
        li.appendChild(cab);
        if (x[2]) li.appendChild(el('p', null, x[2]));
        ul.appendChild(li);
      });
      if (!lista.length && !(extras || []).length) ul.appendChild(el('li', 'fi-vazio', 'Nenhuma.'));
      return ul;
    }
    var extrasV = r.talentos.filter(function (x) { return x.talento; }).map(function (x) {
      return ['Talento ' + x.talento.nome + ' ' + x.sel.nivel, sinal(x.custo), '+' + x.sel.nivel + ' nas perícias do talento.'];
    }).concat(f.qualidades.filter(Boolean).map(function (q) { return ['Qualidade: ' + q, '+1', '']; }));
    var extrasD = f.peculiaridades.filter(Boolean).map(function (q) { return ['Peculiaridade: ' + q, '−1', '']; });
    var cv = caixa('Vantagens', 'fi-vantagens');
    cv.appendChild(listaTracos(vant, extrasV));
    tracos.appendChild(cv);
    var cd = caixa('Desvantagens', 'fi-desvantagens');
    cd.appendChild(listaTracos(desv, extrasD));
    tracos.appendChild(cd);
    linha2.appendChild(tracos);
    p1.appendChild(linha2);

    var cond = caixa('Ferimentos, condições e efeitos (a lápis)', 'fi-cresce fi-condicoes');
    cond.appendChild(linhasLapis());
    p1.appendChild(cond);

    // ---------------- página 2 ----------------
    var p2 = el('div', 'fi-pagina');
    folha.appendChild(p2);
    var cab2 = el('header', 'fi-topo2');
    cab2.appendChild(el('strong', null, f.nome || '\u00a0'));
    cab2.appendChild(el('span', null, 'Página 2'));
    p2.appendChild(cab2);

    var per = caixa('Perícias', 'fi-pericias');
    var pericias = r.pericias.filter(function (x) { return x.pericia; }).map(function (x) {
      var nome = x.pericia.nome + (x.sel.especializacao ? ' (' + x.sel.especializacao + ')' : '');
      var rel = x.nivel_relativo ? String(x.nivel_relativo).replace(/^(ST|DX|IQ|HT)/, termo).replace('-', '−') : '—';
      return [nome, termo(x.atributo) + '/' + x.pericia.dificuldade, x.nh == null ? '—' : String(x.nh), rel, String(x.sel.pontos || 0)];
    });
    if (pericias.length > 14) {
      // duas colunas: sem a coluna Relativo, que é a mesma conta do NH
      pericias = pericias.map(function (l) { return [l[0], l[1], l[2], l[4]]; });
      per.appendChild(tabelaDupla(['Perícia', 'Tipo', termo('NH'), 'Pts'], pericias, 'fi-tab-pericias', 2, 14));
    } else per.appendChild(tabela(['Perícia', 'Tipo', termo('NH'), 'Relativo', 'Pts'], pericias, 'fi-tab-pericias', 3));
    if (cb && cb.sem_treino) {
      var compradas = {};
      r.pericias.forEach(function (x) { if (x.pericia) compradas[x.pericia.id] = true; });
      var st = G.pericias.filter(function (p) { return p.adamar === 'livre' && !compradas[p.id]; })
        .map(function (p) { return { p: p, nh: cb.sem_treino(p) }; })
        .filter(function (x) { return x.nh != null; })
        .sort(function (a, b) { return b.nh - a.nh || a.p.nome.localeCompare(b.p.nome, 'pt-BR'); })
        .slice(0, 15);
      if (st.length) per.appendChild(el('p', 'fi-nota fi-sem-treino', 'Sem treino (as melhores): ' + st.map(function (x) { return x.p.nome + ' ' + x.nh; }).join(' · ') + '.'));
    }
    p2.appendChild(per);

    var linha3 = el('div', 'fi-linha fi-l-equip');
    var eq = caixa('Equipamento', 'fi-equipamento');
    var nomeDe = {};
    r.equipamento.forEach(function (x) { if (x.item) nomeDe[x.sel.uid] = x.item.nome; });
    var LUG = criador.LUGARES || {};
    var itens = r.equipamento.filter(function (x) { return x.item; }).map(function (x) {
      var s = x.sel, it = x.item;
      var nome = it.nome + (x.qualidade && x.qualidade.nivel ? ' (' + x.qualidade.nome + ')' : '');
      var qtd = (s.quantidade || 1) > 1 || (x.atual != null && x.atual !== s.quantidade) ? (x.atual != null ? x.atual : s.quantidade) + '/' + s.quantidade : '1';
      var onde = s.dentro && nomeDe[s.dentro] ? 'Em: ' + nomeDe[s.dentro]
        : x.local === 'guardado' ? 'Em casa'
        : s.local === 'equipado' ? ((LUG[s.lugar] || {}).nome || 'Equipado')
        : 'Levado';
      var peso = it.peso && it.peso.kg ? num(Math.round(it.peso.kg * (s.quantidade || 1) * 100) / 100) : '—';
      return [nome, qtd, onde, peso];
    });
    var muitos = itens.length > 14;
    eq.appendChild(tabelaDupla(['Item', 'Qtd', 'Onde', 'kg'], itens, 'fi-tab-equip', 2, 14));
    linha3.appendChild(eq);
    // muitos itens: o equipamento ocupa a largura toda, e carga e coroas vão para a linha de baixo
    if (muitos) { p2.appendChild(linha3); linha3.classList.add('fi-l-equip-largo'); linha3 = el('div', 'fi-linha fi-l-carga'); }

    var lado = muitos ? linha3 : el('div', 'fi-coluna');
    if (cb) {
      var car = caixa('Carga', 'fi-carga');
      car.appendChild(tabela(['Carga', 'Até', 'Desl.', 'Esq.'], R.carga.niveis.map(function (n) {
        var nome = (n.nivel === cb.carga.nivel ? '▸ ' : '') + n.nome;
        return [nome, num(Math.round(r.base_carga * n.peso_max_bc * 10) / 10) + ' kg', String(Math.max(1, Math.floor(v.deslocamento * n.deslocamento))), String(Math.max(1, r.esquiva + n.esquiva + cb.db))];
      })));
      car.appendChild(el('p', 'fi-nota', '▸ é a carga ao imprimir (' + num(cb.peso_total) + ' kg).'));
      lado.appendChild(car);
    }
    var moe = caixa('Coroas', 'fi-coroas');
    moe.appendChild(campo('Na bolsa ao imprimir', fmt(jogo.dinheiro)));
    moe.appendChild(campo('Na bolsa agora', '', 'fi-escrever'));
    moe.appendChild(linhasLapis('fi-linhas-curtas', 3));
    lado.appendChild(moe);
    if (!muitos) linha3.appendChild(lado);
    p2.appendChild(linha3);

    // sociedade e quem é
    var so = f.social || {};
    function nomeEm(lista, id) { var x = (lista || []).filter(function (n) { return n.id === id; })[0]; return x ? x.nome : id; }
    var soc = caixa('Sociedade e idiomas', 'fi-sociedade');
    var partes = [
      ['Aparência', nomeEm(R.aparencia && R.aparencia.niveis, so.aparencia)],
      ['Status', sinal(so.status || 0)],
      ['Riqueza', so.multimilionario ? 'Multimilionário ' + so.multimilionario : nomeEm(R.riqueza && R.riqueza.niveis, so.riqueza)],
      ['Leitura', nomeEm(R.idiomas && R.idiomas.alfabetizacao_materna, so.alfabetizacao)]
    ];
    var idiomas = [f.idioma_materno ? f.idioma_materno + ' (materna)' : null].concat((f.idiomas || []).map(function (i) {
      return i.nome + ' (fala ' + i.fala + ', escrita ' + i.escrita + ')';
    })).filter(Boolean);
    if (idiomas.length) partes.push(['Idiomas', idiomas.join(', ')]);
    var pl = el('p', 'fi-corrido');
    partes.forEach(function (x, i) {
      if (i) pl.appendChild(document.createTextNode('   ·   '));
      pl.appendChild(el('b', null, x[0] + ': '));
      pl.appendChild(document.createTextNode(x[1] || '—'));
    });
    soc.appendChild(pl);
    if (f.aparencia_fisica) soc.appendChild(el('p', 'fi-corrido', 'Aparência física: ' + curto(f.aparencia_fisica, 260)));
    if (f.historia) soc.appendChild(el('p', 'fi-corrido', 'História: ' + curto(f.historia, 600)));
    p2.appendChild(soc);

    // quadros em branco para lápis
    var linha4 = el('div', 'fi-linha fi-l-lapis fi-cresce');
    var loot = caixa('Achados e loot', 'fi-loot');
    var corpoLoot = el('div', 'fi-linhas fi-loot-corpo');
    corpoLoot.appendChild(tabela(['Item', 'Qtd', 'kg', 'Valor'], [], 'fi-tab-loot', 45));
    loot.appendChild(corpoLoot);
    linha4.appendChild(loot);
    var anot = caixa('Anotações, pessoas e lugares', 'fi-anotacoes');
    anot.appendChild(linhasLapis());
    linha4.appendChild(anot);
    p2.appendChild(linha4);

    var pe = el('footer', 'fi-pe', 'Adamar RPG · ficha impressa em ' + new Date().toLocaleDateString('pt-BR'));
    p2.appendChild(pe);
    return folha;
  }

  // mede a folha em milímetros e escolhe a letra que cabe em duas páginas; se nem a menor couber, deixa crescer
  function ajustar(folha) {
    folha.classList.add('fi-medindo');
    var mm = folha.querySelector('.fi-pagina').getBoundingClientRect().width / 188; // a página tem 188 mm de largura
    var limite = (ALTURA_MM - 2) * mm; // 2 mm de folga: a letra da impressão pode sair um fio maior que a da tela
    function cabe() {
      return Array.prototype.every.call(folha.querySelectorAll('.fi-pagina'), function (p) {
        p.classList.add('fi-solta');
        var h = p.scrollHeight;
        p.classList.remove('fi-solta');
        return h <= limite;
      });
    }
    var escolhida = null;
    for (var i = 0; i < DENSIDADES.length; i++) {
      DENSIDADES.forEach(function (d) { if (d) folha.classList.remove(d); });
      if (DENSIDADES[i]) folha.classList.add(DENSIDADES[i]);
      if (cabe()) { escolhida = i; break; }
    }
    // nem a menor letra coube: volta à letra normal e deixa a ficha seguir para uma terceira página
    if (escolhida == null) {
      DENSIDADES.forEach(function (d) { if (d) folha.classList.remove(d); });
      folha.classList.add('fi-cresce-paginas');
    }
    folha.classList.remove('fi-medindo');
  }

  function preparar(f, r, G, criador) {
    var velha = document.getElementById('ficha-impressa');
    if (velha) velha.remove();
    var folha = montar(f, r, G, criador);
    document.body.appendChild(folha);
    ajustar(folha);
    document.body.classList.add('com-impressa');
    return folha;
  }

  var fonte = null;
  window.addEventListener('beforeprint', function () {
    if (!fonte) return;
    var x = fonte();
    if (x) preparar(x.ficha, x.resumo, x.G, x.criador);
  });
  window.addEventListener('afterprint', function () {
    document.body.classList.remove('com-impressa');
  });

  // ---------- PDF para compartilhar ----------
  var carregando = {};
  function script(nome) {
    if (!carregando[nome]) {
      carregando[nome] = new Promise(function (ok, falha) {
        var sc = document.createElement('script');
        sc.src = VENDOR + nome;
        sc.onload = ok;
        sc.onerror = function () { delete carregando[nome]; falha(new Error('sem ' + nome)); };
        document.head.appendChild(sc);
      });
    }
    return carregando[nome];
  }
  function nomeArquivo(f) {
    var base = String(f.nome || 'personagem').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return (base || 'personagem') + '.pdf';
  }
  // o html2canvas não aplica filtro nem o recorte da imagem: o retrato vira um PNG já redondo e cinza
  function retratoCinza(img) {
    if (!img || !img.naturalWidth) return Promise.resolve();
    var lado = 300, cv = document.createElement('canvas');
    cv.width = cv.height = lado;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, lado, lado);
    ctx.beginPath(); ctx.arc(lado / 2, lado / 2, lado / 2, 0, Math.PI * 2); ctx.clip();
    var w = img.naturalWidth, h = img.naturalHeight, m = Math.min(w, h);
    // o brasão é um SVG quadrado sem tamanho próprio: ocupa o quadro inteiro; foto: recorte central
    if (/^data:image\/svg/.test(img.src)) ctx.drawImage(img, 0, 0, lado, lado);
    else ctx.drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, lado, lado);
    try {
      var d = ctx.getImageData(0, 0, lado, lado), px = d.data;
      for (var i = 0; i < px.length; i += 4) {
        var g = Math.min(255, Math.max(0, (0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2] - 128) * 1.15 + 128));
        px[i] = px[i + 1] = px[i + 2] = g;
      }
      ctx.putImageData(d, 0, 0);
      img.src = cv.toDataURL('image/png');
      return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    } catch (e) { return Promise.resolve(); } // imagem de outro site: fica como está
  }
  // fotografa cada página da folha e monta o A4 (margens iguais às da impressão); página comprida é fatiada
  function gerarPdf(f, r, G, criador) {
    var fontes = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return Promise.all([script('html2canvas.min.js'), script('jspdf.umd.min.js'), fontes]).then(function () {
      var folha = preparar(f, r, G, criador);
      document.body.classList.remove('com-impressa');
      // para fotografar, a folha fica no canto da página, invisível; na cópia que o html2canvas desenha, visível
      folha.classList.add('fi-foto');
      var imgs = Array.prototype.map.call(folha.querySelectorAll('img'), function (i) { return i.decode ? i.decode().catch(function () {}) : null; });
      return Promise.all(imgs).then(function () {
        return retratoCinza(folha.querySelector('.fi-retrato img'));
      }).then(function () {
        var paginas = Array.prototype.slice.call(folha.querySelectorAll('.fi-pagina'));
        var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
        var ML = 11, MT = 12, LARG = 188, ALT = 273;
        var primeira = true;
        // uma página por vez: a seguinte só começa quando a anterior entrou no PDF
        return paginas.reduce(function (cadeia, pg) {
          return cadeia.then(function () {
            return window.html2canvas(pg, {
              scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true,
              onclone: function (d) { d.getElementById('ficha-impressa').classList.add('fi-foto-visivel'); }
            });
          }).then(function (cv) {
            var mmPorPx = LARG / cv.width, fatia = Math.floor(ALT / mmPorPx);
            for (var y = 0; y < cv.height; y += fatia) {
              var h = Math.min(fatia, cv.height - y);
              if (h < 20) break; // sobra de arredondamento
              var parte = document.createElement('canvas');
              parte.width = cv.width; parte.height = h;
              var ctx = parte.getContext('2d');
              ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, parte.width, h);
              ctx.drawImage(cv, 0, y, cv.width, h, 0, 0, cv.width, h);
              if (!primeira) doc.addPage();
              primeira = false;
              doc.addImage(parte.toDataURL('image/jpeg', 0.85), 'JPEG', ML, MT, LARG, h * mmPorPx);
            }
          });
        }, Promise.resolve()).then(function () {
          folha.classList.remove('fi-foto');
          doc.setProperties({ title: (f.nome || 'Personagem') + ' · Adamar RPG' });
          return doc.output('blob');
        });
      });
    });
  }

  var janela = null;
  function abrirPdf(f, r, G, criador) {
    if (!janela) {
      janela = document.createElement('dialog');
      janela.className = 'item-dialogo carta-dialogo';
      janela.setAttribute('aria-label', 'Ficha em PDF');
      janela.innerHTML =
        '<div class="carta-cab"><h2>Ficha em PDF</h2>' +
        '<button type="button" class="btn btn-ghost carta-fechar" aria-label="Fechar">×</button></div>' +
        '<p class="field-hint carta-dica">A mesma ficha da impressão: A4, preto e branco, com os quadros para lápis.</p>' +
        '<p class="carta-gerando pdf-estado" role="status"></p>' +
        '<div class="carta-pe">' +
        '<button type="button" class="btn btn-primary pdf-compartilhar" hidden>Compartilhar</button>' +
        '<a class="btn btn-ghost pdf-baixar" hidden>Baixar PDF</a></div>';
      document.body.appendChild(janela);
      janela.querySelector('.carta-fechar').addEventListener('click', function () { janela.close(); });
      janela.addEventListener('click', function (ev) { if (ev.target === janela) janela.close(); });
      janela.addEventListener('close', function () {
        var a = janela.querySelector('.pdf-baixar');
        if (a.href && a.href.indexOf('blob:') === 0) URL.revokeObjectURL(a.href);
      });
    }
    var estado = janela.querySelector('.pdf-estado');
    var btComp = janela.querySelector('.pdf-compartilhar');
    var btBaixar = janela.querySelector('.pdf-baixar');
    estado.textContent = 'Gerando o PDF…';
    btComp.hidden = true; btBaixar.hidden = true;
    if (!janela.open) janela.showModal();

    gerarPdf(f, r, G, criador).then(function (blob) {
      var nome = nomeArquivo(f);
      var url = URL.createObjectURL(blob);
      btBaixar.href = url;
      btBaixar.download = nome;
      btBaixar.hidden = false;
      var arquivo = typeof File === 'function' ? new File([blob], nome, { type: 'application/pdf' }) : null;
      var pode = !!(arquivo && navigator.canShare && navigator.canShare({ files: [arquivo] }));
      btComp.hidden = !pode;
      estado.textContent = 'PDF pronto: ' + nome + ' (' + Math.max(1, Math.round(blob.size / 1024)) + ' KB).';
      function compartilhar() {
        return navigator.share({ files: [arquivo], title: f.nome || 'Personagem de Adamar' }).then(function () {
          janela.close();
        }, function (e) {
          if (e && e.name === 'AbortError') return;
          // o toque já "esfriou" (o celular só abre o compartilhar logo depois de um toque): fica o botão
          if (e && e.name === 'NotAllowedError') { estado.textContent = 'PDF pronto. Tocar em Compartilhar para mandar.'; return; }
          estado.textContent = 'Não deu para compartilhar. Baixar o PDF e mandar pelo WhatsApp.';
        });
      }
      btComp.onclick = compartilhar;
      // ainda dentro do toque que pediu o PDF: abre o compartilhar direto
      if (pode && navigator.userActivation && navigator.userActivation.isActive) compartilhar();
    }).catch(function () {
      estado.textContent = 'Não deu para gerar o PDF neste navegador. Usar Imprimir e escolher "Salvar como PDF".';
    });
  }

  window.FichaImpressa = {
    pdf: abrirPdf,
    montar: montar,
    preparar: preparar,
    imprimir: function (f, r, G, criador) {
      // as fontes e o retrato precisam estar prontos antes de medir e imprimir
      var fontes = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      fontes.then(function () {
        var folha = preparar(f, r, G, criador);
        var imgs = Array.prototype.map.call(folha.querySelectorAll('img'), function (i) { return i.decode ? i.decode().catch(function () {}) : null; });
        return Promise.all(imgs);
      }).then(function () { window.print(); });
    },
    ligar: function (fn) { fonte = fn; }
  };
})();
