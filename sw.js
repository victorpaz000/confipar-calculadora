/* CONFIPAR Calculadora — service worker
   Estratégia: cache-first para o app, stale-while-revalidate para as fontes.
   Ao publicar uma versão nova do index.html, troque o número em CACHE. */
const CACHE = 'confipar-v7';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './vendor/html2canvas.min.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const ehFonte = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);

  // Fontes: usa o cache na hora e atualiza em segundo plano.
  if (ehFonte) {
    e.respondWith(
      caches.open(CACHE).then(async cache => {
        const hit = await cache.match(req);
        const rede = fetch(req).then(res => { cache.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || rede;
      })
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // Navegação: rede primeiro, cai no cache quando offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { caches.open(CACHE).then(c => c.put('./index.html', res.clone())); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Demais arquivos do app: cache primeiro.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
