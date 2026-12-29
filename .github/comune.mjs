// Parti in comune fra l'analisi di una seduta (analizza.mjs) e il riepilogo della settimana (riepilogo.mjs).
// I log di questo repo sono pubblici: non stampare mai dati, testi o risposte dei servizi.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { webcrypto as w } from 'node:crypto';

const API = process.env.INTERVALS_API || 'https://intervals.icu/api/v1', CLAUDE = process.env.CLAUDE_CMD || 'claude';
export const KEY = (process.env.INTERVALS_KEY || '').trim(), TOKEN = (process.env.CLAUDE_CODE_OAUTH_TOKEN || '').replace(/\s+/g, '');
export const ferma = m => { console.log(m); process.exit(1) };

export async function req(url, body, metodo = body ? 'POST' : 'GET', file) {
  for (let i = 1; ; i++) {
    let r = null; try { r = await fetch(API + url, { method: metodo, headers: { Authorization: 'Basic ' + Buffer.from('API_KEY:' + KEY).toString('base64'), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) }) } catch (e) { }
    if (r?.ok) return file ? Buffer.from(await r.arrayBuffer()) : r.json().catch(() => null);
    if (r && (r.status === 401 || r.status === 403)) ferma('Intervals non accetta la chiave.');
    // un invio non si ripete: potrebbe essere arrivato, e i messaggi non si possono cancellare
    if (body || i > 2 || r && r.status < 500 && r.status !== 429) throw new Error('Intervals: ' + (r ? r.status : 'nessuna risposta'));
    await new Promise(f => setTimeout(f, i * 3000));
  }
}
export const prova = async (url, vuoto) => { try { return await req(url) ?? vuoto } catch (e) { return vuoto } };
export const giorno = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const testi = l => (Array.isArray(l) ? l : []).map(m => m.content || '').filter(Boolean);
export const minuti = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}h${String(m).padStart(2, '0')}'${x}"` : `${m}'${x}"` };
export const gruppo = t => /swim/i.test(t) ? 'nuoto' : /run/i.test(t) ? 'corsa' : /ride|cycl/i.test(t) ? 'bici' : t || 'altro';
export const tondo = (x, n = 0) => x == null || !Number.isFinite(+x) ? undefined : +(+x).toFixed(n);
export function numeri(x, sport) { // unità già pronte, così Claude non deve convertire niente
  const v = x.moving_time > 0 && x.distance > 0 ? x.distance / x.moving_time : x.average_speed, w = x.icu_average_watts ?? x.average_watts;
  return {
    durata: x.moving_time ? minuti(x.moving_time) : undefined, distanza_m: tondo(x.distance),
    passo: v > 0 && sport === 'corsa' ? minuti(1000 / v) + '/km' : v > 0 && sport === 'nuoto' ? minuti(100 / v) + '/100m' : undefined,
    km_h: v > 0 && sport === 'bici' ? tondo(v * 3.6, 1) : undefined,
    watt_medi: w ? tondo(w) : undefined, watt_normalizzati: tondo(x.icu_weighted_avg_watts ?? x.weighted_average_watts),
    fc_media: tondo(x.average_heartrate), fc_max: tondo(x.max_heartrate), cadenza: x.average_cadence ? tondo(x.average_cadence * (sport === 'corsa' ? 2 : 1)) : undefined
  };
}
/* Nuoto: i tempi veri sono quelli dei giri dell'orologio, nel file FIT originale. I tratti ricavati da Intervals possono comprendere le attese a bordo vasca.
   Ogni giro ha le sue vasche: se il giro dura più delle vasche nuotate, l'attesa in più va nel recupero. */
export function leggiFit(b) {
  if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b);
  if (b.length < 14 || b.toString('latin1', 8, 12) !== '.FIT') throw new Error('non FIT');
  const fine = Math.min(b.length, b[0] + b.readUInt32LE(4)), D = {}, giri = [], vasche = []; let p = b[0];
  while (p < fine) {
    const h = b[p++], corto = h & 0x80, l = corto ? h >> 5 & 3 : h & 15;
    if (!corto && h & 0x40) {
      const le = b[p + 1] === 0, g = le ? b.readUInt16LE(p + 2) : b.readUInt16BE(p + 2), n = b[p + 4], f = {}; let size = 0; p += 5;
      for (let i = 0; i < n; i++, p += 3) { f[b[p]] = [size, b[p + 1]]; size += b[p + 1] }
      if (h & 0x20) { const m = b[p++]; for (let i = 0; i < m; i++, p += 3) size += b[p + 1] }
      D[l] = { le, g, f, size }; continue;
    }
    const d = D[l]; if (!d) throw new Error('FIT rovinato');
    const x = k => { const c = d.f[k]; if (!c) return; const v = c[1] === 4 ? (d.le ? b.readUInt32LE(p + c[0]) : b.readUInt32BE(p + c[0])) : c[1] === 1 ? b[p + c[0]] : c[1] === 2 ? (d.le ? b.readUInt16LE(p + c[0]) : b.readUInt16BE(p + c[0])) : undefined; return v === 0xffffffff || c[1] === 1 && v === 0xff || c[1] === 2 && v === 0xffff ? undefined : v };
    if (d.g === 19) giri.push({ da: x(2), t: (x(7) ?? x(8) ?? 0) / 1000, d: (x(9) || 0) / 100, fc: x(15) });
    else if (d.g === 101) vasche.push({ da: x(2), t: (x(4) ?? x(3) ?? 0) / 1000, attiva: x(12) === 1, br: x(5) });
    p += d.size;
  }
  return { giri, vasche };
}
export function vasche({ d, vasche: V }) { // andamento dentro il tratto: tempo di ogni quarto e bracciate per vasca
  if (!V.length) return {};
  const lung = d / V.length, parti = d >= 200 && V.length >= 8 ? 4 : 0, // sotto i 200 m l'orologio sbaglia di qualche secondo lo stacco fra le vasche
     L = Array.from({ length: parti }, (_, i) => V.slice(Math.round(i * V.length / parti), Math.round((i + 1) * V.length / parti))), br = V.filter(v => v.br > 0);
  return { passo_al_100_per_quarti: parti ? L.map(l => minuti(l.reduce((s, v) => s + v.t, 0) / l.length / lung * 100)) : undefined, bracciate_per_vasca_di_un_braccio: br.length === V.length ? tondo(br.reduce((s, v) => s + v.br, 0) / br.length, 1) : undefined };
}
export async function nuotata(id) {
  let F; try { F = leggiFit(await req(`/activity/${id}/file`, null, 'GET', true)) } catch (e) { return null }
  const T = []; let attese = 0;
  F.giri.forEach((g, i) => {
    if (!(g.d > 0)) { if (T.length) T[T.length - 1].recupero += g.t; return }
    if (g.t <= 4) return;
    const poi = F.giri[i + 1]?.da ?? Infinity, qui = F.vasche.filter(v => v.da >= g.da && v.da < poi), somma = l => l.reduce((s, v) => s + v.t, 0), netto = somma(qui.filter(v => v.attiva)), ferme = somma(qui.filter(v => !v.attiva));
    const attesa = netto > 0 && ferme > 2 && Math.abs(g.t - netto - ferme) < 3 ? g.t - netto : 0; // solo se vasche e attese spiegano tutto il giro
    if (attesa) attese++; T.push({ d: g.d, t: g.t - attesa, recupero: attesa, fc: g.fc, vasche: Math.abs(netto + attesa - g.t) < 1.5 ? qui.filter(v => v.attiva) : [] }); // vasca per vasca solo se tornano col giro
  });
  if (!T.length) return null; const d = T.reduce((s, x) => s + x.d, 0), t = T.reduce((s, x) => s + x.t, 0);
  return { attese, T, totale: { distanza_m: tondo(d), tempo_nuotato: minuti(t), passo_medio_netto: minuti(t / d * 100) + '/100m', recuperi_totali: minuti(T.reduce((s, x) => s + x.recupero, 0)) },
    tratti: T.map((x, i) => ({ n: i + 1, distanza_m: tondo(x.d), tempo: minuti(x.t), passo: minuti(x.t / x.d * 100) + '/100m', fc_media: x.fc, ...vasche(x), recupero_dopo: x.recupero ? minuti(x.recupero) : undefined })) };
}
export const zone = z => { const l = (Array.isArray(z) ? z : []).map((x, i) => typeof x === 'number' ? ['Z' + (i + 1), x] : [x?.id, x?.secs]).filter(x => /^Z\d/.test(x[0]) && x[1] > 0); return l.length ? Object.fromEntries(l.map(x => [x[0], minuti(x[1])])) : undefined };
export function scrivi(modello, sistema, messaggio, limite = 110000) {
  const casa = fs.mkdtempSync(path.join(os.tmpdir(), 'analisi-')); // cartella vuota: niente file del repo, niente strumenti
  return new Promise((ok, no) => {
    const p = spawn(CLAUDE, ['-p', '--model', modello, '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence', '--output-format', 'json', '--effort', 'high', '--system-prompt', sistema], { cwd: casa, env: { PATH: process.env.PATH, HOME: casa, CLAUDE_CODE_OAUTH_TOKEN: TOKEN, DISABLE_AUTOUPDATER: '1' }, stdio: ['pipe', 'pipe', 'ignore'] });
    let o = ''; const tm = setTimeout(() => p.kill('SIGKILL'), limite);
    p.stdout.on('data', d => o += d); p.stdin.on('error', () => { }); p.on('error', () => { clearTimeout(tm); no(new Error('Claude non parte')) });
    p.on('close', () => {
      clearTimeout(tm); let j = null; try { j = JSON.parse(o); if (Array.isArray(j)) j = j.find(x => x.type === 'result') } catch (e) { }
      if (!j) return no(new Error('Claude non ha risposto'));
      if (j.is_error || typeof j.result !== 'string') return no(new Error('Claude ha dato un errore' + (Number.isInteger(j.api_error_status) ? ' ' + j.api_error_status : '')));
      ok(j.result);
    });
    p.stdin.end(messaggio);
  });
}
/* testo cifrato con la chiave pubblica dell'app (la stessa di battiti.mjs): si può stampare nei log, che sono pubblici */
export async function cifra(o) {
  const E = { name: 'ECDH', namedCurve: 'P-256' }, PUB = fs.readFileSync(new URL('battiti.mjs', import.meta.url), 'utf8').match(/PUB = '([^']+)'/)[1], pub = await w.subtle.importKey('raw', Buffer.from(PUB, 'base64'), E, false, []), e = await w.subtle.generateKey(E, true, ['deriveBits']);
  const k = await w.subtle.importKey('raw', await w.subtle.digest('SHA-256', await w.subtle.deriveBits({ name: 'ECDH', public: pub }, e.privateKey, 256)), 'AES-GCM', false, ['encrypt']), iv = w.getRandomValues(new Uint8Array(12));
  const c = await w.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(o).padEnd(8192)));
  return Buffer.concat([Buffer.from(await w.subtle.exportKey('raw', e.publicKey)), iv, Buffer.from(c)]).toString('base64');
}
