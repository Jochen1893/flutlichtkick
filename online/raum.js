/* Zwei Geräte ohne Claude-Konto: stellt window.claude.use('room') bereit, verbindet aber direkt über PeerJS (WebRTC).
   Vor dem Spiel laden, nach peerjs.min.js. Wer das Spiel eröffnet, bekommt einen Link zum Verschicken (#spiel=1234-abc…).
   Wer den Link öffnet, sieht im Menü "Mitspielen". Nur zwei Geräte je Spiel.
   Steht im body das Attribut data-sprachchat, erscheint während der Verbindung eine Mikrofon-Taste.
   window.RAUM={name:'kick',peer:{…}} vor dem Laden setzt den Namen des Spiels und Verbindungsoptionen. */
(()=>{
const cfg=window.RAUM||{},name=cfg.name||'kick';
const token=[...crypto.getRandomValues(new Uint8Array(12))].map(v=>'abcdefghjkmnpqrstuvwxyz23456789'[v%31]).join('');
const m=/^#spiel=(\d{4})-([a-z0-9]{12})$/.exec(location.hash),guest=!!m;
const brokerId=(code,t)=>`fussball-${name}-${code}-${t}`;
const self={peer:guest?'g-'+token:'w-'+token,kind:'viewer',sameTab:true,guest:false,presence:{},updatedAt:Date.now()};
const fns=new Set(),fire=()=>{for(const f of [...fns])f({peers:lobby.peers()})};
// Die Vorhalle: Beim Gast steht das Spiel aus dem Link immer als offen da
const far=guest?{peer:'w-'+m[2],kind:'viewer',sameTab:false,guest:true,presence:{offen:m[1]},updatedAt:Date.now()}:null;
const lobby={
 peers:()=>[self,...(far?[far]:[])],
 onPeers(f){fns.add(f);queueMicrotask(()=>f({peers:lobby.peers()}));return()=>fns.delete(f)},
 async presence(p){merge(self,p);if('offen'in p)p.offen?panel(p.offen):closePanel()},
 join};
function merge(o,p){for(const k in p)p[k]===null?delete o.presence[k]:o.presence[k]=p[k];o.updatedAt=Date.now()}

function join(room){
 const code=room.split('-').pop(),host=!guest||code!=m[1],id=brokerId(code,host?token:m[2]);
 return new Promise((ok,fail)=>{
  const me={...self,presence:{}},subs=new Set();let peer,con=null,other=null,seq=0,got=0,done=false,ready=false,timer=0,last=0;
  const tell=()=>{for(const s of [...subs])s.f({peers:api.peers()})};
  const chat=document.body.hasAttribute('data-sprachchat')&&navigator.mediaDevices?.getUserMedia?sprachchat(()=>!done&&con?.open&&Date.now()-last<9000?{peer,an:con.peer}:null):null;
  const end=()=>{if(done)return;done=true;clearInterval(timer);chat?.ende();try{peer.destroy()}catch{}};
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
 let strom=null,ruf=null,rufAn='',hoer=null,ton=null,fragt=false,aus=false,da=0,hinweis=0;
 const bild=an=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" ${an?'fill="currentColor"':''}/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>${an?'':'<path d="M4 3l16 18"/>'}</svg>`;
 const zeige=()=>{const an=!!strom,n=(an?'Mikrofon ausschalten':'Mikrofon einschalten')+(hoer?', Mitspieler hat das Mikrofon an':'');t.innerHTML=bild(an)+(hinweis?`<span role="status">${hinweis}</span>`:'')+(hoer?'<i></i>':'');t.setAttribute('aria-label',n);t.title=n;t.setAttribute('aria-pressed',an)};
 const melde=x=>{hinweis=x;zeige();setTimeout(()=>{hinweis=0;zeige()},6000)};
 const auflegen=()=>{const r=ruf;ruf=null;rufAn='';try{r?.close()}catch{}};
 const still=()=>{auflegen();strom?.getTracks().forEach(x=>x.stop());strom=null;zeige()};
 const stumm=()=>{hoer=null;if(ton){ton.srcObject=null;ton.remove();ton=null}zeige()};
 const stand=()=>{if(aus)return;const z=ziel();if(z)da=Date.now();else if(strom&&Date.now()-da>20000)still();
  // Solange das Mikrofon an ist, bleibt die Taste sichtbar, auch bei kurzen Aussetzern
  t.hidden=!z&&!strom;if(!z){auflegen();if(hoer)stumm();return}
  if(strom&&(!ruf||rufAn!=z.an)){auflegen();const r=z.peer.call(z.an,strom);if(!r)return;ruf=r;rufAn=z.an;
   const weg=()=>{if(ruf==r){ruf=null;rufAn=''}};r.on('close',weg);r.on('error',weg);r.on('iceStateChanged',s=>{if(/failed|closed|disconnected/.test(s)&&ruf==r)auflegen()})}};
 const spiele=()=>ton?.play().catch(()=>addEventListener('pointerup',()=>ton?.play().catch(()=>{}),{once:true}));
 t.onclick=async()=>{if(strom)return still();if(fragt)return;fragt=true;
  try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
   if(aus||!ziel())s.getTracks().forEach(x=>x.stop());else{strom=s;s.getAudioTracks()[0].onended=still;zeige();stand()}}
  catch(e){melde(e.name=='NotAllowedError'?'Bitte das Mikrofon im Browser erlauben':'Kein Mikrofon gefunden')}finally{fragt=false;t.blur()}};
 for(const e of['keydown','keyup'])t.addEventListener(e,v=>v.stopPropagation());
 zeige();
 return{stand,
  an(c){const alt=hoer;hoer=c;if(alt)try{alt.close()}catch{}
   c.on('stream',s=>{if(hoer!=c)return;if(!ton){ton=document.createElement('audio');ton.autoplay=true;ton.setAttribute('playsinline','');ton.className='stimme';ton.hidden=true;document.body.append(ton)}ton.srcObject=s;spiele();zeige()});
   const weg=()=>{if(hoer==c)stumm()};c.on('close',weg);c.on('error',weg);c.answer();zeige()},
  ende(){aus=true;still();const h=hoer;stumm();try{h?.close()}catch{}t.remove()}}}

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
const css=document.createElement('style');css.textContent='.mikro{all:unset;box-sizing:border-box;position:fixed;top:max(8px,env(safe-area-inset-top));right:calc(max(8px,env(safe-area-inset-right)) + 52px);z-index:9998;width:44px;height:44px;display:grid;place-items:center;cursor:pointer;border-radius:50%;background:radial-gradient(circle,#0d142280 17px,#0000 18px);color:#fff;font:14px/1.2 system-ui,sans-serif;touch-action:manipulation}.mikro[hidden]{display:none}.mikro svg{width:19px;height:19px}.mikro[aria-pressed=true]{background:radial-gradient(circle,#0f8a4bd9 17px,#0000 18px)}.mikro i{position:absolute;right:5px;top:5px;width:9px;height:9px;border-radius:50%;background:#5dff9b;box-shadow:0 0 0 2px #0d1422}.mikro span{position:absolute;right:0;top:46px;width:max-content;max-width:210px;padding:7px 11px;border-radius:8px;background:#0d1422d9}.mikro:focus-visible{outline:3px solid #fff}.raum{position:fixed;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;width:min(460px,calc(100vw - 24px));box-sizing:border-box;padding:14px;background:#fff;color:#16202a;border-radius:10px;box-shadow:0 8px 30px #0008;font:16px/1.4 system-ui,sans-serif}.raum p{margin:0 0 10px}.raum input{width:100%;box-sizing:border-box;padding:9px;font:14px ui-monospace,Menlo,monospace;border:1px solid #8a97a5;border-radius:6px;background:#fff;color:#16202a}.raum div{display:flex;gap:8px;margin-top:10px}.raum button{all:unset;box-sizing:border-box;flex:1;min-height:44px;padding:8px;text-align:center;cursor:pointer;border-radius:6px;background:#16202a;color:#fff}.raum button+button{background:#e3e8ed;color:#16202a}.raum button:focus-visible{outline:3px solid #2f7de1;outline-offset:2px}';
document.head.append(css);
addEventListener('hashchange',()=>{if(/^#spiel=/.test(location.hash))location.reload()});
window.claude={...(window.claude||{}),use:async n=>n=='room'&&window.Peer?lobby:null};
})();
