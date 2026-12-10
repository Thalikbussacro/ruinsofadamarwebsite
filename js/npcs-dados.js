// js/npcs-dados.js: NPCs genéricos (data/adamar/npcs.json) calculados pelo motor da ficha.
// Usado pela página de NPCs e pela Área do mestre. Uma ficha de NPC segue o formato da ficha de jogador,
// com ataques naturais e sem soco/chute para animais; as contas (NH, dano, NP, defesas) vêm de criarCriador.
(function (root) {
  'use strict';

  var TIPO_POR_GRUPO = { animais: 'animal', monstros: 'outro' };

  function sinal(n) { return n > 0 ? '+' + n : n < 0 ? '−' + (-n) : '0'; }

  // "Espada Larga" com dois modos vira uma linha só: o dano de cada modo junto
  function agruparArmas(armas) {
    var porNome = {}, ordem = [];
    armas.forEach(function (a) {
      var chave = a.nome + '|' + a.nh;
      if (!porNome[chave]) { porNome[chave] = { nome: a.nome, nh: a.nh, pericia: a.pericia, danos: [], aparar: a.aparar, alcance: a.alcance, distancia: a.distancia, natural: a.natural }; ordem.push(chave); }
      if (porNome[chave].danos.indexOf(a.dano) === -1) porNome[chave].danos.push(a.dano);
    });
    return ordem.map(function (k) { var a = porNome[k]; a.dano = a.danos.join(' ou '); return a; });
  }

  // NP por local, juntando os locais de mesmo valor: "6: tronco, virilha · 4: braços, pernas"
  function textoNP(protecao) {
    var porRd = {};
    Object.keys(protecao || {}).forEach(function (local) {
      var rd = protecao[local].rd;
      if (!rd) return;
      (porRd[rd] = porRd[rd] || []).push(local);
    });
    var valores = Object.keys(porRd).map(Number).sort(function (a, b) { return b - a; });
    if (!valores.length) return '0';
    return valores.map(function (v) { return v + ' (' + porRd[v].join(', ') + ')'; }).join('; ');
  }

  // soco e chute só aparecem quando não há outra arma
  function semDesarmado(armas) {
    var outras = armas.filter(function (a) { return !/^(Soco|Chute)\b/.test(a.nome); });
    return outras.length ? outras : armas;
  }

  function rotuloTraco(t) {
    var e = (t.sel && t.sel.escolha) || {};
    var c = (t.traco && t.traco.custo_estruturado) || {};
    var nome = t.traco ? t.traco.nome : t.sel.id;
    if (c.tipo === 'niveis' && e.nivel) nome += ' ' + e.nivel;
    return nome;
  }

  function rotuloPericia(p) {
    var nome = p.pericia ? p.pericia.nome : p.sel.id;
    var esp = p.sel.especializacao;
    return nome + (esp && esp !== nome ? ' (' + esp + ')' : '');
  }

  // fichaDoCofre: o NPC pronto para guardar como personagem (sistema adamar-rpg)
  function fichaDoCofre(npc, cr) {
    var f = cr.carregar(JSON.parse(JSON.stringify(Object.assign({ sistema: 'adamar-rpg' }, npc.ficha))));
    var r = cr.resumir(f);
    f.sistema = 'adamar-rpg';
    f.nome = npc.nome;
    f.conceito = npc.resumo;
    f.orcamento = Math.max(r.total, f.orcamento);
    f.notas = ['NPC pronto da página de NPCs.', npc.tatica ? 'Tática: ' + npc.tatica : '', npc.notas || ''].filter(Boolean).join('\n');
    if (npc.bolsa) f.em_jogo = { dinheiro: npc.bolsa };
    return f;
  }

  function calcular(G, cr) {
    var dados = (G.adamar || {}).npcs || {};
    var grupos = dados.grupos || {};
    return (dados.itens || []).map(function (npc) {
      var f = cr.carregar(JSON.parse(JSON.stringify(Object.assign({ sistema: 'adamar-rpg', nome: npc.nome }, npc.ficha))));
      var r = cr.resumir(f);
      var v = r.valores, cb = r.combate;
      var armas = agruparArmas(cb.armas.filter(function (a) { return !(npc.ficha.sem_desarmado && /^(Soco|Chute)\b/.test(a.nome)); }));
      var pericias = r.pericias.map(function (p) { return { nome: rotuloPericia(p), nh: p.nh, item: p.pericia }; })
        .sort(function (a, b) { return b.nh - a.nh || a.nome.localeCompare(b.nome); });
      var vantagens = [], desvantagens = [];
      r.tracos.forEach(function (t) {
        var x = { nome: rotuloTraco(t), custo: t.custo, item: t.traco };
        (t.custo < 0 ? desvantagens : vantagens).push(x);
      });
      var equipamento = r.equipamento.map(function (e) {
        return { nome: e.item ? e.item.nome : e.sel.id, quantidade: e.sel.quantidade || 1, local: e.sel.local, item: e.item };
      });
      var np = textoNP(cb.protecao);
      var calculado = {
        id: npc.id, nome: npc.nome, grupo: npc.grupo, nome_grupo: grupos[npc.grupo] || npc.grupo,
        resumo: npc.resumo, ameaca: npc.ameaca, bolsa: npc.bolsa || 0, tatica: npc.tatica || '', notas: npc.notas || '',
        social: npc.ficha.social || null,
        valores: v, defesas: cb.defesas, dano_basico: cb.dano_basico, carga: cb.carga,
        armas: armas, protecao: cb.protecao, np: np,
        pericias: pericias, vantagens: vantagens, desvantagens: desvantagens, equipamento: equipamento,
        fonte: npc
      };
      // o mesmo NPC no formato simples das criaturas da Área do mestre
      calculado.criatura = {
        id: npc.id, nome: npc.nome, tipo: TIPO_POR_GRUPO[npc.grupo] || 'pessoa', resumo: npc.resumo, grupo: npc.grupo, ameaca: npc.ameaca,
        atributos: { st: v.st, dx: v.dx, iq: v.iq, ht: v.ht },
        pv: v.pv, vontade: v.vontade, per: v.per, pf: v.pf, vel: v.velocidade, desl: cb.carga && cb.carga.deslocamento != null ? cb.carga.deslocamento : v.deslocamento,
        esquiva: cb.defesas.esquiva, aparar: cb.defesas.aparar, bloqueio: cb.defesas.bloqueio,
        rd: np,
        ataques: semDesarmado(armas).map(function (a) {
          var onde = a.distancia ? 'à distância' : (a.alcance && a.alcance !== '1' && a.alcance !== 'C' ? 'alcance ' + a.alcance : '');
          return { nome: a.nome, nh: a.nh, dano: a.dano, nota: [a.pericia, onde].filter(Boolean).join(' · ') };
        }),
        pericias: pericias.map(function (p) { return p.nome + ' ' + p.nh; }).join(', '),
        tracos: vantagens.concat(desvantagens).map(function (t) { return t.nome; }).join(', '),
        notas: [npc.tatica, npc.notas].filter(Boolean).join(' ')
      };
      return calculado;
    });
  }

  // ids das criaturas prontas antigas que foram substituídas por NPCs (mesas guardadas continuam funcionando)
  var ANTIGOS = { 'campones-armado': 'miliciano', 'soldado-raso': 'lanceiro' };

  root.NpcsAdamar = { calcular: calcular, fichaDoCofre: fichaDoCofre, textoNP: textoNP, sinal: sinal, ANTIGOS: ANTIGOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.NpcsAdamar;
})(typeof window !== 'undefined' ? window : globalThis);
