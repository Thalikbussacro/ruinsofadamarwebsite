// js/avatar.js: brasão gerado para o personagem que não tem retrato.
// Cada nome dá sempre o mesmo brasão (divisão do escudo e cores tiradas do nome), com a inicial no centro.
// avatarUrl(ficha, forma) devolve um data URL SVG para usar como imagem de fundo ou num <img>;
//   forma 'escudo' (padrão) desenha o escudo; 'redondo' preenche o quadrado todo, para molduras redondas.
// avatarSvg(ficha, forma, semLetra) devolve o SVG em texto. A carta do personagem desenha no canvas a partir dele,
//   com semLetra = true: um SVG usado como imagem não carrega as fontes da página, então a carta escreve a inicial por cima.
(function (root) {
  'use strict';

  // esmaltes escuros e metais, no tom do site
  var CORES = ['#7a2a22', '#2c3e5c', '#2f4a33', '#4a2f4f', '#5a3a1e', '#1f3b3b', '#3a3530', '#6b4a1a'];
  var METAIS = ['#c9ab6b', '#b9b2a3'];
  var DIVISOES = ['pleno', 'partido', 'cortado', 'banda', 'chevron', 'esquartelado', 'faixa', 'sautor'];

  function hash(texto) {
    var h = 5381;
    for (var i = 0; i < texto.length; i++) h = ((h << 5) + h + texto.charCodeAt(i)) >>> 0;
    return h;
  }
  function inicial(nome) {
    var n = String(nome || '').trim();
    return n ? n[0].toUpperCase() : '?';
  }
  function escapar(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // desenho da divisão no quadrado 0..100 x 0..112, recortado pelo escudo depois
  function divisao(tipo, cor2) {
    var f = 'fill="' + cor2 + '"';
    switch (tipo) {
      case 'partido': return '<rect x="50" y="0" width="50" height="112" ' + f + '/>';
      case 'cortado': return '<rect x="0" y="50" width="100" height="62" ' + f + '/>';
      case 'banda': return '<path d="M0 18 L18 0 L100 82 L100 112 L82 112 L0 30 Z" ' + f + '/>';
      case 'chevron': return '<path d="M0 86 L50 44 L100 86 L100 106 L50 64 L0 106 Z" ' + f + '/>';
      case 'esquartelado': return '<rect x="50" y="0" width="50" height="50" ' + f + '/><rect x="0" y="50" width="50" height="62" ' + f + '/>';
      case 'faixa': return '<rect x="0" y="38" width="100" height="24" ' + f + '/>';
      case 'sautor': return '<path d="M0 0 L14 0 L100 98 L100 112 L86 112 L0 14 Z M86 0 L100 0 L100 14 L14 112 L0 112 L0 98 Z" ' + f + '/>';
      default: return '';
    }
  }

  function avatarSvg(f, forma, semLetra) {
    f = f || {};
    var nome = String(f.nome || '').trim();
    var h = hash(nome.toLowerCase() || '?');
    var cor = nome ? CORES[h % CORES.length] : '#2a2420';
    var metal = METAIS[(h >>> 3) % METAIS.length];
    var tipo = nome ? DIVISOES[(h >>> 5) % DIVISOES.length] : 'pleno';
    // a segunda cor da divisão: outro esmalte, ou o metal em tom baixo
    var cor2 = (h >>> 9) % 3 === 0 ? metal : CORES[(h >>> 11) % CORES.length];
    if (cor2 === cor) cor2 = metal;
    var letra = escapar(inicial(nome));
    var escudo = 'M4 4 H96 V58 C96 86 74 100 50 108 C26 100 4 86 4 58 Z';
    var corpo = '<rect width="100" height="112" fill="' + cor + '"/>' + divisao(tipo, cor2 === metal ? 'rgba(201,171,107,0.55)' : cor2);
    var centro = '<circle cx="50" cy="52" r="23" fill="#1a1714" stroke="' + metal + '" stroke-width="2.5"/>' +
      (semLetra ? '' : '<text x="50" y="62" text-anchor="middle" font-family="Cinzel Decorative, Cinzel, Georgia, serif" font-size="30" font-weight="700" fill="#e3c98c">' + letra + '</text>');
    if (forma === 'redondo') {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 6 100 100">' + corpo + centro + '</svg>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 112">' +
      '<defs><clipPath id="e"><path d="' + escudo + '"/></clipPath></defs>' +
      '<g clip-path="url(#e)">' + corpo + '</g>' +
      '<path d="' + escudo + '" fill="none" stroke="' + metal + '" stroke-width="3.5"/>' + centro + '</svg>';
  }

  function avatarUrl(f, forma, semLetra) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSvg(f, forma, semLetra));
  }

  root.avatarSvg = avatarSvg;
  root.avatarUrl = avatarUrl;
  if (typeof module !== 'undefined' && module.exports) module.exports = { avatarSvg: avatarSvg, avatarUrl: avatarUrl };
})(typeof window !== 'undefined' ? window : globalThis);
