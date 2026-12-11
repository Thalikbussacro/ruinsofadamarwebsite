// js/site.js — casca do site: cabeçalho, menu, rodapé e botões "Jogar".
(function () {
  var SITE_CONFIG = {
    whatsapp: {
      numero: '+55 49 99948-6398', // vazio abre o WhatsApp para escolher o contato
      mensagem: 'Olá! Vi o site de Ruínas de Adamar e quero jogar.'
    },
    spotify: 'https://open.spotify.com/playlist/6LauoSCcWG3fzsGqlEChv6',
    pinterest: 'https://br.pinterest.com/austrothalik/ru%C3%ADnas-de-adamar/'
  };

  var NAV = [
    { label: 'Início', href: 'index.html' },
    { label: 'O Mundo', children: [
      { label: 'Visão geral', href: 'mundo/visao-geral.html' },
      { label: 'Eras', href: 'mundo/eras.html' },
      { label: 'Linha do Tempo', href: 'mundo/linha-do-tempo.html' },
      { label: 'Geografia', href: 'mundo/geografia.html' },
      { label: 'Inspiração visual', href: 'mundo/inspiracao.html' }
    ]},
    { label: 'Cânone', children: [
      { label: 'Materialidade', href: 'canone/materialidade.html' },
      { label: 'Magia', href: 'canone/magia.html' },
      { label: 'Entremundos', href: 'canone/entremundos.html' },
      { label: 'Forasteiros', href: 'canone/forasteiros.html' },
      { label: 'Masmorras', href: 'canone/masmorras.html' },
      { label: 'Divindades', href: 'canone/divindades.html' },
      { label: 'Fé e panteões', href: 'personagens/fe.html' }
    ]},
    { label: 'Crônicas', children: [
      { label: 'Mito da criação', href: 'cronicas/mito-da-criacao.html' },
      { label: 'A Praga Vermelha', href: 'cronicas/praga-vermelha.html' },
      { label: 'Vinda para Roestia', href: 'cronicas/vinda-para-roestia.html' },
      { label: 'Contos de Invasões', href: 'cronicas/contos-de-invasoes.html' }
    ]},
    // daqui para baixo, o que se usa para jogar
    { label: 'À Mesa', children: [
      { label: 'Regras rápidas', href: 'mesa/combate.html' },
      { label: 'Regras da mesa', href: 'mesa/regras.html' },
      { label: 'Sessão zero', href: 'mesa/sessao-zero.html' },
      { label: 'Sugestões aos jogadores', href: 'mesa/sugestoes.html' }
    ]},
    { label: 'Adamar RPG', children: [
      { label: 'Atributos', href: 'mesa/ficha-gurps.html' },
      { label: 'Perícias', href: 'mesa/pericias-gurps.html' },
      { label: 'Vantagens', href: 'mesa/vantagens-gurps.html' },
      { label: 'Desvantagens', href: 'mesa/desvantagens-gurps.html' },
      { label: 'Equipamento', href: 'mesa/equipamento-gurps.html' }
    ]},
    { label: 'Cofre', children: [
      { label: 'Meus personagens', href: 'mesa/personagens.html' },
      { label: 'Criar personagem', href: 'mesa/criador.html', tambem: ['mesa/criador.html'] },
      { label: 'Área do mestre', href: 'mesa/mestre.html' },
      { label: 'NPCs prontos', href: 'mesa/npcs.html' },
      { label: 'Guia: criando seu personagem', href: 'personagens/criando.html' }
    ]}
  ];

  var body = document.body;
  var ROOT = body.getAttribute('data-root') || './';
  var PAGE = body.getAttribute('data-page') || '';

  // ---------- utilitários ----------
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var key in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, key)) continue;
        if (key === 'className') node.className = attrs[key];
        else if (key === 'text') node.textContent = attrs[key];
        else node.setAttribute(key, attrs[key]);
      }
    }
    (children || []).forEach(function (child) {
      if (child == null) return;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  function jogarButton(extraClass) {
    // U+FE0E força a espada em forma de texto (sem emoji colorido).
    return el('a', { className: 'btn btn-primary' + (extraClass ? ' ' + extraClass : ''), 'data-jogar': '' }, [
      el('span', { className: 'glyph', 'aria-hidden': 'true', text: '⚔︎' }),
      ' Jogar'
    ]);
  }

  // ---------- cabeçalho ----------
  function renderHeader() {
    var header = el('header', { className: 'site-header' });

    header.appendChild(el('a', { className: 'skip-link', href: '#conteudo', text: 'Pular para o conteúdo' }));

    var logo = el('a', { className: 'logo', href: ROOT + 'index.html' }, [
      el('span', { className: 'logo-title', text: 'Ruínas de Adamar' }),
      el('span', { className: 'logo-sub', text: 'Um mundo de fantasia sombria' })
    ]);
    header.appendChild(el('div', { className: 'banner' }, [logo]));

    var toggle = el('button', {
      className: 'nav-toggle', type: 'button',
      'aria-expanded': 'false', 'aria-controls': 'menu-principal'
    }, [el('span', { className: 'nav-toggle-icon', 'aria-hidden': 'true' }), 'Menu']);

    var ul = el('ul', { className: 'nav', id: 'menu-principal' });

    NAV.forEach(function (item, i) {
      var li;
      if (item.children) {
        var subId = 'submenu-' + i;
        var btn = el('button', {
          className: 'nav-top', type: 'button',
          'aria-expanded': 'false', 'aria-controls': subId
        }, [item.label]);
        var sub = el('ul', { className: 'sub', id: subId });
        var parentActive = false;
        item.children.forEach(function (child) {
          var a = el('a', { href: ROOT + child.href, text: child.label });
          var subLi = el('li', null, [a]);
          if (child.href === PAGE || (child.tambem && child.tambem.indexOf(PAGE) !== -1)) {
            parentActive = true;
            subLi.classList.add('is-active');
            a.classList.add('is-active');
            a.setAttribute('aria-current', 'page');
          }
          sub.appendChild(subLi);
        });
        li = el('li', { className: 'has-sub' }, [btn, sub]);
        if (parentActive) {
          li.classList.add('is-active');
          btn.classList.add('is-active');
          // o pai não é a página em si: "true" = item atual dentro do conjunto
          btn.setAttribute('aria-current', 'true');
        }
      } else {
        var link = el('a', { className: 'nav-top', href: ROOT + item.href, text: item.label });
        li = el('li', null, [link]);
        if (item.href === PAGE) {
          li.classList.add('is-active');
          link.classList.add('is-active');
          link.setAttribute('aria-current', 'page');
        }
      }
      ul.appendChild(li);
    });

    ul.appendChild(el('li', { className: 'nav-cta' }, [jogarButton()]));

    var nav = el('nav', { className: 'site-nav', 'aria-label': 'Menu principal' }, [
      el('div', { className: 'nav-inner' }, [toggle, jogarButton('nav-cta-mobile'), ul])
    ]);
    header.appendChild(nav);

    body.insertBefore(header, body.firstChild);
    return header;
  }

  // ---------- rodapé ----------
  function renderFooter() {
    var ext = function (href, label) {
      return el('a', { href: href, target: '_blank', rel: 'noopener', text: label });
    };
    var footer = el('footer', { className: 'site-footer' }, [
      el('div', { className: 'footer-inner' }, [
        el('div', { className: 'ornament', 'aria-hidden': 'true' }),
        el('p', { className: 'footer-name', text: 'Ruínas de Adamar' }),
        el('p', { className: 'footer-credit', text: 'Um cenário de Thalik Bussacro' }),
        el('ul', { className: 'footer-links' }, [
          el('li', null, [ext(SITE_CONFIG.spotify, 'Playlist no Spotify')]),
          el('li', null, [ext(SITE_CONFIG.pinterest, 'Referências no Pinterest')]),
          el('li', null, [el('a', { href: ROOT + 'creditos.html', text: 'Créditos das imagens' })])
        ]),
        jogarButton()
      ])
    ]);
    body.appendChild(footer);
    return footer;
  }

  // ---------- comportamento do menu ----------
  function setupMenu(header) {
    var nav = header.querySelector('.site-nav');
    var toggle = header.querySelector('.nav-toggle');
    var items = Array.prototype.slice.call(header.querySelectorAll('.has-sub'));

    function closeItem(li) {
      li.classList.remove('open');
      li.querySelector('.nav-top').setAttribute('aria-expanded', 'false');
    }
    function closeAll(except) {
      items.forEach(function (li) { if (li !== except) closeItem(li); });
    }
    function setMobile(open) {
      nav.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    items.forEach(function (li) {
      var btn = li.querySelector('.nav-top');
      btn.addEventListener('click', function () {
        var willOpen = !li.classList.contains('open');
        closeAll(li);
        li.classList.remove('is-suppressed');
        li.classList.toggle('open', willOpen);
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        // num clique que fecha, o foco no botão não deve reabrir via :focus-within
        if (!willOpen) li.classList.add('is-suppressed');
      });
      // liberar a supressão quando o foco ou o ponteiro saírem do item
      li.addEventListener('focusout', function (e) {
        if (!li.contains(e.relatedTarget)) {
          li.classList.remove('is-suppressed');
          closeItem(li);
        }
      });
      li.addEventListener('mouseleave', function () {
        li.classList.remove('is-suppressed');
      });
    });

    toggle.addEventListener('click', function () {
      var open = !nav.classList.contains('nav-open');
      setMobile(open);
      if (!open) closeAll();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' && e.key !== 'Esc') return;
      var active = document.activeElement;
      var ownerItem = null;
      items.forEach(function (li) { if (li.contains(active)) ownerItem = li; });
      var wasMobileOpen = nav.classList.contains('nav-open');
      var mobile = getComputedStyle(toggle).display !== 'none';
      // no mobile, um item já fechado não tem o que fechar: o Escape fecha o menu
      var closeSub = ownerItem && (!mobile || ownerItem.classList.contains('open'));

      closeAll();
      if (closeSub) {
        // esconde o painel mesmo com o foco ainda dentro do item
        ownerItem.classList.add('is-suppressed');
        ownerItem.querySelector('.nav-top').focus();
      } else if (wasMobileOpen && nav.contains(active)) {
        setMobile(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', function (e) {
      if (!nav.contains(e.target)) {
        closeAll();
        if (nav.classList.contains('nav-open')) setMobile(false);
      }
    });
  }

  // ---------- botões "Jogar" ----------
  // Abrem uma escolha: criar o personagem, chamar o narrador (jogar.html → WhatsApp) ou abrir o cofre.
  // Sem JavaScript (ou sem <dialog>), o link segue para jogar.html.
  var dialogoJogar = null;
  function montarDialogoJogar() {
    var opcao = function (href, titulo, texto, glifo) {
      return el('a', { className: 'jogar-opcao', href: ROOT + href }, [
        el('span', { className: 'jogar-glifo', 'aria-hidden': 'true', text: glifo }),
        el('strong', { text: titulo }),
        el('span', { text: texto })
      ]);
    };
    var fechar = el('button', { className: 'jogar-fechar', type: 'button', 'aria-label': 'Fechar', text: '×' });
    var d = el('dialog', { className: 'jogar-dialogo', 'aria-labelledby': 'jogar-titulo' }, [
      fechar,
      el('h2', { id: 'jogar-titulo', text: 'Como quer começar?' }),
      el('div', { className: 'jogar-opcoes' }, [
        opcao('mesa/criador.html', 'Criar meu personagem', 'Monte a ficha agora. Há modelos prontos para começar em um minuto.', '⚔︎'),
        opcao('jogar.html', 'Chamar o narrador', 'Contar a ideia em poucas perguntas; o narrador ajuda a montar o personagem.', '✉︎'),
        opcao('mesa/personagens.html', 'Já tenho personagem', 'Abra o cofre para ver, editar ou enviar uma ficha salva.', '⛨')
      ])
    ]);
    fechar.addEventListener('click', function () { d.close(); });
    // clicar fora da caixa fecha
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    body.appendChild(d);
    return d;
  }
  function wireJogar() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-jogar]'), function (a) {
      a.setAttribute('href', ROOT + 'jogar.html');
      a.removeAttribute('target');
      a.removeAttribute('rel');
      if (PAGE === 'jogar.html') { a.setAttribute('aria-current', 'page'); return; }
      a.setAttribute('aria-haspopup', 'dialog');
      a.addEventListener('click', function (e) {
        if (typeof HTMLDialogElement === 'undefined') return;
        e.preventDefault();
        dialogoJogar = dialogoJogar || montarDialogoJogar();
        dialogoJogar.showModal();
      });
    });
  }

  // ---------- arte da seção ----------
  // A seção (primeira pasta do endereço) escolhe a pintura do cabeçalho e as ilustrações dos cantos (css, parte 19).
  function marcarSecao() {
    var secao = PAGE.indexOf('/') !== -1 ? PAGE.split('/')[0] : PAGE.replace(/\.html$/, '') || 'index';
    body.setAttribute('data-secao', secao === 'index' ? 'inicio' : secao);
    if (body.classList.contains('modo-app')) return;
    ['esq', 'dir'].forEach(function (lado) {
      body.appendChild(el('div', { className: 'deco deco-' + lado, 'aria-hidden': 'true' }));
    });
  }

  // ---------- aplicativo: service worker (sw.js) e botão de instalar ----------
  // Sem internet, o Cofre, o criador, a área do mestre e as regras abrem pela cópia guardada.
  // O botão "Instalar o app" aparece onde houver [data-instalar-app] quando o navegador oferece instalar.
  function prepararApp() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(ROOT + 'sw.js').catch(function () { /* sem app, o site segue normal */ });
    });
    var pedido = null;
    var instalado = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    function lugares() { return Array.prototype.slice.call(document.querySelectorAll('[data-instalar-app]')); }
    function mostrar() {
      lugares().forEach(function (box) {
        box.textContent = '';
        if (instalado) return;
        if (pedido) {
          var b = el('button', { className: 'btn btn-primary', type: 'button', text: 'Instalar o app' });
          b.addEventListener('click', function () {
            pedido.prompt();
            pedido.userChoice.then(function () { pedido = null; mostrar(); });
          });
          box.appendChild(b);
          box.appendChild(el('span', { className: 'field-hint', text: 'Fica com ícone na tela inicial e funciona sem internet.' }));
        } else if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
          box.appendChild(el('span', { className: 'field-hint', text: 'Para instalar no iPhone: Compartilhar › Adicionar à Tela de Início.' }));
        }
      });
    }
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); pedido = e; mostrar(); });
    window.addEventListener('appinstalled', function () { instalado = true; pedido = null; mostrar(); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostrar); else mostrar();
  }

  marcarSecao();
  // Páginas de regras: cada seção é um <details class="regra">, fechado para não rolar sem fim.
  // O índice e os links com # abrem a seção certa; "Abrir tudo" abre e fecha todas; imprimir abre todas.
  function prepararRegras() {
    var secoes = Array.prototype.slice.call(document.querySelectorAll('details.regra'));
    if (!secoes.length) return;
    function abrirAlvo(rolar) {
      var id = decodeURIComponent(location.hash.slice(1));
      var alvo = id && document.getElementById(id);
      if (!alvo) return;
      var d = alvo.closest('details.regra');
      if (!d) return;
      d.open = true;
      if (rolar) alvo.scrollIntoView({ block: 'start' });
    }
    abrirAlvo(true);
    window.addEventListener('hashchange', function () { abrirAlvo(true); });
    // clicar de novo num link do índice para a seção já marcada no endereço não dispara hashchange
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('a[href^="#"]');
      if (a && a.getAttribute('href') === location.hash) setTimeout(function () { abrirAlvo(true); }, 0);
    });
    var caixa = document.querySelector('[data-regras-controle]');
    if (caixa) {
      var bt = document.createElement('button');
      bt.type = 'button';
      bt.className = 'btn-link regras-tudo';
      var atualizar = function () { bt.textContent = secoes.every(function (d) { return d.open; }) ? 'Fechar tudo' : 'Abrir tudo'; };
      bt.addEventListener('click', function () {
        var abrir = !secoes.every(function (d) { return d.open; });
        secoes.forEach(function (d) { d.open = abrir; });
        atualizar();
      });
      secoes.forEach(function (d) { d.addEventListener('toggle', atualizar); });
      caixa.appendChild(bt);
      atualizar();
    }
    var abertasAntes = null;
    window.addEventListener('beforeprint', function () {
      abertasAntes = secoes.map(function (d) { return d.open; });
      secoes.forEach(function (d) { d.open = true; });
    });
    window.addEventListener('afterprint', function () {
      if (abertasAntes) secoes.forEach(function (d, i) { d.open = abertasAntes[i]; });
      abertasAntes = null;
    });
  }

  prepararApp();
  prepararRegras();
  var header = renderHeader();
  renderFooter();
  setupMenu(header);
  wireJogar();

  window.SITE_CONFIG = SITE_CONFIG;
  window.NAV = NAV;
})();
