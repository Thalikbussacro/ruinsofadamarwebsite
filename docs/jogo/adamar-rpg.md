# Adamar RPG: decisões e o que ainda é igual ao GURPS

O Adamar RPG é o sistema de Ruínas de Adamar para a mesa. Ele é uma **cópia viva** do GURPS: `data/gurps/` é a base e `data/adamar-rpg/` guarda só o que muda. O site todo fala Adamar RPG: menus, catálogos, ficha, criador e área do mestre. O GURPS ficou só nos dados de base e nesta documentação.

Quanto já é próprio: `node tools/adamar-rpg.mjs`.

Regra de ouro da revisão de dezembro de 2026: **o que ainda é igual ao GURPS fica igual** e entra na lista do fim deste arquivo, para ser revisado depois. Divergir muito sem testar desbalanceia o jogo.

## Versão 0.2 (revisão de dezembro de 2026)

Decisões tiradas da revisão das 59 regras (JSON da página de revisão).

### Termos e siglas

| GURPS | Adamar RPG | Nome por extenso |
|---|---|---|
| ST | **FOR** | Força |
| DX | **DES** | Destreza |
| IQ | **INT** | Inteligência |
| HT | **VIT** | Vitalidade |
| NH | NH | Nível de Habilidade |
| RD | **NP** | Nível de Proteção |
| GdP | **GdE** | golpe de estocada |
| GeB | GeB | golpe em balanço |
| PV | PV | Pontos de Vida |
| PF | PF | Pontos de Fadiga |

Os termos da 0.1 (Nível, Proteção, Estocada, Golpe, Vida, Fôlego) saíram. HT virou VIT para não brigar com PF. Regra dos nomes: "Pontos de" é sempre uma reserva que diminui (PV, PF); atributos e Percepção são números que se rolam contra.

Como funciona: os dados guardam as siglas do GURPS nos campos que a conta usa (`atributo: "DX"`, `base: "gdp"`, ids). Na geração (`tools/gerar-dados.mjs`, `TERMOS_TELA` e `LIMPEZA`) os textos que aparecem na tela (nome, resumo, descrição, exemplos, sigla...) trocam as siglas e perdem as referências ao livro ("ver pág. 283", "do GURPS"). No código, `termo('ST')` devolve a sigla da tela. Onde: `data/adamar-rpg/meta.json` → `termos`.

### Teste: crítico fixo

3 ou 4 é sempre sucesso crítico; 17 ou 18 é sempre falha crítica, seja qual for o NH. O 5 e o 6 não viram crítico com NH alto. Onde: `regras.json` → `teste` (`fixo: true`), lido por `avaliarTeste` em `js/gurps-calculo.js`.

### Volta ao GURPS (desfeito da 0.1)

- **DES e INT** voltam a custar 20 por nível.
- **Curva de perícias** volta à do GURPS (1, 2, 4, 8, +4 por nível). A curva constante de 2 por nível saiu.
- **Dano por Força:** a fórmula própria foi recalibrada para ficar perto da tabela clássica, sem copiar a tabela: GdE médio = FOR − 7, GeB médio = (FOR − 6) × 0,9, dados = teto((média − 2) ÷ 3,5). De FOR 8 a 18 bate com a tabela de sempre (FOR 10: 1d−2 / 1d; FOR 14: 1d / 2d). Onde: `tools/adamar-rpg-dano.mjs` → `data/adamar-rpg/tabela-dano.json`.

### Aparência

| Nível | Pontos | Reação |
|---|---|---|
| Muito feio | −5 | −2 |
| Feio | −2 | −1 |
| Comum | 0 | 0 |
| Bonito | +2 | +1 |
| Muito bonito | +5 | +2 |

Fichas antigas com outros níveis são convertidas ao abrir (`aparencia.antigos`).

### Riqueza

| Nível | Pontos | Dinheiro inicial |
|---|---|---|
| Muito pobre | −5 | ×0,2 |
| Pobre | −2 | ×0,5 |
| Normal | 0 | ×1 |
| Rico | +10 | ×2 |
| Muito rico | +20 | ×5 |

Multimilionário não existe na criação. Riqueza não dá Status de graça. Fichas antigas convertem: falido → muito pobre, batalhador → pobre, confortável → rico, podre de rico → muito rico.

### Status: cinco níveis de influência

| Nível | Pontos | Quem é |
|---|---|---|
| Nem é cidadão | −10 | escravo, foragido, estrangeiro sem papéis |
| Subemprego | −5 | servo, pária, vive de bicos |
| Normal | 0 | camponês, artesão, soldado |
| Influente | +10 | mercador próspero, mestre de ofício, sacerdote de aldeia |
| Muito influente | +20 | cavaleiro, pequeno senhor, magistrado |

Ninguém começa como rei ou barão. Onde: `regras.json` → `status.niveis`, lido por `custoStatus`.

### Nível tecnológico

NT3 fixo. A desvantagem NT baixo saiu; o criador não deixa mudar o NT.

Itens de NT4 sem pólvora que combinam com o fim da era medieval ficam liberados: Rapieira, Sabre, Cutelo, Terçado, Casaco de Couro de Búfalo e Telescópio. A Shuriken também (NT2, antes com o narrador). Algemas viraram Grilhões (NT3, 50 coroas, 1 kg) e o Kit de Disfarces voltou como NT3 (200 coroas, 4,5 kg). Tudo de pólvora continua fora, como diz o cânone (materialidade). Onde: `data/adamar-rpg/equipamento.json`.

### Qualidade dos itens

Cinco níveis: Péssima, Baixa, Normal, Ótima, Excelente. Cada tipo de item tem o seu efeito e multiplicador de preço (`regras.json` → `qualidade_itens`):

- **Armas:** Péssima ×0,2 e dano −1; Baixa ×0,4; Ótima ×4 e dano +1; Excelente ×20 e dano +2.
- **Armaduras:** Péssima ×0,25 e NP −1; Baixa ×0,5; Ótima ×3; Excelente ×10 e NP +1.
- **Equipamento:** Péssima ×0,25 e NH −2; Baixa ×0,5 e NH −1; Ótima ×5 e NH +1; Excelente ×20 e NH +2.

O "+ Item" do modo Jogar também escolhe a qualidade e ajusta o preço sugerido.

### Raridade

Etiqueta com cor na borda do item: Cotidiano (até 10 coroas), Normal (até 150), Raro (até 1.000), Muito raro (até 5.000), Lendário (acima). Vem do preço; um item pode fixar a sua com `raridade`, e item "com o narrador" é no mínimo raro. Onde: `regras.json` → `raridade`, `raridadeDe` em `js/criador-ficha.js`.

### Traços com "quem ou o quê"

Patrono, Dependente, Dever, Favor, Inimigos, Aliados, Contatos, Grupo de Contato, Reputação e Hierarquia guardam os níveis do GURPS, mas o jogador escreve quem ou o quê (campo "Quem ou o quê" no criador). Nada grandioso: sem favor de rei ou de deus; níveis altos custam caro.

- **Hierarquia:** 10 pontos por nível, até 3 (Membro reconhecido, Posto de comando pequeno, Oficial local). Lista de instituições genéricas (guarda, exército, templo, guildas, cavalaria, administração, companhia de mercenários, estudiosos) ou "outra", escrita pelo jogador.
- **Patrono:** pessoa influente da região (10), organização da cidade ou da região (15), grande organização do reino (25), vezes a frequência.
- **Reputação:** +1 (5) ou +2 (10); alcance cidade ou grupo ×1, reino ×2. Reputação ruim espelha: −5 ou −10.
- **Inimigos:** os níveis do GURPS sem a opção de −40.

### Rolar perícia

No modo Jogar e na seção Perícias da ficha, "Rolar perícia" abre uma busca: digitar a perícia que o narrador pediu e rolar. Com treino usa o NH da ficha; sem treino, o melhor caminho (atributo ou perícia parecida); se não dá para tentar, avisa.

### Talentos

Os 10 talentos ficam como no GURPS (custo por nível, grupo de perícias, nível até 4). No criador entram no catálogo de Vantagens como itens comuns, com janela de detalhes e o filtro Tipo: Talento; na ficha continuam guardados em `talentos`. Perícias que não existem em Adamar já saem do grupo de cada talento; nenhum ficou vazio.

### Reações situacionais

Toda reação (aparência, reputação, talentos, vantagens e desvantagens com efeito de reação) aparece nas Situações da ficha. O narrador diz quando vale; o jogador marca, e ela soma só nas **perícias de influência**: Diplomacia, Intimidação, Liderança, Lábia, Manha, Mendicância, Oratória, Trato Social e Sex Appeal. Depois da rolagem em que entrou, a reação se desliga sozinha. Reação negativa funciona igual. As outras situações continuam ligadas até o jogador desligar. Onde: `regras.json` → `pericias_influencia`; `situacoes()` em `js/criador-ficha.js`; `situacoesPara()` em `js/personagens.js`.

### NPCs prontos

54 NPCs genéricos em `data/adamar/npcs.json` (animais, monstros, gente comum, guardas e soldados, guerreiros, arqueiros, bandidos), cada um com ficha no formato do jogador: atributos, ajustes, perícias por pontos, traços, equipamento e o que carrega na bolsa, mais tática, notas e nível de ameaça. As contas (NH, dano, NP, defesas, carga) saem do motor da ficha, por isso mudam junto com as regras.

- **Animais e monstros:** `ataques_naturais` (mordida, garras, chifres…, com dano por GdP ou GeB) e `sem_desarmado` (sem soco nem chute). A pele grossa (NP natural) fica escrita nas notas.
- **Regras de criação não valem para NPC:** saldo de pontos, limite de desvantagens, FOR acima de 20 e dinheiro inicial podem passar do limite.
- **Onde aparecem:** página `mesa/npcs.html` (Cofre → NPCs prontos), com busca e filtros; e as criaturas prontas da Área do mestre, no lugar das 10 antigas.
- **Ficha em modal:** tocar no NPC (ou em "Ficha completa" na Área do mestre) abre a ficha num modal (`js/npc-ficha.js`). Rolam com um toque: FOR, DES, INT, VIT, Per, Vontade, Esquiva, Aparar, Bloqueio, o ataque e cada dano de cada arma, e as perícias. Dano tem mínimo 1 (contusão: 0). O resultado fica no rodapé do modal. `npcs.html#npc-lobo` abre direto a ficha do lobo.
- **Gerar de novo:** editar `tools/gerar-npcs.py` (cada perícia é dada pelo NH desejado; o script calcula os pontos), rodar `python3 tools/gerar-npcs.py` e depois `node tools/gerar-dados.mjs`.

### Revisão do criador

A etapa Revisão lista tudo o que foi escolhido (vantagens e talentos, desvantagens, qualidades, peculiaridades, perícias e equipamento), com custo ou NH, um × para remover e "Editar" para ir à etapa.

## Versão 0.1 (o que continua valendo)

- **Só o que existe em Adamar:** saem do sistema as perícias, vantagens, desvantagens e itens de tecnologia acima da Idade Média (`"remover_se": { "adamar": "nao" }`). O sobrenatural fica, marcado como bloqueado na criação.
- **Perícias novas de sobrevivência:** Pesca (Per/Fácil), Acampamento (INT/Fácil), Coleta (Per/Fácil).
- **Receitas sem tecnologia de fora:** pederneira e isca, odre.

## Igual ao GURPS, revisar depois

Tudo abaixo está igual ao GURPS de propósito. Mexer só depois de jogar e ver o que pesa.

- Margem de sucesso e disputas.
- Faixas dos atributos (o que é fraco, comum, excepcional).
- Todas as características secundárias: PV, Vontade, Percepção, PF, Velocidade Básica, Deslocamento, Esquiva, Base de Carga e níveis de carga.
- Curva de custo das perícias, dificuldades, pré-definidos (sem treino) e aprender usando.
- Iniciativa (ordem pela Velocidade Básica).
- Ferimentos, choque, ferimento grave e locais de acerto.
- Defesas (Esquiva, Aparar, Bloqueio) e os ajustes delas.
- As 13 manobras.
- Pontos iniciais e limite de desvantagens.
- Idiomas e alfabetização.
- Familiaridade cultural: hoje não se usa. Quando entrar, as culturas vão ser por era, começando pela era comum da Lua Negra.
- Autocontrole das desvantagens mentais.
- Aliados, Contatos e Grupo de Contato (só ganharam o "quem").
- Catálogo de testes.
- Custos e níveis das vantagens e desvantagens que ficaram.
- Números das armas e armaduras (dano, alcance, NP, peso).
