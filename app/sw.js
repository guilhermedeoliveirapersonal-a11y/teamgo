// Guarda só a página (página, ponte, ícones e manifesto) pra o app abrir rápido e mostrar a tela "Sem internet" sem sinal.
// O código das telas e os dados vêm do Google pela porta de dados (a página guarda a última cópia das telas no celular).
var VERSAO = 'tg-casca-11';
var ARQUIVOS = ['./', 'index.html', '../ponte.js', '../instalar.js', 'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png', 'icones/apple-180.png', 'icones/favicon-32.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return (k.indexOf('tg-casca-') === 0 && k !== VERSAO) || k === 'tg-evo-1'; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  // v77c: fotos dos exercícios (imutáveis): primeiro a cópia guardada no celular (cache próprio, não apaga na troca de versão); abre na academia sem sinal
  // fotos dos exercícios e arte do mascote: cache primeiro (abre na academia sem sinal). Arte nova do mascote = trocar o número em tg-evo-N
  var guarda = u.pathname.indexOf('/site/img/ex/') >= 0 ? 'tg-fotos-ex' : (u.pathname.indexOf('/site/img/evolucao/') >= 0 ? 'tg-evo-2' : '');
  if (guarda) { e.respondWith(caches.open(guarda).then(function (c) { return c.match(e.request).then(function (r) { return r || fetch(e.request, guarda === 'tg-evo-2' ? { cache: 'no-cache' } : undefined).then(function (n) { if (n && n.ok) c.put(e.request, n.clone()); return n; }); }); })); return; }
  // primeiro a rede (pra pegar sempre a versão nova da casca); sem rede, a cópia guardada
  e.respondWith(fetch(e.request).then(function (r) {
    var cp = r.clone();
    caches.open(VERSAO).then(function (c) { c.put(e.request, cp); });
    return r;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); });
  }));
});

// v130: aviso no celular. O toque chega vazio; aqui perguntamos ao servidor o que escrever (mesma porta de dados do app) e mostramos.
var PORTA = 'https://script.google.com/macros/s/AKfycbx0Nq7NgEz5-_1kDIpmm-yf4k_HPLKCGJ4eCAELk3SKQgDJ-_yGpruULFlOK1RsEPi9/exec'; // igual ao APP do ponte.js
function codigoDoAluno() { return caches.open('tg-push').then(function (c) { return c.match('cod'); }).then(function (r) { return r ? r.text() : ''; }).catch(function () { return ''; }); }
self.addEventListener('push', function (e) {
  e.waitUntil(codigoDoAluno().then(function (cod) {
    var padrao = { t: 'TEAM GO!', c: 'Tem novidade pra você no app.', a: '' };
    if (!cod) return padrao;
    return fetch(PORTA, { method: 'POST', body: JSON.stringify({ f: 'alunoPushAviso', a: [cod] }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.json(); }).then(function (j) { return j && j.ok && j.r && j.r.t ? j.r : padrao; }).catch(function () { return padrao; });
  }).then(function (m) {
    return self.registration.showNotification(m.t, { body: m.c, icon: 'icones/icone-192.png', badge: 'icones/favicon-32.png', tag: 'tg-aviso', data: { a: m.a } });
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(codigoDoAluno().then(function (cod) {
    var url = self.registration.scope + (cod ? '?a=' + encodeURIComponent(cod) : '');
    return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
      for (var i = 0; i < cs.length; i++) if (cs[i].url.indexOf(self.registration.scope) === 0 && 'focus' in cs[i]) return cs[i].focus();
      return self.clients.openWindow(url);
    });
  }));
});
