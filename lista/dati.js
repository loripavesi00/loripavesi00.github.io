/* Parla con lo script su Google (script.txt). Tiene sul telefono una copia della lista e la coda delle modifiche fatte senza rete.
   È lo stesso meccanismo di Spese di casa, senza gli allegati. */
const L = { get: k => { try { return JSON.parse(localStorage.getItem('lista.' + k)) } catch { return null } }, set: (k, v) => { try { localStorage.setItem('lista.' + k, JSON.stringify(v)) } catch { } } };
const Dati = (() => {
  /* accetta l'indirizzo /exec dello script o il link dell'app */
  const leggi = s => { const m = String(s || '').trim().match(/(?:\/s\/([\w-]{40,})\/exec|#k=([\w-]{40,})$)/); return m && (m[1] || m[2]) };
  let conf = L.get('conf'), D = L.get('dati'), coda = L.get('coda') || [], occupato = false, errore = null, ancora = false, fresco = false, tentativi = 0, ultima, suDati = () => { }, suStato = () => { };
  const usa = id => { if (id === conf) return; conf = id; L.set('conf', id); D = null; coda = []; L.set('dati', null); L.set('coda', []) };
  const nuovo = leggi(location.hash); if (nuovo) usa(nuovo);
  const solo = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  async function chiama(tool, input) {
    let r; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 60000);
    /* testo semplice: così il browser non fa la richiesta preliminare, che Google non accetta */
    try { r = await (await fetch(`https://script.google.com/macros/s/${conf}/exec`, { method: 'POST', credentials: 'omit', body: JSON.stringify({ tool, input }), signal: stop.signal })).json() }
    catch { throw { code: 'muto' } } finally { clearTimeout(t) }
    if (!r?.ok) throw { code: r?.code || 'errore', message: String(r?.message || '').slice(0, 160) };
    if (r.payload?.app !== 'lista') throw { code: 'altro_script' };
    return r.payload;
  }
  /* i dati di Google con sopra le modifiche non ancora inviate */
  const vista = () => { const o = { ...D?.docs }; for (const x of coda) { if (x.op === 'del') delete o[x.p]; else if (x.op === 'set') o[x.p] = x.d; else if (o[x.p]) o[x.p] = { ...o[x.p], ...x.d } } return o };
  const avvisa = () => { if (D) { const v = vista(), t = JSON.stringify(v); if (t !== ultima) { ultima = t; suDati(v) } } suStato({ coda: coda.length, errore, pronto: !!D }) };
  async function invia() {
    if (occupato) { ancora = true; return } if (!conf) return; occupato = true; ancora = false; const ops = coda.slice(0, 100), id = conf;
    try {
      const r = await chiama(ops.length ? 'scrivi' : 'tutto', ops.length ? { ops } : { rev: fresco ? D?.rev : '' }); /* appena aperta rilegge sempre tutto */
      if (id !== conf) return;
      coda = coda.slice(ops.length); if (!r.uguale) D = { docs: r.docs, rev: r.rev }; L.set('dati', D); L.set('coda', coda); errore = null; fresco = true; tentativi = 0;
    } catch (e) {
      /* il telefono interrompe le richieste quando l'app va in secondo piano: prima di avvisare riprova da sola */
      if (e?.code === 'muto' && navigator.onLine && ++tentativi < 3) { setTimeout(invia, 1500 * tentativi); return }
      errore = e;
    } finally { occupato = false }
    avvisa(); if ((coda.length || ancora) && !errore) invia();
  }
  const metti = ops => { coda.push(...ops); L.set('coda', coda); avvisa(); invia() };
  const link = () => `${location.origin}${location.pathname}#k=${conf}`;
  const copia = async () => { try { await navigator.clipboard.writeText(link()); return true } catch { return false } };

  /* fuori dalla schermata Home: come installarla */
  function invito() {
    const d = document.getElementById('invito'); if (!conf || solo || L.get('chiuso')) return;
    if (!leggi(location.hash)) history.replaceState(null, '', link());
    d.hidden = false; d.innerHTML = ios
      ? '<div><h2>Mettila nella schermata Home</h2><p>In Safari tocca Condividi, poi “Aggiungi alla schermata Home”. Da lì in poi aprila dalla sua icona. Se chiede il link, copialo da qui e incollalo lì.</p><button type="button" class="go" data-copia>Copia il link</button><button type="button" class="txt" data-via>Chiudi</button></div>'
      : '<div><h2>Portala sull’iPhone</h2><p>Inquadra il codice con la fotocamera e apri il link in Safari, su tutti e due i telefoni. Il codice dà accesso alla vostra lista: non condividerlo con altri.</p><button type="button" class="txt" data-via>Continua qui</button></div><i></i>';
    if (!ios) { const q = qrcode(0, 'L'); q.addData(link()); q.make(); d.querySelector('i').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }) }
    const cp = d.querySelector('[data-copia]'); if (cp) cp.onclick = async () => { cp.textContent = await copia() ? 'Copiato' : 'Non riesco a copiarlo' };
    d.querySelector('[data-via]').onclick = () => { d.hidden = true; d.innerHTML = ''; if (!ios) L.set('chiuso', 1) };
    /* l'icona deve aprire il link con la chiave: Safari legge qui da dove partire */
    const base = location.origin + location.pathname, m = document.querySelector('link[rel=manifest]');
    if (ios && m) m.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify({ name: 'Lista della spesa', short_name: 'Lista', lang: 'it', id: base, scope: base, start_url: link(), display: 'standalone', background_color: '#ffd21f', theme_color: '#ffd21f', icons: [192, 512].map(n => ({ src: `${base}icona-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));
  }
  addEventListener('hashchange', () => { const n = leggi(location.hash); if (n && n !== conf) location.reload() });
  addEventListener('online', invia); addEventListener('focus', invia); document.addEventListener('visibilitychange', () => { if (!document.hidden) invia() });
  /* mentre uno è al supermercato l'altro può aggiungere: con l'app aperta controlla ogni 15 secondi */
  setInterval(() => { if (!document.hidden) invia() }, 15000);
  /* versione nuova: si ricarica da sola, ma non mentre si sta scrivendo */
  if ('serviceWorker' in navigator && isSecureContext) {
    const sw = navigator.serviceWorker, prima = !!sw.controller; let nuova = false;
    const cambia = () => { if (nuova && !document.querySelector('dialog[open]') && !document.getElementById('new')?.value) { nuova = false; location.reload() } };
    sw.addEventListener('controllerchange', () => { if (prima) { nuova = true; cambia() } });
    document.addEventListener('close', cambia, true); document.addEventListener('visibilitychange', cambia);
    sw.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }) })).catch(() => { });
  }
  return { metti, invia, copia, link, invito, collegata: () => !!conf, avvia(f, g) { suDati = f; suStato = g; avvisa(); invia() }, collega(s) { const id = leggi(s); if (id) usa(id); return !!id } };
})();
