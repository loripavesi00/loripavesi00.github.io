/* Parla con lo script su Google (ponte-google.gs) e tiene sul telefono una copia per quando manca la rete. */
const L = { get: k => { try { return JSON.parse(localStorage.getItem('turni.' + k)) } catch { return null } }, set: (k, v) => { try { localStorage.setItem('turni.' + k, JSON.stringify(v)) } catch { } } };
const Ponte = (() => {
  /* accetta l'indirizzo /exec dello script o il link dell'app */
  const leggi = s => { const m = String(s || '').trim().match(/(?:\/s\/([\w-]{40,})\/exec|#k=([\w-]{40,})$)/); return m && { id: m[1] || m[2] } };
  const nuovo = leggi(location.hash); let conf = L.get('conf'); if (conf?.k) conf = null;
  const usa = c => { conf = c; L.set('conf', c);['eventi', 'db', 'file', 'copia', 'note', 'visto'].forEach(k => localStorage.removeItem('turni.' + k)) };
  try { if (nuovo && nuovo.id !== conf?.id) usa(nuovo) } catch { conf = nuovo }
  const solo = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  async function chiama(tool, input) {
    if (!conf) throw { code: 'scollegata' };
    let r; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 60000);
    /* testo semplice: così il browser non fa la richiesta preliminare, che Google non accetta */
    try { r = await (await fetch(`https://script.google.com/macros/s/${conf.id}/exec`, { method: 'POST', credentials: 'omit', body: JSON.stringify({ tool, input: input || {} }), signal: stop.signal })).json() }
    catch { throw { code: 'muto' } } finally { clearTimeout(t) }
    if (!r?.ok) throw { code: r?.code || 'errore', message: String(r?.message || '').slice(0, 160) };
    L.set('letto', conf.id); return r.payload;
  }
  const perche = e => e?.code === 'scollegata' ? 'L’app non è ancora collegata. Copia il link di collegamento, poi torna qui e tocca “Incolla il link”.' : e?.code === 'needs_reauth' ? 'Lo script su Google è la versione vecchia. Dal Mac, segui la guida per aggiornarlo.' : e?.code === 'tool_error' ? `Lo script su Google ha dato un errore: ${e.message}` : navigator.onLine && conf && L.get('letto') !== conf.id ? 'Lo script su Google non risponde. Di solito manca un permesso, oppure in “Chi può accedere” non è scelto “Chiunque”. La guida spiega come sistemarlo.' : 'Google non risponde. Vedi gli ultimi turni salvati sul telefono.';

  /* fuori dalla schermata Home: come installarla */
  const link = () => `${location.origin}${location.pathname}#k=${conf.id}`;
  function invito() {
    const d = document.getElementById('invito'); if (!conf || solo || L.get('chiuso')) return;
    if (!leggi(location.hash)) history.replaceState(null, '', link());
    d.hidden = false; d.innerHTML = ios
      ? '<div><h2>Mettila nella schermata Home</h2><p>In Safari tocca Condividi, poi “Aggiungi alla schermata Home”. Poi aprila dalla sua icona: se chiede il link, copialo da qui e incollalo lì.</p><div class="riga"><button type="button" class="main" data-copia>Copia il link</button><button type="button" data-via>Chiudi</button></div></div>'
      : '<div><h2>Portala sull’iPhone</h2><p>Inquadra il codice con la fotocamera dell’iPhone e apri il link in Safari. Il codice contiene la tua chiave: non condividerlo.</p><button type="button" data-via>Continua qui</button></div><i></i>';
    if (!ios) { const q = qrcode(0, 'L'); q.addData(link()); q.make(); d.querySelector('i').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }) }
    const cp = d.querySelector('[data-copia]'); if (cp) cp.onclick = async () => { cp.textContent = await copia() ? 'Copiato' : 'Non riesco a copiarlo' };
    d.querySelector('[data-via]').onclick = () => { d.hidden = true; d.innerHTML = ''; if (!ios) L.set('chiuso', 1) };
    /* l'icona deve aprire il link con la chiave: Safari legge qui da dove partire */
    const base = location.origin + location.pathname, m = document.querySelector('link[rel=manifest]');
    if (ios && m) m.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify({ name: 'I miei turni', short_name: 'Turni', lang: 'it', id: base, scope: base, start_url: link(), display: 'standalone', background_color: '#f2f2f4', theme_color: '#f2f2f4', icons: [192, 512].map(n => ({ src: `${base}icona-${n}.png?v=2`, sizes: `${n}x${n}`, type: 'image/png' })) }));
  }
  const copia = async () => { try { await navigator.clipboard.writeText(link()); return true } catch { return false } };
  addEventListener('hashchange', () => { const n = leggi(location.hash); if (n && n.id !== conf?.id) location.reload() });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  invito();
  return { chiama, perche, copia, collegata: () => !!conf, link(s) { const c = leggi(s); if (!c) return false; usa(c); invito(); return true } };
})();
