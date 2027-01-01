{
  const $ = i => document.getElementById(i), di = t => { $('esito').textContent = t };
  fetch('script.txt', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.text() }).then(t => { $('codice').textContent = t; $('copia').disabled = false }).catch(() => { $('copia').textContent = 'Script non caricato: ricarica la pagina' });
  $('copia').onclick = async e => {
    const b = e.target;
    try { await navigator.clipboard.writeText($('codice').textContent); b.textContent = 'Copiato' }
    catch { document.querySelector('details').open = true; getSelection().selectAllChildren($('codice')); b.textContent = 'Selezionato: ora premi Cmd + C' }
    setTimeout(() => b.textContent = 'Copia lo script', 4000);
  };
  /* controlla l'indirizzo dello script e, se risponde, prepara il QR per l'iPhone */
  if ($('prova')) $('prova').onclick = async () => {
    const s = $('url').value.trim(), id = s.match(/\/s\/([\w-]{40,})\/exec/)?.[1]; $('qr').innerHTML = '';
    if (!id) return di(/\/dev\b/.test(s) ? 'Questo è l’indirizzo di prova (/dev). Serve quello che termina con /exec.' : /\/edit|\/home/.test(s) ? 'Questo è l’indirizzo del progetto. Serve l’URL dell’app web, che termina con /exec.' : 'Questo indirizzo non è completo. Deve terminare con /exec.');
    di('Controllo…'); $('prova').disabled = true; let r;
    try { r = await (await fetch(`https://script.google.com/macros/s/${id}/exec`, { method: 'POST', credentials: 'omit', signal: AbortSignal.timeout(45000), body: JSON.stringify({ tool: 'tutto', input: {} }) })).json() }
    catch { return di(navigator.onLine ? 'Lo script non risponde. Controlla che in “Chi può accedere” ci sia “Chiunque” e di aver dato il permesso (passi 3 e 4).' : 'Sei senza rete. Riprova quando torna.') }
    finally { $('prova').disabled = false }
    if (r?.code === 'bad_request' || r?.ok && r.payload?.app !== 'lista') return di('Questo è l’indirizzo di un altro script, forse quello dei turni o delle spese. Serve quello nuovo della lista.');
    if (!r?.ok) return di('Lo script ha dato un errore: ' + String(r?.message || r?.code || 'sconosciuto').slice(0, 160));
    di('Funziona: l’app è collegata al tuo foglio Google.');
    $('dopo').textContent = 'Inquadra questo codice con la fotocamera dell’iPhone.';
    const q = qrcode(0, 'L'); q.addData(new URL('./', location.href).href + '#k=' + id); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  };
}
