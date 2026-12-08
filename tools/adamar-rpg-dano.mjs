// tools/adamar-rpg-dano.mjs — gera data/adamar-rpg/tabela-dano.json, o dano por Força do Adamar RPG, a partir de uma fórmula.
// Ideia: o dano médio cresce em linha reta com a Força, calibrado para ficar perto dos valores clássicos da mesa
// (revisão 0.2: "mais próximo do que já existe"), sem copiar tabela de livro. Mude os números abaixo e rode de novo.
//   GdE (golpe de estocada):  média = (Força − ESTOCADA_BASE) / 2
//   GeB (golpe em balanço):   média = (Força − GOLPE_BASE) × GOLPE_FATOR
// A média vira dados de seis faces (3,5 por dado) mais um ajuste de −1 a +2, como na mesa (1d+2 antes de 2d−1).
import { writeFileSync } from 'node:fs';

const ESTOCADA_BASE = 7;
const GOLPE_BASE = 6;
const GOLPE_FATOR = 0.9;

export function dano(media) {
  const m = Math.max(0.5, media);
  const dados = Math.max(1, Math.ceil((m - 2) / 3.5));
  const ajuste = Math.max(-5, Math.round(m - dados * 3.5));
  return dados + 'd' + (ajuste > 0 ? '+' + ajuste : ajuste < 0 ? String(ajuste) : '');
}
export function linha(st) {
  return { st, gdp: dano((st - ESTOCADA_BASE) / 2), geb: dano((st - GOLPE_BASE) * GOLPE_FATOR) };
}

if (process.argv[1] && process.argv[1].endsWith('adamar-rpg-dano.mjs')) {
  const linhas = [];
  for (let st = 1; st <= 100; st++) linhas.push(linha(st));
  const tabela = {
    descricao: 'Dano por Força do Adamar RPG (próprio, 0.2): gerado por tools/adamar-rpg-dano.mjs. As chaves gdp/geb são o GdE e o GeB.',
    formula: { gde: '(Força − ' + ESTOCADA_BASE + ') / 2', geb: '(Força − ' + GOLPE_BASE + ') × ' + GOLPE_FATOR, dado: 3.5 },
    regra_acima_de_100: 'Some 1d ao GdE e ao GeB para cada 10 pontos inteiros de Força acima de 100.',
    linhas
  };
  writeFileSync(new URL('../data/adamar-rpg/tabela-dano.json', import.meta.url), JSON.stringify(tabela, null, 2) + '\n');
  console.log('tabela de dano do Adamar RPG: ST 10 → ' + linha(10).gdp + ' / ' + linha(10).geb + ' · ST 14 → ' + linha(14).gdp + ' / ' + linha(14).geb + ' · ST 20 → ' + linha(20).gdp + ' / ' + linha(20).geb);
}
