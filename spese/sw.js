/* Copia dell'app sul telefono: si apre subito, anche senza rete. I file vengono tutti dalla stessa versione: mescolarli romperebbe l'app.
   Quando N cambia si scarica tutto da capo e l'app si ricarica da sola (dati.js). */
const N = 'spese-12', F = ['./', 'app.css', 'app.js', 'dati.js', 'qr.js', 'franklin.woff2', 'icona-180.png', 'icona-192.png', 'manifest.webmanifest'];
/* il lettore di PDF pesa e non cambia: ha una copia sua, scaricata con calma */
const L = 'lettore-4.10.38', PDF = ['pdf.js', 'pdf-lavoro.js'];
addEventListener('install', e => { e.waitUntil(caches.open(N).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())) });
addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => (x.startsWith('spese-') && x !== N) || (x.startsWith('lettore-') && x !== L)).map(x => caches.delete(x)))).then(() => clients.claim())); caches.open(L).then(async c => { for (const f of PDF) if (!await c.match(f)) await c.add(f) }).catch(() => { }) });
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /collega|aggiorna|script\.txt/.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(PDF.some(f => u.pathname.endsWith('/' + f)) ? L : N), k = e.request.mode === 'navigate' ? './' : e.request, old = await c.match(k, { ignoreSearch: true });
    return old || fetch(e.request);
  })());
});
