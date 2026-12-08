// js/combate.js — página de regras rápidas: preenche a ordem de ação e as manobras a partir das regras do Adamar RPG
// (com o vocabulário dele); sem o Adamar RPG carregado, usa as do GURPS.
(function () {
  var S = window.Sistemas && window.Sistemas.obter && window.Sistemas.obter('adamar-rpg');
  var R = (S && S.regras) || (window.GURPS && window.GURPS.regras);
  if (!R) return;
  if (R.iniciativa) document.getElementById('c-iniciativa').textContent = R.iniciativa.resumo;
  var caixa = document.getElementById('c-manobras');
  if (!caixa || !R.manobras) return;
  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }
  // um cartão por manobra: o que faz, quanto anda e como fica a defesa (o que custa)
  R.manobras.itens.forEach(function (m) {
    var c = el('div', 'rr-manobra');
    c.appendChild(el('h3', null, m.nome));
    c.appendChild(el('p', null, m.resumo));
    var pe = el('p', 'rr-manobra-pe');
    var mov = el('span');
    mov.appendChild(el('strong', null, 'Movimento: '));
    mov.appendChild(document.createTextNode(m.movimento));
    var def = el('span', /nenhuma|só|perde|arrisca/i.test(m.defesa) ? 'rr-custa' : null);
    def.appendChild(el('strong', null, 'Defesa: '));
    def.appendChild(document.createTextNode(m.defesa));
    pe.appendChild(mov);
    pe.appendChild(def);
    c.appendChild(pe);
    caixa.appendChild(c);
  });
})();
