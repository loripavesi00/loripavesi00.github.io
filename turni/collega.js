document.getElementById('copia').onclick = async e => {
  const t = document.getElementById('codice').textContent, b = e.target;
  try { await navigator.clipboard.writeText(t); b.textContent = 'Copiato' }
  catch { const r = document.createRange(); r.selectNodeContents(document.getElementById('codice')); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Selezionato: ora premi Cmd + C' }
  setTimeout(() => b.textContent = 'Copia lo script', 4000);
};

/* controlla l'indirizzo dello script e, se risponde, prepara il QR per l'iPhone */
(() => {
  const $ = i => document.getElementById(i), di = t => { $('esito').textContent = t };
  const giorno = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) + 'T00:00:00' };
  $('prova').onclick = async () => {
    const s = $('url').value.trim(), id = s.match(/\/s\/([\w-]{40,})\/exec/)?.[1]; $('qr').innerHTML = '';
    if (!id) return di(/\/dev\b/.test(s) ? 'Questo è l’indirizzo di prova (/dev). Serve quello che termina con /exec.' : /\/edit|\/home/.test(s) ? 'Questo è l’indirizzo del progetto. Serve l’URL dell’app web, che termina con /exec.' : 'Questo indirizzo non è completo. Deve terminare con /exec.');
    di('Controllo…'); $('prova').disabled = true; let r;
    const chiedi = async (tool, input) => (await fetch(`https://script.google.com/macros/s/${id}/exec`, { method: 'POST', credentials: 'omit', signal: AbortSignal.timeout(45000), body: JSON.stringify({ tool, input }) })).json();
    let chi = '';
    try { [r, chi] = await Promise.all([chiedi('list_events', { startTime: giorno(-31), endTime: giorno(31), names: ['mattino', 'mattina', 'pomeriggio', 'notte', 'straord. mattino', 'riposo', 'ferie', 'permesso', 'malattia'] }), chiedi('account').then(a => a?.payload?.nome || '', () => '')]) }
    catch { return di(navigator.onLine ? 'Lo script non risponde. Controlla che in “Chi può accedere” ci sia “Chiunque” e di aver dato il permesso sul calendario (passi 3 e 4).' : 'Sei senza rete. Riprova quando torna.') }
    finally { $('prova').disabled = false }
    if (r?.code === 'needs_reauth') return di('Lo script risponde, ma è la versione vecchia. Rifai i passi da 1 a 4 scegliendo “Nuova versione”, poi ricontrolla.');
    if (!r?.ok) return di('Lo script ha dato un errore: ' + String(r?.message || r?.code || 'sconosciuto').slice(0, 160));
    const n = r.payload.events.length;
    if (!n) return di(chi ? `Lo script funziona, ma è collegato al calendario di ${chi}, dove non ci sono turni. Se i turni sono in un altro account, entra in una finestra in incognito solo con quello e rifai i passi da 1 a 4 con “Nuovo progetto”.` : 'Lo script funziona, ma in questo calendario non ci sono turni. Forse è in un altro account Google.');
    try { localStorage.setItem('turni.conf', JSON.stringify({ id })); ['eventi', 'db', 'file', 'copia', 'note'].forEach(k => localStorage.removeItem('turni.' + k)) } catch { }
    /* lo script nuovo sa leggere anche il file Presenze */
    let f = null, errore = ''; try { const x = await chiedi('file', {}); f = x?.ok ? x.payload : null; errore = x?.code === 'bad_request' ? 'vecchio' : x?.message || '' } catch { errore = 'nessuna risposta' }
    const cal = `${n === 1 ? '1 turno' : n + ' turni'} nel calendario${chi && ' di ' + chi}`;
    di(f && !f.manca ? `Funziona: ho trovato ${cal} e il file Presenze, salvato ${new Date(f.salvato).toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.` : f ? `Ho trovato ${cal}, ma non il file Presenze su questo Google Drive. Salva una volta il file Presenze, poi ricontrolla.` : errore === 'vecchio' ? `Ho trovato ${cal}, ma è ancora pubblicata la versione vecchia dello script. Rifai il passo 4 scegliendo “Nuova versione”.` : `Ho trovato ${cal}, ma lo script non riesce a leggere il file Presenze. Rifai il passo 3, poi ricontrolla. (${errore.slice(0, 120)})`);
    $('dopo').textContent = 'Inquadra questo codice con la fotocamera dell’iPhone.';
    const q = qrcode(0, 'L'); q.addData(new URL('./', location.href).href + '#k=' + id); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  };
})();
