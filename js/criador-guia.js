/* Guia para quem cria personagem pela primeira vez: textos da introdução e de cada etapa.
   Os números (pontos, custos, exemplo de NH) vêm do criador, lidos das regras do sistema da ficha. */
(function () {
  'use strict';

  // c: { orcamento, limite, custoAtributos, custoPericias, exemploPontos, exemploNH, faixaVantagens, faixaPericias }
  window.guiaCriador = function (c) {
    function ex(titulo, corpo) { return '<div class="guia-exemplo"><strong>' + titulo + '</strong>' + corpo + '</div>'; }
    function dica(corpo) { return '<div class="guia-dica"><strong>Recomendação</strong>' + corpo + '</div>'; }

    var intro = [
      {
        titulo: 'Como funciona o jogo',
        html:
          '<p>O narrador descreve o mundo e as situações. Cada jogador diz o que o seu personagem faz. Quando a ação pode dar errado, rolam-se <strong>três dados de seis lados</strong> e somam-se os valores.</p>' +
          '<p><strong>Passa quem tirar igual ou menos que o número da ficha.</strong> Por isso, quanto maior o número, mais fácil acertar.</p>' +
          ex('Exemplo', '<p>O personagem tem Furtividade 12 e tenta passar por um guarda sem ser visto.</p><ul><li>Rolou 4 + 3 + 2 = 9: passou em silêncio.</li><li>Rolou 5 + 5 + 4 = 14: o guarda ouviu.</li></ul>') +
          '<p>A ficha guarda esses números: o que o personagem faz bem, o que atrapalha a vida dele e o que ele carrega. Ela também conta quem ele é, e isso pesa tanto quanto os números.</p>'
      },
      {
        titulo: 'Os pontos',
        html:
          '<p>O personagem começa com <strong>' + c.orcamento + ' pontos</strong>. Tudo que ajuda custa pontos; tudo que atrapalha devolve.</p>' +
          '<ul><li><strong>Gastam pontos:</strong> atributos acima da média, vantagens e perícias.</li>' +
          '<li><strong>Devolvem pontos:</strong> desvantagens e atributos abaixo da média, até ' + c.limite + ' no total.</li></ul>' +
          '<h3>Não gastar todos os pontos</h3>' +
          '<p>Vale guardar de <strong>5 a 10 pontos</strong>. Nas primeiras sessões fica claro o que faz falta ao personagem, e os pontos guardados viram melhorias combinadas com o narrador. Ficha que gasta tudo no primeiro dia costuma gastar errado.</p>' +
          '<h3>Não precisa ser bom em tudo</h3>' +
          '<p>Um caçador não precisa saber ler. Um erudito não precisa saber lutar. O grupo se completa: cada personagem cobre uma parte do que a aventura pede.</p>' +
          '<p>O saldo aparece sempre no alto da ficha. No celular, fica no botão <strong>Ficha</strong>.</p>'
      },
      {
        titulo: 'O caminho, etapa por etapa',
        html:
          '<p>A ficha é montada em etapas, nesta ordem:</p>' +
          '<ol class="guia-etapas">' +
          '<li><strong>Conceito:</strong> quem é o personagem, em uma frase.</li>' +
          '<li><strong>Atributos:</strong> força, agilidade, inteligência e vitalidade.</li>' +
          '<li><strong>Sociedade:</strong> aparência, posição, dinheiro e idiomas.</li>' +
          '<li><strong>Vantagens:</strong> traços gerais a favor. Um dom, o corpo, a sorte, as pessoas que conhece.</li>' +
          '<li><strong>Desvantagens:</strong> traços gerais contra. O jeito de ser, os medos, os compromissos.</li>' +
          '<li><strong>Perícias:</strong> no final, o que o personagem aprendeu. Lutar com espada, atirar com arco, curar, negociar, uma profissão.</li>' +
          '<li><strong>Equipamento:</strong> o que leva, comprado em coroas.</li>' +
          '<li><strong>Revisão:</strong> conferir, salvar e enviar ao narrador.</li></ol>' +
          '<p>A diferença mais importante: <strong>vantagens e desvantagens dizem quem o personagem é; perícias dizem o que ele aprendeu a fazer.</strong></p>' +
          dica('<p>A ficha começa em branco. Para ver um exemplo montado, abrir <strong>Começar a partir de um modelo</strong> (Caçador, Soldado, Curandeira, Ladrão, Erudito, Mercador) e trocar depois o que não combinar com a ideia.</p>') +
          '<p>Ao abrir cada etapa pela primeira vez, aparece uma explicação como esta, com exemplos.</p>'
      }
    ];

    var etapas = {
      conceito: {
        titulo: 'Conceito: quem é o personagem',
        html:
          '<p>Antes dos números vem a ideia. Uma frase basta: o que o personagem faz da vida, de onde vem, o que quer.</p>' +
          ex('Exemplos de frase', '<ul><li>Caçador de Montar que perdeu o irmão nas minas.</li><li>Curandeira que aprendeu com as freiras e foge de uma dívida.</li><li>Filho de mercador que prefere a estrada ao balcão.</li></ul>') +
          '<h3>Modelos prontos</h3>' +
          '<p>A ficha começa <strong>do zero</strong>, em branco. Em <strong>Começar a partir de um modelo</strong>, escolher um personagem pronto preenche atributos, vantagens, desvantagens, perícias e equipamento de uma vez. Tudo pode ser mudado depois.</p>' +
          '<h3>Nome, era e origem</h3>' +
          '<p>O narrador usa esses campos para encaixar o personagem no mundo. Aparência e história são opcionais, mas ajudam muito à mesa: dão ao narrador ganchos para a aventura.</p>' +
          dica('<p>Na primeira ficha, escolher o modelo mais próximo da ideia e ajustar aos poucos nas próximas etapas.</p>')
      },
      atributos: {
        titulo: 'Atributos: a base de tudo',
        html:
          '<p>São quatro números que medem o personagem por inteiro. Quase todo o resto da ficha sai deles.</p>' +
          '<ul class="guia-lista">' +
          '<li><strong>FOR, Força:</strong> carregar peso, o dano dos golpes corpo a corpo, os Pontos de Vida.</li>' +
          '<li><strong>DES, Destreza:</strong> agilidade e mãos. É a base das perícias de luta, de arco, de furtividade e de trabalhos finos.</li>' +
          '<li><strong>INT, Inteligência:</strong> raciocínio e memória. É a base das perícias de saber e de lidar com gente. Vontade e Percepção saem dela.</li>' +
          '<li><strong>VIT, Vitalidade:</strong> resistir a doença, veneno, frio e cansaço.</li></ul>' +
          '<h3>O que cada valor quer dizer</h3>' +
          '<ul class="guia-lista"><li><strong>10:</strong> a média de uma pessoa comum. Não custa nada.</li>' +
          '<li><strong>8 ou 9:</strong> fraco nisso. Devolve pontos, mas pesa em tudo que depende do atributo.</li>' +
          '<li><strong>11 ou 12:</strong> acima da média.</li>' +
          '<li><strong>13 ou 14:</strong> muito bom; gente assim chama atenção.</li>' +
          '<li><strong>15 ou mais:</strong> excepcional, raro.</li></ul>' +
          '<p><strong>Custo:</strong> ' + c.custoAtributos + '</p>' +
          ex('Exemplos dos modelos', '<ul><li><strong>Soldado:</strong> FOR 12, DES 12 e VIT 12, forte, ágil e resistente. INT 10, comum.</li><li><strong>Curandeira:</strong> INT 12, o resto perto da média.</li><li><strong>Erudito:</strong> INT 13 e VIT 9. Sabe muito e cansa fácil.</li></ul>') +
          '<h3>Características secundárias</h3>' +
          '<p>Pontos de Vida, Vontade, Percepção e Pontos de Fadiga saem dos atributos. Na primeira ficha, deixar como estão.</p>' +
          dica('<p>Subir 1 ou 2 atributos ligados ao conceito e não passar de 13 ou 14 no começo. DES e INT custam mais porque as perícias dependem deles.</p>')
      },
      sociedade: {
        titulo: 'Sociedade: o lugar no mundo',
        html:
          '<ul class="guia-lista">' +
          '<li><strong>Aparência:</strong> como os outros reagem à primeira vista.</li>' +
          '<li><strong>Status:</strong> a posição social. Servo, homem livre, nobre.</li>' +
          '<li><strong>Riqueza:</strong> define o dinheiro inicial para comprar o equipamento.</li>' +
          '<li><strong>Leitura:</strong> na mesa, não saber ler é o normal. Camponeses, caçadores e soldados não leem. Quem lê é exceção.</li>' +
          '<li><strong>Idiomas:</strong> a língua materna é de graça. Outras custam pontos.</li></ul>' +
          ex('Exemplos', '<ul><li>O Mercador tem mais dinheiro que o comum, e isso custa pontos.</li><li>Um ladrão de rua pode ter Status baixo e devolver pontos.</li><li>O Erudito sabe ler; o Caçador não precisa.</li></ul>') +
          dica('<p>Deixar tudo no padrão, a menos que o conceito peça outra coisa.</p>')
      },
      vantagens: {
        titulo: 'Vantagens: traços gerais a favor',
        html:
          '<p>Vantagens são o que o personagem <strong>é ou tem</strong>, não o que treinou: um dom de nascença, o corpo, a mente, a sorte, as pessoas que conhece.</p>' +
          ex('Exemplos', '<ul>' +
            '<li><strong>Sorte:</strong> de vez em quando, refaz um teste que deu errado.</li>' +
            '<li><strong>Ambidestria:</strong> usa as duas mãos igualmente bem.</li>' +
            '<li><strong>Boa Forma:</strong> cansa menos e se recupera rápido.</li>' +
            '<li><strong>Carisma:</strong> as pessoas tendem a gostar do personagem.</li>' +
            '<li><strong>Duro de Matar:</strong> resiste a morrer quando está muito ferido.</li>' +
            '<li><strong>Contatos e Aliados:</strong> gente que ajuda.</li></ul>') +
          '<h3>Vantagem ou perícia?</h3>' +
          '<p><strong>Carisma</strong> é um jeito natural de agradar; <strong>Diplomacia</strong> é saber negociar, e se aprende. <strong>Reflexos em Combate</strong> é reagir rápido; <strong>Espada de Lâmina Larga</strong> é treino com espada. Treino fica para a etapa de Perícias.</p>' +
          '<h3>Como escolher</h3>' +
          '<ul class="guia-lista"><li>O custo está à direita de cada item. Tocar no nome mostra a explicação completa.</li>' +
          '<li>Algumas abrem uma janela para escolher a versão ou o nível.</li>' +
          '<li>Itens com ◆ são raros: só com o narrador. Itens com cadeado só se ganham em jogo.</li>' +
          '<li><strong>Talento</strong> dá +1 num grupo de perícias por nível; fica no catálogo, com o filtro Tipo: Talento. <strong>Qualidade própria</strong> é uma pequena vantagem de 1 ponto, escrita à mão.</li></ul>' +
          dica('<p>De 1 a 3 vantagens que combinem com o conceito, entre ' + c.faixaVantagens + ' pontos. O Caçador, por exemplo, tem Sentidos Aguçados e Boa Forma: enxerga longe e aguenta a caminhada.</p>')
      },
      desvantagens: {
        titulo: 'Desvantagens: traços gerais contra',
        html:
          '<p>Desvantagens são defeitos do personagem: o jeito de ser, hábitos, medos, compromissos, problemas do corpo, inimigos. <strong>Devolvem pontos</strong>, até ' + c.limite + ' no total.</p>' +
          '<p>Mas são um compromisso. O narrador vai usar, e quem joga deve interpretar. Desvantagem que nunca aparece em jogo é ponto de graça, e isso não vale.</p>' +
          ex('Exemplos', '<ul>' +
            '<li><strong>Teimosia:</strong> não muda de ideia fácil.</li>' +
            '<li><strong>Curiosidade:</strong> não resiste a investigar o que não devia.</li>' +
            '<li><strong>Senso do Dever:</strong> se sente responsável por alguém ou por um grupo.</li>' +
            '<li><strong>Código de Honra:</strong> segue regras próprias, mesmo quando custa caro.</li>' +
            '<li><strong>Covardia</strong> e <strong>Excesso de Confiança</strong>: dois extremos diante do perigo.</li></ul>' +
            '<p>Nos modelos: o Caçador é Solitário e Teimoso; o Soldado tem Dever com o seu senhor; a Curandeira é Altruísta.</p>') +
          '<h3>O asterisco</h3>' +
          '<p>Desvantagens com * pedem a frequência com que o personagem consegue resistir a elas. Resistir menos devolve mais pontos.</p>' +
          '<h3>Peculiaridades</h3>' +
          '<p>Manias pequenas, escritas à mão. Cada uma devolve 1 ponto, até 5. Exemplos: não come peixe; conta as moedas toda noite; conversa com o cavalo.</p>' +
          dica('<p>2 ou 3 desvantagens ligadas à história e algumas peculiaridades. Melhor poucas e lembradas do que muitas e esquecidas.</p>')
      },
      pericias: {
        titulo: 'Perícias: o que o personagem aprendeu',
        html:
          '<p>Agora o treino: lutar com espada, atirar com arco, se esconder, curar, negociar, rastrear. As <strong>profissões</strong> também são perícias: Ferreiro, Carpintaria, Culinária, Comércio.</p>' +
          '<h3>O número que se rola: NH</h3>' +
          '<p>Cada perícia sai de um atributo e tem uma dificuldade (Fácil, Média, Difícil, Muito Difícil). Somando o atributo e os pontos gastos, chega-se ao <strong>NH</strong>, o número a rolar.</p>' +
          ex('Exemplo', '<p>Com DES 12 e ' + c.exemploPontos + ' pontos em <strong>Arco</strong> (DES/Média), o NH fica <strong>' + c.exemploNH + '</strong>. Ao atirar, rolam-se 3 dados: ' + c.exemploNH + ' ou menos acerta.</p>') +
          '<p><strong>Custo:</strong> ' + c.custoPericias + '</p>' +
          '<p>Sem a perícia, algumas coisas ainda podem ser tentadas com o atributo e uma penalidade; o catálogo mostra o valor como “sem treino”. Fica bem mais difícil.</p>' +
          ex('Exemplo de conjunto', '<p>O Caçador tem <strong>Arco</strong> e <strong>Sobrevivência</strong> como principais e, de apoio, Rastreamento, Furtividade, Camuflagem, Faca e Primeiros Socorros.</p>') +
          dica('<p>1 ou 2 perícias principais com NH entre 12 e 14, e várias de apoio com 1 ou 2 pontos. Pensar no dia a dia do personagem, não só em lutar: viajar, achar comida, tratar um ferimento, conversar. Com ' + c.orcamento + ' pontos, entre ' + c.faixaPericias + ' aqui costuma bastar.</p>')
      },
      equipamento: {
        titulo: 'Equipamento: o que o personagem leva',
        html:
          '<p>O equipamento é comprado em <strong>coroas</strong>, não em pontos. O dinheiro inicial vem da Riqueza, escolhida em Sociedade.</p>' +
          ex('O básico para a estrada', '<ul><li>A arma da perícia principal (arco e flechas, espada, lança).</li><li>Roupa ou armadura.</li><li>Mochila, ração de viagem, algo para levar água e um cobertor.</li><li>Uma faca, que serve para tudo.</li></ul>') +
          '<h3>Onde fica cada coisa</h3>' +
          '<p>Cada item tem um lugar: nas mãos, no cinto, nas costas, vestido ou na mochila. Arma na mão está pronta para usar; na mochila, demora para sacar.</p>' +
          '<h3>Peso</h3>' +
          '<p>Carga pesada deixa o personagem mais lento e piora a Esquiva. O peso total aparece no alto da etapa.</p>' +
          '<p>Se uma arma não tiver a perícia certa, a ficha avisa “sem treino” e oferece comprar a perícia.</p>' +
          dica('<p>Comprar o essencial e guardar parte do dinheiro. Sobras servem para comprar o que fizer falta em jogo.</p>')
      },
      revisao: {
        titulo: 'Revisão: conferir e enviar',
        html:
          '<p>Aqui aparece tudo que ainda falta, como o nome do personagem ou a especialização de uma perícia. Tocar no nome da etapa leva até o problema.</p>' +
          '<ul class="guia-lista"><li><strong>Salvar</strong> guarda a ficha neste navegador, no Cofre de personagens.</li>' +
          '<li><strong>Enviar pelo WhatsApp</strong> manda a ficha em texto ao narrador.</li>' +
          '<li>O <strong>recado para o narrador</strong> serve para dúvidas e para combinar o que tiver ◆.</li></ul>' +
          dica('<p>Antes de enviar, reler o conceito e conferir se os números contam a mesma história. Se sobraram pontos, ótimo: ficam guardados.</p>')
      }
    };

    return { intro: intro, etapas: etapas };
  };
})();
