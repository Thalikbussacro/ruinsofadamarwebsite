// Imprime em JSON o que tools/gerar-npcs.py precisa saber do Adamar RPG:
// atributo, dificuldade e especialização das perícias, custo dos traços e itens.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
require('../js/dados-gurps.js');
require('../js/dados-adamar-rpg.js');
require('../js/sistemas.js');
const g = globalThis.Sistemas.obter('adamar-rpg');
const p = {}, e = {}, t = {};
g.pericias.forEach(x => { p[x.id] = { a: x.atributo, d: x.dificuldade, esp: !!x.especializacao, ad: x.adamar }; });
g.equipamento.forEach(x => { e[x.id] = { c: x.categoria, ad: x.adamar, nome: x.nome }; });
g.vantagens.concat(g.desvantagens).forEach(x => { t[x.id] = { ce: x.custo_estruturado || null, ad: x.adamar }; });
process.stdout.write(JSON.stringify({ p, e, t }));
