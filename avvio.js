/* Avvio: apre l'app, che qui è cifrata. Il codice per aprirla sta solo nel tuo link e sul tuo telefono. */
(() => {
  const L = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch (e) { } } };
  const p2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, born = ymd(new Date()), nato = performance.now(), DURATA = 3000, box = document.getElementById('avvio');
  const alone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const code = s => (String(s || '').match(/(?:k=|^\s*)([\w-]{43})\s*$/) || [])[1] || null;
  const inHash = code((location.hash.match(/k=[\w-]{43}/) || [])[0]); if (inHash) L.set('coach.codice', inHash);
  const page = h => { box.innerHTML = `<img src="icona-180.png" alt="" width="88" height="88"><h1>Coach Claudio</h1>${h}`; box.hidden = false };
  const $ = s => box.querySelector(s);

  /* archivio sul telefono */
  const open = new Promise((ok, no) => { let r; try { r = indexedDB.open('coach', 1) } catch (e) { return no(e) } r.onupgradeneeded = () => r.result.createObjectStore('dati'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) }); open.catch(() => { });
  const tx = async (m, f) => { const d = await open; return new Promise((ok, no) => { const t = d.transaction('dati', m), q = f(t.objectStore('dati')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error) }) };
  const db = { get: k => tx('readonly', s => s.get(k)).catch(() => null), set: (k, v) => tx('readwrite', s => s.put(v, k)).then(() => k.startsWith('get_activity_streams') ? trim() : 0).catch(() => { }), clear: () => tx('readwrite', s => s.clear()).catch(() => { }) };
  async function trim() { const k = (await tx('readonly', s => s.getAllKeys())).filter(x => x.startsWith('get_activity_streams')); if (k.length <= 40) return; const a = await Promise.all(k.map(async x => [x, (await db.get(x))?.at || 0])); a.sort((p, q) => p[1] - q[1]); await tx('readwrite', s => { a.slice(0, a.length - 40).forEach(x => s.delete(x[0])) }) }

  window.Coach = { key: () => L.get('coach.chiave') || '', db, stale: null, first: false, today: () => ymd(new Date()) };

  async function unlock() {
    const c = L.get('coach.codice'); if (!c) return null; const r = await fetch('app.bin', { cache: 'no-cache' }); if (!r.ok) throw new Error('rete');
    const b = new Uint8Array(await r.arrayBuffer()), raw = Uint8Array.from(atob(c.replace(/-/g, '+').replace(/_/g, '/') + '='), x => x.charCodeAt(0));
    try { const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)))) } catch (e) { L.set('coach.codice', null); return null }
  }
  const run = src => new Promise((ok, no) => { const s = document.createElement('script'), u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); s.src = u; s.onload = () => { URL.revokeObjectURL(u); ok() }; s.onerror = no; document.body.append(s) });

  function askInstall() {
    page(`<p>Mettila nella schermata Home: si apre a tutto schermo, come le altre app.</p><ol><li><span>Tocca <b>Condividi</b>. Se non lo vedi, tocca prima i tre puntini in basso.</span></li><li><span>Scegli <b>Aggiungi alla schermata Home</b>.</span></li><li><span>Lascia attivo <b>Apri come app web</b> e tocca <b>Aggiungi</b>.</span></li><li><span>Chiudi Safari e aprila dalla sua icona.</span></li></ol><small>Funziona da Safari. Se hai aperto il link dentro un’altra app, copialo e incollalo in Safari.</small><button class="alt" id="qui">Usala qui senza installarla</button>`);
    $('#qui').onclick = () => { L.set('coach.qui', '1'); start() };
  }
  function askCode(bad) {
    page(`<p>Incolla qui il link dell’app, quello che ti ha dato Claude. Serve solo la prima volta.</p><form id="f"><label for="c">Link o codice</label><input id="c" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="err">${bad ? 'Questo codice non apre l’app. Controlla di aver copiato tutto il link.' : ''}</p><button>Apri</button></form>`);
    $('#f').onsubmit = e => { e.preventDefault(); const c = code($('#c').value); if (!c) { $('.err').textContent = 'Non trovo il codice in quello che hai incollato.'; return } L.set('coach.codice', c); start(true) };
  }
  let app = null;
  function askKey(back) {
    page(`<p>Per leggere e modificare le sedute serve la tua <b>chiave di Intervals</b>. Resta su questo telefono.</p><ol><li><span>Apri <a href="https://intervals.icu/settings" target="_blank" rel="noopener">le impostazioni di Intervals</a>.</span></li><li><span>In fondo, in <b>Developer Settings</b>, tocca per vedere la <b>API Key</b> e copiala.</span></li><li><span>Torna qui e incollala.</span></li></ol><small><b>Non crearne una nuova</b>: quella che hai è usata anche dal Mac per MyWhoosh e le calorie.</small><form id="f"><label for="c">Chiave di Intervals</label><input id="c" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="err"></p><button>Collega</button>${back ? ' <button type="button" class="alt" id="ind">Annulla</button>' : ''}${back ? ' <button type="button" class="alt" id="esci">Togli la chiave da questo telefono</button>' : ''}</form>`);
    if (back) { $('#ind').onclick = () => location.reload(); $('#esci').onclick = async () => { L.set('coach.chiave', null); await db.clear(); location.reload() } }
    $('#f').onsubmit = async e => {
      e.preventDefault(); const k = $('#c').value.trim(), b = $('#f button'); if (!k) return; if (/[^\x21-\x7e]/.test(k)) { $('.err').textContent = 'La chiave non può avere spazi o lettere accentate.'; return } b.disabled = true; b.textContent = 'Provo la chiave…'; $('.err').textContent = '';
      try { await Coach.check(k); if (k !== Coach.key()) await db.clear(); L.set('coach.chiave', k); location.reload() } catch (x) { b.disabled = false; b.textContent = 'Collega'; $('.err').textContent = x.code === 'key' ? 'Intervals non accetta questa chiave. Copiala di nuovo tutta intera.' : x.it || 'Non riesco a provarla adesso.' }
    };
  }
  /* la schermata d'apertura resta 3 secondi: intanto, sotto, l'app si carica */
  function copri() {
    box.classList.add('sopra');
    setTimeout(() => { box.classList.add('via'); setTimeout(() => { box.hidden = true; box.innerHTML = ''; box.className = '' }, 250) }, Math.max(0, DURATA - (performance.now() - nato)));
  }
  async function start(tried) {
    if (ios && !alone && !L.get('coach.qui')) return askInstall();
    try { app = app || await unlock() } catch (e) { return page('<p>Non riesco a scaricare l’app. Controlla la rete e riprova.</p><button id="r">Riprova</button>'), $('#r').onclick = () => location.reload() }
    if (!app) return askCode(tried);
    if (!window.claude) await run(app.ponte); if (!Coach.key()) return askKey();
    copri(); const st = document.createElement('style'); st.textContent = app.css; document.head.append(st);
    const h = document.createElement('div'); h.id = 'app'; h.innerHTML = app.html; document.body.append(...h.childNodes);
    if (/k=/.test(location.hash)) history.replaceState(null, '', location.pathname);
    for (const s of app.js) await run(s);
    document.addEventListener('click', e => { if (e.target.closest('[data-c=chiave]')) { document.querySelectorAll('.bar,#shade,#menu,main,#tabs,#toast').forEach(n => n.remove()); document.body.className = ''; document.documentElement.style.overflow = ''; scrollTo(0, 0); askKey(true) } });
  }
  /* il giorno è cambiato mentre l'app era in secondo piano: riparte da oggi */
  addEventListener('visibilitychange', () => { if (!document.hidden && ymd(new Date()) !== born && !document.querySelector('dialog[open]')) location.reload() });
  navigator.serviceWorker?.register('sw.js').catch(() => { });
  start();
})();
