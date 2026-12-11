// sw.js: deixa o site instalável e usável sem internet.
// Páginas: rede primeiro (sempre a versão nova quando há internet), cópia guardada quando não há.
// CSS e JS com ?v=<hash> (tools/versionar.mjs): cópia guardada primeiro, porque a URL muda a cada versão;
// ao guardar uma versão nova, as outras do mesmo arquivo saem do cache.
// Na instalação, guarda as páginas do Cofre e das regras e tudo o que elas carregam.
'use strict';

var CACHE = 'adamar-v1';
var PAGINAS = [
  './', 'index.html',
  'mesa/personagens.html', 'mesa/criador.html', 'mesa/mestre.html', 'mesa/npcs.html',
  'mesa/combate.html', 'mesa/regras.html', 'personagens/criando.html',
  'manifest.webmanifest', 'img/app/icone-192.png', 'img/app/icone-512.png',
  // bibliotecas do PDF da ficha (js/ficha-impressa.js): carregadas só no toque, guardadas já na instalação
  'js/vendor/html2canvas.min.js', 'js/vendor/jspdf.umd.min.js'
];

function ehPagina(req) {
  return req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1;
}
function versionado(url) { return /[?&]v=\w+/.test(url.search); }

// tira do cache as outras versões do mesmo arquivo (mesmo caminho, outro ?v=)
function limparVersoes(cache, url) {
  return cache.keys().then(function (chaves) {
    return Promise.all(chaves.map(function (k) {
      var u = new URL(k.url);
      if (u.pathname === url.pathname && u.search !== url.search) return cache.delete(k);
    }));
  });
}
function guardar(cache, req, resp) {
  if (!resp || !resp.ok || resp.type === 'opaqueredirect') return Promise.resolve();
  var url = new URL(req.url);
  var p = cache.put(req, resp);
  return versionado(url) ? p.then(function () { return limparVersoes(cache, url); }) : p;
}

// arquivos que uma página carrega: scripts, CSS, ícones e imagens do próprio site
function arquivosDa(html, base) {
  var achados = [], re = /(?:src|href)="([^"#]+)"/g, m;
  while ((m = re.exec(html))) {
    var u = new URL(m[1], base);
    if (u.origin !== self.location.origin) continue;
    if (/\.(js|css|png|svg|webp|jpg|webmanifest)$/.test(u.pathname)) achados.push(u.href);
  }
  return achados;
}

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (cache) {
    return Promise.all(PAGINAS.map(function (p) {
      var url = new URL(p, self.registration.scope).href;
      return fetch(url, { cache: 'no-cache' }).then(function (resp) {
        if (!resp.ok) return;
        var copia = resp.clone();
        return cache.put(url, resp).then(function () {
          if (!/\.html$|\/$/.test(url)) return;
          return copia.text().then(function (html) {
            return Promise.all(arquivosDa(html, url).map(function (a) {
              return cache.match(a).then(function (tem) {
                if (tem) return;
                return fetch(a).then(function (r) { return guardar(cache, new Request(a), r); }).catch(function () {});
              });
            }));
          });
        });
      }).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (nomes) {
    return Promise.all(nomes.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // fontes do Google: cópia guardada primeiro, atualiza por trás
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    ev.respondWith(caches.open(CACHE).then(function (cache) {
      return cache.match(req).then(function (tem) {
        var rede = fetch(req).then(function (r) { if (r.ok || r.type === 'opaque') cache.put(req, r.clone()); return r; }).catch(function () { return tem; });
        return tem || rede;
      });
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (ehPagina(req)) {
    // no-cache: confere com o servidor em vez de usar a cópia do cache HTTP do navegador
    ev.respondWith(fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) {
      var copia = r.clone();
      caches.open(CACHE).then(function (cache) { guardar(cache, new Request(url.origin + url.pathname), copia); });
      return r;
    }).catch(function () {
      return caches.match(url.origin + url.pathname).then(function (tem) {
        return tem || caches.match(new URL('mesa/personagens.html', self.registration.scope).href);
      });
    }));
    return;
  }

  if (versionado(url)) {
    ev.respondWith(caches.match(req).then(function (tem) {
      return tem || fetch(req).then(function (r) {
        var copia = r.clone();
        caches.open(CACHE).then(function (cache) { guardar(cache, req, copia); });
        return r;
      });
    }));
    return;
  }

  // o resto (imagens, dados sem versão): cópia guardada na hora, atualiza por trás
  ev.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(req).then(function (tem) {
      var rede = fetch(req).then(function (r) { guardar(cache, req, r.clone()); return r; }).catch(function () { return tem; });
      return tem || rede;
    });
  }));
});
