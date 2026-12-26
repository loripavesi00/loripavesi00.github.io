/* Tiene una copia dell'app sul telefono: si apre anche senza rete e si aggiorna quando c'è. */
const N = 'coach-f0f372ac7a', F = ['./', 'avvio.css', 'avvio.js', 'app.bin', 'inter.woff2', 'icona-180.png', 'icona-192.png', 'fondo-sport-tel.jpg', 'fondo-sport-tel-chiaro.jpg', 'manifest.webmanifest', 'mac.webmanifest'];
addEventListener('install', e => { e.waitUntil(caches.open(N).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())) });
addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== N).map(x => caches.delete(x)))).then(() => clients.claim())) });
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(N), k = e.request.mode === 'navigate' ? './' : e.request, old = await c.match(k, { ignoreSearch: true });
    if (old && /\.(jpg|png|woff2)$/.test(u.pathname)) return old; /* immagini e caratteri cambiano solo con una versione nuova */
    const net = fetch(e.request).then(r => { if (r.ok) c.put(k, r.clone()); return r }); if (!old) return net; net.catch(() => { });
    return Promise.race([net.catch(() => old), new Promise(r => setTimeout(() => r(old), 2500))]);
  })());
});
