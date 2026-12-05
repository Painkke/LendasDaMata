// Monta a pasta docs/ para publicar no GitHub Pages como "site que vira app" (PWA):
// o celular instala pelo Chrome ("Adicionar à tela inicial"), abre em tela cheia e joga sem internet.
// Uso: node build.mjs && node tools/montar-app.mjs
import fs from 'fs';

const versao = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);   // muda a cada montagem: o app sabe que tem versão nova
let html = fs.readFileSync('dist/index.html', 'utf8');
html = html.replace(/<title>[^<]*<\/title>/, '<title>Lendas da Mata</title>');
html = html.replace('</head>', [
  '<link rel="manifest" href="manifest.webmanifest">',
  '<meta name="theme-color" content="#05040c">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black">',
  '<link rel="apple-touch-icon" href="apple-touch-icon.png">',
  '<link rel="icon" type="image/png" href="icone-192.png">',
  '</head>'].join('\n'));
html = html.replace('</body>', `<script>
// guarda o jogo no aparelho (service worker) para abrir sem internet
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
</script>
</body>`);

const manifest = {
  name: 'Lendas da Mata',
  short_name: 'Lendas da Mata',
  description: 'Sobreviva à noite na mata amazônica: lendas, monstros e armas que evoluem.',
  lang: 'pt-BR',
  start_url: './',
  scope: './',
  display: 'fullscreen',
  orientation: 'any',
  background_color: '#05040c',
  theme_color: '#05040c',
  icons: [
    { src: 'icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};

const sw = `// Lendas da Mata: guarda o jogo no aparelho para abrir sem internet e pega a versão nova quando tem internet
const CACHE = 'lendas-${versao}';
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
`;

const leia = `# Lendas da Mata

Survivors-like de folclore amazônico, feito em Phaser 3.

**Jogar:** abra o endereço do GitHub Pages deste repositório no Chrome do celular e toque em *Adicionar à tela inicial* (ou *Instalar app*). O jogo abre em tela cheia e funciona sem internet depois da primeira vez.

Estes arquivos são montados pelo projeto (\`node build.mjs && node tools/montar-app.mjs\`); não edite à mão.
`;

fs.rmSync('docs', { recursive: true, force: true });
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/index.html', html);
fs.writeFileSync('docs/manifest.webmanifest', JSON.stringify(manifest, null, 2));
fs.writeFileSync('docs/sw.js', sw);
fs.writeFileSync('docs/README.md', leia);
fs.writeFileSync('docs/.nojekyll', '');
for (const f of ['icone-192.png', 'icone-512.png', 'apple-touch-icon.png']) fs.copyFileSync('app-src/' + f, 'docs/' + f);
console.log('docs/ montado, versão', versao, '-', (html.length / 1024).toFixed(0), 'KB');
