/* La schermata della lista. I dati passano da dati.js, le categorie da categorie.js. */
{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let cose = [], impara = {}, fresche = [], scelta = null, indietro = null, timer;
const nuovoId = () => 'cose/' + Date.now().toString(36) + '-' + crypto.randomUUID().slice(0, 8);
const chiave = nome => 'impara/' + (key(nome) || 'x').replace(/ /g, '-').slice(0, 80);
const categoria = nome => { const c = impara[chiave(nome)]; return byId[c] ? c : categorize(nome) };
const dati = ({ p, ...d }) => d;
const split = t => t.split(/,(?!\d)|;/).map(x => x.trim()).filter(x => plain(x));

const riga = x => `<li class="${x.done ? 'done' : ''} ${fresche.includes(x.p) ? 'new' : ''}" data-p="${esc(x.p)}"><button type="button" class="ck" role="checkbox" aria-checked="${!!x.done}" aria-label="${esc(x.name)}"><span><svg viewBox="0 0 24 24"><path d="M4 12l6 6L20 6"/></svg></span></button><button type="button" class="ed" aria-label="Modifica ${esc(x.name)}"><b>${esc(x.name)}</b><em>${esc(x.qty)}</em></button></li>`;
function disegna(docs) {
  cose = []; impara = {};
  for (const [p, d] of Object.entries(docs)) if (p.startsWith('cose/')) cose.push({ ...d, p, cat: byId[d.cat] ? d.cat : 'altro' }); else if (d.c) impara[p] = d.c;
  cose.sort((a, b) => a.ts - b.ts);
  const todo = cose.filter(x => !x.done), done = cose.filter(x => x.done);
  $('count').textContent = todo.length === 1 ? '1 da prendere' : todo.length + ' da prendere';
  $('list').innerHTML = (todo.length ? '' : `<div id="empty"><strong>${done.length ? 'Avete preso tutto' : 'La lista è vuota'}</strong>Scrivi qui sopra la prossima cosa che manca.</div>`)
    + CATS.map(([id, nome, c]) => { const l = todo.filter(x => x.cat === id); return l.length ? `<section style="--c:${c}"><h2><i></i>${nome}</h2><ul>${l.map(riga).join('')}</ul></section>` : '' }).join('')
    + (done.length ? `<div class="cart"><h2>Nel carrello</h2><button type="button" class="txt" id="clear">Togli i presi</button></div><ul>${done.map(riga).join('')}</ul>` : '');
  fresche = [];
}
function stato({ coda, errore, pronto }) {
  const c = errore?.code, t = c === 'altro_script' ? 'Questo è il collegamento di un’altra app. Serve quello della lista: lo trovi nella guida, dal Mac.'
    : c === 'muto' ? (navigator.onLine ? 'Google non risponde.' : 'Sei senza rete.') + (coda ? ' Le modifiche sono salvate qui e partono appena possibile.' : pronto ? ' Vedi l’ultima lista salvata.' : ' Riprova quando torna.')
      : errore ? 'Lo script su Google ha dato un errore: ' + (errore.message || c) : pronto ? '' : 'Carico la lista…';
  $('stato').hidden = !t; $('stato').textContent = t;
}
/* annulla: le operazioni che rimettono le cose com'erano */
function avviso(testo, annulla) { indietro = annulla || null; $('toast').firstChild.textContent = testo; $('undo').hidden = !annulla; $('toast').hidden = false; clearTimeout(timer); timer = setTimeout(() => $('toast').hidden = true, 6000) }
const rimetti = l => l.map(x => ({ op: 'set', p: x.p, d: dati(x) }));

function suggerisci() { const l = split($('new').value); $('hint').textContent = l.length ? 'Va in ' + [...new Set(l.map(t => byId[categoria(parse(t).name)][1]))].join(', ') : '' }
$('new').oninput = () => { suggerisci(); L.set('bozza', $('new').value) };
$('add').onsubmit = e => {
  e.preventDefault(); const l = split($('new').value).slice(0, 50); if (!l.length) return; const ops = [], gia = [], viste = new Map(cose.map(x => [key(x.name), x])); let n = Date.now();
  for (const t of l) {
    const q = parse(t), nome = cap(q.name).slice(0, 100), k = key(nome), o = viste.get(k);
    if (o) { if (!o.done) gia.push(o.name); ops.push({ op: 'upd', p: o.p, d: { done: false, ...(q.qty && { qty: q.qty }) } }); fresche.push(o.p) }
    else { const x = { name: nome, qty: q.qty, cat: categoria(nome), done: false, ts: n++ }, p = nuovoId(); ops.push({ op: 'set', p, d: x }); viste.set(k, { ...x, p }); fresche.push(p) }
  }
  Dati.metti(ops); if (gia.length) avviso([...new Set(gia)].join(', ') + ': già in lista');
  $('new').value = ''; $('new').oninput(); $('new').focus(); document.querySelector('li.new')?.scrollIntoView({ block: 'center' });
};
$('list').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'clear') { const l = cose.filter(x => x.done); Dati.metti(l.map(x => ({ op: 'del', p: x.p }))); return avviso('Prodotti presi tolti', rimetti(l)) }
  const x = cose.find(y => y.p === b.closest('li').dataset.p); if (!x) return;
  if (b.className === 'ck') return Dati.metti([{ op: 'upd', p: x.p, d: { done: !x.done } }]);
  scelta = x; $('e-name').value = x.name; $('e-qty').value = x.qty || ''; $('e-cat').value = x.cat; $('dlg').showModal();
};
$('e-cat').innerHTML = CATS.map(c => `<option value="${c[0]}">${c[1]}</option>`).join('');
$('form').onsubmit = e => {
  e.preventDefault(); const x = scelta, nome = $('e-name').value.trim(), c = $('e-cat').value; if (!plain(nome)) return; $('dlg').close();
  const spostata = c !== x.cat, d = { name: nome, qty: $('e-qty').value.trim(), cat: spostata || nome === x.name ? c : categoria(nome) };
  Dati.metti([{ op: 'upd', p: x.p, d }, ...(spostata ? [{ op: 'set', p: chiave(nome), d: { c } }] : [])]);
  if (spostata) avviso('Me lo ricordo: ' + nome + ' va in ' + byId[c][1]);
};
$('del').onclick = () => { const x = scelta; $('dlg').close(); Dati.metti([{ op: 'del', p: x.p }]); avviso(x.name + ' eliminato', rimetti([x])) };
$('close').onclick = () => $('dlg').close();
$('undo').onclick = () => { if (indietro?.length) Dati.metti(indietro); $('toast').hidden = true };
$('altro').onclick = async () => {
  if (navigator.share) try { await navigator.share({ title: 'Lista della spesa', url: Dati.link() }); return } catch (e) { if (e?.name === 'AbortError') return }
  avviso(await Dati.copia() ? 'Link copiato: aprilo in Safari sull’altro telefono' : 'Non riesco a copiare il link');
};

function apri() { document.body.classList.remove('chiusa'); $('collega').hidden = true; $('new').value = L.get('bozza') || ''; suggerisci(); Dati.invito(); Dati.avvia(disegna, stato) }
$('collega').onsubmit = e => { e.preventDefault(); if (Dati.collega($('k-link').value)) apri(); else $('k-err').textContent = 'Questo link non è completo. Copialo di nuovo dalla guida o dall’altro telefono.' };
if (Dati.collegata()) apri(); else $('collega').hidden = false;
}
