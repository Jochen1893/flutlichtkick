// Traumpass: Spielregeln, Steuerung, Ton, Zwei-Geräte-Spiel und Menü. Das Bild entsteht in grafik.js.
import{createView}from'./grafik.js';
import{NAMES as SPIELER}from'./figuren.js';
const $=i=>document.getElementById(i);let cv=$('c'),view=null;
const VW=384,VH=216,W=640,H=360, L=40,R=600,T=64,B=304, MY=184, GH=30, GZ=24;
const rnd=Math.random, clamp=(v,a,b)=>v<a?a:v>b?b:v, hyp=Math.hypot, dist=(a,b)=>hyp(a.x-b.x,a.y-b.y);
// J Trikot, A Muster, P Hose, C Stutzen, m Musterart, g Farbgruppe gegen Verwechslung
const TEAMS=[
 {n:'Deutschland',J:'#f7f7f4',A:'#20242e',P:'#20242e',C:'#f7f7f4',m:'keil',g:'w'},{n:'Italien',J:'#1f62c9',A:'#134a9e',P:'#f7f7f4',C:'#1f62c9',m:'karo',g:'b'},
 {n:'Frankreich',J:'#24367f',A:'#e2483d',P:'#24367f',C:'#e2483d',m:'ringe',g:'b'},{n:'Spanien',J:'#cf2a2f',A:'#f5b83c',P:'#1f2f66',C:'#cf2a2f',m:'zacken',g:'r'},
 {n:'England',J:'#f7f7f4',A:'#c7343f',P:'#27376f',C:'#f7f7f4',m:'punkte',g:'w'},{n:'Niederlande',J:'#f2741f',A:'#b9430d',P:'#f7f7f4',C:'#f2741f',m:'verlauf',g:'r',pl:1},
 {n:'Brasilien',J:'#ffd32e',A:'#1f8f55',P:'#2458b8',C:'#f7f7f4',m:'seite',g:'y'},{n:'Argentinien',J:'#7cc3ec',A:'#f7f7f4',P:'#1d2436',C:'#f7f7f4',m:'verlauf',g:'b'}];
let NAMES=['',''];const TM=t=>TEAMS[G.tm[t]],art=t=>(TM(t).pl?'die ':'')+TM(t).n;
const LEVEL=[{sp:.72,think:.012,err:34,head:.02,steal:.008,gk:.85},{sp:.8,think:.018,err:28,head:.05,steal:.014,gk:1},{sp:.92,think:.034,err:18,head:.1,steal:.03,gk:1.2}],ME={sp:.96,think:.04,err:16,steal:.035,gk:1.3};
const HOME=[[-255,0],[-140,-58],[-140,58],[-25,-62],[-25,62],[60,0]];
const phone=matchMedia('(pointer:coarse)').matches||/iP(hone|ad|od)/.test(navigator.userAgent);
let opt={level:0,len:60,sound:true,voice:true,fans:true,a:0,b:1,speed:phone?0:1,mood:0,gfx:0,zoom:0,mini:phone?0:1};
const SPEED=[.72,1,1.2],ZOOM=[1,1.28];
try{Object.assign(opt,JSON.parse(localStorage.traumpass||'{}'))}catch{}
let G, paused=false, menuOpen=true;

/* ---------- Trikots ---------- */
const GK=[{J:'#c6e34a',A:'#8fae1e',P:'#1d2436',C:'#c6e34a',m:'zacken',H:'#1d2436'},{J:'#b06be0',A:'#7a36ad',P:'#1d2436',C:'#b06be0',m:'zacken',H:'#ffffff'}];
let KITS=[TEAMS[0],TEAMS[1]],kitKey='';
function clash(a,b){if(a.g!=b.g)return b;return a.g=='w'?{...b,J:'#c83a6a',A:'#f7f7f4',P:'#20242e',C:'#c83a6a'}:{...b,J:'#f7f7f4',A:b.J,P:b.J,C:'#f7f7f4'}}
function dress(){const k=G.tm.join();if(k==kitKey)return;kitKey=k;NAMES=[0,1].map(t=>TM(t).n);KITS=[TM(0),clash(TM(0),TM(1))]}

/* ---------- Ton ----------
   Kein Dauerrauschen: Zwischen den Aktionen ist es still. Aufnahmen liegen im Ordner snd.
   HAVE nennt die vorhandenen: Sprüche (shower, warn, tor, trouble), Fanrufe (chant), trouble und chant je Land 0–7. */
const HAVE=new Set(['musik','cheer','raunen','shower','warn','tor',...['trouble','chant'].flatMap(k=>[0,1,2,3,4,5,6,7].map(i=>k+i))]),VOICES=HAVE.has('shower');
let ac,master,fans,noiseBuf,evs=[],evn=0,talk=null,song=null,quiet=null,stale=false,tries=0,tune=null;
const raw={},clip={};
const names=()=>['musik','cheer','raunen','shower','warn','tor',...G.tm.flatMap(t=>['trouble','chant'].map(k=>k+t))].filter(n=>HAVE.has(n));
function fetchClips(){for(const n of names())raw[n]??=fetch('snd/'+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>{delete raw[n];return null});decode()}
function decode(){if(!ac)return;const c=ac;for(const n of names())if(raw[n]&&!clip[n]){clip[n]='lädt';raw[n].then(b=>b&&new Promise((ok,no)=>c.decodeAudioData(b.slice(0),ok,no))).then(b=>{if(b)clip[n]=b;else delete clip[n]}).catch(()=>{delete clip[n]})}}
function play(n,v,out,at=0,loop){const b=clip[n];if(!ac||!opt.sound||!b||b=='lädt')return null;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=!!loop;g.gain.value=v;s.connect(g).connect(out);s.start(ac.currentTime+at);s.g=g;return s}
function hush(){if(talk){try{talk.stop()}catch{}talk=null}}
// iPhones brauchen eine Berührung, schalten Spieltöne mit dem Stummschalter ab und unterbrechen den Ton beim App-Wechsel.
function wire(){ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;master=ac.createGain();master.gain.value=.9;master.connect(k);k.connect(ac.destination);fans=ac.createGain();fans.gain.value=.55;fans.connect(master);
 const n=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;noiseBuf=n;tune=null;bedWire()}
function silence(){if(!phone)return;try{if(!quiet){const n=4000,b=new DataView(new ArrayBuffer(44+n*2)),t=(o,x)=>[...x].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));t(0,'RIFF');b.setUint32(4,36+n*2,true);t(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,16000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);t(36,'data');b.setUint32(40,n*2,true);
  quiet=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));quiet.loop=true;quiet.setAttribute('playsinline','')}
 if(opt.sound&&quiet.paused)quiet.play()?.catch?.(()=>{})}catch{}}
function audio(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 silence();
 try{if(ac&&(stale||ac.state=='closed'||ac.state!='running'&&tries>1)){const old=ac;ac=null;try{old.close()?.catch?.(()=>{})}catch{}}
  if(!ac){wire();stale=false;tries=0}
  if(ac.state!='running'){tries++;ac.resume()?.catch?.(()=>{})}else tries=0}catch{ac=null;master=fans=undefined}
 fetchClips();if(opt.fans)bedLoad()}
for(const e of['pointerup','touchend','click','keydown'])document.addEventListener(e,()=>{if(!ac||ac.state!='running'||stale||phone&&opt.sound&&quiet?.paused)audio()},true);
const away=()=>{if(phone)stale=true;quiet?.pause();bed?.pause()};document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});addEventListener('pagehide',away);
function soundTest(){opt.sound=true;save();marks();audio();const go=()=>{[523,659,784].forEach((f,i)=>tone(f,.5,{at:.05+i*.2,v:.35,free:1}));note(ac?.state=='running'?'Der Ton läuft. Hörst Du nichts? Dann bitte Lautstärke und Stummschalter prüfen.':'Der Ton ist noch gesperrt. Bitte noch einmal tippen.')};ac?.state=='running'?go():setTimeout(go,350)}
const mute=o=>!ac||!opt.sound||G?.mode=='demo'&&!o?.free;
function puff(d,f,v,o={}){if(mute(o))return;const t=ac.currentTime+(o.at||0),s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;q.type=o.type||'lowpass';q.frequency.value=f;q.Q.value=o.q||.7;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q).connect(g).connect(o.out||master);s.start(t,rnd()*.8);s.stop(t+d)}
function tone(f,d,o={}){if(mute(o))return;const t=ac.currentTime+(o.at||0),s=ac.createOscillator(),g=ac.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(o.v||.5,t+.004);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(g).connect(o.out||master);s.start(t);s.stop(t+d)}
function peep(at,d){if(mute())return;const t=ac.currentTime+at,g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=34;lg.gain.value=110;l.connect(lg);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.16,t+.02);g.gain.setValueAtTime(.16,t+d-.04);g.gain.linearRampToValueAtTime(.0001,t+d);g.connect(master);l.start(t);l.stop(t+d);for(const f of[2780,2915]){const o=ac.createOscillator();o.type='triangle';o.frequency.value=f;lg.connect(o.frequency);o.connect(g);o.start(t);o.stop(t+d)}}
const clap=(at,v=.4)=>{for(let i=0;i<4;i++)puff(.08,1200+i*330,v*(.6+rnd()*.5),{at:at+rnd()*.028,type:'bandpass',q:1.3,out:fans})};
const drum=(at,v=.8)=>{tone(98,.24,{to:52,at,v,out:fans});puff(.05,500,v*.5,{at,out:fans})};
const SND={kick:p=>{tone(170+p*14,.10,{to:58,v:.32+p*.09});puff(.045,2600,.18+p*.07);puff(.03,5200,.05*p,{type:'highpass'})},steal:()=>{tone(130,.09,{to:60,v:.35});puff(.09,1500,.3)},
 post:()=>{[812,1290,2105,3340].forEach((f,i)=>tone(f,.75-i*.13,{v:.3/(i+1)}));tone(180,.1,{to:80,v:.5});if(HAVE.has('raunen'))play('raunen',1.1,fans,.12)},
 save:()=>{tone(150,.11,{to:62,v:.45});puff(.08,1700,.42);if(!rep&&hyp(G.ball.vx,G.ball.vy)>2)play('raunen',.6,fans,.1)},
 whistle:n=>{for(let i=0;i<n;i++)peep(i*.42,i==n-1&&n>1?.75:.3)},goal:()=>{puff(.35,3800,.35,{type:'bandpass',q:.5,at:.05})}};
/* Fangesang: Stadionaufnahme als leise Schleife im Spiel, tritt bei Sprüchen, Rufen und Torjubel zurück */
const BED=.3;let bed=null,bedG=null,bedUrl=null,bedPos=0,bedTry=0,duck=0;
function bedLoad(){bedUrl??=fetch('snd/fans.mp3').then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{bedUrl=URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}));bedWire()}).catch(()=>{bedUrl=null})}
function bedWire(){if(!ac||typeof bedUrl!='string'||bed?.ctx==ac)return;if(bed){bedPos=bed.currentTime||bedPos;bed.pause()}
 try{bed=new Audio(bedUrl);bed.loop=true;bed.ctx=ac;bed.setAttribute('playsinline','');if(bedPos)bed.currentTime=bedPos;bedG=ac.createGain();bedG.gain.value=0;ac.createMediaElementSource(bed).connect(bedG).connect(master)}catch{bed=null}}
function crowd(){if(!ac||!bed)return;const t=ac.currentTime,on=opt.sound&&opt.fans&&!menuOpen&&G.mode!='demo'&&!document.hidden;bedG.gain.setTargetAtTime(on?BED*(talk||G.phase=='goal'||t<duck?.4:1):0,t,on?.25:.08);
 if(on&&bed.paused){if(performance.now()>bedTry){bedTry=performance.now()+700;bed.play()?.catch?.(()=>{})}}else if(!on&&!bed.paused&&bedG.gain.value<.004)bed.pause()}
/* Fans: Ruf oder Gesang, dazu Klatschen und Trommel */
function chant(t){const s=play('chant'+G.tm[t],.75,fans),o=s?s.buffer.duration-.65:0;if(s)duck=ac.currentTime+s.buffer.duration+.8;for(let r=0;r<(s?1:2);r++)[0,.36,.72,.9,1.08].forEach(x=>{drum(o+r*1.8+x,.34);clap(o+r*1.8+x,.3)})}
function cheer(t){if(!ac||!opt.sound)return;try{song?.stop()}catch{}song=play('cheer',1.35,fans)}
SND.chant=chant;SND.cheer=cheer;
// trick: Übersteiger, plumps: jemand landet auf dem Hosenboden (1 Gegner, 2 selbst, 3 leise), schuh: ein Schuh fliegt davon
SND.trick=()=>{for(let i=0;i<7;i++){tone(190+i%2*70+i*12,.06,{at:i*.075,v:.22});puff(.03,2400,.14,{at:i*.075})}if(!rep)play('raunen',.5,fans,.25)};
SND.plumps=k=>{const v=k==3?.4:1;tone(340,.3,{to:95,type:'triangle',v:.26*v});tone(105,.16,{to:48,at:.27,v:.5*v});puff(.09,700,.35*v,{at:.27})};
SND.wirr=()=>{for(let i=0;i<5;i++)tone(i%2?620:470,.17,{to:i%2?470:620,at:i*.16,v:.12-i*.015})};
SND.wurf=()=>{puff(.12,900,.16);tone(150,.07,{to:80,v:.1})};
SND.schuh=()=>{tone(420,.4,{to:1250,v:.13});tone(1250,.45,{to:380,at:.4,v:.1});puff(.06,900,.25,{at:.9})};
// Geräusche für die Wiederholung merken
let rep=null,heard=[];for(const k in SND){const f=SND[k];SND[k]=a=>{if(!rep&&k!='chant')heard.push([k,a]);f(a)}}
// jedes Geräusch wird gezählt, damit das zweite Gerät es auch abspielt
const sfx={};for(const k in SND)sfx[k]=a=>{SND[k](a);evs=[...evs.slice(-4),[++evn,k,+(a||0).toFixed?.(1)||0]]};
// Menümusik: eigene Komposition, siehe werkzeug/musik.py. Läuft im Menü und beim Einlaufen und klingt zum Anstoß aus
function music(){if(!ac)return;const ein=!menuOpen&&!!G&&G.mode!='demo'&&G.phase=='restart'&&G.half==1&&!G.time&&G.timer>70,want=(menuOpen||ein)&&opt.sound&&!rep;if(want&&!tune)tune=play('musik',0,master,0,true);if(tune){tune.g.gain.setTargetAtTime(want?.5:0,ac.currentTime,want?.3:opt.sound?.5:.1)}}

/* ---------- Kommentator ---------- */
const cap=s=>s[0].toUpperCase()+s.slice(1);
// Eigene Aufnahmen, bewusst wenige, nur als Stimme: tor „Tor! Tor! Super Tor!“, trouble „… hat jetzt echt große Probleme“,
// shower „Ab unter die Dusche“, warn „Noch so ein Foul, und es geht ab unter die Dusche“
const LINES={tor:1,trouble:1,shower:1,warn:1};
function say(k,t=0){G.sayT=200;G.sayN++;G.say=[k,t];speak(k,t)}
function speak(k,t){if(!opt.voice||G.mode=='demo'||!master)return;hush();const n=k=='trouble'?k+G.tm[t]:k,s=play(n,1.15,master,.12);if(s){talk=s;s.onended=()=>{if(talk==s)talk=null}}}

/* ---------- Spiel ---------- */
const human=t=>G.mode=='two'||G.mode=='net'||G.mode=='one'&&t==0;
const adir=t=>(t==0?1:-1)*(G.half==1?1:-1);
const lv=t=>human(t)?ME:LEVEL[G.mode=='demo'?1:G.level];
function fresh(mode){const d=mode=='demo',a=opt.a,b=opt.b;return{mode,tm:[a,b],say:'',sayT:0,sayN:0,later:null,foul:null,pen:null,sd:rnd()*997|0,dom:0,dc:[0,0],wg:[{},{}],level:opt.level,sp:opt.speed,nc:420,len:opt.len*60*SPEED[opt.speed]|0,half:1,time:0,score:[0,0],tick:0,sel:[4,10],charge:[0,0],ck:[0,0],fl:0,phase:'restart',timer:80,cam:128,camy:72,scorer:0,star:-1,lk:-1,st:[0,0,0,0,0,0,0,0],msg:'',last:0,
 pl:[0,1].flatMap(t=>HOME.map((h,n)=>({i:t*6+n,n,team:t,x:0,y:0,vx:0,vy:0,face:1,dx:1,dy:0,slide:0,stun:0,cd:0,air:0,ak:0,want:0,hard:.3,yel:0,out:0,fc:0,dr:0,dk:0,bt:0}))),ball:{x:320,y:MY,z:0,vx:0,vy:0,vz:0,owner:-1,to:-1,safe:0,hold:0,hand:0}}}
function start(mode){hush();try{song?.stop()}catch{}song=null;if(rep)endReel(false);G=fresh(mode);dress();kickoff(mode=='demo'?+(rnd()<.5):0);paused=false;if(mode!='demo'){G.timer=220;showMenu(false);audio();fetchClips();cutNow=1;sfx.whistle(1);cv.focus({preventScroll:true})}}
const spot=(p,k=0)=>{const d=adir(p.team),h=HOME[p.n];return[320+d*(Math.min(h[0],k?h[0]:-14)),MY+h[1]]};
function give(p){const b=G.ball;b.owner=p.i;b.to=-1;b.z=0;b.vx=b.vy=b.vz=0;b.hold=b.hand=0;G.last=p.team;if(p.n)G.sel[p.team]=p.i}
function restart(txt,p,x,y){const b=G.ball;G.pen=null;G.phase='restart';G.timer=55;G.msg=txt;p.x=x;p.y=y;p.vx=p.vy=0;p.slide=p.stun=p.air=p.want=p.dr=0;p.dx=adir(p.team);p.dy=0;p.face=p.dx;give(p);b.safe=110;b.x=x;b.y=y;
 for(const q of on())if(q.team!=p.team&&q.n){const d=dist(q,p)||1;if(d<46){q.x=clamp(p.x+(q.x-p.x)/d*46,L+6,R-6);q.y=clamp(p.y+(q.y-p.y)/d*46,T+6,B-6)}}G.charge=[0,0]}
function kickoff(t){for(const p of on()){[p.x,p.y]=spot(p);p.slide=p.stun=p.air=p.want=p.dr=p.bt=0;p.dx=p.face=adir(p.team)}restart('Anstoß '+NAMES[t],near(t,320-adir(t)*30,MY),320-adir(t)*4,MY);G.timer=70}
const on=()=>G.pl.filter(p=>!p.out);
const near=(t,x,y,keep)=>on().filter(p=>p.team==t&&(keep||p.n)).sort((a,b)=>hyp(a.x-x,a.y-y)-hyp(b.x-x,b.y-y))[0];
function kick(p,dx,dy,v,vz){G.lk=p.i;const b=G.ball,d=hyp(dx,dy)||1;b.owner=-1;b.vx=dx/d*v;b.vy=dy/d*v;b.vz=vz;b.z=Math.max(b.z,1);b.safe=0;p.cd=18;G.last=p.team;if(p.n)G.charge[p.team]=0;p.dx=dx/d;p.dy=dy/d;if(Math.abs(dx)>1e-3)p.face=Math.sign(dx);sfx.kick(v)}
function pass(p,dx,dy){const m=hyp(dx,dy)||1,l=on().filter(q=>q.team==p.team&&q!=p&&q.n&&dist(p,q)>20).map(q=>{const d=dist(p,q);return{q,d,cs:((q.x-p.x)*dx+(q.y-p.y)*dy)/d/m}});
 if(!l.length)return kick(p,dx,dy,3,1);const cone=l.filter(a=>a.cs>.6),half=l.filter(a=>a.cs>.15);
 // im engen Blickfeld zählt die Nähe, sonst die Richtung
 const best=(cone.length?cone.sort((a,b)=>a.d*(1.6-a.cs)-b.d*(1.6-b.cs)):half.length?half.sort((a,b)=>a.d*(1.6-a.cs)-b.d*(1.6-b.cs)):l.sort((a,b)=>b.cs-a.cs))[0].q;passTo(p,best)}
function passTo(p,best,vz){const d=dist(p,best),k=d*.35;kick(p,best.x+best.vx*k*.5-p.x,best.y+best.vy*k*.5-p.y,Math.min(5,1.3+d*.0165),vz??(d>150?1.6:.3));G.ball.to=best.i;if(best.n)G.sel[p.team]=best.i}
/* ---------- Super-Dribbling ----------
   Mit Ball dreimal schnell hin und her lenken. Dem nächsten Gegner wird dabei oft schwindlig.
   Danach braucht die Mannschaft fünf Sekunden Pause. Wer es früher versucht, verknotet sich oft die Beine. */
function wiggle(t,inp){const w=G.wg[t];if(!inp.x&&!inp.y)return false;const c=Math.atan2(inp.y,inp.x);if(w.a==null||G.tick-w.k>30*SPEED[G.sp]&&w.n){w.a=c;w.n=0;w.s=0;w.k=G.tick;return false}
 const a=Math.atan2(Math.sin(c-w.a),Math.cos(c-w.a)),g=Math.sign(a),m=Math.abs(a);
 if(m>1.1&&(g!=w.s||m>2.3)){w.a=c;w.s=g;w.k=G.tick;if(++w.n>=3){w.n=0;return true}}else if(m>1.1){w.a=c;w.n=0}else if(!w.s){if(m>.15){w.a=c;w.s=g}}else if(g==w.s)w.a=c;
 return false}
function sitDown(p,n){p.stun=n;p.ak=3;p.air=p.slide=p.dr=0;p.vx*=.3;p.vy*=.3;G.charge[p.team]=0}
// Schwindlig: torkelt im Kreis und setzt sich am Ende oft hin
function dizzy(p,n,k){sitDown(p,n);p.ak=4;p.cd=n+10;sfx.wirr(k)}
function taumel(p){const a=G.tick*.15+p.i,q=.62;p.dx=Math.cos(a);p.dy=Math.sin(a);p.vx=p.dx*q;p.vy=p.dy*q;if(p.stun==22&&rnd()<.6){p.ak=3;sfx.plumps(1)}}
function dribble(p){const t=p.team,b=G.ball;if(p.dr>0)return;if(G.dc[t]>G.tick){if(rnd()<.5)return;p.cd=60;b.owner=b.to=-1;b.vx=p.dx*1.5;b.vy=p.dy*1.5;b.vz=1;b.z=1;sitDown(p,62);sfx.plumps(2);return}
 p.dr=72*SPEED[G.sp]|0;p.dk=0;G.dc[t]=G.tick+(300*SPEED[G.sp]|0);sfx.trick()}
function outwit(o){for(const q of on())if(q.team!=o.team&&q.n&&!(o.dk>>q.i&1)&&!(q.stun>0)&&!(q.slide>0)&&dist(q,o)<27){o.dk|=1<<q.i;
  if(rnd()<(human(q.team)?.4:[.8,.6,.42][G.level])){dizzy(q,human(q.team)?42:66,1);o.dk=4095;return}}}
function shoot(p,ty,pow){if(pow>.55&&!(p.bt>0)&&G.mode!='demo'&&rnd()<.09){p.bt=420;sfx.schuh()}G.st[2+p.team]++;const g=adir(p.team)>0?R:L;kick(p,g-p.x,ty-p.y,3.1+pow*2.3,.5+pow*1.5)}
function lunge(p,h=.15+rnd()*.35){if(p.slide>0||p.stun>0||p.cd>0)return;const b=G.ball,d=dist(p,b);if(human(p.team)&&d<46+h*24&&d>1){p.dx=(b.x+b.vx*6-p.x)/d;p.dy=(b.y+b.vy*6-p.y)/d;const m=hyp(p.dx,p.dy)||1;p.dx/=m;p.dy/=m}p.hard=h;p.slide=13+h*12|0;p.fc=0;p.cd=38+h*34|0;p.vx=p.dx*(2.4+h*1.3);p.vy=p.dy*(2.4+h*1.3)}
/* ---------- Einwurf ----------
   Der Spieler steht hinter der Linie und hält den Ball über dem Kopf. Richtung lenken, tippen wirft kurz, halten weit. */
function einwurf(t,x,y){const p=near(t,x,y),b=G.ball,s=y<MY?1:-1;restart('Einwurf '+NAMES[t],p,x,y<MY?T-3:B+3);G.timer=80;b.hand=1;b.y=p.y;b.z=0;p.dx=adir(t)*.45;p.dy=s*.89;p.face=adir(t)}
function wirf(p,c){const b=G.ball,far=60+c*130,l=on().filter(q=>q.team==p.team&&q.n&&q!=p).map(q=>{const d=dist(p,q)||1;return{q,d,s:((q.x-p.x)*p.dx+(q.y-p.y)*p.dy)/d*90-Math.abs(d-far)*.7+Math.min(45,...on().filter(g=>g.team!=p.team).map(g=>dist(g,q)))*1.1}}).sort((a,b)=>b.s-a.s)[0],g=l&&l.d<far+70?l.q:null;
 let x=p.x+p.dx*far,y=p.y+p.dy*far;if(g){const k=22+l.d*.12;x=g.x+g.vx*k*.6;y=g.y+g.vy*k*.6}
 x=clamp(x,L+10,R-10);y=clamp(y,T+10,B-10);const d=hyp(x-p.x,y-p.y)||1,k=22+d*.13;p.dx=(x-p.x)/d;p.dy=(y-p.y)/d;
 b.owner=-1;b.hand=0;b.x=p.x;b.y=p.y<MY?T+2:B-2;b.z=21;b.vx=(x-b.x)/k;b.vy=(y-b.y)/k;b.vz=-15/k+.055*k;b.safe=0;b.to=g?g.i:-1;if(g)G.sel[p.team]=g.i;p.cd=34;G.lk=p.i;G.last=p.team;G.charge[p.team]=0;sfx.wurf()}
function wurfStep(p,inp){const b=G.ball,t=p.team,s=p.y<MY?1:-1;p.vx=p.vy=0;b.hold++;b.safe=20;
 if(!inp){if(b.hold==6){const m=on().filter(q=>q.team==t&&q.n&&q!=p).sort((a,b)=>dist(a,p)-dist(b,p))[rnd()<.7?0:1];if(m){const d=dist(m,p)||1;p.dx=(m.x-p.x)/d;p.dy=(m.y-p.y)/d}}if(b.hold>34)wirf(p,rnd()*.4);return}
 if(inp.x||inp.y){let x=inp.x,y=inp.y;if(y*s<.25)y=.25*s;const m=hyp(x,y);p.dx+=(x/m-p.dx)*.25;p.dy+=(y/m-p.dy)*.25}
 if(inp.hit)G.charge[t]=1;const c=G.charge[t];if(c&&inp.act&&c<36){G.charge[t]=c+1;return}if(c||b.hold>200)wirf(p,c?clamp((c-8)/28,0,1):.1)}
/* ---------- Hohe Bälle ---------- */
// Zeit, bis der Ball auf Höhe z herunterkommt
const fall=(b,z=14)=>(b.vz+Math.sqrt(Math.max(0,b.vz*b.vz+.22*(b.z-z))))/.11;
const high=b=>b.owner<0&&(b.z>9||b.vz>.7);
const lead=(p,b)=>high(b)?fall(b):Math.min(24,dist(p,b)/3);
// hoher Ball auf einen Punkt: kommt in Kopfhöhe an
function loft(p,x,y,to){const d=hyp(x-p.x,y-p.y),t=clamp(26+d*.17,34,74),b=G.ball;kick(p,x-p.x,y-p.y,d/t,(15-b.z)/t+.055*t);b.to=to?to.i:-1;if(to?.n)G.sel[p.team]=to.i}
function cross(p,c){const d=adir(p.team),g=d>0?R:L,side=p.y>MY?1:-1,x=g-d*50,y=MY+side*(20-44*c),q=on().filter(q=>q.team==p.team&&q.n&&q!=p).sort((a,b)=>hyp(a.x-x,a.y-y)-hyp(b.x-x,b.y-y))[0];const m=q&&hyp(q.x-x,q.y-y)<70?.45:0;loft(p,x+(m?(q.x-x)*m:0),y+(m?(q.y-y)*m:0),q)}
function longBall(p,dx,dy,c){const far=100+c*210,m=hyp(dx,dy)||1,l=on().filter(q=>q.team==p.team&&q.n&&q!=p).map(q=>{const d=dist(p,q);return{q,d,cs:((q.x-p.x)*dx+(q.y-p.y)*dy)/d/m}}).filter(a=>a.cs>.75&&a.d>60).sort((a,b)=>Math.abs(a.d-far)-Math.abs(b.d-far))[0];
 if(l){const t=26+l.d*.17;loft(p,clamp(l.q.x+l.q.vx*t*.6,L+12,R-12),clamp(l.q.y+l.q.vy*t*.6,T+10,B-10),l.q)}else loft(p,clamp(p.x+dx/m*far,L+12,R-12),clamp(p.y+dy/m*far,T+10,B-10),null)}
// Kopfball oder Fallrückzieher, je nachdem, ob der Spieler zum Tor schaut
function airKick(p,inp){const b=G.ball,d=adir(p.team),g=d>0?R:L,gd=Math.abs(g-p.x),q=lv(p.team),ix=inp?.x||0,iy=inp?.y||0,front=gd<205&&Math.abs(p.y-MY)<112,bike=front&&(ix?ix*d:p.dx*d)<-.2;p.want=0;
 if(front){G.st[2+p.team]++;const ty=MY+(Math.abs(iy)>.3?Math.sign(iy)*20:(G.pl[(1-p.team)*6].y>MY?-17:17))+(rnd()-.5)*q.err*.8,v=bike?5:4.1,t=hyp(g-p.x,ty-p.y)/v;kick(p,g-p.x,ty-p.y,v,(7-b.z)/t+.055*t);b.to=-1;G.msg=bike?'Fallrückzieher!':'Kopfball!';G.fl=55}
 else{const z=b.z;pass(p,ix||iy?ix:d,ix||iy?iy:0);b.z=z;b.vz=.6}
 p.ak=bike?2:1;p.air=bike?30:20;if(bike)p.face=-d}

function run(p,dx,dy,s){const d=hyp(dx,dy);if(d>.01){p.dx=dx/d;p.dy=dy/d;if(Math.abs(dx/d)>.2)p.face=Math.sign(dx);}const k=(d>.01?Math.min(1,d):0)*s*(G.ball.owner==p.i?p.dr>0?1.02:.9:1);p.vx+=(p.dx*k-p.vx)*.22;p.vy+=(p.dy*k-p.vy)*.22}
const goTo=(p,x,y,s)=>{const dx=x-p.x,dy=y-p.y,d=hyp(dx,dy);d<3?run(p,0,0,0):run(p,dx/Math.max(d,12),dy/Math.max(d,12),s)};

function humanStep(t,inp){const p=G.pl[G.sel[t]],b=G.ball,idle=!inp.x&&!inp.y,mine=b.owner==p.i,foe=b.owner>=0&&G.pl[b.owner].team!=t;
 if(p.slide>0||p.stun>0||p.air>0){G.charge[t]=0;return}
 if(!mine)G.wg[t]={};else if(wiggle(t,inp)){dribble(p);if(p.stun>0)return}
 const k=lead(p,b),lx=b.x+b.vx*k,ly=b.y+b.vy*k,ld=hyp(lx-p.x,ly-p.y),up=high(b);
 // ohne Eingabe läuft der Spieler dem Ball entgegen, bei hohen Bällen zum Landepunkt
 if(idle&&!mine&&(foe||b.owner<0))goTo(p,lx,ly,1.4);else{run(p,inp.x,inp.y,1.45);if(up&&b.to==p.i&&ld<60&&ld>2){p.x+=(lx-p.x)/ld*.55;p.y+=(ly-p.y)/ld*.55}}
 if(up){G.charge[t]=0;if((inp.hit||inp.act)&&(ld<75||b.to==p.i))p.want=24;return}
 // Laden beginnt nur mit einem neuen Druck und endet, wenn der Ball den Besitzer wechselt
 const kind=mine?1:2;if(inp.hit){G.charge[t]=1;G.ck[t]=kind}
 let ch=G.charge[t];if(!ch)return;if(G.ck[t]!=kind){G.charge[t]=0;return}
 if(inp.act&&ch<46){G.charge[t]=ch+1;return}
 G.charge[t]=0;const c=clamp((ch-8)/28,0,1),tap=ch<9;
 if(!mine){if(foe||b.to!=p.i)lunge(p,tap?.15:.25+c*.75);return}
 const d=adir(t),g=d>0?R:L,gd=Math.abs(g-p.x),dy=Math.abs(p.y-MY);
 if(!tap&&gd<250&&(dy>70||gd<34&&dy>36))cross(p,c);
 else if(p.dx*d>(tap?.35:.1)&&dy<(tap?105:75)&&gd<(tap?175:270)){const ty=MY+(Math.abs(inp.y)>.3?Math.sign(inp.y)*22:p.y>MY?-14:14);shoot(p,ty,tap?clamp(.2+gd/500,.25,.55):.45+c*.55);if(c>.82)b.vz+=1.1*(c-.82)/.18*(.6+rnd()*.6)}
 else if(tap)pass(p,p.dx,p.dy);else longBall(p,p.dx,p.dy,c)}

const inBox=(t,x,y)=>Math.abs(x-(adir(t)>0?L:R))<72&&Math.abs(y-MY)<66;
function foul(p,o,behind){G.st[6+p.team]++;const b=G.ball,q=rnd(),reds=G.pl.filter(x=>x.team==p.team&&x.out).length;const hd=p.hard;let card=q<(hd>.75?(behind?.35:.12):behind&&hd>.4?.05:0)?2:q<.04+hd*.55+(behind?.18:0)?1:0;if(card==1&&++p.yel>1)card=2;if(card==2&&reds>1)card=1;
 G.foul={z:0,p:p.i,o:o.i,x:clamp(b.x,L+10,R-10),y:clamp(b.y,T+10,B-10),card,pen:inBox(p.team,b.x,b.y)};G.phase='card';G.timer=card==2?380:card?130:95;b.owner=b.to=-1;b.vx=b.vy=b.vz=b.z=0;o.stun=999;o.ak=o.dr=p.dr=0;o.slide=p.slide=0;p.vx=p.vy=0;G.charge=[0,0];G.msg=card==2?'Rote Karte!':card?'Gelbe Karte!':'Foul!';sfx.whistle(card==2?2:1);sfx.steal();if(card==2)say('shower',p.team);else if(card)say('warn',p.team)}
function afterFoul(){const f=G.foul,p=G.pl[f.p],t=1-p.team;G.pl[f.o].stun=0;if(f.card==2){p.out=1;p.x=p.y=-999;if(G.sel[p.team]==p.i)G.sel[p.team]=near(p.team,f.x,f.y).i}
 if(!f.pen){restart('Freistoß '+NAMES[t],near(t,f.x,f.y),f.x,f.y);return}
 elfmeter(t)}
/* ---------- Elfmeter ----------
   s 1: zielen, s 2: Anlauf, s 3: Ball unterwegs. Lenken wählt die Ecke, Halten die Kraft. Der Torwart springt beim Schuss,
   ein Mensch lenkt ihn in die Ecke. Auf dem Bild steht die Kamera hinter dem Schützen, links und rechts gelten also von dort. */
function elfmeter(t){const d=adir(t),g=d>0?R:L,b=G.ball,k=near(t,g-d*51,MY),c=[0,0];for(const q of on()){q.vx=q.vy=0;q.slide=q.stun=q.air=q.want=q.dr=0;q.dx=q.face=d;q.dy=0;
  if(!q.n){q.x=q.team==t?320-d*200:g-d*3;q.y=MY;if(q.team!=t)q.dx=q.face=-d}else if(q!=k){const i=c[q.team]++,s=(i+q.team)%2?1:-1;q.x=g-d*(82+(i>>1)*13+q.team*4);q.y=MY+s*(40+(i>>1)*16+q.team*9)}}
 k.x=g-d*76;k.y=MY-d*8;G.sel[t]=k.i;Object.assign(b,{x:g-d*51,y:MY,z:0,vx:0,vy:0,vz:0,owner:-1,to:-1,safe:0,hold:0,hand:0});G.charge=[0,0];G.last=t;G.pen={s:1,k:k.i,dv:0,aim:0,t:0,c:0,r:1};G.phase='restart';G.timer=75;G.msg='Elfmeter '+NAMES[t]}
function penStep(inp){const e=G.pen,p=G.pl[e.k],t=p.team,d=adir(t),b=G.ball,w=G.pl[(1-t)*6],q=inp[t];e.t++;
 w.vx=0;w.vy=e.s==1?Math.cos(e.t*.07)*.35:0;w.y+=w.vy;w.dx=w.face=-d;w.dy=0;
 if(e.s==1){p.vx=p.vy=0;
  if(human(t)){if(Math.abs(q.x)>.25)e.aim+=(q.x*d*23-e.aim)*.1;if(q.hit)G.charge[t]=1;const c=G.charge[t];if(c&&q.act&&c<36)G.charge[t]=c+1;else if(c||e.t>360){e.c=c?clamp((c-6)/30,0,1):.3;e.s=2}}
  else if(e.t>70){const l=lv(t);e.aim=(rnd()<.5?-1:1)*(12+rnd()*11)+(rnd()-.5)*l.err*.15;e.c=.1+rnd()*.75;e.s=2}
  if(e.s==2)e.t=0;return}
 const dx=b.x-p.x,dy=b.y-p.y,m=hyp(dx,dy)||1,v=Math.min(1.5,.35+e.t*.09);if(m>7){p.dx=dx/m;p.dy=dy/m;p.vx=p.dx*v;p.vy=p.dy*v;p.x+=p.vx;p.y+=p.vy;return}
 // Schuss: Torwart entscheidet sich im selben Moment
 const u=1-t,ix=human(u)?inp[u].x:0,sd=Math.abs(e.aim)<7?0:Math.sign(e.aim),ok=human(u)?.42:[.3,.42,.5][G.mode=='demo'?1:G.level],o=[-1,0,1].filter(x=>x!=sd);
 e.dv=Math.abs(ix)>.3?Math.sign(ix)*d:rnd()<ok?sd:o[rnd()<.75?(o[0]==0?1:0):(o[0]==0?0:1)];e.r=.6+rnd()*.7;e.s=3;e.t=0;G.charge[t]=0;
 const g=d>0?R:L,sv=4.3+e.c*1.1,n=51/sv,z=3+e.c*12+(e.c>.88?rnd()*16:0),ty=e.aim+(rnd()-.5)*(3+e.c*5);G.st[2+t]++;kick(p,g-b.x,MY+ty-b.y,sv,(z-1)/n+.055*n);p.cd=50;b.to=-1}
function penKeeper(p){const e=G.pen,y=MY+e.dv*21-p.y;p.vx=0;p.vy=clamp(y,-e.r,e.r);if(G.ball.owner==p.i)p.vy*=.5;p.dx=p.face=adir(p.team);p.dy=0;if(++e.t>34)G.pen=null}
function aiOwner(p){const b=G.ball,d=adir(p.team),g=d>0?R:L,q=lv(p.team),o=near(1-p.team,p.x+d*8,p.y),od=dist(o,p),gd=Math.abs(g-p.x),k=G.pl[(1-p.team)*6];
 b.hold++;
 if(gd<165&&Math.abs(p.y-MY)<100&&rnd()<q.think*(gd<100?1.8:.7)&&b.hold>12){shoot(p,MY+(k.y>MY?-1:1)*22+(rnd()-.5)*2*q.err,.35+rnd()*.6);return}
 if(gd<150&&Math.abs(p.y-MY)>68&&b.hold>16&&rnd()<q.think*1.8){cross(p,rnd());return}
 if(od<34&&G.dc[p.team]<=G.tick&&G.mode!='demo'&&rnd()<[0,.0025,.004][G.level])dribble(p);
 if(od<32&&b.hold>14&&!(p.dr>0)&&rnd()<q.think*1.6||b.hold>150&&rnd()<.03){pass(p,d*.8,p.y>MY?-.5:.5);return}
 let ty=gd<150?MY+(p.y-MY)*.5:p.y,ax=d,ay=clamp((ty-p.y)/40,-.7,.7);if(od<46){ay+=(p.y>=o.y?1:-1)*.9}if(p.y<T+22)ay=.6;if(p.y>B-22)ay=-.6;run(p,ax,ay,1.33*q.sp)}
function aiStep(p,chaser){const b=G.ball,q=lv(p.team),d=adir(p.team),own=b.owner>=0?G.pl[b.owner]:null;
 if(p.slide>0||p.stun>0||p.air>0)return;
 if(own==p)return aiOwner(p);
 // beim Einwurf bieten sich zwei Mitspieler an, der Gegner hält Abstand
 if(b.hand&&own.team==p.team){const r=on().filter(q=>q.team==p.team&&q.n&&q!=own&&dist(q,b)<dist(p,b)).length,s=own.y<MY?1:-1;if(r<2)return goTo(p,clamp(own.x+d*(r?-32:36),L+20,R-20),own.y+s*(r?46:52),1.1*q.sp)}
 if(b.to==p.i||!b.hand&&p==chaser&&!(own&&own.team==p.team)){const k=own?6:lead(p,b);goTo(p,b.x+b.vx*k,b.y+b.vy*k,1.36*q.sp);if(own&&own.team!=p.team&&own.n&&dist(p,b)<24&&rnd()<q.steal*(p.dx*own.dx+p.dy*own.dy>.35?.22:.7)){p.dx=(b.x-p.x)/(dist(p,b)||1);p.dy=(b.y-p.y)/(dist(p,b)||1);lunge(p)}return}
 const h=HOME[p.n],att=own&&own.team==p.team,gx=d>0?R:L;
 // Ball am Flügel: die Stürmer gehen in den Strafraum
 if((att||b.to>=0&&G.pl[b.to].team==p.team)&&p.n>2&&Math.abs(gx-b.x)<240&&Math.abs(b.y-MY)>55){const s=b.y>MY?1:-1;return goTo(p,gx-d*(p.n==5?46:p.n==3?62:80),MY+s*(p.n==5?-4:p.n==3?-26:22),1.3*q.sp)}
 const sx=320+d*h[0]+(b.x-320)*.62+(att?d*46:0),sy=MY+h[1]*(att?1.15:.8)+(b.y-MY)*.35;goTo(p,clamp(sx,L+30,R-30),clamp(sy,T+14,B-14),1.12*q.sp)}
// freies Zuspiel: Mitspieler mit dem meisten Platz auf dem Weg
function throwOut(p,inp){const gegner=on().filter(q=>q.team!=p.team),opt=on().filter(q=>q.team==p.team&&q.n).map(q=>{const d=dist(p,q)||1,ux=(q.x-p.x)/d,uy=(q.y-p.y)/d;let room=60;for(const g of gegner){const a=clamp((g.x-p.x)*ux+(g.y-p.y)*uy,0,d);room=Math.min(room,hyp(g.x-p.x-ux*a,g.y-p.y-uy*a))}return{q,s:room-d*.06+(inp&&(inp.x||inp.y)?(ux*inp.x+uy*inp.y)*60:0)}}).sort((a,b)=>b.s-a.s)[0].q;passTo(p,opt,dist(p,opt)>110?1.7:.6)}
function keeper(p,inp){const b=G.ball,d=adir(p.team),g=d>0?L:R,sp=lv(p.team).gk,look=()=>{p.dx=p.face=d;p.dy=0};
 if(b.owner==p.i){p.vx*=.7;p.vy*=.7;look();b.hold++;if(inp?.hit&&b.hold>12||b.hold>(inp?130:70))throwOut(p,inp);return}
 const inc=(b.x-g)*d,dy=b.y-MY,free=b.owner<0,near0=inc<46&&Math.abs(dy)<48;
 // liegt der Ball frei im Fünfer, holt er ihn, sonst bleibt er auf der Linie zwischen Ball und Tor
 if(free&&near0&&hyp(b.vx,b.vy)<2)return goTo(p,b.x,b.y,1.4);
 const shot=free&&b.vx*d<-1.2,tm=shot?(inc-9)/-(b.vx*d):0,ty=shot&&tm<70?dy+b.vy*tm*.9:dy*clamp(1-inc/420,.25,.75);
 goTo(p,g+d*(!free&&inc<110?14:9),MY+clamp(ty,-GH+2,GH-2),shot?sp:sp*.8);look()}

// Nach dem Tor: Torschütze läuft zur Eckfahne, die anderen hinterher, der Gegner trottet zurück
function celebrate(){const s=G.star>=0?G.pl[G.star]:null,gx=adir(G.scorer)>0?R:L,d=adir(G.scorer);for(const p of on()){if(G.dom&&s&&p!=s&&p.n&&p.team==G.scorer&&G.timer==98-(p.n-(p.n>s.n?1:0))*8&&dist(p,s)<90){p.stun=46;p.ak=0;sfx.plumps(3)}if(p.stun>0){p.vx*=.8;p.vy*=.8;continue}
  if(p.team!=G.scorer){const[x,y]=spot(p);goTo(p,p.x+(x-p.x)*.5,p.y+(y-p.y)*.5,.42)}else if(p==s){if(G.timer>112)goTo(p,gx-d*46,MY+74,1.3);else{p.vx*=.86;p.vy*=.86}}
  else if(!p.n||!s){p.vx*=.85;p.vy*=.85}else{const a=p.n*1.25;goTo(p,s.x-d*(22+p.n*3)+Math.cos(a)*8,s.y-14+Math.sin(a)*22,1.22)}}}
// Stand vor dem Rechenschritt merken, damit das Bild dazwischen weich gleitet
const snap=()=>{for(const p of[...G.pl,G.ball]){p.ox=p.x;p.oy=p.y;p.oz=p.z}};
function step(inp){
 const b=G.ball;G.tick++;--G.sayT;if(G.later&&G.tick>=G.later[2]){const l=G.later;G.later=null;say(l[0],l[1])}
 G.cam+=(clamp(b.x-VW/2+b.vx*14,0,W-VW)-G.cam)*.07;G.camy+=((G.mode=='demo'?0:clamp(b.y-VH/2,0,H-VH))-G.camy)*.07;
 if(G.phase=='over'){G.timer--;if(G.timer==0){if(G.mode=='demo')start('demo');else reel()}return}
 if(G.phase=='goal'){celebrate();for(const p of on()){p.x=clamp(p.x+p.vx,L-10,R+10);p.y=clamp(p.y+p.vy,T-6,B+8);p.slide=0;p.stun--;p.air--}b.x+=b.vx*=.8;b.y+=b.vy*=.8;b.z=Math.max(0,b.z*.93-.12);if(--G.timer<=0)kickoff(1-G.scorer);return}
 if(G.phase=='card'){const f=G.foul,p=G.pl[f.p];// Rot: z 0 schimpft mit dem Schiedsrichter, 1 stapft Richtung Bank, 2 sitzt auf der Bank (Bild in grafik.js)
  if(f.card==2){f.z=G.timer>230?0:G.timer>170?1:2;if(f.z==1){const x=(p.team?380:260)-p.x,y=56-p.y,d=hyp(x,y)||1,v=Math.min(1.2,d/8);p.dx=x/d;p.dy=y/d;p.x+=p.vx=p.dx*v;p.y+=p.vy=p.dy*v}else p.vx=p.vy=0}if(--G.timer<=0){p.vx=p.vy=0;afterFoul()}return}
 if(G.phase=='half'){if(--G.timer<=0){G.half=2;G.time=0;kickoff(1);sfx.whistle(1)}return}
 if(G.phase=='restart'){for(const p of on())p.vx=p.vy=0;for(const t of[0,1])if(human(t)&&b.owner==G.sel[t]&&(inp[t].x||inp[t].y))run(G.pl[b.owner],inp[t].x,inp[t].y,0);if(--G.timer<=0){G.phase='play';G.msg=''}return}
 if(G.pen&&G.pen.s<3){penStep(inp);return}
 G.time++;if(b.owner>=0)G.st[G.pl[b.owner].team]++;if(G.mode!='demo'&&G.tick>G.nc&&G.sayT<=0&&!G.later&&b.owner>=0){const t=G.pl[b.owner].team;if((b.x-320)*adir(t)>15){G.nc=G.tick+1700+rnd()*700;sfx.chant(t)}}if(G.fl>0&&--G.fl==0)G.msg='';
 if(G.time>=G.len){sfx.whistle(G.half+1);G.phase=G.half==1?'half':'over';G.timer=G.half==1?170:200;const[a,z]=G.score;G.msg=G.half==1?'Halbzeit! Seitenwechsel.':a==z?'Abpfiff: Unentschieden':NAMES[a>z?0:1]+(TM(a>z?0:1).pl?' gewinnen!':' gewinnt!');G.charge=[0,0];return}
 // Spielerwahl
 for(const t of[0,1]){const cur=G.pl[G.sel[t]],own=b.owner>=0?G.pl[b.owner]:null;if(own&&own.team==t)continue;if(!own&&b.to>=0&&G.pl[b.to].team==t&&hyp(b.vx,b.vy)>1)continue;
  const free=p=>p.stun<=0&&p.slide<=0,n=on().filter(p=>p.team==t&&p.n&&free(p)).sort((a,z)=>hyp(a.x-b.x-b.vx*6,a.y-b.y-b.vy*6)-hyp(z.x-b.x-b.vx*6,z.y-b.y-b.vy*6))[0];
  if(n&&n!=cur&&(!free(cur)||cur.out||dist(n,b)+4<dist(cur,b)))G.sel[t]=n.i}
 if(b.owner>=0&&G.pl[b.owner].dr>0)outwit(G.pl[b.owner]);
 for(const p of on()){p.cd--;p.slide--;p.stun--;p.air--;p.want--;p.bt--;p.dr=b.owner==p.i?p.dr-1:0;if(p.stun>0&&p.ak==4)taumel(p);else if(p.stun>0){p.vx*=.85;p.vy*=.85}else if(p.slide>0){p.vx*=.96;p.vy*=.96}
  if(b.hand&&b.owner==p.i)wurfStep(p,human(p.team)?inp[p.team]:null);else if(!p.n&&G.pen&&p.team!=G.pl[G.pen.k].team)penKeeper(p);else if(!p.n){if(p.stun<=0)keeper(p,human(p.team)?inp[p.team]:null)}else if(human(p.team)&&G.sel[p.team]==p.i&&G.phase!='card')humanStep(p.team,inp[p.team]);else aiStep(p,human(p.team)?null:near(p.team,b.x,b.y))}
 for(const p of on()){for(const q of on())if(q.i>p.i&&q.team==p.team){const d=dist(p,q)||1;if(d<12){const k=(12-d)/d*.25;p.x-=(q.x-p.x)*k;q.x+=(q.x-p.x)*k;p.y-=(q.y-p.y)*k;q.y+=(q.y-p.y)*k}}
  p.x=clamp(p.x+p.vx,L-12,R+12);p.y=clamp(p.y+p.vy,T-8,B+8)}
 const kp=b.owner>=0&&(b.hand||!G.pl[b.owner].n)?G.pl[b.owner]:null;if(kp)for(const q of on())if(q.team!=kp.team&&q.n){const d=dist(q,kp)||1;if(d<58){q.x+=(q.x-kp.x)/d*Math.min(2,58-d);q.y=clamp(q.y+(q.y-kp.y)/d*Math.min(2,58-d),T,B)}}
 // Ball
 if(b.hand&&b.owner>=0){const o=G.pl[b.owner];b.x=o.x;b.y=o.y;b.z=21;b.vx=b.vy=b.vz=0;return}
 if(b.owner>=0){const o=G.pl[b.owner],r=o.n?7+Math.sin(G.tick*.35)*1.5*Math.min(1,hyp(o.vx,o.vy)):5;b.x+=(o.x+o.dx*r-b.x)*.5;b.y+=(o.y+o.dy*r*.8-b.y)*.5;b.z=o.n?0:6;b.vx=o.vx;b.vy=o.vy;b.safe--;
  if(o.n&&b.safe<=0)for(const p of on())if(p.team!=o.team&&p.n&&p.slide>0&&!p.fc&&dist(p,o)<10){p.fc=1;const behind=p.dx*o.dx+p.dy*o.dy>.35;if(rnd()<(behind?.22+p.hard*.5:.02+p.hard*.24)){foul(p,o,behind);return}}
  if(o.n&&b.safe<=0)for(const p of on()){if(p.team==o.team||p.stun>0||!p.n&&b.owner<0)continue;const d=dist(p,b);if(d<(p.slide>0?11:8)&&rnd()<(p.slide>0?.42+p.hard*.4:!p.n?.2:human(p.team)?.07:lv(p.team).steal)*(o.dr>0?p.slide>0?.5:.15:1)){o.ak=o.dr=0;o.stun=p.slide>0?24+p.hard*30|0:16;o.cd=30;p.slide=0;give(p);b.safe=22;sfx.steal();break}}
 }else{
  b.x+=b.vx;b.y+=b.vy;b.z+=b.vz;b.vz-=.11;if(b.z<=0){b.z=0;b.vz=b.vz<-.6?-b.vz*.5:0;const f=.984;b.vx*=f;b.vy*=f}
  if(b.z>7&&b.z<29&&b.vz<1.2)for(const p of on()){if(!p.n||p.stun>0||p.slide>0||p.air>0||p.cd>0)continue;const me=human(p.team)&&G.sel[p.team]==p.i;if(dist(p,b)>(me?17:13))continue;
   if(me?p.want>0&&(b.z<24):!human(p.team)&&rnd()<(lv(p.team).head||0)*(b.to==p.i?2.2:1)){airKick(p,me?inp[p.team]:null);return}}
  let got=null,gd=99;for(const p of on()){if(p.cd>0&&p.slide<=0||p.stun>0||p.want>0&&b.z>7)continue;const d=dist(p,b),rr=p.n?8.5:11.5;if(d<rr&&b.z<(p.n?13:GZ)&&d<gd){gd=d;got=p}}
  if(got){const v=hyp(b.vx,b.vy);if(!got.n&&v>4.6&&gd>7&&rnd()<.35){b.vx*=-.15;b.vy=(b.y>=MY?1:-1)*3.4;b.vz=1;got.cd=20;G.last=got.team;b.to=-1;G.st[4+got.team]++;sfx.save()}else if(got.n&&v>4.3&&got.team!=G.last){b.vx*=.4;b.vy=b.vy*.4+(rnd()-.5)*2;G.last=got.team;got.cd=14;b.to=-1;sfx.steal();if(v>4.7&&rnd()<.3)dizzy(got,40,0)}else{if(!got.n&&v>2.5){if(got.team!=G.last)G.st[4+got.team]++;sfx.save()}give(got);b.safe=12}}
 }
 // Linien
 const o=b.owner>=0?G.pl[b.owner]:null;if(o&&!o.n)return;
 const s=b.x<L?0:b.x>R?1:-1;
 if(s>=0){const dy=Math.abs(b.y-MY),att=adir(0)==(s?1:-1)?0:1;
  if(!o&&Math.abs(dy-GH)<2.5&&b.z<GZ+2){b.vx*=-.6;b.x=s?R-2:L+2;b.to=-1;sfx.post();return}
  if(dy<GH&&b.z<GZ){G.score[att]++;G.scorer=att;G.star=G.lk>=0&&G.pl[G.lk].team==att&&!G.pl[G.lk].out?G.lk:-1;G.phase='goal';G.timer=230;G.dom=G.star>=0&&rnd()<.28;G.nc=Math.max(G.nc,G.tick+800);G.msg='Tor für '+art(att)+'!';b.owner=-1;G.charge=[0,0];sfx.goal();sfx.cheer(att);say('tor',att);const[x,y]=G.score;const lead=G.score[att]-G.score[1-att];if(lead==2||lead==4)G.later=['trouble',1-att,G.tick+(275*SPEED[G.sp]|0)];return}
  const y=b.y>MY?1:-1,def=1-att;sfx.whistle(1);
  if(G.last==def){const x=s?R-6:L+6,yy=y>0?B-6:T+6;restart('Ecke '+NAMES[att],near(att,x,yy),x,yy)}
  else{restart('Abstoß '+NAMES[def],G.pl[def*6],s?R-24:L+24,MY+y*18)}return}
 if(b.y<T||b.y>B){const t=1-G.last,x=clamp(b.x,L+8,R-8),y=b.y<T?T+5:B-5;sfx.whistle(1);einwurf(t,x,y)}
}

/* ---------- Eingabe ---------- */
const key={},hit={};const USED=/^(Arrow|Space|Enter|Key[WASD])/;
const overBtn=e=>e.target.closest?.('button');
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(rep){if(e.repeat||overBtn(e))return;if(/^(Space|Enter|ArrowRight)$/.test(e.code)){e.preventDefault();nextScene()}else if(/^(KeyP|Escape)$/.test(e.code))endReel();return}if(!e.repeat&&(e.code=='KeyP'||e.code=='Escape')&&G.mode!='demo'&&G.phase!='over'&&!(menuOpen&&G.mode=='net'&&!net.r)){showMenu(!menuOpen);return}
 if(menuOpen||overBtn(e)&&/Space|Enter/.test(e.code)||!USED.test(e.code))return;e.preventDefault();if(!e.repeat)hit[e.code]=1;key[e.code]=1});
addEventListener('keyup',e=>{key[e.code]=0});
addEventListener('blur',()=>{for(const k in key)key[k]=0;if(!menuOpen&&G.mode!='demo'&&G.phase!='over')showMenu(true)});
const pads=[0,1].map(()=>({x:0,y:0,act:0,hit:0}));
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');
addEventListener('pointerdown',e=>{if(e.pointerType=='touch'&&!document.body.classList.contains('touch')){document.body.classList.add('touch');buildPads()}},true);
function buildPads(){const two=G.mode=='two',own=G.mode=='net'?net.me:0;$('pad').innerHTML=(two?[[0,0,30,30,20],[1,70,30,50,20]]:[[0,0,50,55,45]]).map(([t,a,w,q,z])=>`<div class="zone" data-t="${t}" data-k="s" style="left:${a}%;width:${w}%;top:0;bottom:0"><div class="knob"><i></i></div></div><div class="zone t${two?t:own}" data-t="${t}" data-k="b" style="left:${q}%;width:${z}%;top:0;bottom:0"><div class="act"></div></div>`).join('');
 for(const p of pads)p.x=p.y=p.act=p.hit=0;
 for(const z of $('pad').children){const p=pads[z.dataset.t],st=z.dataset.k=='s',k=z.firstElementChild;let id=null,sx,sy;
  z.onpointerdown=e=>{if(id!=null)return;e.preventDefault();id=e.pointerId;if(st)z.classList.add('on');try{z.setPointerCapture(id)}catch{}const b=z.getBoundingClientRect();if(st){sx=e.clientX;sy=e.clientY;k.style.left=sx-b.left+'px';k.style.top=sy-b.top+'px'}else{p.act=p.hit=1;z.classList.add('on')}};
  z.onpointermove=e=>{if(!st||e.pointerId!=id)return;let x=e.clientX-sx,y=e.clientY-sy,d=hyp(x,y);
   // Der Kreis folgt dem Finger, damit Richtungswechsel nur einen kurzen Wisch brauchen
   if(d>44){const f=1-44/d,b=z.getBoundingClientRect();sx+=x*f;sy+=y*f;x-=x*f;y-=y*f;d=44;k.style.left=sx-b.left+'px';k.style.top=sy-b.top+'px'}const m=Math.min(d,42)/(d||1);p.x=d>9?x/d:0;p.y=d>9?y/d:0;k.firstElementChild.style.transform=`translate(${x*m}px,${y*m}px)`};
  z.onpointerup=z.onpointercancel=e=>{if(e.pointerId!=id)return;id=null;if(st){z.classList.remove('on');p.x=p.y=0;k.style.left=k.style.top=k.firstElementChild.style.transform=''}else{p.act=0;z.classList.remove('on')}}}}
function read(){const k=(...a)=>a.some(q=>key[q])?1:0,h=(...a)=>a.some(q=>hit[q])?1:0,mk=(x,y,act,ht,p)=>{x+=p.x;y+=p.y;const d=Math.max(1,hyp(x,y)),o={x:x/d,y:y/d,act:act||p.act,hit:ht||p.hit};p.hit=0;return o};
 const r=G.mode=='two'?[mk(k('KeyD')-k('KeyA'),k('KeyS')-k('KeyW'),k('Space'),h('Space'),pads[0]),mk(k('ArrowRight')-k('ArrowLeft'),k('ArrowDown')-k('ArrowUp'),k('Enter'),h('Enter'),pads[1])]
 :[mk(k('ArrowRight','KeyD')-k('ArrowLeft','KeyA'),k('ArrowDown','KeyS')-k('ArrowUp','KeyW'),k('Space','Enter'),h('Space','Enter'),pads[0]),{x:0,y:0,act:0,hit:0}];
 for(const q in hit)delete hit[q];return r}

/* ---------- Zwei Geräte ----------
   Das erste Gerät rechnet das Spiel und schickt rund 30-mal pro Sekunde den Stand,
   das zweite schickt nur seine Eingaben und zeigt den Stand geglättet an. */
const net={room:null,r:null,me:0,code:'',peer:null,hits:0,rh:0,seen:0,evn:0,sayN:0,sent:0,wait:'',tg:null};
const num=(v,a,b)=>clamp(+v||0,a,b),r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
const pack=()=>({s:[G.tick,PH.indexOf(G.phase),G.half,G.time,G.len,G.score[0],G.score[1],G.sel[0],G.sel[1],r1(G.charge[1]),G.scorer,G.tm[0],G.tm[1],paused?1:0,r1(G.charge[0]),G.sp,G.star,...G.st,G.sd],b:[r1(G.ball.x),r1(G.ball.y),r1(G.ball.z),r2(G.ball.vx),r2(G.ball.vy),G.ball.owner,G.ball.hand],
 p:G.pl.map(p=>[r1(p.x),r1(p.y),r2(p.vx),r2(p.vy),r1(p.dx),r1(p.dy),p.face,Math.max(0,p.slide),Math.max(0,p.stun),p.out,Math.max(0,p.air),p.ak,Math.max(0,p.dr),Math.max(0,p.bt)]),m:G.msg,y:[G.sayN,G.say],e:evs,f:G.phase=='card'?[G.foul.p,G.foul.card,G.foul.z]:0,x:G.pen?[G.pen.s,G.pen.k,G.pen.dv,r1(G.pen.aim),G.pen.t]:0});
const penOf=x=>Array.isArray(x)?{s:num(x[0],1,3)|0,k:num(x[1],0,11)|0,dv:num(x[2],-1,1)|0,aim:num(x[3],-40,40),t:num(x[4],0,999)}:null;
const PH=['restart','play','goal','card','half','over'];
function unpack(d){if(!Array.isArray(d?.s)||!Array.isArray(d.p)||!Array.isArray(d.b))return;const s=d.s,fst=G.mode!='net';if(fst)G=fresh('net');G.tick=num(s[0],0,1e9);G.phase=PH[num(s[1],0,5)|0];G.half=num(s[2],1,2);G.time=num(s[3],0,1e6);G.len=num(s[4],60,1e6);G.score=[num(s[5],0,99),num(s[6],0,99)];G.sel=[num(s[7],0,11)|0,num(s[8],0,11)|0];G.charge=[num(s[14],0,36),num(s[9],0,36)];G.scorer=num(s[10],0,1)|0;G.tm=[num(s[11],0,7)|0,num(s[12],0,7)|0];net.hp=!!s[13];G.sp=num(s[15],0,2)|0;G.star=num(s[16],-1,11)|0;G.st=[17,18,19,20,21,22,23,24].map(i=>num(s[i],0,1e6));G.sd=num(s[25],0,997)|0;
 G.msg=String(d.m||'').slice(0,60);const b=G.ball,q=d.b;b.owner=num(q[5],-1,11)|0;b.hand=q[6]?1:0;b.vx=num(q[3],-9,9);b.vy=num(q[4],-9,9);b.z=num(q[2],0,200);b.tx=num(q[0],0,W);b.ty=num(q[1],0,H);if(fst||hyp(b.tx-b.x,b.ty-b.y)>50){b.x=b.tx;b.y=b.ty}
 G.pl.forEach((p,i)=>{const a=d.p[i]||[];p.tx=num(a[0],-999,W);p.ty=num(a[1],-999,H);p.vx=num(a[2],-5,5);p.vy=num(a[3],-5,5);p.dx=num(a[4],-1,1);p.dy=num(a[5],-1,1);p.face=a[6]<0?-1:1;p.slide=num(a[7],0,99);p.stun=num(a[8],0,999);p.out=a[9]?1:0;p.air=num(a[10],0,30);p.ak=num(a[11],0,4)|0;p.dr=num(a[12],0,99);p.bt=num(a[13],0,999);if(fst||hyp(p.tx-p.x,p.ty-p.y)>40){p.x=p.tx;p.y=p.ty}});
 G.foul=Array.isArray(d.f)?{p:num(d.f[0],0,11)|0,card:num(d.f[1],0,2)|0,z:num(d.f[2],0,2)|0}:null;if(G.phase=='card'&&!G.foul)G.phase='play';G.pen=penOf(d.x);
 if(Array.isArray(d.y)&&d.y[0]!=net.sayN){net.sayN=d.y[0];const q=d.y[1];if(Array.isArray(q)&&Object.hasOwn(LINES,q[0]))speak(q[0],num(q[1],0,1)|0)}
 if(Array.isArray(d.e))for(const e of d.e)if(e?.[0]>net.evn){net.evn=e[0];if(!fst&&Object.hasOwn(SND,e[1]))SND[e[1]](num(e[2],0,9))}
 if(fst){dress();fetchClips();buildPads();showMenu(false);cv.focus({preventScroll:true})}}
function glide(){const b=G.ball,mv=!net.hp&&!net.wait;if(!mv)return;G.tick++;for(const p of [...on(),b]){if(G.phase=='play'){p.tx+=p.vx;p.ty+=p.vy}p.x+=(p.tx-p.x)*.35;p.y+=(p.ty-p.y)*.35}
 G.cam+=(clamp(b.x-VW/2+b.vx*14,0,W-VW)-G.cam)*.07;G.camy+=(clamp(b.y-VH/2,0,H-VH)-G.camy)*.07}
function remote(){const q=net.peer?.presence?.i;if(!Array.isArray(q))return{x:0,y:0,act:0,hit:0};const x=num(q[0],-1,1),y=num(q[1],-1,1),d=Math.max(1,hyp(x,y)),h=+q[3]||0,hit=h>net.rh?1:0;net.rh=h;return{x:x/d,y:y/d,act:q[2]?1:0,hit}}
function peersIn(ch){const o=ch.peers.filter(p=>!p.sameTab&&p.kind=='viewer');
 if(net.me==0){const g=o.find(p=>p.presence.role=='gast'&&p.presence.to==net.host);const nu=g&&!net.peer;net.peer=g||null;if(g)net.seen=Date.now();if(nu&&G.mode!='net'){net.rh=+g.presence.i?.[3]||0;net.room.presence({offen:null});start('net');note('')}}
 else{const h=o.find(p=>p.peer==net.host);net.peer=h||null;if(h){net.seen=Date.now();if(h.presence.g)unpack(h.presence.g)}}}
const note=t=>{$('ms').textContent=t};
async function open(code,host){audio();$('net').disabled=true;try{net.r=await net.room.join('pass-'+code);net.code=code;net.peer=null;net.evn=net.sayN=net.hits=0;net.seen=Date.now();net.me=host?1:0;
  net.host=host||net.room.peers().find(p=>p.sameTab)?.peer;
  net.r.onPeers(peersIn,()=>bye('Die Verbindung wurde getrennt.'));
  if(host){net.r.presence({role:'gast',to:host,i:[0,0,0,0]});note('Verbinde mit dem anderen Gerät …')}else{net.r.presence({role:'wirt'});net.room.presence({offen:code});note('Warte auf das zweite Gerät. Dort den Link öffnen und „Mitspielen“ tippen.')}
  $('leave').hidden=false}catch(e){bye('Verbinden hat nicht geklappt. Bitte noch einmal versuchen.')}$('net').disabled=false}
function bye(t){const r=net.r;net.r=net.peer=null;net.code='';net.wait='';net.hp=false;net.me=0;try{r?.leave()?.catch?.(()=>{});net.room?.presence({offen:null})?.catch?.(()=>{})}catch{}if(G.mode=='net')start('demo');showMenu(true);$('leave').hidden=true;note(t||'')}
function lobby(){const q=net.room.peers().find(p=>!p.sameTab&&p.kind=='viewer'&&/^\d{4}$/.test(p.presence.offen));$('join').hidden=!q||!!net.r;if(q){$('join').textContent='Mitspielen bei Spiel '+q.presence.offen;$('join').onclick=()=>open(q.presence.offen,q.peer)}}
function sync(t,inp){if(!net.r||G.mode!='net'&&net.me==0)return;if(inp?.hit)net.hits++;
 net.wait=!net.peer||Date.now()-Math.max(net.seen,net.peer.updatedAt)>4000?'Warte auf das andere Gerät …':'';
 if(t-net.sent<33)return;net.sent=t;const beat=Date.now()/1000|0;
 (net.me==0?net.r.presence({g:pack(),t:beat,z:paused?1:0}):net.r.presence({i:[r2(inp?.x||0),r2(inp?.y||0),inp?.act?1:0,net.hits],t:beat,z:menuOpen?1:0})).catch(()=>{})}
window.claude?.use?.('room').then(r=>{if(!r){net.off=1;return}net.room=r;r.onPeers(lobby,()=>{net.off=1;$('join').hidden=true;if(net.r)bye('Die Verbindung wurde getrennt.')})}).catch(()=>{});

/* ---------- Beste Szenen ----------
   Während des Spiels werden die letzten Sekunden mitgeschnitten. Nach Toren, Roten Karten,
   Fallrückziehern, Pfostentreffern und Paraden bleibt der Ausschnitt als Szene erhalten. */
const rec={G:null,n:0,t:0,buf:[],clips:[],ph:'',msg:'',air:null};
const line=(k,t)=>k+':'+t;
function cutClip(c){c.f=rec.buf.filter(f=>f.n>=c.at-(c.k=='red'?130:200)&&f.n<=c.at+(c.k=='red'?110:55));
 // nicht mit dem Ende der vorigen Szene anfangen, Wartezeit vor Anstoß und Freistoß kürzen
 let a=0;c.f.forEach((f,i)=>{if(f.n<c.at-4&&f.s[1]>1)a=i+1});while(a+8<c.f.length&&c.f[a].s[1]==0&&c.f[a+8].s[1]==0)a++;c.f=c.f.slice(a)}
function scene(k,prio,title,say=''){rec.clips.push({k,prio,title,say,at:rec.n,min:Math.min(90,(G.half-1)*45+Math.min(45,G.time/G.len*45|0)),sc:[...G.score],f:null})}
function record(){if(G.mode=='demo')return;
 if(rec.G!==G||G.half==1&&G.time<rec.t){Object.assign(rec,{G,n:0,buf:[],clips:[],ph:G.phase,msg:'',air:null});heard=[]}
 rec.t=G.half==1?G.time:0;const n=++rec.n;
 if(n%3==0){const d=pack();rec.buf.push({n,s:d.s,b:d.b,p:d.p,m:d.m,f:d.f,x:d.x,q:heard});heard=[];if(rec.buf.length>130)rec.buf.shift()}
 const live=G.phase=='play'||G.phase=='goal';
 if(G.msg!=rec.msg){rec.msg=G.msg;if(G.msg=='Fallrückzieher!'){rec.air=['Fallrückzieher',n];scene('bike',3,'Fallrückzieher')}else if(G.msg=='Kopfball!')rec.air=['Kopfballtor',n]}
 if(live)for(const h of heard)if(h[0]=='post')scene('post',2,'Pfostentreffer');else if(h[0]=='save'&&hyp(G.ball.vx,G.ball.vy)>2&&!rec.clips.some(c=>c.k=='save'&&n-c.at<200))scene('save',1,'Parade');else if((h[0]=='wirr'&&h[1]==1||h[0]=='plumps'&&h[1]==2)&&!rec.clips.some(c=>c.k=='trick'&&n-c.at<400))scene('trick',2.5,h[0]=='plumps'?'Knoten in den Beinen':'Super-Dribbling');
 if(G.phase!=rec.ph){rec.ph=G.phase;
  if(G.phase=='goal'){const t=G.scorer,l=G.score[t]-G.score[1-t];rec.clips=rec.clips.filter(c=>c.k=='goal'||c.k=='red'||n-c.at>150);
   const a=rec.air&&n-rec.air[1]<90?rec.air[0]=='Kopfballtor'?'Kopfballtor für ':'Fallrückzieher-Tor für ':'Tor für ';scene('goal',a=='Tor für '?4:5,a+art(t),l>1?line('trouble',1-t):line('tor',t))}
  if(G.phase=='card'&&G.foul?.card==2)scene('red',4.5,'Rote Karte für '+art(G.pl[G.foul.p].team),line('shower',0))}
 for(const c of rec.clips)if(!c.f&&(n>=c.at+(c.k=='red'?110:55)||G.phase=='over'&&G.timer<140))cutClip(c)}
function bestOf(){for(const c of rec.clips)if(!c.f)cutClip(c);const l=rec.clips.filter(c=>c.f.length>10).sort((a,b)=>b.prio-a.prio||b.at-a.at).slice(0,6).sort((a,b)=>a.at-b.at);
 // jeder Spruch nur einmal, die Dusche bei jeder Roten Karte
 const used=new Set;const out=l.map(c=>{let say=c.say;if(c.k!='red'&&used.has(say))say=c.k=='goal'?line('tor',0):'';used.add(say);return{...c,say}});
 const[a,b]=G.score;if(a!=b&&!out.some(c=>c.say)){const win=a>b?0:1,c=out.filter(c=>c.k=='goal'&&c.title.endsWith(art(win))).pop();if(c)c.say=line('trouble',1-win)}
 return out}
function reel(){const l=rec.G===G?bestOf():[];if(!l.length){showMenu(true);return}
 if(menuOpen)showMenu(false);rep={l,i:-1,sp:G.sp,g:{...fresh('replay'),tm:[...G.tm]}};document.body.classList.add('reel');$('reel').hidden=false;nextScene()}
function nextScene(){if(!rep)return;cutNow=1;if(++rep.i>=rep.l.length)return endReel();const c=rep.c=rep.l[rep.i];rep.pos=c.f[0].n;rep.k=0;rep.said=0;
 $('cap').textContent=`Beste Szenen ${rep.i+1} von ${rep.l.length}: ${c.min}. Minute, ${c.title}`;show(0,0);const b=rep.g.ball;rep.g.cam=clamp(b.x-VW/2,0,W-VW);rep.g.camy=clamp(b.y-VH/2,0,H-VH)}
function endReel(menu=true){rep=null;heard=[];document.body.classList.remove('reel');$('reel').hidden=true;hush();if(menu)showMenu(true)}
// Bild zwischen zwei Aufnahmen k und k+1
function show(k,u){const g=rep.g,A=rep.c.f[k],B=rep.c.f[k+1]||A,mix=(a,b)=>Math.abs(a-b)>40?a:a+(b-a)*u,b=g.ball;
 g.tick=mix(A.s[0],B.s[0]);g.phase=PH[A.s[1]];g.half=A.s[2];g.time=A.s[3];g.len=A.s[4];g.score=[A.s[5],A.s[6]];g.star=A.s[16]??-1;g.scorer=A.s[10];g.sd=A.s[25];g.st=A.s.slice(17,25);g.msg=A.m;g.foul=A.f?{p:A.f[0],card:A.f[1],z:A.f[2]}:null;
 b.x=mix(A.b[0],B.b[0]);b.y=mix(A.b[1],B.b[1]);b.z=mix(A.b[2],B.b[2]);b.vx=A.b[3];b.vy=A.b[4];b.owner=A.b[5];b.hand=A.b[6];g.pen=penOf(A.x);
 g.pl.forEach((p,i)=>{const a=A.p[i],z=B.p[i];p.x=mix(a[0],z[0]);p.y=mix(a[1],z[1]);p.vx=a[2];p.vy=a[3];p.dx=a[4];p.dy=a[5];p.face=a[6];p.slide=a[7];p.stun=a[8];p.out=a[9];p.air=a[10]>z[10]?mix(a[10],z[10]):a[10];p.ak=a[11];p.dr=a[12];p.bt=a[13]})}
function playReel(dt){const c=rep.c,f=c.f,rel=rep.pos-c.at,slow=rep.slow=c.k=='red'?1:rel>-32&&rel<6?.36:1;rep.pos+=dt*.06*slow*SPEED[rep.sp];
 while(rep.k<f.length-1&&f[rep.k+1].n<=rep.pos){rep.k++;for(const h of f[rep.k].q)SND[h[0]](h[1])}
 if(rel>=0&&!rep.said){rep.said=1;if(c.say)speak(...(([k,t])=>[k,+t])(c.say.split(':')));rep.stay=c.say?3000:900}
 if(rep.k>=f.length-1){show(f.length-1,0);rep.stay-=dt;if(!(rep.stay>0))nextScene()}else show(rep.k,clamp((rep.pos-f[rep.k].n)/(f[rep.k+1].n-f[rep.k].n),0,1));
 if(!rep)return;const b=rep.g.ball,g=rep.g;g.cam+=(clamp(b.x-VW/2,0,W-VW)-g.cam)*.1;g.camy+=(clamp(b.y-VH/2,0,H-VH)-g.camy)*.1}
$('reel').onclick=nextScene;$('skip').onclick=e=>{e.stopPropagation();endReel()};$('scenes').onclick=()=>{audio();reel()};

/* ---------- Menü ---------- */
function showMenu(on){menuOpen=on;$('menu').hidden=!on;document.body.classList.toggle('play',!on);for(const k in key)key[k]=0;for(const p of pads)p.x=p.y=p.act=p.hit=0;
 const live=G&&G.mode!='demo',run=live&&G.phase!='over',nt=live&&G.mode=='net';paused=on&&run;$('resume').hidden=!run;$('row1').hidden=!!nt;$('scenes').hidden=!(live&&!run&&rec.G===G&&rec.clips.length);$('again').hidden=!(nt&&!run&&net.me==0);$('leave').hidden=!net.r;
 $('mt').textContent=run?'Pause':live?G.msg:'Wer spielt gegen wen?';note(run?(nt?'':'Oder ein neues Spiel beginnen:'):live?`Endstand ${G.score[0]} : ${G.score[1]}. Noch ein Spiel?`:'');
 if(on&&document.fullscreenElement&&document.body.classList.contains('touch'))document.exitFullscreen().catch(()=>{});
 if(on)hush();
 if(!on){if(G.mode!='demo')buildPads();if(document.body.classList.contains('touch'))$('stage').requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});cv.focus({preventScroll:true})}}
function save(){try{localStorage.traumpass=JSON.stringify(opt)}catch{}}
const SEG=[['lv','level'],['ln','len'],['sp','speed'],['md','mood'],['gq','gfx'],['zm','zoom'],['mk','mini']];
const shirtSVG=k=>`<svg viewBox="0 0 64 60" aria-hidden="true"><path d="M22 4 5 13l5 14 8-3v32h28V24l8 3 5-14L42 4c-4 6-16 6-20 0z" fill="${k.J}"/><path d="${{keil:'M18 56 32 28l14 28z',ringe:'M18 24h28v4H18zm0 8h28v4H18z',zacken:'M18 34l5-6 5 6 4-6 5 6 5-6 4 6v5l-4-6-5 6-5-6-4 6-5-6-5 6z',karo:'M18 26h7v7h-7zm14 0h7v7h-7zm-7 7h7v7h-7zm14 0h7v7h-7zm-21 7h7v7h-7zm14 0h7v7h-7zm-7 7h7v9h-7zm14 0h7v9h-7z',seite:'M18 24h5v32h-5zm23 0h5v32h-5z',punkte:'M20 50h4v4h-4zm8 0h4v4h-4zm8 0h4v4h-4zm-12-7h3v3h-3zm8 0h3v3h-3zm8 0h3v3h-3zm-12-6h2v2h-2zm8 0h2v2h-2z',verlauf:'M18 44h28v12H18z'}[k.m]}" fill="${k.A}"/></svg>`;
function marks(){opt.speed=num(opt.speed,0,2)|0;opt.mood=num(opt.mood,0,2)|0;opt.gfx=num(opt.gfx,0,2)|0;opt.zoom=num(opt.zoom,0,1)|0;opt.mini=num(opt.mini,0,1)|0;opt.a=num(opt.a,0,7)|0;opt.b=num(opt.b,0,7)|0;if(opt.a==opt.b)opt.b=(opt.a+1)%8;
 for(const[id,k]of SEG)for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',+b.dataset.v==opt[k]);$('snd').textContent=opt.sound?'Ton an':'Ton aus';$('snd').setAttribute('aria-pressed',opt.sound);$('fan').textContent=opt.fans?'Fangesang an':'Fangesang aus';$('fan').setAttribute('aria-pressed',opt.fans);$('voc').hidden=!VOICES;$('voc').textContent=opt.voice?'Sprecher an':'Sprecher aus';$('voc').setAttribute('aria-pressed',opt.voice);
  $('ta').value=opt.a;$('tb').value=opt.b;const a=TEAMS[opt.a],b=clash(a,TEAMS[opt.b]);$('ka').innerHTML=shirtSVG(a);$('kb').innerHTML=shirtSVG(b)}
for(const[i,k]of[['ta','a'],['tb','b']]){$(i).innerHTML=TEAMS.map((t,n)=>`<option value="${n}">${t.n}</option>`).join('');$(i).onchange=()=>{const o=k=='a'?'b':'a',old=opt[k];opt[k]=+$(i).value;if(opt[k]==opt[o])opt[o]=old;save();marks();if(G.mode=='demo')start('demo')}}
for(const[id,k]of SEG)$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const was=opt[k];opt[k]=+b.dataset.v;audio();save();marks();if(k=='gfx'&&was!=opt[k])loadView()});
const solo=m=>{if(net.r)bye();start(m)};$('one').onclick=()=>solo('one');$('two').onclick=()=>solo('two');$('leave').onclick=()=>bye();$('again').onclick=()=>start('net');$('pause').onclick=()=>{if(G.phase!='over')showMenu(true)};
$('net').onclick=()=>{if(net.r)return;if(!net.room){note(net.off||!window.claude?.use?'Die Verbindung klappt in diesem Browser leider nicht.':'Die Verbindung wird noch aufgebaut. Bitte gleich noch einmal tippen.');return}open(String(1000+rnd()*9000|0))};
$('fan').onclick=()=>{opt.fans=!opt.fans;save();marks();audio()};$('voc').onclick=()=>{opt.voice=!opt.voice;save();marks();if(!opt.voice)hush()};$('resume').onclick=()=>{audio();showMenu(false)};
$('tst').onclick=()=>{if(!menuOpen)showMenu(true);soundTest()};
$('snd').onclick=e=>{opt.sound=!opt.sound;if(!opt.sound)quiet?.pause();audio();save();marks();if(!menuOpen)cv.focus({preventScroll:true})};
// Vollbild: Wo der Browser es nicht anbietet (iPhone), verschwindet die Taste, und die Hilfe erklärt es
const FS=$('stage').requestFullscreen||$('stage').webkitRequestFullscreen,fsOn=()=>document.fullscreenElement||document.webkitFullscreenElement,fsOk=!!FS&&(document.fullscreenEnabled??document.webkitFullscreenEnabled)!==false;
if(!fsOk){$('full').hidden=true;$('fsh').hidden=!/iPhone|iPod/.test(navigator.userAgent)}
$('full').onclick=async()=>{try{await(fsOn()?(document.exitFullscreen||document.webkitExitFullscreen).call(document):FS.call($('stage')))}catch{note('Vollbild ist hier gesperrt. Das Spiel nutzt schon die ganze verfügbare Fläche.')}};
for(const e of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,()=>{$('full').textContent=fsOn()?'Vollbild beenden':'Vollbild'});
$('how').onclick=()=>$('help').showModal();$('hx').onclick=()=>$('help').close();$('help').onclick=e=>{if(e.target==$('help'))$('help').close()};

/* ---------- Anzeige ---------- */
// Torschützen und Spielstatistik, auf beiden Geräten aus dem Spielstand abgeleitet
let goals=[],gG=null,gN=0;
function track(){if(rep)return;const n=G.score[0]+G.score[1];if(gG!==G||n<gN){gG=G;gN=n;goals=n?goals.slice(0,n):[]}if(n>gN){gN=n;const p=G.star;goals.push({t:G.scorer,n:p>=0?SPIELER[p]:'Eigentor',m:minute()})}}
const minute=()=>Math.min(90,(G.half-1)*45+Math.min(45,G.time/G.len*45|0)+1);
let sk='';
function stats(){const show=!rep&&G.mode!='demo'&&(G.phase=='half'||G.phase=='over'),el=$('stat');el.hidden=!show||menuOpen;const box=$('statm');box.hidden=!(show&&menuOpen);if(!show)return;const k=G.st.join()+G.score+menuOpen;if(k==sk)return;sk=k;const s=G.st,q=s[0]+s[1]||1,pc=Math.round(s[0]/q*100),rows=[['Ballbesitz',pc,100-pc,' %'],['Schüsse',s[2],s[3],''],['Paraden',s[4],s[5],''],['Fouls',s[6],s[7],'']];
 const goal=t=>goals.filter(g=>g.t==t).map(g=>g.n+' '+g.m+'.').join(', ');const h=`<div class="tore"><span>${goal(0)}</span><span>${goal(1)}</span></div>`+rows.map(([n,a,b,u])=>`<div class="zeile"><b>${a}${u}</b><span>${n}</span><b>${b}${u}</b><div class="bal"><i style="width:${a+b?a/(a+b)*100:50}%;background:${KITS[0].J}"></i><i style="flex:1;background:${KITS[1].J}"></i></div></div>`).join('');
 el.querySelector('.in').innerHTML=box.innerHTML=h;put('stk',G.phase=='half'?'Halbzeit':'Abpfiff');put('st0',NAMES[0]);put('st1',NAMES[1]);put('sts',G.score.join(' : '))}
function lower(){const g=G.phase=='goal'&&!rep&&!menuOpen&&G.timer<205&&goals[goals.length-1],i=G.phase=='restart'&&G.half==1&&!G.time&&G.timer>84&&!menuOpen&&!rep;$('low').classList.toggle('da',!!(g||i));if(g){put('l1',g.n);put('l2',g.m+'. Minute');put('lz',G.star>=0?String([1,4,5,8,10,9][G.star%6]):'!');const k=KITS[g.t];$('lz').style.background=k.J;$('lz').style.color=k.g=='w'||k.J=='#f7f7f4'||k.g=='y'?'#141c2e':'#fff'}else if(i){put('l1',NAMES[0]+' gegen '+NAMES[1]);put('l2',['Abendspiel','Bei bestem Wetter','Regenschlacht'][opt.mood]);put('lz','TP');$('lz').style.background='#ff5a40';$('lz').style.color='#141c2e'}}
const put=(id,s)=>{const e=$(id);if(e.textContent!=s)e.textContent=s};
let clock='';
const KURZ=['DEU','ITA','FRA','SPA','ENG','NIE','BRA','ARG'];
function hud(){put('score',G.mode=='demo'?'– : –':G.score.join(' : '));const m=(G.half-1)*45+Math.min(45,G.time/G.len*45|0);clock=G.mode=='demo'?'Vorschau':m+'. Minute';put('clock',G.mode=='demo'?'':m+"'");
 const wt=G.mode=='net'?net.wait||(net.hp&&net.me||!net.me&&net.peer?.presence.z?'Das andere Gerät macht Pause':''):'';for(const i of[0,1]){put('n'+i,KURZ[G.tm[i]]+(G.mode=='net'&&net.me==i?' (du)':''));$('f'+i).style.background=KITS[i].J}track();stats();lower();const ruhig=G.phase=='half'||G.phase=='over'||G.phase=='goal'&&!rep&&G.timer<200||G.phase=='restart'&&G.half==1&&!G.time&&G.timer>84;put('msg',menuOpen?'':wt||(ruhig?'':G.msg))}
const rc=$('radar').getContext('2d');
function radar(){const aus=!opt.mini||G.ball.hand||G.pen||G.phase=='goal'||G.phase=='half'||G.phase=='over'||G.phase=='card'||$('low').classList.contains('da');$('radar').hidden=aus;document.body.classList.toggle('tafel',!$('stat').hidden);if(menuOpen||rep||aus)return;const x=rc,q=.3;x.clearRect(0,0,180,86);x.fillStyle='#0f2a1dcc';x.fillRect(0,0,180,86);x.strokeStyle='#ffffff88';x.strokeRect(6.5,6.5,167,72);x.beginPath();x.moveTo(90,7);x.lineTo(90,78);x.stroke();const at=(a,b)=>[6+(a-L)*q,6.5+(b-T)*q];
 for(const p of on()){const[a,b]=at(p.x,p.y),s=human(p.team)&&G.sel[p.team]==p.i;x.fillStyle=(p.n?KITS:GK)[p.team].J;x.beginPath();x.arc(a,b,s?4.4:3.2,0,7);x.fill();x.lineWidth=s?2:1;x.strokeStyle=s?(p.team?'#46d9ff':'#ffe14d'):'#0b1420';x.stroke();x.lineWidth=1}const[a,b]=at(G.ball.x,G.ball.y);x.fillStyle='#fff';x.strokeStyle='#0b1420';x.beginPath();x.arc(a,b,2.6,0,7);x.fill();x.stroke()}
let prev=0,acc=0,cutNow=1,seenPh='',seenPen=false;
function blink(){const f=$('cut');f.style.transition='none';f.style.opacity=1;f.offsetWidth;f.style.transition='opacity .45s';f.style.opacity=0}
function advance(t){const dt=Math.min(100,t-prev);prev=t;const pace=dt*(G.mode=='demo'?1:SPEED[G.sp]),host=G.mode=='net'&&net.me==0,guest=net.r&&net.me==1,stop=host&&(net.wait||net.peer?.presence.z);
 if(rep&&guest&&G.phase!='over')endReel(false);let moving=true;
 if(rep){acc=0;playReel(dt);if(guest)sync(t,{x:0,y:0,act:0,hit:0})}
 else if(guest){acc+=pace;let i;while(acc>=1000/60){const q=read()[0];i=i?{...q,hit:i.hit||q.hit}:q;snap();if(G.mode=='net'){glide();record()}else step([q,q]);acc-=1000/60}if(menuOpen)i=null;sync(t,i||net.li);if(i)net.li={...i,hit:0};if(G.mode=='net'&&G.phase=='over'&&!net.ov){net.ov=setTimeout(()=>{if(G.mode=='net'&&G.phase=='over')reel()},3400)}else if(G.phase!='over'){if(net.ov&&menuOpen)showMenu(false);clearTimeout(net.ov);net.ov=0}}
 else if(paused||stop)moving=false;
 else{acc+=pace;while(acc>=1000/60){const q=read();if(host)q[1]=remote();snap();step(q);record();acc-=1000/60;if(rep||menuOpen){acc=0;break}}}
 if(!guest)sync(t);return{dt,moving}}
function show3d(dt,moving){const real=G;if(rep)G=rep.g;hud();const ph=G.phase;if(ph=='restart'&&/goal|half|over/.test(seenPh)||!rep&&!!G.pen!=seenPen&&(G.pen||ph!='goal')){cutNow=1}seenPen=!!G.pen;seenPh=ph;if(cutNow&&!menuOpen)blink();
 const live=G.mode!='demo'&&!rep;view?.draw(G,rep?1:clamp(acc/(1000/60),0,1),{dt:Math.max(1e-4,(moving?dt:0)/1000*(rep?rep.slow||1:1)),raw:dt,moving,kits:KITS,gk:GK,key:kitKey,names:NAMES,score:$('score').textContent,clock,mood:opt.mood,zoom:ZOOM[opt.zoom],pace:G.mode=='demo'?1:SPEED[G.sp],ziel:live&&G.pen&&G.pen.s<3&&G.mode!='two'&&G.pl[G.pen.k].team==(G.mode=='net'?net.me:0),mark:[0,1].map(t=>live&&human(t)),menu:menuOpen&&!rep,touch:document.body.classList.contains('touch'),view:rep?'reel':G.mode=='demo'?'menu':'play',shot:rep?rep.i+(rep.c.k=='goal'?0:1):0,side:rep?(rep.c.f[rep.c.f.length-1].b[0]>320?1:-1):0,cut:!!cutNow,intro:G.phase=='restart'&&G.half==1&&!G.time&&G.timer>70&&!rep?(G.timer-70)/150:0});cutNow=0;radar();music();crowd();G=real}
function frame(t){const s=advance(t);show3d(s.dt,s.moving);if(!window.HALT)requestAnimationFrame(frame)}
/* Bild laden: feine Fassung am Rechner, leichte am Handy */
async function loadView(){const low=opt.gfx==2||opt.gfx==0&&(phone||(navigator.hardwareConcurrency||8)<4);try{if(view){const o=view;view=null;o.dispose();o.ren.forceContextLoss?.();const n=cv.cloneNode();cv.replaceWith(n);cv=n}await document.fonts?.load('700 40px "Barlow Condensed"').catch(()=>{});view=await createView(cv,low);cutNow=1;$('load').hidden=true}
 catch(e){console.error(e);$('load').hidden=false;$('load').textContent='Dieses Gerät kann das 3D-Bild gerade nicht zeigen. Bitte die Seite neu laden oder einen anderen Browser versuchen.'}}
async function boot(d){if(d?.G?.tm){G=d.G;dress();showMenu(true)}else{start('demo');showMenu(true)}marks();await loadView();if(!window.HALT)requestAnimationFrame(t=>{prev=t;frame(t)})}
window.claude?.hot?.snapshot?.(()=>({G:/demo|net/.test(G.mode)?null:G}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
if(window.PRUEF)window.PRUEF({get G(){return G},set G(v){G=v},get view(){return view},get rep(){return rep},advance,show3d,start,opt,give,shoot,kick,cross,foul,G_:()=>G,reel,showMenu,step,elfmeter,net,key,pads});
