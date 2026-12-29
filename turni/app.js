{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pad = n => String(n).padStart(2, '0'), key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const dt = k => { const [y, m, d] = k.split('-'); return new Date(+y, m - 1, +d, 12) }, piu = (k, n) => { const d = dt(k); d.setDate(d.getDate() + n); return key(d) };
const oggi = () => key(new Date()), dist = k => Math.round((dt(k) - dt(oggi())) / 864e5);
const fmt = (k, o) => dt(k).toLocaleDateString('it-IT', o), cap = s => s[0].toUpperCase() + s.slice(1);
const mese1 = k => k.slice(0, 7) + '-01', meseFine = k => key(new Date(+k.slice(0, 4), +k.slice(5, 7), 0, 12)), mesePiu = (k, n) => key(new Date(+k.slice(0, 4), +k.slice(5, 7) - 1 + n, 1, 12));
const lunedi = k => piu(k, -((dt(k).getDay() + 6) % 7)), giorni = (a, b) => { const o = []; for (let k = a; k <= b; k = piu(k, 1)) o.push(k); return o };
const ora = t => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
const quando = t => { const d = dist(key(new Date(t))); return (d === 0 ? 'oggi' : d === -1 ? 'ieri' : 'il ' + new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })) + ' alle ' + ora(t) };

/* ---------- nomi dei turni, letti come fa il widget ---------- */
const BASI = ['Mattino', 'Pomeriggio', 'Notte', 'Riposo', 'Ferie', 'Permesso', 'Malattia', 'Giornata'], BASI_ST = ['Mattino', 'Pomeriggio', 'Notte', 'Giornata'];
const norma = s => String(s || '').trim().toLowerCase().replace(/^mattina\b/, 'mattino');
const ORARI = /^(mattino|pomeriggio|notte|giornata|fermata)$/i, LIBERO = /^(riposo|ferie|permesso)$/i;
function leggi(nome) {
  const n = norma(nome), s = /^straord\.\s*(\S+)?/.exec(n); let b = s ? s[1] || 'Straord.' : n.split(' + ')[0];
  b = b ? cap(b) : ''; return { base: b, st: !!s || / \+ straord/.test(n), puro: !!s, ch: / \+ chiamata/.test(n) };
}
const LET = { Mattino: 'M', Pomeriggio: 'P', Notte: 'N', Riposo: 'R', Ferie: 'F', Permesso: 'Pe', Malattia: 'Ma', Giornata: 'G', Fermata: 'Fe' };
const classe = n => { const b = leggi(n).base; return !b ? 'V' : ({ Mattino: 'M', Pomeriggio: 'P', Notte: 'N', Riposo: 'R' })[b] || (BASI.includes(b) ? 'A t-' + b : 'A') };
const lettera = n => { const b = leggi(n).base; return !b ? '–' : LET[b] || esc(b.slice(0, 2)) };
const ST = '<span class="st">ST</span>', testo = n => { const p = leggi(n); return p.base ? esc(p.base) + (p.st ? ' ' + ST : '') + (p.ch ? ' + ch.' : '') : '–' };
const voce = n => { const p = leggi(n); return p.base ? p.base + (p.st ? p.puro ? ', straordinario' : ' con straordinario' : '') + (p.ch ? ' con chiamata' : '') : 'nessun turno' };
const componi = (b, m) => !ORARI.test(b) || m === 'n' ? b : m === 's' ? 'Straord. ' + b.toLowerCase() : m === 'x' ? b + ' + straord.' : b + ' + chiamata';
const modoDi = n => { const p = leggi(n); return p.puro ? 's' : p.st ? 'x' : p.ch ? 'c' : 'n' };

/* ---------- stato ---------- */
/* ev: eventi letti da Google per mese; file: ciò che c'è nel file Presenze; note: appunti dei giorni */
const S = { vista: 'oggi', giorno: oggi(), filtro: '', msg: '', vecchio: false, avvio: true, ...(L.get('vista') || {}), errore: null };
S.giorno = oggi(); S.filtro = ''; 
const C = L.get('copia') || { mesi: {}, letto: {} }; let file = L.get('file'), note = L.get('note') || {}, visto = L.get('visto') || 0, scrive = 0, fresco = 0;
const salva = () => { L.set('copia', C); L.set('file', file) };
const evento = k => C.mesi[k.slice(0, 7)]?.[k] || null, turno = k => evento(k)?.n || '';
const nota = k => { const e = evento(k); return e && note['extra/' + e.id]?.note || '' };
/* minuti scritti nel file accanto al turno: solo i giorni che ne hanno */
const dura = (m, corto) => m < 60 ? m + ' min' : `${m / 60 | 0} h` + (m % 60 ? ' ' + pad(m % 60) + (corto ? '' : ' min') : '');
const minuti = k => { const a = file?.attesa?.[k]; if (a?.min && norma(a.n || delFile(k)) === norma(turno(k))) return { st: a.st, ...a.min }; const o = file?.orari?.[k], n = o && norma(delFile(k)) === norma(turno(k)) ? o : {}; return n };
/* le modifiche fatte qui vanno anche nel file, se lo script lo sa fare e il file di quell'anno c'è */
const nelFile = k => !!file?.scrive && !!(delFile(k) || file.vuoti?.includes(k.slice(0, 7)) || file.attesa?.[k]);
const VOCI = [['rit', 'Ritardo'], ['post', 'Entrata posticipata'], ['ant', 'Uscita anticipata'], ['pre', 'Entrata anticipata (ST)'], ['dopo', 'Uscita posticipata (ST)']], LAVORO = /^(Mattino|Pomeriggio|Notte|Giornata)$/;
const mensaDi = k => { const a = file?.attesa?.[k] || {}, o = file?.orari?.[k] || {}; return { mensa: a.mensa ?? !o.mno, ex: a.ex ?? (o.ex || 0) } }, colMensa = n => { const p = leggi(n); return p.puro || LAVORO.test(p.base) };
const euro = v => v ? String(v).replace('.', ',') : '', daEuro = t => Math.round(+String(t || 0).replace(',', '.') * 100) / 100;
const conMinuti = n => { const p = leggi(n); return LAVORO.test(p.base) && !p.puro }, soloVoci = o => Object.fromEntries(VOCI.filter(([c]) => o?.[c] > 0).map(([c]) => [c, o[c]]));
/* nei giorni di straordinario valgono solo entrata anticipata e uscita posticipata; serve lo script che le sa scrivere (scrive: 2) */
const vociPer = n => conMinuti(n) ? VOCI : leggi(n).puro && file?.scrive > 1 ? VOCI.filter(([c]) => c === 'pre' || c === 'dopo') : [], minutiPer = (n, o) => Object.fromEntries(vociPer(n).filter(([c]) => o?.[c] > 0).map(([c]) => [c, o[c]]));
const nomeFile = k => 'Presenze ' + k.slice(0, 4);
/* [minuti, che cosa]: ogni voce è una riga del file, niente è dedotto */
const vociExtra = k => { const o = minuti(k), l = []; if (o.rit) l.push([dura(o.rit, 1), 'ritardo']); if (o.post) l.push([dura(o.post, 1), 'entrata posticipata']); if (o.ant) l.push([dura(o.ant, 1), 'uscita anticipata']); if (o.pre) l.push(['ST ' + dura(o.pre, 1), 'entrata anticipata']); if (o.dopo) l.push(['ST ' + dura(o.dopo, 1), 'uscita posticipata']); return l };
const extra = k => vociExtra(k).map(([m, t]) => `${t} ${m}`).join(', ');
const segnoDi = k => { const o = minuti(k), p = o.pre || o.dopo, m = o.rit || o.post || o.ant; return p || m ? `<u class="pm ${o.rit ? 'rit' : p ? 'piu' : ''}" aria-hidden="true"></u>` : '' };
const righeExtra = k => { const o = minuti(k), l = VOCI.filter(([c]) => o[c]); return l.length ? `<ul class="minuti">${l.map(([c, t]) => `<li><span>${t}</span><b>${dura(o[c])}</b></li>`).join('')}</ul>` : '' };
const delFile = k => file?.giorni?.[k] || '', diverso = k => delFile(k) && norma(delFile(k)) !== norma(turno(k));

/* ---------- colori scelti per i turni ---------- */
const PALETTE = [['Rosso', 'fee0dd', 'fdc4bf', 'ffa098', 'fd736d', 'e24947', 'ac3031', '751f1f'], ['Arancio', 'fde2d0', 'fdc7a4', 'fea668', 'f3821d', 'c9690c', '974c00', '663203'], ['Giallo', 'f5e7c3', 'ebd28f', 'deba50', 'c89f07', 'a48203', '796006', '524003'], ['Lime', 'e2eec9', 'cade9c', 'b0cb67', '93b415', '789301', '586d03', '3a4900'], ['Verde', 'd1f2d7', 'aae5b5', '7cd591', '3fc168', '03a14a', '057836', '015122'], ['Turchese', 'c3f3ee', '8be8df', '32d8cd', '18bdb3', '0c9a92', '0d726c', '054d49'], ['Azzurro', 'd0edfd', 'a3defd', '60cbff', '07b3f0', '0392c4', '076c92', '034964'], ['Blu', 'dee8fd', 'c0d4fe', '9fbdfe', '79a1fd', '4c7df7', '355bbd', '223d81'], ['Viola', 'ebe3fe', 'dbcafe', 'c9acff', 'b688fe', '9964e5', '7347af', '4d2f77'], ['Rosa', 'ffddec', 'ffbfdc', 'fc9ac9', 'f072b3', 'd44996', 'a13170', '6e204b'], ['Grigio', 'eeeeee', 'd7d7d7', 'bebebe', '9e9e9e', '7a7a7a', '555555', '2e2e2e']];
const PARTENZA = { Mattino: ['#fac775', '#412402'], Pomeriggio: ['#f5c4b3', '#4a1b0c'], Notte: ['#cecbf6', '#26215c'], Riposo: ['#9fe1cb', '#04342c'] }, DB_COLORI = 'impostazioni/palette';
const colori = () => { const o = {}, d = note[DB_COLORI] || {}; for (const b of BASI) if (/^#[0-9a-f]{6}$/i.test(d[b])) o[b] = d[b].toLowerCase(); return o };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), luce = c => { const [r, g, b] = c.map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b };
const contrasto = (a, b) => { const x = luce(a), y = luce(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };
/* testo dello stesso tono del colore, scuro o chiaro, sempre leggibile */
function inchiostro(h) { const c = rgb(h), verso = contrasto(c, [0, 0, 0]) >= contrasto(c, [255, 255, 255]) ? 0 : 255; let t; for (let q = .72; ; q += .07) { t = c.map(x => Math.round(x + (verso - x) * Math.min(q, 1))); if (q >= 1 || contrasto(c, t) >= 7) break } return '#' + t.map(x => x.toString(16).padStart(2, '0')).join('') }
const tinta = b => { const h = colori()[b]; return h ? [h, inchiostro(h)] : PARTENZA[b] };
function tingi() { let e = $('tinte'); if (!e) { e = document.createElement('style'); e.id = 'tinte'; document.head.append(e) } e.textContent = Object.entries(colori()).map(([b, h]) => `.${PARTENZA[b] ? b[0] : 't-' + b}{--c:${h};--k:${inchiostro(h)}}`).join('') }
let attesaC = 0, tipoC = 'Mattino';
function colora(b, h) {
  const d = { ...colori() }; if (b) { if (h && h !== PARTENZA[b]?.[0]) d[b] = h; else delete d[b] } else for (const k in d) delete d[k];
  note[DB_COLORI] = d; L.set('note', note); tingi(); disegna(); clearTimeout(attesaC);
  attesaC = setTimeout(async () => { try { await Ponte.chiama('db_set', { path: DB_COLORI, data: d }); coloriAlWidget() } catch (x) { avvisa('Colore salvato solo su questo dispositivo. ' + Ponte.perche(x)) } finally { attesaC = 0 } }, 700);
}
/* Il widget legge solo il calendario: i colori gli arrivano nel titolo di un evento del 1° gennaio 2000, nell'ordine di BASI, "-" dove vale quello di partenza. */
const GIORNO_COLORI = '2000-01-01'; let codaC = Promise.resolve();
const coloriAlWidget = () => codaC = codaC.then(async () => {
  const r = await Ponte.chiama('list_events', { startTime: GIORNO_COLORI + 'T00:00:00', endTime: '2000-01-02T00:00:00', names: [] }), [e, ...altri] = (r.events || []).filter(x => /^Colori app: /.test(x.summary));
  const c = colori(), t = 'Colori app: ' + BASI.map(b => c[b]?.slice(1) || '-').join(' ');
  if (!e) { if (Object.keys(c).length) await Ponte.chiama('create_event', { summary: t, startTime: GIORNO_COLORI + 'T00:00:00' }) } else if (e.summary !== t) await Ponte.chiama('update_event', { eventId: e.id, summary: t });
  for (const x of altri) await Ponte.chiama('delete_event', { eventId: x.id });
}).catch(x => console.warn('colori del widget', x));
function foglioColori() {
  const qui = tinta(tipoC)?.[0] || '', y = $('dlg').scrollTop;
  $('dlg').innerHTML = `<div class="foglio"><div class="testa"><h2 id="dT" style="text-align:left">Colori dei turni</h2><button class="tondo" data-fa="chiudi" aria-label="Chiudi">${ic(I.x)}</button></div>
  <div class="scelte">${BASI.map(b => `<button class="${classe(b)}" data-fa="tipo" data-b="${b}" aria-pressed="${b === tipoC}">${b === 'Pomeriggio' ? 'Pome' : b}</button>`).join('')}</div>
  <div class="palette" role="group" aria-label="Colore di ${tipoC}">${PALETTE.map(([n, ...l]) => l.map((h, i) => `<button data-fa="colore" data-h="#${h}" style="background:#${h};color:${inchiostro('#' + h)}" aria-label="${n}, tono ${i + 1} di 7" aria-pressed="${qui === '#' + h}">${qui === '#' + h ? ic('M5 12.5l4.5 4.5L19 7.5') : ''}</button>`).join('')).join('')}</div>
  <label class="altro" for="libero">Un altro colore<input type="color" id="libero" value="${qui || '#dededf'}"></label>
  <div class="fine"><button data-fa="partenza">Colori di partenza</button><button class="main" data-fa="chiudi">Fatto</button></div></div>`;
  $('dlg').scrollTop = y;
}
function metti(k, e) { const m = C.mesi[k.slice(0, 7)] ||= {}; if (e) m[k] = e; else delete m[k] }

/* ---------- lettura ---------- */
const NOMI = [...BASI, 'Mattina', 'Fermata', ...['mattino', 'pomeriggio', 'notte', 'giornata', 'fermata'].flatMap(x => ['Straord. ' + x, x + ' + straord.', x + ' + chiamata', x + ' + straord. + chiamata'])].map(x => x.toLowerCase());
async function leggiMesi(a, b) {
  const da = mese1(a), fin = meseFine(b), w = scrive, r = await Ponte.chiama('list_events', { startTime: da + 'T00:00:00', endTime: piu(fin, 1) + 'T00:00:00', names: NOMI });
  if (w !== scrive || scrive % 2) return; /* nel frattempo l'app ha scritto: questa risposta è vecchia */
  for (let m = da; m <= fin; m = mesePiu(m, 1)) { C.mesi[m.slice(0, 7)] = {}; C.letto[m.slice(0, 7)] = Date.now() }
  for (const e of r.events || []) {
    const s = e.start?.date || (e.start?.dateTime && key(new Date(e.start.dateTime))); if (!s) continue;
    const n = e.start.date ? Math.max(1, Math.round((dt(e.end?.date || piu(s, 1)) - dt(s)) / 864e5)) : 1;
    for (let i = 0; i < Math.min(n, 60); i++) { const k = piu(s, i); if (k < da || k > fin) continue; const c = evento(k); if (!c || e.description && !c.m) metti(k, { id: e.id, n: e.summary || 'Turno', m: !!e.description, ...(n > 1 || e.locked ? { b: 1 } : {}) }) }
  }
}
let gira = null, girando = false;
/* Lo script su Google si aggiorna da solo quando l'app ne conosce uno più nuovo; se non riesce, l'app riprova più tardi e intanto usa quello che c'è. */
const SCRIPT = 2; let riprovaS = 0;
async function scriptNuovo() {
  const id = L.get('letto'), s = L.get('script'); if (!id || s?.id === id && s.v >= SCRIPT || Date.now() < riprovaS) return;
  riprovaS = Date.now() + 600000; try { const { v } = await Ponte.chiama('aggiorna', { v: SCRIPT }); L.set('script', { id, v }) } catch (e) { console.warn(e) }
}
/* chiede allo script se il file Presenze è stato salvato di nuovo; se sì, i giorni cambiati sono già nel calendario */
async function leggiFile() {
  if (S.vecchio) return false;
  let r; try { r = await Ponte.chiama('file', { rev: file?.rev }) } catch (e) { if (e.code === 'bad_request') { S.vecchio = true; return false } throw e }
  if (r.uguale) { Object.assign(file, r); return false }
  const era = file; file = r; const scritti = Object.keys(era?.attesa || {}).filter(k => !r.attesa?.[k]), persi = (r.scartati || []).filter(x => scritti.includes(x.g) && !era.scartati?.some(y => y.g === x.g && y.q === x.q));
  const nuove = r.novita.filter(n => n.q > (era?.novita?.[0]?.q || 0) || !era?.novita?.some(x => x.g === n.g && x.q === n.q));
  if (era) for (const n of [...nuove].reverse()) { const e = evento(n.g); if (e) n.a ? metti(n.g, { ...e, n: n.a }) : metti(n.g, null); else if (n.a) metti(n.g, { id: '', n: n.a, m: true }) }
  if (era && nuove.length) avvisa(nuove.length === 1 ? `Dal file: ${fmt(nuove[0].g, { weekday: 'short', day: 'numeric', month: 'short' })}, ${voce(nuove[0].a).toLowerCase()}` : `Dal file: ${nuove.length} giorni aggiornati`);
  if (persi.length) avvisa(`${cap(fmt(persi[0].g, { day: 'numeric', month: 'long' }))}: nel frattempo era cambiato nel file, quindi vale il file.`);
  else if (scritti.length) avvisa(scritti.length === 1 ? `Scritto in ${nomeFile(scritti[0])}` : `${scritti.length} giorni scritti nel file`);
  return true;
}
/* Straordinari e chiamate scritti nel file valgono sempre: passano nel calendario senza chiedere. Lo stesso per i giorni che ormai coincidono. */
async function straordinari() {
  for (const [k, x] of Object.entries(file?.diff || {})) {
    const p = leggi(x.file); if (!p.st && !p.ch && norma(turno(k)) !== norma(x.file)) continue;
    if (!(C.letto[k.slice(0, 7)] > 0)) await leggiMesi(k, k);
    if (norma(turno(k)) !== norma(x.file)) { await scrivi(k, x.file, false); if (norma(turno(k)) !== norma(x.file)) continue }
    file = await Ponte.chiama('scegli', { giorno: k }); salva(); disegna();
  }
}
const daLeggere = () => { const a = +oggi().slice(0, 4), v = +S.giorno.slice(0, 4), o = []; for (const y of new Set([v, a, a + 1])) for (const q of ['01', '04', '07', '10']) { const m = `${y}-${q}-01`; if (!(C.letto[m.slice(0, 7)] > Date.now() - 432e5)) o.push(m) } return o };
async function aggiorna(tutto) {
  if (gira) return gira; if (!Ponte.collegata()) { S.errore = { code: 'scollegata' }; S.avvio = false; return disegna() }
  return gira = (async () => {
    try {
      await scriptNuovo(); const nuovo = await leggiFile(); if (nuovo) { salva(); disegna() }
      if (nuovo) for (const k in C.letto) C.letto[k] = 0;
      const t = oggi(), v = S.giorno;
      await leggiMesi(t.slice(8) < '08' ? mesePiu(t, -1) : t, mesePiu(t, 1)); if (Math.abs(dt(v) - dt(t)) > 25 * 864e5) await leggiMesi(v, v);
      fresco = Date.now(); S.errore = null; S.avvio = false; salva(); disegna(); await straordinari();
      if (tutto || nuovo || !Object.keys(note).length) Ponte.chiama('db_all').then(d => { if (attesaC) d[DB_COLORI] = note[DB_COLORI]; note = d; L.set('note', d); tingi(); disegna(); if (tutto) coloriAlWidget() }).catch(() => { });
      for (const m of daLeggere()) { await leggiMesi(m, mesePiu(m, 2)); salva(); disegna() }
      if (file?.mancano) setTimeout(controlla, 1500);
    } catch (e) { S.errore = e; S.avvio = false; disegna() } finally { gira = null }
  })();
}
/* ad app aperta: il file ogni 8 secondi, ogni 3 appena la usi o mentre c'è qualcosa da scrivere; il calendario ogni minuto */
let ultimo = 0, passo = 0, usata = Date.now(), giro = Date.now();
const ogniQuanto = () => Date.now() - usata < 120000 || Object.keys(file?.attesa || {}).length && !Object.keys(file.attesaPerche || {}).length ? 3000 : 8000;
async function controlla() {
  if (document.visibilityState !== 'visible' || !Ponte.collegata() || gira || scrive % 2) return;
  if (Date.now() - fresco > 60000 || S.errore || S.vecchio) return Date.now() - ultimo > 20000 ? (ultimo = Date.now(), aggiorna()) : null;
  if (passo) return; passo = 1;
  try { if (await leggiFile()) { salva(); disegna(); fresco = 0; ultimo = 0; if (!gira) aggiorna() } else { S.errore = null; pallino() } } catch (e) { S.errore = e; disegna() } finally { passo = 0 }
}
setInterval(() => { if (Date.now() - giro >= ogniQuanto()) { giro = Date.now(); controlla() } }, 1000); addEventListener('pointerdown', () => { usata = Date.now() }, { passive: true }); for (const [o, e] of [[document, 'visibilitychange'], [window, 'focus'], [window, 'online']]) o.addEventListener(e, () => { usata = giro = Date.now(); if (S.di !== oggi()) disegna(); fresco = Math.min(fresco, Date.now() - 45000); controlla() });
setInterval(() => { if (S.di !== oggi()) disegna() }, 30000);

/* ---------- scrittura ---------- */
let coda = Promise.resolve();
function scrivi(k, n, annulla = true) {
  const e = evento(k), prima = e?.n || ''; if (norma(prima) === norma(n)) return coda;
  if (e?.b) { avvisa('Questo evento dura più giorni o si ripete: modificalo in Google Calendar.'); return coda }
  metti(k, n ? { ...(e || { id: '', m: true }), n } : null); disegna();
  return coda = coda.then(async () => {
    scrive++; let id = e?.id;
    try {
      if (e && !id) { scrive++; await leggiMesi(k, k); scrive++; id = evento(k)?.id }
      if (!n) { if (id) await Ponte.chiama('delete_event', { eventId: id }) }
      else if (id) { await Ponte.chiama('update_event', { eventId: id, summary: n }); metti(k, { ...e, id, n }) }
      else metti(k, { id: (await Ponte.chiama('create_event', { summary: n, startTime: k + 'T00:00:00' })).id, n, m: true });
      if (annulla !== null) avvisa(n ? `${cap(fmt(k, { weekday: 'short', day: 'numeric', month: 'short' }))}: ${voce(n).toLowerCase()}` : 'Turno tolto', annulla ? () => scrivi(k, prima, false) : null);
    } catch (x) { metti(k, e); avvisa('Non salvato. ' + Ponte.perche(x)) } finally { scrive++; salva(); disegna() }
  });
}
/* Turno e minuti nel calendario e nel file. l: [{ g, n, st, min }] */
const comEra = k => { const o = minuti(k); return { g: k, n: turno(k), ...(o.st ? { st: o.st } : {}), min: soloVoci(o), ...mensaDi(k) } };
function registra(l, annulla = true) {
  const era = l.map(x => comEra(x.g)), dove = l.filter(x => nelFile(x.g)); for (const x of l) scrivi(x.g, x.n, null);
  return coda = coda.then(async () => {
    const ok = l.filter(x => norma(turno(x.g)) === norma(x.n)), f = ok.filter(x => dove.includes(x)); if (!ok.length) return;
    const testoOk = l.length === 1 ? `${cap(fmt(l[0].g, { weekday: 'short', day: 'numeric', month: 'short' }))}: ${voce(l[0].n).toLowerCase()}` : `${ok.length} giorni salvati${ok.length < l.length ? `, ${l.length - ok.length} no` : ''}`, indietro = annulla && era.every(x => x.n) ? () => registra(era, false) : null;
    if (!f.length) return avvisa(testoOk, indietro);
    try {
      const r = await Ponte.chiama('nel_file', { giorni: f }); file.attesa = r.attesa; file.attesaPerche = r.attesaPerche; salva(); disegna(); setTimeout(controlla, 400);
      avvisa(testoOk + (Object.keys(r.attesa || {}).length ? '. Lo scrivo nel file…' : ''), indietro);
    } catch (x) { avvisa('Salvato nel calendario ma non nel file. ' + Ponte.perche(x)) }
  });
}
async function scriviNota(k, t) {
  const e = evento(k); if (!e?.id) return; const p = 'extra/' + e.id, era = note[p]; if ((era?.note || '') === t) return;
  if (t) note[p] = { note: t }; else delete note[p]; L.set('note', note); disegna();
  try { await Ponte.chiama(t ? 'db_set' : 'db_del', { path: p, data: { note: t } }) } catch (x) { if (era) note[p] = era; else delete note[p]; L.set('note', note); disegna(); avvisa('Nota non salvata. ' + Ponte.perche(x)) }
}

/* ---------- disegno ---------- */
const ic = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const I = { oggi: 'M4 6.5h16M4 12h16M4 17.5h10', mese: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4', anno: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', file: 'M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7zM14 3v4h4M9 12h6M9 16h6', gira: 'M20 12a8 8 0 1 1-2.4-5.7M20 4v4.5h-4.5', tinte: 'M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.6-2.2-.5-1.6.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10zM7.5 11.5h.01M10.5 7.5h.01M15 7.8h.01', sx: 'M15 5l-7 7 7 7', dx: 'M9 5l7 7-7 7', x: 'M6 6l12 12M18 6L6 18', su: 'M12 15V4M8 7.5L12 3.5l4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7' };
/* domeniche e festivi nazionali: contorno rosso, nei festivi anche il numero; il nome della festa si legge aprendo il giorno */
const FISSE = { '01-01': 'Capodanno', '01-06': 'Epifania', '04-25': 'Liberazione', '05-01': 'Festa del lavoro', '06-02': 'Festa della Repubblica', '08-15': 'Ferragosto', '11-01': 'Ognissanti', '12-08': 'Immacolata', '12-25': 'Natale', '12-26': 'Santo Stefano' };
const pasqua = a => { const g = a % 19, c = a / 100 | 0, h = (c - (c >> 2) - ((8 * c + 13) / 25 | 0) + 19 * g + 15) % 30, i = h - (h / 28 | 0) * (1 - (29 / (h + 1) | 0) * ((21 - g) / 11 | 0)), l = i - (a + (a >> 2) + i + 2 - c + (c >> 2)) % 7, m = 3 + ((l + 40) / 44 | 0); return `${a}-${pad(m)}-${pad(l + 28 - 31 * (m >> 2))}` };
const festa = k => { const a = +k.slice(0, 4), p = pasqua(a); return FISSE[k.slice(5)] || (k === p ? 'Pasqua' : k === piu(p, 1) ? 'Lunedì dell’Angelo' : a >= 2026 && k.endsWith('-10-04') ? 'San Francesco' : '') };
/* sc: colore di turno su cui il rosso non si leggerebbe */
const rosso = k => { const f = festa(k); if (!f && dt(k).getDay()) return ''; const c = tinta(leggi(turno(k)).base)?.[0]; return `ro ${f ? 'fe' : ''} ${c && contrasto(rgb(c), [179, 0, 12]) < 2 ? 'sc' : ''}` };
const cella = (k, o = {}) => { const n = turno(k), p = leggi(n), spento = S.filtro && o.filtra && !passa(k); return `<button class="g ${rosso(k)} ${classe(n)} ${k === oggi() ? 'oggi' : ''} ${o.fuori ? 'fuori' : ''} ${spento ? 'spento' : ''}" data-fa="giorno" data-k="${k}" aria-label="${esc(cap(fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })))}${festa(k) ? ', ' + festa(k) : ''}: ${esc(voce(n))}${extra(k) ? ', ' + extra(k) : ''}${nota(k) ? ', con nota' : ''}"><span>${+k.slice(8)}</span><b>${n ? lettera(n) : '&nbsp;'}</b>${p.st ? ST : '<span class="vst"></span>'}${nota(k) ? '<span class="nota"></span>' : ''}${segnoDi(k)}</button>` };
/* turno dello straordinario di quel giorno; quando sta accanto a un turno ordinario lo dice il file */
const stDi = k => { const p = leggi(turno(k)); return !p.st ? '' : p.puro ? p.base : ({ M: 'Mattino', P: 'Pomeriggio', N: 'Notte', G: 'Giornata' })[minuti(k).st?.[0]] || p.base };
/* un giorno passa il filtro: 'Mattino' solo ordinari, 'ST:Mattino' solo straordinari, 'ST' tutti gli straordinari */
const conta1 = (k, f) => { const p = leggi(turno(k)); return f === 'ST' ? p.st : f === 'NOTE' ? !!nota(k) : f.startsWith('ST:') ? stDi(k) === f.slice(3) : p.base === f && !p.puro };
const passa = k => conta1(k, S.filtro);
const testate = a => giorni(a, piu(a, 6)).map(k => `<i>${fmt(k, { weekday: 'short' })}</i>`).join('');
const prossimo = (f, n = 400) => { for (let i = 1; i < n; i++) { const k = piu(oggi(), i); if (f(k)) return k } return '' };
const fra = k => { const d = dist(k); return d === 0 ? 'oggi' : d === 1 ? 'domani' : d === 2 ? 'dopodomani' : `fra ${d} giorni` };
const statoFile = () => S.vecchio ? 'File Presenze non ancora collegato' : !file ? 'Leggo il file Presenze…' : file.manca ? 'File Presenze non trovato' : file.mancano ? `Carico i turni dal file, ne mancano ${file.mancano}` : `File salvato ${quando(file.salvato)}`;
function avvisi() {
  const d = Object.keys(file?.diff || {}).length, a = Object.keys(file?.attesa || {}), fermo = a.length && Object.values(file.attesaPerche || {});
  return S.errore ? `<div class="avviso" role="status"><p>${esc(Ponte.perche(S.errore))}</p><button data-fa="riprova">Riprova</button></div>` : S.vecchio ? '<div class="avviso"><p><b>Manca un passo dal Mac.</b> Aggiorna lo script su Google e l’app seguirà il file Presenze a ogni salvataggio.</p><a href="collega.html"><button tabindex="-1">Guida</button></a></div>' : d ? `<div class="avviso"><p>${d === 1 ? 'In un giorno' : `In ${d} giorni`} il file e il calendario non coincidono.</p><button data-fa="vista" data-v="file">Scegli</button></div>` : fermo?.length ? `<div class="avviso"><p>${a.length === 1 ? 'Una modifica' : a.length + ' modifiche'} da scrivere nel file. ${fermo.includes('aperto') ? 'Aspetto che tu lo chiuda in Excel.' : 'Non ci sono ancora riuscito.'}</p><button data-fa="vista" data-v="file">Vedi</button></div>` : '';
}
function daScrivere() {
  const a = Object.entries(file?.attesa || {}).sort(), y = file?.attesaPerche || {}; if (!a.length) return '';
  const detto = Object.entries(y).map(([k, t]) => t === 'aperto' ? `Presenze ${k} è aperto in Excel, o è stato chiuso da meno di mezzo minuto. Scrivo appena posso.` : `Presenze ${k}: ${t}. Riprovo entro cinque minuti.`);
  return `<section class="card"><h2>Da scrivere nel file</h2><p class="soft">${esc(detto.join(' ') || 'Ci vuole qualche secondo.')}</p><ul class="lista">${a.map(([k, x]) => `<li><div><span class="q ${classe(x.n || delFile(k))}">${lettera(x.n || delFile(k))}</span><span class="t"><b>${cap(fmt(k, { weekday: 'short', day: 'numeric', month: 'long' }))}: ${testo(x.n || delFile(k))}</b><span>${[...VOCI.filter(([c]) => x.min?.[c]).map(([c, t]) => `${t} ${dura(x.min[c], 1)}`), ...(x.mensa !== undefined && x.mensa === !!file.orari?.[k]?.mno ? [x.mensa ? 'Mensa rimessa' : 'Mensa tolta'] : []), ...(x.ex !== undefined && x.ex !== (file.orari?.[k]?.ex || 0) ? [`Mensa extra ${euro(x.ex) || 0} €`] : [])].join(', ')}</span></span></div></li>`).join('')}</ul>${detto.length ? `<button data-fa="forza" style="margin-top:12px">${Object.values(y).includes('aperto') ? 'Excel è chiuso, scrivi adesso' : 'Riprova adesso'}</button>` : ''}</section>`;
}
const testa = (t, s, b = '') => `<header class="testa"><div><h1>${t}</h1><p id="stato">${s}</p></div>${b}</header>`;
/* prossimo riposo, notte, weekend libero e ferie */
function inArrivo() {
  const lib = k => LIBERO.test(leggi(turno(k)).base), date = (a, b) => a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8)}–${fmt(b, { day: 'numeric', month: 'long' })}` : `${fmt(a, { day: 'numeric', month: 'short' })} – ${fmt(b, { day: 'numeric', month: 'short' })}`, e = b => prossimo(k => leggi(turno(k)).base === b);
  const l = [['Prossimo riposo', e('Riposo')], ['Prossima notte', e('Notte')], ['Prossimo weekend libero', prossimo(k => dt(k).getDay() === 6 && lib(k) && lib(piu(k, 1)))], ['Prossime ferie', e('Ferie')]].filter(x => x[1]);
  return l.length ? `<section class="card"><h2>In arrivo</h2><ul class="lista">${l.map(([a, k]) => `<li><button data-fa="vai" data-k="${k}"><span class="q ${classe(turno(k))}">${lettera(turno(k))}</span><span class="t"><b>${a}</b><span>${a.includes('weekend') ? date(k, piu(k, 1)) : cap(fmt(k, { weekday: 'long', day: 'numeric', month: 'long' }))}</span></span><span class="soft">${fra(k)}</span></button></li>`).join('')}</ul></section>` : '';
}
const V = {
  mese() {
    const g = S.giorno, a = mese1(g), b = meseFine(g), da = lunedi(a), fin = piu(lunedi(b), 6), t = oggi(), c = conti(giorni(a, b)), qui = g.slice(0, 7) === t.slice(0, 7);
    return testa(cap(fmt(a, { month: 'long' })), a.slice(0, 4), `${qui ? '' : '<button data-fa="questo">Oggi</button>'}<button class="tondo" data-fa="mese" data-n="-1" aria-label="Mese precedente">${ic(I.sx)}</button><button class="tondo" data-fa="mese" data-n="1" aria-label="Mese successivo">${ic(I.dx)}</button><button class="tondo" data-fa="immagine" aria-label="Condividi il mese">${ic(I.su)}</button>`) + `<div class="pila">${avvisi()}<div class="due largo"><section class="card" id="mese"><div class="sett">${testate(da)}</div><div class="sett gg">${giorni(da, fin).map(k => cella(k, { fuori: k < a || k > b, filtra: 1 })).join('')}</div></section>
    <div class="pila">${tasselli(c)}<p class="soft" style="font-size:15px">Tocca un conteggio per vedere solo quei giorni. Sopra i turni ordinari, sotto gli straordinari (ST).</p></div></div></div>`;
  },
  anno() {
    const y = S.giorno.slice(0, 4), t = oggi(), tutti = giorni(y + '-01-01', y + '-12-31'), c = conti(tutti);
    let we = 0, lib = k => LIBERO.test(leggi(turno(k)).base); tutti.forEach(k => { if (dt(k).getDay() === 6 && lib(k) && lib(piu(k, 1))) we++ });
    return testa(y, c.tot ? `${c.tot} giorni con un turno` : 'Nessun turno in questo anno', `<button class="tondo" data-fa="anno" data-n="-1" aria-label="Anno precedente">${ic(I.sx)}</button><button class="tondo" data-fa="anno" data-n="1" aria-label="Anno successivo">${ic(I.dx)}</button>`) + `<div class="pila">${avvisi()}<div class="due largo"><section class="card anno">${Array.from({ length: 12 }, (_, i) => { const a = `${y}-${pad(i + 1)}-01`, v = (dt(a).getDay() + 6) % 7; return `<button data-fa="apri" data-k="${a}" class="${a.slice(0, 7) === t.slice(0, 7) ? 'ora' : ''}" aria-label="Apri ${fmt(a, { month: 'long' })}"><strong>${cap(fmt(a, { month: 'long' }))}</strong><span class="mini">${'<i class="x"></i>'.repeat(v)}${giorni(a, meseFine(a)).map(k => `<i class="${classe(turno(k))} ${k === t ? 'oggi' : ''} ${S.filtro && !passa(k) ? 'spento' : ''}"></i>`).join('')}</span></button>` }).join('')}</section>
    <div class="pila">${tasselli(c)}${y === t.slice(0, 4) ? inArrivo() : ''}<section class="card"><ul class="lista"><li><div><span class="t"><b>Weekend liberi</b><span>Sabato e domenica entrambi a riposo, ferie o permesso</span></span><b>${we}</b></div></li></ul></section></div></div></div>`;
  },
  file() {
    const d = Object.entries(file?.diff || {}), nov = file?.novita || [], vuoti = (file?.vuoti || []).map(m => fmt(m + '-01', { month: 'long', year: 'numeric' }));
    const giu = S.vecchio ? 'Per leggere il file Presenze l’app ha bisogno dello script nuovo. Si fa una volta sola dal Mac, in circa cinque minuti.' : !file ? 'Sto leggendo il file.' : file.manca ? 'Non trovo il file Presenze sul tuo Google Drive. Salvalo una volta e aspetta che Drive finisca di caricarlo.' : `Salvi il file Presenze sul Mac e l’app aperta si aggiorna da sola in pochi secondi, appena Drive lo ha caricato.${file.auto ? ' Ad app chiusa il calendario si aggiorna in un paio di minuti.' : ''}${file.scrive ? ' Le modifiche fatte nell’app vengono scritte nel file dell’anno giusto. Prima di ogni scrittura ne metto una copia nella cartella “Copie Presenze (app turni)” del tuo Drive.' : ''}`;
    return testa('File Presenze', esc(statoFile()), '') + `<div class="pila">${S.errore || S.vecchio ? avvisi() : ''}<div class="due"><div class="pila">
    ${daScrivere()}${d.length ? `<section class="card"><h2>Quale turno vale?</h2><p class="soft">In questi giorni il file e il calendario non coincidono.</p><ul class="lista">${d.map(([k, x]) => `<li><div style="flex-wrap:wrap"><span class="t" style="flex-basis:100%"><b>${cap(fmt(k, { weekday: 'long', day: 'numeric', month: 'long' }))}</b></span><button class="${classe(x.file)}" style="flex:1" data-fa="scegli" data-k="${k}" data-u="file">File: ${testo(x.file)}</button><button class="${classe(x.cal)}" style="flex:1" data-fa="scegli" data-k="${k}" data-u="cal">Calendario: ${testo(x.cal)}</button></div></li>`).join('')}</ul></section>` : ''}
    <section class="card"><h2>Modifiche nel file</h2>${nov.length ? novita(nov) : '<p class="soft">Quando cambi un turno nel file e lo salvi, lo trovi qui con il turno di prima.</p>'}</section></div>
    <div class="pila"><section class="card"><h2>Come si aggiorna</h2><p>${giu}</p>${orariStato()}${vuoti.length ? `<p class="soft" style="margin-top:10px">Mesi con soli riposi, quindi considerati non ancora compilati: ${esc(vuoti.join(', '))}.</p>` : ''}</section>
    <section class="card"><ul class="lista"><li><button data-fa="colori"><span class="t"><b>Colori dei turni</b><span>Scegli un colore per ogni turno</span></span>${ic(I.dx)}</button></li></ul></section>
    <section class="card"><h2>Collegamento</h2><ul class="lista"><li><button data-fa="copia"><span class="t"><b>Copia il link dell’app</b><span>Serve per aprirla su un altro dispositivo. Non condividerlo.</span></span></button></li><li><button data-fa="cambia"><span class="t"><b>Cambia collegamento</b><span>Incolla un nuovo link o l’URL dello script</span></span></button></li><li><button data-fa="guida"><span class="t"><b>Apri la guida</b><span>Per aggiornare lo script dal Mac</span></span></button></li></ul></section></div></div></div>`;
  }
};
const orariStato = () => { const t = !file || file.manca || S.vecchio ? '' : !file.orari ? 'Per vedere anche ritardi, entrate e uscite serve lo script nuovo. Tocca “Apri la guida” qui sotto e segui i passi dal Mac.' : file.orariErrore ? `Non riesco a leggere ritardi, entrate e uscite dal file: ${file.orariErrore}` : 'Ritardi, entrate e uscite anticipate o posticipate arrivano dallo stesso file.'; return t && `<p class="soft" style="margin-top:10px">${esc(t)}</p>` };
const novita = l => `<ul class="lista">${l.map(n => `<li><div><span class="q ${classe(n.a)}">${lettera(n.a)}</span><span class="t"><b>${cap(fmt(n.g, { weekday: 'short', day: 'numeric', month: 'long' }))}: ${n.a ? testo(n.a) : 'tolto'}</b><span>Prima ${esc(voce(n.da).toLowerCase())}, salvato ${quando(n.q)}</span></span>${norma(turno(n.g)) === norma(n.a) ? `<button class="piano" data-fa="disfa" data-k="${n.g}" data-n="${esc(n.da)}">Annulla</button>` : ''}</div></li>`).join('')}</ul>`;
function conti(l) { const o = { tot: 0, st: 0, note: 0, b: {}, s: {} }; for (const k of l) { const p = leggi(turno(k)); if (!p.base) continue; o.tot++; if (!p.puro) o.b[p.base] = (o.b[p.base] || 0) + 1; if (p.st) { const s = stDi(k); o.st++; o.s[s] = (o.s[s] || 0) + 1 } if (nota(k)) o.note++ } return o }
const tasselli = c => { const altri = Object.entries(c.b).filter(([b]) => !['Mattino', 'Pomeriggio', 'Notte', 'Riposo'].includes(b)), f = (x, h, k) => `<button class="${k}" data-fa="filtro" data-f="${esc(x)}" aria-pressed="${S.filtro === x}">${h}</button>`;
  return `<div class="conta">${[['Mattino', 'Mattine'], ['Pomeriggio', 'Pome'], ['Notte', 'Notti'], ['Riposo', 'Riposi']].map(([b, t]) => `<div>${f(b, `<b>${c.b[b] || 0}</b>${t}`, classe(b))}${c.st && b !== 'Riposo' ? f('ST:' + b, `<b>${c.s[b] || 0}</b><span class="st">ST</span>`, classe(b) + ' sotto-st') : ''}</div>`).join('')}</div>${altri.length || c.st || c.note ? `<div class="chips">${c.st ? f('ST', `Straordinari <b>${c.st}</b>`, 'chip') : ''}${altri.map(([b, n]) => f(b, `${esc(({ Permesso: 'Permessi', Giornata: 'Giornate', Fermata: 'Fermate' })[b] || b)} <b>${n}</b>`, 'chip')).join('')}${['Giornata', 'Fermata'].filter(b => c.s[b]).map(b => f('ST:' + b, `ST ${b.toLowerCase()} <b>${c.s[b]}</b>`, 'chip')).join('')}${c.note ? f('NOTE', `Con nota <b>${c.note}</b>`, 'chip') : ''}</div>` : ''}` };
/* ---------- agenda: calendario a colori in alto, giorni da scorrere sotto; il giorno si sceglie solo toccandolo ---------- */
const CORTI = { Mattino: 'Matt', Pomeriggio: 'Pome', Notte: 'Notte', Riposo: 'Rip', Ferie: 'Ferie', Permesso: 'Perm', Malattia: 'Mal', Giornata: 'Giorn', Fermata: 'Ferm' };
const PLUR = { Mattino: ['mattina', 'mattine'], Pomeriggio: ['pomeriggio', 'pomeriggi'], Notte: ['notte', 'notti'], Riposo: ['riposo', 'riposi'], Ferie: ['giorno di ferie', 'giorni di ferie'], Permesso: ['permesso', 'permessi'], Malattia: ['giorno di malattia', 'giorni di malattia'], Giornata: ['giornata', 'giornate'], Fermata: ['fermata', 'fermate'] };
const quanti = (n, b) => `${n} ${(PLUR[b] || [b.toLowerCase(), b.toLowerCase()])[n === 1 ? 0 : 1]}`;
const AG = (() => {
  /* qui: il giorno scelto, cambia solo con un tocco. vedo: un giorno del mese o della settimana in vista */
  let qui = oggi(), vedo = qui, di = qui, sm = !!L.get('agenda')?.sm, giu = +L.get('agenda')?.giu || 0, filtro = '', penna = null, G = [], lista = [], righe = [], celle = {}, chiave = '', leggo = 0, fermo = 0, raf = 0;
  const cal = () => $('cal'), li = () => $('li'), largo = matchMedia('(min-width:820px)'), quieto = matchMedia('(prefers-reduced-motion:reduce)');
  const bozza = k => penna?.fatti.findLast(x => x.k === k)?.n ?? turno(k);
  const va = k => { if (!filtro) return true; return conta1(k, filtro) };
  const sett = () => sm && !largo.matches, pagina = k => sett() ? lunedi(k) : k.slice(0, 7);
  /* dal primo all'ultimo mese che contiene turni, e sempre il mese di oggi */
  function periodo() {
    const a = +oggi().slice(0, 4), m = Object.keys(C.mesi).filter(x => Math.abs(+x.slice(0, 4) - a) < 2 && Object.keys(C.mesi[x]).length).concat(oggi().slice(0, 7)).sort();
    return giorni(m[0] + '-01', meseFine(m.at(-1) + '-01'));
  }
  const cella = k => { const n = bozza(k), p = leggi(n); return `<button class="c ${rosso(k)} ${classe(n)} ${p.st ? 'const' : ''} ${va(k) ? '' : 'no'} ${k === oggi() ? 'og' : ''}" data-k="${k}" aria-label="${esc(cap(fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })))}${festa(k) ? ', ' + festa(k) : ''}: ${esc(voce(n))}${extra(k) ? ', ' + extra(k) : ''}${nota(k) ? ', con nota' : ''}"><b>${+k.slice(8)}</b><small>${p.base ? esc(CORTI[p.base] || p.base.slice(0, 5)) : '–'}</small>${nota(k) ? '<i></i>' : ''}${bozza(k) === turno(k) ? segnoDi(k) : ''}</button>` };
  const riga = k => { const n = turno(k), x = nota(k); return `<button class="gio ${rosso(k)} ${classe(n)}" data-k="${k}" tabindex="-1" aria-label="${esc(cap(fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })))}${festa(k) ? ', ' + festa(k) : ''}: ${esc(voce(n))}${extra(k) ? ', ' + extra(k) : ''}${x ? ', con nota' : ''}"><span class="r"><span class="d">${fmt(k, { weekday: 'short' })}<b>${+k.slice(8)}</b></span><b class="t">${n ? testo(n) : 'Nessun turno'}</b>${extra(k) ? `<small class="ex">${vociExtra(k).slice(0, 2).map(([m, t], i, l) => l.length > 1 ? `<span>${t} ${m}</span>` : `<b>${m}</b><span>${t}</span>`).join('')}</small>` : ''}${x ? '<i></i>' : ''}</span></button>` };
  function monta() {
    $('app').innerHTML = `<div class="ca"><header><h1 id="tit"></h1><button id="agO" data-ag="oggi">Oggi</button><button class="tondo" data-ag="prima" aria-label="Indietro">${ic(I.sx)}</button><button class="tondo" data-ag="dopo" aria-label="Avanti">${ic(I.dx)}</button><button class="tondo" id="agP" data-ag="penna"></button></header>
    <div class="nomi" aria-hidden="true">${giorni('2026-01-05', '2026-01-11').map(k => `<span>${fmt(k, { weekday: 'short' })}</span>`).join('')}</div><div id="cal"></div><div id="man"><button data-ag="abbassa" aria-label="Riduci l’elenco">${ic('M5 9l7 7 7-7')}</button><span></span><button data-ag="alza" aria-label="Ingrandisci l’elenco">${ic('M5 15l7-7 7 7')}</button></div></div>
    <div class="sotto"><div id="agA"></div><div id="conti" role="group" aria-label="Conteggi del mese, tocca per vedere solo quei giorni"></div><div id="li" tabindex="0" aria-label="Giorni"></div><section id="penna" hidden></section></div>`;
    chiave = ''; filtro = ''; vedo = qui; ascolta();
  }
  function calendario() {
    const p = [...new Set(G.map(pagina))]; celle = {};
    cal().innerHTML = p.map(x => { const g = sett() ? giorni(x, piu(x, 6)) : giorni(x + '-01', meseFine(x + '-01')); return `<div class="pg" data-p="${x}">${sett() ? '' : '<span></span>'.repeat((dt(g[0]).getDay() + 6) % 7)}${g.map(k => k < G[0] || k > G.at(-1) ? '<span></span>' : celle[k] = cella(k)).join('')}</div>` }).join('');
    allinea(); segna();
  }
  const pagine = () => [...cal().children], quale = () => pagine().findIndex(e => e.dataset.p === pagina(vedo));
  /* giu: quanto è abbassato l'elenco, da 0 (mese normale) a 1 (restano solo i conteggi); lo spazio va alle caselle del mese */
  const file7 = e => Math.ceil(e.childElementCount / 7);
  function spazio() { const m = $('app'), alto = m.clientHeight - parseFloat(getComputedStyle(m).paddingTop) - (m.querySelector('.ca').offsetHeight - cal().offsetHeight), so = m.querySelector('.sotto'); return alto - parseFloat(getComputedStyle(so).paddingBottom) - $('agA').offsetHeight - $('conti').offsetHeight }
  function allinea() {
    const p = quale(), c = cal(), P = pagine(); if (p < 0) return; const max = giu && !penna && !sett() && !largo.matches ? spazio() : 0;
    const alta = n => largo.matches ? 64 : max ? 44 + giu * Math.max(0, (max - 8) / n - 44) : 44;
    for (const e of P) { const a = alta(file7(e)); e.style.gridAutoRows = a + 'px'; e.classList.toggle('alto', a > 58) }
    c.style.height = file7(P[p]) * alta(file7(P[p])) + 8 + 'px'; c.scrollTo({ left: P[p].offsetLeft - P[0].offsetLeft, behavior: 'instant' });
  }
  const TESTA = 38, rigaDi = k => li().querySelector(`[data-k="${k}"]`), posto = k => lista.find(x => x >= k) || lista.at(-1);
  /* il primo giorno visibile nell'elenco: resta fermo quando l'elenco si ridisegna */
  function cima() { const l = li(), y = l.scrollTop + TESTA; for (const e of l.querySelectorAll('.gio')) if (e.offsetTop + e.offsetHeight > y) return [e.dataset.k, y - e.offsetTop]; return null }
  function elenco() {
    const era = cima(); lista = G.filter(va); righe = lista.map(riga); let m = '';
    li().innerHTML = lista.map((k, j) => (k.slice(0, 7) !== m ? (m = k.slice(0, 7), `<h2>${cap(fmt(k, { month: 'long', year: 'numeric' }))}</h2>`) : '') + righe[j]).join('');
    if (era) { const k = posto(era[0]); if (k) li().scrollTop = rigaDi(k).offsetTop - TESTA + (k === era[0] ? era[1] : 0) } else scorri(qui, true); segna();
  }
  function scorri(k, subito) { const e = rigaDi(posto(k)); if (!e) return; const y = Math.max(0, e.offsetTop - TESTA); li().scrollTo({ top: y, behavior: subito || quieto.matches || Math.abs(y - li().scrollTop) > 1000 ? 'instant' : 'smooth' }) }
  function guarda(k) { const p = pagina(vedo); vedo = S.giorno = k; if (pagina(k) !== p) allinea(); testata(); clearTimeout(leggo); leggo = setTimeout(() => S.vista === 'oggi' && leggiQui(), 900) }
  function scegli(k) { qui = k; segna(); guarda(k) }
  /* "Oggi" compare quando oggi non è il giorno scelto o non si vede */
  function bottone() { const e = !penna && li() && rigaDi(oggi()), y = li()?.scrollTop, corto = li()?.clientHeight < 60; $('agO').style.visibility = qui === oggi() && pagina(vedo) === pagina(oggi()) && (penna || !e || corto || e.offsetTop + 40 > y + TESTA && e.offsetTop + 30 < y + li().clientHeight) ? 'hidden' : '' }
  function segna() {
    for (const e of $('app').querySelectorAll('.qui')) { e.classList.remove('qui'); e.removeAttribute('aria-current') }
    for (const e of $('app').querySelectorAll(`[data-k="${qui}"]`)) { e.classList.add('qui'); e.setAttribute('aria-current', 'date') }
    bottone();
  }
  function testata() {
    $('tit').textContent = cap(fmt(vedo, { month: 'long' })) + (vedo.slice(0, 4) === oggi().slice(0, 4) ? '' : ' ’' + vedo.slice(2, 4));
    const c = conti(giorni(mese1(vedo), meseFine(vedo))), x = $('conti').scrollLeft, n = Object.keys(c.b).sort((a, b) => (BASI.indexOf(a) + 99) % 99 - (BASI.indexOf(b) + 99) % 99); if (filtro && filtro !== 'ST' && !c.b[filtro]) n.push(filtro);
    const f = (v, q, t, k) => `<button class="${k}" data-f="${esc(v)}" aria-pressed="${filtro === v}"><b>${q}</b>${esc(t)}</button>`;
    $('conti').innerHTML = n.map(b => f(b, c.b[b] || 0, quanti(c.b[b] || 0, b).replace(/^\d+ /, ''), classe(b))).join('') + (c.st || filtro === 'ST' ? f('ST', c.st, c.st === 1 ? 'straordinario' : 'straordinari', 'V') : ''); $('conti').scrollLeft = x;
    const h = penna ? '' : avvisi(); if ($('agA').innerHTML !== h && $('agA').dataset.h !== h) { $('agA').innerHTML = h; $('agA').dataset.h = h; if (giu) allinea() }
    bottone();
  }
  function tutto() { chiave = ''; aggiorna() }
  /* ridisegna solo ciò che è cambiato, così un aggiornamento non interrompe lo scorrimento */
  function aggiorna() {
    const t = oggi(); if (di !== t) { if (qui === di) qui = vedo = t; di = t; chiave = '' }
    G = periodo(); if (qui < G[0] || qui > G.at(-1)) qui = t; if (vedo < G[0] || vedo > G.at(-1)) vedo = t; const c = [G[0], G.at(-1), filtro, t, sett(), !!penna].join();
    if (c !== chiave) { chiave = c; calendario(); if (!penna) elenco(); testata(); return maniglia() }
    const l = G.filter(va); let tocca = false;
    for (const k of G) { const h = cella(k); if (h !== celle[k]) { celle[k] = h; cal().querySelector(`[data-k="${k}"]`).outerHTML = h; tocca = true } }
    if (!penna) { if (l.join() !== lista.join()) elenco(); else l.forEach((k, j) => { const h = riga(k); if (h !== righe[j]) { righe[j] = h; rigaDi(k).outerHTML = h; tocca = true } }) }
    if (tocca) segna(); testata();
  }
  const maniglia = () => { const [a, , b] = $('man').children; a.disabled = !sm && giu >= 1; b.disabled = sm };
  /* tre posizioni con le frecce, qualsiasi altezza trascinando */
  function posa(settimana, g) { const era = sm; sm = settimana; giu = settimana ? 0 : g; if (era !== sm) { chiave = ''; aggiorna() } else allinea(); maniglia(); bottone() }
  const ricorda = () => L.set('agenda', { sm, giu });
  function aPagina(n) {
    const e = pagine()[n]; if (!e) return; const g = [...e.querySelectorAll('[data-k]')].map(x => x.dataset.k); if (!g.length) return;
    if (filtro && !g.some(va)) { filtro = ''; chiave = ''; aggiorna() }
    const k = g.includes(qui) ? qui : g.includes(oggi()) ? oggi() : g[0]; guarda(k); if (!penna) scorri(g.find(x => x >= k && va(x)) || g.find(va) || k, true);
  }
  function mostra(k) { if (!penna && !va(k)) { filtro = ''; chiave = ''; aggiorna() } scegli(k); if (!penna) scorri(k) }

  /* più giorni insieme: si sceglie il turno, si toccano i giorni, si salva tutto alla fine */
  function pannello() {
    const n = penna ? new Set(penna.fatti.map(x => x.k)).size : 0; $('penna').hidden = !penna; $('conti').hidden = li().hidden = !!penna;
    $('agP').innerHTML = ic(penna ? I.x : 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4'); $('agP').setAttribute('aria-label', penna ? 'Esci senza salvare' : 'Inserisci più turni');
    $('penna').innerHTML = !penna ? '' : `<p class="soft">${n ? n === 1 ? '1 giorno da salvare.' : n + ' giorni da salvare.' : 'Scegli il turno, poi tocca i giorni sul calendario.'}</p><div class="scelte">${(penna.m === 's' ? BASI_ST : BASI).map(b => `<button class="${classe(b)}" data-pb="${b}" aria-pressed="${penna.b === b}">${b === 'Pomeriggio' ? 'Pome' : b}</button>`).join('')}</div>
    ${ORARI.test(penna.b) ? `<div class="modo">${(file?.scrive ? [['n', 'Normale'], ['s', 'Straordinario']] : [['n', 'Normale'], ['s', 'Straord.'], ['x', '+ ST'], ['c', '+ chiam.']]).map(([m, t]) => `<button data-pm="${m}" aria-pressed="${penna.m === m}">${t}</button>`).join('')}</div>` : ''}${file?.scrive && penna.m === 's' ? `<ul class="minuti campi"><li><label for="pst">Minuti di straordinario</label><span class="val"><input id="pst" inputmode="numeric" maxlength="3" value="${penna.st}"><i>min</i></span></li></ul>` : ''}
    <div class="fine"><button data-ag="indietro" ${n ? '' : 'disabled'}>Annulla ultimo</button><button class="main" data-ag="salva" ${n ? '' : 'disabled'}>Salva</button></div><p class="soft">${file?.scrive ? 'Vanno nel calendario e nel file Presenze.' : 'Vanno nel calendario, non nel file. Se poi cambi quei giorni nel file, vale il file.'}</p><button data-fa="colori">Colori dei turni</button>`;
  }
  function modo(p) { penna = p; filtro = ''; if (p) sm = false; pannello(); tutto(); if (!p) scorri(vedo, true) }
  const FAI = {
    abbassa: () => { posa(false, sm ? 0 : 1); ricorda() }, alza: () => { posa(!giu, 0); ricorda() },
    oggi: () => mostra(oggi()), prima: () => aPagina(quale() - 1), dopo: () => aPagina(quale() + 1),
    penna: () => { if (!penna) return modo({ b: 'Mattino', m: 'n', st: 480, fatti: [] }); const era = penna; modo(null); if (era.fatti.length) avvisa('Modifiche scartate', () => S.vista === 'oggi' && modo(era)) },
    indietro: () => { const x = penna.fatti.pop(); if (x) mostra(x.k); aggiorna(); pannello() },
    async salva() {
      if (file?.scrive) {
        const l = [...new Map(penna.fatti.map(x => [x.k, x]))].map(([, x]) => ({ g: x.k, n: x.n, ...(x.st ? { st: x.st } : {}), min: minutiPer(x.n, minuti(x.k)) })).filter(x => norma(turno(x.g)) !== norma(x.n) || x.st && x.st[1] !== minuti(x.g).st?.[1]);
        if (l.some(x => x.st && !(x.st[1] > 0 && x.st[1] <= 960))) return avvisa('Scrivi i minuti di straordinario, da 1 a 960.'); modo(null); return l.length ? (avvisa(l.length === 1 ? 'Salvo 1 giorno…' : `Salvo ${l.length} giorni…`), registra(l)) : avvisa('Nessun giorno da cambiare');
      }
      const l = [...new Map(penna.fatti.map(x => [x.k, x.n]))].filter(([k, n]) => norma(turno(k)) !== norma(n)).map(([k, n]) => [k, n, turno(k)]); modo(null); if (!l.length) return avvisa('Nessun giorno da cambiare');
      avvisa(l.length === 1 ? 'Salvo 1 giorno…' : `Salvo ${l.length} giorni…`); for (const [k, n] of l) scrivi(k, n, null); await coda;
      const ok = l.filter(([k, n]) => norma(turno(k)) === norma(n)), no = l.length - ok.length;
      avvisa(no ? `${ok.length} salvati, ${no} no. Riprova con quelli rimasti.` : ok.length === 1 ? '1 giorno salvato' : `${ok.length} giorni salvati`, ok.length ? () => ok.forEach(([k, , era]) => scrivi(k, era, null)) : null);
    }
  };
  function ascolta() {
    let tira = null; const c = cal(), l = li(), m = $('man');
    l.addEventListener('scroll', () => { raf ||= requestAnimationFrame(() => { raf = 0; if (l.isConnected && !penna) bottone() }) }, { passive: true });
    c.addEventListener('scroll', () => { clearTimeout(fermo); fermo = setTimeout(() => { if (!c.isConnected) return; const n = Math.round(c.scrollLeft / c.clientWidth); if (n !== quale()) aPagina(n) }, 110) }, { passive: true });
    c.addEventListener('transitionend', e => { if (e.target === c && c.isConnected) bottone() });
    c.onclick = e => { const k = e.target.closest('.c')?.dataset.k; if (!k) return; if (!penna) return k === qui && va(k) ? apri(k) : mostra(k); if (evento(k)?.b) return avvisa('Questo evento dura più giorni o si ripete: modificalo in Google Calendar.'); const n = componi(penna.b, penna.m); if (norma(bozza(k)) !== norma(n)) penna.fatti.push({ k, n, ...(penna.m === 's' ? { st: [LET[penna.b], +penna.st || 0] } : {}) }); scegli(k); aggiorna(); pannello() };
    l.onclick = e => { const k = e.target.closest('.gio')?.dataset.k; if (k) k === qui ? apri(k) : scegli(k) };
    l.onkeydown = e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const k = d > 0 ? lista.find(x => x > qui) : lista.findLast(x => x < qui); if (k) { scegli(k); scorri(k) } } else if (e.key === 'Enter' && e.target === l) apri(qui) };
    $('conti').onclick = e => { const b = e.target.closest('button'); if (!b) return; filtro = filtro === b.dataset.f ? '' : b.dataset.f; const f = giorni(mese1(vedo), meseFine(vedo)).filter(va); tutto(); if (f.length) scorri(f.find(k => k >= (vedo.slice(0, 7) === oggi().slice(0, 7) ? oggi() : vedo)) || f[0], true) };
    $('penna').addEventListener('click', e => { const b = e.target.closest('[data-pb],[data-pm]'); if (!b) return; if (b.dataset.pb) { penna.b = b.dataset.pb; if (!ORARI.test(penna.b)) penna.m = 'n' } else penna.m = b.dataset.pm; pannello() });
    $('penna').addEventListener('input', e => { if (e.target.id === 'pst') { e.target.value = e.target.value.replace(/\D/g, ''); penna.st = e.target.value } });
    m.onpointerdown = e => { tira = { y: e.clientY, h: c.offsetHeight } };
    m.onpointermove = e => {
      if (!tira || penna) return; const d = e.clientY - tira.y; if (!tira.si) { if (Math.abs(d) < 6) return; tira.si = true; m.setPointerCapture(e.pointerId); $('app').classList.add('tira') }
      const h = tira.h + d, mese = file7(pagine()[quale()]) * 44 + 8, norma = sm ? 52 + 5 * 44 : mese; if (h < (52 + norma) / 2) posa(true, 0); else posa(false, sm ? 0 : Math.max(0, Math.min(1, (h - mese) / Math.max(1, spazio() - mese))));
    };
    m.onpointerup = m.onpointercancel = () => { if (tira?.si) { $('app').classList.remove('tira'); posa(sm, giu < .12 ? 0 : giu > .88 ? 1 : giu); ricorda() } tira = null };
    let w = ''; new ResizeObserver(() => { const q = c.clientWidth + '.' + $('app').clientHeight; if (c.isConnected && q !== w) { w = q; allinea(); bottone() } }).observe($('app'));
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-ag]'); if (b) FAI[b.dataset.ag]() });
  largo.addEventListener('change', () => S.vista === 'oggi' && cal() && aggiorna());
  return { disegna() { if (!cal()) { monta(); pannello() } aggiorna() }, vai(k) { filtro = ''; qui = vedo = S.giorno = k; if (S.vista === 'oggi' && cal()) { tutto(); scorri(k, true) } }, oggi: () => FAI.oggi() };
})();
function pallino() { const e = $('stato'); if (e && S.vista === 'file') e.textContent = statoFile() }
function disegna() {
  S.di = oggi(); const f = document.activeElement?.closest?.('#app [data-fa]'), sig = f && JSON.stringify(f.dataset), y = scrollY, mai = !Object.keys(C.letto).length, ag = S.vista === 'oggi' && Ponte.collegata() && !(mai && (S.avvio || S.errore));
  document.body.classList.toggle('ag', ag);
  if (!Ponte.collegata() || (mai && S.errore)) { $('tab').innerHTML = ''; if ($('app').querySelector('#codice')) return; $('app').innerHTML = testa('I miei turni', 'Collega l’app') + `<section class="card pila" style="max-width:560px"><p>${esc(Ponte.perche(S.errore || { code: 'scollegata' }))}</p><div class="riga">${Ponte.collegata() ? '<button class="main" data-fa="riprova">Riprova</button>' : '<button class="main" data-fa="incolla">Incolla il link</button>'}</div><label for="codice">Link di collegamento<input id="codice" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Incolla qui il link"></label><div class="riga"><button data-fa="link">Collega</button><a href="collega.html" style="color:inherit">Apri la guida dal Mac</a></div></section>`; return }
  if (ag) AG.disegna(); else $('app').innerHTML = mai && S.avvio ? testa('I miei turni', 'Carico i turni…') : V[S.vista]();
  const punto = Object.keys(file?.diff || {}).length || S.vecchio || (file?.novita?.[0]?.q || 0) > visto; if (S.vista === 'file' && file?.novita?.[0]) { visto = file.novita[0].q; L.set('visto', visto) }
  $('tab').innerHTML = [['oggi', 'Agenda'], ['mese', 'Mese'], ['anno', 'Anno'], ['file', 'File']].map(([v, t]) => `<button data-fa="vista" data-v="${v}" ${S.vista === v ? 'aria-current="page"' : ''}>${ic(I[v])}${v === 'file' && punto && S.vista !== 'file' ? '<span class="punto"></span>' : ''}<span>${t}</span></button>`).join('') + `<button data-fa="aggiorna" class="ruota${girando ? ' va' : ''}" aria-busy="${girando}">${ic(I.gira)}<span>Aggiorna</span></button>`;
  if (sig) [...document.querySelectorAll('#app [data-fa]')].find(e => JSON.stringify(e.dataset) === sig)?.focus({ preventScroll: true }); if (!ag) scrollTo(0, y);
}
const vai = v => { S.vista = v; S.filtro = ''; L.set('vista', { vista: v }); disegna(); scrollTo(0, 0) };
function muovi(n) { S.giorno = mesePiu(S.giorno, n); disegna(); const m = $('app'); m.classList.remove('entra-d', 'entra-s'); void m.offsetWidth; m.classList.add(n > 0 ? 'entra-d' : 'entra-s'); leggiQui() }
const leggiQui = async () => { const m = S.giorno; if (C.letto[m.slice(0, 7)] > Date.now() - 60000 || gira) return; try { await leggiMesi(m, m); salva(); disegna() } catch (e) { S.errore = e; disegna() } };

/* ---------- foglio del giorno ---------- */
let D = null;
const dopoDi = { Mattino: 'P', Pomeriggio: 'N', Notte: 'M', Giornata: 'P' };
const nelFileOra = k => JSON.stringify([delFile(k), file?.orari?.[k] || {}]);
function apri(k) { const n = turno(k), o = file?.attesa?.[k] ? minuti(k) : file?.orari?.[k] || {}; D = { k, b: leggi(n).base, m: modoDi(n), n, nota: nota(k), tocco: false, scrive: nelFile(k) && leggi(n).base !== 'Fermata', st: o.st?.[1] || '', chi: o.st?.[0] || '', min: soloVoci(o), ...mensaDi(k), certo: false, visto: nelFileOra(k) }; D.ex = euro(D.ex); foglio(); if (!$('dlg').open) $('dlg').showModal() }
const scelto = () => !D.tocco ? D.n : !D.b ? '' : componi(D.b, D.m) + (D.scrive && D.m === 'x' ? ' + chiamata' : '');
/* turno e minuti così come andranno nel file */
function daFile(n) { const p = leggi(n), o = { g: D.k, n, min: minutiPer(n, D.min), mensa: D.mensa, ex: daEuro(D.ex) }; if (p.st) o.st = [p.puro ? LET[p.base] : D.chi || dopoDi[p.base], +(D.st || (p.puro ? 480 : 0))]; return o }
const campo = (id, t, v, x = '') => `<li><label for="${id}">${t}</label><span class="val"><input id="${id}" ${x} inputmode="numeric" maxlength="3" autocomplete="off" placeholder="0" value="${v || ''}"><i>min</i></span></li>`;
function campi(n) {
  const p = leggi(n), chi = D.chi || dopoDi[p.base];
  const pasti = `<ul class="minuti campi"><li><span class="eti" id="eMe">Mensa ordinaria</span>${colMensa(n) ? `<button class="sw" role="switch" aria-checked="${D.mensa}" aria-labelledby="eMe" data-fa="mensa"></button>` : `<span class="no">non prevista: ${esc(voce(n).toLowerCase())}</span>`}</li><li><label for="mex">Mensa extra</label><span class="val"><input id="mex" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="0" value="${esc(D.ex)}"><i>€</i></span></li></ul>`;
  return (p.st ? `${p.puro ? '' : `<div class="modo" role="group" aria-label="Quale straordinario">${[['M', 'ST mattino'], ['P', 'ST pome'], ['N', 'ST notte']].map(([c, t]) => `<button data-fa="chi" data-c="${c}" aria-pressed="${chi === c}">${t}</button>`).join('')}</div>`}<ul class="minuti campi">${campo('mst', 'Minuti di straordinario', D.st || (p.puro ? 480 : ''))}</ul>` : '') + pasti + (vociPer(n).length ? `<ul class="minuti campi">${vociPer(n).map(([c, t]) => campo('m-' + c, t, D.min[c], `data-min="${c}"`)).join('')}</ul>` : '');
}
function foglio() {
  const { k } = D, n = scelto(), fe = delFile(k), p = leggi(n), blocco = evento(k)?.b;
  $('dlg').innerHTML = `<div class="foglio"><div class="testa"><button class="tondo" data-fa="sposta" data-n="-1" aria-label="Giorno precedente">${ic(I.sx)}</button><h2 id="dT">${cap(fmt(k, { weekday: 'long', day: 'numeric', month: 'long' }))}${festa(k) ? `<small class="festa">${festa(k)}</small>` : ''}</h2><button class="tondo" data-fa="sposta" data-n="1" aria-label="Giorno successivo">${ic(I.dx)}</button><button class="tondo" data-fa="chiudi" aria-label="Chiudi">${ic(I.x)}</button></div>
  <div class="turno ${classe(n)}">${n ? testo(n) : 'Nessun turno'}</div>
  ${D.scrive && !blocco ? '' : righeExtra(k)}
  ${fe && norma(fe) !== norma(n) ? `<div class="riga"><p class="soft" style="flex:1;font-size:15px">Nel file Presenze: ${esc(voce(fe).toLowerCase())}</p><button data-fa="dalfile">Usa il file</button></div>` : ''}
  ${blocco ? '<p class="soft">Questo evento dura più giorni o si ripete: modificalo in Google Calendar.</p>' : `<div class="scelte">${(p.puro ? BASI_ST : BASI).map(b => `<button class="${classe(b)}" data-fa="base" data-b="${b}" aria-pressed="${p.base === b}">${b === 'Pomeriggio' ? 'Pome' : b}</button>`).join('')}</div>
  ${ORARI.test(p.base) ? `<div class="modo">${(D.scrive ? [['n', 'Normale'], ['s', 'Straordinario'], ...modoDi(D.n) === 'x' ? [['x', 'Turno + ST']] : []] : [['n', 'Normale'], ['s', 'Straord.'], ['x', '+ ST'], ['c', '+ chiam.']]).map(([m, t]) => `<button data-fa="modo" data-m="${m}" aria-pressed="${(D.tocco ? D.m : modoDi(n)) === m}">${t}</button>`).join('')}</div>` : ''}${D.scrive ? campi(n) : ''}`}
  <label for="nota">Nota<textarea id="nota" rows="2" maxlength="500" placeholder="Per esempio: cambio con un collega">${esc(D.nota)}</textarea></label>
  <p class="soft" style="font-size:15px">${D.scrive ? `Turno, minuti e mensa vanno anche nel file ${nomeFile(k)}.` : 'Le modifiche fatte qui vanno nel calendario, non nel file. Se poi cambi questo giorno nel file, vale il file.'}</p>
  <div class="fine">${D.n && !blocco && !D.scrive ? '<button data-fa="togli">Togli</button>' : ''}<button class="main" data-fa="salva">Salva</button></div></div>`;
}
const tieni = () => { const t = $('nota'); if (t) D.nota = t.value; if ($('mst')) D.st = $('mst').value; if ($('mex')) D.ex = $('mex').value; for (const e of $('dlg').querySelectorAll('[data-min]')) D.min[e.dataset.min] = +e.value || 0 };

/* ---------- immagine del mese ---------- */
async function immagine() {
  const a = mese1(S.giorno), b = meseFine(a), l = giorni(lunedi(a), piu(lunedi(b), 6)), s = 3, W = 390, H = 118 + l.length / 7 * 76 + 14, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W * s; c.height = H * s; x.scale(s, s);
  const F = (p, d) => x.font = `${p} ${d}px -apple-system,system-ui,sans-serif`, col = n => n ? tinta(leggi(n).base) || ['#dededf', '#1a1a1a'] : ['#f2f2f4', '#5e5e61'];
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#1a1a1a'; F(700, 28); x.fillText(cap(fmt(a, { month: 'long', year: 'numeric' })), 18, 50); x.textAlign = 'center'; F(400, 14); x.fillStyle = '#5e5e61';
  l.slice(0, 7).forEach((k, i) => x.fillText(fmt(k, { weekday: 'short' }), 14 + i * 52 + 25, 96));
  l.forEach((k, i) => { if (k < a || k > b) return; const n = turno(k), [bg, fg] = col(n), X = 14 + i % 7 * 52, Y = 106 + (i / 7 | 0) * 76, st = leggi(n).st; x.fillStyle = bg; x.beginPath(); x.roundRect(X, Y, 49, 72, 11); x.fill(); x.fillStyle = fg; F(400, 14); x.fillText(+k.slice(8), X + 24.5, Y + 19); if (n) { F(700, 21); x.fillText(LET[leggi(n).base] || leggi(n).base.slice(0, 2), X + 24.5, Y + 42) } if (st) { x.beginPath(); x.roundRect(X + 13, Y + 49, 23, 16, 4); x.fill(); x.fillStyle = bg; F(700, 12); x.fillText('ST', X + 24.5, Y + 61.5) } });
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), f = new File([blob], `Turni ${fmt(a, { month: 'long', year: 'numeric' })}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }) } catch (e) { if (e.name !== 'AbortError') avvisa('Non riesco ad aprire la condivisione. Riprova.') } }
  else { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = f.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000) }
}

/* ---------- tocchi ---------- */
const avvisaQui = t => { let e = $('qui'); if (!e) { e = document.createElement('p'); e.id = 'qui'; e.setAttribute('role', 'alert'); $('dlg').querySelector('.fine').before(e) } e.textContent = t; e.scrollIntoView({ block: 'nearest' }) };
let tm; function avvisa(t, annulla) { const e = $('toast'); e.textContent = t; if (annulla) { const b = document.createElement('button'); b.textContent = 'Annulla'; b.onclick = () => { e.hidden = true; annulla() }; e.append(b) } e.hidden = false; clearTimeout(tm); tm = setTimeout(() => e.hidden = true, annulla ? 8000 : 4500) }
const collega = s => { if (!Ponte.link(s)) return avvisa('Questo link non è completo. Copialo di nuovo dalla guida.'); location.reload() };
const FA = {
  vista: d => { if (d.v === 'oggi' && S.vista === 'oggi') AG.oggi(); else vai(d.v) }, giorno: d => apri(d.k), vai: d => { AG.vai(d.k); vai('oggi') }, apri: d => { S.giorno = d.k; const f = S.filtro; vai('mese'); S.filtro = f; disegna() },
  colori: () => { D = null; foglioColori(); $('dlg').showModal(); $('dlg').scrollTop = 0 }, tipo: d => { tipoC = d.b; foglioColori() }, colore: d => { colora(tipoC, d.h); foglioColori() }, partenza: () => { const era = colori(); if (!Object.keys(era).length) return avvisa('I colori sono già quelli di partenza.'); colora(); foglioColori() },
  mese: d => muovi(+d.n), questo: () => { S.giorno = oggi(); disegna() }, anno: d => { S.giorno = `${+S.giorno.slice(0, 4) + +d.n}-01-01`; disegna(); aggiorna() },
  filtro: d => { S.filtro = S.filtro === d.f ? '' : d.f; disegna() }, immagine,
  aggiorna: async () => { if (girando) return; const ruota = x => { girando = x; const b = document.querySelector('#tab .ruota'); b.classList.toggle('va', x); b.setAttribute('aria-busy', x) }; ruota(true); try { if (gira) await gira; await aggiorna(true) } finally { ruota(false) } const a = Object.keys(file?.attesa || {}).length; avvisa(S.errore ? Ponte.perche(S.errore) : a ? `Aggiornato. ${a === 1 ? 'Una modifica aspetta' : a + ' modifiche aspettano'} di essere ${a === 1 ? 'scritta' : 'scritte'} nel file.` : 'Tutto aggiornato') }, riprova: () => { S.vecchio = false; aggiorna(true) },
  mensa: () => { tieni(); D.mensa = !D.mensa; $('dlg').querySelector('.sw').setAttribute('aria-checked', D.mensa) },
  chi: d => { tieni(); D.chi = d.c; foglio() }, forza: async () => { avvisa('Scrivo nel file…'); try { file = await Ponte.chiama('forza'); salva(); disegna(); avvisa(Object.keys(file.attesa || {}).length ? 'Non ci sono riuscito: il motivo è scritto qui.' : 'Scritto nel file') } catch (e) { avvisa(Ponte.perche(e)) } },
  disfa: d => { if (!nelFile(d.k)) return scrivi(d.k, d.n); if (!d.n || leggi(d.n).st) return apri(d.k); registra([{ g: d.k, n: d.n, min: {} }], false) }, async scegli(d) { const x = file.diff[d.k]; if (!x) return; delete file.diff[d.k]; if (d.u === 'file') scrivi(d.k, x.file); disegna(); try { file = await Ponte.chiama('scegli', { giorno: d.k }); salva(); disegna() } catch (e) { avvisa(Ponte.perche(e)) } },
  copia: async () => avvisa(await Ponte.copia() ? 'Link copiato' : 'Non riesco a copiare il link'), guida: () => { location.href = 'collega.html' },
  cambia: () => { D = null; $('dlg').innerHTML = '<div class="foglio"><h2 id="dT">Cambia collegamento</h2><label for="codice">Link o URL dello script<input id="codice" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="fine"><button data-fa="chiudi">Lascia così</button><button class="main" data-fa="link">Collega</button></div></div>'; $('dlg').showModal() },
  link: () => collega($('codice').value), incolla: async () => { try { collega(await navigator.clipboard.readText()) } catch { avvisa('Non riesco a leggere gli appunti: incolla il link nel campo.') } },
  chiudi: () => $('dlg').close(), sposta: d => { const k = piu(D.k, +d.n); if (k.slice(0, 7) !== S.giorno.slice(0, 7) && S.vista === 'mese') { S.giorno = k; disegna(); leggiQui() } apri(k) },
  base: d => { tieni(); D.m = ORARI.test(d.b) && ORARI.test(leggi(scelto()).base) ? (D.tocco ? D.m : modoDi(D.n)) : 'n'; D.b = d.b; D.tocco = true; D.certo = false; foglio() }, modo: d => { tieni(); D.b = leggi(scelto()).base; D.m = d.m; D.tocco = true; foglio() },
  dalfile: () => { tieni(); D.n = delFile(D.k); D.tocco = false; foglio() }, togli: () => { $('dlg').close(); scrivi(D.k, '') },
  async salva() {
    tieni(); const { k, nota: t } = D, n = scelto();
    if (D.scrive && n && !evento(k)?.b) {
      if (D.visto !== nelFileOra(k)) { apri(k); D.nota = t; $('nota').value = t; return avvisaQui('Questo giorno è appena cambiato nel file. Ecco i valori nuovi: controllali e salva di nuovo se serve.') }
      const x = daFile(n), era = comEra(k), f = file.orari?.[k] || {}, cambiato = norma(n) !== norma(era.n), minuti0 = JSON.stringify([x.mensa, x.ex, x.st || 0, x.min]) !== JSON.stringify([era.mensa, era.ex, f.st && !file.attesa?.[k] ? f.st : era.st || 0, file.attesa?.[k] ? era.min : soloVoci(f)]);
      if ([...Object.values(x.min), x.st ? x.st[1] : 1].some(v => !(v > 0 && v <= 960))) return avvisaQui('Scrivi i minuti, da 1 a 960.');
      if (!(x.ex >= 0 && x.ex < 100)) return avvisaQui('Scrivi la mensa extra in euro, per esempio 1,80.');
      if (cambiato && k < oggi() && !D.certo) { D.certo = true; avvisaQui(`Questo giorno è già passato: cambiando il turno cambiano anche i conti della busta paga in ${nomeFile(k)}.`); $('dlg').querySelector('.fine .main').textContent = 'Sì, salva'; return }
      $('dlg').close(); if (cambiato || minuti0) await registra([x]); return scriviNota(k, t.trim());
    }
    $('dlg').close(); if (!n && t.trim()) return avvisa('Per scrivere una nota scegli prima un turno.'); if (n) await scrivi(k, n); await scriviNota(k, t.trim()) }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-fa]'); if (b) FA[b.dataset.fa](b.dataset); else if (e.target === $('dlg')) $('dlg').close() });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'codice') collega(e.target.value); if (S.vista === 'mese' && !$('dlg').open && /^Arrow(Left|Right)$/.test(e.key)) muovi(e.key === 'ArrowLeft' ? -1 : 1) });
document.addEventListener('input', e => { if (e.target.closest?.('.campi')) e.target.value = e.target.value.replace(e.target.id === 'mex' ? /[^\d.,]/g : /\D/g, ''); if (e.target.id === 'libero') colora(tipoC, e.target.value) }); document.addEventListener('change', e => { if (e.target.id === 'libero') foglioColori() });
let x0 = null; document.addEventListener('touchstart', e => { x0 = e.target.closest('#mese') && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null }, { passive: true });
document.addEventListener('touchend', e => { if (!x0) return; const t = e.changedTouches[0], dx = t.clientX - x0[0], dy = t.clientY - x0[1]; x0 = null; if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy)) muovi(dx < 0 ? 1 : -1) });

tingi(); disegna(); aggiorna(true);
}
