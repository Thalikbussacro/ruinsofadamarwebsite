#!/usr/bin/env python3
# Gera data/adamar/npcs.json: NPCs genéricos no formato de ficha do Adamar RPG.
# Cada perícia é dada pelo NH desejado; o script calcula os pontos pela curva do sistema.
# Uso: python3 tools/gerar-npcs.py  (depois: node tools/gerar-dados.mjs)
import json, os, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META = json.loads(subprocess.check_output(['node', os.path.join(RAIZ, 'tools', 'npcs-meta.mjs')]))
SAIDA = os.path.join(RAIZ, 'data', 'adamar', 'npcs.json')
P, E, T = META['p'], META['e'], META['t']

MIN_REL = {'Fácil': 0, 'Média': -1, 'Difícil': -2, 'Muito Difícil': -3}
CUSTOS = [1, 2, 4, 8]  # depois, +4 por nível

def pontos_para(rel, dif):
    passo = rel - MIN_REL[dif]
    if passo < 0:
        passo = 0  # abaixo do mínimo: compra o nível mais baixo
    if passo < 4:
        return CUSTOS[passo]
    return 8 + 4 * (passo - 3)

def base_attr(sigla, at, aj):
    st, dx, iq, ht = at
    return {'ST': st, 'DX': dx, 'IQ': iq, 'HT': ht,
            'Per': iq + aj.get('per', 0), 'Vontade': iq + aj.get('vontade', 0)}[sigla]

ESP_PADRAO = {'sobrevivencia': 'Florestas', 'cavalgar': 'Cavalo', 'escudo': 'Escudo', 'arma-de-arremesso': 'Faca',
              'sacar-rapido': 'Espada', 'conhecimento-do-terreno': 'Região de origem', 'carroceiro': 'Equinos',
              'armeiro': 'Armas brancas', 'ferreiro': 'Ferro', 'ritual-religioso': 'Fé local', 'trato-social': 'Plebe',
              'naturalista': 'Adamar', 'instrumentos-musicais': 'Alaúde', 'remo-vela': 'Barco pequeno',
              'manejo-de-barcos': 'Barco pequeno', 'historia': 'Região', 'teologia': 'Fé local'}

NPCS = []

def npc(id, nome, grupo, resumo, at, pericias, tracos=(), equip=(), aj=None, naturais=(), sem_desarmado=False,
        bolsa=0, notas='', tatica='', ameaca='media', social=None):
    aj = aj or {}
    lista = []
    for x in pericias:
        pid, nh = x[0], x[1]
        if pid not in P:
            raise KeyError(id + ': perícia ' + pid)
        m = P[pid]
        rel = nh - base_attr(m['a'], at, aj)
        sel = {'id': pid, 'pontos': pontos_para(rel, m['d'])}
        if m['esp']:
            sel['especializacao'] = x[2] if len(x) > 2 else ESP_PADRAO.get(pid, 'Geral')
        lista.append(sel)
    tr = []
    for t in tracos:
        tid, esc = (t, {}) if isinstance(t, str) else t
        if tid not in T:
            raise KeyError(id + ': traço ' + tid)
        ce = T[tid]['ce'] or {}
        if ce.get('autocontrole') and 'autocontrole' not in esc:
            esc = dict(esc, autocontrole=12)
        if ce.get('tipo') == 'niveis' and 'nivel' not in esc:
            esc = dict(esc, nivel=1)
        if ce.get('tipo') == 'opcoes' and 'opcao' not in esc:
            esc = dict(esc, opcao=0)
        if ce.get('tipo') == 'faixa' and 'valor' not in esc:
            esc = dict(esc, valor=ce['max'] if abs(ce['max']) < abs(ce['min']) else ce['min'])
        tr.append({'id': tid, 'escolha': esc})
    eq = []
    for it in equip:
        if isinstance(it, str):
            it = (it, 1, 'equipado')
        iid, q, local = (list(it) + [1, 'equipado'])[:3]
        if iid not in E:
            raise KeyError(id + ': item ' + iid)
        eq.append({'id': iid, 'quantidade': q, 'local': local})
    ficha = {'atributos': {'st': at[0], 'dx': at[1], 'iq': at[2], 'ht': at[3]}, 'ajustes': aj,
             'pericias': lista, 'tracos': tr, 'equipamento': eq}
    if naturais:
        ficha['ataques_naturais'] = list(naturais)
    if sem_desarmado:
        ficha['sem_desarmado'] = True
    if social:
        ficha['social'] = social
    NPCS.append({'id': id, 'nome': nome, 'grupo': grupo, 'resumo': resumo, 'ameaca': ameaca, 'bolsa': bolsa,
                 'tatica': tatica, 'notas': notas, 'ficha': ficha})

def mordida(mod=0, tipo='corte', nome='Mordida'):
    return {'nome': nome, 'dano': {'base': 'gdp', 'mod': mod, 'tipo': tipo}, 'alcance': {'min': 0, 'max': 0}}
def garras(mod=0, tipo='corte', nome='Garras'):
    return {'nome': nome, 'dano': {'base': 'geb', 'mod': mod, 'tipo': tipo}, 'alcance': {'min': 0, 'max': 1}}
def chifrada(mod=0, tipo='perfuracao', nome='Chifrada'):
    return {'nome': nome, 'dano': {'base': 'gdp', 'mod': mod, 'tipo': tipo}, 'alcance': {'min': 0, 'max': 1}}
def coice(mod=0, nome='Coice'):
    return {'nome': nome, 'dano': {'base': 'gdp', 'mod': mod, 'tipo': 'contusao'}, 'alcance': {'min': 0, 'max': 1}}

# ===================== ANIMAIS =====================
ANIMAL = dict(sem_desarmado=True, bolsa=0)
npc('cao-de-guarda', 'Cão de guarda', 'animais', 'Cão grande treinado para vigiar quintais, portões e rebanhos.',
    (10, 12, 4, 12), [('briga', 13), ('observacao', 14), ('rastreamento', 15)], ['sentidos-agucados'],
    aj={'per': 8, 'vontade': 6, 'velocidade': 0.25, 'deslocamento': 3}, naturais=[mordida(0)], ameaca='baixa',
    tatica='Late antes de atacar. Morde a perna ou o braço armado e segura; obedece ao dono e larga ao comando.',
    notas='Fareja quem se esconde (Rastreamento 15). Foge se o dono cair e ele estiver ferido.', **ANIMAL)
npc('cao-de-caca', 'Cão de caça', 'animais', 'Cão magro e rápido, usado em matilhas para cercar caça grande.',
    (8, 12, 4, 12), [('briga', 12), ('rastreamento', 16), ('observacao', 13)], [('sentidos-agucados', {'nivel': 2})],
    aj={'per': 8, 'vontade': 5, 'velocidade': 0.5, 'deslocamento': 4}, naturais=[mordida(-1)], ameaca='baixa',
    tatica='Corre em matilha de 3 a 6, cerca e morde por trás enquanto outro distrai.',
    notas='Excelente para seguir pista: o caçador usa o NH do cão para achar rastro.', **ANIMAL)
npc('lobo', 'Lobo', 'animais', 'Predador de matilha das florestas de Roestia; caça no inverno perto das vilas.',
    (10, 12, 4, 12), [('briga', 14), ('rastreamento', 15), ('furtividade', 13), ('observacao', 14)], ['sentidos-agucados', 'visao-noturna'],
    aj={'per': 8, 'vontade': 6, 'velocidade': 0.5, 'deslocamento': 3}, naturais=[mordida(0)], ameaca='media',
    tatica='Matilha de 4 a 8. Testam a presa, atacam os mais fracos e as pernas; quem cai é cercado.',
    notas='A matilha recua quando o líder é ferido ou quando metade cai. Fogo assusta (teste de Vontade 10).', **ANIMAL)
npc('lobo-alfa', 'Lobo alfa', 'animais', 'O líder da matilha: maior, mais velho, cheio de cicatrizes.',
    (13, 13, 5, 13), [('briga', 15), ('rastreamento', 16), ('furtividade', 14), ('observacao', 15)],
    ['sentidos-agucados', 'visao-noturna', ('duro-de-matar', {'nivel': 2})],
    aj={'per': 8, 'vontade': 7, 'velocidade': 0.5, 'deslocamento': 3, 'pv': 2}, naturais=[mordida(1)], ameaca='alta',
    tatica='Fica atrás no começo e entra quando alguém se separa do grupo. Morde o pescoço de quem está no chão.',
    notas='Se ele cair ou fugir, o resto da matilha foge também.', **ANIMAL)
npc('javali', 'Javali', 'animais', 'Porco selvagem de presas afiadas; teimoso e muito perigoso quando ferido.',
    (14, 10, 4, 13), [('briga', 12), ('observacao', 12)], [('duro-de-matar', {'nivel': 2}), 'hipoalgia-alto-limiar-de-dor'],
    aj={'per': 8, 'vontade': 8, 'pv': 4, 'deslocamento': 2}, naturais=[chifrada(1, 'corte', 'Presas')], ameaca='media',
    tatica='Investe em linha reta e rasga a coxa. Ferido, não foge: luta até cair.',
    notas='O couro grosso dá NP 1 em todo o corpo (já descontar no dano). Rende muita carne.', **ANIMAL)
npc('urso', 'Urso pardo', 'animais', 'Urso grande das matas e montanhas; evita gente, mas defende filhotes e comida.',
    (20, 11, 5, 13), [('briga', 13), ('observacao', 12), ('natacao', 13)], [('duro-de-matar', {'nivel': 3}), 'hipoalgia-alto-limiar-de-dor'],
    aj={'per': 7, 'vontade': 8, 'pv': 4, 'velocidade': -0.25, 'deslocamento': 1}, naturais=[mordida(0), garras(0, 'corte', 'Patada')], ameaca='alta',
    tatica='Fica de pé para assustar, depois avança com patadas. Agarra e morde quem está perto.',
    notas='Couro e gordura dão NP 2 em todo o corpo. Foge se perder metade dos PV longe dos filhotes.', **ANIMAL)
npc('auroque', 'Auroque', 'animais', 'Boi selvagem enorme, de chifres longos, que vive em manadas nas planícies.',
    (24, 9, 4, 13), [('briga', 11)], [('duro-de-matar', {'nivel': 2})],
    aj={'per': 8, 'vontade': 6, 'pv': 6, 'deslocamento': 2}, naturais=[chifrada(2), coice(0, 'Pisoteio')], ameaca='alta',
    tatica='Investe em quem se aproxima da manada. Derruba e pisoteia.',
    notas='NP 1 de couro. Uma manada assustada em estouro é um perigo maior que um auroque só.', **ANIMAL)
npc('alce', 'Alce', 'animais', 'Cervo gigante dos pântanos e florestas frias; arredio, mas brutal no cio.',
    (18, 10, 4, 12), [('briga', 11)], [],
    aj={'per': 8, 'vontade': 5, 'pv': 2, 'deslocamento': 3}, naturais=[chifrada(0, 'contusao', 'Galhada'), coice(1)], ameaca='media',
    tatica='Abaixa a galhada e investe; dá coices com as patas da frente em quem está caído.',
    notas='Normalmente foge. Só luta encurralado ou na época do cio.', **ANIMAL)
npc('felino-montes', 'Felino montês', 'animais', 'Grande gato pardo das montanhas, que caça de emboscada.',
    (12, 14, 4, 12), [('briga', 15), ('furtividade', 16), ('salto', 15), ('escalada', 15), ('observacao', 14)],
    ['sentidos-agucados', ('visao-noturna', {'nivel': 3})],
    aj={'per': 8, 'vontade': 6, 'velocidade': 0.5, 'deslocamento': 2}, naturais=[mordida(0), garras(-1)], ameaca='media',
    tatica='Salta de uma pedra ou galho sobre a presa (Surpresa) e morde a nuca. Se a primeira investida falha, recua.',
    notas='Caça sozinho. Prefere ovelhas e cabras, mas ataca viajante isolado no inverno.', **ANIMAL)
npc('vibora', 'Víbora', 'animais', 'Cobra venenosa das pedras quentes e do capim alto.',
    (3, 13, 3, 11), [('briga', 14), ('furtividade', 15)], [],
    aj={'per': 9, 'vontade': 7, 'pv': 0, 'velocidade': -1, 'deslocamento': -2}, naturais=[mordida(-2, 'perfuracao', 'Picada')], ameaca='baixa',
    tatica='Só pica quando pisada ou encurralada.',
    notas='Veneno: se a picada furar a pele, teste de VIT; falha tira 1d PV e deixa o membro inchado por um dia. Rola o dano pelo veneno, não pela força.', **ANIMAL)
npc('falcao', 'Falcão', 'animais', 'Ave de rapina usada na caça pelos nobres; selvagem, defende o ninho.',
    (4, 14, 4, 11), [('briga', 14), ('observacao', 16)], [('sentidos-agucados', {'nivel': 3})],
    aj={'per': 10, 'vontade': 6, 'pv': 0, 'velocidade': 1, 'deslocamento': 6}, naturais=[garras(-1, 'corte', 'Garras')], ameaca='baixa',
    tatica='Mergulha no rosto e nos olhos e sobe de novo. Atacar ave em voo tem −4 por tamanho e velocidade.',
    notas='Voando, o deslocamento é 3× o mostrado. Treinado (Falcoaria), traz caça pequena.', **ANIMAL)
npc('cavalo-de-guerra', 'Cavalo de guerra', 'animais', 'Cavalo pesado treinado para não fugir do combate.',
    (24, 9, 4, 12), [('briga', 11)], [('destemor', {'nivel': 2})],
    aj={'per': 6, 'vontade': 7, 'pv': 0, 'velocidade': 0.75, 'deslocamento': 3}, naturais=[coice(1), mordida(-1, 'contusao')], ameaca='media',
    tatica='Escoiceia e morde ao comando do cavaleiro (Cavalgar). Sem cavaleiro, só se defende.',
    notas='Leva um cavaleiro de armadura sem cair de carga. Vale de 1.500 a 3.000 coroas.', **ANIMAL)

# ===================== MONSTROS (low fantasy) =====================
npc('lobo-descomunal', 'Lobo descomunal', 'monstros', 'Lobo do tamanho de um pônei, filho de matilhas que vivem perto de masmorras.',
    (17, 13, 5, 13), [('briga', 15), ('rastreamento', 16), ('furtividade', 14), ('observacao', 15)],
    ['sentidos-agucados', ('visao-noturna', {'nivel': 3}), ('duro-de-matar', {'nivel': 2})],
    aj={'per': 8, 'vontade': 7, 'pv': 3, 'velocidade': 0.5, 'deslocamento': 3}, naturais=[mordida(1)], sem_desarmado=True, ameaca='alta',
    tatica='Derruba com o peso (teste de FOR ou DES de quem é mordido para não cair) e morde quem está no chão.',
    notas='Pelagem grossa: NP 1. Onde aparece um, a mana da região está alta.')
npc('aranha-gigante', 'Aranha gigante', 'monstros', 'Aranha do tamanho de um cão grande que tece teias entre árvores e em grutas.',
    (12, 13, 3, 12), [('briga', 14), ('furtividade', 15), ('escalada', 17)], [('visao-noturna', {'nivel': 3})],
    aj={'per': 9, 'vontade': 8, 'pv': 0, 'deslocamento': 2}, naturais=[mordida(-1, 'perfuracao', 'Picada')], sem_desarmado=True, ameaca='media',
    tatica='Espera na teia. Quem toca a teia fica preso (FOR 14 ou um turno cortando). Pica e recua para o alto.',
    notas='Veneno: VIT−2; falha deixa paralisado por 1d minutos. Carapaça NP 2 no tronco.')
npc('rato-gigante', 'Rato gigante', 'monstros', 'Rato do tamanho de um gato, que vive em bandos nos esgotos e nos porões de masmorras.',
    (5, 12, 3, 12), [('briga', 13), ('furtividade', 14), ('natacao', 13)], [('visao-noturna', {'nivel': 2})],
    aj={'per': 9, 'vontade': 6, 'pv': 1, 'deslocamento': 1}, naturais=[mordida(0)], sem_desarmado=True, ameaca='baixa',
    tatica='Bando de 6 a 12. Cercam e mordem as pernas; somem quando metade morre.',
    notas='Mordida infecciona: quem perder 3 PV ou mais por mordidas faz VIT no dia seguinte; falha é febre por 1d dias (−2 em tudo).')
npc('carnical', 'Carniçal', 'monstros', 'Gente que comeu carne de morto em lugar de mana alta e virou outra coisa: magra, cinzenta, faminta.',
    (12, 12, 7, 12), [('briga', 14), ('furtividade', 14), ('escalada', 13)], [('visao-noturna', {'nivel': 3}), 'hipoalgia-alto-limiar-de-dor'],
    aj={'per': 5, 'vontade': 3}, naturais=[mordida(0), garras(-1)], sem_desarmado=True, ameaca='media',
    tatica='Caça em bando de 2 a 5, de noite, em cemitérios e campos de batalha. Arrasta quem cai para longe.',
    notas='Paralisia: quem for ferido pelas garras faz VIT; falha perde o próximo turno. Fogo causa ×1,5 de dano. Foge da luz forte.')
npc('morto-andante', 'Morto andante', 'monstros', 'Cadáver erguido pela mana de uma masmorra ou por um ritual. Lento, incansável.',
    (13, 9, 4, 12), [('briga', 11)], ['hipoalgia-alto-limiar-de-dor', ('destemor', {'nivel': 5})],
    aj={'per': 4, 'vontade': 8, 'pv': 4, 'velocidade': -0.5}, naturais=[mordida(0, 'contusao'), garras(-2, 'contusao', 'Agarrão')], ameaca='media',
    tatica='Avança em linha reta para o vivo mais próximo. Agarra e morde. Não defende (sem Esquiva útil: Esquiva−3).',
    notas='Não sente choque nem dor. Só para com PV a −1×PV ou com a cabeça destruída. Contusão no crânio causa ×2.')
npc('hospedeiro-wendigo', 'Hospedeiro do Wendigo', 'monstros', 'Mortal que aceitou a força do Wendigo: feroz, forte, sempre com fome.',
    (15, 12, 9, 13), [('briga', 15), ('maca-machado', 14), ('rastreamento', 13), ('furtividade', 13), ('sobrevivencia', 14, 'Florestas')],
    [('visao-noturna', {'nivel': 2}), 'hipoalgia-alto-limiar-de-dor', ('duro-de-matar', {'nivel': 2})],
    aj={'per': 3, 'vontade': 2, 'pv': 3}, equip=['machado', 'tunica-de-pele'], naturais=[mordida(0)], ameaca='alta', bolsa=8,
    tatica='Ataca de surpresa em noite fria. Prefere morder e arrancar; carrega o corpo para comer depois.',
    notas='Vem com 1d−2 cultistas comuns (use Bandido de estrada). Frio não o afeta. Quem for mordido e sobreviver ouve sussurros por uma semana (teste de Vontade por noite para dormir).')
npc('cria-de-masmorra', 'Cria de masmorra', 'monstros', 'Coisa sem forma fixa que nasce da mana das masmorras: pele de pedra, muitos olhos, muitas bocas.',
    (16, 11, 4, 14), [('briga', 13)], [('visao-noturna', {'nivel': 5}), ('duro-de-matar', {'nivel': 3})],
    aj={'per': 8, 'vontade': 8, 'pv': 6, 'velocidade': -0.25}, naturais=[mordida(1), garras(1, 'corte', 'Tentáculo')], sem_desarmado=True, ameaca='alta',
    tatica='Fica no salão onde nasceu e ataca tudo o que entra. Não persegue para fora da masmorra.',
    notas='Pele de pedra: NP 3 em todo o corpo. Ao morrer, deixa um cristal de mana (vale 100 a 300 coroas, ou serve de combustível para magia).')
npc('ogro', 'Ogro', 'monstros', 'Gigante de três metros, burro e guloso, que vive em grutas e cobra pedágio em pontes e passagens.',
    (22, 10, 7, 14), [('briga', 13), ('maca-machado-de-duas-maos', 13), ('intimidacao', 13)],
    [('duro-de-matar', {'nivel': 3}), 'hipoalgia-alto-limiar-de-dor', 'ingenuo'],
    aj={'per': 2, 'vontade': 4, 'pv': 4, 'deslocamento': 2}, equip=['malho', 'tunica-de-pele'], ameaca='muito alta', bolsa=60,
    tatica='Balança o malho em quem está mais perto. Alcance 2 por causa do tamanho. Pode ser enganado (Lábia) com comida ou ouro.',
    notas='Tamanho +1: quem o ataca ganha +1 para acertar. Couro grosso NP 1. Guarda o que tomou dos viajantes na gruta.')
npc('serpente-gigante', 'Serpente gigante', 'monstros', 'Cobra de oito metros dos pântanos quentes, que esmaga a presa.',
    (20, 12, 3, 13), [('briga', 14), ('furtividade', 14), ('natacao', 15)], [('duro-de-matar', {'nivel': 2})],
    aj={'per': 9, 'vontade': 8, 'pv': 4}, naturais=[mordida(0, 'perfuracao'), {'nome': 'Constrição', 'dano': {'base': 'geb', 'mod': 0, 'tipo': 'contusao'}, 'alcance': {'min': 0, 'max': 0}}],
    sem_desarmado=True, ameaca='alta',
    tatica='Morde para agarrar; depois enrola e aperta (Constrição a cada turno, sem rolar para acertar enquanto segura).',
    notas='Para escapar: disputa de FOR contra 20, ou Fuga. Escamas NP 2.')
npc('javali-corrompido', 'Javali corrompido', 'monstros', 'Javali deformado pela mana de uma masmorra: maior, com presas tortas e olhos vermelhos.',
    (18, 11, 4, 14), [('briga', 13)], [('duro-de-matar', {'nivel': 3}), 'hipoalgia-alto-limiar-de-dor'],
    aj={'per': 8, 'vontade': 9, 'pv': 4, 'deslocamento': 2}, naturais=[chifrada(2, 'corte', 'Presas')], sem_desarmado=True, ameaca='alta',
    tatica='Investe sem medo, mesmo contra grupos armados. Nunca foge.',
    notas='Couro NP 2. A carne é ruim: quem come faz VIT ou passa mal por um dia.')

# ===================== GENTE COMUM =====================
npc('campones', 'Camponês', 'gente', 'Gente da roça: planta, cuida dos bichos, conhece cada palmo da terra.',
    (11, 10, 10, 11), [('cultivo', 12), ('adestramento-de-animais', 10), ('briga', 11), ('faca', 10), ('conhecimento-do-terreno', 12), ('carroceiro', 10)],
    equip=['faca', 'sapatos', 'tunica-armadura', ('racao-de-viagem', 2, 'levado')], ameaca='baixa', bolsa=4,
    tatica='Não luta. Foge, se esconde ou pede ajuda.', notas='Sabe dos boatos da vila, das trilhas e de quem anda roubando galinha.')
npc('miliciano', 'Miliciano da vila', 'gente', 'Camponês armado com o que tinha em casa para defender a vila.',
    (11, 10, 10, 11), [('cultivo', 12), ('armas-de-haste', 10), ('briga', 11), ('lanca', 10)],
    equip=['lanca', 'armadura-de-couro', 'sapatos'], ameaca='baixa', bolsa=5,
    tatica='Luta em grupo e perto de casa, sempre atrás de alguém com mais coragem.',
    notas='Foge ou se rende ao perder metade dos PV ou ao ver um companheiro cair.')
npc('mercador', 'Mercador viajante', 'gente', 'Vende de vila em vila com uma carroça e um burro; sabe o preço de tudo.',
    (9, 10, 12, 10), [('comercio', 14), ('labia', 13), ('carroceiro', 12), ('analise-de-mercado', 11), ('faca', 10), ('deteccao-de-mentiras', 11)],
    ['lingua-ferina'], equip=['adaga', 'sapatos', 'algibeira-bolsa-pequena', ('balanca-e-pesos', 1, 'levado'), ('mochila', 1, 'equipado')],
    ameaca='baixa', bolsa=120, social={'riqueza': 'rico'},
    tatica='Paga para não lutar. Contrata guardas (use Guarda da cidade ou Mercenário).',
    notas='Carrega mercadoria de 300 a 800 coroas. Compra o que o grupo achar por metade do preço.')
npc('taverneiro', 'Taverneiro', 'gente', 'Dono de taverna na estrada: serve, ouve e repara em quem chega.',
    (11, 10, 11, 11), [('culinaria', 13), ('comercio', 12), ('boemia', 14), ('briga', 12), ('espada-de-lamina-larga', 11), ('deteccao-de-mentiras', 11), ('manha', 11)],
    equip=['porrete', 'sapatos'], ameaca='baixa', bolsa=40,
    tatica='Bate com o porrete em bêbado brigão e chama a guarda.', notas='Melhor fonte de boatos da região, por um preço ou uma bebida paga.')
npc('ferreiro', 'Ferreiro', 'gente', 'Ferreiro de vila: forte, de braços queimados, faz de ferradura a ponta de lança.',
    (13, 10, 10, 12), [('ferreiro', 13), ('armeiro', 11), ('maca-machado', 11), ('briga', 12), ('comercio', 10)],
    equip=['maca', 'jaqueta-de-couro', 'luvas-de-couro', 'botas'], ameaca='baixa', bolsa=30,
    tatica='Luta com o martelo para defender a oficina e a família.', notas='Conserta armas e armaduras: 1/10 do preço por dia de trabalho.')
npc('cacador', 'Caçador', 'gente', 'Caçador das matas, que vive de carne, couro e de guiar quem paga.',
    (11, 12, 10, 12), [('arco', 13), ('sobrevivencia', 13, 'Florestas'), ('rastreamento', 13), ('furtividade', 12), ('armadilhas', 11), ('faca', 12), ('camuflagem', 11)],
    ['senso-de-direcao'], equip=['arco-comum', 'facao', 'jaqueta-de-couro', 'botas', ('aljava-de-ombro', 1, 'equipado'), ('corda-3-8', 1, 'levado')],
    ameaca='media', bolsa=10,
    tatica='Atira de longe e some no mato. Não enfrenta grupo armado de frente.', notas='Bom guia: conhece água, abrigo e onde as feras dormem.')
npc('curandeira', 'Curandeira', 'gente', 'Conhece ervas, partos e ossos quebrados; os vizinhos a respeitam e a temem um pouco.',
    (9, 10, 12, 11), [('medicina-alternativa', 13), ('primeiros-socorros', 14), ('farmacia', 11), ('coleta', 14), ('diagnose', 11), ('faca', 9)],
    ['empatia'], equip=['faca', 'sapatos', ('kit-de-primeiros-socorros', 1, 'levado'), ('bandagens', 2, 'levado')], ameaca='baixa', bolsa=15,
    tatica='Não luta. Ameaça com maldição (que pode nem existir).', notas='Trata ferimentos por 5 a 20 coroas. Vende remédios de ervas.')
npc('sacerdote-de-aldeia', 'Sacerdote de aldeia', 'gente', 'Cuida do templo pequeno da vila, dos ritos e dos mortos.',
    (10, 10, 12, 11), [('ritual-religioso', 13), ('teologia', 11), ('diplomacia', 12), ('primeiros-socorros', 12), ('escrita', 12), ('bastao', 10)],
    ['clericato'], equip=['bordao-bastao', 'sandalias'], ameaca='baixa', bolsa=12,
    tatica='Tenta acalmar e negociar. Luta com o bordão só para proteger o templo.', notas='Sabe ler e escrever. Guarda os registros de nascimentos e mortes da vila.')

# ===================== GUARDAS E SOLDADOS =====================
npc('guarda-de-vila', 'Guarda de vila', 'guardas', 'Morador pago para vigiar o portão e prender bêbado.',
    (11, 10, 10, 11), [('lanca', 11), ('briga', 11), ('observacao', 10), ('escudo', 11)],
    equip=['lanca', 'escudo-pequeno', 'armadura-de-couro', 'elmo-de-couro', 'botas'], ameaca='baixa', bolsa=6,
    tatica='Chama reforço antes de lutar. Tenta prender, não matar.', notas='Conhece todo mundo da vila; desconfia de estranho armado.')
npc('guarda-da-cidade', 'Guarda da cidade', 'guardas', 'Guarda de muralha e ronda das ruas; treinado, mas mal pago.',
    (11, 11, 10, 11), [('lanca', 12), ('espadas-curtas', 11), ('escudo', 12), ('briga', 12), ('observacao', 11), ('sobrevivencia-urbana', 10)],
    [('dever', {'opcao': 2})], equip=['lanca', 'espada-curta', 'escudo-medio', 'camisa-de-cota-de-malha', 'elmo-de-legionario', 'botas'],
    ameaca='media', bolsa=10,
    tatica='Ronda em dupla. Usa o apito e cerca; com suborno de 10 a 50 coroas, às vezes olha para o outro lado.', notas='Hierarquia 1 na guarda da cidade.')
npc('sargento-da-guarda', 'Sargento da guarda', 'guardas', 'Veterano que comanda a ronda; conhece os becos e os ladrões pelo nome.',
    (12, 12, 11, 12), [('espada-de-lamina-larga', 14), ('escudo', 14), ('briga', 13), ('lideranca', 12), ('sobrevivencia-urbana', 12), ('interrogatorio', 11), ('intimidacao', 12)],
    [('hierarquia', {'nivel': 2}), ('dever', {'opcao': 2}), 'duro-de-matar'],
    equip=['espada-larga', 'escudo-medio', 'cota-de-malha-longa', 'elmo-de-legionario', 'botas', 'manoplas'], ameaca='media', bolsa=25,
    tatica='Organiza a ronda: dois cercam, um chama reforço. Luta bem e não se assusta.', notas='Pode ser aliado ou rival; cobra favores.')
npc('lanceiro', 'Lanceiro', 'guardas', 'Soldado raso do exército do senhor local: lança, escudo e muita marcha.',
    (11, 11, 10, 12), [('lanca', 12), ('escudo', 12), ('briga', 11), ('soldado', 11), ('caminhada', 12)],
    [('dever', {'opcao': 2})], equip=['lanca', 'escudo-medio', 'armadura-de-couro', 'elmo-de-couro', 'botas', ('racao-de-viagem', 3, 'levado')],
    ameaca='media', bolsa=8,
    tatica='Luta em fileira: só ataca com a lança quem está à frente dos escudos.', notas='Moral alta enquanto o sargento estiver de pé.')
npc('soldado-veterano', 'Soldado veterano', 'guardas', 'Já sobreviveu a três campanhas; não se impressiona com nada.',
    (12, 12, 10, 12), [('espada-de-lamina-larga', 14), ('escudo', 14), ('lanca', 13), ('briga', 13), ('soldado', 13), ('primeiros-socorros', 11)],
    [('dever', {'opcao': 2}), 'duro-de-matar', 'fleuma'],
    equip=['espada-larga', 'escudo-medio', 'cota-de-malha-longa', 'elmo-de-legionario', 'perneiras-de-couro-reforcado', 'botas'],
    ameaca='media', bolsa=20,
    tatica='Defende muito (Defesa Total quando cercado) e ataca quando o inimigo erra.', notas='Fleuma: não precisa testar medo por sangue ou morte.')
npc('besteiro', 'Besteiro', 'guardas', 'Soldado de muralha com besta; atira de cima das ameias.',
    (11, 11, 10, 11), [('besta', 13), ('espadas-curtas', 11), ('observacao', 11), ('soldado', 10)],
    [('dever', {'opcao': 2})], equip=['besta', 'espada-curta', 'armadura-de-couro', 'elmo-de-couro', 'botas'], ameaca='media', bolsa=8,
    tatica='Atira e recarrega atrás de cobertura (a besta leva 4 turnos para armar). De perto, usa a espada curta.', notas='Em grupo, atiram juntos no mesmo alvo.')
npc('batedor-a-cavalo', 'Batedor a cavalo', 'guardas', 'Cavaleiro leve que vigia estradas e leva mensagens.',
    (11, 12, 10, 11), [('cavalgar', 14), ('arco', 12), ('espada-de-lamina-larga', 12), ('observacao', 12), ('conhecimento-do-terreno', 12), ('sobrevivencia', 11, 'Planícies')],
    [('dever', {'opcao': 2})], equip=['espada-larga', 'arco-curto', 'jaqueta-de-couro', 'botas', ('aljava-de-ombro', 1, 'equipado')],
    ameaca='media', bolsa=15,
    tatica='Não fica para lutar: observa, atira e corre para avisar. Acompanha um Cavalo de guerra (use os números do animal, com deslocamento +2).',
    notas='Leva mensagens seladas; pode ser comprado por informação.')
npc('cavaleiro', 'Cavaleiro', 'guardas', 'Pequeno nobre de armadura completa, treinado desde criança para a guerra.',
    (13, 12, 11, 12), [('espada-de-lamina-larga', 15), ('escudo', 15), ('cavalgar', 14), ('lanca-de-justa', 14), ('lideranca', 12), ('heraldica', 11), ('trato-social', 12, 'Nobreza')],
    [('codigo-de-honra', {'valor': -10}), 'duro-de-matar', ('dever', {'opcao': 1})],
    equip=['espada-larga', 'escudo-grande', 'corselete-de-aco', 'mangas-de-cota-de-malha', 'perneiras-de-cota-de-malha', 'elmo-grande', 'manoplas', 'sollerets'],
    ameaca='muito alta', bolsa=150, social={'status': 2, 'riqueza': 'rico'},
    tatica='Desafia o líder inimigo. A cavalo (Cavalo de guerra), investe com a lança de justa. Aceita rendição honrada.',
    notas='Vem com 1 escudeiro (use Lanceiro) e às vezes 2 a 4 lanceiros. Resgate de 500 a 2.000 coroas se capturado.')

# ===================== GUERREIROS =====================
npc('mercenario', 'Mercenário', 'guerreiros', 'Espada de aluguel: luta por quem paga, enquanto pagar.',
    (12, 11, 10, 12), [('maca-machado', 13), ('escudo', 13), ('briga', 12), ('soldado', 11), ('boemia', 12), ('intimidacao', 11)],
    ['cobica'], equip=['machado', 'escudo-medio', 'camisa-de-cota-de-malha', 'elmo-de-couro', 'botas', 'faca'], ameaca='media', bolsa=25,
    tatica='Luta enquanto estiver ganhando. Se o pagamento parecer perdido, troca de lado ou foge.', notas='Contrato típico: 15 a 30 coroas por dia.')
npc('mercenario-veterano', 'Mercenário veterano', 'guerreiros', 'Capitão de pequena companhia; luta bem e sabe quando não lutar.',
    (13, 12, 11, 12), [('espada-de-lamina-larga', 15), ('escudo', 14), ('briga', 13), ('tatica', 12), ('lideranca', 12), ('soldado', 13), ('comercio', 10)],
    ['duro-de-matar', 'cobica'], equip=['espada-larga', 'escudo-medio', 'cota-de-malha-longa', 'elmo-de-legionario', 'mangas-de-couro-reforcado', 'perneiras-de-couro-reforcado', 'botas', 'adaga'],
    ameaca='alta', bolsa=60,
    tatica='Comanda 3 a 8 mercenários. Usa a Tática para cercar; negocia antes de arriscar a companhia.', notas='Pode ser contratado pelo grupo: 50 coroas por dia, adiantado.')
npc('duelista', 'Duelista', 'guerreiros', 'Espadachim de cidade, rápido e vaidoso, que vive de duelos e aulas.',
    (10, 14, 11, 11), [('rapieira', 16), ('adaga-de-esgrima', 13), ('acrobacia', 12), ('trato-social', 12, 'Nobreza'), ('intimidacao', 11), ('danca', 12)],
    ['reflexos-em-combate', 'orgulhoso'], equip=['rapieira', 'adaga', 'jaqueta-de-couro', 'botas'], ameaca='alta', bolsa=40,
    tatica='Apara com a rapieira e recua (Recuar dá +3 no Aparar de esgrima). Ataca rápido o braço armado ou o rosto.',
    notas='Reflexos em Combate: +1 em todas as defesas, nunca congela de surpresa. Aceita duelo por qualquer provocação.')
npc('guarda-costas', 'Guarda-costas', 'guerreiros', 'Brutamontes contratado para ficar entre o patrão e o perigo.',
    (14, 11, 10, 13), [('briga', 14), ('maca-machado', 13), ('luta-greco-romana', 12), ('observacao', 12), ('intimidacao', 13)],
    [('duro-de-matar', {'nivel': 2}), ('dever', {'opcao': 3})], equip=['maca', 'jaqueta-de-couro', 'manoplas', 'botas'], ameaca='media', bolsa=20,
    tatica='Fica entre o atacante e o patrão. Agarra e derruba quem chega perto.', notas='Obedece cegamente enquanto o pagamento estiver em dia.')
npc('lutador-de-arena', 'Lutador de arena', 'guerreiros', 'Favorito das apostas nas cidades grandes; luta para o público.',
    (14, 13, 9, 13), [('espadas-curtas', 15), ('rede', 13), ('briga', 15), ('escudo', 14), ('encenacao-de-combate', 13), ('lanca', 13)],
    [('duro-de-matar', {'nivel': 2}), 'hipoalgia-alto-limiar-de-dor', ('reputacao', {'formula': {'nivel': 0, 'alcance': 0}})],
    equip=['espada-curta', 'escudo-pequeno', 'rede-de-combate', 'saiote-de-couro-batido', 'mangas-de-couro-reforcado', 'elmo-de-bronze'],
    ameaca='alta', bolsa=35,
    tatica='Prende com a rede e golpeia quem está enrolado. Gosta de público e faz floreios.',
    notas='Conhecido na cidade (+1 de reação com quem frequenta a arena).')

# ===================== ARQUEIROS =====================
npc('arqueiro-raso', 'Arqueiro raso', 'arqueiros', 'Soldado com arco curto, treinado para atirar em grupo.',
    (11, 11, 10, 11), [('arco', 12), ('espadas-curtas', 11), ('soldado', 10), ('observacao', 11)],
    [('dever', {'opcao': 2})], equip=['arco-curto', 'espada-curta', 'armadura-de-couro', 'botas', ('aljava-de-ombro', 1, 'equipado')], ameaca='baixa', bolsa=6,
    tatica='Atira em salva ao comando. Recua quando o inimigo chega perto.', notas='Uma salva de 6 arqueiros: o narrador rola uma vez por arqueiro.')
npc('arqueiro-veterano', 'Arqueiro veterano', 'arqueiros', 'Arqueiro de arco longo que acerta um coelho a cem metros.',
    (12, 13, 10, 12), [('arco', 16), ('espadas-curtas', 12), ('observacao', 13), ('soldado', 12), ('sacar-rapido', 13, 'Flecha')],
    [('dever', {'opcao': 2}), ('sentidos-agucados', {'nivel': 1})], equip=['arco-longo', 'espada-curta', 'jaqueta-de-couro', 'botas', ('aljava-de-ombro', 1, 'equipado')],
    ameaca='alta', bolsa=15,
    tatica='Apontar 1 ou 2 turnos e atirar no rosto ou nas partes descobertas. Muda de posição a cada dois tiros.', notas='Precisão do arco longo +3 quando aponta.')
npc('batedor-da-floresta', 'Batedor da floresta', 'arqueiros', 'Patrulheiro das matas do senhor; caça caçadores ilegais e vigia as fronteiras.',
    (11, 13, 11, 12), [('arco', 15), ('faca', 13), ('sobrevivencia', 14, 'Florestas'), ('rastreamento', 14), ('furtividade', 14), ('camuflagem', 13), ('escalada', 12)],
    ['senso-de-direcao', ('visao-noturna', {'nivel': 1})], equip=['arco-comum', 'facao', 'jaqueta-de-couro', 'calcas-de-couro', 'botas', ('aljava-de-ombro', 1, 'equipado'), ('corda-3-8', 1, 'levado')],
    ameaca='media', bolsa=12,
    tatica='Segue o grupo escondido por horas antes de agir. Atira do alto de uma árvore e muda de lugar.', notas='Pode ser guia ou caçador do grupo, conforme de quem recebe.')
npc('fundibulario', 'Fundibulário', 'arqueiros', 'Pastor que aprendeu a funda para espantar lobo e agora serve na milícia.',
    (10, 12, 10, 11), [('funda', 13), ('faca', 12), ('adestramento-de-animais', 11), ('caminhada', 12)],
    equip=['funda', 'faca', 'tunica-de-pele', 'sandalias'], ameaca='baixa', bolsa=3,
    tatica='Atira pedras de longe; usa o que tiver no chão como munição.', notas='Munição grátis: pedras. Barato de contratar (5 coroas por dia).')

# ===================== BANDIDOS =====================
npc('bandido-de-estrada', 'Bandido de estrada', 'bandidos', 'Fugitivo, desertor ou camponês sem terra que rouba viajantes.',
    (11, 11, 10, 11), [('maca-machado', 12), ('briga', 12), ('furtividade', 11), ('faca', 11), ('intimidacao', 10)],
    ['cobica'], equip=['machadinha', 'faca', 'armadura-de-couro', 'botas'], ameaca='baixa', bolsa=8,
    tatica='Em bando de 4 a 8, embosca na curva da estrada. Exige a bolsa; luta se estiver em maior número.',
    notas='Foge quando metade do bando cai. Pode virar informante se poupado.')
npc('bandido-arqueiro', 'Bandido arqueiro', 'bandidos', 'O olho do bando: fica no alto com o arco enquanto os outros cercam.',
    (10, 12, 10, 11), [('arco', 13), ('faca', 12), ('furtividade', 12), ('camuflagem', 11)],
    ['cobica'], equip=['arco-curto', 'faca', 'jaqueta-de-couro', 'botas', ('aljava-de-ombro', 1, 'equipado')], ameaca='baixa', bolsa=6,
    tatica='Atira em quem resiste primeiro, sempre de cobertura.', notas='Some no mato se o bando perder.')
npc('chefe-de-bando', 'Chefe de bando', 'bandidos', 'Ex-soldado ou desertor que comanda o bando pelo medo.',
    (13, 12, 11, 12), [('espada-de-lamina-larga', 14), ('escudo', 13), ('briga', 13), ('lideranca', 12), ('intimidacao', 13), ('tatica', 11), ('sobrevivencia', 12, 'Florestas')],
    ['cobica', 'duro-de-matar', 'sadismo'], equip=['espada-larga', 'escudo-pequeno', 'camisa-de-cota-de-malha', 'elmo-de-couro', 'botas', 'adaga'],
    ameaca='alta', bolsa=80,
    tatica='Fica atrás no começo e entra contra o mais forte do grupo. Se cair, o bando se dispersa.', notas='Guarda o tesouro do bando num esconderijo (2d×50 coroas).')
npc('ladrao-de-cidade', 'Ladrão de cidade', 'bandidos', 'Batedor de carteira e arrombador dos becos das cidades grandes.',
    (9, 13, 11, 10), [('punga', 14), ('arrombamento', 13), ('furtividade', 14), ('faca', 13), ('sobrevivencia-urbana', 13), ('fuga', 12), ('escalada', 13), ('labia', 11)],
    ['cleptomania'], equip=['faca', 'jaqueta-de-couro', 'sapatos', ('gazuas', 1, 'levado')], ameaca='baixa', bolsa=18,
    tatica='Nunca luta se pode fugir. Corre pelos telhados e becos.', notas='Faz parte de uma guilda de ladrões; conhece receptadores.')
npc('assassino-de-aluguel', 'Assassino de aluguel', 'bandidos', 'Mata por encomenda, de preferência sem ser visto.',
    (11, 14, 12, 11), [('faca', 16), ('furtividade', 15), ('veneficio', 12), ('disfarce', 13, 'Plebe'), ('arma-de-arremesso', 14, 'Faca'), ('observacao', 13), ('escalada', 13)],
    ['reflexos-em-combate'], equip=['adaga', ('faca-pequena-de-arremesso', 3, 'equipado'), 'jaqueta-de-couro', 'sapatos', ('garrote', 1, 'levado')],
    ameaca='muito alta', bolsa=50,
    tatica='Ataca de surpresa por trás (sem defesa), mira órgãos vitais (−3, perfuração ×3). Foge se o primeiro golpe falhar.',
    notas='Adaga com veneno: VIT−2 ou 2d de dano extra. Preço de um contrato: 500 coroas ou mais.')
npc('contrabandista', 'Contrabandista', 'bandidos', 'Passa mercadoria sem imposto pelas fronteiras, rios e passagens.',
    (10, 11, 12, 11), [('contrabando', 14), ('labia', 13), ('comercio', 12), ('remo-vela', 12, 'Barco pequeno'), ('faca', 12), ('sobrevivencia-urbana', 12), ('ocultamento', 13)],
    equip=['facao', 'jaqueta-de-couro', 'botas', ('algibeira-bolsa-pequena', 1, 'equipado')], ameaca='baixa', bolsa=70,
    tatica='Suborna, mente, foge. Luta só para salvar a carga.', notas='Sabe caminhos secretos e quem é corrupto na guarda.')
npc('desertor-saqueador', 'Desertor saqueador', 'bandidos', 'Soldado que largou o exército e agora saqueia vilas indefesas.',
    (12, 11, 10, 12), [('lanca', 13), ('espadas-curtas', 12), ('escudo', 12), ('soldado', 11), ('intimidacao', 12), ('briga', 12)],
    ['cobica', 'sanguinolencia'], equip=['lanca', 'espada-curta', 'escudo-medio', 'camisa-de-cota-de-malha', 'elmo-de-couro', 'botas'],
    ameaca='media', bolsa=20,
    tatica='Luta como soldado: em grupo, de escudo. Mais cruel que um bandido comum.', notas='Há recompensa pela cabeça de desertores (20 a 50 coroas).')

json.dump({'descricao': 'NPCs genéricos do Adamar RPG em formato de ficha: atributos, perícias por pontos, traços e equipamento. As contas (NH, dano, NP, defesas) são feitas pelo motor da ficha. Gerado por tools/gerar-npcs.py.',
           'grupos': {'animais': 'Animais', 'monstros': 'Monstros', 'gente': 'Gente comum', 'guardas': 'Guardas e soldados',
                      'guerreiros': 'Guerreiros', 'arqueiros': 'Arqueiros', 'bandidos': 'Bandidos'},
           'ameacas': {'baixa': 'Ameaça baixa', 'media': 'Ameaça média', 'alta': 'Ameaça alta', 'muito alta': 'Ameaça muito alta'},
           'itens': NPCS}, open(SAIDA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(NPCS), 'NPCs')
