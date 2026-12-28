/* Parla con lo script su Google (script.txt). Tiene sul telefono una copia dei dati e la coda delle modifiche fatte senza rete. */
const L = { get: k => { try { return JSON.parse(localStorage.getItem('spese.' + k)) } catch { return null } }, set: (k, v) => { try { localStorage.setItem('spese.' + k, JSON.stringify(v)) } catch { } } };
const Dati = (() => {
  /* accetta l'indirizzo /exec dello script o il link dell'app */
  const leggi = s => { const m = String(s || '').trim().match(/(?:\/s\/([\w-]{40,})\/exec|#k=([\w-]{40,})$)/); return m && (m[1] || m[2]) };
  let conf = L.get('conf'), D = L.get('dati'), coda = L.get('coda') || [], occupato = false, errore = null, fresco = false, ancora = false, tentativi = 0, ultima, ascolta = [], suStato = () => { };
  const usa = id => { if (conf && id !== conf) self.caches?.delete('file-bollette'); if (id === conf) return; conf = id; L.set('conf', id); D = null; coda = []; L.set('dati', null); L.set('coda', []) };
  const nuovo = leggi(location.hash); if (nuovo) usa(nuovo);
  const solo = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  async function chiama(tool, input, attesa = 60000) {
    let r; const stop = new AbortController(), t = setTimeout(() => stop.abort(), attesa);
    /* testo semplice: così il browser non fa la richiesta preliminare, che Google non accetta */
    try { r = await (await fetch(`https://script.google.com/macros/s/${conf}/exec`, { method: 'POST', credentials: 'omit', body: JSON.stringify({ tool, input }), signal: stop.signal })).json() }
    catch { throw { code: 'muto' } } finally { clearTimeout(t) }
    if (!r?.ok) throw { code: r?.code || 'errore', message: String(r?.message || '').slice(0, 160) };
    return r.payload;
  }
  /* i dati di Google con sopra le modifiche non ancora inviate */
  const vista = () => { const o = { ...D?.docs }; for (const x of coda) { if (x.op === 'del') delete o[x.p]; else if (x.op === 'set') o[x.p] = x.d; else if (o[x.p]) o[x.p] = { ...o[x.p], ...x.d } } return o };
  const foto = (p, d) => ({ id: p.split('/')[1], exists: !!d, data: () => d });
  const avvisa = () => { if (D) { const v = vista(), t = JSON.stringify(v); if (t !== ultima) { ultima = t; ascolta.forEach(f => f(v)) } } suStato({ coda: coda.length, errore, pronto: !!D, fresco }) };
  async function invia() {
    if (occupato) { ancora = true; return } if (!conf) return; occupato = true; ancora = false; const ops = coda.slice(0, 100), id = conf;
    try {
      const r = await chiama(ops.length ? 'scrivi' : 'tutto', ops.length ? { ops } : { rev: fresco ? D?.rev : '' }); /* appena aperta rilegge sempre tutto: vede anche le righe scritte a mano nel foglio */
      if (id !== conf) return; L.set('file', r.file || 0);
      coda = coda.slice(ops.length); if (!r.uguale) D = { docs: r.docs, rev: r.rev }; L.set('dati', D); L.set('coda', coda); errore = null; fresco = true; tentativi = 0;
    } catch (e) {
      /* il telefono interrompe le richieste quando l'app va in secondo piano: prima di avvisare riprova da sola */
      if (e?.code === 'muto' && navigator.onLine && ++tentativi < 3) { occupato = false; setTimeout(invia, 1500 * tentativi); return }
      errore = e;
    } finally { occupato = false }
    avvisa(); if ((coda.length || ancora) && !errore) invia();
  }
  const metti = async x => { coda.push(x); L.set('coda', coda); avvisa(); invia() };
  const doc = p => ({ set: d => metti({ op: 'set', p, d }), update: d => metti({ op: 'upd', p, d }), delete: () => metti({ op: 'del', p }), onSnapshot(f) { const g = v => f(foto(p, v[p])); ascolta.push(g); if (D) g(vista()) } });
  const db = {
    doc, collection: c => ({
      doc: () => doc(c + '/' + Date.now().toString(36) + '-' + crypto.randomUUID().slice(0, 8)),
      onSnapshot(f) { const g = v => f(Object.keys(v).filter(p => p.startsWith(c + '/')).map(p => foto(p, v[p]))); ascolta.push(g); if (D) g(vista()) }
    })
  };
  const link = () => `${location.origin}${location.pathname}#k=${conf}`;

  /* fuori dalla schermata Home: come installarla */
  function invito() {
    const d = document.getElementById('invito'); if (!conf || solo || L.get('chiuso')) return;
    if (!leggi(location.hash)) history.replaceState(null, '', link());
    d.hidden = false; d.innerHTML = ios
      ? '<div><h2>Mettila nella schermata Home</h2><p>In Safari tocca Condividi, poi “Aggiungi alla schermata Home”. Da lì in poi aprila dalla sua icona. Se chiede il link, copialo da qui e incollalo lì.</p><div class="row"><button type="button" class="main" data-copia>Copia il link</button><button type="button" data-via>Chiudi</button></div></div>'
      : '<div><h2>Portala sull’iPhone</h2><p>Inquadra il codice con la fotocamera dell’iPhone e apri il link in Safari. Il codice dà accesso alle vostre spese: non condividerlo con altri.</p><button type="button" data-via>Continua qui</button></div><i></i>';
    if (!ios) { const q = qrcode(0, 'L'); q.addData(link()); q.make(); d.querySelector('i').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }) }
    const cp = d.querySelector('[data-copia]'); if (cp) cp.onclick = async () => { cp.textContent = await copia() ? 'Copiato' : 'Non riesco a copiarlo' };
    d.querySelector('[data-via]').onclick = () => { d.hidden = true; d.innerHTML = ''; if (!ios) L.set('chiuso', 1) };
    /* l'icona deve aprire il link con la chiave: Safari legge qui da dove partire */
    const base = location.origin + location.pathname, m = document.querySelector('link[rel=manifest]');
    if (ios && m) m.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify({ name: 'Spese di casa', short_name: 'Spese', lang: 'it', id: base, scope: base, start_url: link(), display: 'standalone', background_color: '#0d7680', theme_color: '#0d7680', icons: [192, 512].map(n => ({ src: `${base}icona-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));
  }
  const copia = async () => { try { await navigator.clipboard.writeText(link()); return true } catch { return false } };
  addEventListener('hashchange', () => { const n = leggi(location.hash); if (n && n !== conf) location.reload() });
  addEventListener('online', invia); addEventListener('focus', invia); document.addEventListener('visibilitychange', () => { if (!document.hidden) invia() });
  setInterval(() => { if (!document.hidden) invia() }, 45000);
  /* versione nuova: si ricarica da sola, ma non mentre c'è un foglio aperto */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const sw = navigator.serviceWorker, prima = !!sw.controller; let nuova = false;
    const cambia = () => { if (nuova && !document.querySelector('dialog[open]')) { nuova = false; location.reload() } };
    sw.addEventListener('controllerchange', () => { if (prima) { nuova = true; cambia() } });
    document.addEventListener('close', cambia, true);
    sw.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }) })).catch(() => { });
  }
  /* gli allegati passano solo con la rete: non entrano nella coda */
  const salvaFile = f => chiama('salvaFile', f, 180000), leggiFile = id => chiama('leggiFile', { id }, 180000), arrivi = async () => L.get('file') >= 2 ? (await chiama('arrivi', {})).file : [], archivia = id => chiama('archivia', { id });
  /* i file già aperti restano sul telefono: si riaprono subito e senza rete */
  const apriFile = async id => {
    const c = await self.caches?.open('file-bollette').catch(() => null), k = location.origin + '/file/' + id, old = await c?.match(k); if (old) return new Uint8Array(await old.arrayBuffer());
    const b = Uint8Array.from(atob((await leggiFile(id)).dati), x => x.charCodeAt(0)); c?.put(k, new Response(b.slice())).catch(() => { }); return b;
  };
  return { db, apriFile, salvaFile, arrivi, archivia, file: () => !!L.get('file'), invia, copia, invito, collegata: () => !!conf, stato(f) { suStato = f; avvisa() }, collega(s) { const id = leggi(s); if (id) usa(id); return !!id } };
})();
