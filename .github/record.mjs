// Migliori prestazioni: per ogni attività di Intervals calcola i tempi e i watt migliori e li salva cifrati nel file record.
// Gira dopo battiti.mjs e scrive nella stessa cartella. Le attività già lette stanno in record-copia.bin, che solo l'azione può riaprire.
// I log di questo repo sono pubblici: stampare solo conteggi, mai dati.
import { webcrypto as w } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
const PUB = 'BHS89pYZLYLjcd2bM1Waoj8/JEukvijywhBe6+1cmbPjIyu7JiBdJShl6hKrxGA0+LdeGqkOrAVAGuQe2sgAD3U='; // la stessa di battiti.mjs
const API = process.env.INTERVALS_API || 'https://intervals.icu/api/v1', KEY = (process.env.INTERVALS_KEY || '').trim(), dir = process.argv[2];
const DA = '2025-11-06', VERSIONE = 1, FINE = Date.now() + 5 * 6e4; // cambiare VERSIONE fa ricalcolare tutto; dopo 5 minuti salva quello che ha e continua al giro dopo
if (!dir) throw new Error('manca la cartella');
if (!KEY) { console.log('Record: segreto INTERVALS_KEY assente.'); process.exit(0) }
const CORSA = [400, 1000, 1609.34, 3000, 5000, 10000, 15000, 21097.5, 30000, 42195], NUOTO = [50, 100, 200, 400, 750, 1000, 1500, 1900], BICI = [5, 30, 60, 300, 600, 1200, 1800, 3600, 5400], STRADA = [10000, 20000, 40000, 80000];

async function req(url, file) {
  for (let i = 1; ; i++) {
    let r = null; try { r = await fetch(API + url, { headers: { Authorization: 'Basic ' + Buffer.from('API_KEY:' + KEY).toString('base64') }, signal: AbortSignal.timeout(30000) }); if (r.ok) return file ? Buffer.from(await r.arrayBuffer()) : await r.json() } catch (e) { r = null }
    if (r?.status === 404) return null;
    if (i > 2 || r && r.status < 500 && r.status !== 429) throw new Error('Intervals');
    await new Promise(f => setTimeout(f, i * 3000));
  }
}
/* tempo trascorso più corto per fare m metri, pause comprese, con la partenza interpolata fra due letture */
function piuVeloce(t, d, m) {
  let best = Infinity; for (let i = 0, j = 0; i < d.length; i++) {
    while (j + 1 < i && d[j + 1] <= d[i] - m) j++;
    if (d[i] - d[j] >= m) { const s = d[j + 1] - d[j], v = t[i] - t[j] - (s > 0 ? (t[j + 1] - t[j]) * (d[i] - m - d[j]) / s : 0); if (v < best) best = v }
  }
  return best;
}
/* watt medi più alti per n secondi di fila; i secondi mancanti valgono zero */
function piuWatt(t, x, n) {
  const N = t[t.length - 1] + 1; if (!(N >= n) || N > 2e5) return 0; const c = new Float64Array(N + 1), v = new Float64Array(N); t.forEach((s, i) => { v[s] = x[i] || 0 }); for (let i = 0; i < N; i++) c[i + 1] = c[i] + v[i];
  let best = 0; for (let i = n; i <= N; i++) best = Math.max(best, c[i] - c[i - n]); return best / n;
}
/* vasche dell'orologio, dal file FIT originale */
function vasche(b) {
  if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b);
  if (b.length < 14 || b.toString('latin1', 8, 12) !== '.FIT') return null;
  const fine = Math.min(b.length, b[0] + b.readUInt32LE(4)), D = {}, V = []; let p = b[0], lunga = 0;
  while (p < fine) {
    const h = b[p++], corto = h & 0x80, l = corto ? h >> 5 & 3 : h & 15;
    if (!corto && h & 0x40) {
      const le = b[p + 1] === 0, g = le ? b.readUInt16LE(p + 2) : b.readUInt16BE(p + 2), n = b[p + 4], f = {}; let size = 0; p += 5;
      for (let i = 0; i < n; i++, p += 3) { f[b[p]] = [size, b[p + 1]]; size += b[p + 1] }
      if (h & 0x20) { const m = b[p++]; for (let i = 0; i < m; i++, p += 3) size += b[p + 1] }
      D[l] = { le, g, f, size }; continue;
    }
    const d = D[l]; if (!d) return null;
    const x = k => { const c = d.f[k]; if (!c) return 0; const [o, n] = [p + c[0], c[1]], v = n === 4 ? (d.le ? b.readUInt32LE(o) : b.readUInt32BE(o)) : n === 2 ? (d.le ? b.readUInt16LE(o) : b.readUInt16BE(o)) : n === 1 ? b[o] : 0; return v === [0, 0xff, 0xffff, 0, 0xffffffff][n] ? 0 : v };
    if (d.g === 101) V.push({ da: x(2), t: x(3) / 1000, attiva: x(12) === 1 }); else if (d.g === 18) lunga = x(44) / 100;
    p += d.size;
  }
  return { lunga, V };
}
/* tempo più corto per m metri di vasche una dietro l'altra, senza attese. Le vasche molto più corte delle altre sono errori di conteggio
   (una vasca divisa in due) e interrompono la fila, altrimenti inventerebbero record */
function piuVeloceInVasca({ lunga, V }, m) {
  const n = Math.round(m / lunga), A = V.filter(v => v.attiva).map(v => v.t).sort((a, b) => a - b), min = A[A.length >> 1] * .65; if (!A.length || !(lunga > 0) || Math.abs(n * lunga - m) > .6) return Infinity;
  let best = Infinity, f = []; for (const v of V) {
    if (!v.attiva || v.t < min) { f = []; continue } const u = f[f.length - 1]; if (u && v.da - u.da - u.t > 4) f = [];
    f.push(v); if (f.length >= n) best = Math.min(best, f.slice(-n).reduce((s, q) => s + q.t, 0));
  }
  return best;
}
const TIPO = a => /^Swim$/.test(a.type) ? 'nuoto' : /^(Run|TrailRun)$/.test(a.type) && !a.trainer ? 'corsa' : a.type === 'VirtualRide' || /^(Ride|GravelRide)$/.test(a.type) && a.trainer ? 'rulli' : /^(Ride|GravelRide)$/.test(a.type) ? 'strada' : '';
async function leggi(a, s) {
  const o = {}, metti = (k, v, n = 1) => { if (v > 0 && Number.isFinite(v)) o[k] = +v.toFixed(n) };
  if (s === 'nuoto') { const f = await req(`/activity/${a.id}/file`, true), F = f && vasche(f); if (F) NUOTO.forEach(m => metti(m, piuVeloceInVasca(F, m))); return o }
  const F = Object.fromEntries((await req(`/activity/${a.id}/streams.json?types=time,distance,watts`) || []).map(x => [x.type, x.data])), t = F.time; if (!t?.length) return o;
  if (F.distance && s !== 'rulli') { let u = 0; const d = F.distance.map(x => u = x ?? u); (s === 'corsa' ? CORSA : STRADA).forEach(m => metti((s === 'corsa' ? '' : 'd') + m, piuVeloce(t, d, m))) }
  if (F.watts && s !== 'corsa') BICI.forEach(n => metti(n, piuWatt(t, F.watts, n)));
  return o;
}

const copia = path.join(dir, 'record-copia.bin'), k = await w.subtle.importKey('raw', await w.subtle.digest('SHA-256', new TextEncoder().encode('record|' + KEY)), 'AES-GCM', false, ['encrypt', 'decrypt']);
let C = {}; try { const b = fs.readFileSync(copia), x = JSON.parse(new TextDecoder().decode(await w.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, b.subarray(12)))); if (x.v === VERSIONE) C = x.a } catch (e) { }
let L = null; try { L = await req(`/athlete/0/activities?oldest=${DA}&newest=${new Date(Date.now() + 864e5).toISOString().slice(0, 10)}T23:59:59`) } catch (e) { }
if (!Array.isArray(L) || !L.length) { console.log('Record: elenco delle attività non letto, resta il file di prima.'); process.exit(0) }
L = L.filter(a => a.id && a.start_date_local && TIPO(a));
const firma = a => [TIPO(a), a.distance, a.moving_time].join('|'), nuove = L.filter(a => C[a.id]?.f !== firma(a)), vive = new Set(L.map(a => String(a.id)));
let lette = 0, saltate = 0; const coda = nuove.slice(), via = Object.keys(C).filter(id => !vive.has(id)); via.forEach(id => { delete C[id] });
await Promise.all([1, 2, 3, 4].map(async () => { for (let a; Date.now() < FINE && (a = coda.shift());) try { const r = await leggi(a, TIPO(a)); if (!Object.keys(r).length && Date.parse(a.start_date_local.slice(0, 10)) > Date.now() - 3 * 864e5) { saltate++; continue } /* appena caricata: i dati possono arrivare dopo */ C[a.id] = { f: firma(a), s: TIPO(a), d: a.start_date_local.slice(0, 10), r }; lette++ } catch (e) { saltate++ } }));
if (lette || via.length || !fs.existsSync(path.join(dir, 'record.bin'))) {
  const iv = w.getRandomValues(new Uint8Array(12)), riempi = t => new TextEncoder().encode(t.padEnd(Math.ceil(t.length / 16384) * 16384));
  fs.writeFileSync(copia, Buffer.concat([iv, Buffer.from(await w.subtle.encrypt({ name: 'AES-GCM', iv }, k, riempi(JSON.stringify({ v: VERSIONE, a: C }))))]));
  const pub = await w.subtle.importKey('raw', Buffer.from(PUB, 'base64'), { name: 'ECDH', namedCurve: 'P-256' }, false, []), e = await w.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), mio = Buffer.from(await w.subtle.exportKey('raw', e.publicKey));
  const q = await w.subtle.importKey('raw', await w.subtle.digest('SHA-256', await w.subtle.deriveBits({ name: 'ECDH', public: pub }, e.privateKey, 256)), 'AES-GCM', false, ['encrypt']), iv2 = w.getRandomValues(new Uint8Array(12));
  const dati = { at: Date.now(), a: Object.entries(C).map(([id, x]) => [id, x.s, x.d, x.r]) };
  fs.writeFileSync(path.join(dir, 'record.bin'), Buffer.concat([mio, iv2, Buffer.from(await w.subtle.encrypt({ name: 'AES-GCM', iv: iv2 }, q, riempi(JSON.stringify(dati))))]));
}
console.log('Record: attività lette', lette, '- da riprovare:', saltate + coda.length, '- in tutto:', Object.keys(C).length);
