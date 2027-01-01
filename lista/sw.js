/* Copia dell'app sul telefono: si apre subito, anche senza rete. I file vengono tutti dalla stessa versione.
   Quando N cambia si scarica tutto da capo e l'app si ricarica da sola (dati.js): cambialo a ogni modifica dell'app. */
const N = 'lista-1', F = ['./', 'app.css', 'app.js', 'categorie.js', 'dati.js', 'qr.js', 'figtree.woff2', 'icona-180.png', 'icona-192.png', 'manifest.webmanifest'];
addEventListener('install', e => { e.waitUntil(caches.open(N).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())) });
addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('lista-') && x !== N).map(x => caches.delete(x)))).then(() => clients.claim())) });
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /collega|script\.txt/.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(N), k = e.request.mode === 'navigate' ? './' : e.request, old = await c.match(k, { ignoreSearch: true });
    if (old) return old; const r = await fetch(e.request); if (r.ok) c.put(k, r.clone()); return r;
  })());
});
