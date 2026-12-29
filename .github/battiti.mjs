// Prende da Garmin i battiti della giornata e li salva cifrati: si aprono solo con l'app di Lorenzo.
// Qui c'è solo la chiave pubblica, che cifra e non decifra. La chiave di Garmin è nel segreto GARMIN_KEY.
// I log di questo repo sono pubblici: non stampare mai i dati.
import { webcrypto as w } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const PUB = 'BHS89pYZLYLjcd2bM1Waoj8/JEukvijywhBe6+1cmbPjIyu7JiBdJShl6hKrxGA0+LdeGqkOrAVAGuQe2sgAD3U=';
const API = process.env.GARMIN_API || 'https://personal.connectapi.garmin.com', dir = process.argv[2], KEY = (process.env.GARMIN_KEY || '').trim(), GIORNI = 14;
if (!dir) throw new Error('manca la cartella');
if (!KEY) { console.log('Segreto GARMIN_KEY assente: niente da fare.'); process.exit(0) }
fs.mkdirSync(dir, { recursive: true });

const pub = await w.subtle.importKey('raw', Buffer.from(PUB, 'base64'), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
async function salva(nome, dati) { // 65 byte chiave usa e getta, 12 byte iv, testo cifrato a lunghezza arrotondata
  const e = await w.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), mio = Buffer.from(await w.subtle.exportKey('raw', e.publicKey));
  const k = await w.subtle.importKey('raw', await w.subtle.digest('SHA-256', await w.subtle.deriveBits({ name: 'ECDH', public: pub }, e.privateKey, 256)), 'AES-GCM', false, ['encrypt']);
  const t = JSON.stringify(dati), iv = w.getRandomValues(new Uint8Array(12)), testo = new TextEncoder().encode(t.padEnd(Math.ceil(t.length / 16384) * 16384));
  fs.writeFileSync(path.join(dir, nome + '.bin'), Buffer.concat([mio, iv, Buffer.from(await w.subtle.encrypt({ name: 'AES-GCM', iv }, k, testo))]));
}
// Codice con cui l'app avvia l'azione "analizza": può solo gestire le azioni di questo repo, e qui viene cifrato come il resto
const APP = (process.env.APP_KEY || '').trim(); if (APP) await salva('app', { k: APP }); else fs.rmSync(path.join(dir, 'app.bin'), { force: true });
if (APP && process.env.GITHUB_EVENT_NAME === 'workflow_dispatch') { // avvio a mano: prova il codice su un ramo che non esiste. 422 = codice accettato, e non parte niente
  const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/actions/workflows/analizza.yml/dispatches`, { method: 'POST', headers: { Authorization: 'Bearer ' + APP, Accept: 'application/vnd.github+json' }, body: JSON.stringify({ ref: 'ramo-che-non-esiste', inputs: { attivita: '0' } }) }).catch(() => null);
  console.log('Codice dell\'app:', r?.status === 422 ? 'accettato' : 'rifiutato ' + (r?.status || 'senza risposta'));
}
const errore = c => Object.assign(new Error(c), { c });
const ATTESA = +(process.env.ATTESA || 20000);
async function chiama(url, opt) { // se Garmin è occupato o non risponde riprova altre due volte
  for (let i = 1; ; i++) try { return await una(url, opt) } catch (e) { if (i > 2 || e.c === 'chiave') throw e; await new Promise(r => setTimeout(r, i * ATTESA)) }
}
async function una(url, opt) {
  let r; try { r = await fetch(API + url, { ...opt, signal: AbortSignal.timeout(30000) }) } catch (e) { throw errore('rete') }
  if (r.status === 401 || r.status === 403) throw errore('chiave'); if (r.status === 429) throw errore('troppe'); if (r.status === 204 || r.status === 404) return null; if (!r.ok) throw errore('garmin');
  return r.text();
}
const ms = x => { let s = x && typeof x === 'object' ? x.date : x; if (typeof s === 'number') return s; if (!s) return NaN; return Date.parse(/Z$|[+-]\d\d:?\d\d$/.test(s) ? s : s + 'Z') };
const fuso = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(t).map(x => [x.type, +x.value])); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t) / 6e4) * 6e4 };
function riduci(j, giorno) {
  const D = j?.heartRateValueDescriptors || [], ix = (k, d) => D.find(x => x.key === k)?.index ?? d, a = ix('timestamp', 0), b = ix('heartrate', 1), zero = Date.parse(giorno + 'T00:00:00Z');
  const diff = ms(j?.startTimestampLocal) - ms(j?.startTimestampGMT), off = Number.isFinite(diff) && diff ? diff : null;
  const v = (j?.heartRateValues || []).filter(x => x?.[b] > 0).map(x => [Math.round((x[a] + (off ?? fuso(x[a])) - zero) / 6e4), x[b]]).filter(x => x[0] >= 0 && x[0] < 1560);
  return { d: giorno, at: Date.now(), rip: j?.restingHeartRate || null, min: j?.minHeartRate || null, max: j?.maxHeartRate || null, rip7: j?.lastSevenDaysAvgRestingHeartRate || null, v };
}
const oggi = new Date(Date.now() + fuso(Date.now())).toISOString().slice(0, 10), meno = n => new Date(Date.parse(oggi) - n * 864e5).toISOString().slice(0, 10), tutti = new Date().getUTCHours() === 3;
let err = null, n = 0, tok = null;
try {
  const t = await chiama('/personalapitoken-service/personal-api/personal-api-key/token', { method: 'POST', headers: { Authorization: 'ApiKey ' + KEY } });
  tok = t; try { const j = JSON.parse(t); tok = typeof j === 'string' ? j : j.access_token || j.accessToken || j.token } catch (e) { } if (!tok) throw errore('garmin');
  for (let i = 0; i < GIORNI; i++) { // gli ultimi tre giorni sempre, gli altri se mancano o una volta per notte
    const g = meno(i); if (i > 2 && !tutti && fs.existsSync(path.join(dir, g + '.bin'))) continue;
    const r = await chiama('/wellness-service/wellness/dailyHeartRate?date=' + g, { headers: { Authorization: 'Bearer ' + String(tok).trim(), Accept: 'application/json' } });
    await salva(g, riduci(r ? JSON.parse(r) : null, g)); n++; await new Promise(r => setTimeout(r, 700));
  }
} catch (e) { err = e.c || 'garmin' }
let vo = 'no';
if (tok && err !== 'chiave') try { // un anno di VO2max; se fallisce resta il file di prima e i battiti non ne risentono
  const r = await chiama(`/metrics-service/metrics/maxmet/daily/${meno(364)}/${oggi}`, { headers: { Authorization: 'Bearer ' + String(tok).trim(), Accept: 'application/json' } });
  if (r) { await salva('vo2max', { at: Date.now(), r: JSON.parse(r) }); vo = 'sì' }
} catch (e) { vo = e.c || 'errore' }
/* Body Battery: 30 giorni in una richiesta sola (Garmin ne dà al massimo 31).
   Per giorno: c = ricaricata, s = spesa, lo e hi = minimo e massimo, v = [minuto del giorno, livello]. Se fallisce resta il file di prima */
let bb = 'no';
if (tok && err !== 'chiave') try {
  const t = await chiama(`/wellness-service/wellness/bodyBattery/reports/daily?startDate=${meno(29)}&endDate=${oggi}`, { headers: { Authorization: 'Bearer ' + String(tok).trim(), Accept: 'application/json' } });
  const D = {}; for (const g of t ? JSON.parse(t) : []) {
    if (!g?.date) continue; const ds = g.bodyBatteryValueDescriptorDTOList || [], ix = (k, d) => ds.find(x => x.bodyBatteryValueDescriptorKey === k)?.bodyBatteryValueDescriptorIndex ?? d, a = ix('timestamp', 0), b = ix('bodyBatteryLevel', 1), zero = Date.parse(g.date + 'T00:00:00Z');
    const v = (g.bodyBatteryValuesArray || []).filter(x => x?.[b] != null && x[a]).map(x => [Math.round((ms(x[a]) + fuso(ms(x[a])) - zero) / 6e4), x[b]]).filter(x => x[0] >= 0 && x[0] <= 1500).sort((x, y) => x[0] - y[0]), l = v.map(x => x[1]);
    if (l.length || g.charged != null) D[g.date] = { c: g.charged ?? null, s: g.drained ?? null, lo: l.length ? Math.min(...l) : null, hi: l.length ? Math.max(...l) : null, u: v.at(-1) || null, v };
  }
  if (Object.keys(D).length) { await salva('energia', { at: Date.now(), d: D }); bb = 'sì, giorni ' + Object.keys(D).length + ', punti per giorno ' + Math.round(Object.values(D).reduce((a, x) => a + x.v.length, 0) / Object.keys(D).length) }
} catch (e) { bb = e.c || 'errore' }
/* calorie e passi, un elenco che cresce fino a 120 giorni. Qui i file per l'app non si possono riaprire, quindi
   l'azione tiene anche una sua copia, cifrata con una chiave ricavata da GARMIN_KEY: se la chiave cambia riparte da 35 giorni */
let kc = 'no'; const copia = path.join(dir, 'calorie-copia.bin');
if (tok && err !== 'chiave') {
  const k = await w.subtle.importKey('raw', await w.subtle.digest('SHA-256', new TextEncoder().encode('calorie|' + KEY)), 'AES-GCM', false, ['encrypt', 'decrypt']);
  let C = {}, letti = 0; try { const b = fs.readFileSync(copia); C = JSON.parse(new TextDecoder().decode(await w.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, b.subarray(12)))) } catch (e) { }
  try {
    for (let i = 0; i < 35; i++) {
      const g = meno(i); if (g in C && i > (tutti ? 13 : 2)) continue;
      const t = await chiama('/usersummary-service/usersummary/daily?calendarDate=' + g, { headers: { Authorization: 'Bearer ' + String(tok).trim(), Accept: 'application/json' } }), j = t ? JSON.parse(t) : null;
      if (j?.totalKilocalories > 0) C[g] = [Math.round(j.totalKilocalories), Math.round(j.activeKilocalories || 0), j.totalSteps ?? null]; else if (i > 2) C[g] ??= null;
      letti++; await new Promise(r => setTimeout(r, 700));
    }
    kc = 'sì'
  } catch (e) { kc = e.c || 'errore' }
  if (letti) {
    for (const g in C) if (g < meno(120)) delete C[g];
    const iv = w.getRandomValues(new Uint8Array(12)), t = JSON.stringify(C); fs.writeFileSync(copia, Buffer.concat([iv, Buffer.from(await w.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(t.padEnd(8192))))]));
    await salva('calorie', { at: Date.now(), d: C });
  }
}
const tieni = new Set(Array.from({ length: GIORNI }, (_, i) => meno(i) + '.bin'));
for (const f of fs.readdirSync(dir)) if (/^\d{4}-\d\d-\d\d\.bin$/.test(f) && !tieni.has(f)) fs.rmSync(path.join(dir, f));
await salva('stato', { at: Date.now(), err });
console.log(err ? 'Non riuscito: ' + err : 'Fatto', '- giorni letti:', n, '- VO2max:', vo, '- calorie:', kc, '- Body Battery:', bb);
