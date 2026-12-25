{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pad=n=>String(n).padStart(2,'0'),key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dt=k=>{const[y,m,d]=k.split('-');return new Date(+y,m-1,+d,12)},plus=(k,n)=>{const d=dt(k);d.setDate(d.getDate()+n);return key(d)};
const monday=k=>plus(k,-((dt(k).getDay()+6)%7)),now=()=>key(new Date());
const fmt=(k,o)=>dt(k).toLocaleDateString('it-IT',o),cap=s=>s[0].toUpperCase()+s.slice(1);
const mins=t=>{const[h,m]=t.split(':');return h*60+ +m},len=(a,b)=>(mins(b)-mins(a)+1440)%1440;
const work=s=>s.off?0:Math.max(0,len(s.start,s.end)-(+s.brk||0)),hh=m=>(Math.round(m/6)/10).toLocaleString('it-IT')+' h';
const tt=t=>t.replace(/^0(?=\d)/,'').replace(':00',''),span=s=>s.off?'':tt(s.start)+'–'+tt(s.end);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const mPath=k=>'mesi/'+k.slice(0,7)+'/turni';
const COL=['Alba','Tramonto','Notte','Cielo','Salvia','Nebbia'],hue=c=>'c'+(COL[c]?+c:5);
const short=n=>{const w=String(n).trim();return/^straord/i.test(w)&&w.includes(' ')?'Str. '+short(w.split(' ').slice(1).join(' ')).toLowerCase():/^pomerigg/i.test(w)?'Pom.':/^mattin/i.test(w)?'Matt.':w.length<=6?w:w.slice(0,4)+'.'};
const DEF=[{id:'m',name:'Mattino',start:'06:00',end:'14:00',brk:0,c:0},{id:'p',name:'Pomeriggio',start:'14:00',end:'22:00',brk:0,c:1},{id:'n',name:'Notte',start:'22:00',end:'06:00',brk:0,c:2},{id:'sm',name:'Straord. mattino',start:'06:00',end:'14:00',brk:0,c:3},{id:'r',name:'Riposo',off:true,c:5},{id:'f',name:'Ferie',off:true,c:4},{id:'x',name:'Permesso',off:true,c:4},{id:'a',name:'Malattia',off:true,c:3}];
const S={day:now(),paint:'',docs:{},demo:false,ro:false,state:'load',dlg:null,msg:'',err:'',calMsg:''};
let db=null,saved=null;const subs={};

/* dati */
const under=p=>Object.entries(S.docs).filter(([k])=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')).map(([k,v])=>({...v,id:k.slice(p.length+1)}));
const types=()=>S.docs['impostazioni/turni']?.types||DEF;
const valid=s=>/^\d{4}-\d\d-\d\d$/.test(s.date)&&(s.off||/^\d\d:\d\d$/.test(s.start)&&/^\d\d:\d\d$/.test(s.end));
function between(a,b){const ms=new Set();for(let k=a.slice(0,7)+'-01';k<=b;k=key(new Date(+k.slice(0,4),+k.slice(5,7),1,12)))ms.add(mPath(k));
 return[...ms].flatMap(under).filter(s=>valid(s)&&s.date>=a&&s.date<=b).sort((x,y)=>x.date.localeCompare(y.date)||(x.start||'').localeCompare(y.start||''))}
function listen(path){
 if(path.startsWith('mesi/')){const f=path.slice(5,12)+'-01';return load(f,key(new Date(+f.slice(0,4),+f.slice(5,7),0,12)))}
 if(S.demo||!db)return Promise.resolve();
 if(subs[path])return subs[path].ready;
 let ok,no;const ready=new Promise((r,j)=>{ok=r;no=j});ready.catch(()=>{});
 const slow=setTimeout(()=>{note('Il collegamento è lento: nomi e note potrebbero non essere aggiornati.');no({code:'unavailable'})},10000);
 const sub=subs[path]={ready,live:false};
 sub.off=db.collection(path).onSnapshot(q=>{
  if(S.demo)return;
  for(const k in S.docs)if(k.startsWith(path+'/')&&!k.slice(path.length+1).includes('/'))delete S.docs[k];
  q.docs.forEach(d=>S.docs[path+'/'+d.id]=d.data());
  if(!q.metadata.fromCache){clearTimeout(slow);if(!sub.live){sub.live=true;sub.ready=Promise.resolve();ok();note('')}}
  build();last='';render()},
  e=>{clearTimeout(slow);no(e);delete subs[path];note('Non riesco a leggere nomi e note salvati. Ricarica la pagina per riprovare.')});
 return ready}
const range=()=>{const f=S.day.slice(0,7)+'-01',a=monday(f),l=key(new Date(+f.slice(0,4),+f.slice(5,7),0,12));return[a,plus(monday(l),6)]};
const follow=()=>sync(!seen.has(S.day.slice(0,7)));
async function commit(ops,label,undo=true){
 if(!ops.length)return true;
 if(S.ro&&!S.demo){toast('Puoi solo consultare i turni.');return false}
 if(!S.demo&&ops[0].path.startsWith('mesi/'))return calCommit(ops,label,undo);
 const back=ops.map(o=>({path:o.path,data:S.docs[o.path]??null})),done=[];let fail=null;
 if(S.demo){ops.forEach(o=>o.data?S.docs[o.path]=o.data:delete S.docs[o.path]);render()}
 else{const q=ops.map((o,i)=>[o,i]);
  const one=async()=>{for(let x;!fail&&(x=q.shift());){const[o,i]=x,go=()=>o.data?db.doc(o.path).set(o.data):db.doc(o.path).delete();
   try{try{await go()}catch(e){if(!/unavailable|resource/.test(e?.code))throw e;await new Promise(r=>setTimeout(r,900+Math.random()*900));await go()}done.push(i)}catch(e){fail=e||{}}}};
  await Promise.all([one(),one(),one()])}
 const rev=(S.demo?back:done.map(i=>back[i]));
 if(fail){toast(fail.code==='invalid_argument'?'Non salvato: non hai il permesso di modificare i turni.':fail.code==='quota_exceeded'?'Non salvato: lo spazio è pieno.':`Salvataggio interrotto: ${done.length} di ${ops.length} modifiche salvate. Riprova.`,rev.length?()=>commit(rev,'Annullato',false):null);return false}
 toast(label,undo?()=>commit(rev,'Annullato',false):null);return true}
let tm;function toast(t,undo){const e=$('toast');e.textContent=t;if(undo){const b=document.createElement('button');b.className='link';b.textContent='Annulla';b.onclick=()=>{e.hidden=true;undo()};e.append(b)}e.hidden=false;clearTimeout(tm);tm=setTimeout(()=>e.hidden=true,undo?9000:4500)}
function note(t){S.msg=t;drawNote()}
function drawNote(){$('note').innerHTML=S.demo?'<div class="wrap"><span>Stai guardando un esempio con turni inventati: qui le modifiche non vengono salvate.</span><button class="link" data-do="demoOff">Esci dall’esempio</button></div>':S.msg?`<div class="wrap"><span>${esc(S.msg)}</span></div>`:''}
/* Google Calendar: i turni vivono lì, qui si leggono e si modificano. Nel db restano solo nomi, colori e note. */
const GC='Google Calendar',MARK='[Turni-Presenze]',ev=new Map(),pend=new Map(),real={},seen=new Set();
let cal=null,writes=0,busyW=0,line=Promise.resolve(),fresh=0,last='';
const norm=s=>String(s||'').trim().toLowerCase().replace('mattina','mattino');
const typeOf=sum=>types().find(t=>norm(t.k||t.name)===norm(sum))||types().find(t=>norm(t.name)===norm(sum));
const hm=x=>{const d=new Date(x);return[key(d),pad(d.getHours())+':'+pad(d.getMinutes())]};
function raw(e){if(!e?.id||e.status==='cancelled'||!e.start)return null;const r={id:String(e.id),sum:String(e.summary||'Turno'),mark:String(e.description||'').includes(MARK),n:1,lock:!!(e.recurringEventId||e.locked)};
 if(e.start.date){r.date=e.start.date;r.n=Math.max(1,Math.round((dt(e.end?.date||plus(r.date,1))-dt(r.date))/864e5))}
 else if(e.start.dateTime&&e.end?.dateTime){const[a,s]=hm(e.start.dateTime),[,f]=hm(e.end.dateTime);r.date=a;r.tm=[s,f]}else return null;
 return r}
function shiftOf(r){const t=typeOf(r.sum);if(!t&&!r.mark)return null;let s;
 if(t)s={type:t.id,name:t.name,c:t.c,...(t.off?{off:true}:{start:t.start,end:t.end,brk:+t.brk||0})};
 else{const f=types().find(t=>!t.off&&norm(r.sum).includes(norm(t.name).slice(0,5)));s={type:'',name:r.sum,...(f?{c:3,start:f.start,end:f.end,brk:+f.brk||0}:{c:5,off:true})}}
 if(r.tm&&r.tm[0]!==r.tm[1]&&!t?.off){delete s.off;s.start=r.tm[0];s.end=r.tm[1]}
 const x=S.docs['extra/'+r.id];if(x?.note)s.note=x.note;
 return{...s,sum:r.sum,multi:r.n>1||r.lock}}
function build(){for(const k in S.docs)if(k.startsWith('mesi/'))delete S.docs[k];
 for(const r of ev.values()){const s=shiftOf(r);if(s)for(let i=0;i<Math.min(r.n,400);i++){const d=plus(r.date,i);S.docs[mPath(d)+'/'+r.id+(i?'~'+i:'')]={...s,date:d}}}
 for(const[p,d]of pend)if(d)S.docs[p]=d;else delete S.docs[p]}
const call=(tool,input,o)=>cal.callTool(GC,tool,input,o).then(r=>{let p=r?.payload;if(typeof p==='string')try{p=JSON.parse(p)}catch{}return{p,cached:!!r?.cache}});
const DENY=/needs_reauth|server_not|not_in_manifest|blocked|approval|consent|selection|not_granted|capability|held_export|self_only/;
const why=e=>{const c=e?.code||'';if(window.Ponte)return Ponte.why(c);return/needs_reauth/.test(c)?'Il collegamento con Google Calendar è scaduto. Ricollegalo da claude.ai, in Impostazioni, Connettori.':/server_not|selection/.test(c)?'Google Calendar non risulta collegato a Claude. Controllalo da claude.ai, in Impostazioni, Connettori.':/not_in_manifest|approval|consent/.test(c)?'Per mostrare i tuoi turni l’app ha bisogno del permesso di usare Google Calendar.':DENY.test(c)?'Qui il collegamento con Google Calendar non è disponibile. Prova ad aprire l’app da claude.ai.':'Google Calendar non risponde in questo momento.'};
async function fetchRange(a,b,o){const out=[];let tok,cached=false;for(let i=0;i<12;i++){const{p,cached:c}=await call('list_events',{startTime:plus(a,-1)+'T00:00:00',endTime:plus(b,2)+'T00:00:00',pageSize:250,...(tok&&{pageToken:tok})},o);
  if(p!=null&&typeof p!=='object')throw{code:'upstream_error'};out.push(...(p?.events||[]));cached||=c;tok=p?.nextPageToken;if(!tok)return{out,cached}}throw{code:'response_too_large'}}
/* legge un periodo; scarta la risposta se nel frattempo l'app ha scritto */
async function load(a,b,quick){if(S.demo||!cal)return;
 for(let t=0;t<4;t++){while(busyW)await line.catch(()=>{});const w=writes;let r;
  try{r=await fetchRange(a,b,quick?{cache:{staleTime:6048e5,gcTime:6048e5}}:{cache:{refresh:true,gcTime:6048e5}})}
  catch(e){if(!e?.retryable||t)throw e;await new Promise(r=>setTimeout(r,Math.min(e.retryAfterMs||800+Math.random()*700,8000)));continue}
  if(w!==writes||busyW)continue;
  for(const[id,x]of ev)if(x.date<=b&&plus(x.date,x.n-1)>=a)ev.delete(id);
  r.out.map(raw).filter(x=>x&&x.date<=b&&plus(x.date,x.n-1)>=a).forEach(x=>ev.set(x.id,x));
  if(!r.cached)fresh=Date.now();return r.cached}}
const spans=()=>{const[a,b]=range(),t=now(),v=[plus(a,-1),plus(b,1)],n=[plus(t,-1),plus(t,31)];return n[0]<=plus(v[1],1)&&n[1]>=plus(v[0],-1)?[[v[0]<n[0]?v[0]:n[0],v[1]>n[1]?v[1]:n[1]]]:[v,n]};
let turn=0;
const empty=()=>{const v=window.Ponte?.vuoto();if(v){S.calMsg=S.msg=v;drawNote()}};
async function sync(first){if(S.demo||!cal)return;const me=++turn,m=S.day.slice(0,7);
 const show=()=>{seen.add(m);S.err='';if(S.day.startsWith(m))S.state='ok';if(S.msg===S.calMsg)S.msg='';S.calMsg='';build();const n=JSON.stringify([S.docs,S.day,S.state]);if(n!==last){last=n;render()}else{drawNote();stamp()}};
 try{const sp=spans();if(first){const c=await Promise.all(sp.map(x=>load(...x,true)));if(me!==turn)return;show();if(!c.some(Boolean))return empty()}
  await Promise.all(sp.map(x=>load(...x)));if(me===turn){show();empty()}}
 catch(e){if(me!==turn||S.demo)return;S.err=why(e);
  if(DENY.test(e?.code||'')||!seen.has(m)){if(DENY.test(e?.code||'')){ev.clear();seen.clear()}S.state='cal';build();last='';render()}
  else{S.calMsg=S.msg='Google Calendar non risponde: i turni potrebbero non essere aggiornati.';drawNote()}}}
const stamp=()=>{const e=$('fresh');if(e)e.textContent=fresh?'Collegato a Google Calendar, aggiornato alle '+new Date(fresh).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}):'Collegato a Google Calendar'};
const wake=()=>{if(document.visibilityState==='visible'&&cal&&!busyW&&S.state==='ok')sync()};
setInterval(wake,30000);document.addEventListener('visibilitychange',wake);addEventListener('focus',wake);
/* note: restano nell'app */
async function extra(r,d){const p='extra/'+r.id;if(d.note){if(S.docs[p]?.note!==d.note){S.docs[p]={note:d.note};await db.doc(p).set({note:d.note})}}else if(S.docs[p]){delete S.docs[p];await db.doc(p).delete()}}
async function put(o){const id=real[o.id]||o.id,r=ev.get(id),d=o.data;
 if(!d){if(!r)return null;await call('delete_event',{eventId:id});ev.delete(id);const old=o.old;if(S.docs['extra/'+id]){delete S.docs['extra/'+id];db.doc('extra/'+id).delete().catch(()=>{})}return old&&{path:mPath(old.date)+'/'+uid(),data:old}}
 if(r){if(r.sum!==d.sum){await call('update_event',{eventId:id,summary:d.sum});ev.set(id,{...r,sum:d.sum})}await extra(ev.get(id),d);return o.old&&{path:mPath(d.date)+'/'+id,data:o.old}}
 const{p}=await call('create_event',{summary:d.sum,description:MARK,allDay:true,startTime:d.date+'T00:00:00',endTime:plus(d.date,1)+'T00:00:00',availability:'AVAILABILITY_FREE',useDefaultReminders:false});
 let n=p?.id||p?.event?.id||p?.eventId;
 if(!n){const{out}=await fetchRange(d.date,d.date,{cache:{refresh:true}});n=out.map(raw).find(x=>x&&x.date===d.date&&x.sum===d.sum&&!ev.has(x.id))?.id;if(!n)throw{code:'upstream_error'}}
 real[o.id]=n;ev.set(n,{id:n,sum:d.sum,mark:true,date:d.date,n:1});await extra(ev.get(n),d);return{path:mPath(d.date)+'/'+n,data:null}}
function calCommit(ops,label,undo){
 if(S.state!=='ok'){toast('Prima serve il collegamento con Google Calendar.');return false}
 if(ops.some(o=>S.docs[o.path]?.multi)){toast('Questo evento dura più giorni o si ripete: modificalo in Google Calendar.');return false}
 const its=ops.map(o=>({...o,id:o.path.split('/').pop(),old:S.docs[o.path]}));
 its.forEach(o=>pend.set(o.path,o.data));build();render();busyW++;
 const run=async()=>{const rev=[];let fail=null,n=0;const q=[...its];
  const one=async()=>{for(let o;!fail&&(o=q.shift());){try{const b=await put(o);if(b)rev.push(b);n++;if(its.length>5)toast(`Aggiorno Google Calendar: ${n} di ${its.length}`)}catch(e){fail=e||{}}writes++;if(pend.get(o.path)===o.data)pend.delete(o.path)}};
  const f=q.splice(1);await one();q.push(...f);await Promise.all([one(),one(),one()]);
  its.forEach(o=>{if(pend.get(o.path)===o.data)pend.delete(o.path)});busyW--;build();last='';render();
  const u=rev.length&&undo?()=>commit(rev,'Annullato',false):null;
  if(fail){const c=fail.code||'';toast(DENY.test(c)?'Non salvato: l’app non ha il permesso di modificare Google Calendar.':its.length>1?`Interrotto: ${n} di ${its.length} modifiche salvate. Sto rileggendo il calendario.`:'Google Calendar non ha confermato la modifica. Sto rileggendo il calendario.',u)}else toast(label,u);
  if(!busyW)setTimeout(()=>{if(!busyW)sync()},1200);return!fail};
 const p=line.then(run);line=p.catch(()=>{});return p}

/* controlli */
function next(){const d=new Date(),n=d.getHours()*60+d.getMinutes(),t=now(),y=plus(t,-1),l=between(y,plus(t,31)).filter(s=>!s.off);
 const at=s=>Math.round((dt(s.date)-dt(t))/864e5)*1440+mins(s.start),cur=l.find(s=>at(s)<=n&&at(s)+len(s.start,s.end)>n);const s=cur||l.find(s=>at(s)>n);if(!s)return null;
 const dd=Math.round((dt(s.date)-dt(t))/864e5),day=cap(fmt(s.date,{weekday:'long',day:'numeric',month:'long'}));
 return{s,k:cur?'Sei in turno':'Il prossimo turno',h:s.name,u:cur?day:dd===0?'Oggi, '+day.toLowerCase():dd===1?'Domani, '+day.toLowerCase():`${day}, tra ${dd} giorni`}}
const LAND={am:['#e3b9c4','#c08fae','#8d6795'],pm:['#d98d93','#a9628a','#6d4379'],no:['#4a4483','#302c63','#1d1a43']};
function sky(){const x=S.state==='ok'?next():null,h=x?Math.floor(mins(x.s.start)/60):new Date().getHours(),p=h>=4&&h<12?'am':h>=12&&h<19?'pm':'no';
 $('sky').className=p;LAND[p].forEach((c,i)=>$('l'+(i+1)).setAttribute('fill',c));
 $('kick').textContent=x?x.k:'I miei turni';$('title').textContent=x?x.h:S.state==='ok'?'Nessun turno':'Ciao';$('sub').textContent=x?x.u:S.state==='ok'?'Scegli un turno qui sotto e tocca i giorni.':''}
{let q=7,o='';const rnd=()=>(q=q*16807%2147483647)/2147483647;for(let i=0;i<48;i++)o+=`<circle cx="${(rnd()*1200).toFixed(0)}" cy="${(rnd()*250).toFixed(0)}" r="${(.5+rnd()*.8).toFixed(1)}" opacity="${(.25+rnd()*.45).toFixed(2)}"/>`;$('stars').innerHTML=o}
setInterval(sky,60000);

/* disegno */
const ic=p=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
function render(){
 const fx=document.activeElement?.closest?.('#app [data-do]'),sig=fx&&JSON.stringify(fx.dataset),y=scrollY,px=document.querySelector('.dock')?.scrollLeft||0;
 drawNote();sky();
 if(S.state==='load'){$('app').innerHTML='<div class="card start"><p>Carico i turni…</p></div>';return}
 if(S.state==='none'){$('app').innerHTML='<div class="card start"><h2>Qui non posso salvare i turni</h2><p>Apri la pagina dopo aver fatto l’accesso a Claude per vedere e salvare i turni. Intanto puoi provarla con un esempio.</p><button class="main" data-do="demoOn">Guarda un esempio</button></div>';return}
 if(S.state==='cal'){$('app').innerHTML=`<div class="card start"><h2>Collega i tuoi turni</h2><p>${esc(S.err)}</p>${window.Ponte?Ponte.card():''}<div class="row">${window.Ponte?.libera()?'':'<button class="main" data-do="retry">Riprova</button>'}<button data-do="demoOn">Guarda un esempio</button></div></div>`;return}
 const[a,b]=range();month(a,b,between(a,b),!S.ro||S.demo);
 const t=document.querySelector('.dock');if(t)t.scrollLeft=px;
 if(sig)[...document.querySelectorAll('#app [data-do]')].find(e=>JSON.stringify(e.dataset)===sig)?.focus({preventScroll:true});scrollTo(0,y);stamp()}
function month(a,b,all,ed){
 const m=S.day.slice(0,7),inM=all.filter(s=>s.date.startsWith(m)),t=now(),days=[];for(let d=a;d<=b;d=plus(d,1))days.push(d);
 const pt=types().find(x=>x.id===S.paint);if(!pt)S.paint='';
 const off={},by={};inM.forEach(s=>s.off?((off[s.name]??={c:s.c,d:new Set()}).d.add(s.date)):((by[s.name]??={c:s.c,n:0}).n++));
 const B=Object.entries(by).sort((x,y)=>y[1].n-x[1].n),tot=B.reduce((n,x)=>n+x[1].n,0);
 $('app').innerHTML=`<div class="cols"><div><section class="card"><div class="top"><h2>${cap(fmt(S.day,{month:'long',year:'numeric'}))}</h2>${m===t.slice(0,7)?'':'<button data-do="today">Oggi</button>'}<button class="arrow" data-do="move" data-n="-1" aria-label="Mese precedente">${ic('M15 5l-7 7 7 7')}</button><button class="arrow" data-do="move" data-n="1" aria-label="Mese successivo">${ic('M9 5l7 7-7 7')}</button></div>
 <div class="month">${days.slice(0,7).map(d=>`<div class="h">${cap(fmt(d,{weekday:'short'}))}</div>`).join('')}${days.map(d=>{const l=all.filter(s=>s.date===d);return`<button class="d ${l.length?'':'free'} ${d===t?'on':''} ${d.startsWith(m)?'':'out'}" data-do="tap" data-d="${d}" aria-label="${esc(fmt(d,{weekday:'long',day:'numeric',month:'long'})+': '+(l.map(s=>s.name).join(', ')||'libero'))}"><i class="${l[0]&&+l[0].c===2&&d!==t?'lt':l[0]&&hue(l[0].c)==='c5'?'gr':''}">${+d.slice(8)}</i>${l.map(s=>`<span class="t ${hue(s.c)} ${s.off?'':'w'}"><b>${esc(s.name)}</b><b class="sh">${esc(short(s.name))}</b></span>`).join('')}</button>`}).join('')}</div></section>
 ${ed?`<p class="hint">${pt?`Tocca i giorni per segnarli come ${esc(pt.name)}. Un secondo tocco li libera.`:'Scegli un turno e tocca i giorni. Tocca un giorno da solo per i dettagli.'}</p><div class="dock" role="group" aria-label="Turno da inserire">${pt?'<button class="main" data-do="paint" data-t="">Fine</button>':''}${types().map(x=>`<button data-do="paint" data-t="${esc(x.id)}" aria-pressed="${x===pt}"><i class="${hue(x.c)}"></i>${esc(x.name)}</button>`).join('')}</div>`:''}
 <div class="acts">${ed?`<button data-do="cycle">${ic('M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5')}Ripeti uno schema</button><button data-do="types">${ic('M4 20l1-4L16 5l3 3L8 19zM13 8l3 3')}Nomi e colori</button>`:''}<button data-do="text">${ic('M9 9h11v11H9zM5 15H4V4h11v1')}Copia come testo</button>${ed&&!S.demo&&!inM.length?'<button class="link" data-do="demoOn">Guarda un esempio</button>':''}${ed&&inM.length?'<button class="link" data-do="clear">Svuota mese</button>':''}</div>${S.demo?'':'<div class="live"><span id="fresh"></span><button class="link" data-do="refresh">Aggiorna ora</button></div>'}</div>
 <aside><section class="sum"><p class="big">${tot}<small>${tot===1?'turno':'turni'} nel mese</small></p>${tot?`<div class="mix">${B.map(([,o])=>`<i class="${hue(o.c)}" style="flex:${o.n}"></i>`).join('')}</div>`:''}<ul>${B.map(([n,o])=>`<li><i class="${hue(o.c)}"></i>${esc(n)}<b>${o.n}</b></li>`).join('')}${Object.entries(off).map(([n,o])=>`<li><i class="${hue(o.c)}"></i>${esc(n)}<b>${o.d.size} ${o.d.size===1?'giorno':'giorni'}</b></li>`).join('')}</ul></section></aside></div>`}

/* finestre */
const D=$('dlg'),show=(n,args,html)=>{S.dlg={n,args};D.innerHTML=html;if(!D.open)D.showModal()},close=()=>{S.dlg=null;D.close()};
const endB=(del)=>`<p class="err" id="err" role="alert"></p><div class="end">${del?`<button type="button" class="link left" data-do="${del[0]}">${del[1]}</button>`:''}<button type="button" data-do="close">Chiudi</button><button class="main">Salva</button></div>`;
const open={
 edit(d,sid){const s=sid&&S.docs[mPath(d)+'/'+sid];if(sid&&!s)return;
  const h=`<h2>${cap(fmt(d,{weekday:'long',day:'numeric',month:'long'}))}</h2>`;
  if(S.ro&&!S.demo)return show('edit',[d,sid],`<form method="dialog">${h}<p>${esc(s?[s.name,s.note].filter(Boolean).join(' · '):'')}</p><div class="end"><button class="main">Chiudi</button></div></form>`);
  const oth=between(d,d).filter(x=>x.id!==sid);
  show('edit',[d,sid],`<form id="fShift">${h}${s||oth.length?`<div class="row">${oth.map(x=>`<button type="button" data-do="edit" data-d="${d}" data-s="${esc(x.id)}">${esc(x.name)}</button>`).join('')}${s?`<button type="button" data-do="edit" data-d="${d}">Aggiungi un altro turno</button>`:''}</div>`:''}<div><p style="margin-bottom:10px;color:var(--soft)">${s?'Turno':'Tocca un turno per inserirlo'}</p><div class="pick">${types().map(t=>`<button type="button" class="s ${hue(t.c)}" data-do="pick" data-t="${esc(t.id)}" aria-pressed="${s?.type===t.id}"><b>${esc(t.name)}</b></button>`).join('')}</div></div>
  <label for="sN">Nota<input id="sN" maxlength="80" value="${esc(s?.note)}" placeholder="Facoltativa"></label>${s?endB(['delShift','Elimina']):'<p class="err" id="err" role="alert"></p><div class="end"><button type="button" data-do="close">Chiudi</button></div>'}</form>`)},
 clear(){const m=S.day.slice(0,7),n=between(m+'-01',m+'-31').filter(s=>!s.multi).length;show('clear',[],`<form method="dialog"><h2>Svuotare ${fmt(S.day,{month:'long'})}?</h2><p>${n===1?'Verrà eliminato 1 turno':`Verranno eliminati ${n} turni`} anche da Google Calendar.</p><div class="end"><button type="button" data-do="close">Annulla</button><button type="button" class="main" data-do="clearOk">Elimina</button></div></form>`)},
 cycle(seq=[]){const a=$('cA')?.value||S.day,b=$('cB')?.value||plus(key(new Date(+S.day.slice(0,4),+S.day.slice(5,7),1,12)),-1),T=types();S.cy=seq;
  show('cycle',[seq],`<form id="fCycle"><h2>Ripeti uno schema</h2><p>Tocca i turni nell’ordine della tua rotazione, un tocco per ogni giorno.</p><div class="pick">${T.map(t=>`<button type="button" class="s ${hue(t.c)}" data-do="cyAdd" data-t="${esc(t.id)}"><b>${esc(t.name)}</b></button>`).join('')}</div>
  <div><div class="row"><b>${seq.length?`Schema di ${seq.length} ${seq.length===1?'giorno':'giorni'}`:'Schema ancora vuoto'}</b>${seq.length?'<button type="button" class="link" data-do="cyDel">Togli l’ultimo</button>':''}</div><div class="seq">${seq.map(i=>T.find(t=>t.id===i)).filter(Boolean).map(t=>`<span class="s ${hue(t.c)}">${esc(t.name)}</span>`).join('')}</div></div>
  <div class="two" style="grid-template-columns:1fr 1fr"><label for="cA">Dal<input id="cA" type="date" required value="${esc(a)}"></label><label for="cB">Al<input id="cB" type="date" required value="${esc(b)}"></label></div>${endB()}</form>`)},
 types(list){S.ty=list||types().map(t=>({...t}));show('types',[S.ty],`<form id="fTypes"><h2>Nomi e colori</h2><p>Se cambi un nome, su Google Calendar resta quello di prima.</p>${S.ty.map((t,i)=>`<div class="ty"><div class="two" style="grid-template-columns:1fr 1fr"><label for="tN${i}">Nome<input id="tN${i}" required maxlength="24" value="${esc(t.name)}"></label><label for="tC${i}">Colore<select id="tC${i}">${COL.map((c,j)=>`<option value="${j}" ${+t.c===j?'selected':''}>${c}</option>`).join('')}</select></label></div><div class="row"><span style="color:var(--soft)">${t.off?'Assenza':''}</span><button type="button" class="link" data-do="tyDel" data-i="${i}" aria-label="Elimina ${esc(t.name)}">Elimina</button></div></div>`).join('')}<div class="row"><button type="button" data-do="tyAdd">Aggiungi turno</button><button type="button" data-do="tyAdd" data-off="1">Aggiungi assenza</button></div>${endB()}</form>`)}};
const readTypes=()=>S.ty.map((t,i)=>{const v=x=>$(x+i)?.value;const o={id:t.id,...((t.k||t.name)&&{k:t.k||t.name}),name:v('tN').trim(),c:+v('tC')};return t.off?{...o,off:true}:{...o,start:t.start,end:t.end,brk:0}});
const err=t=>{$('err').textContent=t};
function putShift(x){const[d,sid]=S.dlg.args,id=sid||uid();close();return commit([{path:mPath(d)+'/'+id,data:{date:d,...x}}],sid?'Turno modificato':'Turno inserito')}
const from=t=>({sum:t.k||t.name,type:t.id,name:t.name,c:t.c,...(t.off?{off:true}:{start:t.start,end:t.end,brk:+t.brk||0})});
const save={
 fShift(){const[d,sid]=S.dlg.args,o=sid&&S.docs[mPath(d)+'/'+sid],n=$('sN').value.trim();if(!o)return;const{id,note,date,...x}=o;putShift({...x,...(n&&{note:n})})},
 async fCycle(){const a=$('cA').value,b=$('cB').value,q=S.cy.map(i=>types().find(t=>t.id===i)).filter(Boolean);
  if(!q.length)return err('Tocca almeno un turno per creare lo schema.');if(b<a)return err('La data finale viene prima di quella iniziale.');if(b>plus(a,183))return err('Puoi inserire al massimo sei mesi alla volta.');
  const ms=new Set();for(let d=a;d<=b;d=plus(d,1))ms.add(mPath(d));try{await Promise.all([...ms].map(listen))}catch{return err('Non riesco a leggere quei mesi. Riprova tra poco.')}
  const full=new Set(between(a,b).map(s=>s.date)),ops=[];let i=0,skip=0;for(let d=a;d<=b;d=plus(d,1),i++)full.has(d)?skip++:ops.push({path:mPath(d)+'/'+uid(),data:{date:d,...from(q[i%q.length])}});
  close();if(!ops.length)return toast('Niente da inserire: quei giorni sono già pieni.');toast('Inserisco i turni…');commit(ops,`${ops.length===1?'1 giorno inserito':ops.length+' giorni inseriti'}.${skip?` I giorni già pieni (${skip}) non sono cambiati.`:''}`)},
 async fTypes(){const l=readTypes();for(const t of l){if(!t.name)return err('Ogni tipo ha bisogno di un nome.');}
  if(!S.demo){try{await listen('impostazioni')}catch{return err('Non riesco a collegarmi. Riprova tra poco.')}}close();commit([{path:'impostazioni/turni',data:{types:l}}],'Tipi di turno salvati')}};

/* esempio */
function demoOn(){S.real={docs:S.docs,state:S.state};S.demo=true;S.state='ok';S.docs={};
 const row='mmpprrmmppnnrrrmmppfffrnnrr';for(let i=-70;i<90;i++){const d=plus(monday(now()),i),t=DEF.find(t=>t.id===row[(i+81)%27]);S.docs[mPath(d)+'/e'+i]={date:d,...from(t)}}render()}
function demoOff(){S.demo=false;S.docs=S.real.docs;S.state=S.real.state;S.day=now();for(const p in subs){subs[p].off?.();delete subs[p]}last='';if(S.state!=='none')S.state='load';render();boot()}

/* azioni */
const go=()=>{if(!S.demo&&S.state!=='none')S.state=seen.has(S.day.slice(0,7))?'ok':'load';render();follow()};
const act={link(){if(Ponte.link($('codice').value))act.retry();else toast('Questo link non è completo. Copialo di nuovo per intero.')},
 async incolla(){let t='';try{t=await navigator.clipboard.readText()}catch{$('codice')?.focus();return toast('Tieni premuto nel campo e scegli Incolla.')}$('codice').value=t;act.link()},
 move(e){S.day=key(new Date(+S.day.slice(0,4),+S.day.slice(5,7)-1+ +e.n,1,12));go()},
 today(){S.day=now();go()},
 tap(e){open.edit(e.d,between(e.d,e.d)[0]?.id)},edit(e){open.edit(e.d,e.s)},close,types(){open.types()},demoOn,demoOff,cycle(){open.cycle()},
 paint(e){S.paint=S.paint===e.t?'':e.t;render()},
 cyAdd(e){if(S.cy.length<60)open.cycle([...S.cy,e.t])},cyDel(){open.cycle(S.cy.slice(0,-1))},
 pick(e){const t=types().find(t=>t.id===e.t),n=$('sN').value.trim();if(t)putShift({...from(t),...(n&&{note:n})})},
 delShift(){const[d,sid]=S.dlg.args;close();commit([{path:mPath(d)+'/'+sid,data:null}],'Turno eliminato')},
 tyDel(e){const l=readTypes();l.splice(+e.i,1);open.types(l)},
 tyAdd(e){open.types([...readTypes(),e.off?{id:uid(),name:'',off:true,c:5}:{id:uid(),name:'',start:'09:00',end:'17:00',brk:0,c:3}]);$('tN'+(S.ty.length-1)).focus()},
 clear(){S.demo?act.clearOk():open.clear()},retry(){S.state='load';render();sync(true)},refresh(){sync().then(()=>S.state==='ok'&&!S.calMsg&&toast('Aggiornato.'))},
 clearOk(){const m=S.day.slice(0,7);if(S.dlg)close();commit(between(m+'-01',m+'-31').filter(s=>!s.multi).map(s=>({path:mPath(s.date)+'/'+s.id,data:null})),'Mese svuotato')},
 async text(){const m=S.day.slice(0,7),g={};between(m+'-01',m+'-31').forEach(s=>(g[s.date]??=[]).push(s.name+(s.note?` (${s.note})`:'')));
  const t='Turni '+fmt(S.day,{month:'long',year:'numeric'})+'\n'+Object.entries(g).map(([d,x])=>`${cap(fmt(d,{weekday:'short',day:'numeric'}))}: ${x.join(' + ')}`).join('\n');
  try{await navigator.clipboard.writeText(t);toast('Copiato: ora puoi incollarlo in un messaggio.')}catch{D.innerHTML=`<form method="dialog"><h2>Copia questo testo</h2><textarea rows="12" readonly>${esc(t)}</textarea><div class="end"><button class="main">Chiudi</button></div></form>`;D.showModal();D.querySelector('textarea').select()}}};
const busy=new Set();
async function dab(d){const t=types().find(t=>t.id===S.paint);if(!t||busy.has(d))return;busy.add(d);try{const old=between(d,d),same=old.length===1&&old[0].type===t.id;
 const ops=(same?old:old.slice(1)).map(s=>({path:mPath(d)+'/'+s.id,data:null}));if(!same)ops.unshift({path:mPath(d)+'/'+(old[0]?.id||uid()),data:{date:d,...from(t)}});
 await commit(ops,fmt(d,{day:'numeric',month:'long'})+': '+(same?'tolto':t.name))}finally{busy.delete(d)}}
document.addEventListener('click',e=>{const c=S.paint&&e.target.closest('.d');if(c)return dab(c.dataset.d);const b=e.target.closest('[data-do]');if(b)act[b.dataset.do](b.dataset)});
D.addEventListener('submit',e=>{if(save[e.target.id]){e.preventDefault();save[e.target.id]()}});
D.addEventListener('close',()=>S.dlg=null);

/* avvio */
async function boot(){
 const c=window.claude;if(!c?.use){S.state='none';return render()}
 const slow=setTimeout(()=>{if(S.state==='load')note('Il collegamento è lento, sto ancora provando…')},10000);
 c.use('user').then(async u=>{if(u&&await u.canEdit()===false){S.ro=true;render()}}).catch(()=>{});
 [db,cal]=await Promise.all([c.use('db').catch(()=>null),c.use('mcp').catch(()=>null)]);clearTimeout(slow);if(S.msg.startsWith('Il collegamento è lento, sto'))note('');
 if(!db){if(S.demo)S.real.state='none';else S.state='none';return render()}
 if(S.demo)return;
 listen('impostazioni').catch(()=>{});listen('extra').catch(()=>{});
 if(!cal){S.err=why({code:'not_granted'});S.state='cal';return render()}
 await sync(true);if(saved&&S.state==='ok'){const d=saved;saved=null;restore(d)}}
function fields(){return[...document.querySelectorAll('#dlg input,#dlg select')].filter(e=>e.id).map(e=>[e.id,e.value])}
function restore(d){if(d.dlg&&open[d.dlg.n]){const go=()=>{open[d.dlg.n](...d.dlg.args);fill(d)};go()}else fill(d)}
const fill=d=>d.f?.forEach(([i,v])=>{if($(i))$(i).value=v});
function start(d){if(d?.day){S.day=d.day;S.paint=d.paint||'';saved=d}if(d?.demo)demoOn(),S.real={docs:{},state:'load'};render();boot()}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({day:S.day,paint:S.paint,demo:S.demo,dlg:S.dlg,f:fields()}));
hot?.ready?hot.ready(start):start(hot?.data);
}
