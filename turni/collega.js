document.getElementById('copia').onclick = async e => {
  const t = document.getElementById('codice').textContent, b = e.target;
  try { await navigator.clipboard.writeText(t); b.textContent = 'Copiato' }
  catch { const r = document.createRange(); r.selectNodeContents(document.getElementById('codice')); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Selezionato: ora premi Cmd + C' }
  setTimeout(() => b.textContent = 'Copia lo script', 4000);
};
