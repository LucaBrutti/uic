/* Apre subito la copia salvata (anche senza internet) e intanto scarica quella nuova,
   che si vede dall'apertura successiva. Aggiungendo file, vanno messi anche qui. */
const CACHE = 'uic-5';
const FILE = ['./', 'index.html', 'style.css', 'logic.js', 'battute.js', 'app.js', 'manifest.webmanifest',
  'icone/icona-192.png', 'icone/icona-512.png', 'icone/icona-maskable-512.png', 'icone/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('uic-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

// Le pagine aperte insieme devono ricevere file della stessa versione: si aggiorna tutto o niente.
async function aggiorna() {
  const c = await caches.open(CACHE);
  const r = await Promise.all(FILE.map(f => fetch(f, { cache: 'no-cache' })));
  if (r.every(x => x.ok)) await Promise.all(r.map((x, i) => c.put(FILE[i], x)));
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const pagina = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(c => c.match(pagina ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
  if (pagina) e.waitUntil(new Promise(ok => setTimeout(ok, 3000)).then(aggiorna).catch(() => {}));
});
