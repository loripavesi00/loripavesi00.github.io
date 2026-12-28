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
let db=null,E=[],R=[],P=[],S={a:'Persona 1',b:'Persona 2',share:50},month=today().slice(0,7),tab='casa',ed=null,loaded={},tt;
const ready=()=>loaded.spese&&loaded.ricorrenti&&loaded.rimborsi;
const nm=w=>w==='b'?S.b:S.a;
// Solo spesa e cene hanno un pagante: per le altre voci ognuno versa la sua quota, quindi non toccano il saldo.
const solo=c=>c==='spesa'||c==='cene',who=e=>solo(cat(e.cat))?nm(e.paidBy):'ognuno la sua quota';
const partA=e=>Math.round(e.amount*(e.shareA??50)/100);
const balance=()=>E.filter(e=>solo(cat(e.cat))).reduce((t,e)=>t+(e.paidBy==='b'?-partA(e):e.amount-partA(e)),0)+P.reduce((t,p)=>t+(p.from==='b'?-p.amount:p.amount),0);
const sum=l=>l.reduce((t,e)=>t+e.amount,0);
/* Voci fisse: importo sempre uguale, le registra l'app alla scadenza. Le mensili salvate prima di questa scelta contano come fisse. */
const fissa=r=>+r.every>0&&!!r.next&&r.amount>0&&(r.auto??(+r.every===1&&!solo(cat(r.cat))));
/* Le voci proposte e come partono quando si impostano. */
const VOCI={affitto:{every:'1',auto:'1'},fibra:{every:'1',auto:'1'},luce:{every:'2'},acqua:{every:'3'},gas:{every:'0'},tributi:{every:'12'}};
const label=e=>e.desc||CATS[cat(e.cat)][0];
const breve=d=>pd(d).toLocaleDateString('it-IT',{day:'numeric',month:'short'});
const icona=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const urgente=(r,t=today())=>+r.every>0&&!!r.next&&!fissa(r)&&r.next<=iso(new Date(pd(t).getTime()+14*864e5+36e5));
const mancanti=()=>Object.keys(VOCI).filter(c=>!(S.tolte||[]).includes(c)&&!R.some(r=>cat(r.cat)===c));
const storia=r=>{const uniche=cat(r.cat)!=='altro'&&!solo(cat(r.cat))&&R.filter(x=>cat(x.cat)===cat(r.cat)).length===1;return E.filter(e=>e.recId===r.id||uniche&&cat(e.cat)===cat(r.cat)).sort((x,y)=>x.date<y.date?1:-1)};
const riga=(c,t,s,n,a)=>`<li><button ${a}>${ic(c)}<span><b>${t}</b><small>${s}</small></span><span class="num">${n}</span></button></li>`;
const gruppo=(t,n,r)=>r.length?`<div class="row sp gt"><h2>${t}</h2><span>${n}</span></div><ul class="carta">${r.join('')}</ul>`:'';
function render(){
 const t=today();
 document.querySelectorAll('[data-tab]').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 document.querySelectorAll('[data-view]').forEach(v=>v.hidden=v.dataset.view!==tab);
 $('mname').textContent=cap(mname(t,{month:'long'}));
 $('giorno').innerHTML=[['spesa','Spesa'],['cene','Cena fuori'],['altro','Altro']].map(([c,n])=>`<button data-act="tocca" data-c="${c}">${ic(c)}<b>${n}</b></button>`).join('');
 if(!ready())return;
 $('tot').textContent=eur(sum(E.filter(e=>e.date.slice(0,7)===t.slice(0,7))));
 const b=balance();$('bal').textContent=b?`${nm(b>0?'b':'a')} deve ${eur(Math.abs(b))} a ${nm(b>0?'a':'b')}`:'Siete in pari';$('settleb').hidden=!b;
 tasti(t);scadenze(t);spese();
}
/* Un pulsante per voce, prima quelle che scadono prima. */
function tasti(t){
 const k=r=>+r.every&&r.next?r.next:'9',a=[...R].sort((x,y)=>k(x)<k(y)?-1:k(x)>k(y)?1:label(x).localeCompare(label(y),'it'));
 $('fisse').innerHTML=a.map(r=>{const u=urgente(r,t);return `<button data-act="voce" data-id="${esc(r.id)}">${ic(r.cat)}<b>${esc(r.desc||(cat(r.cat)==='tributi'?'Tari':label(r)))}</b><span class="${u?'urge':''}">${!+r.every?'quando arriva':!r.next?'in attesa':(u?(r.next<t?'scaduta ':r.next===t?'scade oggi':'scade '):'')+(u&&r.next===t?'':breve(r.next))}</span></button>`}).join('')
  +mancanti().map(c=>`<button class="vuota" data-act="voce" data-c="${c}">${ic(c)}<b>${c==='tributi'?'Tari':CATS[c][0]}</b><span>da impostare</span></button>`).join('');
}
let lontane=false;
function scadenze(t){
 $('paga').innerHTML=R.filter(r=>urgente(r,t)).sort((x,y)=>x.next<y.next?-1:1).map(r=>`<div class="avviso">${ic(r.cat)}<span><b>${esc(label(r))}, ${r.next<t?'scaduta '+ildi(r.next):r.next===t?'scade oggi':'scade '+ildi(r.next)}</b><small>${r.amount?eur(r.amount):'Importo da scrivere'}</small></span><button data-act="pay" data-id="${esc(r.id)}" aria-label="${esc(label(r))}: pagata">Pagata</button></div>`).join('');
 const dt=R.filter(r=>+r.every>0&&r.next),ms=[...Array(6)].map((_,i)=>madd(t,i)),per=ms.map(()=>[]);
 for(const r of dt){let d=r.next;for(let i=0;i<99&&d.slice(0,7)<=ms[5];i++){per[Math.max(0,ms.indexOf(d.slice(0,7)))].push({r,d});d=dadd(d,+r.every,r.day)}}
 const n=lontane?6:3;
 let h=ms.slice(0,n).map((m,i)=>{const a=per[i].sort((x,y)=>x.d<y.d?-1:1),tot=a.reduce((s,x)=>s+(x.r.amount||0),0);
  return gruppo(cap(mname(m,{month:'long'}))+(m.slice(0,4)===t.slice(0,4)?'':' '+m.slice(0,4)),tot?(a.every(x=>fissa(x.r))?'':'circa ')+eu0(tot):'',a.map(({r,d})=>riga(r.cat,esc(label(r)),`${dname(d)}, ${fissa(r)?'in automatico':FREQ[r.every].toLowerCase()}`,!r.amount?'':fissa(r)?eur(r.amount):'circa '+eu0(r.amount),`data-act="voce" data-id="${esc(r.id)}"`)))}).join('');
 if(per.slice(3).some(a=>a.length))h+=`<button class="link largo" data-act="lontane">${lontane?'Mostra solo tre mesi':'Mostra altri tre mesi'}</button>`;
 h+=gruppo('Senza una data','',[...R.filter(r=>!+r.every||!r.next).map(r=>{const u=storia(r)[0];return riga(r.cat,esc(label(r)),+r.every?`${FREQ[r.every]}, in attesa della prima bolletta`:u?'Quando arriva, ultima '+ildi(u.date):'Quando arriva',u?eur(u.amount):'',`data-act="voce" data-id="${esc(r.id)}"`)}),
  ...mancanti().map(c=>riga(c,CATS[c][0],'Da impostare','<span class="urge">Imposta</span>',`data-act="voce" data-c="${c}"`))]);
 if(dt.length)h+=`<p class="mut nota">In media ${eur(dt.reduce((s,r)=>s+(r.amount||0)/+r.every,0))} al mese. Per gli importi variabili conta l’ultima bolletta.</p>`;
 $('arrivo').innerHTML=h||'<p class="mut">Nessuna voce. Aggiungi affitto e bollette per vedere quando scadono.</p>';
}
let anno=false,filtro='';
const scelte=()=>E.filter(e=>e.date.startsWith(anno?month.slice(0,4)+'-':month));
function spese(){
 const y=month.slice(0,4),L=E.filter(e=>e.date.startsWith(y+'-')),ms=[...Array(12)].map((_,i)=>y+'-'+p2(i+1)),v=ms.map(m=>sum(L.filter(e=>e.date.startsWith(m)))),mx=Math.max(...v,1),k=v.filter(Boolean).length,M=scelte(),T=sum(M),A=M.reduce((s,e)=>s+partA(e),0);
 $('anno').textContent=y;
 $('grafico').innerHTML=`<div class="row sp"><b>${anno?'Tutto il '+y:cap(mname(month,{month:'long'}))}</b><b class="big">${eur(T)}</b></div>${T?`<small class="mut">${esc(S.a)} ${eur(A)}, ${esc(S.b)} ${eur(T-A)}</small>`:''}<div class="chart">${ms.map((m,i)=>`<button data-act="gom" data-m="${m}" aria-pressed="${!anno&&m===month}" aria-label="${mname(m)}: ${eur(v[i])}"><i class="${v[i]?'':'zero'}" style="height:${v[i]?Math.max(3,v[i]/mx*84):3}px"></i>${mname(m,{month:'short'})[0].toUpperCase()}</button>`).join('')}</div>`;
 $('tutto').hidden=!k;$('tutto').innerHTML=anno?`Torna a ${mname(month,{month:'long'})}`:`Tutto il ${y}: ${eu0(sum(L))}, in media ${eu0(sum(L)/k)} al mese`;
 const by={};M.forEach(e=>{const c=cat(e.cat);by[c]=(by[c]||0)+e.amount});if(filtro&&!by[filtro])filtro='';
 $('filtri').innerHTML=M.length?`<button data-act="cerca" aria-label="Cerca" aria-pressed="${!$('q').hidden}">${icona('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5')}</button>`+Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`<button data-act="filtra" data-c="${c}" aria-pressed="${c===filtro}">${svg(c)}<b>${c==='tributi'?'Tari':c==='cene'?'Cene':CATS[c][0]}</b><span>${n%100?eur(n):eu0(n)}</span></button>`).join(''):'';
 list(M);
}
function list(L=scelte()){
 const q=$('q').hidden?'':$('q').value.trim().toLowerCase(),t=today(),ieri=iso(new Date(pd(t).getTime()-12*36e5));
 const a=[...L,...(filtro?[]:P.filter(p=>p.date.startsWith(anno?month.slice(0,4)+'-':month)).map(p=>({...p,reimb:1})))].filter(e=>(!filtro||cat(e.cat)===filtro)&&(!q||(e.reimb?'rimborso '+nm(e.from):label(e)+' '+CATS[cat(e.cat)][0]+' '+who(e)+' '+inp(e.amount)).toLowerCase().includes(q))).sort((x,y)=>x.date===y.date?(y.ts||0)-(x.ts||0):x.date<y.date?1:-1);
 if(!a.length){$('list').innerHTML=E.length?`<p class="mut nota">${q?'Nessuna spesa corrisponde alla ricerca.':'Nessuna spesa in questo '+(anno?'anno':'mese')+'.'}</p>`:'<div class="carta"><b>Cominciate da qui</b><p>Aggiungi la prima spesa toccando la sua voce nella pagina Casa.</p><button data-tab="casa">Vai a Casa</button></div>';return}
 const g={};for(const e of a)(g[e.date]??=[]).push(e);
 const chi=w=>`<i class="ava ${w==='b'?'b':''}" aria-hidden="true">${esc(nm(w)[0]?.toUpperCase())}</i>${esc(nm(w))}`,quota=e=>(e.shareA??50)==50?'':`, ${+e.shareA}% ${esc(S.a)}`;
 $('list').innerHTML=Object.entries(g).map(([d,r])=>gruppo(d===t?'Oggi':d===ieri?'Ieri':cap(pd(d).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',...(anno?{month:'long'}:{})})),'',r.map(e=>e.reimb
  ?`<li><button data-act="edreimb" data-id="${esc(e.id)}"><span class="ic">${icona('M4 8h15l-4-4M20 16H5l4 4')}</span><span><b>Rimborso</b><small>Da ${esc(nm(e.from))} a ${esc(nm(e.from==='a'?'b':'a'))}</small></span><span class="num">${eur(e.amount)}</span></button></li>`
  :riga(e.cat,esc(label(e)),solo(cat(e.cat))?chi(e.paidBy)+quota(e):quota(e).slice(2)||'Metà a testa',eur(e.amount),`data-act="edit" data-id="${esc(e.id)}"`)))).join('');
}
const radios=(n,o,v)=>o.map(([k,l])=>`<label><input type="radio" name="${n}" id="f-${n}-${k}" value="${k}" ${k===v?'checked':''}>${l}</label>`).join('');
const TT={new:'Nuova spesa',edit:'Modifica spesa',pay:'Registra pagamento',newrec:'Nuova voce',edrec:'Modifica voce',settle:'Registra rimborso',edreimb:'Modifica rimborso'};
/* Inserimento rapido: importo sulla tastiera, poi il nome di chi ha pagato (o Salva) e la spesa è registrata. */
function rapido(kind,v){
 ed={kind,v,rap:true};const s=solo(cat(v.cat)),g=kind==='new'?gia(v.cat):'';
 $('form').innerHTML=`${capo(v.cat,esc(v.desc||(v.cat==='cene'?'Cena fuori':CATS[cat(v.cat)][0])),`${v.date===today()?'Oggi':cap(dname(v.date))}, ${+v.share===50?'a metà':`${esc(v.share)}% ${esc(S.a)}`}`)}
 <output id="cifra" aria-label="Importo" aria-live="polite"></output>${v.cat==='altro'&&kind==='new'?`<input name="desc" maxlength="80" placeholder="Che spesa è? (facoltativo)" aria-label="Descrizione, facoltativa" autocomplete="off" value="${esc(v.desc)}">`:''}
 <div class="tasti">${['1','2','3','4','5','6','7','8','9',',','0'].map(k=>`<button type="button" data-act="tasto" data-k="${k}"${k===','?' aria-label="Virgola"':''}>${k}</button>`).join('')}<button type="button" data-act="tasto" data-k="via" aria-label="Cancella una cifra"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6H9l-6 6 6 6h11zM12 10l4 4M16 10l-4 4"/></svg></button></div>
 ${g?`<p class="mut">${g}</p>`:''}<p class="err" id="ferr" role="alert"></p>
 ${s?`<div><p class="lab">Chi ha pagato?</p><div class="two chi"><button type="button" class="main" data-act="paga" data-p="a">${esc(S.a)}</button><button type="button" class="main" data-act="paga" data-p="b">${esc(S.b)}</button></div></div>`:'<div class="chi"><button class="main">Salva</button></div>'}
 <button type="button" class="link" data-act="cambia">Cambia data, quota o nome</button>`;
 cifra();$('dlg').className='foglio rapido';if(!$('dlg').open)$('dlg').showModal();$('dt').focus();
}
const cifra=()=>{const[i,d]=ed.v.amt.split(',');$('cifra').textContent=n0.format(+i||0)+(d===undefined?'':','+d)+' €';$('cifra').classList.toggle('zero',!ed.v.amt)};
function tasto(k){
 let a=ed.v.amt;if(ed.nuovo!==1&&ed.kind==='pay'&&k!=='via')a='';ed.nuovo=1;
 if(k==='via')a=a.slice(0,-1);else if(k===',')a=a.includes(',')?a:(a||'0')+',';else if(a.includes(',')?a.split(',')[1].length<2:a.length<6)a=a==='0'?k:a+k;
 ed.v.amt=a;$('ferr').textContent='';cifra();
}
const chiudi='<button type="button" class="tondo" data-act="close" aria-label="Chiudi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
const capo=(c,t,s)=>`<div class="capo">${c?ic(c):''}<div><h2 id="dt" tabindex="-1">${t}</h2>${s?`<p class="mut">${s}</p>`:''}</div>${chiudi}</div>`;
function foglio(kind,v,h){ed={kind,v,sola:true};$('form').innerHTML=h;$('dlg').className='foglio';if(!$('dlg').open)$('dlg').showModal();$('dt').focus()}
/* La voce aperta: ultime bollette e tutto quello che si può fare. */
function foglioVoce(r){
 const f=fissa(r),u=storia(r).slice(0,3);
 foglio('edrec',{...r},capo(r.cat,esc(label(r)),f?`${eur(r.amount)} ${FREQ[r.every].toLowerCase()}, in automatico. Prossima ${ildi(r.next)}.`:!+r.every?'Si registra quando arriva la bolletta':FREQ[r.every]+(r.next?', prossima '+ildi(r.next):', in attesa della prima bolletta'))
  +(u.length?`<ul class="carta">${u.map(e=>`<li><button type="button" data-act="edit" data-id="${esc(e.id)}"><span>${dname(e.date)}${e.date.slice(0,4)===today().slice(0,4)?'':' '+e.date.slice(0,4)}</span><span class="num">${eur(e.amount)}</span></button></li>`).join('')}</ul>`:'')
  +(f?'':'<button type="button" class="main grosso" data-act="bolletta">Registra una bolletta</button>')+'<div class="two"><button type="button" class="tenue" data-act="modifica">Modifica</button><button type="button" class="tenue rosso" data-act="togliVoce">Togli</button></div><p class="err" id="ferr" role="alert"></p>');
}
function foglioNuova(c){
 foglio('nuova',{cat:c},capo(c,CATS[c][0],'Da impostare')+`<button type="button" class="main grosso" data-act="imposta">${VOCI[c].auto?'Imposta importo e scadenza':'Imposta la scadenza'}</button><div class="two"><button type="button" class="tenue" data-act="bolletta">Registra una spesa</button><button type="button" class="tenue rosso" data-act="togliVoce">Togli</button></div>`);
}
function impost(){
 const r=(a,d,t,s)=>`<li><button type="button" data-act="${a}"><span class="ic chiaro">${icona(d)}</span><span><b>${t}</b><small>${s}</small></span><span aria-hidden="true">›</span></button></li>`;
 foglio('impost',{},capo('','Impostazioni')+`<ul class="carta">${r('nomi','M8 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2 20c0-4 3-6 6-6s6 2 6 6M16 11a3 3 0 1 0 0-6M17 14c3 0 5 2 5 6','Nomi e quota',`${esc(S.a)} e ${esc(S.b)}, ${+S.share===50?'a metà':+S.share+'% e '+(100-S.share)+'%'}`)}${r('link','M4 12v8h16v-8M12 15V3M8 7l4-4 4 4','Dai l’app a '+esc(nomi?S.b:'un’altra persona'),'Copia il link: chi lo apre vede e cambia tutto')}${r('csv','M8 8h12v12H8zM4 16V4h12','Copia le spese','Da incollare in Excel o Fogli Google')}</ul>`);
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
const gia=c=>R.some(r=>cat(r.cat)===c&&c!=='altro'&&fissa(r))?`${CATS[c][0]} si registra già da sola: aggiungila solo se è una spesa in più.`:'';
function open(kind,v){
 $('dlg').className='foglio';ed={kind,v};const rec=/rec/.test(kind),re=/settle|reimb/.test(kind),old=/^ed/.test(kind);
 const who=[['a',esc(S.a)],['b',esc(S.b)]];
 $('form').innerHTML=`<h2 id="dt">${TT[kind]}</h2>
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
 if(await run(async()=>{await db.doc(col+'/'+id).delete();if(back)await db.doc('ricorrenti/'+r.id).update({next:src.due})})){$('dlg').close();toast('Eliminato',async()=>{await db.doc(col+'/'+id).set(strip(src));if(c&&c!=='altro')await casa({tolte:(S.tolte||[]).filter(x=>x!==c)});if(back)await db.doc('ricorrenti/'+r.id).update({next:r.next})})}
}
const casa=o=>db.doc('impostazioni/casa').set({a:S.a,b:S.b,share:S.share,tolte:S.tolte||[],...o});
const blank=()=>({amt:'',cat:'',desc:'',date:today(),paidBy:L.get('chi')==='b'?'b':'a',share:String(S.share),every:'1'});
const ACT={
 py(){month=madd(month,-12);render()},ny(){month=madd(month,12);render()},
 gom(b){month=b.dataset.m;anno=false;spese()},tutto(){anno=!anno;spese()},lontane(){lontane=!lontane;scadenze(today())},
 filtra(b){filtro=filtro===b.dataset.c?'':b.dataset.c;spese()},cerca(){const q=$('q');q.hidden=!q.hidden;if(q.hidden)q.value='';spese();if(!q.hidden)q.focus()},
 voce(b){const r=R.find(x=>x.id===b.dataset.id);if(r)foglioVoce(r);else if(b.dataset.c)foglioNuova(b.dataset.c)},bolletta(){const id=ed.v.id;ACT[id?'pay':'tocca']({dataset:{id,c:ed.v.cat}})},imposta(){ACT.newrec({dataset:{c:ed.v.cat}})},modifica(){ACT.edrec({dataset:{id:ed.v.id}})},togliVoce(){if(ed.v.id)return del();const c=ed.v.cat;$('dlg').close();ACT.togli({dataset:{c}})},
 impost,nomi:fogliNomi,
 tocca(b){const c=b.dataset.c,a=R.filter(r=>cat(r.cat)===c);rapido('new',{...blank(),cat:c,...(a.length===1&&c!=='altro'?{share:String(a[0].shareA??50)}:{})})},
 tasto(b){tasto(b.dataset.k)},paga(b){ed.v.paidBy=b.dataset.p;save()},cambia(){open(ed.kind,vals())},newrec(b){const c=b.dataset.c;open('newrec',{...blank(),...VOCI[c],cat:b.dataset.c||'',date:b.dataset.c==='affitto'?madd(today(),1)+'-01':''})},
 togli(b){casa({tolte:[...(S.tolte||[]),b.dataset.c]});toast('Tolta',()=>casa({tolte:(S.tolte||[]).filter(c=>c!==b.dataset.c)}))},
 edit(b){const e=E.find(x=>x.id===b.dataset.id);e&&open('edit',{...e,amt:inp(e.amount),share:String(e.shareA??50)})},
 edrec(b){const r=R.find(x=>x.id===b.dataset.id);r&&open('edrec',{...r,auto:fissa(r)?'1':'',every:String(+r.every||0),amt:inp(r.amount),date:r.next||'',share:String(r.shareA??50)})},
 pay(b){const r=R.find(x=>x.id===b.dataset.id);r&&rapido('pay',{amt:inp(r.amount),cat:r.cat,desc:r.desc,date:today(),paidBy:r.paidBy,share:String(r.shareA??50),recId:r.id,due:+r.every?r.next:''})},
 settle(){const x=balance();open('settle',{amt:inp(Math.abs(x)),from:x>0?'b':'a',date:today()})},
 edreimb(b){const p=P.find(x=>x.id===b.dataset.id);p&&open('edreimb',{...p,amt:inp(p.amount)})},
 close(){$('dlg').close()},del,
 async link(){$('dlg').close();toast(await Dati.copia()?'Link copiato':'Il telefono non ha permesso la copia.')},
 async csv(){$('dlg').close();const c=s=>{s=String(s);if(/^[=+\-@]/.test(s))s="'"+s;return s.replace(/[\t\r\n]+/g,' ')};const t=[['Data','Tipo','Descrizione','Importo','Pagato da','Quota '+S.a,'Quota '+S.b],...[...E,...P.map(p=>({...p,re:1}))].sort((a,b)=>a.date<b.date?-1:1).map(e=>e.re?[e.date,'Rimborso','',inp(e.amount),nm(e.from),'','']:[e.date,CATS[cat(e.cat)][0],e.desc||'',inp(e.amount),who(e),(partA(e)/100).toFixed(2).replace('.',','),((e.amount-partA(e))/100).toFixed(2).replace('.',',')])].map(r=>r.map(c).join('\t')).join('\n');try{await navigator.clipboard.writeText(t);toast('Copiato')}catch{toast('Il browser non ha permesso la copia.')}}
};
function go(t){tab=['casa','scadenze','spese'].includes(t)?t:'casa';render();scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act],[data-tab]');if(!b)return;if(b.dataset.tab)return go(b.dataset.tab);if(!ready()&&!/^close$/.test(b.dataset.act))return;ACT[b.dataset.act](b)});
$('form').addEventListener('submit',e=>{e.preventDefault();if(ed?.kind==='nomi')salvaNomi();else if(!ed?.sola)save()});$('form').addEventListener('input',split);
$('dlg').addEventListener('close',()=>{if(!$('dlg').open)ed=null});
/* dal Mac l'importo si scrive anche con la tastiera */
$('dlg').addEventListener('keydown',e=>{if(!ed?.rap||e.target.matches('input')||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key==='.'?',':e.key==='Backspace'?'via':e.key;if(/^(\d|,|via)$/.test(k)){e.preventDefault();tasto(k)}});
$('q').addEventListener('input',()=>list());
/* un tocco fuori chiude i fogli in cui non c'è niente da perdere */
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg')&&(ed?.rap?!ed.nuovo:ed?.sola&&ed.kind!=='nomi'))$('dlg').close()});
const note=t=>{$('note').textContent=t;$('note').hidden=!t};
let nomi=null;
function stato(s){
 const n=s.coda===1?'1 modifica da inviare':s.coda+' modifiche da inviare',muto=s.errore?.code==='muto';
 note(!s.errore?(nomi===false?'Per cominciare, scrivi i vostri nomi nelle impostazioni.':''):!s.pronto?(navigator.onLine?'Google non risponde. Riprovo da sola tra poco. Se continua, controlla il link di collegamento.':'Sei senza rete. La prima volta serve per caricare i dati.')
  :!muto?`Lo script su Google ha dato un errore${s.errore.message?': '+s.errore.message:''}. ${s.coda?n+': restano salvate su questo telefono.':'Vedi gli ultimi dati salvati.'}`:s.coda?`${n}: ${s.coda===1?'parte da sola':'partono da sole'} quando torna il collegamento.`:'Senza collegamento: vedi gli ultimi dati salvati su questo telefono.');
 if(s.fresco&&!s.errore&&!s.coda)automatiche();
 if(!s.pronto&&s.errore)$('bal').textContent='Dati non ancora disponibili';
}
function avvia(){
 document.body.classList.remove('chiusa');$('collega').hidden=true;$('bal').textContent='Caricamento…';Dati.invito();
 const db0=db=Dati.db,sub=(n,f)=>db0.collection(n).onSnapshot(a=>{f(a.map(x=>({...x.data(),id:x.id})));loaded[n]=1;render()}),ok=x=>typeof x.date==='string'&&Number.isFinite(x.amount);
 sub('spese',a=>E=a.filter(ok));sub('ricorrenti',a=>R=a.filter(r=>r.next===''||/^\d{4}-\d\d-\d\d$/.test(r.next)));sub('rimborsi',a=>P=a.filter(ok));
 db.doc('impostazioni/casa').onSnapshot(s=>{const prima=nomi===null;nomi=s.exists;if(s.exists){S={...S,...s.data()};render()}else if(prima)fogliNomi()});
 Dati.stato(stato);Dati.invia();
}
go('casa');
if(Dati.collegata())avvia();
else $('collega').hidden=false;
$('collega').addEventListener('submit',e=>{e.preventDefault();if(!Dati.collega($('k-link').value))return $('k-err').textContent='Questo link non è completo. Copialo di nuovo per intero.';avvia();go('casa')});
}
