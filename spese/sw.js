/* Copia dell'app sul telefono: si apre anche senza rete e si aggiorna da sola. */
const N = 'spese-7', F = ['./', 'app.css', 'app.js', 'dati.js', 'qr.js', 'franklin.woff2', 'icona-180.png', 'icona-192.png', 'manifest.webmanifest'];
addEventListener('install', e => { e.waitUntil(caches.open(N).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())) });
addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('spese-') && x !== N).map(x => caches.delete(x)))).then(() => clients.claim())) });
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /collega|aggiorna|script\.txt/.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(N), k = e.request.mode === 'navigate' ? './' : e.request, old = await c.match(k, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(k, r.clone()); return r }); if (!old) return net; net.catch(() => { });
    return Promise.race([net.catch(() => old), new Promise(r => setTimeout(() => r(old), 2000))]);
  })());
});
