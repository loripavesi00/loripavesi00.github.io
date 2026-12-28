{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CATS={affitto:['Affitto','M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6'],fibra:['Fibra','M4 10a12 12 0 0 1 16 0M7 13.500a7.500 7.500 0 0 1 10 0M10 17a3 3 0 0 1 4 0M12 20h.01'],luce:['Luce','M13 2 5 14h6l-1 8 8-12h-6z'],acqua:['Acqua','M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z'],gas:['Gas','M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z'],tributi:['Tari e tributi','M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6'],spesa:['Spesa','M3 4h3l2 11h10l2-8H7M9 20h.01M17 20h.01'],cene:['Cene fuori','M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 9h4'],altro:['Altro','M5 12h.01M12 12h.01M19 12h.01']};
const FREQ={0:'Senza cadenza',1:'Ogni mese',2:'Ogni 2 mesi',3:'Ogni 3 mesi',4:'Ogni 4 mesi',6:'Ogni 6 mesi',12:'Ogni anno'};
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
let db=null,E=[],R=[],P=[],S={a:'Persona 1',b:'Persona 2',share:50},month=today().slice(0,7),tab='mese',ed=null,loaded={},tt;
const ready=()=>loaded.spese&&loaded.ricorrenti&&loaded.rimborsi;
const nm=w=>w==='b'?S.b:S.a;
// Solo spesa e cene hanno un pagante: per le altre voci ognuno versa la sua quota, quindi non toccano il saldo.
const solo=c=>c==='spesa'||c==='cene',who=e=>solo(cat(e.cat))?nm(e.paidBy):'ognuno la sua quota';
const partA=e=>Math.round(e.amount*(e.shareA??50)/100);
const balance=()=>E.filter(e=>solo(cat(e.cat))).reduce((t,e)=>t+(e.paidBy==='b'?-partA(e):e.amount-partA(e)),0)+P.reduce((t,p)=>t+(p.from==='b'?-p.amount:p.amount),0);
const sum=l=>l.reduce((t,e)=>t+e.amount,0);
/* Voci fisse: importo sempre uguale, le registra l'app alla scadenza. Le mensili salvate prima di questa scelta contano come fisse. */
const fissa=r=>+r.every>0&&!!r.next&&r.amount>0&&(r.auto??(+r.every===1&&!solo(cat(r.cat))));
const SEZ=[
 ['fisse','Fisse','Importo sempre uguale: le registra l’app da sola alla scadenza.',fissa,{every:'1',auto:'1'},['affitto','fibra']],
 ['due','Ogni 2 mesi','Importo diverso ogni volta: lo inserisci tu.',r=>!fissa(r)&&+r.every===2,{every:'2'},['luce']],
 ['tre','Ogni 3 mesi','Importo diverso ogni volta: lo inserisci tu.',r=>!fissa(r)&&+r.every===3,{every:'3'},['acqua']],
 ['libere','Quando arriva','Senza una cadenza precisa: le registri quando arriva la bolletta.',r=>!+r.every,{every:'0'},['gas']],
 ['altre','Altre cadenze','Ogni mese con importo diverso, ogni 6 mesi, una volta all’anno.',r=>!fissa(r)&&+r.every>0&&![2,3].includes(+r.every),{every:'12'},['tributi']]];
const label=e=>e.desc||CATS[cat(e.cat)][0];
const bars=l=>{const by={};l.forEach(e=>{const k=cat(e.cat)==='altro'?label(e):CATS[cat(e.cat)][0];by[k]=(by[k]||0)+e.amount});const a=Object.entries(by).sort((x,y)=>y[1]-x[1]),mx=a[0]?.[1]||1;return a.map(([c,v])=>`<div class="cat"><div class="row sp"><b>${esc(c)}</b><span class="num">${eur(v)}</span></div><div class="track"><i style="width:${v/mx*100}%"></i></div></div>`).join('')};
function render(){
 const t=today(),L=E.filter(e=>e.date.slice(0,7)===month),A=L.reduce((s,e)=>s+partA(e),0),T=sum(L);
 $('mname').innerHTML=cap(mname(month,{month:'long'}))+(month.slice(0,4)===t.slice(0,4)?'':`<small>${month.slice(0,4)}</small>`);
 document.querySelectorAll('[data-tab]').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 document.querySelectorAll('[data-view]').forEach(v=>v.hidden=v.dataset.view!==tab);
 document.body.dataset.t=tab;$('titolo').textContent=tab==='voci'?'Voci':tab==='anno'?'Anno':'Spese di casa';
 griglia(L);
 if(!ready())return;
 $('tot').textContent=eur(T);$('parts').textContent=tab==='mese'?'Tocca una voce per aggiungere una spesa':T?`${S.a} ${eur(A)}, ${S.b} ${eur(T-A)}`:'Nessuna spesa in questo mese';
 const b=balance();$('bal').textContent=b?`${nm(b>0?'b':'a')} deve ${eur(Math.abs(b))} a ${nm(b>0?'a':'b')}`:'Siete in pari';$('settleb').hidden=!b;
 scadenze(t);
 $('cats').innerHTML=L.length?bars(L):'<p class="mut">Qui vedrai quanto pesa ogni categoria.</p>';
 list(L);voci();plan(t);year();
}
/* Un pulsante per voce: le voci tolte restano nascoste, a meno che nel mese abbiano una spesa. */
const TASTI=['spesa','cene','luce','gas','acqua','fibra','affitto','tributi','altro'];
function griglia(L){
 $('griglia').innerHTML=TASTI.map(c=>{const n=sum(L.filter(e=>cat(e.cat)===c));
  if(!n&&(S.tolte||[]).includes(c)&&!R.some(r=>cat(r.cat)===c))return '';
  const e=!ready()?'–':n%100?eur(n):eu0(n);return `<button data-act="tocca" data-c="${c}" aria-label="Aggiungi ${CATS[c][0]}. Nel mese: ${e}">${ic(c)}<b>${c==='tributi'?'Tari':CATS[c][0]}</b><span>${e}</span></button>`}).join('');
}
/* Prima quelle da registrare a mano, poi quelle che si registrano da sole. */
function scadenze(t){
 const lim=iso(new Date(pd(t).getTime()+14*864e5+36e5)),D=R.filter(r=>+r.every>0&&r.next&&r.next<=lim).sort((x,y)=>fissa(x)-fissa(y)||(x.next<y.next?-1:1)),r=D[0];
 if(!r)return $('due').innerHTML='';
 const q=r.next<t?'scaduta '+ildi(r.next):r.next===t?'scade oggi':'scade '+ildi(r.next),k=`<span><b>${esc(label(r))}</b><small>${fissa(r)?`${ildi(r.next)} si registra da sola`:q}</small></span><span class="num">${r.amount?eur(r.amount):''}</span>`;
 $('due').innerHTML=(fissa(r)?`<div class="avviso">${k}</div>`:`<button class="avviso main" data-act="pay" data-id="${esc(r.id)}">${k}</button>`)+(D.length>1?`<button class="altre" data-tab="voci">${D.length===2?'Un’altra':'Altre '+(D.length-1)} in arrivo</button>`:'');
}
function list(L=E.filter(e=>e.date.slice(0,7)===month)){
 const q=$('q').value.trim().toLowerCase(),c=$('fc').value;
 let a=[...L,...(c?[]:P.filter(p=>p.date.slice(0,7)===month).map(p=>({...p,reimb:1})))].filter(e=>(!c||cat(e.cat)===c)&&(!q||(e.reimb?'rimborso '+nm(e.from):label(e)+' '+CATS[cat(e.cat)][0]+' '+who(e)+' '+inp(e.amount)).toLowerCase().includes(q))).sort((x,y)=>x.date===y.date?(y.ts||0)-(x.ts||0):x.date<y.date?1:-1);
 if(!a.length){$('list').innerHTML=q||c?'<p class="mut" style="padding-top:14px">Nessun movimento corrisponde alla ricerca.</p>':E.length?'<p class="mut" style="padding-top:14px">Nessun movimento in questo mese.</p>':`<div class="empty" style="margin-top:14px"><b>Cominciate da qui</b><p>Aggiungi la prima spesa, toccando la sua voce nella schermata Mese.</p><button data-tab="mese">Vai al mese</button></div>`;return}
 let d='',h='';for(const e of a){if(e.date!==d){d=e.date;h+=`<li class="day">${cap(pd(d).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'}))}</li>`}
  h+=e.reimb?`<li class="it"><button class="open" data-act="edreimb" data-id="${esc(e.id)}"><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg></span><span><b>Rimborso</b><small>Da ${esc(nm(e.from))} a ${esc(nm(e.from==='a'?'b':'a'))}</small></span><span class="num">${eur(e.amount)}</span></button></li>`
  :`<li class="it"><button class="open" data-act="edit" data-id="${esc(e.id)}">${ic(e.cat)}<span><b>${esc(label(e))}</b><small>${solo(cat(e.cat))?'Pagata da '+esc(nm(e.paidBy))+', ':e.auto?'Registrata da sola, ':'Ognuno la sua quota, '}${(e.shareA??50)==50?'a metà':`${+e.shareA}% ${esc(S.a)}`}</small></span><span class="num">${eur(e.amount)}</span></button></li>`}
 $('list').innerHTML=`<ul>${h}</ul>`;
}
function voci(){
 const tolte=S.tolte||[];
 $('voci').innerHTML=SEZ.map(([k,t,d,f,,pre])=>{
  const a=R.filter(f).sort((x,y)=>label(x).localeCompare(label(y),'it')),m=pre.filter(c=>!tolte.includes(c)&&!R.some(r=>cat(r.cat)===c));
  return `<section class="sez"><div class="row sp"><h2>${t}</h2><button data-act="newrec" data-s="${k}" aria-label="Aggiungi una voce in ${t}">Aggiungi</button></div><p class="mut">${d}</p><ul>${a.map(r=>{
   const u=+r.every?null:E.filter(e=>e.recId===r.id).sort((x,y)=>x.date<y.date?1:-1)[0];
   const info=fissa(r)?`${eur(r.amount)} ${FREQ[r.every].toLowerCase()}, prossima ${dname(r.next)}`:!+r.every?(u?`Ultima ${eur(u.amount)}, ${dname(u.date)}`:'Nessuna bolletta registrata'):!r.next?`${[2,3].includes(+r.every)?'':FREQ[r.every]+'. '}In attesa della prossima bolletta`:`${[2,3].includes(+r.every)?'Prossima':(FREQ[r.every]||'')+', prossima'} ${dname(r.next)}${r.amount?', circa '+eu0(r.amount):''}`;
   return `<li>${ic(r.cat)}<span><b>${esc(label(r))}</b><small>${info}</small></span>${fissa(r)?'':`<button data-act="pay" data-id="${esc(r.id)}">Registra</button>`}<button class="pen" data-act="edrec" data-id="${esc(r.id)}" aria-label="Modifica o togli ${esc(label(r))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/></svg></button></li>`}).join('')}${m.map(c=>`<li class="vuota">${ic(c)}<span><b>${CATS[c][0]}</b><small>Da impostare</small></span><button data-act="newrec" data-s="${k}" data-c="${c}">Imposta</button><button class="pen" data-act="togli" data-c="${c}" aria-label="Togli ${CATS[c][0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>`).join('')}${a.length||m.length?'':'<li class="mut">Nessuna voce.</li>'}</ul></section>`}).join('');
}
function plan(t){
 const R0=R.filter(r=>+r.every>0&&r.next);$('piano').hidden=!R0.length;if(!R0.length)return;
 const ms=[...Array(6)].map((_,i)=>madd(t,i)),tot=ms.map(()=>0);
 const rows=[...R0].sort((a,b)=>a.next<b.next?-1:1).map(r=>{const hit=ms.map(()=>0);let d=r.next;for(let i=0;i<99&&d.slice(0,7)<=ms[5];i++){hit[Math.max(0,ms.indexOf(d.slice(0,7)))]++;d=dadd(d,+r.every||1,r.day)}
  return `<div class="plan"><button data-act="edrec" data-id="${esc(r.id)}">${esc(label(r))}<small>${FREQ[r.every]||''}, prossima ${dname(r.next)}</small></button>${hit.map((n,i)=>{tot[i]+=n*(r.amount||0);return n?`<span class="on">${r.amount?eu0(n*r.amount):'da def.'}</span>`:'<span class="off"></span>'}).join('')}</div>`}).join('');
 const avg=R0.reduce((s,r)=>s+(r.amount||0)/(+r.every||1),0);
 $('plan').innerHTML=`<div class="plan"><span class="m0"></span>${ms.map(m=>`<span>${mname(m,{month:'short'})}</span>`).join('')}</div>${rows}<div class="plan sum"><b>Totale previsto</b>${tot.map(v=>`<span>${eu0(v)}</span>`).join('')}</div><p style="margin-top:20px">Distribuite su tutto l’anno, queste voci costano in media <b>${eur(avg)} al mese</b>. Per quelle variabili conta l’ultima bolletta registrata.${R0.length<R.length?' Le voci senza una scadenza non sono comprese.':''}</p>`;
}
function year(){
 const y=month.slice(0,4),L=E.filter(e=>e.date.slice(0,4)===y),ms=[...Array(12)].map((_,i)=>y+'-'+p2(i+1)),v=ms.map(m=>sum(L.filter(e=>e.date.slice(0,7)===m))),mx=Math.max(...v,1),k=v.filter(Boolean).length;
 $('year').innerHTML=`<div class="row sp" style="margin-bottom:16px"><h2>Il ${y} mese per mese</h2><div class="row"><button data-act="py">${y-1}</button><button data-act="ny">${+y+1}</button></div></div>`+(L.length?`<div class="figs"><div>Totale<b>${eu0(sum(L))}</b></div><div>Media al mese<b>${eu0(sum(L)/k)}</b></div><div>Mese più caro<b>${cap(mname(ms[v.indexOf(mx)],{month:'long'}))}</b></div></div><div class="chart">${ms.map((m,i)=>`<button data-act="gom" data-m="${m}" class="${m===month?'sel':''}" aria-label="${mname(m)}: ${eur(v[i])}">${v[i]?`<em>${eu0(v[i])}</em>`:''}<i style="height:${v[i]/mx*82}%"></i>${mname(m,{month:'short'})}</button>`).join('')}</div><p class="mut" style="margin-top:12px">La media conta solo i mesi con spese. Tocca un mese per aprirlo.</p><section style="margin-top:32px"><h2>Le categorie nell’anno</h2>${bars(L)}</section>`:'<div class="empty">Nessuna spesa registrata in questo anno.</div>');
}
const radios=(n,o,v)=>o.map(([k,l])=>`<label><input type="radio" name="${n}" id="f-${n}-${k}" value="${k}" ${k===v?'checked':''}>${l}</label>`).join('');
const TT={new:'Nuova spesa',edit:'Modifica spesa',pay:'Registra pagamento',newrec:'Nuova voce',edrec:'Modifica voce',settle:'Registra rimborso',edreimb:'Modifica rimborso'};
/* Inserimento rapido: importo sulla tastiera, poi il nome di chi ha pagato (o Salva) e la spesa è registrata. */
function rapido(kind,v){
 ed={kind,v,rap:true};const s=solo(cat(v.cat)),g=kind==='new'?gia(v.cat):'';
 $('form').innerHTML=`<div class="row sp"><h2 id="dt" tabindex="-1">${ic(v.cat)}${esc(v.desc||CATS[cat(v.cat)][0])}</h2><button type="button" data-act="close">Annulla</button></div>
 <output id="cifra" aria-label="Importo" aria-live="polite"></output>${v.cat==='altro'&&kind==='new'?`<input name="desc" maxlength="80" placeholder="Che spesa è? (facoltativo)" aria-label="Descrizione, facoltativa" autocomplete="off" value="${esc(v.desc)}">`:''}
 <div class="tasti">${['1','2','3','4','5','6','7','8','9',',','0'].map(k=>`<button type="button" data-act="tasto" data-k="${k}"${k===','?' aria-label="Virgola"':''}>${k}</button>`).join('')}<button type="button" data-act="tasto" data-k="via" aria-label="Cancella una cifra"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6H9l-6 6 6 6h11zM12 10l4 4M16 10l-4 4"/></svg></button></div>
 ${g?`<p class="mut">${g}</p>`:''}<p class="err" id="ferr" role="alert"></p>
 ${s?`<div><p class="lab">Chi ha pagato? Tocca il nome e hai finito.</p><div class="two chi"><button type="button" class="main" data-act="paga" data-p="a">${esc(S.a)}</button><button type="button" class="main" data-act="paga" data-p="b">${esc(S.b)}</button></div></div>`:'<div class="chi"><button class="main">Salva</button></div>'}
 <div class="row sp"><span class="mut">${v.date===today()?'Oggi':cap(dname(v.date))}, ${+v.share===50?'divisa a metà':`${esc(v.share)}% ${esc(S.a)}`}</span><button type="button" class="piano" data-act="cambia">Cambia</button></div>`;
 cifra();$('dlg').className='rapido';if(!$('dlg').open)$('dlg').showModal();$('dt').focus();
}
const cifra=()=>{const[i,d]=ed.v.amt.split(',');$('cifra').textContent=n0.format(+i||0)+(d===undefined?'':','+d)+' €';$('cifra').classList.toggle('zero',!ed.v.amt)};
function tasto(k){
 let a=ed.v.amt;if(ed.nuovo!==1&&ed.kind==='pay'&&k!=='via')a='';ed.nuovo=1;
 if(k==='via')a=a.slice(0,-1);else if(k===',')a=a.includes(',')?a:(a||'0')+',';else if(a.includes(',')?a.split(',')[1].length<2:a.length<6)a=a==='0'?k:a+k;
 ed.v.amt=a;$('ferr').textContent='';cifra();
}
const gia=c=>R.some(r=>cat(r.cat)===c&&c!=='altro'&&fissa(r))?`${CATS[c][0]} si registra già da sola: aggiungila solo se è una spesa in più.`:'';
function open(kind,v){
 $('dlg').className='';ed={kind,v};const rec=/rec/.test(kind),re=/settle|reimb/.test(kind),old=/^ed/.test(kind);
 const who=[['a',esc(S.a)],['b',esc(S.b)]];
 $('form').innerHTML=`<h2 id="dt" style="margin:0">${TT[kind]}</h2>
 <label>${rec?'Importo in euro, se lo sai':'Importo in euro'}<input id="f-amt" name="amt" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(v.amt)}"></label>
 ${re?`<fieldset><legend>Chi restituisce i soldi</legend><div class="two chips">${radios('from',who,v.from)}</div></fieldset>`:`<fieldset><legend>Categoria</legend><div class="chips">${radios('cat',Object.entries(CATS).map(([k,c])=>[k,svg(k)+c[0]]),v.cat)}</div></fieldset>
 <label>${rec?'Nome, se diverso dalla categoria':'Descrizione, facoltativa'}<input id="f-desc" name="desc" maxlength="80" value="${esc(v.desc)}"></label>`}
 <div class="${rec?'two':''}"><label id="ldate">${rec?'Prossima scadenza':'Data'}<input id="f-date" name="date" type="date" value="${esc(v.date)}"></label>${rec?`<label>Frequenza<select id="f-every" name="every">${Object.entries(FREQ).map(([k,l])=>`<option value="${k}" ${k==v.every?'selected':''}>${l}</option>`).join('')}</select></label>`:''}</div>${rec?`<div class="spunta" id="lauto"><label><input type="checkbox" id="f-auto" name="auto" value="1" ${v.auto?'checked':''}>Importo fisso: registrala da sola</label><p class="mut" id="hauto"></p></div>`:'<p class="mut" id="gia" style="margin:0"></p>'}
 ${re?'':`<fieldset id="payer"><legend>${rec?'Di solito paga':'Ha pagato'}</legend><div class="two chips">${radios('paidBy',who,v.paidBy)}</div></fieldset>
 <label>Quota di ${esc(S.a)}, in %<input id="f-share" name="share" type="number" min="0" max="100" step="1" value="${esc(v.share)}"></label><p class="mut" id="split" style="margin:-6px 0 0"></p>`}
 <p class="err" id="ferr" role="alert"></p>
 <div class="row sp">${old?`<button type="button" data-act="del">${rec?'Togli':'Elimina'}</button>`:'<span></span>'}<span class="row"><button type="button" data-act="close">Annulla</button><button class="main" id="f-save">Salva</button></span></div>`;
 split();if(!$('dlg').open)$('dlg').showModal();if(!old)$('f-amt').focus();
}
function vals(){const o={...ed.v};delete o.auto;new FormData($('form')).forEach((x,k)=>o[k]=x);return o}
function split(){const s=$('split');if(!s)return;const v=vals();
 if($('lauto')){const z=v.every==='0',n=quante(v);$('lauto').hidden=$('ldate').hidden=z;$('hauto').textContent=!v.auto?(v.date?'':'Puoi lasciare vuota la data: la calcolo dalla prossima bolletta registrata.'):n>1?`La data è passata: registro ${n} pagamenti, da ${dname(v.date)} a oggi.`:n?'La registro subito, con la data che hai scelto.':'La registro il giorno della scadenza, appena uno di voi apre l’app.'}
 if($('gia'))$('gia').textContent=ed.kind==='new'?gia(v.cat):'';
 const m=money(v.amt),sh=+v.share;$('payer').hidden=!solo(v.cat);s.textContent=v.share===''||!(sh>=0&&sh<=100)?'':m>0?`${S.a} ${eur(Math.round(m*sh/100))}, ${S.b} ${eur(m-Math.round(m*sh/100))}`:`${S.a} ${sh}%, ${S.b} ${100-sh}%`}
function toast(t,undo,nome='Ripristina'){clearTimeout(tt);const o=$('toast');o.replaceChildren(document.createTextNode(t));if(undo){const b=document.createElement('button');b.textContent=nome;b.onclick=()=>{o.hidden=true;run(undo)};o.append(b)}o.hidden=false;tt=setTimeout(()=>o.hidden=true,undo?8000:3500)}
const why=()=>'Salvataggio non riuscito. Riprova.';
async function run(f){try{await f();return true}catch(e){toast(why(e));return false}}
const strip=({id,...o})=>o;
const quante=v=>{let n=0,d=v.date;if(!/^\d{4}-\d\d-\d\d$/.test(d)||!(+v.every>0))return 0;while(d<=today()&&n<36){n++;d=dadd(d,+v.every,+v.date.slice(8))}return n};
/* La bolletta aggiunta dal pulsante generale vale per la sua voce, se ce n'è una sola e la data è vicina alla scadenza. */
const voceDi=v=>{const a=R.filter(r=>v.cat!=='altro'&&!solo(v.cat)&&cat(r.cat)===v.cat);if(a.length!==1||fissa(a[0]))return;const r=a[0];return !+r.every||!r.next||v.date>=iso(new Date(pd(r.next).getTime()-r.every*15*864e5))?r:undefined};
/* Registra le voci fisse arrivate a scadenza. Il nome della spesa dipende da voce e data: due telefoni insieme non la doppiano. */
function automatiche(){
 const t=today(),fatte=[];
 for(const r of [...R].filter(fissa)){let d=r.next,n=0;while(d<=t&&n<36){const id=r.id+'-'+d;if(!E.some(e=>e.id===id))db.doc('spese/'+id).set({cat:r.cat,desc:r.desc||'',amount:r.amount,date:d,paidBy:r.paidBy||'a',shareA:r.shareA??50,ts:Date.now(),recId:r.id,due:d,auto:true});d=dadd(d,+r.every,r.day);n++}
  if(n){db.doc('ricorrenti/'+r.id).update({next:d});fatte.push(label(r))}}
 if(fatte.length)toast('Registrate da sole: '+fatte.join(', '));
}
async function save(){
 const q=ed;if(!q||q.busy)return;const v=vals(),k=ed.kind,m=money(v.amt),rec=/rec/.test(k),re=/settle|reimb/.test(k),er=t=>{$('ferr').textContent=t};
 if(!(m>0)&&!(rec&&!v.amt.trim()))return er('Scrivi un importo valido, per esempio 45,90.');
 const libera=rec&&v.every==='0',auto=rec&&!libera&&!!v.auto;if(!(rec&&!auto&&!v.date)&&!libera&&!/^\d{4}-\d\d-\d\d$/.test(v.date))return er('Scegli una data.');
 if(auto&&!(m>0))return er('Per registrarla da sola serve l’importo.');
 if(!re&&!v.cat)return er('Scegli una categoria.');
 const sh=Number(v.share);if(!re&&(v.share===''||!Number.isInteger(sh)||sh<0||sh>100))return er('La quota deve essere un numero intero da 0 a 100.');
 er('');q.busy=true;let fatto=['Salvato'];
 try{
  if(re)await(v.id?db.doc('rimborsi/'+v.id):db.collection('rimborsi').doc()).set({amount:m,from:v.from,date:v.date,ts:v.ts||Date.now()});
  else if(rec){const was=R.find(r=>r.id===v.id);await(v.id?db.doc('ricorrenti/'+v.id):db.collection('ricorrenti').doc()).set({cat:v.cat,desc:v.desc.trim(),amount:m||0,next:libera?'':v.date,day:libera||!v.date?1:was&&was.next===v.date?was.day:+v.date.slice(8),every:+v.every,auto,paidBy:v.paidBy,shareA:sh})}
  else{
   const vo=k==='new'&&voceDi(v);if(vo){v.recId=vo.id;if(+vo.every)v.due=vo.next}
   const e={cat:v.cat,desc:v.desc.trim(),amount:m,date:v.date,paidBy:v.paidBy,shareA:sh,ts:v.ts||Date.now()};
   if(v.recId){e.recId=v.recId;if(v.due)e.due=v.due}if(ed.v.auto)e.auto=true;
   const r=(k==='pay'||vo)&&R.find(r=>r.id===v.recId);
   if(k==='pay'&&(!r||v.due&&r.next!==v.due)){$('dlg').close();return toast('Questa scadenza è già stata registrata.')}
   const id=v.id||(r&&v.due?v.recId+'-'+v.due:Date.now().toString(36)+'-'+crypto.randomUUID().slice(0,8));await db.doc('spese/'+id).set(e);
   if(q.rap)fatto=[`${label(e)} ${eur(m)}${solo(cat(v.cat))?', ha pagato '+nm(v.paidBy):''}`,...(r?[]:[()=>db.doc('spese/'+id).delete(),'Annulla'])];
   if(r)await db.doc('ricorrenti/'+r.id).update(v.due?{next:dadd(r.next,+r.every,r.day),amount:m}:+r.every?{next:dadd(v.date,+r.every),day:+v.date.slice(8),amount:m}:{amount:m});
   if(!v.id&&solo(v.cat))L.set('chi',v.paidBy);
   month=v.date.slice(0,7);
  }
  $('dlg').close();toast(...fatto);render();
 }catch(e){q.busy=false;er(why(e))}
}
async function del(){
 const id=ed.v.id,col={edit:'spese',edrec:'ricorrenti',edreimb:'rimborsi'}[ed.kind],src={spese:E,ricorrenti:R,rimborsi:P}[col].find(x=>x.id===id);if(!src)return $('dlg').close();
 const r=src.recId&&R.find(r=>r.id===src.recId),back=r&&src.due&&+r.every>0&&!fissa(r)&&dadd(src.due,+r.every,r.day)===r.next;
 const c=col==='ricorrenti'&&cat(src.cat);if(c&&c!=='altro')await casa({tolte:[...new Set([...(S.tolte||[]),c])]});
 if(await run(async()=>{await db.doc(col+'/'+id).delete();if(back)await db.doc('ricorrenti/'+r.id).update({next:src.due})})){$('dlg').close();toast('Eliminato',async()=>{await db.doc(col+'/'+id).set(strip(src));if(back)await db.doc('ricorrenti/'+r.id).update({next:r.next})})}
}
const casa=o=>db.doc('impostazioni/casa').set({a:S.a,b:S.b,share:S.share,tolte:S.tolte||[],...o});
const blank=()=>({amt:'',cat:'',desc:'',date:today(),paidBy:L.get('chi')==='b'?'b':'a',share:String(S.share),every:'1'});
const ACT={
 prev(){month=madd(month,-1);render()},next(){month=madd(month,1);render()},py(){month=madd(month,-12);render()},ny(){month=madd(month,12);render()},
 gom(b){month=b.dataset.m;go('mese')},
 tocca(b){const c=b.dataset.c,a=R.filter(r=>cat(r.cat)===c);rapido('new',{...blank(),cat:c,...(a.length===1&&c!=='altro'?{share:String(a[0].shareA??50)}:{})})},
 tasto(b){tasto(b.dataset.k)},paga(b){ed.v.paidBy=b.dataset.p;save()},cambia(){open(ed.kind,vals())},newrec(b){const s=SEZ.find(x=>x[0]===b.dataset.s)||SEZ[0];open('newrec',{...blank(),every:'1',...s[4],cat:b.dataset.c||'',date:b.dataset.c==='affitto'?madd(today(),1)+'-01':''})},
 togli(b){casa({tolte:[...(S.tolte||[]),b.dataset.c]});toast('Tolta',()=>casa({tolte:(S.tolte||[]).filter(c=>c!==b.dataset.c)}))},
 edit(b){const e=E.find(x=>x.id===b.dataset.id);e&&open('edit',{...e,amt:inp(e.amount),share:String(e.shareA??50)})},
 edrec(b){const r=R.find(x=>x.id===b.dataset.id);r&&open('edrec',{...r,auto:fissa(r)?'1':'',every:String(+r.every||0),amt:inp(r.amount),date:r.next||'',share:String(r.shareA??50)})},
 pay(b){const r=R.find(x=>x.id===b.dataset.id);r&&rapido('pay',{amt:inp(r.amount),cat:r.cat,desc:r.desc,date:today(),paidBy:r.paidBy,share:String(r.shareA??50),recId:r.id,due:+r.every?r.next:''})},
 settle(){const x=balance();open('settle',{amt:inp(Math.abs(x)),from:x>0?'b':'a',date:today()})},
 edreimb(b){const p=P.find(x=>x.id===b.dataset.id);p&&open('edreimb',{...p,amt:inp(p.amount)})},
 close(){$('dlg').close()},del,
 async link(){toast(await Dati.copia()?'Link copiato':'Il telefono non ha permesso la copia.')},
 async csv(){const c=s=>{s=String(s);if(/^[=+\-@]/.test(s))s="'"+s;return s.replace(/[\t\r\n]+/g,' ')};const t=[['Data','Tipo','Descrizione','Importo','Pagato da','Quota '+S.a,'Quota '+S.b],...[...E,...P.map(p=>({...p,re:1}))].sort((a,b)=>a.date<b.date?-1:1).map(e=>e.re?[e.date,'Rimborso','',inp(e.amount),nm(e.from),'','']:[e.date,CATS[cat(e.cat)][0],e.desc||'',inp(e.amount),who(e),(partA(e)/100).toFixed(2).replace('.',','),((e.amount-partA(e))/100).toFixed(2).replace('.',',')])].map(r=>r.map(c).join('\t')).join('\n');try{await navigator.clipboard.writeText(t);toast('Copiato')}catch{toast('Il browser non ha permesso la copia.')}}
};
function go(t){tab=['mese','movimenti','voci','anno'].includes(t)?t:'mese';render();scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act],[data-tab]');if(!b)return;if(b.dataset.tab)return go(b.dataset.tab);if(!ready()&&!/^(prev|next|py|ny|gom|close)$/.test(b.dataset.act))return;ACT[b.dataset.act](b)});
$('form').addEventListener('submit',e=>{e.preventDefault();save()});$('form').addEventListener('input',split);
$('dlg').addEventListener('close',()=>{if(!$('dlg').open)ed=null});
/* dal Mac l'importo si scrive anche con la tastiera */
$('dlg').addEventListener('keydown',e=>{if(!ed?.rap||e.target.matches('input')||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key==='.'?',':e.key==='Backspace'?'via':e.key;if(/^(\d|,|via)$/.test(k)){e.preventDefault();tasto(k)}});
$('q').addEventListener('input',()=>list());$('fc').addEventListener('change',()=>list());
$('fc').innerHTML='<option value="">Tutte le categorie</option>'+Object.entries(CATS).map(([k,c])=>`<option value="${k}">${c[0]}</option>`).join('');
let cdirty=false;const cfill=()=>{if(cdirty)return;$('c-a').value=S.a;$('c-b').value=S.b;$('c-s').value=S.share};
$('cf').addEventListener('input',()=>cdirty=true);
$('cf').addEventListener('submit',async e=>{e.preventDefault();if(!db)return;if(await run(()=>casa({a:$('c-a').value.trim()||'Persona 1',b:$('c-b').value.trim()||'Persona 2',share:+$('c-s').value}))){cdirty=false;toast('Salvato');if($('casa').classList.contains('primo')){$('casa').classList.remove('primo');go('mese')}}});
const note=t=>{$('note').textContent=t;$('note').hidden=!t};
let nomi=null;
function stato(s){
 const n=s.coda===1?'1 modifica da inviare':s.coda+' modifiche da inviare',muto=s.errore?.code==='muto';
 note(!s.errore?(nomi===false?'Per cominciare, scrivi i vostri nomi e premi Salva.':''):!s.pronto?(navigator.onLine?'Google non risponde. Riprovo da sola tra poco. Se continua, controlla il link di collegamento.':'Sei senza rete. La prima volta serve per caricare i dati.')
  :!muto?`Lo script su Google ha dato un errore${s.errore.message?': '+s.errore.message:''}. ${s.coda?n+': restano salvate su questo telefono.':'Vedi gli ultimi dati salvati.'}`:s.coda?`${n}: ${s.coda===1?'parte da sola':'partono da sole'} quando torna il collegamento.`:'Senza collegamento: vedi gli ultimi dati salvati su questo telefono.');
 if(s.fresco&&!s.errore&&!s.coda)automatiche();
 if(!s.pronto&&s.errore)$('bal').textContent='Dati non ancora disponibili';
}
function avvia(){
 document.body.classList.remove('chiusa');$('collega').hidden=true;$('bal').textContent='Caricamento…';Dati.invito();
 const db0=db=Dati.db,sub=(n,f)=>db0.collection(n).onSnapshot(a=>{f(a.map(x=>({...x.data(),id:x.id})));loaded[n]=1;render()}),ok=x=>typeof x.date==='string'&&Number.isFinite(x.amount);
 sub('spese',a=>E=a.filter(ok));sub('ricorrenti',a=>R=a.filter(r=>r.next===''||/^\d{4}-\d\d-\d\d$/.test(r.next)));sub('rimborsi',a=>P=a.filter(ok));
 db.doc('impostazioni/casa').onSnapshot(s=>{const prima=nomi===null;nomi=s.exists;if(s.exists){S={...S,...s.data()};cfill();render()}else if(prima){$('casa').classList.add('primo');go('voci')}});
 Dati.stato(stato);Dati.invia();
}
cfill();go('mese');
if(Dati.collegata())avvia();
else $('collega').hidden=false;
$('collega').addEventListener('submit',e=>{e.preventDefault();if(!Dati.collega($('k-link').value))return $('k-err').textContent='Questo link non è completo. Copialo di nuovo per intero.';avvia();go('mese')});
}
