/* Collega l'app al ponte su Google (ponte-google.gs) e tiene sul telefono una copia per quando manca la rete. */
(() => {
  const L = { get: k => { try { return JSON.parse(localStorage.getItem('turni.' + k)) } catch { return null } }, set: (k, v) => { try { localStorage.setItem('turni.' + k, JSON.stringify(v)) } catch { } } };
  /* accetta l'indirizzo /exec dello script o il link dell'app; i vecchi link "id.chiave" puntavano a un indirizzo sbagliato */
  const leggi = s => { const m = String(s || '').trim().match(/(?:\/s\/([\w-]{40,})\/exec|#k=([\w-]{40,})$)/); return m && { id: m[1] || m[2] } };
  const nuovo = leggi(location.hash); let conf = L.get('conf'); if (conf?.k) conf = null;
  if (nuovo && nuovo.id !== conf?.id) { conf = nuovo; L.set('conf', conf); L.set('eventi', null); L.set('db', null) }
  const solo = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  let guasto = '';
  async function chiama(tool, input) {
    if (!conf) throw { code: 'not_in_manifest' };
    let r; guasto = ''; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 45000);
    /* testo semplice: così il browser non fa la richiesta preliminare, che Google non accetta */
    try { r = await (await fetch(`https://script.google.com/macros/s/${conf.id}/exec`, { method: 'POST', credentials: 'omit', body: JSON.stringify({ tool, input }), signal: stop.signal })).json() }
    catch { throw { code: 'server_unavailable' } } finally { clearTimeout(t) }
    if (r?.code === 'tool_error') guasto = String(r.message || '').slice(0, 160);
    if (!r?.ok) throw { code: r?.code || 'upstream_error', message: r?.message };
    return r.payload;
  }

  /* eventi: copia locale divisa per mesi letti per intero */
  const mesi = (a, b) => { const o = []; let [y, m] = a.split('-').map(Number); if (a.slice(8) !== '01') m++; for (; ;) { if (m > 12) { m = 1; y++ } const p = `${y}-${String(m).padStart(2, '0')}`, n = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`; if (n > b) return o; o.push(p); m++ } };
  const inizio = e => e.start.date || e.start.dateTime.slice(0, 10), fine = e => e.end.date || e.end.dateTime.slice(0, 10) + '~';
  const nomi = () => { const t = db.dati['impostazioni/turni']?.types || []; return [...new Set([...t.flatMap(x => [x.name, x.k]), 'Mattino', 'Mattina', 'Pomeriggio', 'Notte', 'Straord. mattino', 'Riposo', 'Ferie', 'Permesso', 'Malattia'].filter(Boolean).map(x => String(x).trim().toLowerCase()))] };
  const mcp = {
    async callTool(_, tool, input, o) {
      if (tool !== 'list_events') return { payload: await chiama(tool, input) };
      const a = input.startTime.slice(0, 10), b = input.endTime.slice(0, 10), dentro = e => fine(e) > a && inizio(e) < b, c = L.get('eventi') || { ev: [], mesi: {} }, pieni = mesi(a, b);
      if (o?.cache?.staleTime && pieni.every(m => c.mesi[m])) return { payload: { events: c.ev.filter(dentro) }, cache: { storedAt: Math.min(...pieni.map(m => c.mesi[m])), revalidating: false } };
      const p = await chiama(tool, { startTime: input.startTime, endTime: input.endTime, names: nomi() }), n = L.get('eventi') || { ev: [], mesi: {} };
      n.ev = [...n.ev.filter(e => !dentro(e)), ...p.events]; pieni.forEach(m => n.mesi[m] = Date.now()); L.set('eventi', n); L.set('letto', conf.id);
      return { payload: p };
    }
  };

  /* nomi, colori e note */
  const db = {
    dati: L.get('db') || {}, chi: [], pronto: null,
    foto(p) { const docs = Object.keys(this.dati).filter(k => k.startsWith(p + '/')).map(k => ({ id: k.slice(p.length + 1), data: () => this.dati[k] })); return { docs, size: docs.length, metadata: { fromCache: false } } },
    avvisa(p) { L.set('db', this.dati); this.chi.forEach(l => { if (!p || p.startsWith(l.p + '/')) l.f(this.foto(l.p)) }) },
    async scrivi(p, d) { const era = this.dati[p]; if (d) this.dati[p] = d; else delete this.dati[p]; this.avvisa(p); try { await chiama(d ? 'db_set' : 'db_del', { path: p, data: d }) } catch (e) { if (era) this.dati[p] = era; else delete this.dati[p]; this.avvisa(p); throw { code: 'unavailable' } } },
    rileggi() { return this.pronto ||= chiama('db_all').then(d => { this.dati = d; this.avvisa() }).catch(() => { this.pronto = null }) },
    doc: p => ({ set: d => db.scrivi(p, JSON.parse(JSON.stringify(d))), delete: () => db.scrivi(p, null) }),
    collection: p => ({ onSnapshot(f) { const l = { p, f }; db.chi.push(l); queueMicrotask(() => { if (db.chi.includes(l)) f(db.foto(p)) }); db.rileggi(); return () => { db.chi = db.chi.filter(x => x !== l) } } })
  };
  window.claude = { use: async n => n === 'db' ? db : n === 'mcp' ? mcp : null };

  window.Ponte = {
    why: c => c === 'not_in_manifest' ? 'L’app non è ancora collegata al tuo Google Calendar. Copia il link di collegamento, poi torna qui e tocca “Incolla il link”.' : c === 'needs_reauth' ? 'Lo script su Google è la versione vecchia. Dal Mac, segui la guida per aggiornarlo.' : guasto ? `Lo script su Google ha dato un errore: ${guasto}` : navigator.onLine && L.get('letto') !== conf?.id ? 'Lo script su Google non risponde. Di solito manca il permesso sul calendario, oppure in “Chi può accedere” non è scelto “Chiunque”.' : 'Google Calendar non risponde. Controlla la connessione e riprova.',
    libera: () => !conf,
    vuoto: () => L.get('eventi')?.ev.length === 0 ? 'Il collegamento funziona, ma in questo calendario non ci sono turni. Forse lo script è in un altro account Google.' : '',
    card: () => (conf ? '' : '<button class="main" data-do="incolla">Incolla il link</button>') + '<label for="codice" style="width:100%">Link di collegamento<input id="codice" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Incolla qui il link"></label><button data-do="link">Collega</button><p><a href="collega.html" style="color:inherit">Non hai ancora il link? Segui la guida dal Mac</a></p>',
    link(s) { const c = leggi(s); if (!c) return false; conf = c; L.set('conf', c); L.set('eventi', null); db.dati = {}; db.pronto = null; db.rileggi(); invito(); return true }
  };

  /* fuori dalla schermata Home: come installarla */
  const link = () => `${location.origin}${location.pathname}#k=${conf.id}`;
  function invito() {
    if (!conf || solo || (!ios && L.get('chiuso')) || document.getElementById('invito')) return;
    if (!leggi(location.hash)) history.replaceState(null, '', link());
    const d = document.createElement('section'); d.id = 'invito';
    d.innerHTML = ios
      ? '<div><h2>Mettila nella schermata Home</h2><p>In Safari tocca Condividi, poi “Aggiungi alla schermata Home”. Poi aprila dalla sua icona: se chiede il link, copialo da qui e incollalo lì.</p><div class="row"><button type="button" class="main" data-copia>Copia il link</button><button type="button" data-via>Chiudi</button></div></div>'
      : '<div><h2>Portala sull’iPhone</h2><p>Inquadra il codice con la fotocamera dell’iPhone e apri il link in Safari. Il codice contiene la tua chiave: non condividerlo.</p><button type="button" data-via>Continua qui</button></div><i></i>';
    if (!ios) { const q = qrcode(0, 'L'); q.addData(link()); q.make(); d.querySelector('i').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }) }
    const cp = d.querySelector('[data-copia]'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(link()); cp.textContent = 'Copiato' } catch { cp.textContent = 'Non riesco a copiarlo' } };
    d.querySelector('[data-via]').onclick = () => { d.remove(); if (!ios) L.set('chiuso', 1) };
    document.body.insertBefore(d, document.getElementById('sky'));
    /* l'icona deve aprire il link con la chiave: Safari legge qui da dove partire */
    const base = location.origin + location.pathname, m = document.querySelector('link[rel=manifest]');
    if (ios && m) m.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify({ name: 'I miei turni', short_name: 'Turni', lang: 'it', id: base, scope: base, start_url: link(), display: 'standalone', background_color: '#16141c', theme_color: '#16141c', icons: [192, 512].map(n => ({ src: `${base}icona-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));
  }
  addEventListener('DOMContentLoaded', invito);
  addEventListener('hashchange', () => { if (leggi(location.hash) && leggi(location.hash).id !== conf?.id) location.reload() });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
