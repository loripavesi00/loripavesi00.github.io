/* Legge voce, importo e scadenza da una bolletta, tutto sul telefono: niente viene inviato.
   Un PDF normale contiene il testo; una scansione o una foto si leggono come immagine (cartella ocr, scaricata solo quando serve). */
const G = String.raw`(\d{1,2})[/.\-](\d{1,2})[/.\-](20\d\d)`, N = String.raw`(\d{1,3}(?:\.\d{3})+,\d\d|\d+,\d\d)(?!\d)`;
const VOCI = {
  luce: /energia elettrica|\bkwh\b|bolletta luce/gi, gas: /\bgas naturale|consumi gas|servizio gas|ufficio gas|\bsmc\b|\bpdr\b|fornitura (di )?gas/gi,
  acqua: /servizio idrico|acquedotto|fognatura|depurazione/gi, tributi: /\btari\b|tassa (sui )?rifiuti/gi, fibra: /\bfibra\b|\bftth\b|abbonamento internet/gi
};
/* dal più sicuro al meno sicuro; tra parola e valore ci può essere un a capo */
const SCADE = [`da pagare\\s+entro\\s+(?:il\\s+)?${G}`, `(?:data\\s+(?:di\\s+)?)?scadenza(?:\\s+pagamento)?[\\s:|]{1,12}${G}`, `(?:entro|scade)\\s+il\\s+${G}`];
const COSTA = [`totale\\s+da\\s+pagare\\s+entro\\s+(?:il\\s+)?[\\d/.\\-]+[\\s€:|]{1,12}${N}`, `(?:totale|importo)\\s+da\\s+pagare[\\s€:|]{1,12}${N}`, `totale\\s+(?:bolletta|fattura|documento|avviso)[\\s€:|]{1,12}${N}`, `importo(?:\\s+di)?[\\s€:|]{1,12}${N}`];
const primo = (t, l) => { for (const r of l) { const m = t.match(new RegExp(r, 'i')); if (m) return m } return null };

export function capisci(testo) {
  const t = testo.replace(/[\u00a0\t]/g, ' '), d = primo(t, SCADE), c = primo(t, COSTA);
  const conta = Object.entries(VOCI).map(([k, r]) => [k, (t.match(r) || []).length]).sort((a, b) => b[1] - a[1]);
  let data = ''; if (d) { const g = new Date(Date.UTC(+d[3], d[2] - 1, +d[1])); if (g.getUTCMonth() === d[2] - 1) data = g.toISOString().slice(0, 10) }
  return { voce: conta[0][1] && conta[0][1] > conta[1][1] ? conta[0][0] : '', importo: c ? Math.round(+c[1].replace(/\./g, '').replace(',', '.') * 100) : 0, data };
}
const completa = r => r.voce && r.importo && r.data;

async function immagini(fogli) {
  const { createWorker } = (await import('./ocr/tesseract.js')).default, qui = new URL('ocr/', import.meta.url).href;
  const w = await createWorker('ita', 1, { workerPath: qui + 'lavoro.js', corePath: qui + 'motore.js', langPath: qui.slice(0, -1), workerBlobURL: false, cacheMethod: 'none' });
  let t = '';
  try { for await (const c of fogli) { t += '\n' + (await w.recognize(c)).data.text; c.width = 0; if (completa(capisci(t))) break } } finally { w.terminate() }
  return t;
}
const tela = (l, a) => { const c = document.createElement('canvas'); c.width = l; c.height = a; return c };

export async function leggiBolletta(file, apriPdf) {
  if (file.type !== 'application/pdf') {
    const b = await createImageBitmap(file), k = Math.min(1, 2400 / Math.max(b.width, b.height)), c = tela(b.width * k, b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    return capisci(await immagini([c]));
  }
  const lavoro = await apriPdf(new Uint8Array(await file.arrayBuffer()));
  try {
    const D = await lavoro.promise; let t = '';
    for (let n = 1; n <= D.numPages; n++) {
      let y = null; for (const i of (await (await D.getPage(n)).getTextContent()).items) { if (y !== null && Math.abs(i.transform[5] - y) > 2) t += '\n'; y = i.transform[5]; t += i.str }
      t += '\n';
    }
    if (t.replace(/\s/g, '').length > 80) return capisci(t);
    return capisci(await immagini((async function* () {
      for (let n = 1; n <= Math.min(D.numPages, 3); n++) { const g = await D.getPage(n), v = g.getViewport({ scale: 1700 / g.getViewport({ scale: 1 }).width }), c = tela(v.width, v.height); await g.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; yield c }
    })()));
  } finally { lavoro.destroy() }
}
