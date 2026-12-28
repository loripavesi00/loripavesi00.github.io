{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CATS={affitto:['Affitto','M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6'],fibra:['Fibra','M4 10a12 12 0 0 1 16 0M7 13.500a7.500 7.500 0 0 1 10 0M10 17a3 3 0 0 1 4 0M12 20h.01'],luce:['Luce','M13 2 5 14h6l-1 8 8-12h-6z'],acqua:['Acqua','M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z'],gas:['Gas','M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z'],tributi:['Tari e tributi','M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6'],spesa:['Spesa','M3 4h3l2 11h10l2-8H7M9 20h.01M17 20h.01'],cene:['Cene fuori','M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 9h4'],altro:['Altro','M5 12h.01M12 12h.01M19 12h.01']};
const cat=c=>CATS[c]?c:'altro',svg=c=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CATS[cat(c)][1]}"/></svg>`,ic=c=>`<span class="ic">${svg(c)}</span>`;
const nf=new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',useGrouping:'always'}),n0=new Intl.NumberFormat('it-IT',{maximumFractionDigits:0,useGrouping:'always'});
const eur=c=>nf.format((+c||0)/100),eu0=c=>n0.format((+c||0)/100)+' €';
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),today=()=>iso(new Date());
const pd=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,b-1,c||1)};
const madd=(m,n)=>iso(new Date(+m.slice(0,4),+m.slice(5,7)-1+n,1)).slice(0,7);
const dadd=(d,n,day)=>{const m=madd(d,n),last=new Date(+m.slice(0,4),+m.slice(5,7),0).getDate();return m+'-'+p2(Math.min(day||+d.slice(8),last))};
const mname=(m,o)=>pd(m).toLocaleDateString('it-IT',o||{month:'long',year:'numeric'}),cap=s=>s[0].toUpperCase()+s.slice(1);
const dname=d=>pd(d).toLocaleDateString('it-IT',{day:'numeric',month:'long'});
const ildi=d=>(/-(08|11)$/.test(d)?'l’':'il ')+dname(d);
const money=s=>{s=String(s).replace(/[€\s]|,$/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return /^\d+(\.\d{1,2})?$|^\.\d{1,2}$/.test(s)?Math.round(+s*100):NaN};
const inp=c=>c?(c/100).toFixed(2).replace('.',','):'';
let db=null,E=[],R=[],P=[],S={a:'Persona 1',b:'Persona 2',share:50},month=today().slice(0,7),tab='casa',ed=null,loaded={},tt;
const ready=()=>loaded.spese&&loaded.ricorrenti&&loaded.rimborsi;
const nm=w=>w==='b'?S.b:S.a;
// Solo spesa e cene hanno un pagante: per le altre voci ognuno versa la sua quota, quindi non toccano il saldo.
const solo=c=>c==='spesa'||c==='cene',who=e=>solo(cat(e.cat))?nm(e.paidBy):'ognuno la sua quota';
const partA=e=>Math.round(e.amount*(e.shareA??50)/100);
const balance=()=>E.filter(e=>solo(cat(e.cat))).reduce((t,e)=>t+(e.paidBy==='b'?-partA(e):e.amount-partA(e)),0)+P.reduce((t,p)=>t+(p.from==='b'?-p.amount:p.amount),0);
const sum=l=>l.reduce((t,e)=>t+e.amount,0);
/* Solo affitto e fibra si ripetono, con lo stesso importo ogni mese. */
const FISSE=['affitto','fibra'],BASE=['luce','gas','acqua','tributi'];
const fissa=r=>FISSE.includes(cat(r.cat))&&+r.every>0&&!!r.next&&r.amount>0&&(r.auto??+r.every===1);
/* Luce, gas, acqua e fibra hanno l'addebito in banca: il giorno della scadenza le registra l'app. Affitto (bonifico), Tari e le voci aggiunte si segnano a mano. */
const inBanca=r=>['luce','gas','acqua','fibra'].includes(cat(r.cat));
/* Una bolletta aggiunta è un documento in "ricorrenti" con bolletta:true, importo e scadenza (next).
   Vale come bolletta anche una voce della versione di prima con data e importo scritti a mano e mai registrata. */
const daPagare=r=>r.bolletta?!!r.next:!FISSE.includes(cat(r.cat))&&!!r.next&&r.amount>0&&!E.some(e=>e.recId===r.id);
const daFare=t=>[...R.filter(r=>fissa(r)&&!inBanca(r)),...R.filter(r=>daPagare(r)&&!inBanca(r))].filter(r=>vicina(r.next,t)).sort((x,y)=>x.next<y.next?-1:1);
const bollette=()=>R.filter(daPagare).sort((x,y)=>x.next<y.next?-1:1);
const label=e=>e.desc||CATS[cat(e.cat)][0];
const breve=d=>pd(d).toLocaleDateString('it-IT',{day:'numeric',month:'short'});
const GRAFFA='M20 11l-8.500 8.500a5 5 0 0 1-7-7L13 4a3.500 3.500 0 0 1 5 5l-8.500 8.500a2 2 0 0 1-3-3L14 7';
const icona=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const vicina=(d,t=today())=>d<=iso(new Date(pd(t).getTime()+14*864e5+36e5));
const quando=(d,t=today())=>d<t?'scaduta '+ildi(d):d===t?'scade oggi':'scade '+ildi(d);
/* I pulsanti di "Bollette e casa": k è la categoria, oppure l'id della voce aggiunta a mano. */
function voci(){
 const via=S.tolte||[],V=R.filter(r=>!r.bolletta),mie=V.filter(r=>!FISSE.includes(cat(r.cat))&&!solo(cat(r.cat))&&(r.desc||cat(r.cat)==='altro'));
 return [...FISSE.flatMap(c=>{const a=V.filter(r=>cat(r.cat)===c);return a.length?a.map(r=>({k:r.id,c,r,fissa:true,nome:label(r)})):via.includes(c)?[]:[{k:c,c,fissa:true,nome:CATS[c][0]}]}),
  ...BASE.filter(c=>{const a=V.filter(r=>cat(r.cat)===c);return a.some(r=>!r.desc)||!a.length&&!via.includes(c)}).map(c=>({k:c,c,nome:c==='tributi'?'Tari':CATS[c][0]})),
  ...mie.map(r=>({k:r.id,c:cat(r.cat),r,mia:true,nome:label(r)}))];
}
const trova=k=>voci().find(v=>v.k===k);
const sua=(v,x)=>{const mie=voci().filter(m=>m.mia),di=m=>x.voce===m.k||x.recId===m.k||x.id===m.k;return v.mia?di(v):v.fissa&&v.r?x.recId===v.k||cat(x.cat)===v.c&&!x.recId:cat(x.cat)===v.c&&!mie.some(di)};
const sue=v=>bollette().filter(b=>sua(v,b)),storia=v=>E.filter(e=>sua(v,e)).sort((x,y)=>x.date<y.date?1:-1);
/* La stessa bolletta c'è già? Per scadenza, oppure per importo se una delle due è stata scritta senza scadenza. */
const vicine=(a,b)=>Math.abs(pd(a)-pd(b))<45*864e5;
const doppia=(v,m,d,spesa)=>sue(v).find(b=>b.next===d&&b.amount===m)||storia(v).find(e=>e.due===d&&e.amount===m)||sue(v).find(b=>spesa?b.amount===m&&vicine(b.next,d):b.next===d)||storia(v).find(e=>e.due===d||e.amount===m&&vicine(e.date,d)&&(spesa||!e.due));
/* Il primo Salva avvisa, il secondo salva comunque. */
const avvisata=(q,v,m,d,spesa)=>{
 const x=v&&q.sicuro!==m+d&&doppia(v,m,d,spesa);if(!x)return false;
 q.sicuro=m+d;$('ferr').textContent=`C’è già ${label(x)} ${eur(x.amount)}, ${x.next?quando(x.next):'registrata '+ildi(x.date)}. Se è un’altra, premi di nuovo Salva.`;return true;
};
const riga=(c,t,s,n,a,e)=>`<li class="${e?.pdf?'conpdf':''}"><button ${a}>${ic(c)}<span><b>${t}</b><small>${s}</small></span><span class="num">${n}</span></button>${tastoPdf(e)}</li>`;
const tastoPdf=e=>e?.pdf?`<button type="button" class="pdf" data-act="vediFile" data-id="${esc(e.id)}" aria-label="Apri il PDF: ${esc(label(e))}">${icona(GRAFFA)}PDF</button>`:'';
const gruppo=(t,n,r)=>r.length?`<div class="row sp gt"><h2>${t}</h2><span>${n}</span></div><ul class="carta">${r.join('')}</ul>`:'';
/* Riscrive un pezzo di pagina solo se è cambiato: rifare i pulsanti mentre li si tocca fa perdere il tocco. */
const pezzi=new Proxy({},{set(o,id,h){if(o[id]!==h){o[id]=h;$(id).innerHTML=h}return true}});
let inAttesa=false;const ridisegna=()=>{if(inAttesa)return;inAttesa=true;queueMicrotask(()=>{inAttesa=false;render()})};
function render(){
 const t=today();
 document.querySelectorAll('[data-tab]').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 document.querySelectorAll('[data-view]').forEach(v=>v.hidden=v.dataset.view!==tab);
 if(!ready())return;
 const b=balance();$('bal').textContent=b?`${nm(b>0?'b':'a')} deve ${eur(Math.abs(b))} a ${nm(b>0?'a':'b')}`:'Siete in pari';$('settleb').hidden=!b;
 schede(t);scadenze(t);spese();
}
/* Casa: in grande quello che va pagato a mano entro due settimane, sotto una scheda per voce con costo e scadenza. */
const mancano=(d,t)=>{const n=Math.round((pd(d)-pd(t))/864e5);return n<-1?`scaduta da ${-n} giorni`:n===-1?'scaduta ieri':n===0?'oggi':n===1?'domani':`tra ${n} giorni`};
const fatto=r=>cat(r.cat)==='affitto'?'Pagato':'Pagata';
function schede(t){
 const D=daFare(t),V=voci();
 pezzi.dafare=D.map(r=>`<div class="prossima"><button class="apri" data-act="apriBolletta" data-id="${esc(r.id)}"><span class="row sp"><span class="row">${ic(r.cat)}<b>${esc(cat(r.cat)==='tributi'&&!r.desc?'Tari':label(r))}</b></span><span class="tra">${mancano(r.next,t)}</span></span><b class="big">${eur(r.amount)}</b></button><span class="row sp"><span>${fissa(r)?'Bonifico entro '+ildi(r.next):cap(quando(r.next,t))}</span><button class="fatto" data-act="pagata" data-id="${esc(r.id)}">${fatto(r)}</button></span></div>`).join('');
 pezzi.fisse=V.map((v,i)=>{
  const f=v.fissa&&v.r&&fissa(v.r)?v.r:null;if(f&&D.includes(f))return;
  const b=v.fissa?f:sue(v).find(b=>!D.includes(b));if(!b&&!v.fissa&&sue(v).length)return;
  const e=!b&&storia(v)[0];
  return {d:b?b.next:'9',i,h:`<div class="scheda ${(b||e)?.pdf?'conpdf':''}"><button class="apri" data-act="voce" data-k="${esc(v.k)}"><span class="row sp">${ic(v.c)}<span class="quando">${b?breve(b.next):e?breve(e.date):''}</span></span><b>${esc(v.nome)}</b><b class="costo">${b||e?eur((b||e).amount):'–'}</b><small>${b?(inBanca(b)?'addebito automatico':f?'bonifico':'da pagare'):v.fissa?'da impostare':e?'ultima pagata':'nessuna bolletta'}</small></button>${tastoPdf(b||e)}</div>`}}).filter(Boolean).sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:x.i-y.i).map(x=>x.h).join('');
}
const carta=(b,t=today(),nome=label(b)+', ')=>`<div class="avviso ${inBanca(b)?'calmo':''}">${ic(b.cat)}<button type="button" class="apri" data-act="apriBolletta" data-id="${esc(b.id)}"><b>${esc(nome?nome+quando(b.next,t):cap(quando(b.next,t)))}</b><small>${eur(b.amount)}${inBanca(b)?', addebito automatico':''}</small></button>${tastoPdf(b)}${inBanca(b)?'':`<button type="button" data-act="pagata" data-id="${esc(b.id)}" aria-label="${esc(label(b))}: ${fatto(b).toLowerCase()}">${fatto(b)}</button>`}</div>`;
/* Le bollette aggiunte, più affitto e fibra dei prossimi tre mesi. */
function scadenze(t){
 const B=bollette(),per={};
 pezzi.paga=daFare(t).map(b=>carta(b,t)).join('');
 const metti=(r,d)=>(per[d<t?t.slice(0,7):d.slice(0,7)]??=[]).push({r,d});
 B.forEach(b=>metti(b,b.next));const fine=madd(t,2);
 for(const r of R.filter(fissa)){let d=r.next;for(let i=0;i<9&&d.slice(0,7)<=fine;i++){metti(r,d);d=dadd(d,+r.every,r.day)}}
 pezzi.arrivo=Object.keys(per).sort().map(m=>gruppo(cap(mname(m,{month:'long'}))+(m.slice(0,4)===t.slice(0,4)?'':' '+m.slice(0,4)),eur(per[m].reduce((s,x)=>s+x.r.amount,0)),
  per[m].sort((x,y)=>x.d<y.d?-1:1).map(({r,d})=>riga(r.cat,esc(label(r)),inBanca(r)?`${dname(d)}, automatico`:fissa(r)?`${dname(d)}, bonifico`:cap(quando(d,t)),eur(r.amount),fissa(r)?`data-act="voce" data-k="${esc(r.id)}"`:`data-act="apriBolletta" data-id="${esc(r.id)}"`,d===r.next?r:null)))).join('')
  +(B.length?'':'<div class="carta"><b>Nessuna bolletta in arrivo</b><p>Quando ne ricevi una, in Casa tocca Bolletta e scrivi importo e scadenza.</p><button data-tab="casa">Vai a Casa</button></div>');
}
let anno=false,filtro='';
const scelte=()=>E.filter(e=>e.date.startsWith(anno?month.slice(0,4)+'-':month));
function spese(){
 const y=month.slice(0,4),L=E.filter(e=>e.date.startsWith(y+'-')),ms=[...Array(12)].map((_,i)=>y+'-'+p2(i+1)),v=ms.map(m=>sum(L.filter(e=>e.date.startsWith(m)))),mx=Math.max(...v,1),k=v.filter(Boolean).length,M=scelte(),T=sum(M),A=M.reduce((s,e)=>s+partA(e),0);
 $('anno').textContent=y;
 pezzi.grafico=`<div class="row sp"><b>${anno?'Tutto il '+y:cap(mname(month,{month:'long'}))}</b><b class="big">${eur(T)}</b></div>${T?`<small class="mut">${esc(S.a)} ${eur(A)}, ${esc(S.b)} ${eur(T-A)}</small>`:''}<div class="chart">${ms.map((m,i)=>`<button data-act="gom" data-m="${m}" aria-pressed="${!anno&&m===month}" aria-label="${mname(m)}: ${eur(v[i])}"><i class="${v[i]?'':'zero'}" style="height:${v[i]?Math.max(3,v[i]/mx*84):3}px"></i>${mname(m,{month:'short'})[0].toUpperCase()}</button>`).join('')}</div>`;
 $('tutto').hidden=!k;$('tutto').innerHTML=anno?`Torna a ${mname(month,{month:'long'})}`:`Tutto il ${y}: ${eu0(sum(L))}, in media ${eu0(sum(L)/k)} al mese`;
 const by={};M.forEach(e=>{const c=cat(e.cat);by[c]=(by[c]||0)+e.amount});if(filtro&&!by[filtro])filtro='';
 pezzi.filtri=M.length?`<button data-act="cerca" aria-label="Cerca" aria-pressed="${!$('q').hidden}">${icona('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5')}</button>`+Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`<button data-act="filtra" data-c="${c}" aria-pressed="${c===filtro}">${svg(c)}<b>${c==='tributi'?'Tari':c==='cene'?'Cene':CATS[c][0]}</b><span>${n%100?eur(n):eu0(n)}</span></button>`).join(''):'';
 list(M);
}
function list(L=scelte()){
 const q=$('q').hidden?'':$('q').value.trim().toLowerCase(),t=today(),ieri=iso(new Date(pd(t).getTime()-12*36e5));
 const a=[...L,...(filtro?[]:P.filter(p=>p.date.startsWith(anno?month.slice(0,4)+'-':month)).map(p=>({...p,reimb:1})))].filter(e=>(!filtro||cat(e.cat)===filtro)&&(!q||(e.reimb?'rimborso '+nm(e.from):label(e)+' '+CATS[cat(e.cat)][0]+' '+who(e)+' '+inp(e.amount)).toLowerCase().includes(q))).sort((x,y)=>x.date===y.date?(y.ts||0)-(x.ts||0):x.date<y.date?1:-1);
 if(!a.length){pezzi.list=E.length?`<p class="mut nota">${q?'Nessuna spesa corrisponde alla ricerca.':'Nessuna spesa in questo '+(anno?'anno':'mese')+'.'}</p>`:'<div class="carta"><b>Cominciate da qui</b><p>Aggiungi la prima spesa dai pulsanti nella pagina Casa.</p><button data-tab="casa">Vai a Casa</button></div>';return}
 const g={};for(const e of a)(g[e.date]??=[]).push(e);
 const chi=w=>`<i class="ava ${w==='b'?'b':''}" aria-hidden="true">${esc(nm(w)[0]?.toUpperCase())}</i>${esc(nm(w))}`,quota=e=>(e.shareA??50)==50?'':`, ${+e.shareA}% ${esc(S.a)}`;
 pezzi.list=Object.entries(g).map(([d,r])=>gruppo(d===t?'Oggi':d===ieri?'Ieri':cap(pd(d).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',...(anno?{month:'long'}:{})})),'',r.map(e=>e.reimb
  ?`<li><button data-act="edreimb" data-id="${esc(e.id)}"><span class="ic">${icona('M4 8h15l-4-4M20 16H5l4 4')}</span><span><b>Rimborso</b><small>Da ${esc(nm(e.from))} a ${esc(nm(e.from==='a'?'b':'a'))}</small></span><span class="num">${eur(e.amount)}</span></button></li>`
  :riga(e.cat,esc(label(e)),solo(cat(e.cat))?chi(e.paidBy)+quota(e):quota(e).slice(2)||'Metà a testa',eur(e.amount),`data-act="edit" data-id="${esc(e.id)}"`,e)))).join('');
}
const radios=(n,o,v)=>o.map(([k,l])=>`<label><input type="radio" name="${n}" id="f-${n}-${k}" value="${k}" ${k===v?'checked':''}>${l}</label>`).join('');
const TT={new:'Nuova spesa',edit:'Modifica spesa',settle:'Registra rimborso',edreimb:'Modifica rimborso'};
const tastiera=()=>`<div class="tasti">${['1','2','3','4','5','6','7','8','9',',','0'].map(k=>`<button type="button" data-act="tasto" data-k="${k}"${k===','?' aria-label="Virgola"':''}>${k}</button>`).join('')}<button type="button" data-act="tasto" data-k="via" aria-label="Cancella una cifra"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6H9l-6 6 6 6h11zM12 10l4 4M16 10l-4 4"/></svg></button></div>`;
/* Inserimento rapido: importo sulla tastiera, poi il nome di chi ha pagato (o Salva) e la spesa è registrata. */
function rapido(kind,v){
 ed={kind,v,rap:true};const s=solo(cat(v.cat)),g=kind==='new'?gia(v.cat):'';
 $('form').innerHTML=`${capo(v.cat,esc(v.desc||(v.cat==='cene'?'Cena fuori':CATS[cat(v.cat)][0])),`${v.date===today()?'Oggi':cap(dname(v.date))}, ${+v.share===50?'a metà':`${esc(v.share)}% ${esc(S.a)}`}`)}
 <output id="cifra" aria-label="Importo" aria-live="polite"></output>${v.cat==='altro'&&kind==='new'?`<input name="desc" maxlength="80" placeholder="Che spesa è? (facoltativo)" aria-label="Descrizione, facoltativa" autocomplete="off" value="${esc(v.desc)}">`:''}
 ${tastiera()}
 ${g?`<p class="mut">${g}</p>`:''}<p class="err" id="ferr" role="alert"></p>
 ${s?`<div><p class="lab">Chi ha pagato?</p><div class="two chi"><button type="button" class="main" data-act="paga" data-p="a">${esc(S.a)}</button><button type="button" class="main" data-act="paga" data-p="b">${esc(S.b)}</button></div></div>`:'<div class="chi"><button class="main">Salva</button></div>'}
 <button type="button" class="link" data-act="cambia">Cambia data, quota o nome</button>`;
 cifra();$('dlg').className='foglio rapido';if(!$('dlg').open)$('dlg').showModal();$('dt').focus();
}
const cifra=()=>{const[i,d]=ed.v.amt.split(',');$('cifra').textContent=n0.format(+i||0)+(d===undefined?'':','+d)+' €';$('cifra').classList.toggle('zero',!ed.v.amt)};
function tasto(k){
 let a=ed.v.amt;if(ed.nuovo!==1&&ed.kind==='edbol'&&k!=='via')a='';ed.nuovo=1;
 if(k==='via')a=a.slice(0,-1);else if(k===',')a=a.includes(',')?a:(a||'0')+',';else if(a.includes(',')?a.split(',')[1].length<2:a.length<6)a=a==='0'?k:a+k;
 ed.v.amt=a;$('ferr').textContent='';cifra();
}
const chiudi='<button type="button" class="tondo" data-act="close" aria-label="Chiudi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
const capo=(c,t,s)=>`<div class="capo">${c?ic(c):''}<div><h2 id="dt" tabindex="-1">${t}</h2>${s?`<p class="mut">${s}</p>`:''}</div>${chiudi}</div>`;
function foglio(kind,v,h){ed={kind,v,sola:true};$('form').innerHTML=h;$('dlg').className='foglio';if(!$('dlg').open)$('dlg').showModal();$('dt').focus()}
const ultime=(v,tranne)=>{const u=storia(v).filter(e=>e!==tranne).slice(0,4);return u.length?`<div><p class="lab">Ultime pagate</p><ul class="carta">${u.map(e=>`<li class="${e.pdf?'conpdf':''}"><button type="button" data-act="edit" data-id="${esc(e.id)}"><span>${dname(e.date)}${e.date.slice(0,4)===today().slice(0,4)?'':' '+e.date.slice(0,4)}</span><span class="num">${eur(e.amount)}</span></button>${tastoPdf(e)}</li>`).join('')}</ul></div>`:''};
/* Quello che c'è già si legge soltanto; la tastiera esce con Modifica. */
const scheda=(x,riga,altro='')=>`<div class="letta"><b>${eur(x.amount)}</b><p>${riga}</p></div><div id="alleg" class="${x.pdf?'pieno':''}">${bottoneFile(x)}</div><p class="err" id="ferr" role="alert"></p>${altro}<button type="button" class="tenue grosso" data-act="modifica">Modifica</button>`;
function foglioDettaglio(b){
 const v=voci().find(v=>v.fissa?v.k===b.id:sua(v,b)),f=fissa(b),modo=inBanca(b)?'addebito automatico':f?'bonifico':'da pagare a mano';
 ed=null;
 foglio('dettaglio',{id:b.id,pdf:b.pdf,k:v?.k},capo(b.cat,esc(v?.nome||label(b)),f?`Ogni ${+b.every===1?'mese':b.every+' mesi'}`:'Bolletta in arrivo')
  +scheda(b,`${cap(quando(b.next))}, ${modo}`,inBanca(b)?'':`<button type="button" class="main grosso" data-act="pagata" data-id="${esc(b.id)}">${fatto(b)}</button>`)
  +(v?ultime(v):''));
}
function dettaglioSpesa(e,v){
 ed=null;
 foglio('dettaglio',{id:e.id,pdf:e.pdf},capo(e.cat,esc(label(e)),`${cap(ildi(e.date))}${e.date.slice(0,4)===today().slice(0,4)?'':' '+e.date.slice(0,4)}`)
  +scheda(e,`${solo(cat(e.cat))?'Ha pagato '+esc(nm(e.paidBy))+', ':''}${esc(S.a)} ${eur(partA(e))}, ${esc(S.b)} ${eur(e.amount-partA(e))}`)+(v?ultime(v,e):''));
}
/* La voce aperta: la bolletta in arrivo, se no l'ultima pagata. L'elenco serve solo quando in arrivo ce n'è più d'una. Per aggiungerne c'è il pulsante Bolletta. */
function foglioVoce(v){
 const a=v.fissa?v.r&&fissa(v.r)?[v.r]:[]:sue(v);if(a.length===1)return foglioDettaglio(a[0]);if(!a.length)return dettaglioSpesa(storia(v)[0],v);
 foglio('voce',{k:v.k},capo(v.c,esc(v.nome),a.length+' bollette in arrivo')+a.map(b=>carta(b,today(),'')).join('')+ultime(v));
}
/* Una bolletta: importo e scadenza, come sono scritti sulla carta. */
function foglioBolletta(kind,v){
 ed={kind,v,rap:true};const w=trova(v.k);
 $('form').innerHTML=`${capo(v.cat,esc(v.nome),kind==='edbol'?'Bolletta in arrivo':'Nuova bolletta')}
 <output id="cifra" aria-label="Importo" aria-live="polite"></output>${tastiera()}
 <div class="two"><label>Scadenza stampata<input id="f-date" name="date" type="date" value="${esc(v.date)}"></label><div class="lab">Bolletta<span id="alleg">${bottoneFile(v)}</span></div></div><p class="err" id="ferr" role="alert"></p>
 ${inBanca(v)?'<p class="mut">Addebito automatico: la registro io alla scadenza.</p><div class="chi"><button class="main">Salva</button></div>':'<div class="two chi"><button type="button" class="tenue" data-act="giaPagata">Già pagata</button><button class="main">Salva</button></div>'}
 ${kind==='edbol'?'<button type="button" class="link" data-act="eliminaBolletta">Elimina bolletta</button>':w&&storia(w).length?'<button type="button" class="link" data-act="vediVoce">Vedi le ultime pagate</button>':''}`;
 cifra();$('dlg').className='foglio rapido';if(!$('dlg').open)$('dlg').showModal();$('dt').focus();
}
async function salvaBolletta(pagata){
 const q=ed;if(!q||q.busy)return;const v=vals(),m=money(v.amt),er=t=>{$('ferr').textContent=t},ok=/^\d{4}-\d\d-\d\d$/.test(v.date);
 if(!(m>0))return er('Scrivi un importo valido, per esempio 45,90.');
 if(!ok&&!pagata)return er('Scegli la scadenza scritta sulla bolletta.');
 const b=v.id&&R.find(r=>r.id===v.id);if(v.id&&!b){$('dlg').close();return toast('Questa bolletta è già stata pagata o eliminata.')}
 if(!b&&avvisata(q,trova(v.k),m,ok?v.date:today(),!ok))return;
 q.busy=true;
 const n={...(b?strip(b):{cat:v.cat,desc:v.desc,bolletta:true,every:0,paidBy:'a',shareA:S.share,...(v.voce?{voce:v.voce}:{})}),amount:m,next:ok?v.date:'',day:ok?+v.date.slice(8):1},id=b?b.id:nuovoId();
 $('dlg').close();
 if(pagata)await paga({...n,id},b||null);
 else if(await run(()=>db.doc('ricorrenti/'+id).set(n)))toast(`${label(n)} ${eur(m)}, scade ${ildi(v.date)}`);
 if(q.file)allega(id,q.file);
}
/* Pagata: la bolletta diventa una spesa di oggi. L'id dipende da bolletta e scadenza: due telefoni insieme non la doppiano. */
async function paga(b,prima=b){
 if(fissa(b))return pagaAffitto(b);
 const p='spese/'+b.id+(b.next?'-'+b.next:''),vecchia=prima&&!prima.bolletta,e={cat:b.cat,desc:b.desc||'',amount:b.amount,date:today(),paidBy:b.paidBy||'a',shareA:b.shareA??50,ts:Date.now()};
 if(b.next)e.due=b.next;if(b.voce)e.voce=b.voce;if(b.pdf)e.pdf=b.pdf;if(vecchia)e.recId=b.id;
 if(await run(async()=>{await db.doc(p).set(e);if(vecchia)await db.doc('ricorrenti/'+b.id).update({next:'',every:0,pdf:null});else if(prima)await db.doc('ricorrenti/'+b.id).delete()}))
  toast(`${label(b)} ${eur(b.amount)}, pagata`,async()=>{await db.doc(p).delete();if(prima)await db.doc('ricorrenti/'+b.id).set(strip(prima))},'Annulla');
}
/* L'affitto conta nel mese della sua scadenza, anche se il bonifico parte qualche giorno prima. */
async function pagaAffitto(r){
 const p='spese/'+r.id+'-'+r.next,e={cat:r.cat,desc:r.desc||'',amount:r.amount,date:r.next,paidBy:r.paidBy||'a',shareA:r.shareA??50,ts:Date.now(),recId:r.id,due:r.next,...(r.pdf?{pdf:r.pdf}:{})};
 if(await run(async()=>{await db.doc(p).set(e);await db.doc('ricorrenti/'+r.id).update({next:dadd(r.next,+r.every,r.day),...(r.pdf?{pdf:null}:{})})}))
  toast(`${label(r)} di ${mname(r.next,{month:'long'})}, pagato`,async()=>{await db.doc(p).delete();await db.doc('ricorrenti/'+r.id).update({next:r.next,...(r.pdf?{pdf:r.pdf}:{})})},'Annulla');
}
async function eliminaBolletta(){
 const b=R.find(r=>r.id===ed.v.id);$('dlg').close();if(!b)return;
 if(await run(()=>b.bolletta?db.doc('ricorrenti/'+b.id).delete():db.doc('ricorrenti/'+b.id).update({next:'',every:0,pdf:null})))toast('Bolletta eliminata',()=>db.doc('ricorrenti/'+b.id).set(strip(b)));
}
/* I PDF che Claude mette in Drive, con nome "voce; importo; aaaa-mm-gg" e in più "; pagata" per quelle vecchie: li collego alla bolletta con quella scadenza, o la creo.
   Un file si archivia solo al giro dopo, quando la bolletta che lo contiene è già salvata su Google. L'id nasce dal file: due telefoni insieme non la doppiano. */
let prossimo=0,cerco=false;
async function arrivi(){
 if(cerco||!ready()||nomi===null||Date.now()<prossimo)return;cerco=true;prossimo=Date.now()+12e4;const nuove=[],finiti=[];let tolti=false;
 try{for(const f of await Dati.arrivi()){
  if([...R,...E].some(x=>x.pdf?.id===f.id)){finiti.push(f.id);continue}
  const [n='',a='',d='',p='']=f.nome.replace(/\.\w+$/,'').split(';').map(x=>x.trim()),m=money(a),v=voci().find(v=>v.nome.toLowerCase()===n.toLowerCase());
  if(!v||!(m>0)||!/^\d{4}-\d\d-\d\d$/.test(d)||iso(pd(d))!==d||!TIPI[f.tipo])continue;
  const pdf={id:f.id,nome:`${d} ${v.nome}.${TIPI[f.tipo]}`,tipo:f.tipo};
  if(v.fissa){
   /* una volta al mese: il PDF va sulla spesa di quel mese o, prima dell'addebito, sulla voce, che poi lo passa alla spesa */
   const u=storia(v).find(e=>e.date.slice(0,7)===d.slice(0,7)),e=u&&!u.pdf?u:null;
   if(u&&!e){finiti.push(f.id);continue}
   if(e)db.doc('spese/'+e.id).update({pdf});else if(p==='pagata')db.doc('spese/arr-'+f.id).set({...giaPagata(v,m,d),pdf});else if(v.r&&!v.r.pdf&&v.r.next.slice(0,7)===d.slice(0,7))db.doc('ricorrenti/'+v.r.id).update({pdf});else if(!v.r&&v.c==='fibra')db.doc('ricorrenti/arr-'+f.id).set({cat:v.c,desc:'',paidBy:'a',shareA:S.share,every:1,auto:true,amount:m,next:d,day:+d.slice(8),pdf});else continue;
  }else{
   /* stessa scadenza ma altro importo, e quella ha già il suo PDF: è un'altra bolletta */
   let x=doppia(v,m,d);if(x?.pdf&&x.amount!==m)x=null;
   if(x?.pdf){finiti.push(f.id);continue}
   if(x)db.doc((x.next?'ricorrenti/':'spese/')+x.id).update({pdf});
   else if(p==='pagata')db.doc('spese/arr-'+f.id).set({...giaPagata(v,m,d),pdf});
   else db.doc('ricorrenti/arr-'+f.id).set({...nuovaBolletta(v,m,d),pdf});
  }
  nuove.push(v.nome);
 }
 while(finiti.length){await Promise.all(finiti.splice(0,5).map(Dati.archivia));tolti=true}
 }catch(e){console.warn('arrivi',e?.code||e)}
 cerco=false;if(nuove.length||tolti)prossimo=0;if(tolti&&!nuove.length)setTimeout(arrivi,300);
 if(nuove.length)toast('Da Claude: '+(nuove.length>4?nuove.length+' bollette':nuove.join(', ')));
}
/* L'allegato sta in Drive: nella bolletta, e poi nella spesa, restano solo id, nome e tipo del file. */
const TIPI={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png'};
const inCorso=new Set();
const bottoneFile=v=>v.pdf?`<button type="button" class="tenue file" data-act="vediFile">${icona(GRAFFA)}Apri PDF</button>`:inCorso.has(v.id)?'<button type="button" class="tenue file" disabled>Carico…</button>'
 :!Dati.file()?`<button type="button" class="tenue file" data-act="scriptVecchio">${icona(GRAFFA)}Allega PDF</button>`
 :`<label class="tenue file">${icona(GRAFFA)}<span>${ed?.file?'File scelto':'Allega PDF'}</span><input id="f-file" type="file" accept="application/pdf,image/jpeg,image/png" aria-label="Allega il PDF o la foto"></label>`;
const rifaiFile=()=>{if($('alleg')){$('alleg').innerHTML=bottoneFile(ed.v);if($('alleg').matches('div'))$('alleg').className=ed.v.pdf?'pieno':''}};
function scegliFile(f){
 if(!f)return;const er=t=>{$('ferr').textContent=t};
 const no=fileBuono(f);if(no)return er(no);
 er('');if(ed.v.id)allega(ed.v.id,f);else{ed.file=f;ed.nuovo??=2;rifaiFile();if(!ed.v.amt)riempi(f)}
}
/* File scelto prima dei numeri: li scrive l'app, se nel frattempo non li ha scritti nessuno. */
async function riempi(f){
 const q=ed;$('ferr').textContent='Leggo il file…';let l=null;try{l=await leggiFile(f)}catch(e){console.warn('lettura',e)}
 if(ed!==q)return;$('ferr').textContent='';if(!l)return;
 if(l.importo&&!q.v.amt){q.v.amt=inp(l.importo);cifra()}if(l.data&&!$('f-date').value)$('f-date').value=l.data;
}
/* La bolletta può diventare una spesa mentre il file sale: la cerco quando ha finito. */
const dove=id=>{const r=R.find(x=>x.id===id),e=E.find(x=>x.id===id||x.id.startsWith(id+'-'));return r?['ricorrenti/'+id,r]:e?['spese/'+e.id,e]:[]};
async function allega(id,f){
 if(inCorso.has(id))return;inCorso.add(id);const qui=()=>ed?.v?.id===id&&!!$('alleg');if(qui())rifaiFile();
 let errore='';
 try{
  const dati=await new Promise((ok,no)=>{const l=new FileReader();l.onload=()=>ok(l.result.split(',')[1]);l.onerror=no;l.readAsDataURL(f)}),x=dove(id)[1],nome=x?`${x.next||x.due||x.date} ${label(x)}.${TIPI[f.type]}`:f.name;
  const r=await Dati.salvaFile({nome,tipo:f.type,dati}),[p]=dove(id);
  if(!p)throw 0;const pdf={id:r.id,nome,tipo:f.type};db.doc(p).update({pdf});if(qui())ed.v.pdf=pdf;else toast('Bolletta allegata: '+nome);
 }catch(e){errore=e?.code==='muto'?'File non caricato: manca il collegamento.':'File non caricato.'}
 inCorso.delete(id);if(qui()){rifaiFile();if(errore)$('ferr').textContent=errore+' Riprova.'}else if(errore)toast(errore,()=>{allega(id,f)},'Riprova');
}
const apriPdf=async data=>{const pdf=await import('./pdf.js');pdf.GlobalWorkerOptions.workerSrc=new URL('pdf-lavoro.js',location.href).href;return pdf.getDocument({data,isEvalSupported:false})};
/* Carica il PDF: l'app legge voce, importo e scadenza, li mostra e salva solo dopo la conferma. */
const leggiFile=async f=>(await import('./lettura.js')).leggiBolletta(f,apriPdf);
const fileBuono=f=>!TIPI[f.type]?'Scegli un PDF o una foto.':f.size>10e6?'Il file supera 10 MB.':'';
async function caricaBolletta(f){
 if(!f)return;const no=fileBuono(f);if(no)return $('ferr').textContent=no;
 foglio('leggo',{},capo('','Leggo la bolletta…',f.type==='application/pdf'?'Se è una scansione ci vuole un po’ di più.':'Una foto richiede qualche secondo.')+'<div class="attesa" role="status" aria-label="Lettura in corso"></div>');
 const q=ed;let l={voce:'',importo:0,data:''},guasto=false;try{l=await leggiFile(f)}catch(e){guasto=true;console.warn('lettura',e)}
 if(ed===q)foglioLetta(f,l,l.voce?voci().find(v=>v.c===l.voce&&!v.mia):null,guasto);
}
function foglioLetta(f,l,v,guasto){
 if(!v){
  foglio('letta',{},capo('',guasto?'Non riesco a leggerla':'Che bolletta è?',guasto?'Scegli la voce e scrivi tu importo e scadenza: il file resta allegato.':'Non ho riconosciuto la voce.')+`<div class="scelta">${voci().filter(v=>!v.fissa).map(v=>`<button type="button" data-act="voceLetta" data-k="${esc(v.k)}">${ic(v.c)}<b>${esc(v.nome)}</b></button>`).join('')}</div>`);
  ed.scegli=v=>foglioLetta(f,l,v,guasto);return;
 }
 const m=l.importo,d=l.data;
 if(!v.fissa&&!(m&&d)){ACT.bolletta({dataset:{k:v.k}});ed.v.amt=inp(m);ed.file=f;$('f-date').value=d;ed.nuovo=2;cifra();rifaiFile();$('ferr').textContent=m||d?`Non trovo ${m?'la scadenza':'l’importo'}: controlla e completa.`:'Non trovo importo e scadenza: scrivili tu.';return}
 /* affitto e fibra: il file va sul mese giusto; per le altre, sulla bolletta con la stessa scadenza se c'è già */
 const x=v.fissa?d&&(storia(v).find(e=>e.date.slice(0,7)===d.slice(0,7))||(v.r&&v.r.next.slice(0,7)===d.slice(0,7)?v.r:null)):doppia(v,m,d),vecchia=!x&&m&&d&&d<=today()&&(v.fissa||!inBanca({cat:v.c})),nuova=!x&&(!v.fissa||vecchia||!v.r&&m&&d);
 const nota=x?x.pdf?'C’è già, con il suo PDF.':`C’è già${x.amount===m?'':', ma con '+eur(x.amount)}: aggiungo solo il PDF.`:vecchia&&v.fissa?'La registro come già pagata.':nuova?v.fissa?'Si ripeterà ogni mese.':inBanca({cat:v.c})?'Addebito automatico.':'Da pagare a mano.':'Non trovo il mese di questa bolletta tra quelli registrati.';
 foglio('letta',{},capo(v.c,esc(v.nome),'Letta dal file: controlla che sia giusta')+`<div class="letta"><b>${m?eur(m):'–'}</b><p>${d?cap(quando(d))+(d.slice(0,4)===today().slice(0,4)?'':' '+d.slice(0,4)):'Scadenza non trovata'}</p></div><p class="mut" style="text-align:center">${nota}</p>`
  +(x&&!x.pdf?'<button type="button" class="main grosso" data-act="confermaLetta">Allega il PDF</button>':nuova?`<button type="button" class="main grosso" data-act="confermaLetta">${vecchia&&!v.fissa?'Da pagare':'Conferma'}</button>${vecchia&&!v.fissa?'<button type="button" class="tenue grosso" data-act="pagataLetta">Già pagata</button>':''}`:'<button type="button" class="tenue grosso" data-act="close">Chiudi</button>')
  +(nuova&&!v.fissa?'<button type="button" class="tenue grosso" data-act="correggiLetta">Modifica</button>':''));
 ed.correggi=()=>{ACT.bolletta({dataset:{k:v.k}});ed.v.amt=inp(m);ed.file=f;ed.nuovo=2;$('f-date').value=d;cifra();rifaiFile()};
 ed.conferma=async pagata=>{
  pagata=pagata===true||vecchia&&v.fissa;
  const id=x?x.id:nuovoId();$('dlg').close();
  if(!x&&!await run(()=>pagata?db.doc('spese/'+id).set(giaPagata(v,m,d)):db.doc('ricorrenti/'+id).set(v.fissa?{cat:v.c,desc:'',paidBy:'a',shareA:S.share,every:1,auto:true,amount:m,next:d,day:+d.slice(8)}:nuovaBolletta(v,m,d))))return;
  toast(x?'Carico il PDF…':`${v.nome} ${eur(m)}, ${pagata?'registrata':'scade'} ${ildi(d)}`);allega(id,f);
 };
}
let aperto=null;
async function vediFile(t){
 const v=t?.dataset.id?[...R,...E].find(x=>x.id===t.dataset.id):ed?.v;if(!v?.pdf)return;const {id,nome,tipo}=v.pdf,q=aperto={url:[],id:v.id},d=$('vista');
 d.innerHTML=`<div class="capo"><div><h2 id="vt" tabindex="-1">${esc(nome.replace(/^[\d-]+ |\.\w+$/g,''))}</h2></div><button type="button" class="tondo" data-act="chiudiFile" aria-label="Chiudi">${icona('M6 6l12 12M18 6 6 18')}</button></div><div id="pagine" aria-live="polite"><p class="mut">Apro la bolletta…</p></div><div class="two"><button type="button" class="tenue" data-act="togliFile">Togli</button><button type="button" class="main" data-act="condividi" disabled>Condividi</button></div>`;
 d.showModal();$('vt').focus();const P=$('pagine'),mia=()=>aperto===q;
 const immagine=(b,t)=>{const u=URL.createObjectURL(b),i=new Image();q.url.push(u);i.src=u;i.alt=t;P.append(i)};
 try{
  const b=await Dati.apriFile(id);if(!mia())return;
  q.f=new File([b],nome,{type:tipo});d.querySelector('[data-act=condividi]').disabled=false;
  if(tipo!=='application/pdf'){P.innerHTML='';return immagine(q.f,nome)}
  const lavoro=await apriPdf(b),D=await lavoro.promise;
  try{for(let n=1;n<=D.numPages&&mia();n++){
   const g=await D.getPage(n),l=g.getViewport({scale:1}).width,vp=g.getViewport({scale:1600/l}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
   await g.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;const j=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.88));c.width=0;if(!mia())return;
   if(n===1)P.innerHTML='';immagine(j,`Pagina ${n} di ${D.numPages}`);
  }}finally{lavoro.destroy()}
 }catch(e){if(mia())P.innerHTML=`<p class="err">${e?.code==='muto'?'Per aprire la bolletta serve il collegamento. Riprova tra poco.':e?.message?.includes('cartella')?'Il file non è più nella cartella delle bollette in Drive.':q.f?'Non riesco a mostrarla qui: usa Condividi per aprirla con un’altra app.':'Non riesco ad aprire la bolletta. Riprova.'}</p>`}
}
async function condividi(){
 const f=aperto?.f;if(!f)return;
 if(navigator.canShare?.({files:[f]}))return navigator.share({files:[f]}).catch(()=>{});
 const a=document.createElement('a');a.href=URL.createObjectURL(f);aperto.url.push(a.href);a.download=f.name;a.click();
}
async function togliFile(){
 const [p,x]=dove(aperto.id);$('vista').close();if($('dlg').open)$('dlg').close();
 if(p&&await run(()=>db.doc(p).update({pdf:null})))toast('Allegato tolto. Il file resta nel tuo Drive.',()=>db.doc(p).update({pdf:x.pdf}));
}
/* Affitto e fibra: importo e prossima scadenza, poi fa tutto l'app. */
function foglioFissa(v){
 const r=v.r;foglio('fissa',{id:r?.id,cat:v.c},capo(v.c,esc(v.nome),inBanca({cat:v.c})?'Uguale ogni mese, addebito automatico':'Uguale ogni mese, con bonifico')+`<label>Importo in euro<input id="f-amt" name="amt" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${r?inp(r.amount):''}"></label>
 <label>Prossima scadenza<input id="f-date" name="date" type="date" value="${r?.next||(v.c==='affitto'?madd(today(),1)+'-01':'')}"></label><p class="mut" id="hauto"></p><p class="err" id="ferr" role="alert"></p><button class="main grosso">Salva</button>`);split();
}
async function salvaFissa(){
 const q=ed;if(q.busy)return;const v=vals(),m=money(v.amt),er=t=>{$('ferr').textContent=t},r=R.find(x=>x.id===v.id);
 if(!(m>0))return er('Scrivi un importo valido, per esempio 850.');if(!/^\d{4}-\d\d-\d\d$/.test(v.date))return er('Scegli la prossima scadenza.');
 q.busy=true;const n={cat:v.cat,desc:r?.desc||'',paidBy:r?.paidBy||'a',shareA:r?.shareA??S.share,every:+r?.every||1,auto:true,amount:m,next:v.date,day:r&&r.next===v.date?r.day:+v.date.slice(8),...(r?.pdf?{pdf:r.pdf}:{})};
 $('dlg').close();if(await run(()=>db.doc('ricorrenti/'+(r?r.id:nuovoId())).set(n)))toast('Salvato');
}
const nuovaBolletta=(v,m,d)=>({cat:v.c,desc:v.mia?v.r.desc||'':'',amount:m,next:d,day:+d.slice(8),every:0,bolletta:true,paidBy:'a',shareA:S.share,...(v.mia?{voce:v.k}:{})});
/* Una bolletta vecchia, già pagata: spesa alla data di scadenza, senza passare tra quelle da pagare. */
const giaPagata=(v,m,d)=>({cat:v.c,desc:v.mia?v.r.desc||'':'',amount:m,date:d,due:d,paidBy:'a',shareA:S.share,ts:pd(d).getTime(),...(v.mia?{voce:v.k}:{}),...(v.fissa&&v.r?{recId:v.r.id}:{})});
/* Il pulsante Bolletta: quale voce, oppure il testo preparato da Claude. */
function foglioQuale(){
 foglio('quale',{},capo('','Aggiungi una bolletta')+(Dati.file()?`<label class="file carica">${icona(GRAFFA)}<span>Carica il PDF</span><input id="f-leggi" type="file" accept="application/pdf,image/jpeg,image/png" aria-label="Carica il PDF della bolletta"></label><p class="mut">L’app legge importo e scadenza. Oppure scrivili tu:</p>`:'')+`<p class="err" id="ferr" role="alert"></p><div class="scelta">${voci().filter(v=>!v.fissa).map(v=>`<button type="button" data-act="bolletta" data-k="${esc(v.k)}">${ic(v.c)}<b>${esc(v.nome)}</b></button>`).join('')}</div><button type="button" class="tenue grosso incolla" data-act="incolla">${icona('M8 5H5v16h14V5h-3M8 3h8v5H8z')}Incolla da Claude</button><button type="button" class="link" data-act="gestisci">Aggiungi o togli una voce</button>`);
}
/* Una bolletta per riga: voce; importo; scadenza (gg/mm/aaaa). */
function leggi(testo){
 const ok=[],no=[],V=voci().filter(v=>!v.fissa);
 for(const l of testo.split(/\r?\n/).map(l=>l.trim()).filter(l=>/[;\t|]/.test(l))){
  const [n='',a='',d='']=l.split(/[;\t|]/).map(x=>x.trim()),m=money(a),g=d.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/),q=g?`${g[3]}-${p2(g[2])}-${p2(g[1])}`:d,v=V.find(v=>[v.nome,CATS[v.c][0]].some((x,i)=>(i===0||!v.mia)&&x.toLowerCase()===n.toLowerCase()));
  const perche=!v?'voce non presente in Casa':!(m>0)?'importo non valido':!/^\d{4}-\d\d-\d\d$/.test(q)||iso(pd(q))!==q?'scadenza non valida':doppia(v,m,q)||ok.some(x=>x.v===v&&x.m===m&&x.d===q)?'c’è già':'';
  if(perche)no.push([n||'Riga senza voce',perche]);else ok.push({v,m,d:q});
 }
 return {ok,no};
}
function foglioIncolla(testo){
 const {ok,no}=leggi(testo||'');
 if(!ok.length&&!no.length)foglio('incolla',{},capo('','Incolla da Claude','Tieni premuto nel riquadro e scegli Incolla.')+`<textarea id="f-testo" rows="5" aria-label="Testo di Claude" placeholder="Luce; 92,10; 21/01/2027"></textarea>${testo?'<p class="err">Nel testo copiato non ci sono bollette.</p>':''}`);
 else foglio('incolla',{ok},capo('',ok.length===1?'1 bolletta da aggiungere':ok.length?ok.length+' bollette da aggiungere':'Niente da aggiungere')+(ok.length?`<ul class="carta">${ok.map(({v,m,d})=>`<li><div class="rv">${ic(v.c)}<span><b>${esc(v.nome)}</b><small>${cap(quando(d))}${d.slice(0,4)===today().slice(0,4)?'':' '+d.slice(0,4)}</small></span><span class="num">${eur(m)}</span></div></li>`).join('')}</ul>`:'')+no.map(([n,p])=>`<p class="err">${esc(n)}: ${p}.</p>`).join('')+(ok.length?`<button class="main grosso">${ok.length===1?'Aggiungi':'Aggiungi tutte'}</button>`:'<button type="button" class="tenue grosso" data-act="close">Chiudi</button>'));
}
async function incolla(){let t='';try{t=await navigator.clipboard.readText()}catch{}if(ed?.kind==='quale')foglioIncolla(t)}
async function aggiungiTutte(){
 const a=ed.v.ok||[];if(!a.length||ed.busy)return;ed.busy=true;$('dlg').close();
 if(await run(async()=>{for(const {v,m,d} of a)await db.doc('ricorrenti/'+nuovoId()).set(nuovaBolletta(v,m,d))}))toast(a.length===1?'Bolletta aggiunta':a.length+' bollette aggiunte');
}
/* Quali voci avere in Casa. */
function foglioVoci(){
 const via=[...FISSE,...BASE].filter(c=>!voci().some(v=>v.c===c&&!v.mia)),li=(c,n,b)=>`<li><div class="rv">${ic(c)}<b>${n}</b>${b}</div></li>`;
 foglio('voci',{},capo('','Voci in Casa')+`<ul class="carta">${voci().map(v=>li(v.c,esc(v.nome),`<button type="button" class="link" data-act="togliVoce" data-k="${esc(v.k)}" aria-label="Togli ${esc(v.nome)}">Togli</button>`)).join('')}${via.map(c=>li(c,CATS[c][0],`<button type="button" class="link" data-act="rimetti" data-c="${c}" aria-label="Rimetti ${CATS[c][0]}">Rimetti</button>`)).join('')}</ul>
 <label>Nuova voce<span class="row"><input name="nome" id="f-nome" maxlength="40" autocomplete="off" placeholder="Per esempio Condominio"><button class="main">Aggiungi</button></span></label><p class="err" id="ferr" role="alert"></p>`);
}
async function aggiungiVoce(){
 const n=vals().nome.trim();if(!n)return $('ferr').textContent='Scrivi il nome della voce.';
 if(voci().some(v=>v.nome.toLowerCase()===n.toLowerCase()))return $('ferr').textContent='C’è già una voce con questo nome.';
 if(await run(()=>db.doc('ricorrenti/'+nuovoId()).set({cat:'altro',desc:n,amount:0,next:'',day:1,every:0,auto:false,paidBy:'a',shareA:S.share})))foglioVoci();
}
async function togliVoce(k){
 const v=trova(k);if(!v)return;const via=S.tolte||[],a=v.r?[v.r]:R.filter(r=>!r.bolletta&&!daPagare(r)&&cat(r.cat)===v.c&&!r.desc);
 $('dlg').close();
 if(await run(async()=>{for(const r of a)await db.doc('ricorrenti/'+r.id).delete();if(!v.mia)await casa({tolte:[...new Set([...via,v.c])]})}))toast(v.nome+' tolta',async()=>{for(const r of a)await db.doc('ricorrenti/'+r.id).set(strip(r));if(!v.mia)await casa({tolte:via})});
}
function impost(){
 const r=(a,d,t,s)=>`<li><button type="button" data-act="${a}"><span class="ic chiaro">${icona(d)}</span><span><b>${t}</b><small>${s}</small></span><span aria-hidden="true">›</span></button></li>`;
 foglio('impost',{},capo('','Impostazioni')+`<ul class="carta">${r('nomi','M8 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2 20c0-4 3-6 6-6s6 2 6 6M16 11a3 3 0 1 0 0-6M17 14c3 0 5 2 5 6','Nomi e quota',`${esc(S.a)} e ${esc(S.b)}, ${+S.share===50?'a metà':+S.share+'% e '+(100-S.share)+'%'}`)}${r('gestisci','M4 6h16M4 12h16M4 18h10','Voci in Casa','Aggiungi o togli una voce')}${r('link','M4 12v8h16v-8M12 15V3M8 7l4-4 4 4','Dai l’app a '+esc(nomi?S.b:'un’altra persona'),'Copia il link: chi lo apre vede e cambia tutto')}${r('csv','M8 8h12v12H8zM4 16V4h12','Copia le spese','Da incollare in Excel o Fogli Google')}</ul>`);
}
function fogliNomi(){
 foglio('nomi',{},capo('','Chi divide le spese')+`<label>Prima persona<input id="c-a" name="a" maxlength="30" required autocomplete="off" value="${nomi?esc(S.a):''}"></label><label>Seconda persona<input id="c-b" name="b" maxlength="30" required autocomplete="off" value="${nomi?esc(S.b):''}"></label><label>Quota della prima persona, in %<input id="c-s" name="share" type="number" inputmode="numeric" min="0" max="100" step="1" value="${+S.share}"></label><p class="mut">La quota vale per le nuove spese. Puoi cambiarla su ogni singola spesa.</p><p class="err" id="ferr" role="alert"></p><button class="main grosso">Salva</button>`);
}
async function salvaNomi(){
 const v=vals(),n=Number(v.share),er=t=>{$('ferr').textContent=t};
 if(!v.a.trim()||!v.b.trim())return er('Scrivi tutti e due i nomi.');
 if(v.share===''||!Number.isInteger(n)||n<0||n>100)return er('La quota deve essere un numero intero da 0 a 100.');
 if(await run(()=>casa({a:v.a.trim(),b:v.b.trim(),share:n}))){$('dlg').close();toast('Salvato')}
}
const gia=c=>R.some(r=>cat(r.cat)===c&&c!=='altro'&&fissa(r))?inBanca({cat:c})?`${CATS[c][0]} si registra già da sola: aggiungila solo se è una spesa in più.`:`${CATS[c][0]} si registra quando premi Pagato in Casa: aggiungilo solo se è una spesa in più.`:'';
function open(kind,v){
 $('dlg').className='foglio';ed={kind,v};const re=/settle|reimb/.test(kind),old=/^ed/.test(kind);
 const who=[['a',esc(S.a)],['b',esc(S.b)]];
 $('form').innerHTML=`<h2 id="dt" tabindex="-1">${TT[kind]}</h2>
 <label>Importo in euro<input id="f-amt" name="amt" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(v.amt)}"></label>
 ${kind==='edit'?`<div class="lab">Bolletta o scontrino<span id="alleg">${bottoneFile(v)}</span></div>`:''}
 ${re?`<fieldset><legend>Chi restituisce i soldi</legend><div class="two chips">${radios('from',who,v.from)}</div></fieldset>`:`<fieldset><legend>Categoria</legend><div class="chips">${radios('cat',Object.entries(CATS).map(([k,c])=>[k,svg(k)+c[0]]),v.cat)}</div></fieldset>
 <label>Descrizione, facoltativa<input id="f-desc" name="desc" maxlength="80" value="${esc(v.desc)}"></label>`}
 <label>Data<input id="f-date" name="date" type="date" value="${esc(v.date)}"></label><p class="mut" id="gia" style="margin:0"></p>
 ${re?'':`<fieldset id="payer"><legend>Ha pagato</legend><div class="two chips">${radios('paidBy',who,v.paidBy)}</div></fieldset>
 <label>Quota di ${esc(S.a)}, in %<input id="f-share" name="share" type="number" min="0" max="100" step="1" value="${esc(v.share)}"></label><p class="mut" id="split" style="margin:-6px 0 0"></p>`}
 <p class="err" id="ferr" role="alert"></p>
 <div class="row sp">${old?`<button type="button" data-act="del">Elimina</button>`:'<span></span>'}<span class="row"><button type="button" data-act="close">Annulla</button><button class="main" id="f-save">Salva</button></span></div>`;
 split();if(!$('dlg').open)$('dlg').showModal();$(old?'dt':'f-amt').focus();
}
function vals(){const o={...ed.v};delete o.auto;new FormData($('form')).forEach((x,k)=>o[k]=x);return o}
function split(){
 if($('hauto')){const n=quante(vals());$('hauto').textContent=!inBanca(vals())?'Due settimane prima lo trovi in alto in Casa.':n>1?`La data è passata: registro ${n} pagamenti, fino a oggi.`:n?'La registro subito, con la data che hai scelto.':'La registro quel giorno, appena uno di voi apre l’app.'}
 const s=$('split');if(!s)return;const v=vals();
 if($('gia'))$('gia').textContent=ed.kind==='new'?gia(v.cat):'';
 const m=money(v.amt),sh=+v.share;$('payer').hidden=!solo(v.cat);s.textContent=v.share===''||!(sh>=0&&sh<=100)?'':m>0?`${S.a} ${eur(Math.round(m*sh/100))}, ${S.b} ${eur(m-Math.round(m*sh/100))}`:`${S.a} ${sh}%, ${S.b} ${100-sh}%`}
function toast(t,undo,nome='Ripristina'){clearTimeout(tt);const o=$('toast');o.replaceChildren(document.createTextNode(t));if(undo){const b=document.createElement('button');b.textContent=nome;b.onclick=()=>{o.hidden=true;run(undo)};o.append(b)}o.hidden=false;tt=setTimeout(()=>o.hidden=true,undo?8000:3500)}
const why=()=>'Salvataggio non riuscito. Riprova.';
async function run(f){try{await f();return true}catch(e){toast(why(e));return false}}
const strip=({id,...o})=>o;
const quante=v=>{let n=0,d=v.date;if(!/^\d{4}-\d\d-\d\d$/.test(d))return 0;while(d<=today()&&n<36){n++;d=dadd(d,1,+v.date.slice(8))}return n};
const nuovoId=()=>Date.now().toString(36)+'-'+crypto.randomUUID().slice(0,8);
/* Registra gli addebiti arrivati a scadenza: la fibra e le bollette di luce, gas e acqua. L'id dipende da voce e data: due telefoni insieme non li doppiano. */
function automatiche(){
 const t=today(),fatte=[],metti=(r,d)=>{const id=r.id+'-'+d;if(!E.some(e=>e.id===id))db.doc('spese/'+id).set({cat:r.cat,desc:r.desc||'',amount:r.amount,date:d,paidBy:r.paidBy||'a',shareA:r.shareA??50,ts:Date.now(),due:d,auto:true,...(r.bolletta?{}:{recId:r.id}),...(r.pdf&&d===r.next?{pdf:r.pdf}:{})})};
 for(const r of R.filter(r=>fissa(r)&&inBanca(r))){let d=r.next,n=0;while(d<=t&&n<36){metti(r,d);d=dadd(d,+r.every,r.day);n++}
  if(n){db.doc('ricorrenti/'+r.id).update({next:d,...(r.pdf?{pdf:null}:{})});fatte.push(label(r))}}
 for(const b of bollette().filter(b=>inBanca(b)&&b.next<=t)){metti(b,b.next);if(b.bolletta)db.doc('ricorrenti/'+b.id).delete();else db.doc('ricorrenti/'+b.id).update({next:'',every:0,pdf:null});fatte.push(label(b))}
 if(fatte.length)toast('Addebiti registrati: '+fatte.join(', '));
}
/* Una volta sola: toglie una spesa scritta a mano che è la stessa bolletta in addebito. */
function togliDoppione(){
 const e=E.find(x=>x.id==='my6xnuyt-0fdd01fd'),b=R.find(x=>x.id==='my6xosf0-f776a718')||E.find(x=>x.id.startsWith('my6xosf0-f776a718-'));
 if(!e||!b||b.amount!==e.amount||L.get('doppione'))return;L.set('doppione',1);
 db.doc('spese/'+e.id).delete();toast('Tolto il gas doppio',()=>db.doc('spese/'+e.id).set(strip(e)));
}
async function save(){
 const q=ed;if(!q||q.busy)return;const v=vals(),re=/settle|reimb/.test(q.kind),m=money(v.amt),er=t=>{$('ferr').textContent=t};
 if(!(m>0))return er('Scrivi un importo valido, per esempio 45,90.');
 if(!/^\d{4}-\d\d-\d\d$/.test(v.date))return er('Scegli una data.');
 if(!re&&!v.cat)return er('Scegli una categoria.');
 const sh=Number(v.share);if(!re&&(v.share===''||!Number.isInteger(sh)||sh<0||sh>100))return er('La quota deve essere un numero intero da 0 a 100.');
 if(q.kind==='new'&&BASE.includes(v.cat)&&avvisata(q,trova(v.cat),m,v.date,true))return;
 er('');q.busy=true;let fatto=['Salvato'];const id=v.id||nuovoId();
 try{
  if(re)await db.doc('rimborsi/'+id).set({amount:m,from:v.from,date:v.date,ts:v.ts||Date.now()});
  else{
   const e={cat:v.cat,desc:v.desc.trim(),amount:m,date:v.date,paidBy:v.paidBy,shareA:sh,ts:v.ts||Date.now()};
   for(const k of ['recId','voce','due','auto','pdf'])if(q.v[k])e[k]=q.v[k];
   await db.doc('spese/'+id).set(e);
   if(q.rap)fatto=[`${label(e)} ${eur(m)}${solo(cat(v.cat))?', ha pagato '+nm(v.paidBy):''}`,()=>db.doc('spese/'+id).delete(),'Annulla'];
   if(!v.id&&solo(v.cat))L.set('chi',v.paidBy);
   month=v.date.slice(0,7);
  }
  $('dlg').close();toast(...fatto);render();
 }catch(e){q.busy=false;er(why(e))}
}
async function del(){
 const col=ed.kind==='edreimb'?'rimborsi':'spese',src=(col==='spese'?E:P).find(x=>x.id===ed.v.id);$('dlg').close();if(!src)return;
 if(await run(()=>db.doc(col+'/'+src.id).delete()))toast('Eliminato',()=>db.doc(col+'/'+src.id).set(strip(src)));
}
const casa=o=>db.doc('impostazioni/casa').set({a:S.a,b:S.b,share:S.share,tolte:S.tolte||[],...o});
const blank=()=>({amt:'',cat:'',desc:'',date:today(),paidBy:L.get('chi')==='b'?'b':'a',share:String(S.share)});
const ACT={
 py(){month=madd(month,-12);render()},ny(){month=madd(month,12);render()},
 gom(b){month=b.dataset.m;anno=false;spese()},tutto(){anno=!anno;spese()},
 filtra(b){filtro=filtro===b.dataset.c?'':b.dataset.c;spese()},cerca(){const q=$('q');q.hidden=!q.hidden;if(q.hidden)q.value='';spese();if(!q.hidden)q.focus()},
 voce(b){const v=trova(b.dataset.k);if(!v)return;if(v.fissa&&!(v.r&&fissa(v.r)))foglioFissa(v);else if(v.fissa||sue(v).length||storia(v).length)foglioVoce(v);else ACT.bolletta(b)},
 bolletta(b){const v=trova(b.dataset.k||ed?.v.k);v&&foglioBolletta('bolletta',{k:v.k,nome:v.nome,cat:v.c,desc:v.mia?v.r.desc||'':'',voce:v.mia?v.k:'',amt:'',date:''})},
 vediVoce(){const v=trova(ed.v.k);v&&foglioVoce(v)},fissa(){const v=trova(ed.v.k);v&&foglioFissa(v)},giaPagata(){salvaBolletta(true)},eliminaBolletta,
 apriBolletta(b){const r=R.find(x=>x.id===b.dataset.id);r&&foglioDettaglio(r)},
 pagata(b){const r=R.find(x=>x.id===b.dataset.id);if($('dlg').open)$('dlg').close();r&&paga(r)},
 voceLetta(b){const v=trova(b.dataset.k);v&&ed.scegli?.(v)},confermaLetta(){ed.conferma?.()},pagataLetta(){ed.conferma?.(true)},correggiLetta(){ed.correggi?.()},
 vediFile,condividi,togliFile,chiudiFile(){$('vista').close()},scriptVecchio(){$('ferr').textContent='Per allegare le bollette va aggiornato lo script su Google, una volta sola. Dal Mac apri loripavesi00.github.io/spese/aggiorna.html e segui i passi.'},
 quale:foglioQuale,incolla,gestisci:foglioVoci,togliVoce(b){togliVoce(b.dataset.k)},async rimetti(b){if(await run(()=>casa({tolte:(S.tolte||[]).filter(c=>c!==b.dataset.c)})))foglioVoci()},
 impost,nomi:fogliNomi,
 tocca(b){rapido('new',{...blank(),cat:b.dataset.c})},
 tasto(b){tasto(b.dataset.k)},paga(b){ed.v.paidBy=b.dataset.p;save()},cambia(){open('new',vals())},
 edit(b){const e=E.find(x=>x.id===b.dataset.id);e&&dettaglioSpesa(e)},
 modifica(){
  const id=ed.v.id,r=R.find(x=>x.id===id),e=E.find(x=>x.id===id);
  if(r&&fissa(r))foglioFissa(trova(id));else if(r?.next)foglioBolletta('edbol',{id,nome:cat(r.cat)==='tributi'&&!r.desc?'Tari':label(r),cat:cat(r.cat),amt:inp(r.amount),date:r.next,pdf:r.pdf});else if(e)open('edit',{...e,amt:inp(e.amount),share:String(e.shareA??50)});else ACT.close();
 },
 settle(){const x=balance();open('settle',{amt:inp(Math.abs(x)),from:x>0?'b':'a',date:today()})},
 edreimb(b){const p=P.find(x=>x.id===b.dataset.id);p&&open('edreimb',{...p,amt:inp(p.amount)})},
 close(){$('dlg').close()},del,
 async link(){$('dlg').close();toast(await Dati.copia()?'Link copiato':'Il telefono non ha permesso la copia.')},
 async csv(){$('dlg').close();const c=s=>{s=String(s);if(/^[=+\-@]/.test(s))s="'"+s;return s.replace(/[\t\r\n]+/g,' ')};const t=[['Data','Tipo','Descrizione','Importo','Pagato da','Quota '+S.a,'Quota '+S.b],...[...E,...P.map(p=>({...p,re:1}))].sort((a,b)=>a.date<b.date?-1:1).map(e=>e.re?[e.date,'Rimborso','',inp(e.amount),nm(e.from),'','']:[e.date,CATS[cat(e.cat)][0],e.desc||'',inp(e.amount),who(e),(partA(e)/100).toFixed(2).replace('.',','),((e.amount-partA(e))/100).toFixed(2).replace('.',',')])].map(r=>r.map(c).join('\t')).join('\n');try{await navigator.clipboard.writeText(t);toast('Copiato')}catch{toast('Il browser non ha permesso la copia.')}}
};
function go(t){tab=['casa','scadenze','spese'].includes(t)?t:'casa';render();scrollTo(0,0)}
/* senza questo iPhone non mostra che il pulsante è premuto */
document.addEventListener('touchstart',()=>{},{passive:true});
/* il bordo sull'elemento attivo serve solo a chi si sposta con il tasto Tab */
document.addEventListener('keydown',e=>{if(e.key==='Tab')document.documentElement.classList.add('tastiera')});document.addEventListener('pointerdown',()=>document.documentElement.classList.remove('tastiera'));
document.addEventListener('click',e=>{const b=e.target.closest('[data-act],[data-tab]');if(!b)return;if(b.dataset.tab)return go(b.dataset.tab);if(!ready()&&!/^close$/.test(b.dataset.act))return;ACT[b.dataset.act](b)});
$('form').addEventListener('submit',e=>{e.preventDefault();const k=ed?.kind,f={nomi:salvaNomi,voci:aggiungiVoce,fissa:salvaFissa,bolletta:()=>salvaBolletta(),incolla:aggiungiTutte,edbol:()=>salvaBolletta()}[k];if(f)f();else if(ed&&!ed.sola)save()});$('form').addEventListener('change',e=>{if(e.target.id==='f-file')scegliFile(e.target.files[0]);if(e.target.id==='f-leggi')caricaBolletta(e.target.files[0])});$('form').addEventListener('input',()=>{const e=$('ferr');if(e)e.textContent='';split();if($('f-testo')?.value.includes(';'))foglioIncolla($('f-testo').value)});
$('vista').addEventListener('close',()=>{aperto?.url.forEach(u=>URL.revokeObjectURL(u));aperto=null;$('vista').innerHTML=''});
$('dlg').addEventListener('close',()=>{if(!$('dlg').open)ed=null});
/* dal Mac l'importo si scrive anche con la tastiera */
$('dlg').addEventListener('keydown',e=>{if(!ed?.rap||e.target.matches('input,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key==='.'?',':e.key==='Backspace'?'via':e.key;if(/^(\d|,|via)$/.test(k)){e.preventDefault();tasto(k)}});
$('q').addEventListener('input',()=>list());
/* un tocco fuori chiude i fogli in cui non c'è niente da perdere */
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg')&&(ed?.rap?!ed.nuovo:ed?.sola&&['voce','dettaglio','impost','quale'].includes(ed.kind)))$('dlg').close()});
const note=t=>{$('note').textContent=t;$('note').hidden=!t};
let nomi=null;
function stato(s){
 const n=s.coda===1?'1 modifica da inviare':s.coda+' modifiche da inviare',muto=s.errore?.code==='muto';
 note(!s.errore?(nomi===false?'Per cominciare, scrivi i vostri nomi nelle impostazioni.':''):!s.pronto?(navigator.onLine?'Google non risponde. Riprovo da sola tra poco. Se continua, controlla il link di collegamento.':'Sei senza rete. La prima volta serve per caricare i dati.')
  :!muto?`Lo script su Google ha dato un errore${s.errore.message?': '+s.errore.message:''}. ${s.coda?n+': restano salvate su questo telefono.':'Vedi gli ultimi dati salvati.'}`:s.coda?`${n}: ${s.coda===1?'parte da sola':'partono da sole'} quando torna il collegamento.`:'Senza collegamento: vedi gli ultimi dati salvati su questo telefono.');
 if(s.fresco&&!s.errore&&!s.coda){togliDoppione();automatiche();arrivi()}
 if(!s.pronto&&s.errore)$('bal').textContent='Dati non ancora disponibili';
}
function avvia(){
 document.body.classList.remove('chiusa');$('collega').hidden=true;$('bal').textContent='Caricamento…';Dati.invito();
 const db0=db=Dati.db,sub=(n,f)=>db0.collection(n).onSnapshot(a=>{f(a.map(x=>({...x.data(),id:x.id})));loaded[n]=1;ridisegna()}),ok=x=>typeof x.date==='string'&&Number.isFinite(x.amount);
 sub('spese',a=>E=a.filter(ok));sub('ricorrenti',a=>R=a.filter(r=>r.next===''||/^\d{4}-\d\d-\d\d$/.test(r.next)));sub('rimborsi',a=>P=a.filter(ok));
 db.doc('impostazioni/casa').onSnapshot(s=>{const prima=nomi===null;nomi=s.exists;if(s.exists){S={...S,...s.data()};ridisegna()}else if(prima)fogliNomi()});
 Dati.stato(stato);Dati.invia();
}
go('casa');
if(Dati.collegata())avvia();
else $('collega').hidden=false;
$('collega').addEventListener('submit',e=>{e.preventDefault();if(!Dati.collega($('k-link').value))return $('k-err').textContent='Questo link non è completo. Copialo di nuovo per intero.';avvia();go('casa')});
}
