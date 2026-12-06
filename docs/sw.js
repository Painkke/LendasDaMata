// Lendas da Mata: guarda o jogo no aparelho para abrir sem internet e pega a versão nova quando tem internet
const CACHE = 'lendas-202612060104';
const BASE = ['./', './index.html', './manifest.webmanifest', './icone-192.png', './icone-512.png', './apple-touch-icon.png'];
const FORA = ['https://cdn.jsdelivr.net/npm/phaser@3.80.1/dist/phaser.min.js', 'https://cdn.jsdelivr.net/npm/@fontsource/pixelify-sans@5/index.css'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(BASE);
    await Promise.all(FORA.map(async u => { try { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await c.put(u, r); } catch (x) {} }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('lendas-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // a página do jogo: primeiro a internet (versão nova), sem internet usa a guardada
  if (req.mode === 'navigate' || (url.origin === location.origin && url.pathname.endsWith('/index.html'))) {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r.ok) { const c = await caches.open(CACHE); await c.put('./index.html', r.clone()); }
        return r;
      } catch (x) {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }
  // o resto (motor do jogo, fonte, ícones): usa o guardado e atualiza por trás
  e.respondWith((async () => {
    const c = await caches.open(CACHE), guardado = await c.match(req);
    const rede = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
    return guardado || (await rede) || Response.error();
  })());
});
