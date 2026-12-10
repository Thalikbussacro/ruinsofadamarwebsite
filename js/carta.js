// js/carta.js: carta do personagem em imagem (PNG 1080 × 1350), para mandar no grupo do WhatsApp.
// Carta.abrir(ficha, resumo, termo) desenha a carta num canvas e abre uma janela com a prévia,
// "Compartilhar" (quando o celular sabe compartilhar arquivos) e "Baixar imagem".
// A prévia existe porque o celular só aceita compartilhar num toque da pessoa: o toque no botão da janela
// já encontra a imagem pronta.
(function () {
  'use strict';

  var L = 1080, A = 1350;
  var OURO = '#c9ab6b', OURO_CLARO = '#e3c98c', OSSO = '#e8dcc4', OSSO_ESC = '#b8ab92', FUNDO = '#1a1714', BRASA = '#86271f';
  var F_TITULO = "'Cinzel', Georgia, serif", F_LOGO = "'Cinzel Decorative', 'Cinzel', Georgia, serif", F_CORPO = "'IM Fell English', Georgia, serif";

  function carregarImagem(src) {
    return new Promise(function (ok) {
      var img = new Image();
      img.onload = function () { ok(img); };
      img.onerror = function () { ok(null); };
      img.src = src;
    });
  }
  // fontes do site: o canvas só usa a fonte se ela já tiver sido baixada
  function prepararFontes() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var pedidos = ['700 40px "Cinzel"', '400 40px "Cinzel"', '700 40px "Cinzel Decorative"', '40px "IM Fell English"', 'italic 40px "IM Fell English"']
      .map(function (f) { return document.fonts.load(f).catch(function () {}); });
    return Promise.all(pedidos).then(function () { return document.fonts.ready; });
  }

  // corta o texto com reticências para caber na largura
  function caber(ctx, texto, largura) {
    texto = String(texto || '');
    if (ctx.measureText(texto).width <= largura) return texto;
    while (texto.length > 1 && ctx.measureText(texto + '…').width > largura) texto = texto.slice(0, -1);
    return texto.trim() + '…';
  }
  // quebra em até n linhas
  function linhas(ctx, texto, largura, n) {
    var palavras = String(texto || '').split(/\s+/).filter(Boolean), out = [], atual = '';
    for (var i = 0; i < palavras.length; i++) {
      var teste = atual ? atual + ' ' + palavras[i] : palavras[i];
      if (ctx.measureText(teste).width <= largura || !atual) atual = teste;
      else {
        out.push(atual); atual = palavras[i];
        if (out.length === n) { atual = ''; out[n - 1] = caber(ctx, out[n - 1] + ' ' + palavras.slice(i).join(' '), largura); break; }
      }
    }
    if (atual) out.push(atual);
    return out;
  }
  function espacado(ctx, texto, x, y, espaco) {
    // texto com espaço entre letras, centrado em x
    var total = 0, ls = String(texto).split('');
    ls.forEach(function (c) { total += ctx.measureText(c).width + espaco; });
    total -= espaco;
    var cx = x - total / 2;
    ctx.textAlign = 'left';
    ls.forEach(function (c) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + espaco; });
    ctx.textAlign = 'center';
  }
  function losango(ctx, x, y, r) {
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
  }
  function divisor(ctx, y) {
    var g = ctx.createLinearGradient(140, 0, L - 140, 0);
    g.addColorStop(0, 'rgba(201,171,107,0)'); g.addColorStop(0.5, 'rgba(201,171,107,0.7)'); g.addColorStop(1, 'rgba(201,171,107,0)');
    ctx.fillStyle = g; ctx.fillRect(140, y - 1, L - 280, 2);
    ctx.fillStyle = FUNDO; losango(ctx, L / 2, y, 11); ctx.fill();
    ctx.strokeStyle = OURO; ctx.lineWidth = 2; losango(ctx, L / 2, y, 11); ctx.stroke();
    ctx.fillStyle = BRASA; losango(ctx, L / 2, y, 5); ctx.fill();
  }
  // caixa com rótulo em cima e número grande
  function caixa(ctx, x, y, w, h, rotulo, valor, destaque) {
    ctx.fillStyle = destaque ? 'rgba(134,39,31,0.28)' : 'rgba(255,255,255,0.035)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = destaque ? 'rgba(201,171,107,0.75)' : 'rgba(201,171,107,0.4)';
    ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = OSSO_ESC; ctx.font = '600 26px ' + F_TITULO;
    espacado(ctx, rotulo, x + w / 2, y + 40, 3);
    ctx.fillStyle = destaque ? OURO_CLARO : OSSO; ctx.font = '700 ' + (h > 120 ? 62 : 46) + 'px ' + F_TITULO;
    ctx.fillText(String(valor), x + w / 2, y + h - (h > 120 ? 28 : 18));
  }

  function desenhar(f, r, termo) {
    termo = termo || function (t) { return t; };
    var cv = document.createElement('canvas');
    cv.width = L; cv.height = A;
    var ctx = cv.getContext('2d');
    var v = r.valores || {};
    var retratoSrc = f.retrato || (window.avatarUrl ? window.avatarUrl(f, 'redondo', true) : '');

    return Promise.all([prepararFontes(), retratoSrc ? carregarImagem(retratoSrc) : null]).then(function (res) {
      var foto = res[1];
      // fundo
      var g = ctx.createRadialGradient(L / 2, 380, 60, L / 2, 520, 900);
      g.addColorStop(0, '#2b2621'); g.addColorStop(1, '#0f0d0c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, L, A);
      // moldura dupla com cantos
      ctx.strokeStyle = OURO; ctx.lineWidth = 4; ctx.strokeRect(28, 28, L - 56, A - 56);
      ctx.strokeStyle = 'rgba(201,171,107,0.45)'; ctx.lineWidth = 2; ctx.strokeRect(44, 44, L - 88, A - 88);
      [[44, 44], [L - 44, 44], [44, A - 44], [L - 44, A - 44]].forEach(function (p) {
        ctx.fillStyle = FUNDO; losango(ctx, p[0], p[1], 14); ctx.fill();
        ctx.strokeStyle = OURO; ctx.lineWidth = 2; losango(ctx, p[0], p[1], 14); ctx.stroke();
        ctx.fillStyle = BRASA; losango(ctx, p[0], p[1], 6); ctx.fill();
      });

      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = OURO; ctx.font = '600 28px ' + F_TITULO;
      espacado(ctx, 'RUÍNAS DE ADAMAR', L / 2, 108, 8);

      // retrato redondo
      var cx = L / 2, cy = 285, raio = 140;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, raio, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#2a2420'; ctx.fillRect(cx - raio, cy - raio, raio * 2, raio * 2);
      if (foto) {
        var esc = Math.max(raio * 2 / foto.width, raio * 2 / foto.height);
        var w = foto.width * esc, h = foto.height * esc;
        ctx.drawImage(foto, cx - w / 2, cy - h / 2, w, h);
      }
      ctx.restore();
      if (!f.retrato) {
        // inicial escrita aqui: o SVG do brasão não carrega a fonte do site
        ctx.fillStyle = OURO_CLARO; ctx.font = '700 104px ' + F_LOGO;
        ctx.fillText((String(f.nome || '?').trim()[0] || '?').toUpperCase(), cx, cy + 37);
      }
      ctx.strokeStyle = OURO; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, raio, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(134,39,31,0.7)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, raio + 9, 0, Math.PI * 2); ctx.stroke();

      // nome, conceito, era e origem
      ctx.fillStyle = OURO_CLARO; ctx.font = '700 72px ' + F_TITULO;
      var nome = f.nome || 'Sem nome';
      var tam = 72;
      while (tam > 44 && ctx.measureText(nome).width > L - 180) { tam -= 4; ctx.font = '700 ' + tam + 'px ' + F_TITULO; }
      ctx.fillText(caber(ctx, nome, L - 180), L / 2, 518);
      ctx.fillStyle = OSSO; ctx.font = 'italic 38px ' + F_CORPO;
      var y = 568;
      linhas(ctx, f.conceito || '', L - 220, 2).forEach(function (l) { ctx.fillText(l, L / 2, y); y += 46; });
      var detalhe = [f.era, f.origem].filter(Boolean).join(' · ');
      if (detalhe) { ctx.fillStyle = OSSO_ESC; ctx.font = '30px ' + F_CORPO; ctx.fillText(caber(ctx, detalhe, L - 220), L / 2, y); y += 40; }
      // o que vem abaixo do divisor tem altura fixa: o divisor fica entre o texto e as caixas
      var yDiv = Math.max(y, 640);
      divisor(ctx, yDiv);
      var yAttr = yDiv + 30;

      // atributos
      var attrs = [['ST', v.st], ['DX', v.dx], ['IQ', v.iq], ['HT', v.ht]];
      var mx = 100, gap = 24, w4 = (L - 2 * mx - 3 * gap) / 4;
      attrs.forEach(function (a, i) { caixa(ctx, mx + i * (w4 + gap), yAttr, w4, 140, termo(a[0]), a[1] == null ? '—' : a[1], true); });
      var res4 = [['PV', v.pv], ['PF', v.pf], ['VONTADE', v.vontade], ['PER', v.per]];
      res4.forEach(function (a, i) { caixa(ctx, mx + i * (w4 + gap), yAttr + 158, w4, 100, a[0], a[1] == null ? '—' : a[1], false); });

      // melhores perícias e combate, em duas colunas
      var colE = 100, colD = L / 2 + 30, topo = yAttr + 318, passo = 42;
      ctx.textAlign = 'left';
      ctx.fillStyle = OURO; ctx.font = '600 28px ' + F_TITULO;
      ctx.fillText('MELHORES PERÍCIAS', colE, topo);
      ctx.fillText('EM COMBATE', colD, topo);
      var ps = (r.pericias || []).filter(function (x) { return x.pericia && x.nh != null; })
        .sort(function (a, b) { return b.nh - a.nh; }).slice(0, 5);
      ctx.font = '34px ' + F_CORPO;
      if (!ps.length) { ctx.fillStyle = OSSO_ESC; ctx.fillText('nenhuma ainda', colE, topo + 50); }
      ps.forEach(function (x, i) {
        var yl = topo + 50 + i * passo;
        var nomeP = x.pericia.nome + (x.sel && x.sel.especializacao && x.sel.especializacao !== x.pericia.nome ? ' (' + x.sel.especializacao + ')' : '');
        ctx.fillStyle = OSSO; ctx.textAlign = 'left'; ctx.font = '34px ' + F_CORPO;
        ctx.fillText(caber(ctx, nomeP, L / 2 - colE - 70), colE, yl);
        ctx.fillStyle = OURO_CLARO; ctx.textAlign = 'right'; ctx.font = '700 34px ' + F_TITULO;
        ctx.fillText(String(x.nh), L / 2 - 20, yl);
      });
      var cb = r.combate || {};
      var df = cb.defesas || {};
      var comb = [['Esquiva', df.esquiva != null ? df.esquiva : r.esquiva]];
      if (df.aparar != null) comb.push(['Aparar', df.aparar]);
      if (df.bloqueio != null) comb.push(['Bloqueio', df.bloqueio]);
      if (cb.dano_basico) { comb.push(['Dano ' + termo('GdP'), cb.dano_basico.gdp]); comb.push(['Dano ' + termo('GeB'), cb.dano_basico.geb]); }
      comb.slice(0, 5).forEach(function (c, i) {
        var yl = topo + 50 + i * passo;
        ctx.fillStyle = OSSO; ctx.textAlign = 'left'; ctx.font = '34px ' + F_CORPO;
        ctx.fillText(c[0], colD, yl);
        ctx.fillStyle = OURO_CLARO; ctx.textAlign = 'right'; ctx.font = '700 34px ' + F_TITULO;
        ctx.fillText(c[1] == null ? '—' : String(c[1]), L - 100, yl);
      });

      // rodapé
      ctx.textAlign = 'center';
      ctx.fillStyle = OSSO_ESC; ctx.font = '600 24px ' + F_TITULO;
      var pts = (f.orcamento || 0) + (r.pontos_ganhos || 0);
      espacado(ctx, 'ADAMAR RPG · ' + pts + ' PONTOS' + (f.jogador ? ' · ' + String(f.jogador).toUpperCase() : ''), L / 2, A - 62, 4);

      return new Promise(function (ok) { cv.toBlob(function (b) { ok({ canvas: cv, blob: b }); }, 'image/png'); });
    });
  }

  function nomeArquivo(f) {
    var base = String(f.nome || 'personagem').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return 'carta-' + (base || 'personagem') + '.png';
  }

  var janela = null;
  function abrir(f, r, termo) {
    if (!janela) {
      janela = document.createElement('dialog');
      janela.className = 'item-dialogo carta-dialogo';
      janela.setAttribute('aria-label', 'Carta do personagem');
      janela.innerHTML =
        '<div class="carta-cab"><h2>Carta do personagem</h2>' +
        '<button type="button" class="btn btn-ghost carta-fechar" aria-label="Fechar">×</button></div>' +
        '<p class="field-hint carta-dica">Uma imagem para mandar no grupo. A ficha completa continua indo pelo botão do WhatsApp.</p>' +
        '<div class="carta-previa"><p class="carta-gerando">Desenhando a carta…</p></div>' +
        '<div class="carta-pe">' +
        '<button type="button" class="btn btn-primary carta-compartilhar" hidden>Compartilhar</button>' +
        '<a class="btn btn-ghost carta-baixar" hidden>Baixar imagem</a>' +
        '<span class="copiado carta-saida" role="status"></span></div>';
      document.body.appendChild(janela);
      janela.querySelector('.carta-fechar').addEventListener('click', function () { janela.close(); });
      janela.addEventListener('click', function (ev) { if (ev.target === janela) janela.close(); });
      janela.addEventListener('close', function () {
        var a = janela.querySelector('.carta-baixar');
        if (a.href && a.href.indexOf('blob:') === 0) URL.revokeObjectURL(a.href);
      });
    }
    var previa = janela.querySelector('.carta-previa');
    var btComp = janela.querySelector('.carta-compartilhar');
    var btBaixar = janela.querySelector('.carta-baixar');
    var saida = janela.querySelector('.carta-saida');
    previa.innerHTML = '<p class="carta-gerando">Desenhando a carta…</p>';
    btComp.hidden = true; btBaixar.hidden = true; saida.textContent = '';
    if (!janela.open) janela.showModal();

    desenhar(f, r, termo).then(function (res) {
      if (!res.blob) throw new Error('sem imagem');
      var url = URL.createObjectURL(res.blob);
      var img = new Image();
      img.src = url;
      img.alt = 'Carta de ' + (f.nome || 'personagem');
      img.className = 'carta-img';
      previa.textContent = '';
      previa.appendChild(img);
      btBaixar.href = url;
      btBaixar.download = nomeArquivo(f);
      btBaixar.hidden = false;
      var arquivo = typeof File === 'function' ? new File([res.blob], nomeArquivo(f), { type: 'image/png' }) : null;
      var podeCompartilhar = !!(arquivo && navigator.canShare && navigator.canShare({ files: [arquivo] }));
      btComp.hidden = !podeCompartilhar;
      btComp.onclick = function () {
        navigator.share({ files: [arquivo], title: f.nome || 'Personagem de Adamar' }).catch(function (e) {
          if (e && e.name !== 'AbortError') saida.textContent = 'Não deu para compartilhar. Baixar a imagem e mandar pelo WhatsApp.';
        });
      };
    }).catch(function () {
      previa.innerHTML = '<p class="carta-gerando">Não deu para desenhar a carta neste navegador.</p>';
    });
  }

  window.Carta = { abrir: abrir, desenhar: desenhar };
})();
