/* Zwei Geräte ohne Claude-Konto: stellt window.claude.use('room') bereit, verbindet aber direkt über PeerJS (WebRTC).
   Vor dem Spiel laden, nach peerjs.min.js. Wer das Spiel eröffnet, bekommt einen Link zum Verschicken (#spiel=1234-abc…).
   Wer den Link öffnet, sieht im Menü "Mitspielen". Nur zwei Geräte je Spiel.
   Steht im body das Attribut data-sprachchat, erscheint während der Verbindung eine Mikrofon-Taste.
   window.RAUM={name:'kick',peer:{…}} vor dem Laden setzt den Namen des Spiels und Verbindungsoptionen.
   Für die Lautstärke im Spiel: RAUM.chat (Sprachchat steht bereit), RAUM.redet (ein Mikrofon ist an, eigenes oder fremdes),
   RAUM.stimme(v) stellt die Stimme des Mitspielers von 0 bis 1 ein, ohne v liest es den Wert. Ändert sich etwas, kommt am Fenster das Ereignis „raumton“. */
(()=>{
const cfg=window.RAUM??={},name=cfg.name||'kick';
const token=[...crypto.getRandomValues(new Uint8Array(12))].map(v=>'abcdefghjkmnpqrstuvwxyz23456789'[v%31]).join('');
const m=/^#spiel=(\d{4})-([a-z0-9]{12})$/.exec(location.hash),guest=!!m;
// ziel: das Spiel, bei dem man mitspielen will, aus dem Link oder aus der Liste „Wer ist da?“
let ziel=m?{code:m[1],token:m[2]}:null,spielt=0;
const brokerId=(code,t)=>`fussball-${name}-${code}-${t}`;
const self={peer:guest?'g-'+token:'w-'+token,kind:'viewer',sameTab:true,guest:false,presence:{},updatedAt:Date.now()};
const fns=new Set(),fire=()=>{for(const f of [...fns])f({peers:lobby.peers()})};
// Die Vorhalle: Beim Gast steht das Spiel aus dem Link immer als offen da
let far=guest?{peer:'w-'+m[2],kind:'viewer',sameTab:false,guest:true,presence:{offen:m[1]},updatedAt:Date.now()}:null;
const lobby={
 peers:()=>[self,...(far?[far]:[])],
 onPeers(f){fns.add(f);queueMicrotask(()=>f({peers:lobby.peers()}));return()=>fns.delete(f)},
 async presence(p){merge(self,p);if('offen'in p){if(!p.offen)closePanel();else if(!halle.offen(p.offen))panel(p.offen)}},
 join};
function merge(o,p){for(const k in p)p[k]===null?delete o.presence[k]:o.presence[k]=p[k];o.updatedAt=Date.now()}

function join(room){
 const code=room.split('-').pop(),host=code!=ziel?.code,id=brokerId(code,host?token:ziel.token);self.peer=(host?'w-':'g-')+token;
 return new Promise((ok,fail)=>{
  spielt++;const me={...self,presence:{}},subs=new Set();let peer,con=null,other=null,seq=0,got=0,done=false,ready=false,timer=0,last=0;
  const tell=()=>{for(const s of [...subs])s.f({peers:api.peers()})};
  const chat=document.body.hasAttribute('data-sprachchat')&&navigator.mediaDevices?.getUserMedia?sprachchat(()=>!done&&con?.open&&Date.now()-last<9000?{peer,an:con.peer}:null):null;
  const end=()=>{if(done)return;done=true;clearInterval(timer);chat?.ende();try{peer.destroy()}catch{}spielt--;if(!host&&ziel?.halle){ziel=far=null;fire()}halle.wieder()};
  const lost=c=>{if(c!=con)return;con=null;other=null;got=0;chat?.stand();if(!done)tell()};
  const send=()=>{if(con?.open)try{con.send({q:++seq,p:me.presence})}catch{}};
  const take=c=>{
   c.on('data',d=>{if(c!=con||typeof d!='object'||!d||!(d.q>got)||typeof d.p!='object'||!d.p)return;got=d.q;last=Date.now();
    other={peer:host?'g-'+String(c.metadata?.id||'').slice(0,20):far.peer,kind:'viewer',sameTab:false,guest:true,presence:d.p,updatedAt:last};tell()});
   c.on('open',()=>{if(c==con){last=Date.now();send();chat?.stand()}});c.on('close',()=>lost(c));c.on('error',()=>lost(c))};
  const dial=()=>{if(done||peer.disconnected||!peer.open)return;const old=con;got=0;con=peer.connect(id,{reliable:false,serialization:'json',metadata:{id:token}});last=Date.now();take(con);if(old)try{old.close()}catch{}};
  const api={
   peers:()=>[me,...(other?[other]:[])],
   onPeers(f,gone){const s={f,gone};subs.add(s);queueMicrotask(()=>!done&&f({peers:api.peers()}));return()=>subs.delete(s)},
   async presence(p){merge(me,p);send()},
   async leave(){subs.clear();if(con)try{con.close()}catch{}end();closePanel()}};
  const start=()=>{ready=true;ok(api)};
  peer=host?new Peer(id,cfg.peer||{}):new Peer(cfg.peer||{});
  peer.on('open',()=>{if(!host)dial();if(!ready)start()});
  // Nur ein Mitspieler. Derselbe darf nach einem Abbruch zurückkommen, ein Fremder erst, wenn der Platz frei ist
  peer.on('connection',c=>{if(!host)return c.close();const same=con&&c.metadata?.id&&c.metadata.id==con.metadata?.id;
   if(con&&!same&&Date.now()-last<6000){c.on('open',()=>c.close());return}const old=con;con=c;got=0;last=Date.now();take(c);if(old)try{old.close()}catch{}});
  peer.on('call',c=>chat&&con&&c.peer==con.peer?chat.an(c):c.close());
  peer.on('error',e=>{if(!ready){end();fail(e)}});
  timer=setInterval(()=>{if(done)return;
   if(peer.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}
   if(con?.open)send();chat?.stand();
   // still geworden: beim Gast neu anwählen
   if(!host&&(!con||Date.now()-last>7000))dial()},1500);
  setTimeout(()=>{if(!ready){end();fail(new Error('keine Verbindung'))}},15000)})}

/* ---------- Sprachchat ----------
   Jede Seite schickt ihr Mikrofon in einem eigenen Anruf direkt an das andere Gerät, erst nach einem Druck auf die Taste.
   Aufgezeichnet oder gespeichert wird nichts. ziel() liefert die offene Verbindung oder null. */
// Im Vollbild ist nur die Bühne zu sehen, deshalb gehören Taste und Einladung dort hinein
const buehne=()=>document.getElementById('stage')||document.body;
function sprachchat(ziel){
 const t=document.createElement('button');t.type='button';t.className='mikro';t.hidden=true;buehne().append(t);
 let ctx=null,quelle=null,regel=null,zuletzt='';
 let strom=null,ruf=null,rufAn='',hoer=null,ton=null,fragt=false,aus=false,da=0,hinweis=0;
 // Dem Spiel sagen, ob gerade geredet werden kann und ob ein Mikrofon an ist
 const melden=()=>{cfg.chat=!aus&&!t.hidden;cfg.redet=!aus&&!!(strom||hoer);const n=cfg.chat+' '+cfg.redet;if(n!=zuletzt){zuletzt=n;dispatchEvent(new Event('raumton'))}};
 // Lautstärke der Stimme. Am iPhone ist audio.volume fest, dort regelt ein eigener Verstärker, sobald jemand am Schieber zieht
 let laut=1;try{laut=Math.min(1,Math.max(0,+(localStorage.raumstimme??1)))||0}catch{}
 const pegel=()=>{if(!ton)return;ton.volume=laut**2;if(Math.abs(ton.volume-laut**2)<.01&&!regel)return;
  try{ctx??=new(window.AudioContext||window.webkitAudioContext)();if(!regel){regel=ctx.createGain();regel.connect(ctx.destination)}
   if(quelle?.mediaStream!=ton.srcObject){quelle?.disconnect();quelle=ton.srcObject?ctx.createMediaStreamSource(ton.srcObject):null;quelle?.connect(regel)}
   regel.gain.value=laut**2;const um=()=>{if(ton)ton.muted=ctx.state=='running'};um();if(ctx.state!='running')ctx.resume().then(um,()=>{})}catch{ton.muted=laut<.03}};
 cfg.stimme=v=>{if(v!=null){laut=Math.min(1,Math.max(0,v));try{localStorage.raumstimme=laut}catch{}pegel()}return laut};
 // iPhone: Solange das Mikrofon an ist, muss die Seite Ton aufnehmen und abspielen dürfen
 const geraet=x=>{try{if(navigator.audioSession)navigator.audioSession.type=x}catch{}};
 const bild=an=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" ${an?'fill="currentColor"':''}/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>${an?'':'<path d="M4 3l16 18"/>'}</svg>`;
 const zeige=()=>{melden();const an=!!strom,n=(an?'Mikrofon ausschalten':'Mikrofon einschalten')+(hoer?', Mitspieler hat das Mikrofon an':'');t.innerHTML=bild(an)+(hinweis?`<span role="status">${hinweis}</span>`:'')+(hoer?'<i></i>':'');t.setAttribute('aria-label',n);t.title=n;t.setAttribute('aria-pressed',an)};
 const melde=x=>{hinweis=x;zeige();setTimeout(()=>{hinweis=0;zeige()},6000)};
 const auflegen=()=>{const r=ruf;ruf=null;rufAn='';try{r?.close()}catch{}};
 const still=()=>{auflegen();strom?.getTracks().forEach(x=>x.stop());if(strom)geraet('playback');strom=null;zeige()};
 const stumm=()=>{hoer=null;quelle?.disconnect();quelle=null;if(ton){ton.srcObject=null;ton.remove();ton=null}zeige()};
 const stand=()=>{if(aus)return;const z=ziel();if(z)da=Date.now();else if(strom&&Date.now()-da>20000)still();
  // Solange das Mikrofon an ist, bleibt die Taste sichtbar, auch bei kurzen Aussetzern
  t.hidden=!z&&!strom;melden();if(!z){auflegen();if(hoer)stumm();return}
  if(strom&&(!ruf||rufAn!=z.an)){auflegen();const r=z.peer.call(z.an,strom);if(!r)return;ruf=r;rufAn=z.an;
   const weg=()=>{if(ruf==r){ruf=null;rufAn=''}};r.on('close',weg);r.on('error',weg);r.on('iceStateChanged',s=>{if(/failed|closed|disconnected/.test(s)&&ruf==r)auflegen()})}};
 const spiele=()=>ton?.play().catch(()=>addEventListener('pointerup',()=>ton?.play().catch(()=>{}),{once:true}));
 t.onclick=async()=>{if(strom)return still();if(fragt)return;fragt=true;
  try{geraet('play-and-record');const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
   if(aus||!ziel()){s.getTracks().forEach(x=>x.stop());geraet('playback')}else{strom=s;s.getAudioTracks()[0].onended=still;zeige();stand()}}
  catch(e){geraet('playback');melde(e.name=='NotAllowedError'?'Bitte das Mikrofon im Browser erlauben':'Kein Mikrofon gefunden')}finally{fragt=false;t.blur()}};
 for(const e of['keydown','keyup'])t.addEventListener(e,v=>v.stopPropagation());
 zeige();
 return{stand,
  an(c){const alt=hoer;hoer=c;if(alt)try{alt.close()}catch{}
   c.on('stream',s=>{if(hoer!=c)return;if(!ton){ton=document.createElement('audio');ton.autoplay=true;ton.setAttribute('playsinline','');ton.className='stimme';ton.hidden=true;document.body.append(ton)}ton.srcObject=s;pegel();spiele();zeige()});
   const weg=()=>{if(hoer==c)stumm()};c.on('close',weg);c.on('error',weg);c.answer();zeige()},
  ende(){aus=true;still();const h=hoer;stumm();try{h?.close()}catch{}t.remove();melden();try{ctx?.close()}catch{}}}}

/* ---------- Wer ist da? ----------
   Mitspieler ohne Link finden. Es gibt keinen eigenen Server: Jeder, der sich zeigt, belegt beim Vermittlungsdienst einen von PLAETZE
   festen Plätzen und spricht alle anderen Plätze einmal an. Wer später kommt, meldet sich ebenso bei den Vorhandenen.
   Sichtbar wird man erst, wenn man einen Namen eingetragen hat. Wer ein gemeinsames Wort einträgt, sieht nur Leute mit demselben Wort,
   der Vermittlungsdienst bekommt davon nur eine Prüfsumme zu sehen.
   Das Spiel stellt dafür RAUM.spiel={wirt(),gast(code,peer)} bereit und ruft RAUM.halle.auf() auf. RAUM.halle.zahl sagt, wie viele
   andere da sind, bei jeder Änderung kommt am Fenster das Ereignis „raumhalle“. */
const PLAETZE=8,sauber=(t,n)=>String(t??'').normalize('NFC').replace(/[^\p{L}\p{N} .-]/gu,'').replace(/\s+/g,' ').trim().slice(0,n);
const halle=(()=>{
 const merk={name:'',wort:'',auto:true};try{const g=JSON.parse(localStorage.raumhalle||'{}');merk.name=sauber(g.name,14);merk.wort=sauber(g.wort,20);merk.auto=g.auto!==false}catch{}
 const sichern=()=>{try{localStorage.raumhalle=JSON.stringify(merk)}catch{}};
 let peer=null,platz=-1,vor='',lauf=0,uhr=0,stand='aus',gegner=null,frage=null,warte=null,box=null,text='',ruf=null,zurueck=0,suche=0;
 // Kennung dieses Fensters: Nach dem Neuladen steht man nicht doppelt in der Liste
 let kenn=token.slice(0,8);try{kenn=sessionStorage.raumich??=kenn}catch{}
 const da=new Map();// Platz -> {con,name,last}
 const leute=()=>[...da].filter(([,q])=>q.name).sort((a,b)=>a[0]-b[0]);
 const neu=()=>{api.zahl=leute().length;zeichne();dispatchEvent(new Event('raumhalle'))};
 const sende=(q,d)=>{try{if(q.con.open)q.con.send(d)}catch{}};
 const ruft=n=>vor+n;
 function nimm(n,c){
  const q={con:c,name:'',last:Date.now()};
  c.on('open',()=>{const a=da.get(n);if(a){q.name=a.name;q.i=a.i;q.nein=a.nein}da.set(n,q);sende(q,{t:'da',n:merk.name,i:kenn})});
  // Haben sich beide gleichzeitig angesprochen, gibt es zwei Leitungen. Gelesen werden beide, geantwortet wird auf der zuletzt benutzten
  c.on('data',d=>{if(typeof d!='object'||!d)return;const a=da.get(n);if(!a&&d.t!='da')return;if(a&&a!=q){q.name=a.name;q.i=a.i;q.nein=a.nein}q.last=Date.now();da.set(n,q);lies(n,q,d)});
  const weg=()=>{if(da.get(n)==q)raus(n)};c.on('close',weg);c.on('error',weg)}
 function raus(n){const q=da.get(n);da.delete(n);try{q?.con.close()}catch{}
  if(frage?.n==n){frage=null;rufZu()}if(warte?.n==n){text=warte.name+' ist nicht mehr da.';warte=null}neu()}
 function lies(n,q,d){
  if(d.t=='aus')return raus(n);
  if(d.t=='da'){const x=sauber(d.n,14),i=String(d.i).slice(0,12);if(q.i!=i){if(q.i)q.nein=0;q.i=i;for(const[m,z]of[...da])if(m!=n&&z.i==i)raus(m)}if(x&&x!=q.name){q.name=x;neu()}return}
  if(!q.name)return;
  if(d.t=='frage'){
   // Beide fordern sich gegenseitig heraus: Das gilt als Zusage, der kleinere Platz eröffnet
   if(warte?.n==n){if(platz<n)beginne(n,q);else{warte=null;sageZu(n,q)}return}
   if(gegner||frage||warte||q.nein>Date.now())return sende(q,{t:'nein'});
   frage={n,name:q.name,bis:Date.now()+30000};rufAuf();return}
  if(d.t=='weg'&&frage?.n==n){frage=null;rufZu();return neu()}
  if(d.t=='ja'&&warte?.n==n)return beginne(n,q);
  if(d.t=='nein'&&warte?.n==n){text=q.name+' möchte gerade nicht.';warte=null;return neu()}
  if(d.t=='los'&&gegner?.n==n&&!gegner.wirt&&/^\d{4}$/.test(d.c)&&/^[a-z0-9]{12}$/.test(d.k)){
   ziel={code:d.c,token:d.k,halle:true};far={peer:'w-'+d.k,kind:'viewer',sameTab:false,guest:true,presence:{offen:d.c},updatedAt:Date.now()};fire();zu();aus();cfg.spiel.gast(d.c,far.peer)}}
 function sageZu(n,q){gegner={n,q,wirt:false};sende(q,{t:'ja'});text='Das Spiel startet gleich …';neu();
  setTimeout(()=>{if(gegner?.q==q){gegner=null;text='Das hat nicht geklappt. Bitte noch einmal versuchen.';neu()}},20000)}
 function beginne(n,q){if(gegner)return;warte=null;text='';gegner={n,q,wirt:true};zu();cfg.spiel.wirt();
  // Kommt das Spiel nicht zustande, darf man es gleich noch einmal versuchen
  setTimeout(()=>{if(gegner?.q==q)gegner=null},20000)}
 // Das eröffnete Spiel geht an den gewählten Gegner statt in einen Link. true: ist erledigt
 function offen(code){if(!gegner?.wirt)return false;sende(gegner.q,{t:'los',c:code,k:token});const g=gegner;gegner=null;setTimeout(()=>{if(!gegner)aus()},g?2500:0);return true}
 async function an(){
  if(!merk.name||!cfg.spiel||stand!='aus'||!window.Peer)return;stand='sucht';const ich=++lauf;neu();
  let k='offen';if(merk.wort){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('fussball '+merk.wort.toLowerCase()));k=[...new Uint8Array(h)].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('')}
  if(ich!=lauf)return;vor=`fussball-halle-${name}-${k}-`;belege(0,ich)}
 function belege(n,ich){
  if(n>=PLAETZE){stand='voll';neu();return}
  const p=new Peer(ruft(n),cfg.peer||{});peer=p;let offenGewesen=false;
  p.on('open',()=>{if(ich!=lauf||offenGewesen)return;offenGewesen=true;platz=n;stand='da';neu();sprich();clearInterval(uhr);uhr=setInterval(takt,3000)});
  p.on('connection',c=>{const m=Number(String(c.peer).startsWith(vor)?String(c.peer).slice(vor.length):NaN);if(ich!=lauf||!Number.isInteger(m)||m<0||m>=PLAETZE||m==platz)return c.close();nimm(m,c)});
  p.on('call',c=>c.close());
  p.on('error',e=>{if(ich!=lauf||e.type=='peer-unavailable')return;
   if(e.type=='unavailable-id'&&!offenGewesen){try{p.destroy()}catch{}belege(n+1,ich);return}
   if(!offenGewesen){aus();stand='fehler';neu()}})}
 function sprich(){suche=Date.now();for(let n=0;n<PLAETZE;n++)if(n!=platz&&!da.has(n))nimm(n,peer.connect(ruft(n),{reliable:true,serialization:'json'}))}
 function takt(){if(!peer||stand!='da')return;const t=Date.now();if(peer.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}
  for(const[n,q]of[...da])if(t-q.last>11000)raus(n);else sende(q,{t:'da',n:merk.name,i:kenn});
  if(frage&&t>frage.bis){frage=null;rufZu()}if(warte&&t>warte.bis){const q=da.get(warte.n);if(q)sende(q,{t:'weg'});text=warte.name+' hat nicht geantwortet.';warte=null;neu()}
  if(box&&!da.size&&t-suche>20000&&peer.open)sprich()}
 function aus(sofort){lauf++;clearInterval(uhr);for(const[,q]of da)sende(q,{t:'aus'});{const p=peer,z=()=>{try{p?.destroy()}catch{}};sofort===true||stand!='da'?z():setTimeout(z,400)}peer=null;platz=-1;stand='aus';frage=warte=gegner=null;da.clear();rufZu();neu()}
 // Nach dem Spiel wieder zeigen, dass man da ist
 function wieder(){clearTimeout(zurueck);zurueck=setTimeout(()=>{if(!spielt&&merk.auto)an()},1200)}
 function fordere(n){const q=da.get(n);if(!q||warte||gegner)return;
  if(frage){const f=frage;frage=null;rufZu();if(f.n==n)return sageZu(n,q);const z=da.get(f.n);if(z)sende(z,{t:'nein'})}
  text='';warte={n,name:q.name,bis:Date.now()+30000};sende(q,{t:'frage'});neu()}
 const el=(tag,t,o={})=>{const e=document.createElement(tag);if(t!=null)e.textContent=t;Object.assign(e,o);return e};
 const sperre=x=>{for(const e of['keydown','keyup'])x.addEventListener(e,v=>{if(v.key=='Escape'&&e=='keydown'&&x==box)zu();v.stopPropagation()})};
 // Jemand fordert Dich heraus, auch mitten im Spiel gegen den Computer
 function rufAuf(){rufZu();const n=frage.n;ruf=el('div',null,{className:'raum ruf'});ruf.setAttribute('role','alertdialog');ruf.setAttribute('aria-label','Herausforderung');
  const z=el('div'),ja=el('button','Annehmen',{type:'button',className:'haupt'}),nein=el('button','Ablehnen',{type:'button'});z.append(ja,nein);ruf.append(el('p',frage.name+' möchte gegen Dich spielen.'),z);sperre(ruf);buehne().append(ruf);
  ja.onclick=()=>{const q=da.get(n);frage=null;rufZu();if(!q)return;sageZu(n,q)};
  nein.onclick=()=>{const q=da.get(n);frage=null;rufZu();if(q){q.nein=Date.now()+60000;sende(q,{t:'nein'})}}}
 function rufZu(){ruf?.remove();ruf=null}
 let anmelden=false;
 function auf(){if(box)return;anmelden=!merk.name;text='';if(stand=='fehler'||stand=='voll')aus();box=el('div',null,{className:'raum halle'});box.setAttribute('role','dialog');box.setAttribute('aria-label','Mitspieler suchen');sperre(box);buehne().append(box);an();bild='';zeichne();box.querySelector('input,button')?.focus({preventScroll:true})}
 function zu(){if(warte){const q=da.get(warte.n);if(q)sende(q,{t:'weg'});warte=null}box?.remove();box=null}
 let bild='';
 function zeichne(){if(!box)return;const k=JSON.stringify([anmelden,merk,stand,text,warte?.n,!!gegner,leute().map(([n,q])=>[n,q.name])]);if(k==bild)return;bild=k;
  const h=el('h2','Mitspieler suchen'),fuss=el('div'),schluss=el('button','Schließen',{type:'button',onclick:zu}),link=el('button','Link verschicken',{type:'button',onclick:()=>{zu();aus();cfg.spiel.wirt()}});
  if(anmelden){
   const f=el('form'),a=el('input',null,{value:merk.name,maxLength:14,autocomplete:'off',required:true}),b=el('input',null,{value:merk.wort,maxLength:20,autocomplete:'off'}),la=el('label','Dein Spitzname'),lb=el('label','Gemeinsames Wort (freiwillig)');la.append(a);lb.append(b);
   fuss.append(el('button','Zeigen, dass ich da bin',{className:'haupt'}),link,schluss);
   f.append(la,el('p','Alle, die das Spiel gerade offen haben und mitmachen, sehen diesen Namen.'),lb,el('p','Tragt Ihr beide dasselbe Wort ein, seht nur Ihr Euch und kein Fremder.'),fuss);
   f.onsubmit=e=>{e.preventDefault();const n=sauber(a.value,14);if(!n){a.focus();return}merk.name=n;merk.wort=sauber(b.value,20);merk.auto=true;sichern();anmelden=false;aus();an()};
   box.replaceChildren(h,f);return}
  const l=leute(),liste=el('ul');
  for(const[n,q]of l){const z=el('li'),b=el('button',warte?.n==n?'Wartet …':'Herausfordern',{type:'button',className:'haupt',disabled:!!warte||!!gegner,onclick:()=>fordere(n)});b.setAttribute('aria-label',q.name+' herausfordern');z.append(el('b',q.name),b);liste.append(z)}
  const sagt={sucht:'Einen Moment, ich schaue nach …',voll:'Gerade sind schon acht Spieler da. Bitte später noch einmal versuchen oder einen Link verschicken.',fehler:'Die Suche klappt gerade nicht. Bitte später noch einmal versuchen oder einen Link verschicken.',aus:'Die Suche ist aus.'}[stand]
   ||(l.length?'Tipp an, gegen wen Du spielen willst.':'Gerade ist sonst niemand da. Dein Mitspieler öffnet das Spiel und tippt auch auf „Mitspieler suchen“. Dann erscheint er hier von selbst.');
  const st=el('p',text||sagt);st.setAttribute('role','status');
  const ich=el('p',`Du bist da als ${merk.name}${merk.wort?`, Wort: ${merk.wort}`:''}. `,{className:'ich'});ich.append(el('button','Ändern',{type:'button',onclick:()=>{anmelden=true;zeichne();box.querySelector('input').focus()}}),el('button','Nicht mehr zeigen',{type:'button',onclick:()=>{merk.auto=false;sichern();zu();aus()}}));
  fuss.append(link,schluss);
  if(stand=='fehler'||stand=='voll')fuss.prepend(el('button','Noch einmal',{type:'button',onclick:()=>{aus();an()}}));
  box.replaceChildren(h,st,liste,ich,fuss)}
 addEventListener('pagehide',()=>aus(true));addEventListener('pageshow',e=>{if(e.persisted)wieder()});
 const api={zahl:0,auf,zu,an,aus,offen,wieder,get stand(){return stand}};
 // Wer schon einmal mitgemacht hat, ist beim nächsten Öffnen gleich wieder da
 addEventListener('load',()=>setTimeout(()=>{if(merk.auto&&!spielt)an()},1500));
 return api})();
cfg.halle=halle;

/* ---------- Link zum Verschicken ---------- */
let box=null;
function closePanel(){box?.remove();box=null}
function panel(code){closePanel();const url=location.href.split('#')[0]+`#spiel=${code}-${token}`;
 box=document.createElement('div');box.className='raum';box.setAttribute('role','dialog');box.setAttribute('aria-label','Mitspieler einladen');
 box.innerHTML='<p>Schick diesen Link Deinem Mitspieler. Lass das Spiel hier offen, es startet von selbst.'+(document.body.hasAttribute('data-sprachchat')?' Zum Reden schaltet jeder oben rechts sein Mikrofon ein.':'')+'</p><input readonly aria-label="Link zum Spiel"><div><button type="button">Link kopieren</button><button type="button">Ausblenden</button></div>';
 const i=box.querySelector('input'),[a,z]=box.querySelectorAll('button');i.value=url;i.onfocus=()=>i.select();
 const touch=matchMedia('(pointer:coarse)').matches&&navigator.share;if(touch)a.textContent='Link verschicken';
 a.onclick=async()=>{if(touch){try{await navigator.share({url})}catch{}return}
  try{await navigator.clipboard.writeText(url)}catch{i.select();document.execCommand('copy')}a.textContent='Kopiert'};
 z.onclick=closePanel;for(const e of['keydown','keyup'])box.addEventListener(e,v=>v.stopPropagation());buehne().append(box)}
const css=document.createElement('style');css.textContent='.raum.halle{bottom:auto;top:50%;transform:translate(-50%,-50%);max-height:calc(100% - 20px);overflow-y:auto;padding:16px 18px}.halle div{flex-wrap:wrap}.halle form div .haupt{flex-basis:100%}.halle h2{margin:0 0 8px;font-size:24px;line-height:1.1}.halle label{display:block;font-weight:600;margin-top:8px}.halle form p{font-size:14px;margin:4px 0 0}.halle ul{list-style:none;margin:0 0 10px;padding:0}.halle li{display:flex;align-items:center;gap:10px;padding:4px 0}.halle li b{flex:1;min-width:0;overflow-wrap:anywhere;font-size:18px}.halle li button.haupt{flex:none;width:150px}.raum button.haupt{background:#0b6b3a}.raum button:disabled{opacity:.6;cursor:default}.raum .ich{font-size:14px;margin:0}.raum .ich button{flex:none;min-height:36px;padding:4px 8px;background:none;color:#16202a;text-decoration:underline}.raum.ruf{z-index:10000;top:max(12px,env(safe-area-inset-top));bottom:auto;width:min(340px,calc(100vw - 24px))}'+'.mikro{all:unset;box-sizing:border-box;position:fixed;top:max(8px,env(safe-area-inset-top));right:calc(max(8px,env(safe-area-inset-right)) + 52px);z-index:9998;width:44px;height:44px;display:grid;place-items:center;cursor:pointer;border-radius:50%;background:radial-gradient(circle,#0d142280 17px,#0000 18px);color:#fff;font:14px/1.2 system-ui,sans-serif;touch-action:manipulation}.mikro[hidden]{display:none}.mikro svg{width:19px;height:19px}.mikro[aria-pressed=true]{background:radial-gradient(circle,#0f8a4bd9 17px,#0000 18px)}.mikro i{position:absolute;right:5px;top:5px;width:9px;height:9px;border-radius:50%;background:#5dff9b;box-shadow:0 0 0 2px #0d1422}.mikro span{position:absolute;right:0;top:46px;width:max-content;max-width:210px;padding:7px 11px;border-radius:8px;background:#0d1422d9}.mikro:focus-visible{outline:3px solid #fff}.raum{position:fixed;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;width:min(460px,calc(100vw - 24px));box-sizing:border-box;padding:14px;background:#fff;color:#16202a;border-radius:10px;box-shadow:0 8px 30px #0008;font:16px/1.4 system-ui,sans-serif}.raum p{margin:0 0 10px}.raum input{width:100%;box-sizing:border-box;padding:9px;font:14px ui-monospace,Menlo,monospace;border:1px solid #8a97a5;border-radius:6px;background:#fff;color:#16202a}.raum div{display:flex;gap:8px;margin-top:10px}.raum button{all:unset;box-sizing:border-box;flex:1;min-height:44px;padding:8px;text-align:center;cursor:pointer;border-radius:6px;background:#16202a;color:#fff}.raum button+button{background:#e3e8ed;color:#16202a}.raum button:focus-visible{outline:3px solid #2f7de1;outline-offset:2px}';
document.head.append(css);
addEventListener('hashchange',()=>{if(/^#spiel=/.test(location.hash))location.reload()});
window.claude={...(window.claude||{}),use:async n=>n=='room'&&window.Peer?lobby:null};
})();
