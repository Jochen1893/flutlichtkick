// Traumpass: Spielregeln, Steuerung, Ton, Zwei-Geräte-Spiel und Menü. Das Bild entsteht in grafik.js.
import{createView,jubelArt,JUBEL}from'./grafik.js';
import{HAUFEN}from'./haufen.js';
import{NAMES as SPIELER,M,NR,nameNr}from'./figuren.js';
import{uebungen}from'./ueben.js';
import{regler}from'./regler.js';
const $=i=>document.getElementById(i);let cv=$('c'),view=null;
const VW=384,VH=216,W=640,H=360, L=40,R=600,T=64,B=304, MY=184, GH=30, GZ=24;
const rnd=Math.random, clamp=(v,a,b)=>v<a?a:v>b?b:v, hyp=Math.hypot, dist=(a,b)=>hyp(a.x-b.x,a.y-b.y);
// s Spielstil (siehe STIL), J Trikot, A Muster, P Hose, C Stutzen, m Musterart, g Farbgruppe gegen Verwechslung
const TEAMS=[
 {n:'Deutschland',s:1,J:'#f7f7f4',A:'#20242e',P:'#20242e',C:'#f7f7f4',m:'keil',g:'w'},{n:'Italien',s:2,J:'#1f62c9',A:'#134a9e',P:'#f7f7f4',C:'#1f62c9',m:'karo',g:'b'},
 {n:'Frankreich',s:2,J:'#24367f',A:'#e2483d',P:'#24367f',C:'#e2483d',m:'ringe',g:'b'},{n:'Spanien',s:3,J:'#cf2a2f',A:'#f5b83c',P:'#1f2f66',C:'#cf2a2f',m:'zacken',g:'r'},
 {n:'England',s:4,J:'#f7f7f4',A:'#c7343f',P:'#27376f',C:'#f7f7f4',m:'punkte',g:'w'},{n:'Niederlande',s:1,J:'#f2741f',A:'#b9430d',P:'#f7f7f4',C:'#f2741f',m:'verlauf',g:'r',pl:1},
 {n:'Brasilien',s:5,J:'#ffd32e',A:'#1f8f55',P:'#2458b8',C:'#f7f7f4',m:'seite',g:'y'},{n:'Argentinien',s:3,J:'#7cc3ec',A:'#f7f7f4',P:'#1d2436',C:'#f7f7f4',m:'verlauf',g:'b'}];
let NAMES=['',''];const TM=t=>TEAMS[G.tm[t]],art=t=>(TM(t).pl?'die ':'')+TM(t).n;
const LEVEL=[{sp:.76,think:.02,err:30,head:.03,steal:.009,gra:.018,gk:.9,wk:.1,gr:.15},{sp:.83,think:.026,err:25,head:.05,steal:.007,gra:.022,gk:.94,wk:.45,gr:.19},{sp:.92,think:.034,err:18,head:.1,steal:.008,gra:.022,gk:1,wk:.7,gr:.2}],ME={sp:.96,think:.04,err:16,steal:.035,gra:.035,gk:1.2,wk:.55,gr:.2};
// Acht je Mannschaft: Tor, Außenverteidiger (1, 2), Flügel (3, 4), Spitze (5), Innenverteidiger (6), Mittelfeld (7)
const HOME=[[-255,0],[-132,-70],[-132,70],[-18,-76],[-18,76],[70,0],[-158,0],[-48,0]];
const phone=matchMedia('(pointer:coarse)').matches||/iP(hone|ad|od)/.test(navigator.userAgent);
let opt={level:0,len:60,fr:0,sound:true,laut:1,lautnet:.5,voice:true,fans:true,a:0,b:1,speed:phone?0:1,mood:0,gfx:0,zoom:0,mini:phone?0:1};
const SPEED=[.72,.87,1.12],ZOOM=[1,1.28];
try{Object.assign(opt,JSON.parse(localStorage.traumpass||'{}'))}catch{}
let G, paused=false, menuOpen=true;

/* ---------- Spielstile ----------
   Jedes Land spielt anders. hoch: wie weit die Mannschaft ohne Ball vorrückt, breit: wie weit sie im Angriff auseinanderzieht.
   1 greift früh zu zweit an, 2 steht tief und kontert nach dem Ballgewinn, 3 passt früh und kurz, 4 sucht die Flügel, 5 geht ins Dribbling */
const STIL=[{n:''},{n:'Frühes Pressing',hoch:24,breit:1},{n:'Schnelle Konter',hoch:-22,breit:1},{n:'Ballbesitz',hoch:6,breit:1.05},{n:'Flügelspiel',hoch:0,breit:1.3},{n:'Dribbling',hoch:0,breit:1}];
const stil=t=>TM(t).s;

/* ---------- Trikots ---------- */
const GK=[{J:'#c6e34a',A:'#8fae1e',P:'#1d2436',C:'#c6e34a',m:'zacken',H:'#1d2436'},{J:'#b06be0',A:'#7a36ad',P:'#1d2436',C:'#b06be0',m:'zacken',H:'#ffffff'}];
let KITS=[TEAMS[0],TEAMS[1]],kitKey='';
function clash(a,b){if(a.g!=b.g)return b;return a.g=='w'?{...b,J:'#c83a6a',A:'#f7f7f4',P:'#20242e',C:'#c83a6a'}:{...b,J:'#f7f7f4',A:b.J,P:b.J,C:'#f7f7f4'}}
function dress(){const k=G.tm.join();if(k==kitKey)return;kitKey=k;NAMES=[0,1].map(t=>TM(t).n);KITS=[TM(0),clash(TM(0),TM(1))]}

/* ---------- Ton ----------
   Kein Dauerrauschen: Zwischen den Aktionen ist es still. Aufnahmen liegen im Ordner snd.
   HAVE nennt die vorhandenen: Sprüche (SOLO, tor, trouble), Fanrufe (chant), tor, trouble und chant je Land 0–7. */
const SOLO=['shower','warn','gelb','elfer','ausgleich','fuehrung','anpfiff','schluss','super0','super1','parade0','parade1','parade2','knapp0','knapp1','knapp2','knapp3','alu0','alu1','spannend0','spannend1'];
const HAVE=new Set(['musik','cheer','raunen',...SOLO,...['tor','trouble','chant'].flatMap(k=>[0,1,2,3,4,5,6,7].map(i=>k+i)),'upass','uschuss','uueber','uhacke','usuper','uhpass','udirekt','ukopf','ugraet','ufrei','uelf','ualles']),VOICES=HAVE.has('shower');
let ac,master,laut,fans,noiseBuf,evs=[],evn=0,talk=null,song=null,quiet=null,stale=false,tries=0,tune=null;
const raw={},clip={},FANS=.55;
const names=()=>['musik','cheer','raunen',...SOLO,...G.tm.flatMap(t=>['tor','trouble','chant'].map(k=>k+t)),...(G.ueb?[ueben.clip()]:[])].filter(n=>HAVE.has(n));
function fetchClips(){for(const n of names())raw[n]??=fetch('snd/'+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>{delete raw[n];return null});decode()}
function decode(){if(!ac)return;const c=ac;for(const n of names())if(raw[n]&&!clip[n]){clip[n]='lädt';raw[n].then(b=>b&&new Promise((ok,no)=>c.decodeAudioData(b.slice(0),ok,no))).then(b=>{if(b)clip[n]=b;else delete clip[n]}).catch(()=>{delete clip[n]})}}
function play(n,v,out,at=0,loop){const b=clip[n];if(!ac||!opt.sound||!b||b=='lädt')return null;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=!!loop;g.gain.value=v;s.connect(g).connect(out);s.start(ac.currentTime+at);s.g=g;return s}
// Lautstärke des Spiels. Ist im Sprachchat ein Mikrofon an, gilt ein eigener, leiserer Wert, damit man sich versteht
const lautArt=()=>window.RAUM?.redet?'lautnet':'laut',lautWert=()=>opt.sound?opt[lautArt()]:0,lautStell=()=>{if(ac)laut.gain.setTargetAtTime(lautWert()**2,ac.currentTime,.05)};
addEventListener('raumton',lautStell);
function hush(){if(talk){try{talk.stop()}catch{}talk=null}}
// iPhones brauchen eine Berührung, schalten Spieltöne mit dem Stummschalter ab und unterbrechen den Ton beim App-Wechsel.
function wire(){ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;master=ac.createGain();master.gain.value=.9;master.connect(k);laut=ac.createGain();laut.gain.value=lautWert()**2;k.connect(laut).connect(ac.destination);fans=ac.createGain();fans.gain.value=FANS;fans.connect(master);
 const n=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;noiseBuf=n;tune=null;bedWire()}
function silence(){if(!phone)return;try{if(!quiet){const n=4000,b=new DataView(new ArrayBuffer(44+n*2)),t=(o,x)=>[...x].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));t(0,'RIFF');b.setUint32(4,36+n*2,true);t(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,16000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);t(36,'data');b.setUint32(40,n*2,true);
  quiet=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));quiet.loop=true;quiet.setAttribute('playsinline','')}
 if(opt.sound&&quiet.paused)quiet.play()?.catch?.(()=>{})}catch{}}
function audio(){try{if(navigator.audioSession&&!window.RAUM?.redet)navigator.audioSession.type='playback'}catch{}
 silence();
 try{if(ac&&(stale||ac.state=='closed'||ac.state!='running'&&tries>1)){const old=ac;ac=null;try{old.close()?.catch?.(()=>{})}catch{}}
  if(!ac){wire();stale=false;tries=0}
  if(ac.state!='running'){tries++;ac.resume()?.catch?.(()=>{})}else tries=0}catch{ac=null;master=fans=undefined}
 fetchClips();if(opt.fans)bedLoad()}
for(const e of['pointerup','touchend','click','keydown'])document.addEventListener(e,()=>{if(!ac||ac.state!='running'||stale||phone&&opt.sound&&quiet?.paused)audio()},true);
const away=()=>{if(phone)stale=true;quiet?.pause();bed?.pause();tuneOff()};document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});addEventListener('pagehide',away);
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
// Spannung im Stadion: knapper Stand, wenig Zeit und Ball vor dem Tor machen das Publikum lauter
let spg=.3;function spannung(){const d=Math.abs(G.score[0]-G.score[1]),z=(G.half-1+Math.min(1,G.time/G.len))/2,tor=G.phase=='play'?clamp((Math.abs(G.ball.x-320)-140)/110,0,1):0;return G.so||G.pen?1:clamp((d==0?.35+z*.45:d==1?.2+z*.55:Math.max(0,.2-d*.05))+tor*.35,0,1)}
function crowd(){if(!ac||!bed)return;const t=ac.currentTime,on=opt.sound&&opt.fans&&!menuOpen&&G.mode!='demo'&&!document.hidden;spg+=(spannung()-spg)*.02;bedG.gain.setTargetAtTime(on?BED*(talk||G.phase=='goal'||t<duck?.4:.65+spg*.95):0,t,on?.25:.08);
 if(on&&bed.paused){if(performance.now()>bedTry){bedTry=performance.now()+700;bed.play()?.catch?.(()=>{})}}else if(!on&&!bed.paused&&bedG.gain.value<.004)bed.pause()}
/* Fans: Ruf oder Gesang, dazu Klatschen und Trommel */
function chant(t){const s=play('chant'+G.tm[t],.75,fans),o=s?s.buffer.duration-.65:0;if(s)duck=ac.currentTime+s.buffer.duration+.8;for(let r=0;r<(s?1:2);r++)[0,.36,.72,.9,1.08].forEach(x=>{drum(o+r*1.8+x,.34);clap(o+r*1.8+x,.3)})}
function cheer(t){if(!ac||!opt.sound)return;try{song?.stop()}catch{}song=play('cheer',1.35,fans)}
SND.raun=()=>{if(!rep)play('raunen',1,fans,.08)};SND.chant=chant;SND.cheer=cheer;
// trick: Übersteiger, plumps: jemand landet auf dem Hosenboden (1 Gegner, 2 selbst, 3 leise), schuh: ein Schuh fliegt davon
SND.trick=()=>{for(let i=0;i<7;i++){tone(190+i%2*70+i*12,.06,{at:i*.075,v:.22});puff(.03,2400,.14,{at:i*.075})}if(!rep)play('raunen',.5,fans,.25)};
SND.plumps=k=>{const v=k==3?.4:1;tone(340,.3,{to:95,type:'triangle',v:.26*v});tone(105,.16,{to:48,at:.27,v:.5*v});puff(.09,700,.35*v,{at:.27})};
SND.kniff=k=>{if(k==1)for(let i=0;i<3;i++)puff(.035,2300,.16,{at:i*.08});else{puff(.04,1500,.3);tone(k==2?300:220,.16,{to:k==2?760:300,v:.12})}if(k==2&&!rep)play('raunen',.35,fans,.2)};
// Ball kommt aus der Luft auf den Rasen
SND.auf=v=>{tone(120,.05,{to:66,v:.09+v*.05});puff(.03,700,.05+v*.03)};
SND.rempel=()=>{puff(.05,420,.22);tone(95,.06,{to:60,v:.16})};
SND.wirr=()=>{for(let i=0;i<5;i++)tone(i%2?620:470,.17,{to:i%2?470:620,at:i*.16,v:.12-i*.015})};
SND.wurf=()=>{puff(.12,900,.16);tone(150,.07,{to:80,v:.1})};
SND.schuh=()=>{tone(420,.4,{to:1250,v:.13});tone(1250,.45,{to:380,at:.4,v:.1});puff(.06,900,.25,{at:.9})};
// Geräusche für die Wiederholung merken
let rep=null,heard=[];for(const k in SND){const f=SND[k];SND[k]=a=>{if(!rep&&k!='chant')heard.push([k,a]);f(a)}}
// jedes Geräusch wird gezählt, damit das zweite Gerät es auch abspielt
const sfx={};for(const k in SND)sfx[k]=a=>{SND[k](a);evs=[...evs.slice(-4),[++evn,k,+(a||0).toFixed?.(1)||0]]};
// Musik: eigene Komposition, siehe werkzeug/musik.py. Nur beim Einlaufen, sie klingt zum Anstoß aus und wird dann ganz beendet.
// Im Menü, in der Pause und bei verdecktem Fenster ist es still (Wunsch aus dem Test)
function tuneOff(t=0){const q=tune;if(!q)return;tune=null;try{q.g.gain.setTargetAtTime(0,ac.currentTime,t/4||.01);q.stop(ac.currentTime+t+.05)}catch{}}
function music(){if(!ac)return;const want=!menuOpen&&!!G&&!G.ueb&&G.mode!='demo'&&G.phase=='restart'&&G.half==1&&!G.time&&G.timer>70&&opt.sound&&!rep&&!document.hidden;
 if(want&&!tune){tune=play('musik',.0001,master);tune?.g.gain.setTargetAtTime(.5,ac.currentTime,.3)}else if(!want&&tune)tuneOff(menuOpen||!opt.sound?.2:1.6)}

/* ---------- Kommentator ---------- */
const cap=s=>s[0].toUpperCase()+s.slice(1);
/* Kommentator wie im Radio, nur als Stimme, nie als Text. Freie Computerstimme (Thorsten-Voice, CC0), gebaut mit werkzeug/reporter
   tor „Tooor! Tor für …!“ je Land, super „Was für ein Traumtor!“ in der Wiederholung, trouble „… hat jetzt echt große Probleme!“ je Land,
   ausgleich und fuehrung beim nächsten Anstoß, parade, knapp (t 1: ganz knapp), alu (t 0 Pfosten, 1 Latte), shower „Rote Karte! Ab unter die Dusche!“,
   warn „Noch so ein Foul …“ und gelb bei Gelb, elfer, spannend, anpfiff und schluss
   LINES: Dauer in Sekunden. RANG: Wichtiges verdrängt Unwichtiges. RUHE: so viele Sekunden bleibt derselbe Spruch danach mindestens weg */
const LINES={tor:3.2,super:1.6,trouble:2.9,shower:2.4,warn:3,gelb:2.1,elfer:2.6,ausgleich:2.7,fuehrung:3.4,parade:1.9,knapp:1.5,alu:2,spannend:1.9,anpfiff:1.3,schluss:2.3};
const RANG={tor:9,schluss:9,shower:8,elfer:8,warn:6,gelb:6,ausgleich:5,fuehrung:5,spannend:5,trouble:4,alu:4,parade:3,knapp:2,anpfiff:1},RUHE={warn:75,gelb:40,spannend:60,trouble:60,parade:16,knapp:12};
// Welche Aufnahme: je Land, je Lage oder reihum, damit derselbe Satz nicht zweimal hintereinander kommt
const REIHE={super:[[0,1]],parade:[[0,1,2]],spannend:[[0,1]],knapp:[[0,3],[1,2]],alu:[[0],[1]]};
function datei(k,t){if(k=='tor'||k=='trouble')return k+G.tm[t];const r=REIHE[k]?.[REIHE[k].length>1?t:0];if(!r)return k;const z=k+(REIHE[k].length>1?t:''),n=zuletzt[z]=zuletzt[z]==null?rnd()*r.length|0:(zuletzt[z]+1)%r.length;return k+r[n]}
const SEK=()=>60*SPEED[G.sp];let zuletzt={};
// Spruch vormerken: warte = Sekunden bis dahin (der Kommentator reagiert, er ahnt nichts), frist = danach ist die Szene vorbei und er schweigt
function melde(k,t,warte,frist){if(G.mode=='demo'||G.ueb)return;const q=G.req,z=G.ges[k],s=SEK();if(z>=0&&RUHE[k]&&G.tick-z<RUHE[k]*s)return;if(q&&RANG[q.k]>RANG[k]&&G.tick<=q.bis)return;
 G.req={k,t,ab:G.tick+warte*s,bis:G.tick+(warte+frist)*s,st:G.score.join()}}
function kommentar(){const q=G.req;if(!q||G.tick<q.ab)return;if(G.tick>q.bis||q.st!=G.score.join()){G.req=null;return}
 // nie in den eigenen Satz und nur für Wichtiges in einen Ruf der Fans hinein
 if(G.tick<G.frei&&!(RANG[q.k]>=8)||G.tick<G.ruf&&RANG[q.k]<6)return;G.req=null;say(q.k,q.t)}
function say(k,t=0){if(G.ueb)return;const s=SEK();G.frei=G.tick+(LINES[k]+.7)*s;G.ges[k]=G.tick;if(k=='trouble')G.prob[t]++;G.nc=Math.max(G.nc,G.frei+3*s);G.sayN++;G.say=[k,t];speak(k,t)}
function speak(k,t){if(!opt.voice||G.mode=='demo'||!master)return;hush();
 const s=play(datei(k,t),1.1,master,.05);if(!s)return;
 // Während er spricht, treten Fanrufe und Jubel etwas zurück
 talk=s;const g=fans.gain,c=ac;g.setTargetAtTime(FANS*.6,c.currentTime,.05);s.onended=()=>{if(talk==s||!talk){talk=null;g.setTargetAtTime(FANS,c.currentTime,.35)}}}
// Nach Tor oder Platzverweis: Was heißt der neue Stand? k: Mannschaft, die getroffen (tor) oder einen Mann verloren hat (rot)
function einordnen(k,rot){const z=(G.half-1+Math.min(1,G.time/G.len))/2,a=rot?1-k:k,b=1-a,d=G.score[a]-G.score[b],n=G.prob[b];
 if(!rot&&d==0){melde('ausgleich',a,.6,4);return}
 if(!rot&&d==-1&&z>.5){melde('spannend',0,1.2,5);return}
 if(!rot&&d==1&&(z<.82||n>1)){melde('fuehrung',a,.6,4);return}
 if(n<2&&(rot?d>0||d==0&&z>.5:d==2||d==1&&z>.82||d==4&&!n)){melde('trouble',b,1.2,5)}}

/* ---------- Spiel ---------- */
const human=t=>G.mode=='two'||G.mode=='net'||G.mode=='one'&&t==0;
const adir=t=>(t==0?1:-1)*(G.half==1?1:-1);
const lv=t=>human(t)?ME:LEVEL[G.mode=='demo'?1:G.level];
function fresh(mode,cup){const d=mode=='demo',a=cup?cup.a:opt.a,b=cup?cup.b:opt.b;return{mode,cup:cup||null,so:null,tm:[a,b],say:'',sayN:0,req:null,ges:{},frei:0,ruf:0,ang:-1,angT:0,prob:[0,0],ein:null,sup:0,ende:0,foul:null,pen:null,sd:rnd()*997|0,dom:0,dc:[0,0],wg:[{},{}],level:cup?cup.lv:opt.level,sp:opt.speed,nc:420,len:opt.len*60*SPEED[opt.speed]|0,half:1,time:0,score:[0,0],tick:0,sel:[7,M+7],charge:[0,0],ck:[0,0],fl:0,phase:'restart',timer:80,cam:128,camy:72,scorer:0,star:-1,lk:-1,st:[0,0,0,0,0,0,0,0],msg:'',last:0,
 pl:[0,1].flatMap(t=>HOME.map((h,n)=>({i:t*M+n,n,team:t,x:0,y:0,vx:0,vy:0,face:1,dx:1,dy:0,slide:0,stun:0,cd:0,air:0,ak:0,want:0,hard:.3,yel:0,out:0,fc:0,dr:0,dk:0,bt:0,lauf:0,lx:0,ly:0,fx:0,fy:0,sprint:0,er:0,rem:0}))),nz:0,nt:-1,nass:opt.mood==2?1:0,vt:null,sch:0,wech:[0,0],med:null,ball:{x:320,y:MY,z:0,vx:0,vy:0,vz:0,owner:-1,to:-1,safe:0,hold:0,hand:0,cv:0,std:0}}}
// Einlaufen vor dem Spiel: Schritte bis zum Anstoß, die letzten 220 sind der Anflug auf den Mittelkreis. Jede Taste überspringt es
const EINLAUF=740,einlauf=()=>G.phase=='restart'&&G.half==1&&!G.time&&G.timer>220&&!rep&&G.mode!='demo';
function start(mode,cup){hush();try{song?.stop()}catch{}song=null;if(rep)endReel(false);G=fresh(mode,cup);dress();kickoff(mode=='demo'?+(rnd()<.5):0);paused=false;if(mode!='demo'){G.timer=opt.einlauf===0?220:EINLAUF;showMenu(false);audio();fetchClips();cutNow=1;if(G.timer<=220)sfx.whistle(1);cv.focus({preventScroll:true})}}
const spot=(p,k=0)=>{const d=adir(p.team),h=HOME[p.n];return[320+d*(Math.min(h[0],k?h[0]:-14)),MY+h[1]]};
function give(p){const b=G.ball;b.an=0;b.owner=p.i;b.to=-1;b.z=b.cv=b.rs=0;b.vx=b.vy=b.vz=0;b.hold=b.hand=b.std=b.fuss=b.kr=0;b.zi=-1;G.last=p.team;if(p.n)G.sel[p.team]=p.i}
function restart(txt,p,x,y){const b=G.ball;G.mauer=G.posten=G.aus=G.rueck=G.vt=null;G.pen=null;G.phase='restart';G.timer=55;G.msg=txt;p.x=x;p.y=y;p.vx=p.vy=0;p.slide=p.stun=p.air=p.want=p.dr=0;p.dx=adir(p.team);p.dy=0;p.face=p.dx;give(p);b.safe=110;b.x=x;b.y=y;
 for(const q of on())if(q.team!=p.team&&q.n){const d=dist(q,p)||1;if(d<46){q.x=clamp(p.x+(q.x-p.x)/d*46,L+6,R-6);q.y=clamp(p.y+(q.y-p.y)/d*46,T+6,B-6)}}G.charge=[0,0]}
function kickoff(t){for(const p of on()){[p.x,p.y]=spot(p);p.slide=p.stun=p.air=p.want=p.dr=p.bt=0;p.dx=p.face=adir(p.team)}restart('Anstoß '+NAMES[t],near(t,320-adir(t)*30,MY),320-adir(t)*4,MY);G.timer=70}
// Nach einem Tor laufen alle zu ihren Plätzen zurück. Das Spiel zeigt nur das letzte Stück des Weges
function zurueck(t){for(const p of G.pl)if(p.ak==8)p.ak=p.stun=p.tr=p.tt=0;const alt=G.pl.map(p=>[p.x,p.y]);kickoff(t);G.timer=130;G.rueck=G.pl.map((p,i)=>{if(p.out)return null;const z=[p.x,p.y],x=alt[i][0]-p.x,y=alt[i][1]-p.y,d=hyp(x,y)||1,k=Math.min(1,(p.i==G.ball.owner?45:!p.n?60:95-i%5*7)/d);p.x+=x*k;p.y+=y*k;return z})}
function rueckStep(inp){for(const p of on()){const z=G.rueck[p.i],x=z[0]-p.x,y=z[1]-p.y,d=hyp(x,y),v=Math.min((p.team==G.scorer?1.45:.98)+p.i%4*.12,d*.09);if(d<.6){p.vx=p.vy=0;p.dx+=(adir(p.team)-p.dx)*.2;p.dy*=.8}else{p.vx+=(x/d*v-p.vx)*.2;p.vy+=(y/d*v-p.vy)*.2;p.x+=p.vx;p.y+=p.vy;const f=d>8?[x/d,y/d]:[adir(p.team),0];p.dx+=(f[0]-p.dx)*.15;p.dy+=(f[1]-p.dy)*.15}const n=hyp(p.dx,p.dy)||1;p.dx/=n;p.dy/=n;if(Math.abs(p.dx)>.2)p.face=Math.sign(p.dx)}
 for(const p of on())for(const q of on())if(q.i>p.i){const d=dist(p,q)||1;if(d<8){const k=(8-d)/d*.3,x=(q.x-p.x)*k,y=(q.y-p.y)*k;p.x-=x;p.y-=y;q.x+=x;q.y+=y}}
 if([0,1].some(t=>human(t)&&inp[t].hit)&&G.timer>40&&G.timer<120)G.timer=40;if(--G.timer<=0||G.timer<=40&&on().every(p=>hyp(p.x-G.rueck[p.i][0],p.y-G.rueck[p.i][1])<1)){for(const p of on()){[p.x,p.y]=G.rueck[p.i];p.vx=p.vy=0;p.dx=p.face=adir(p.team);p.dy=0}G.rueck=null;G.timer=Math.min(Math.max(G.timer,1),22)}}
const on=()=>G.pl.filter(p=>!p.out);
const near=(t,x,y,keep)=>on().filter(p=>p.team==t&&(keep||p.n)).sort((a,b)=>hyp(a.x-x,a.y-y)-hyp(b.x-x,b.y-y))[0];
function kick(p,dx,dy,v,vz){if(G.ball.std==1)G.mauW=mauerBits();G.lk=p.i;const b=G.ball,d=hyp(dx,dy)||1;b.owner=-1;b.std=0;b.nr=(b.nr||0)+1;b.vx=dx/d*v;b.vy=dy/d*v;b.vz=vz;b.z=Math.max(b.z,1);b.safe=b.cv=b.rs=0;p.cd=18;G.last=p.team;if(p.n)G.charge[p.team]=0;p.dx=dx/d;p.dy=dy/d;if(Math.abs(dx)>1e-3)p.face=Math.sign(dx);sfx.kick(v)}
// Wen ein Pass in diese Richtung erreicht; die Anzeige markiert denselben Spieler
function passZiel(p,dx,dy){const m=hyp(dx,dy)||1,tw=G.pl[p.team*M];
 // Rückpass: Wer klar in Richtung des eigenen Torwarts lenkt, spielt ihn an, außer ein Mitspieler steht näher auf diesem Weg
 if(p.n&&!tw.out&&dx*adir(p.team)/m<-.3&&dist(p,tw)<330){const d=dist(p,tw)||1,cs=((tw.x-p.x)*dx+(tw.y-p.y)*dy)/d/m;if(cs>.86&&!on().some(q=>{if(q.team!=p.team||q==p||!q.n)return false;const e=dist(p,q);return e>20&&e<d&&((q.x-p.x)*dx+(q.y-p.y)*dy)/e/m>Math.max(.9,cs)}))return tw}
 const l=on().filter(q=>q.team==p.team&&q!=p&&q.n&&dist(p,q)>20).map(q=>{const d=dist(p,q);return{q,d:d*(q.lauf>0?.85:1),cs:((q.x-p.x)*dx+(q.y-p.y)*dy)/d/m}});
 if(!l.length)return null;const cone=l.filter(a=>a.cs>.6),half=l.filter(a=>a.cs>.15);
 // im engen Blickfeld zählt die Nähe, sonst die Richtung
 return(cone.length?cone.sort((a,b)=>a.d*(1.6-a.cs)-b.d*(1.6-b.cs)):half.length?half.sort((a,b)=>a.d*(1.6-a.cs)-b.d*(1.6-b.cs)):l.sort((a,b)=>b.cs-a.cs))[0].q}
function pass(p,dx,dy){const q=passZiel(p,dx,dy);if(!q)return kick(p,dx,dy,3,1);
 // Wer im Lauf nach hinten spielt, nimmt die Hacke und läuft weiter
 const v=hyp(p.mx||0,p.my||0),hx=p.mx/(v||1),hy=p.my/(v||1),hacke=p.n&&human(p.team)&&!G.ball.std&&v>.55&&(hx*dx+hy*dy)/(hyp(dx,dy)||1)<-.45;
 passTo(p,q);if(hacke){p.dx=hx;p.dy=hy;p.tr=3;p.tt=16;sfx.kniff(3)}if(p.n)nachlaufen(p)}
// Zeit, die ein flacher Ball mit Anfangstempo v für die Strecke d braucht
// Auf nassem Rasen bremst der Ball weniger
const brems=()=>G.nass?.99:.986;
// Ein rollender Ball verliert je Schritt einen Anteil und ein festes Stück Tempo, deshalb bleibt er am Ende wirklich liegen
const rollK=v=>v>0?Math.max(0,brems()-.005/v):0;
const rollt=(d,v)=>{let n=0;while(d>0&&v>.25&&n<90){d-=v;v*=rollK(v);n++}return n};
/* Aufprall: Der Rasen schluckt Höhe und Tempo, je steiler der Ball kommt, desto mehr. Auf nassem Rasen rutscht er durch.
   Rückwärtsdrall (b.rs) von Lupfern und langen Bällen bremst ihn zusätzlich. Liefert neue Höhe und den Anteil, der vom Lauftempo bleibt */
const prall=(vz,rs)=>[-vz*(G.nass?.42:.53),1-Math.min(.3,-vz*(G.nass?.035:.07)+rs*.13)];
// Wer gerade in die Tiefe startet, bekommt den Ball in den Lauf gespielt, alle anderen näher an den Fuß
// Wie viel Platz ein flacher Ball auf dem Weg nach x,y bis zum nächsten Gegner hat; q merkt sich, wo auf dem Weg dieser steht
const gasse=(p,x,y)=>{const m=hyp(x-p.x,y-p.y)||1,ux=(x-p.x)/m,uy=(y-p.y)/m;let w=60,k=0;for(const q of on())if(q.team!=p.team&&q.n&&q.stun<=0){const a=clamp((q.x-p.x)*ux+(q.y-p.y)*uy,0,m),e=hyp(q.x-p.x-ux*a,q.y-p.y-uy*a);if(e<w){w=e;k=a/m}}return[w,k]};
/* Druck im Pass: Durch eine enge Gasse kommt der Ball scharf, ohne Gegner in der Nähe weich in den Fuß.
   Steht ein Gegner mitten im Weg, wird der Ball über ihn gelupft */
function passTo(p,best,vz){let d=dist(p,best),v=Math.min(5,1.3+d*.0165),x=best.x,y=best.y;const tief=best.lauf>0,[w,k]=gasse(p,x,y),eng=best.n?w<15?.55:w<24?.25:!tief&&d<120&&platz(p.team,x,y)>42?-.12:0:0;if(tief)v=Math.min(5,v+.35);v=Math.min(5,v+eng);
 if(vz==null&&best.n&&p.n&&!G.ball.hand&&w<8&&d>62&&d<175&&k>.25&&k<.75){const t=clamp(28+d*.13,36,54);x=clamp(best.x+best.vx*t*.75,L+12,R-12);y=clamp(best.y+best.vy*t*.75,T+8,B-8);d=hyp(x-p.x,y-p.y);kick(p,x-p.x,y-p.y,d/t,.055*t);G.ball.rs=1;G.ball.to=best.i;G.sel[p.team]=best.i;return}
 for(let i=0;i<2;i++){const k=Math.min(tief?46:34,rollt(d,v))*(tief?.85:.5);x=clamp(best.x+best.vx*k,L+12,R-12);y=clamp(best.y+best.vy*k,T+8,B-8);d=hyp(x-p.x,y-p.y);v=Math.max(v,Math.min(5,1.3+d*.0165+eng))}
 kick(p,x-p.x,y-p.y,v,vz??(d>150?1.6:.3));G.ball.to=best.i;if(best.n)G.sel[p.team]=best.i}
/* ---------- Laufwege ----------
   Mitspieler ohne Ball suchen freie Räume. Einer startet jeweils in die Lücke hinter der Abwehr, nach einem Pass läuft der Passgeber mit. */
const platz=(t,x,y)=>Math.min(60,...on().filter(q=>q.team!=t&&q.n).map(q=>hyp(q.x-x,q.y-y)));
function starte(p,n=70){const d=adir(p.team),ende=(d>0?R:L)-d*42;if((ende-p.x)*d<30)return;const weit=Math.min(95,(ende-p.x)*d);let best=-1e9;
 for(const s of[-46,-22,0,22,46]){const x=p.x+d*weit,y=clamp(p.y+s,T+18,B-18),v=platz(p.team,x,y)+platz(p.team,p.x+d*weit*.5,(p.y+y)/2)*.7-Math.abs(s)*.12-Math.abs(y-MY)*.08;if(v>best){best=v;p.lx=x;p.ly=y}}p.lauf=n}
function nachlaufen(p){if(rnd()<.75)starte(p,60)}
/* Hinterlaufen: Führt einer den Ball am Flügel, überholt ihn ein Mitspieler von hinten, außen an der Linie oder, wenn dort kein Platz ist, innen */
function hinterlaufen(o){const d=adir(o.team),s=o.y>MY?1:-1,l=on().filter(p=>{const w=(o.x-p.x)*d;return p.team==o.team&&p.n&&p.n!=6&&p!=o&&!(p.lauf>0)&&p.stun<=0&&w>2&&w<120&&Math.abs(p.y-o.y)<110}).sort((a,b)=>dist(a,o)-dist(b,o))[0];if(!l)return;
 const rand=s>0?B-13:T+13,aussen=(rand-o.y)*s>20;l.lx=clamp(o.x+d*80,L+34,R-34);l.ly=aussen?rand:o.y-s*36;l.lauf=80;G.hl[o.team]=G.tick+240}
// Der Ballführende steht unter Druck: Der nächste Mitspieler kommt kurz und stellt sich so, dass die Gasse frei ist
function anbieten(o,l){const p=l.filter(p=>!(p.lauf>0)&&p.stun<=0).sort((a,b)=>dist(a,o)-dist(b,o))[0];if(!p)return;let best=-1e9;
 for(let i=0;i<8;i++){const a=i*Math.PI/4,x=o.x+Math.cos(a)*46,y=o.y+Math.sin(a)*46;if(x<L+16||x>R-16||y<T+10||y>B-10)continue;const v=Math.min(26,gasse(o,x,y)[0])*1.3+platz(o.team,x,y)*.7-hyp(x-p.x,y-p.y)*.45;if(v>best){best=v;p.kx=x;p.ky=y;p.kz=26}}}
// Der beste Mitspieler für einen Pass: freie Gasse, freier Mann, Raumgewinn
function besterPass(p,vor=.16){const d=adir(p.team);let best=null,bw=-1e9;for(const q of on()){if(q.team!=p.team||q==p||!q.n||q.stun>0)continue;const e=dist(p,q);if(e<26||e>230)continue;const w=Math.min(26,gasse(p,q.x,q.y)[0])*1.4+platz(p.team,q.x,q.y)*.6+clamp((q.x-p.x)*d,-80,120)*vor-Math.abs(e-85)*.12+(q.lauf>0?14:0);if(w>bw){bw=w;best=q}}return best}
function laufwege(){const b=G.ball,o=b.owner>=0?G.pl[b.owner]:null;if(!o||!o.n||b.hand||b.std)return;const l=on().filter(p=>p.team==o.team&&p.n&&p!=o);
 G.hl??=[0,0];// Konter: Nach dem Ballgewinn in der eigenen Hälfte starten zwei Mitspieler sofort in die Tiefe
 if(stil(o.team)==2&&G.tick-G.wt==8&&(b.x-320)*adir(o.team)<60)l.filter(p=>p.n>2&&p.n!=6&&p.stun<=0).sort((a,c)=>(c.x-a.x)*adir(o.team)).slice(0,2).forEach(p=>starte(p,95));
 if(G.tick%16==0&&G.tick>G.hl[o.team]&&Math.abs(o.y-MY)>46&&(o.x-320)*adir(o.team)>-90&&hyp(o.vx,o.vy)>.4&&rnd()<.4)hinterlaufen(o);
 if(G.tick%12==0&&platz(o.team,o.x,o.y)<30)anbieten(o,l);
 if(!l.some(p=>p.lauf>0)&&G.tick%14==0&&rnd()<.5){const d=adir(o.team),r=l.filter(p=>{const w=(p.x-o.x)*d;return p.n>1&&w>-45&&w<130&&p.stun<=0}).sort((a,b)=>platz(b.team,b.x+d*50,b.y)-platz(a.team,a.x+d*50,a.y))[0];if(r)starte(r)}
 // freie Anspielstation in der Nähe der eigenen Position
 for(const p of l)if((G.tick+p.i*3)%18==0){let best=-1e9;for(const[x,y]of[[0,0],[26,0],[-22,0],[0,26],[0,-26],[20,20],[20,-20]]){const X=p.x+x,Y=p.y+y,m=hyp(X-o.x,Y-o.y)||1,ux=(X-o.x)/m,uy=(Y-o.y)/m;let w=40;for(const q of on())if(q.team!=o.team&&q.n){const a=clamp((q.x-o.x)*ux+(q.y-o.y)*uy,0,m);w=Math.min(w,hyp(q.x-o.x-ux*a,q.y-o.y-uy*a))}
   const v=platz(o.team,X,Y)*.8+w*1.1-hyp(x,y)*.25+(m<45?-20:0);if(v>best){best=v;p.fx=x;p.fy=y}}}}
/* ---------- Tricks ----------
   Übersteiger: beim Laufen kurz zur Seite und zurück lenken. Hackentrick: kurz nach hinten und wieder nach vorn lenken, der Ball
   fliegt über den Gegner. Super-Dribbling: dreimal schnell hin und her, dem nächsten Gegner wird dabei oft schwindlig.
   Nach dem Super-Dribbling braucht die Mannschaft fünf Sekunden Pause. Wer es früher versucht, verknotet sich oft die Beine.
   p.tr 1 Übersteiger, 2 Hackentrick, 3 Hackenpass; p.tt so viele Schritte dauert er noch. */
function wiggle(t,inp){const w=G.wg[t];if(!inp.x&&!inp.y)return 0;const c=Math.atan2(inp.y,inp.x);if(w.a==null||G.tick-w.k>30*SPEED[G.sp]&&w.n){w.a=c;w.n=w.u=0;w.s=0;w.k=G.tick;return 0}
 const a=Math.atan2(Math.sin(c-w.a),Math.cos(c-w.a)),g=Math.sign(a),m=Math.abs(a);
 if(m>1.1&&(g!=w.s||m>2.3)){w.a=c;w.s=g;w.k=G.tick;w.u=m>2.3?(w.u||0)+1:0;if(++w.n>=3){w.n=0;return 3}if(w.n==2)return w.u==2?2:1}else if(m>1.1){w.a=c;w.n=0}else if(!w.s){if(m>.15){w.a=c;w.s=g}}else if(g==w.s)w.a=c;
 return 0}
function trick(p,art){const t=p.team,b=G.ball;if(p.tt>0&&p.tr<4||p.dr>0||p.stun>0||b.z>2||G.phase!='play'||G.tick<(G.tp?.[t]||0))return;const vorn=on().filter(q=>q.team!=t&&q.stun<=0&&q.slide<=0).map(q=>({q,d:dist(p,q)})).filter(e=>e.d<46&&((e.q.x-p.x)*p.dx+(e.q.y-p.y)*p.dy)/(e.d||1)>.1).sort((a,b)=>a.d-b.d)[0];
 // Übersteiger nur, wenn auch jemand da ist, der darauf hereinfallen kann
 if(art==1&&!vorn)return;G.tp??=[0,0];p.tr=art;p.tt=art==2?36:24;G.tp[t]=G.tick+(art==2?200:130);sfx.kniff(art);
 const klappt=q=>G.ueb||rnd()<(human(q.team)?.45:[.8,.65,.45][G.level])*(q.n?1:.6);
 if(art==2){p.sprint=1;p.vx=p.dx*1.35;p.vy=p.dy*1.35;if(!G.ueb&&rnd()<.12){p.tt=0;b.owner=b.to=-1;b.vx=p.dx*1.9;b.vy=p.dy*1.9;b.vz=1.6;b.z=2;p.cd=16;return}}else p.sprint=Math.min(1,p.sprint+.5);
 if(vorn&&klappt(vorn.q)){const q=vorn.q;q.stun=art==2?26:20;q.ak=0;q.vx=-q.dx*.3+p.dy*.5;q.vy=-q.dy*.3-p.dx*.5}}
/* ---------- Zweikampf ----------
   Laufen zwei Spieler Seite an Seite, drücken sie Schulter gegen Schulter. G.zk zählt mit: Bei +1 gewinnt der Verteidiger den Ball,
   bei -1 strauchelt er. Wer mit Ball vom Gegner weg lenkt, schirmt ab, wer als Verteidiger auf ihn zu lenkt, drückt stärker.
   Von hinten wird auch mal am Trikot gezogen, das pfeift der Schiedsrichter oft ab.
   p.tr 4 und 5 Schulter links oder rechts, 6 zieht am Trikot, 7 wird gezogen. */
function duell(inp){const b=G.ball,o=b.owner>=0?G.pl[b.owner]:null;if(!o||!o.n||b.hand||b.std||b.safe>0||G.phase!='play'||o.dr>0||o.tt>0&&o.tr<4||o.stun>0){G.zk=0;return false}
 let g=null,gd=14.5;for(const q of on())if(q.team!=o.team&&q.n&&!(q.stun>0)&&!(q.slide>0)&&!(q.cd>0)){const d=dist(q,o);if(d<gd){gd=d;g=q}}
 if(!g){G.zk=(G.zk||0)*.985;return false}
 const dx=(g.x-o.x)/(gd||1),dy=(g.y-o.y)/(gd||1),vo=hyp(o.vx,o.vy),vg=hyp(g.vx,g.vy),vorn=dx*o.dx+dy*o.dy,le=p=>human(p.team)&&G.sel[p.team]==p.i?inp[p.team]:null,io=le(o),ig=le(g);
 if(vo<.45||vg<.35)return false;
 if(vorn<-.72){// der Gegner hängt hinten dran
  if(!(g.tt>0)&&!(o.tt>0)&&rnd()<(ig?.006:[.004,.006,.008][G.level])&&G.tick>(G.zp||0)){G.zp=G.tick+1100;g.tr=6;o.tr=7;g.tt=o.tt=26;g.hard=.2}
  if(g.tr==6&&g.tt==8&&rnd()<.55){foul(g,o,true);return true}return false}
 if(Math.abs(vorn)>.72)return false;
 // Seite an Seite
 const seite=Math.sign(o.dx*dy-o.dy*dx)||1,weg=io?-(io.x*dx+io.y*dy):.15,hin=ig?-(ig.x*dx+ig.y*dy):G.mode=="two"||G.mode=="net"?.4:[.26,.42,.62][G.level];
 if(!(o.tt>0&&o.tr>5)){o.tr=seite>0?5:4;o.tt=9}const sg=Math.sign(g.dx*-dy-g.dy*-dx)||1;g.tr=sg>0?5:4;g.tt=9;
 G.zk=clamp((G.zk||0)+(hin-Math.max(-.3,weg)*.8+(g.sprint-o.sprint)*.25+(rnd()-.5)*1.5+(human(o.team)?[-.12,-.02,.08][G.mode=='one'?G.level:1]:0))*.12,-1.2,1.2);
 const k=.10+.05*Math.abs(Math.sin(G.tick*.35));o.x-=dx*k*(1+G.zk);o.y-=dy*k*(1+G.zk);g.x+=dx*k*(1-G.zk);g.y+=dy*k*(1-G.zk);if(G.tick%16==0)sfx.rempel();
 if(G.zk>=1){G.zk=0;o.stun=13;o.ak=o.tt=0;o.cd=26;give(g);b.safe=24;sfx.steal()}
 else if(G.zk<=-1){G.zk=0;g.stun=14;g.ak=g.tt=0;g.cd=40;g.vx-=dx*.2;g.vy-=dy*.2;o.sprint=1}
 return false}
function sitDown(p,n){p.stun=n;p.ak=3;p.air=p.slide=p.dr=0;p.vx*=.3;p.vy*=.3;G.charge[p.team]=0}
// Schwindlig: torkelt im Kreis und setzt sich am Ende oft hin
function dizzy(p,n,k){sitDown(p,n);p.ak=4;p.cd=n+10;sfx.wirr(k)}
function taumel(p){const a=G.tick*.15+p.i,q=.62;p.dx=Math.cos(a);p.dy=Math.sin(a);p.vx=p.dx*q;p.vy=p.dy*q;if(p.stun==22&&rnd()<.6){p.ak=3;sfx.plumps(1)}}
function dribble(p){const t=p.team,b=G.ball;if(p.dr>0)return;if(G.dc[t]>G.tick){if(rnd()<.5)return;p.cd=60;b.owner=b.to=-1;b.vx=p.dx*1.5;b.vy=p.dy*1.5;b.vz=1;b.z=1;sitDown(p,62);sfx.plumps(2);return}
 p.dr=72*SPEED[G.sp]|0;p.dk=0;G.dc[t]=G.tick+(300*SPEED[G.sp]|0);sfx.trick()}
function outwit(o){for(const q of on())if(q.team!=o.team&&q.n&&!(o.dk>>q.i&1)&&!(q.stun>0)&&!(q.slide>0)&&dist(q,o)<27){o.dk|=1<<q.i;
  if(G.ueb||rnd()<(human(q.team)?.4:[.8,.6,.42][G.level])){dizzy(q,human(q.team)?42:66,1);o.dk=65535;return}}}
function shoot(p,ty,pow){if(pow>.55&&!(p.bt>0)&&G.mode!='demo'&&rnd()<.09){p.bt=420;sfx.schuh()}G.st[2+p.team]++;const g=adir(p.team)>0?R:L;const fest=typ(p)==2?1.1:1;G.vt=null;kick(p,g-p.x,ty-p.y,(3.1+pow*2.3)*fest,(.5+pow*1.5)/fest);G.sch=G.tick;G.sx=Math.abs((adir(p.team)>0?R:L)-p.x);
 // Schnitt: Der Ball startet weiter außen und dreht sich in die Ecke, je gefühlvoller, desto stärker.
 // Der Flug wird vorausgerechnet, damit er trotz Bogen und Rasenbremse am gewünschten Punkt ankommt
 const b=G.ball,n=Math.abs(g-p.x)/Math.max(.5,Math.abs(b.vx)),bogen=clamp((n-14)/22,0,1)*(1-pow*.7)*13;if(bogen<1)return;
 const cv=-(Math.sign(ty-MY)||1)*8*bogen/(n*n);let x=b.x,z=b.z,vx=b.vx,vz=b.vz,c=cv,weg=0,m=1,ab=0,w=0;const v0=hyp(b.vx,b.vy);
 for(let i=0;i<160&&(g-x)*b.vx>0;i++){w+=c;x+=vx;weg+=m;ab+=w;z+=vz;vz-=.11;if(z<=0){let f;c*=.93;z=0;if(vz<-.5)[vz,f]=prall(vz,0);else{vz=0;f=rollK(v0*m)}vx*=f;m*=f;w*=f}}
 b.cv=cv;b.vy=(ty-b.y-ab)/weg}
function lunge(p,h=.15+rnd()*.35){if(p.slide>0||p.stun>0||p.cd>0)return;const b=G.ball,d=dist(p,b);if(human(p.team)&&d<46+h*24&&d>1){p.dx=(b.x+b.vx*6-p.x)/d;p.dy=(b.y+b.vy*6-p.y)/d;const m=hyp(p.dx,p.dy)||1;p.dx/=m;p.dy/=m}p.hard=h;p.slide=(13+h*12)*(G.nass?1.3:1)|0;p.fc=0;p.cd=38+h*34|0;p.vx=p.dx*(2.4+h*1.3);p.vy=p.dy*(2.4+h*1.3)}
/* ---------- Einwurf ----------
   Der Spieler steht hinter der Linie und hält den Ball über dem Kopf. Lenken verschiebt den Zielkreis frei auf dem Rasen,
   drücken wirft genau dorthin. Ohne Lenken bleibt der Kreis beim nächsten Mitspieler. */
const WEIT=205;
function einwurf(t,x,y){const p=near(t,x,y),b=G.ball,s=y<MY?1:-1;restart('Einwurf '+NAMES[t],p,x,y<MY?T-3:B+3);G.timer=80;b.hand=1;b.y=p.y;b.z=0;p.dx=adir(t)*.45;p.dy=s*.89;p.face=adir(t);b.zi=-1;b.zx=clamp(x+p.dx*70,L+10,R-10);b.zy=y+p.dy*70}
function wirf(p){const b=G.ball,q=on().filter(q=>q.team==p.team&&q.n&&q!=p).sort((a,c)=>hyp(a.x-b.zx,a.y-b.zy)-hyp(c.x-b.zx,c.y-b.zy))[0],nah=q&&hyp(q.x-b.zx,q.y-b.zy)<70?q:null;
 const x=clamp(b.zx,L+8,R-8),y=clamp(b.zy,T+8,B-8),d=hyp(x-p.x,y-p.y)||1,k=22+d*.13;p.dx=(x-p.x)/d;p.dy=(y-p.y)/d;
 b.owner=-1;b.hand=0;b.x=p.x;b.y=p.y<MY?T+2:B-2;b.z=21;b.vx=(x-b.x)/k;b.vy=(y-b.y)/k;b.vz=-15/k+.055*k;b.safe=0;b.to=nah?nah.i:-1;if(nah)G.sel[p.team]=nah.i;p.cd=34;G.lk=p.i;G.last=p.team;G.charge[p.team]=0;sfx.wurf()}
function wurfStep(p,inp){const b=G.ball,t=p.team,s=p.y<MY?1:-1;p.vx=p.vy=0;b.hold++;b.safe=20;
 const l=on().filter(q=>q.team==t&&q.n&&q!=p).sort((a,b)=>dist(a,p)-dist(b,p));
 if(!inp){if(b.hold<8)b.zi=(l[rnd()<.7?0:1]||l[0])?.i??-1}
 else if(inp.x||inp.y){b.zi=-2;b.lauf=Math.min(1,(b.lauf||0)+.05);const v=.9+1.7*b.lauf;b.zx+=inp.x*v;b.zy+=inp.y*v}
 else{b.lauf=0;if(b.zi==-1&&l[0])b.zi=l[0].i;
  // Losgelassen dicht bei einem Mitspieler: Der Kreis rastet bei ihm ein und geht mit
  if(b.zi==-2){const q=l.find(q=>hyp(q.x-b.zx,q.y-b.zy)<13);if(q)b.zi=q.i}}
 if(b.zi>=0){const q=G.pl[b.zi];b.zx+=(q.x+q.vx*9-b.zx)*.3;b.zy+=(q.y+q.vy*9-b.zy)*.3}
 // Grenzen: im Feld, höchstens so weit, wie ein Einwurf fliegt
 b.zy=clamp(b.zy,T+8,B-8);b.zx=clamp(b.zx,L+8,R-8);{const d=hyp(b.zx-p.x,b.zy-p.y)||1;if(d>WEIT){b.zx=p.x+(b.zx-p.x)*WEIT/d;b.zy=p.y+(b.zy-p.y)*WEIT/d}p.dx+=((b.zx-p.x)/d-p.dx)*.25;p.dy+=((b.zy-p.y)/d-p.dy)*.25}
 if(!inp){if(b.hold>34)wirf(p);return}
 if(inp.hit||b.hold>420)wirf(p)}
/* ---------- Freistoß und Ecke ----------
   Der Ball ruht, bis geschossen wird; der Schütze steht dahinter und kann nicht loslaufen. b.std: 1 Freistoß, 2 Ecke.
   Lenken wählt die Richtung, tippen spielt kurz ab, halten schießt: nah am Tor direkt, vom Flügel und bei der Ecke als Flanke, sonst weit nach vorn.
   Währenddessen laufen die anderen in Stellung, der Gegner hält Abstand und stellt eine Mauer. */
const tor=t=>adir(t)>0?R:L;
const direkt=(t,x,y)=>Math.abs(tor(t)-x)<235&&Math.abs(y-MY)<Math.max(48,Math.abs(tor(t)-x)*.62);
function standard(art,t,x,y){const p=near(t,x,y),b=G.ball,d=adir(t);restart((art==2?'Ecke ':'Freistoß ')+NAMES[t],p,x,y);G.timer=10;b.std=art;b.va=rnd()*3|0;b.sx=x;b.sy=y;b.x=x;b.y=y;b.lauf=0;
 let dx=d,dy=0;if(art==2){dx=-d*.12;dy=y>MY?-1:1}else if(direkt(t,x,y)){dx=tor(t)-x;dy=MY-y}const m=hyp(dx,dy);p.dx=dx/m;p.dy=dy/m;p.face=d;p.x=x-p.dx*15;p.y=y-p.dy*15;aufstellen(p)}
/* Aufstellung beim direkten Freistoß: Jeder bekommt einmal einen festen Platz und bleibt dort, bis geschossen ist.
   G.mauer.l sind die Spieler der Mauer, sie steht neun Meter vor dem Ball und deckt die nähere Torecke. G.posten sind alle anderen. */
/* Eingeübte Ecken und Flanken-Freistöße: Vor dem Anlauf sammeln sich die Angreifer am Elfmeterpunkt, mit dem Anlauf startet jeder auf seinen Platz.
   Je Variante die Ziele der Nummern 5, 3, 4, 7 als [Abstand vom Tor, Seite (+ kurzer Pfosten)]. 0 kurz und lang besetzt, 1 gekreuzt, 2 alle kurz und der Letzte frei im Rückraum */
const ECKE=[{5:[24,20],3:[27,-24],4:[36,-2],7:[66,8]},{5:[27,-24],3:[36,2],4:[23,21],7:[60,-16]},{5:[25,18],3:[34,14],4:[29,-16],7:[74,-8]}];
const flanke=()=>{const b=G.ball,g=tor(G.pl[b.owner>=0?b.owner:0].team);return b.std==2||Math.abs(b.sy-MY)>70&&Math.abs(g-b.sx)<250};
const eckZiel=(p,t)=>{const z=ECKE[G.ball.va||0][p.n],s=G.ball.sy>MY?1:-1;return z&&[tor(t)-adir(t)*z[0],MY+s*z[1]]};
// Hereingabe auf den Läufer, dessen Ziel am besten zur Kraft passt: wenig Kraft kurzer Pfosten, viel Kraft langer Pfosten, Variante 2 auf den Rückraum
function hereingabe(p,c){const b=G.ball,t=p.team,s=b.sy>MY?1:-1,y=MY+s*(20-44*c),l=on().filter(q=>q.team==t&&q!=p&&eckZiel(q,t)&&q.stun<=0).map(q=>({q,z:eckZiel(q,t)}));if(!l.length)return cross(p,c);
 const a=b.va==2&&!human(t)?l.find(a=>a.q.n==7):null,w=a||l.sort((a,z)=>Math.abs(a.z[1]-y)-Math.abs(z.z[1]-y))[0],n=26+hyp(w.z[0]-b.x,w.z[1]-b.y)*.17;
 // wer nicht rechtzeitig ankommt, bekommt den Ball etwas entgegen
 const e=hyp(w.z[0]-w.q.x,w.z[1]-w.q.y),k=clamp(e/(n*1.35),0,1)<1?0:.35;for(const o of l){o.q.lx=o.z[0];o.q.ly=o.z[1];o.q.lauf=n+8}
 loft(p,w.z[0]+(w.q.x-w.z[0])*k+(rnd()-.5)*9,w.z[1]+(w.q.y-w.z[1])*k+(rnd()-.5)*9,w.q)}
function aufstellen(k){const b=G.ball,t=k.team,d=adir(t),g=tor(t),s=b.sy>MY?1:-1;G.mauer=G.posten=null;if(b.std!=1||!direkt(t,b.sx,b.sy))return;
 const mx=g-b.sx,my=MY+s*9-b.sy,m=hyp(mx,my)||1,ux=mx/m,uy=my/m,X=b.sx+ux*50,Y=b.sy+uy*50,frei=q=>on().filter(o=>o.team==q&&o.n&&o!=k&&!(human(q)&&q!=t&&G.sel[q]==o.i)),ab=frei(1-t),an=frei(t);
 const l=ab.sort((a,z)=>hyp(a.x-X,a.y-Y)-hyp(z.x-X,z.y-Y)).splice(0,Math.min(ab.length-1,Math.abs(b.sy-MY)<75?4:3)).sort((a,z)=>(a.y-z.y)*ux-(a.x-z.x)*uy);
 G.mauer={t:34,p:{}};l.forEach((p,i)=>{const w=(i-(l.length-1)/2)*7.4;G.mauer.p[p.i]=[X-uy*w,Y+ux*w]});
 G.posten={};const nimm=(L0,x,y)=>{if(!L0.length)return;let j=0;L0.forEach((p,i)=>{if(hyp(p.x-x,p.y-y)<hyp(L0[j].x-x,L0[j].y-y))j=i});G.posten[L0.splice(j,1)[0].i]=[x,y]};
 const P=[[g-d*42,MY-s*24],[g-d*48,MY+s*27],[g-d*66,MY-s*4],[b.sx-d*4,b.sy-s*46],[b.sx-d*74,MY+s*30],[b.sx-d*118,MY-s*40]];P.forEach(([x,y])=>nimm(an,x,y));P.slice(0,3).forEach(([x,y])=>nimm(ab,x+d*9,y));for(const p of ab)G.posten[p.i]=[b.sx+d*20,MY-s*60]}
// Mauer und feste Plätze anlaufen, dann ruhig stehen und zum Ball schauen
function stehPlatz(p){const b=G.ball,M0=G.mauer;if(!M0||p.slide>0||p.stun>0||p.air>0)return false;const w=M0.p[p.i],z=w||b.std&&G.posten?.[p.i];if(!z||!b.std&&M0.t<=0)return false;
 const dx=z[0]-p.x,dy=z[1]-p.y,e=hyp(dx,dy),bx=b.sx-p.x,by=b.sy-p.y,m=hyp(bx,by)||1;if(e>1.2){const v=Math.min(1.35,e*.16)*(w?1.15:1);let ux=dx/e,uy=dy/e;
  // Wer nicht zur Mauer gehört, geht außen um sie herum
  if(!w){const L=Object.values(M0.p),cx=L.reduce((a,q)=>a+q[0],0)/L.length,cy=L.reduce((a,q)=>a+q[1],0)/L.length,ax=cx-p.x,ay=cy-p.y,vor=ax*ux+ay*uy,quer=ax*uy-ay*ux,R=L.length*3.7+13;
   if(vor>-6&&vor<Math.min(e,60)&&Math.abs(quer)<R){const o=quer>0?1:-1,k=clamp((R-Math.abs(quer))/12,0,1.6)*(vor<R+8?1.5:.7),X=ux-uy*o*k,Y=uy+ux*o*k,n=hyp(X,Y)||1;ux=X/n;uy=Y/n}}
  p.vx+=(ux*v-p.vx)*.3;p.vy+=(uy*v-p.vy)*.3}else p.vx=p.vy=0;
 const s=e>14?[dx/e,dy/e]:[bx/m,by/m];p.dx+=(s[0]-p.dx)*.25;p.dy+=(s[1]-p.dy)*.25;const n=hyp(p.dx,p.dy)||1;p.dx/=n;p.dy/=n;p.sprint=0;return true}
const mauerBits=()=>{let n=0;if(G.mauer&&(G.ball.std||G.mauer.t>0))for(const i in G.mauer.p)if(hyp(G.pl[i].x-G.mauer.p[i][0],G.pl[i].y-G.mauer.p[i][1])<4)n|=1<<i;return n};
// Schuss über oder um die Mauer: der Flug wird so gewählt, dass der Ball mit Schnitt am Ziel ankommt
function freiSchuss(p,ty,c,err){G.st[2+p.team]++;const b=G.ball,g=tor(p.team),v=4.1+c*.95,y=ty+(rnd()-.5)*err,e=hyp(g-b.x,y-b.y),n=e/v,z=5+c*13+(c>.86?rnd()*17:0),cv=-(Math.sign(ty-MY)||1)*clamp((n-14)/20,0,1)*72/(n*n);
 kick(p,g-b.x,y-b.y,v,(z-1)/n+.055*n);b.vy-=cv*n/2;b.cv=cv;b.to=-1;
 // Die Mauer nimmt dem Torwart die Sicht, er reagiert später
 G.blind=G.tick+n*(human(p.team)?.17+c*.22:.31+c*.22)}
function standardStep(p,inp){const b=G.ball,t=p.team,d=adir(t),eck=b.std==2,nah=!eck&&direkt(t,b.sx,b.sy),fl=eck||Math.abs(b.sy-MY)>70&&Math.abs(tor(t)-b.sx)<250;b.hold++;b.safe=20;
 // Anlauf, dann Schuss
 if(b.lauf){const c=b.c,ex=b.sx-p.x,ey=b.sy-p.y,m=hyp(ex,ey)||1;if(m>6){p.vx=ex/m*1.7;p.vy=ey/m*1.7;return}
  p.vx=p.vy=0;p.x=b.sx-p.dx*5;p.y=b.sy-p.dy*5;const ix=p.dx,iy=p.dy;
  if(c<=0){const q=b.ex||b.ey?passZiel(p,b.ex,b.ey):eck?on().filter(o=>o.team==t&&o.n&&o!=p).sort((a,z)=>dist(a,b)-dist(z,b))[0]:passZiel(p,ix,iy);if(q){passTo(p,q);if(nah&&!inp)q.eins=70,q.ec=.2+rnd()*.4}else kick(p,ix,iy,3,1);nachlaufen(p)}
  else if(nah&&ix*d>.1)freiSchuss(p,MY+(Math.abs(b.ey)>.3?Math.sign(b.ey):b.sy>MY?-1:1)*21,c,inp?7+c*7:lv(t).err*.55+c*6);
  else if(fl&&(eck||ix*d>-.3)){hereingabe(p,c);G.fk=G.tick+130}else longBall(p,ix,iy,c);p.cd=30;return}
 const los=c=>{b.lauf=1;b.c=c;b.ex=inp?inp.x:0;b.ey=inp?inp.y:rnd()<.5?-1:1;G.charge[t]=0};
 if(!inp){if(b.hold==40&&!eck&&!nah){const w=(rnd()-.5)*1.4;p.dx=d*Math.cos(w);p.dy=Math.sin(w)}if(b.hold>(eck||fl?165:nah?120:85))los(eck?rnd()<.8?.1+rnd()*.9:0:nah?rnd()<.8?.25+rnd()*.55:0:rnd()<.5?.2+rnd()*.6:0)}
 else{if((inp.x||inp.y)&&!(nah&&G.charge[t])){let x=inp.x,y=inp.y;
   // vor dem Tor zeigt hoch oder runter auf die Torecken, nur wer weg vom Tor lenkt, dreht den Schützen dorthin
   if(nah&&x*d>-.35){x=tor(t)-b.sx;y=MY+(Math.abs(y)>.3?Math.sign(y)*21:0)-b.sy}const m=hyp(x,y);p.dx+=(x/m-p.dx)*.16;p.dy+=(y/m-p.dy)*.16;const k=hyp(p.dx,p.dy)||1;p.dx/=k;p.dy/=k}
  if(inp.hit)G.charge[t]=1;const c=G.charge[t];if(c&&inp.act&&c<36)G.charge[t]=c+1;else if(c||b.hold>500)los(c<9?0:(c-8)/28)}
 // Der Schütze geht um den Ball herum, je mehr Kraft, desto weiter der Anlauf
 const a=15+Math.min(8,G.charge[t]*.25),x=b.sx-p.dx*a,y=b.sy-p.dy*a;p.vx=clamp((x-p.x)*.2,-1.1,1.1);p.vy=clamp((y-p.y)*.2,-1.1,1.1)}
// Stellung der anderen bei Freistoß und Ecke; liefert true, wenn der Spieler hier eine Aufgabe hat
function stellung(p,own){const b=G.ball,t=own.team,d=adir(t),g=tor(t),att=p.team==t,q=lv(p.team),s=b.sy>MY?1:-1,
  // kurz anspielbar: der nächste Mitspieler hinten kommt entgegen
  kurz=on().filter(o=>o.team==t&&o.n&&o!=own&&(b.std==1||o.n<4)).sort((a,z)=>dist(a,b)-dist(z,b))[0];
 if(att&&p==kurz&&b.std==2){goTo(p,g-d*48,b.sy-s*26,1.6*q.sp);return true}
 const fl=flanke();
 if(fl&&att&&p.n>2&&p.n!=6){const z=eckZiel(p,t),i=[3,5,4,7].indexOf(p.n),lauf=b.lauf&&b.c>0,w=Math.sin(G.tick*.05+p.i*2.3);if(lauf)goTo(p,z[0],z[1],1.5*Math.max(.9,q.sp));else goTo(p,g-d*(66+(i%2)*13+w*4),MY+s*(24-i*15+w*3),1.55*Math.max(.9,q.sp));return true}
 if(fl&&p.n>2&&p.n!=6){const w=.5+.5*Math.sin(G.tick*.03+p.i*2),x=g-d*((p.n==5?40:p.n==3?56:p.n==7?104:70)+(att?w*10:-9)),y=MY+s*((p.n==5?-6:p.n==3?-26:22)+(att?0:-3));goTo(p,x,y,(att?1.55:1.45)*Math.max(.9,q.sp));return true}
 if(fl&&!att){goTo(p,g-d*(p.n==1?30:62),MY+s*(p.n==1?24:52),1.25*q.sp);return true}
 return false}
/* ---------- Hohe Bälle ---------- */
// Zeit, bis der Ball auf Höhe z herunterkommt
const fall=(b,z=14)=>(b.vz+Math.sqrt(Math.max(0,b.vz*b.vz+.22*(b.z-z))))/.11;
const high=b=>b.owner<0&&(b.z>9||b.vz>.7);
const lead=(p,b)=>high(b)?fall(b):Math.min(24,dist(p,b)/3);
// Zeit bis zum frühesten Punkt, an dem der Spieler den eigenen Pass erreicht, ohne stehen zu bleiben
function treff(p,b){if(high(b))return fall(b);const v=hyp(b.vx,b.vy);let m=1,w=0;for(let t=1;t<60;t++){w+=m;m*=rollK(v*m);if(t%3)continue;if(hyp(b.x+b.vx*w-p.x,b.y+b.vy*w-p.y)<=t*1.3+5)return w}return lead(p,b)}
// hoher Ball auf einen Punkt: kommt in Kopfhöhe an
function loft(p,x,y,to){const d=hyp(x-p.x,y-p.y),t=clamp(26+d*.17,34,74),b=G.ball;kick(p,x-p.x,y-p.y,d/t,(15-b.z)/t+.055*t);b.rs=.7;b.to=to?to.i:-1;if(to?.n)G.sel[p.team]=to.i}
function cross(p,c){const d=adir(p.team),g=d>0?R:L,side=p.y>MY?1:-1,x=g-d*50,y=MY+side*(20-44*c),q=on().filter(q=>q.team==p.team&&q.n&&q!=p).sort((a,b)=>hyp(a.x-x,a.y-y)-hyp(b.x-x,b.y-y))[0];const m=q&&hyp(q.x-x,q.y-y)<70?.45:0;loft(p,x+(m?(q.x-x)*m:0),y+(m?(q.y-y)*m:0),q)}
function longBall(p,dx,dy,c){const far=100+c*210,m=hyp(dx,dy)||1,l=on().filter(q=>q.team==p.team&&q.n&&q!=p).map(q=>{const d=dist(p,q);return{q,d,cs:((q.x-p.x)*dx+(q.y-p.y)*dy)/d/m}}).filter((a,i,l)=>a.d>60&&a.cs>(l.some(o=>o.cs>.75&&o.d>60)?.75:.4)).sort((a,b)=>Math.abs(a.d-far)-Math.abs(b.d-far))[0];
 if(l){const t=26+l.d*.17;loft(p,clamp(l.q.x+l.q.vx*t*.6,L+12,R-12),clamp(l.q.y+l.q.vy*t*.6,T+10,B-10),l.q)}else loft(p,clamp(p.x+dx/m*far,L+12,R-12),clamp(p.y+dy/m*far,T+10,B-10),null)}
/* Ball in der Luft, eine Taste: Hoch kommt der Kopfball, im vollen Lauf mit dem Ball vor sich der Flugkopfball, hüfthoch der Volley,
   vom Tor weg gelenkt selten der Fallrückzieher. p.ak 1 Kopf, 2 Fallrückzieher, 5 Volley, 6 Flugkopfball */
function airKick(p,inp){const b=G.ball,d=adir(p.team),g=d>0?R:L,gd=Math.abs(g-p.x),q=lv(p.team),ix=inp?.x||0,iy=inp?.y||0,front=gd<205&&Math.abs(p.y-MY)<112,weg=ix||iy?ix*d<-.4:p.dx*d<-.5&&rnd()<.12,z=b.z,
  // Fallrückzieher bleibt etwas Besonderes: nah am Tor, bewusst vom Tor weg gelenkt und höchstens alle 40 Sekunden
  bike=front&&weg&&gd<190&&gd>18&&Math.abs(p.y-MY)<95&&G.tick>(G.frz||0),volley=!bike&&z<16.5,
  flug=!bike&&!volley&&front&&gd<150&&gd>14&&p.vx*d>.75&&((b.x-p.x)*d>4||rnd()<.3);p.want=0;if(bike)G.frz=G.tick+2400;
 if(front){G.st[2+p.team]++;const wild=volley?1.5:flug?.9:1,ty=MY+(Math.abs(iy)>.3?Math.sign(iy)*20:(G.pl[(1-p.team)*M].y>MY?-17:17))+(rnd()-.5)*(q.err*.8*wild+(G.fk>G.tick?46:0)),v=(bike?5:G.fk>G.tick?3.6:volley?4.8:flug?4.5:4.1)*(volley&&typ(p)==2?1.08:1),t=hyp(g-p.x,ty-p.y)/v;kick(p,g-p.x,ty-p.y,v,((volley?6+rnd()*rnd()*22:7)-z)/t+.055*t);b.to=-1;G.sch=G.tick;G.sx=Math.abs((adir(p.team)>0?R:L)-p.x);G.msg=bike?'Fallrückzieher!':volley?'Volley!':flug?'Flugkopfball!':'Kopfball!';G.fl=55}
 else{pass(p,ix||iy?ix:d,ix||iy?iy:0);b.z=z;b.vz=.6}
 p.ak=bike?2:volley?5:flug?6:1;p.air=bike?30:flug?26:volley?18:20;if(bike)p.face=-d;if(flug){p.vx=p.dx*1.9;p.vy=p.dy*1.9}}
/* Lupfer: Kommt der Torwart weit heraus, hebt ein kurzer Druck den Ball über ihn ins Tor. Liefert false, wenn die Lage nicht passt */
function lupfer(p,ty){const b=G.ball,d=adir(p.team),g=d>0?R:L,k=G.pl[(1-p.team)*M],gd=(g-b.x)*d,kd=(k.x-b.x)*d,raus=(g-k.x)*d;if(k.out||raus<24||gd<42||gd>190||kd<9||kd>95||Math.abs(k.y-b.y-(ty-b.y)*kd/gd)>17)return false;
 const q=lv(p.team),y=MY+clamp((ty-MY)*.6,-17,17)+(rnd()-.5)*q.err*.5,D=hyp(g-b.x,y-b.y),t=clamp(D/2.6,34,62),ziel=11+(rnd()-.5)*28,vz=(ziel-1)/t+.055*t,u=t*kd/gd;if(1+vz*u-.055*u*u<20)return false;
 G.st[2+p.team]++;G.vt=null;kick(p,g-b.x,y-b.y,D/t,vz);b.rs=1;b.to=-1;G.sch=G.tick;G.sx=Math.abs((adir(p.team)>0?R:L)-p.x);G.blind=G.tick+18;G.msg='Lupfer!';G.fl=55;return true}
// Abstauber: Nach Parade, Pfosten oder Latte liegt der Ball kurz frei vor dem Tor, der Erste am Ball schießt sofort
const staub=p=>G.ab>G.tick&&Math.abs((adir(p.team)>0?R:L)-p.x)<95&&Math.abs(p.y-MY)<70;
// Schuss mit der ersten Berührung: vorgemerkt mit p.eins, solange der Pass noch unterwegs ist
function direktSchuss(p,inp){const d=adir(p.team),g=d>0?R:L,gd=Math.abs(g-p.x),ab=staub(p),iy=inp?.y||0;p.eins=0;if(gd>205||Math.abs(p.y-MY)>95)return;G.ball.an=0;
 const q=lv(p.team);shoot(p,MY+(Math.abs(iy)>.3?Math.sign(iy)*21:G.pl[(1-p.team)*M].y>MY?-18:18)+(rnd()-.5)*q.err*(ab?1:1.9),clamp((p.ec||0)+.35,.35,.95));G.msg=ab?'Abstauber!':'Direktabnahme!';G.fl=55}

/* Spielertypen je Rückennummer: 1 schnell, 2 schussstark, 3 dribbelstark. Die 10 unterscheidet sich von Mannschaft zu Mannschaft */
const typ=p=>p.n==3?1:p.n==5?2:p.n==4?3:p.n==7?[2,3,1][G.tm[p.team]%3]:0;
function run(p,dx,dy,s){const d=hyp(dx,dy);if(d>.01){p.dx=dx/d;p.dy=dy/d;if(Math.abs(dx/d)>.2)p.face=Math.sign(dx);}const h=hyp(p.vx,p.vy),gerade=d>.9&&h>.8&&(p.vx*p.dx+p.vy*p.dy)/h>.97;
 // Sprint von selbst: Wer geradeaus läuft, wird schneller, verliert dafür Wendigkeit
 const y=typ(p);p.sprint=gerade?Math.min(1,p.sprint+(y==1?.024:.016)):p.sprint*.9;
 const k=(d>.01?Math.min(1,d):0)*s*(G.ball.owner==p.i?p.dr>0?1.02:p.tt>0?p.tr<3?1.08:p.tr==7?.62:.9:y==3?.94:.9:1)*(1+p.sprint*(y==1?.23:.15)),z=.22-p.sprint*.07+(y==3?.06:0);p.vx+=(p.dx*k-p.vx)*z;p.vy+=(p.dy*k-p.vy)*z}
const goTo=(p,x,y,s)=>{const dx=x-p.x,dy=y-p.y,d=hyp(dx,dy);d<3?run(p,0,0,0):run(p,dx/Math.max(d,12),dy/Math.max(d,12),s)};

const luft=[0,0];
function humanStep(t,inp){const p=G.pl[G.sel[t]],b=G.ball,tw=b.owner>=0&&!G.pl[b.owner].n&&G.pl[b.owner].team==t,idle=!inp.x&&!inp.y,mine=b.owner==p.i,foe=b.owner>=0&&G.pl[b.owner].team!=t;
 if(p.slide>0||p.stun>0||p.air>0){if(!tw)G.charge[t]=0;return}
 if(!mine)G.wg[t]={};else{let w=wiggle(t,inp);if(G.ueb)w=ueben.merk(w,G.wg[t],p,inp);if(w==3)dribble(p);else if(w){const m=hyp(inp.x,inp.y);p.dx=inp.x/m;p.dy=inp.y/m;trick(p,w)}if(p.stun>0)return}
 const k=b.to==p.i&&b.owner<0?treff(p,b):lead(p,b),lx=b.x+b.vx*k,ly=b.y+b.vy*k,ld=hyp(lx-p.x,ly-p.y),up=high(b);
 // ohne Eingabe läuft der Spieler dem Ball entgegen, bei hohen Bällen zum Landepunkt
 if(idle&&!mine&&(foe||b.owner<0))goTo(p,lx,ly,1.4);else{run(p,inp.x,inp.y,1.45);if(up&&b.to==p.i&&ld<60&&ld>2){p.x+=(lx-p.x)/ld*.55;p.y+=(ly-p.y)/ld*.55}}
 // Hat der eigene Torwart den Ball, gehört die Taste seinem Abwurf
 if(tw)return;
 // Kopfball nur, wenn erst in der Luft gedrückt wird. Wer die Taste vom Abwurf oder langen Ball noch hält, nimmt den Ball an
 if(!up||!inp.act&&!inp.hit)luft[t]=0;if(up){G.charge[t]=0;if(inp.hit)luft[t]=1;if(luft[t]&&(ld<75||b.to==p.i))p.want=24;return}
 // Laden beginnt nur mit einem neuen Druck und endet, wenn der Ball den Besitzer wechselt
 const kind=mine?1:2;if(inp.hit){G.charge[t]=1;G.ck[t]=kind}
 let ch=G.charge[t];if(!ch)return;if(G.ck[t]!=kind){G.charge[t]=0;return}
 if(inp.act&&ch<46){G.charge[t]=ch+1;return}
 G.charge[t]=0;const c=clamp((ch-8)/28,0,1),tap=ch<9;
 // Kommt ein Pass oder liegt ein Abpraller vor dem Tor, merkt der Druck den Direktschuss vor
 if(!mine&&!foe&&(b.to==p.i||staub(p))&&Math.abs((adir(t)>0?R:L)-p.x)<205){p.eins=34;p.ec=c;return}
 if(!mine){if(foe||b.to!=p.i)lunge(p,tap?.15:.25+c*.75);return}
 const d=adir(t),g=d>0?R:L,gd=Math.abs(g-p.x),dy=Math.abs(p.y-MY);
 if(!tap&&gd<250&&(dy>70||gd<34&&dy>36))cross(p,c);
 else if(p.dx*d>(tap?.35:.1)&&dy<(tap?105:75)&&gd<(tap?175:270)){// Mit Lenken in die gewählte Ecke, ohne Lenken auf die Seite, die der Torwart offen lässt
  const ky=G.pl[(1-t)*M].y-MY,ty=MY+(Math.abs(inp.y)>.3?Math.sign(inp.y)*(19+rnd()*10):(Math.abs(ky)>2?-Math.sign(ky):p.y>MY?-1:1)*(15+rnd()*9));if(c<.45&&lupfer(p,ty))return;shoot(p,ty,tap?clamp(.2+gd/500,.25,.55):.45+c*.55);if(c>.82)b.vz+=1.1*(c-.82)/.18*(.6+rnd()*.6)}
 else if(tap)pass(p,p.dx,p.dy);else longBall(p,p.dx,p.dy,c)}

// Vorteil: Bleibt der Gefoulte im Angriff am Ball, läuft das Spiel weiter. Geht der Ball gleich danach verloren, wird doch gepfiffen
function vorteil(p,o,behind){const b=G.ball;if(G.mode=='demo'||p.hard>.6||G.vt||inBox(p.team,b.x,b.y)||(o.x-320)*adir(o.team)<-20||rnd()>.65)return false;
 if(on().filter(q=>q.team!=o.team&&q.n&&q!=p&&dist(q,o)<34).length>1)return false;
 G.vt={p:p.i,t:o.team,h:p.hard,behind,o:o.i,x:b.x,y:b.y,n:100};o.stun=9;o.ak=0;o.sprint=.4;b.safe=26;p.cd=60;p.stun=Math.max(p.stun,26);p.slide=0;G.msg='Vorteil!';G.fl=100;return true}
function vorteilStep(){const v=G.vt,b=G.ball,k=G.pl[v.p],o=G.pl[v.o],own=b.owner>=0?G.pl[b.owner]:null;if(--v.n<=0||k.out||o.out){G.vt=null;return false}
 if(!(own?own.team!=v.t:G.last!=v.t))return false;G.vt=null;b.x=v.x;b.y=v.y;k.hard=v.h;foul(k,o,v.behind);G.nz-=G.foul.weh?1.5:0;G.foul.weh=0;o.stun=0;return true}
const inBox=(t,x,y)=>Math.abs(x-(adir(t)>0?L:R))<72&&Math.abs(y-MY)<66;
function foul(p,o,behind){G.st[6+p.team]++;const b=G.ball,q=rnd(),reds=G.pl.filter(x=>x.team==p.team&&x.out).length;const hd=p.hard;let card=q<(hd>.75?(behind?.35:.12):behind&&hd>.4?.05:0)?2:q<.04+hd*.55+(behind?.18:0)?1:0;if(card==1&&++p.yel>1)card=2;if(card==2&&reds>1)card=1;
 // Harte Grätschen verletzen den Gegner manchmal, höchstens drei Wechsel je Mannschaft
 const weh=G.mode!='demo'&&G.wech[o.team]<3&&rnd()<(hd<.35?.03:hd<.6?.13:.38)?(hd>.6?rnd()<.75:rnd()<.35)?2:1:0;
 G.nz+=.45+(card==2?1.4:card?.6:0)+(weh?1.5:0);G.foul={weh,z:0,p:p.i,o:o.i,x:clamp(b.x,L+10,R-10),y:clamp(b.y,T+10,B-10),card,pen:inBox(p.team,b.x,b.y)};G.phase='card';G.timer=card==2?380:card?130:95;b.owner=b.to=-1;b.vx=b.vy=b.vz=b.z=0;o.stun=999;o.ak=o.dr=p.dr=0;o.slide=p.slide=0;p.vx=p.vy=0;G.charge=[0,0];G.msg=card==2?'Rote Karte!':card?'Gelbe Karte!':'Foul!';sfx.whistle(card==2?2:1);sfx.steal();if(card==2){melde('shower',p.team,1,4);G.ein=[p.team,1]}else if(card&&!inBox(p.team,b.x,b.y))melde(G.ges.warn>=0&&G.tick-G.ges.warn<RUHE.warn*SEK()||rnd()<.5?'gelb':'warn',p.team,.9,3)}
// Der Torwart ist nicht unantastbar: Wer in ihn hineinläuft, bringt ihn ins Straucheln, oft wird das gepfiffen.
// Grätschen gegen ihn sind fast immer Foul. Einen gefangenen Ball lässt er dabei nicht los
function torwartFoul(inp){const b=G.ball;if(G.pen||b.hand||b.std)return false;for(const k of on())if(!k.n)for(const q of on()){if(q.team==k.team||!q.n||q.stun>0||dist(q,k)>12)continue;const hat=b.owner==k.i&&!b.fuss;
  if(q.slide>0){if(q.fc)continue;q.fc=1;if(hat||rnd()<.8){b.x=k.x;b.y=k.y;foul(q,k,false);return true}k.stun=26;continue}
  // Rempeln nur mit Absicht: selbst auf den Torwart zu lenken
  const e=human(q.team)&&G.sel[q.team]==q.i?inp[q.team]:null;if(!e||e.x*(k.x-q.x)+e.y*(k.y-q.y)<3||hyp(q.vx,q.vy)<.85||k.rem>G.tick||b.owner==q.i)continue;k.rem=G.tick+100;k.ak=0;k.stun=hat?13:14;k.vx=q.vx*1.3;k.vy=q.vy*1.3;sfx.steal();q.cd=20;
  if(rnd()<(hat?.55:.5)){q.hard=.2;b.x=k.x;b.y=k.y;foul(q,k,false);return true}}
 return false}
function afterFoul(){const f=G.foul,p=G.pl[f.p],t=1-p.team;if(f.weh&&!G.med){sanitaeter(G.pl[f.o],f.weh);return}G.med=null;G.pl[f.o].stun=0;if(f.card==2){p.out=1;p.x=p.y=-999;if(G.sel[p.team]==p.i)G.sel[p.team]=near(p.team,f.x,f.y).i}
 if(!f.pen){standard(1,t,f.x,f.y);return}
 elfmeter(t)}
/* ---------- Verletzung und Wechsel ----------
   Zwei Sanitäter laufen aufs Feld. v 1: der Spieler humpelt gestützt hinaus, v 2: er wird auf der Trage hinausgetragen.
   A Hinlaufen, 45 Schritte Behandlung, C Weg nach draußen; danach kommt der Neue an der Linie ins Spiel. Drücken überspringt. */
function sanitaeter(o,v){const y=o.y<MY?T-13:B+13;let x=clamp(o.x+(320-o.x)*.12,L+20,R-20);
 // an den Ersatzbänken vorbei
 if(y<MY)for(const c of[260,380])if(Math.abs(x-c)<34)x=x<c?c-34:c+34;const d=hyp(x-o.x,y-o.y)||1;G.med={o:o.i,v,t:0,x:o.x,y:o.y,ex:x,ey:y,A:clamp(d/3.2,30,62)|0,C:(v==2?clamp(d/1.25,70,125):clamp(d/.8,80,165))|0};G.phase='med';G.msg='Verletzung';G.charge=[0,0]}
const medOrt=m=>{const u=clamp((m.t-m.A-45)/m.C,0,1);return[m.x+(m.ex-m.x)*u,m.y+(m.ey-m.y)*u]};
function medStep(inp){const m=G.med,o=G.pl[m.o],t=o.team,neu=SPIELER[nameNr(G.tm[t],o.n,o.er+1)],alt=SPIELER[nameNr(G.tm[t],o.n,o.er)];m.t++;const[x,y]=medOrt(m);o.vx=o.vy=0;o.x=x;o.y=y;
 if(m.t==m.A+45+(m.C*.35|0))G.msg='Wechsel '+NAMES[t]+': '+neu+' für '+alt;
 for(const q of on())if(q!=o){q.vx=q.vy=0;const d=hyp(q.x-x,q.y-y)||1;if(d<32){q.x+=(q.x-x)/d*1.3;q.y+=(q.y-y)/d*1.3}}
 if(m.t<m.A+45+m.C&&!(m.t>25&&[0,1].some(t=>human(t)&&inp[t].hit)))return;
 // Der Neue übernimmt den Platz, Gelbe Karten des Alten zählen für ihn nicht
 G.wech[t]++;o.er++;o.yel=o.bt=o.stun=o.slide=o.air=o.dr=0;o.x=clamp(m.ex,L+8,R-8);o.y=clamp(m.ey,T+4,B-4);if(!o.n){o.x=adir(t)>0?L+10:R-10;o.y=MY}o.dx=o.face=adir(t);o.dy=0;afterFoul()}
/* ---------- Elfmeter ----------
   s 1: zielen, s 2: Anlauf, s 3: Ball unterwegs. Lenken wählt die Ecke, Halten die Kraft. Der Torwart springt beim Schuss,
   ein Mensch lenkt ihn in die Ecke. Auf dem Bild steht die Kamera hinter dem Schützen, links und rechts gelten also von dort. */
function elfmeter(t,wer){const d=adir(t),g=d>0?R:L,b=G.ball,k=wer||near(t,g-d*51,MY),c=[0,0];for(const q of on()){q.vx=q.vy=0;q.slide=q.stun=q.air=q.want=q.dr=0;q.dx=q.face=d;q.dy=0;
  if(!q.n){q.x=q.team==t?320-d*200:g-d*3;q.y=MY;if(q.team!=t)q.dx=q.face=-d}else if(q!=k){const i=c[q.team]++,s=(i+q.team)%2?1:-1;q.x=g-d*(82+(i>>1)*13+q.team*4);q.y=MY+s*(40+(i>>1)*16+q.team*9)}}
 k.x=g-d*76;k.y=MY-d*8;G.sel[t]=k.i;Object.assign(b,{x:g-d*51,y:MY,z:0,vx:0,vy:0,vz:0,owner:-1,to:-1,safe:0,hold:0,hand:0,std:0});G.charge=[0,0];G.last=t;G.pen={s:1,k:k.i,dv:0,aim:0,t:0,c:0,r:1};G.phase='restart';G.timer=75;G.msg='Elfmeter '+NAMES[t];melde('elfer',t,.15,2)}
function penStep(inp){const e=G.pen,p=G.pl[e.k],t=p.team,d=adir(t),b=G.ball,w=G.pl[(1-t)*M],q=inp[t];e.t++;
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
/* ---------- Elfmeterschießen ----------
   Nur im Turnier bei Unentschieden. Fünf Schützen je Mannschaft, danach entscheidet jedes Paar. Geschossen wird immer auf dasselbe Tor,
   deshalb wechselt G.half mit der Mannschaft: adir() liefert dann für beide die gleiche Richtung. */
function shootout(){G.so={n:[0,0],tore:[0,0],res:[[],[]],t:rnd()<.5?0:1,w:150,done:0};G.pen=null;G.phase='play';G.msg='Unentschieden! Elfmeterschießen';G.ges.spannend=-1;melde('spannend',0,.5,2);G.charge=[0,0];const b=G.ball;b.owner=b.to=-1;b.vx=b.vy=b.vz=b.z=b.cv=b.hand=0;for(const p of on())p.vx=p.vy=p.slide=p.stun=p.air=p.lauf=0}
function schuetze(){const s=G.so,t=s.t,l=[5,7,4,3,2,1,6].map(n=>G.pl[t*M+n]).filter(p=>!p.out);G.half=t==0?1:2;elfmeter(t,l[s.n[t]%l.length]);G.timer=50;const k=G.pen.k;let c=[0,0];for(const p of on())if(p.n&&p.i!=k){p.x=322+(p.team==t?-12:12);p.y=MY+(p.team==t?-1:1)*(16+14*c[p.team]++);p.dx=p.face=1;p.dy=0}}
function fertig(ok,txt,dy=99){const s=G.so,t=s.t;s.n[t]++;s.res[t].push(ok);G.msg=txt;s.w=95;G.fl=0;if(ok){s.tore[t]++;sfx.goal();sfx.cheer(t);if(s.n[t]>3||s.n[0]+s.n[1]==1)melde('tor',t,.1,1)}else if(txt=='Gehalten!')melde('parade',1-t,.35,1.5);else if(dy<GH+16&&txt!='Pfosten!')melde('knapp',dy<GH+8?1:0,.45,1.5)}
function soStep(inp){const s=G.so,e=G.pen,b=G.ball;
 if(s.w>0){for(const p of on())p.vx=p.vy=0;if(b.owner<0){b.x+=b.vx*=.8;b.y+=b.vy*=.8;b.z=Math.max(0,b.z*.93-.12)}if(--s.w>0)return;
  const[a,z]=s.tore,ra=Math.max(0,5-s.n[0]),rz=Math.max(0,5-s.n[1]),gleich=s.n[0]==s.n[1];
  if(s.n[0]+s.n[1]&&(a>z+rz||z>a+ra||ra+rz==0&&gleich&&a!=z)){s.done=1;G.pen=null;G.phase='over';G.timer=G.cup?.r==2?380:230;const w=a>z?0:1;G.msg=NAMES[w]+(TM(w).pl?' gewinnen':' gewinnt')+' im Elfmeterschießen';sfx.whistle(2);melde('schluss',0,3,3);cupEnde();return}
  if(s.n[0]+s.n[1])s.t=1-s.t;schuetze();return}
 if(e.s<3)return penStep(inp);
 const k=G.pl[e.k],w=G.pl[(1-s.t)*M];k.vx*=.85;k.vy*=.85;k.cd--;w.dx=w.face=-1;w.vx=0;w.vy=b.owner==w.i?0:clamp(MY+e.dv*21-w.y,-e.r,e.r);w.y+=w.vy;e.t++;
 b.x+=b.vx;b.y+=b.vy;b.z+=b.vz;b.vz-=.11;if(b.z<0){b.z=0;b.vz=b.vz<-.6?-b.vz*.5:0}
 const dy=Math.abs(b.y-MY);
 if(dist(w,b)<11.5&&b.z<GZ&&b.x<R){G.st[4+w.team]++;b.vx*=-.3;b.vy=(b.y>=MY?1:-1)*2.2;sfx.save();fertig(0,'Gehalten!')}
 else if(b.x>=R){if(Math.abs(dy-GH)<2.5&&b.z<GZ+2||dy<GH&&Math.abs(b.z-GZ)<2){b.vx*=-.5;b.x=R-2;sfx.post();fertig(0,'Pfosten!',GH)}else if(dy<GH&&b.z<GZ)fertig(1,'Drin!');else fertig(0,'Vorbei!',Math.max(dy,GH+b.z-GZ))}
 else if(e.t>120)fertig(0,'Vorbei!')}
function penKeeper(p){const e=G.pen,y=MY+e.dv*21-p.y;p.vx=0;p.vy=clamp(y,-e.r,e.r);if(G.ball.owner==p.i)p.vy*=.5;p.dx=p.face=adir(p.team);p.dy=0;if(++e.t>34)G.pen=null}
function aiOwner(p){const b=G.ball,d=adir(p.team),mut=lage(p.team),zeit=mut<-.4,g=d>0?R:L,q=lv(p.team),o=near(1-p.team,p.x+d*8,p.y),od=dist(o,p),gd=Math.abs(g-p.x),k=G.pl[(1-p.team)*M],st=stil(p.team);
 b.hold++;if(staub(p)&&b.hold>1){p.ec=rnd()*.4;direktSchuss(p);return}
 if(gd<165&&Math.abs(p.y-MY)<100&&rnd()<q.think*(gd<100?1.8:st==3&&gd>130?.55:.7)*(mut>0?1+mut*.6:zeit&&gd>70?.12:1)&&b.hold>12){if(rnd()<[.35,.55,.75][G.level]&&lupfer(p,MY+(k.y>MY?-14:14)))return;shoot(p,MY+(k.y>MY?-1:1)*22+(rnd()-.5)*2*q.err*(typ(p)==2?.75:1),.35+rnd()*.6);return}
 if(!zeit&&gd<150&&Math.abs(p.y-MY)>68&&b.hold>16&&rnd()<q.think*(st==4?2.8:1.8)){cross(p,rnd());return}
 if(od<34&&G.dc[p.team]<=G.tick&&G.mode!='demo'&&rnd()<[0,.0025,.004][G.level]*(st==5?3:1))dribble(p);
 // Spielstil: Konter gleich in die Tiefe, Ballbesitz mit frühen kurzen Pässen
 if(st==2&&G.tick-G.wt<150&&b.hold>7&&gd>150&&rnd()<q.think*1.6){const m=besterPass(p,.45);if(m&&(m.x-p.x)*d>32){passTo(p,m);nachlaufen(p);return}}
 if(st==3&&od<52&&gd>135&&b.hold>10&&!(p.dr>0)&&rnd()<q.think*1.7){const m=besterPass(p,.10);if(m){passTo(p,m);nachlaufen(p);return}}
 if(od<32&&b.hold>14&&!(p.dr>0)&&rnd()<q.think*(st==5?.9:1.6)||b.hold>150&&rnd()<.03){const m=rnd()<(G.mode=='demo'?.6:[.25,.5,.7][G.level])&&besterPass(p);if(m){passTo(p,m);nachlaufen(p)}else pass(p,d*.8,p.y>MY?-.5:.5);return}
 let ty=zeit&&gd<230?(p.y>MY?B-16:T+16):st==4&&gd>105&&gd<330?(p.y>MY?B-24:T+24):gd<150?MY+(p.y-MY)*.5:p.y,ax=zeit&&gd<40?.05*d:d,ay=clamp((ty-p.y)/40,-.7,.7);if(od<46){ay+=(p.y>=o.y?1:-1)*.9}if(p.y<T+22)ay=.6;if(p.y>B-22)ay=-.6;run(p,ax,ay,1.33*q.sp)}
// Wer deckt wen: jeder Verteidiger bekommt den nächsten freien Gegenspieler in Tornähe, einmal alle zehn Schritte neu
const deck=[{k:-1},{k:-1}];
function deckung(t){const D=deck[t],k=G.tick/10|0;if(D.k==k&&D.G==G)return D;for(const i in D)delete D[i];D.k=k;D.G=G;const tx=adir(t)>0?L:R,own=G.ball.owner,frei=on().filter(p=>p.team==t&&p.n&&p.n!=5&&p.n!=6&&!(human(t)&&G.sel[t]==p.i));
 for(const g of on().filter(q=>q.team!=t&&q.n&&q.i!=own&&Math.abs(q.x-tx)<300).sort((a,b)=>Math.abs(a.x-tx)-Math.abs(b.x-tx))){if(!frei.length)break;let j=0;frei.forEach((p,n)=>{if(dist(p,g)<dist(frei[j],g))j=n});D[frei.splice(j,1)[0].i]=g}return D}
/* Der Computer denkt mit: Im letzten Drittel greift er bei Rückstand mit allen an (bis 1), mit Vorsprung spielt er auf Zeit (bis -1) */
function lage(t){if(human(t)||G.mode=='demo'||G.half<2||G.so)return 0;const u=clamp((G.time/G.len-.45)/.35,0,1),d=G.score[t]-G.score[1-t];return d<0?d<-3?.4*u:u:d>0?-u*(d>2?.6:1):0}
function aiStep(p,chaser){const b=G.ball,mut=lage(p.team),q=lv(p.team),d=adir(p.team),own=b.owner>=0?G.pl[b.owner]:null;
 if(p.slide>0||p.stun>0||p.air>0||stehPlatz(p))return;
 if(own==p)return aiOwner(p);
 if(b.std&&b.std<3&&own&&stellung(p,own))return;
 // beim Einwurf bieten sich zwei Mitspieler an, der Gegner hält Abstand
 if(b.hand&&own.team==p.team){const r=on().filter(q=>q.team==p.team&&q.n&&q!=own&&dist(q,b)<dist(p,b)).length,s=own.y<MY?1:-1;if(r<2)return goTo(p,clamp(own.x+d*(r?-32:36),L+20,R-20),own.y+s*(r?46:52),1.1*q.sp)}
 if(b.to==p.i||!b.hand&&!b.std&&p==chaser&&!(own&&own.team==p.team)){const k=own?6:b.to==p.i?treff(p,b):lead(p,b);goTo(p,b.x+b.vx*k,b.y+b.vy*k,(1.36+(own?Math.min(.3,G.ruhe/150):0))*q.sp);if(own&&own.team!=p.team&&own.n&&dist(p,b)<24&&rnd()<q.gra*(1+Math.max(0,mut)*[0,.5,.8][G.level])*(1+G.ruhe/6)*(p.dx*own.dx+p.dy*own.dy>.35?.22:.7)){p.dx=(b.x-p.x)/(dist(p,b)||1);p.dy=(b.y-p.y)/(dist(p,b)||1);lunge(p)}return}
 const h=HOME[p.n],att=own&&own.team==p.team,gx=d>0?R:L;
 // Frühes Pressing: Verliert die Mannschaft den Ball weit vorn, geht ein zweiter Mann mit drauf
 if(own&&!att&&own.n&&stil(p.team)==1&&p.n!=6&&!b.hand&&!b.std&&(b.x-320)*d>-50&&dist(p,b)<95&&!on().some(o=>o.team==p.team&&o.n&&o!=p&&o!=chaser&&o.n!=6&&!(human(p.team)&&G.sel[p.team]==o.i)&&dist(o,b)<dist(p,b)))return goTo(p,b.x+b.vx*8-own.dx*-9,b.y+b.vy*8,1.3*q.sp);
 // Abwehr: Der Innenverteidiger stellt den Weg zum Tor zu, die anderen decken ihre Gegenspieler auf der Torseite
 if(own&&!att&&own.n&&p.n!=5){const tx=d>0?L:R,weit=Math.abs(b.x-tx);if(weit<330){const eng=(G.tick%360<110&&weit>120?.8:1)*(human(p.team)?20:[36,43,41][G.level]*(1-.25*Math.max(0,mut)));
  if(p.n==6){const k=clamp(46/weit,.16,.5);return goTo(p,b.x+(tx-b.x)*k,b.y+(MY-b.y)*k*1.2,1.22*q.sp)}
  const g=deckung(p.team)[p.i];if(g){const m=hyp(tx-g.x,MY-g.y)||1;return goTo(p,clamp(g.x+(tx-g.x)/m*eng,L+14,R-14),clamp(g.y+(MY-g.y)/m*eng,T+8,B-8),1.24*q.sp)}}}
 if(p.lauf>0&&(att||b.to>=0&&G.pl[b.to].team==p.team))return goTo(p,p.lx,p.ly,1.38*q.sp);
 // Nachsetzen: Beim Schuss gehen die Stürmer auf den Abpraller
 if(p.n>2&&p.n!=6&&!own&&(G.ab>G.tick&&Math.abs(gx-b.x)<110||G.last==p.team&&b.to<0&&G.tick-G.sch<45)&&Math.abs(gx-p.x)<170)return goTo(p,gx-d*(p.n==5?20:p.n==7?52:30),MY+(p.n==5?(b.y>MY?-8:8):p.n==3?-26:p.n==4?26:(b.y-MY)*.5),1.4*q.sp);
 p.kz--;if(p.kz>0&&att)return goTo(p,p.kx,p.ky,1.28*q.sp);
 // Ball am Flügel: die Stürmer gehen in den Strafraum
 if((att||b.to>=0&&G.pl[b.to].team==p.team)&&p.n>2&&p.n!=6&&Math.abs(gx-b.x)<240&&Math.abs(b.y-MY)>55){const s=b.y>MY?1:-1;return goTo(p,gx-d*(p.n==5?46:p.n==3?62:p.n==7?108:80),MY+s*(p.n==5?-4:p.n==3?-26:22),1.3*q.sp)}
 // Im Angriff rückt die Abwehr mit auf und hält höchstens einen Passweg Abstand zum Ball
 const auf=att||b.to>=0&&G.pl[b.to].team==p.team,nach=auf&&(p.n<3||p.n==6)?Math.max(0,((b.x-320)*d*.38-h[0]-46)-(p.n==6?150:128)):0;
 const raus=own&&!own.n&&own.team==p.team&&(!b.fuss||b.std)?88:0;// Torwart hat den Ball: aufrücken und sich anbieten
 const sx=320+d*(h[0]+nach+raus)+(b.x-320)*.62+(auf?d*46:0)+d*mut*(mut>0?p.n==6?34:52:26)+(auf?0:d*STIL[stil(p.team)].hoch),sy=MY+h[1]*(auf?1.15*STIL[stil(p.team)].breit:.8)+(b.y-MY)*.35;goTo(p,clamp(sx+(auf?p.fx:0),L+30,R-30),clamp(sy+(auf?p.fy:0),T+14,B-14),(nach>0?1.34:1.12)*q.sp)}
// Abwurf: ohne Kraft ein freies Zuspiel in der Nähe, mit Kraft (Taste halten) weit über das Mittelfeld in Lenkrichtung
function wurfZiel(p,x,y,c){const d=adir(p.team),m=hyp(x,y),rx=m?x/m:d,ry=m?y/m:0,far=130+c*230,gegner=on().filter(q=>q.team!=p.team&&q.n);
 return on().filter(q=>q.team==p.team&&q.n).map(q=>{const e=dist(p,q)||1,ux=(q.x-p.x)/e,uy=(q.y-p.y)/e;let room=60;
  if(c>0)for(const g of gegner)room=Math.min(room,dist(g,q));else for(const g of gegner){const a=clamp((g.x-p.x)*ux+(g.y-p.y)*uy,0,e);room=Math.min(room,hyp(g.x-p.x-ux*a,g.y-p.y-uy*a))}
  return{q,s:c>0?room*.7-Math.abs(e-far)*.8+(ux*rx+uy*ry)*70:room-e*.06+(m?(ux*rx+uy*ry)*60:0)}}).sort((a,b)=>b.s-a.s)[0].q}
/* ---------- Abstoß und Abwurf ----------
   Lenken verschiebt den Zielkreis frei über das Feld (b.kr), tippen spielt genau dorthin, halten schiebt den Kreis weiter weg.
   Nah kommt der Ball flach, weiter weg hoch. Aus der Hand wirft der Torwart, sehr weite Ziele schießt er mit dem Fuß ab.
   Abstoß (b.std 3): Der Ball ging vom Angreifer ins Toraus, er ruht am Fünfmeterraum und wird vom Boden geschossen */
const REICH=375;
function abstoss(t,x,y){const p=G.pl[t*M],b=G.ball,d=adir(t);restart('Abstoß '+NAMES[t],p,x,y);G.timer=10;b.std=3;b.fuss=1;b.sx=x;b.sy=y;b.lauf=b.los=0;p.x=x-d*17;p.y=y-3}
function kreis(p,inp){const b=G.ball,t=p.team,l=on().filter(q=>q.team==t&&q.n),c=G.charge[t],ax=b.std?b.sx:p.x,ay=b.std?b.sy:p.y;
 if(!b.kr){b.kr=1;b.lauf=0;b.zi=wurfZiel(p,0,0,0).i;const q=G.pl[b.zi];b.zx=q.x;b.zy=q.y}
 if(c>8){// halten: der Kreis wandert vom Torwart weg nach vorn
  b.zi=-2;const dx=b.zx-ax,dy=b.zy-ay,m=hyp(dx,dy)||1;b.zx+=dx/m*3.4;b.zy+=dy/m*3.4}
 if(inp.x||inp.y){b.zi=-2;b.lauf=Math.min(1,(b.lauf||0)+.045);const v=1.3+3.3*b.lauf;b.zx+=inp.x*v;b.zy+=inp.y*v}
 else{b.lauf=0;if(b.zi==-2&&c<9){const q=l.find(q=>hyp(q.x-b.zx,q.y-b.zy)<15);if(q)b.zi=q.i}}
 if(b.zi>=0){const q=G.pl[b.zi];b.zx+=(q.x+q.vx*9-b.zx)*.25;b.zy+=(q.y+q.vy*9-b.zy)*.25}
 grenze(p)}
function grenze(p){const b=G.ball,ax=b.std?b.sx:p.x,ay=b.std?b.sy:p.y;b.zx=clamp(b.zx,L+12,R-12);b.zy=clamp(b.zy,T+10,B-10);const x=b.zx-ax,y=b.zy-ay,m=hyp(x,y)||1;if(m>REICH){b.zx=ax+x*REICH/m;b.zy=ay+y*REICH/m}}
function abspiel(p){const b=G.ball,boden=b.std==3,t=p.team,q=on().filter(q=>q.team==t&&q.n).sort((a,c)=>hyp(a.x-b.zx,a.y-b.zy)-hyp(c.x-b.zx,c.y-b.zy))[0],e=q?hyp(q.x-b.zx,q.y-b.zy):999,nah=e<75?q:null,d=hyp(b.zx-b.x,b.zy-b.y),ein=nah&&(b.zi==nah.i||e<20);
 G.charge[t]=0;b.kr=0;
 if(d<125){if(ein)passTo(p,nah,boden?.3:.6);else{kick(p,b.zx-b.x,b.zy-b.y,Math.min(5,1.3+d*.0165),boden?.3:.6);b.to=nah?nah.i:-1;if(nah)G.sel[t]=nah.i}}
 else{const n=clamp(24+d*.15,36,80),X=ein?clamp(nah.x+nah.vx*n*.6,L+12,R-12):b.zx,Y=ein?clamp(nah.y+nah.vy*n*.6,T+10,B-10):b.zy;if(!boden&&d>210){b.fuss=1;b.z=9}else b.z=boden?0:17;
  kick(p,X-b.x,Y-b.y,hyp(X-b.x,Y-b.y)/n,(5-b.z)/n+.055*n);b.to=nah?nah.i:-1;if(nah){G.sel[t]=nah.i;if(!ein){nah.lx=X;nah.ly=Y;nah.lauf=n+8|0}}}
 p.cd=30}
function abstossStep(p,inp){const b=G.ball,t=p.team;b.hold++;b.safe=20;
 if(b.los){const x=b.sx-p.x,y=b.sy-p.y,m=hyp(x,y)||1;if(m>6){p.vx=x/m*1.7;p.vy=y/m*1.7;return}p.vx=p.vy=0;abspiel(p);return}
 if(inp){kreis(p,inp);if(inp.hit&&b.hold>12)G.charge[t]=1;const c=G.charge[t];if(c&&inp.act)G.charge[t]=Math.min(36,c+1);else if(c||b.hold>600)b.los=1}
 else if(b.hold>(lage(t)<-.4?150:80)){// Computer: meist kurz zum freien Mann, sonst weit
  const q=wurfZiel(p,0,0,rnd()<.45?.25+rnd()*.7:0);b.zi=q.i;b.zx=q.x;b.zy=q.y;grenze(p);b.los=1}
 const x=(b.kr||b.los?b.zx-b.sx:adir(t)),y=(b.kr||b.los?b.zy-b.sy:0),m=hyp(x,y)||1,f=b.los?1:.14;p.dx+=(x/m-p.dx)*f;p.dy+=(y/m-p.dy)*f;const k=hyp(p.dx,p.dy)||1;p.dx/=k;p.dy/=k;if(Math.abs(p.dx)>.2)p.face=Math.sign(p.dx);
 const a=17+Math.min(7,G.charge[t]*.2),X=b.sx-p.dx*a,Y=b.sy-p.dy*a;p.vx=clamp((X-p.x)*.2,-1.1,1.1);p.vy=clamp((Y-p.y)*.2,-1.1,1.1)}
function throwOut(p,x,y,c){const q=wurfZiel(p,x,y,c),b=G.ball;if(!(c>0)){passTo(p,q,dist(p,q)>110?1.7:.6);return}
 // Der Mitspieler nimmt den Ball aus dem Lauf an, er kommt deshalb am Fuß herunter
 const t=clamp(24+dist(p,q)*.15,36,78),X=clamp(q.x+q.vx*t*.6,L+12,R-12),Y=clamp(q.y+q.vy*t*.6,T+10,B-10);b.z=b.fuss?1:17;kick(p,X-p.x,Y-p.y,hyp(X-p.x,Y-p.y)/t,(5-b.z)/t+.055*t);b.to=q.i;G.sel[p.team]=q.i}
/* Flanken: Traut er sich, läuft er zum Ball. Steht ein Gegner dabei, faustet er ihn weg, sonst fängt er ihn. Zu spät oder zu weit: Das Tor ist kurz leer */
function fausten(p,g,d){const b=G.ball;if(G.pen||G.last==p.team||b.z<9&&b.vz<.5||b.vx*d<-3.2||G.tick-G.sch<70)return false;
 if(p.nr!=b.nr){p.nr=b.nr;p.mutig=rnd()<(human(p.team)?.6:[.4,.55,.7][G.level])}if(!p.mutig)return false;
 const n=fall(b,19),x=b.x+b.vx*n,y=b.y+b.vy*n,ix=(x-g)*d;if(ix<3||ix>50||Math.abs(y-MY)>44)return false;const e=hyp(x-p.x,y-p.y);if(e/Math.max(1,n)>2)return false;
 goTo(p,x,y,1.62);const w=dist(p,b);if(w>12.5||b.z<11||b.z>29||p.cd>0)return true;
 if(!on().some(q=>q.team!=p.team&&q.n&&q.stun<=0&&dist(q,b)<25)&&b.z<25){give(p);b.safe=12;sfx.save();return true}
 const s=Math.abs(b.y-MY)>6?Math.sign(b.y-MY):rnd()<.5?-1:1;b.owner=b.to=-1;b.vx=d*(2.1+rnd()*1.2);b.vy=s*(.7+rnd()*1.7);b.vz=1.6+rnd()*.6;b.cv=b.rs=0;b.nr++;G.last=p.team;p.dx=d;p.dy=s*.3;p.face=d;p.cd=40;p.air=18;p.ak=7;p.vx=d*.7;p.vy*=.5;sfx.save();return true}
function keeper(p,inp){const b=G.ball,d=adir(p.team),g=d>0?L:R,sp=lv(p.team).gk,look=()=>{p.dx=p.face=d;p.dy=0};
 if(b.owner==p.i){p.vx*=.7;p.vy*=.7;look();b.hold++;const t=p.team;if(b.fuss&&inp&&(inp.x||inp.y)){const m=hyp(inp.x,inp.y);p.dx=inp.x/m;p.dy=inp.y/m;if(Math.abs(p.dx)>.2)p.face=Math.sign(p.dx)}
  if(!inp){if(b.hold>(lage(t)<-.4?150:lage(t)>.4?35:75))throwOut(p,0,0,rnd()<.45?.2+rnd()*.7:0);return}
  if(!b.fuss){kreis(p,inp);const m=hyp(b.zx-p.x,b.zy-p.y)||1;p.dx=(b.zx-p.x)/m;p.dy=(b.zy-p.y)/m;if(Math.abs(p.dx)>.2)p.face=Math.sign(p.dx);if(inp.hit&&b.hold>20)G.charge[t]=1;const c=G.charge[t];if(c&&inp.act)G.charge[t]=Math.min(36,c+1);else if(c||b.hold>420)abspiel(p);return}
  p.wx=inp.x;p.wy=inp.y;if(inp.hit&&b.hold>20)G.charge[t]=1;const c=G.charge[t];if(c&&inp.act&&c<36){G.charge[t]=c+1;return}
  if(c||b.hold>200){G.charge[t]=0;throwOut(p,inp.x,inp.y,c<9?0:(c-8)/28)}return}
 const inc=(b.x-g)*d,dy=b.y-MY,free=b.owner<0,near0=inc<46&&Math.abs(dy)<48;
 // Allein vor dem Tor: Er kommt heraus, verkürzt den Winkel und wirft sich dem Stürmer in den Ball. Greift er daneben, liegt er kurz
 if(p.slide>0)return;if(p.gr>G.tick){p.vx*=.8;p.vy*=.8;return look()}
 const o=free?null:G.pl[b.owner];
 if(o&&o.team!=p.team&&o.n&&!b.hand&&!b.std&&inc>-2&&inc<84&&Math.abs(dy)<62){const helfer=on().some(q=>q.team==p.team&&q.n&&q.stun<=0&&dist(q,b)<20),x=b.x+b.vx*7,y=b.y+b.vy*7,w=hyp(x-p.x,y-p.y)||1;
  if(w<21&&p.cd<=0){p.dx=(x-p.x)/w;p.dy=(y-p.y)/w;const v=Math.min(2.7,w/6);p.vx=p.dx*v;p.vy=p.dy*v;p.slide=15;p.fc=1;p.cd=46;p.gr=G.tick+50;return}
  if(!helfer||inc<62){goTo(p,x-d*3,y+(MY-y)*.12,sp*1.12+.12);p.face=d;return}}
 // liegt der Ball frei im Fünfer, holt er ihn, sonst bleibt er auf der Linie zwischen Ball und Tor
 if(free&&near0&&hyp(b.vx,b.vy)<2)return goTo(p,b.x,b.y,1.4);
 if(free&&b.to==p.i&&G.last==p.team){const k=lead(p,b);return goTo(p,Math.abs(b.x+b.vx*k-g)<9?g+d*9:b.x+b.vx*k,b.y+b.vy*k,sp*1.05)}
 if(free&&fausten(p,g,d))return;
 const shot=free&&b.vx*d<-1.2;if(shot&&G.blind>G.tick){p.vx*=.8;p.vy*=.8;return look()}const tm=shot?(inc-9)/-(b.vx*d):0,ty=shot&&tm<70?dy+b.vy*tm*.9+b.cv*tm*tm*.3:0;
 // Winkel verkürzen: Er steht auf der Linie zwischen Ball und Tormitte, etwas zur kurzen Ecke hin, und rückt vor, solange der Ball weg ist.
 // wk: wie gut er das beherrscht, schwächere Torwarte bleiben auf der Linie und lassen die lange Ecke offen
 const wk=lv(p.team).wk,tief=free?9:9+((inc>200?21:inc>58?16:10)-9)*wk+(inc<110?5*(1-wk):0),wy=dy*(clamp(1-inc/420,.25,.75)*(1-wk)+clamp(tief/Math.max(12,inc)*1.45,0,.75)*wk);
 goTo(p,g+d*(shot?Math.min(17,Math.max(9,(p.x-g)*d)):tief),MY+clamp(shot?ty:wy,-GH+2,GH-2),shot?sp:sp*.8);look()}

// Nach dem Tor: Torschütze läuft zur Eckfahne, die anderen hinterher, der Gegner trottet zurück.
// Beim Haufen (jubelArt 1) wirft er sich hin und einer nach dem anderen springt obendrauf. G.hau = Mitte des Haufens und Zahl der Spieler
function celebrate(){const s=G.star>=0?G.pl[G.star]:null,gx=adir(G.scorer)>0?R:L,d=adir(G.scorer),ha=s&&jubelArt(G)==1,H=G.hau;
 for(const p of on()){if(G.dom&&s&&p!=s&&p.n&&p.team==G.scorer&&G.timer==98-(p.n-(p.n>s.n?1:0))*8&&dist(p,s)<90){p.stun=46;p.ak=0;sfx.plumps(3)}
  if(p.stun>0&&p.ak==8){const z=p.hz,n=Math.max(1,p.hf--);p.vx=(z[0]-p.x)/n;p.vy=(z[1]-p.y)/n;continue}
  if(p.stun>0){p.vx*=.8;p.vy*=.8;continue}
  if(p.team!=G.scorer){const[x,y]=spot(p);goTo(p,p.x+(x-p.x)*.5,p.y+(y-p.y)*.5,.42);continue}
  const wo=ha&&G.timer>64;
  if(p==s){if(wo&&!H){const x=gx-d*46,y=MY+74;goTo(p,x,y,1.45);if(G.timer<JUBEL(G)-95||hyp(p.x-x,p.y-y)<9){const m=hyp(p.vx,p.vy)||1;p.dx=p.vx/m;p.dy=p.vy/m;const h=G.hau={x:p.x+p.dx*13,y:p.y+p.dy*13,n:0,a:Math.atan2(p.dy,p.dx),s:[p.i]};for(let r=1;r<6;r++){const z=haufenPlatz(h,r),f=q=>dist(q,{x:z[0]-z[2]*15,y:z[1]-z[3]*15}),q=on().filter(q=>q.team==p.team&&q.n&&!h.s.includes(q.i)).sort((a,b)=>f(a)-f(b))[0];if(q)h.s.push(q.i)}inHaufen(p)}}else if(!ha&&G.timer>112)goTo(p,gx-d*46,MY+74,1.3);else{p.vx*=.86;p.vy*=.86}}
  else if(!p.n||!s){p.vx*=.85;p.vy*=.85}
  // Jeder läuft zu seiner Absprungstelle und springt, wenn er an der Reihe ist; wer keinen Platz hat, jubelt daneben
  else if(wo&&H){const r=H.s.indexOf(p.i),z=r>0?haufenPlatz(H,r):null,x=z?z[0]-z[2]*15:H.x+d*24,y=z?z[1]-z[3]*15:H.y-10,e=hyp(p.x-x,p.y-y);
   if(r==H.n&&G.tick>=H.frei&&(e<6||G.tick>H.frei+30))inHaufen(p);else if(e<4){const q=hyp(H.x-p.x,H.y-p.y)||1;p.vx*=.7;p.vy*=.7;p.dx=(H.x-p.x)/q;p.dy=(H.y-p.y)/q}else{/* nicht quer über die Liegenden, sondern außen herum */const n=hyp(p.x-H.x,p.y-H.y),b=Math.atan2(p.y-H.y,p.x-H.x),c=Math.atan2(y-H.y,x-H.x)-b,w=Math.atan2(Math.sin(c),Math.cos(c));if(n<34&&Math.abs(w)>.6)goTo(p,H.x+Math.cos(b+Math.sign(w)*.6)*25,H.y+Math.sin(b+Math.sign(w)*.6)*25,1.75);else goTo(p,x,y,1.75)}}
  else{const a=p.n*1.25;goTo(p,s.x-d*(22+p.n*3)+Math.cos(a)*8,s.y-14+Math.sin(a)*22,ha?1.6:1.22)}}}
// Platz r im Haufen: Hüfte (x, y) und Blickrichtung, gerechnet aus der Lage in haufen.js, gedreht in Laufrichtung des Torschützen
function haufenPlatz(H,r){const z=HAUFEN[r],x=Math.cos(H.a),y=Math.sin(H.a),c=Math.cos(z[2]),s=Math.sin(z[2]);return[H.x+(z[0]*y+z[1]*x)*10,H.y+(z[1]*y-z[0]*x)*10,x*c+y*s,y*c-x*s]}
function inHaufen(p){const H=G.hau,r=H.n++,z=haufenPlatz(H,r);
 p.dx=z[2];p.dy=z[3];p.face=p.dx<0?-1:1;p.ak=8;p.tr=r;p.tt=50;p.air=p.slide=0;p.stun=Math.max(20,G.timer-46+(5-r)*3);p.hz=z;p.hf=r?25:16;H.frei=G.tick+11;if(r)sfx.plumps(3)}
// Stand vor dem Rechenschritt merken, damit das Bild dazwischen weich gleitet
const snap=()=>{for(const p of[...G.pl,G.ball]){p.ox=p.x;p.oy=p.y;p.oz=p.z}};
// Länge einer angezeigten Minute in der Nachspielzeit, mindestens zwei Sekunden
const nachMin=()=>Math.max(120,G.len/45);
// Ist die Zeit um, läuft ein Angriff noch zu Ende. G.ang: -1 noch nicht geprüft, 0/1 diese Mannschaft greift an, 9 vorbei.
// Vorbei ist er, wenn der Gegner den Ball hat, der Ball ins Aus geht (außer zur Ecke) oder der Angriff nach hinten abbricht.
function angriffLaeuft(){const b=G.ball,o=b.owner>=0?G.pl[b.owner]:null;if(G.mode=='demo'||G.ang==9)return false;
 const neu=G.ang<0,at=neu?o?o.team:G.bt:G.ang,vor=(b.x-320)*adir(at);if(neu)G.angT=G.time;const s=(G.time-G.angT)/(60*SPEED[G.sp]);let ja;
 if(G.aus){const w=G.aus.w;ja=!!w&&G.pl[w.i].team==at&&Math.abs(w.x-320)>240}
 else if(o)ja=o.team==at&&!(b.hand&&o.n)&&(vor>15||vor>-110&&G.time>G.wt+30&&o.n&&o.vx*adir(at)>.7);
 else ja=vor>15||vor>-110&&b.vx*adir(at)>.7;
 // Wer den Ball nur hält, bekommt keine Zugabe: nach 12 Sekunden zählt nur noch der Raum vor dem Tor, nach 25 ist Schluss
 if(o&&(s>12&&vor<150||s>25))ja=false;
 if(ja&&neu){G.ang=at;G.msg='Letzter Angriff!';G.fl=100}else if(!ja)G.ang=9;return ja}
function step(inp){
 if(G.ueb)inp=ueben.schritt(inp);
 const b=G.ball;G.tick++;if(G.ein&&G.phase=='play'&&!G.so){const e=G.ein;G.ein=null;einordnen(e[0],e[1])}kommentar();
 G.cam+=(clamp(b.x-VW/2+b.vx*14,0,W-VW)-G.cam)*.07;G.camy+=((G.mode=='demo'?0:clamp(b.y-VH/2,0,H-VH))-G.camy)*.07;
 if(G.phase=='over'){G.timer--;if(G.timer==0){if(G.mode=='demo')start('demo');else reel()}return}
 if(G.phase=='goal'){celebrate();if(G.timer<JUBEL(G)-80&&G.timer>66&&[0,1].some(t=>human(t)&&inp[t].hit))G.timer=G.mode=='net'?20:66;for(const p of on()){p.x=clamp(p.x+p.vx,L-10,R+10);p.y=clamp(p.y+p.vy,T-6,B+8);p.slide=0;p.stun--;p.air--}b.x+=b.vx*=.8;b.y+=b.vy*=.8;b.z=Math.max(0,b.z*.93-.12);if(G.timer==64&&(G.mode=='one'||G.mode=='two')&&torReel())return;if(--G.timer<=0)zurueck(1-G.scorer);return}
 if(G.phase=='card'){const f=G.foul,p=G.pl[f.p];// Rot: z 0 schimpft mit dem Schiedsrichter, 1 stapft Richtung Bank, 2 sitzt auf der Bank (Bild in grafik.js)
  if(f.card==2){f.z=G.timer>230?0:G.timer>170?1:2;if(f.z==1){const x=(p.team?380:260)-p.x,y=56-p.y,d=hyp(x,y)||1,v=Math.min(1.2,d/8);p.dx=x/d;p.dy=y/d;p.x+=p.vx=p.dx*v;p.y+=p.vy=p.dy*v}else p.vx=p.vy=0}if(--G.timer<=0){p.vx=p.vy=0;afterFoul()}return}
 if(G.phase=='med'){medStep(inp);return}
 if(G.phase=='half'){if(--G.timer<=0){G.half=2;G.time=0;kickoff(1);sfx.whistle(1)}return}
 if(G.phase=='restart'){if(einlauf()){if(G.timer==EINLAUF-90)sfx.cheer(0);if(G.timer<EINLAUF-25&&(inp[0].hit||inp[1].hit))G.timer=221;if(--G.timer==220)sfx.whistle(1);return}if(G.rueck){rueckStep(inp);return}for(const p of on())p.vx=p.vy=0;if(b.hand&&b.owner>=0&&human(G.pl[b.owner].team))wurfStep(G.pl[b.owner],{...inp[G.pl[b.owner].team],hit:0});else for(const t of[0,1])if(human(t)&&!b.std&&b.owner==G.sel[t]&&(inp[t].x||inp[t].y))run(G.pl[b.owner],inp[t].x,inp[t].y,0);if(--G.timer<=0){G.phase='play';if(!G.time&&G.half==1&&!G.sayN)melde('anpfiff',0,.15,1.5);if(b.std)G.fl=75;else G.msg=''}return}
 if(G.so){soStep(inp);return}
 if(G.pen&&G.pen.s<3){penStep(inp);return}
 G.time++;if(b.owner>=0)G.st[G.pl[b.owner].team]++;if(G.mode!='demo'&&G.tick>G.nc&&G.tick>G.frei&&!G.req&&b.owner>=0){const t=G.pl[b.owner].team;const d=G.score[t]-G.score[1-t];if((b.x-320)*adir(t)>15&&d<3){G.nc=G.tick+(1700+rnd()*700)*(d>0?1.5:1.15)*(1-.48*spannung());G.ruf=G.tick+4.5*SEK();sfx.chant(t)}}if(G.fl>0&&--G.fl==0)G.msg='';
 if(G.half==2&&!G.ende&&G.time>G.len*.86&&Math.abs(G.score[0]-G.score[1])<2){G.ende=1;melde('spannend',0,.2,7)}
 // Nachspielzeit: Fouls, Karten, Verletzungen und Tore zählen, höchstens sechs Minuten je Halbzeit
 if(G.time>=G.len&&G.nt<0){G.nt=G.mode=='demo'?0:Math.min(6,Math.floor(G.nz+.25));if(G.nt){G.msg='Nachspielzeit: '+(G.nt>1?G.nt+' Minuten':'1 Minute');G.fl=130}}
 if(G.nt>=0&&G.time>=G.len+G.nt*nachMin()&&!angriffLaeuft()){G.nz=0;G.nt=G.ang=-1;sfx.whistle(G.half+1);if(G.half==2&&G.cup&&!G.cup.gr&&G.score[0]==G.score[1]){shootout();return}G.phase=G.half==1?'half':'over';G.timer=G.half==1?170:G.cup?.r==2?380:200;const[a,z]=G.score;G.msg=G.half==1?'Halbzeit! Seitenwechsel.':a==z?'Abpfiff: Unentschieden':NAMES[a>z?0:1]+(TM(a>z?0:1).pl?' gewinnen!':' gewinnt!');G.charge=[0,0];if(G.phase=='over')melde('schluss',0,.8,2.5);if(G.phase=='over')cupEnde();return}
 // Spielerwahl
 for(const t of[0,1]){const cur=G.pl[G.sel[t]],own=b.owner>=0?G.pl[b.owner]:null;if(own&&own.team==t)continue;if(!own&&b.to>=0&&G.pl[b.to].team==t&&hyp(b.vx,b.vy)>1)continue;
  const free=p=>p.stun<=0&&p.slide<=0,n=on().filter(p=>p.team==t&&p.n&&free(p)).sort((a,z)=>hyp(a.x-b.x-b.vx*6,a.y-b.y-b.vy*6)-hyp(z.x-b.x-b.vx*6,z.y-b.y-b.vy*6))[0];
  if(n&&n!=cur&&(!free(cur)||cur.out||dist(n,b)+4<dist(cur,b)))G.sel[t]=n.i}
 if(b.owner>=0&&G.pl[b.owner].team!=G.bt){G.bt=G.pl[b.owner].team;G.wt=G.tick}
 laufwege();
 {const o=b.owner>=0&&!b.hand&&!b.std?G.pl[b.owner]:null;G.ruhe=o&&o.n&&hyp(o.vx,o.vy)<.35?Math.min(90,(G.ruhe||0)+1):Math.max(0,(G.ruhe||0)-4)}
 if(b.owner>=0&&G.pl[b.owner].dr>0)outwit(G.pl[b.owner]);
 for(const p of on()){p.cd--;p.slide--;p.stun--;p.air--;p.want--;p.bt--;p.lauf--;p.eins--;if(p.air==0&&p.ak==6&&p.stun<=0){p.stun=20;p.vx*=.6;p.vy*=.6}p.mx=(p.mx||0)*.92+p.vx*.08;p.my=(p.my||0)*.92+p.vy*.08;p.tt=p.tt>0&&(b.owner==p.i||p.tr>2)?p.tt-1:0;p.dr=b.owner==p.i?p.dr-1:0;if(p.stun>0&&p.ak==4)taumel(p);else if(p.stun>0){const k=p.ak==0&&p.stun<15?.935:.88;p.vx*=k;p.vy*=k}else if(p.slide>0){p.vx*=.96;p.vy*=.96}
  if(G.aus?.w?.i===p.i&&p.stun<=0&&!(p.slide>0))holen(p);else if(b.hand&&b.owner==p.i)wurfStep(p,human(p.team)?inp[p.team]:null);else if(b.std==3&&b.owner==p.i)abstossStep(p,human(p.team)?inp[p.team]:null);else if(b.std&&b.owner==p.i)standardStep(p,human(p.team)?inp[p.team]:null);else if(!p.n&&G.pen&&p.team!=G.pl[G.pen.k].team)penKeeper(p);else if(!p.n){if(p.stun<=0&&!(p.air>0)&&!(G.ueb&&b.owner==p.i))keeper(p,human(p.team)?inp[p.team]:null)}else if(human(p.team)&&G.sel[p.team]==p.i&&G.phase!='card'&&!(G.mauer?.p[p.i]&&stehPlatz(p))&&!((b.kr||b.std==3)&&b.owner>=0&&G.pl[b.owner].team==p.team))humanStep(p.team,inp[p.team]);else if(G.ueb&&ueben.andere(p));else aiStep(p,human(p.team)?null:near(p.team,b.x,b.y))}
 for(const p of on()){for(const q of on())if(q.i>p.i){const d=dist(p,q)||1;
  // Gegner laufen nicht durcheinander hindurch
  if(q.team!=p.team){const mit=b.owner==p.i||b.owner==q.i,wp=G.mauer&&(b.std||G.mauer.t>0)?(G.mauer.p[p.i]?1:0)+(G.mauer.p[q.i]?2:0):0,rr=wp?10:mit?6.5:7;if(d<rr&&p.n&&q.n&&!(p.slide>0||q.slide>0||p.stun>14||q.stun>14||p.air>0||q.air>0)){const n=(rr-d)*.5;let x=(q.x-p.x)/d,y=(q.y-p.y)/d;
   // Am Ballführenden rutscht der Gegner seitlich ab, sonst schiebt jeder den anderen gleich weit
   if(wp==1){q.x+=x*n*2;q.y+=y*n*2}else if(wp==2){p.x-=x*n*2;p.y-=y*n*2}else if(mit){const o=b.owner==p.i?p:q,g=o==p?q:p,f=o==p?1:-1,l=Math.sign(o.dx*y*f-o.dy*x*f)||1;g.x+=(x*f*.4-o.dy*l*.95)*n;g.y+=(y*f*.4+o.dx*l*.95)*n}else{p.x-=x*n;p.y-=y*n;q.x+=x*n;q.y+=y*n}}continue}
  if(d<12&&!(G.mauer?.p[p.i]&&G.mauer.p[q.i]&&(b.std||G.mauer.t>0))){const k=(12-d)/d*.25;p.x-=(q.x-p.x)*k;q.x+=(q.x-p.x)*k;p.y-=(q.y-p.y)*k;q.y+=(q.y-p.y)*k}}
  p.x=clamp(p.x+p.vx,L-12,R+12);p.y=clamp(p.y+p.vy,T-8,B+8)}
 if(G.mauer&&!b.std&&--G.mauer.t<=0)G.mauer=null;
 if(G.aus){ausStep();return}
 if((!G.ueb||G.ueb.ki)&&(torwartFoul(inp)||duell(inp)))return;
 const kp=b.owner>=0&&(b.hand||b.std||!G.pl[b.owner].n)?G.pl[b.owner]:null;if(kp&&(!b.fuss||b.std))for(const q of on())if(q.team!=kp.team&&q.n&&!(b.owner==kp.i&&!kp.n&&!b.hand&&human(q.team)&&G.sel[q.team]==q.i&&(inp[q.team].x||inp[q.team].y||q.slide>0))){const d=dist(q,kp)||1;const h=b.std==3?72:b.std?46:58;if(d<h){q.x+=(q.x-kp.x)/d*Math.min(2,h-d);q.y=clamp(q.y+(q.y-kp.y)/d*Math.min(2,h-d),T,B)}}
 if(G.vt&&vorteilStep())return;
 // Ball. nur: Beim Üben eines einzelnen Tricks nimmt niemand den Ball weg, und Grätschen gelingen verlässlich
 const nur=G.ueb&&!G.ueb.ki;
 if(b.hand&&b.owner>=0){const o=G.pl[b.owner];b.x=o.x;b.y=o.y;b.z=21;b.vx=b.vy=b.vz=0;return}
 if(b.std&&b.owner>=0){b.x=b.sx;b.y=b.sy;b.z=b.vx=b.vy=b.vz=0;return}
 if(b.owner>=0){const o=G.pl[b.owner],r=o.n||b.fuss?7+o.sprint*2.5+Math.sin(G.tick*.35)*(1.5+o.sprint)*Math.min(1,hyp(o.vx,o.vy)):5;const nah=b.an>0?.28:.5;b.x+=(o.x+o.dx*r-b.x)*nah;b.y+=(o.y+o.dy*r*.8-b.y)*nah;b.z=o.n||b.fuss?0:6;
  // Annahme: Brust, Oberschenkel oder Fuß dämpfen den Ball, er tropft vor die Füße
  if(b.an>0){const u=1-b.an/18;b.an--;if(b.az>4)b.z=Math.max(0,b.az*(1-u*u)+Math.sin(u*3.1416)*1.2)}if(o.tt>0&&o.tr==2){const u=1-o.tt/36,q=clamp((u-.18)/.82,0,1),w=u<.18?-u/.18*6:-6+q*20;b.x=o.x+o.dx*w;b.y=o.y+o.dy*w*.8;b.z=90*q*(1-q)}b.vx=o.vx;b.vy=o.vy;b.safe--;
  if(o.n&&b.safe<=0)for(const p of on())if(p.team!=o.team&&p.n&&p.slide>0&&!p.fc&&dist(p,o)<10){p.fc=1;const behind=p.dx*o.dx+p.dy*o.dy>.35;if(nur?behind||p.hard>.6:rnd()<(behind?.28+p.hard*.5:.07+p.hard*.3)){if(vorteil(p,o,behind))break;foul(p,o,behind);return}}
  if((o.n||b.fuss)&&b.safe<=0&&!(o.tt>0&&o.tr==2))for(const p of on()){if(p.team==o.team||p.stun>0||!p.n&&b.owner<0||nur&&(p.team||!(p.slide>0)))continue;const d=dist(p,b);if(d<(p.slide>0?p.n?11:12:8)&&(nur?.01:rnd())<(p.slide>0?p.n?.42+p.hard*.4:lv(p.team).gr:!p.n?.2:human(p.team)?.07:lv(p.team).steal*(1+G.ruhe/3.2))*(o.dr>0?p.slide>0?.5:.15:o.tt>0&&o.tr>3&&o.tr<6&&!(p.slide>0)?.35:typ(o)==3&&!(p.slide>0)?.65:1)){o.ak=o.dr=0;o.stun=p.slide>0?24+p.hard*30|0:16;o.cd=30;p.slide=0;give(p);b.safe=22;sfx.steal();break}}
 }else{
  b.vy+=b.cv;b.x+=b.vx;b.y+=b.vy;b.z+=b.vz;b.vz-=.11;if(b.z<=0){let f;b.cv*=.93;b.z=0;if(b.vz<-.5){if(b.vz<-1)sfx.auf(-b.vz);[b.vz,f]=prall(b.vz,b.rs||0);b.rs=(b.rs||0)*.3}else{b.vz=0;f=rollK(hyp(b.vx,b.vy))}b.vx*=f;b.vy*=f}
  if(b.z>7&&b.z<29&&b.vz<1.2)for(const p of on()){if(!p.n||p.stun>0||p.slide>0||p.air>0||p.cd>0)continue;const me=human(p.team)&&G.sel[p.team]==p.i,e=dist(p,b);if(e>(me?17:13))continue;
   // Fällt der Ball gleich auf Hüfthöhe zum Spieler, wartet er auf den Volley
   if(b.z>16.4&&e>3){const n=e/Math.max(.8,hyp(b.vx-p.vx,b.vy-p.vy)),z=b.z+b.vz*n-.055*n*n;if(z>4&&z<14.6)continue}
   if(me?p.want>0&&(b.z<24):!human(p.team)&&rnd()<(lv(p.team).head||0)*(b.to==p.i?2.2:1)*(G.fk>G.tick?p.team==G.last?1.6:3.4:1)){airKick(p,me?inp[p.team]:null);return}}
  let got=null,gd=99;for(const p of on()){if(p.cd>0&&p.slide<=0||p.stun>0||p.want>0&&b.z>7)continue;const d=p.n?dist(p,b):hyp((p.x-b.x)*1.1,p.y-b.y),rr=p.n?8.5:11.5;if(d<rr&&b.z<(p.n?13:p.slide>0?11:Math.abs(p.x-(adir(p.team)>0?L:R))>20?18:GZ)&&d<gd){gd=d;got=p}}
  if(got){const v=hyp(b.vx,b.vy);if(!got.n&&v>3.3&&got.team!=G.last&&rnd()<clamp((v-3.4)*.2+Math.abs(b.y-got.y)*.025+(b.z>15?.2:0),0,.6)){
   // Parade: hohe Bälle über die Latte, Bälle ins Eck um den Pfosten, der Rest prallt zur Seite weg
   const s=b.y>=MY?1:-1,r=Math.sign(b.vx);b.cv=0;if(b.z>14){b.vx=r*1.3;b.vy*=.4;b.vz=2.4}else if(Math.abs(b.y-MY)>14){b.vx=r*.35;b.vy=s*3.6;b.vz=.7}else{b.vx*=-.12;b.vy=s*(3.1+rnd()*1.4);b.vz=.5+rnd()}got.cd=34;G.last=got.team;b.to=-1;G.st[4+got.team]++;G.ab=G.tick+75;sfx.save();if(G.tick-G.sch<90&&(v>4||rnd()<.5))melde('parade',got.team,.4,1.5)}else if(got.n&&v>4.3&&got.team!=G.last){// Der Ball springt so ab, wie er den Körper trifft: mittig zurück, am Rand abgefälscht weiter
    b.cv=0;const ux=b.vx/v,uy=b.vy/v,q=clamp((-uy*(b.x-got.x)+ux*(b.y-got.y))/8,-.95,.95)+(rnd()-.5)*.25,n=Math.sqrt(Math.max(0,1-q*q)),a=2*n*n-1,k=v*(.26+.42*Math.min(1,Math.abs(q)));b.vx=(-ux*a-uy*2*n*q)*k;b.vy=(-uy*a+ux*2*n*q)*k;b.vz=.3+rnd()*1.5;G.last=got.team;got.cd=14;b.to=-1;sfx.steal();if(v>4.7&&rnd()<.3)dizzy(got,40,0)}else{if(!got.n&&v>2.5&&!(b.to==got.i&&G.last==got.team)){if(got.team!=G.last)G.st[4+got.team]++;sfx.save()}const zu=!got.n&&b.to==got.i&&G.last==got.team;const z=b.z;give(got);if(zu)b.fuss=1;b.safe=12;if(got.n&&got.eins>0&&z<9){direktSchuss(got,human(got.team)?inp[got.team]:null);return}if(got.n){b.an=z>4?18:9;b.az=z;b.z=z}}}
 }
 // Linien
 const o=b.owner>=0?G.pl[b.owner]:null;if(o&&!o.n)return;
 const s=b.x<L?0:b.x>R?1:-1;
 if(s>=0){const dy=Math.abs(b.y-MY),att=adir(0)==(s?1:-1)?0:1;
  if(!o&&Math.abs(dy-GH)<2.5&&b.z<GZ+2){b.cv=0;b.to=-1;G.ab=G.tick+75;sfx.post();melde('alu',0,.35,1.5);const q=Math.sign(b.y-MY),w=(dy-GH)/2.5;if(w<-.45){b.y=MY+q*(GH-2.7);b.vy=-q*Math.abs(b.vx)*.35;b.vx*=.6}else{b.vy=b.vy*.5+q*w*Math.abs(b.vx)*.7;b.vx*=-.45-.2*(1-Math.abs(w));b.x=s?R-2:L+2;return}}
  // Latte: von unten springt der Ball zurück auf den Rasen, von oben fliegt er über das Tor
  else if(!o&&dy<GH&&Math.abs(b.z-GZ)<1.7){b.cv=0;b.to=-1;G.ab=G.tick+75;sfx.post();melde('alu',1,.35,1.5);if(b.z>GZ+.6){b.vz=Math.abs(b.vz)*.4+1.1;b.z=GZ+2;b.vx*=.55}else{b.vz=-1.1-rnd()*.8;b.vx*=-.5;b.x=s?R-2:L+2;return}}
  if(dy<GH&&b.z<GZ){G.score[att]++;if(G.ang>=0)G.ang=9;G.scorer=att;G.star=G.lk>=0&&G.pl[G.lk].team==att&&!G.pl[G.lk].out?G.lk:-1;G.phase='goal';G.hau=null;G.timer=JUBEL(G);G.nz+=.35;G.dom=jubelArt(G)==2;G.nc=Math.max(G.nc,G.tick+800);G.msg='Tor für '+art(att)+'!';b.owner=-1;G.charge=[0,0];sfx.goal();G.sup=G.star>=0&&(rec.G===G&&rec.air&&rec.n-rec.air[1]<90||G.tick-G.sch<120&&G.sx>125)?1:0;sfx.cheer(att);G.req=null;if(G.mode!='demo')say('tor',att);G.ein=[att,0];return}
  if(G.ueb){ueben.aus();return}
  const y=b.y>MY?1:-1,def=1-att;sfx.whistle(1);if(G.last==att&&G.tick-G.sch<110&&dy<72){sfx.raun();const h=dy<GH?b.z-GZ:Math.max(dy-GH,b.z-GZ);if(h<17)melde('knapp',h<8?1:0,.45,1.6)}
  if(G.last==def){const x=s?R-6:L+6,yy=y>0?B-6:T+6;ausRollen('Ecke '+NAMES[att],()=>standard(2,att,x,yy),att,x,yy)}
  else ausRollen('Abstoß '+NAMES[def],()=>abstoss(def,s?R-50:L+50,MY+y*20));return}
 if(b.y<T||b.y>B){if(G.ueb){ueben.aus();return}const t=1-G.last,x=clamp(b.x,L+8,R-8),y=b.y<T?T+5:B-5;sfx.whistle(1);ausRollen('Einwurf '+NAMES[t],()=>einwurf(t,x,y),t,x,b.y<T?T-3:B+3)}
}
// Im Aus rollt der Ball noch kurz weiter, erst dann geht es mit Einwurf, Ecke oder Abstoß weiter
function ausRollen(txt,f,t,x,y){const b=G.ball;G.vt=null;G.msg=txt;b.owner=b.to=-1;b.an=0;b.cv=0;G.charge=[0,0];const v=hyp(b.vx,b.vy);if(v>2.6){b.vx*=2.6/v;b.vy*=2.6/v}G.aus={t:34,f,w:t==null?null:{i:near(t,x,y).i,x,y}}}
// Der Werfer läuft schon zur Linie, während der Ball noch ausrollt
function holen(p){const w=G.aus.w,x=w.x-p.x,y=w.y-p.y,e=hyp(x,y)||1,v=Math.min(2,e*.2);p.vx+=(x/e*v-p.vx)*.25;p.vy+=(y/e*v-p.vy)*.25;if(e>3){p.dx+=(x/e-p.dx)*.25;p.dy+=(y/e-p.dy)*.25;const n=hyp(p.dx,p.dy)||1;p.dx/=n;p.dy/=n}}
function ausStep(){const b=G.ball;b.x+=b.vx;b.y+=b.vy;b.z+=b.vz;b.vz-=.11;if(b.z<=0){b.z=0;b.vz=b.vz<-.6?-b.vz*.45:0;b.vx*=.965;b.vy*=.965}
 // Bande hinter den Toren und an der Gegengerade
 if(b.x<12&&b.vx<0||b.x>628&&b.vx>0)b.vx*=-.35;if(b.y<46&&b.vy<0)b.vy*=-.35;if(b.y>B+30)b.vy*=.8;
 const w=G.aus.w,o=w&&G.pl[w.i];if(--G.aus.t<=0&&(!o||o.out||o.stun>0||G.aus.t<-60||hyp(o.x-w.x,o.y-w.y)<4)){const f=G.aus.f;G.aus=null;f()}}

/* ---------- Eingabe ---------- */
const key={},hit={};const USED=/^(Arrow|Space|Enter|Key[WASD])/;
const overBtn=e=>e.target.closest?.('button');
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(rep){if(e.repeat||overBtn(e))return;if(/^(Space|Enter|ArrowRight)$/.test(e.code)){e.preventDefault();rep.tor?endReel():nextScene()}else if(/^(KeyP|Escape)$/.test(e.code))endReel();return}if(!e.repeat&&(e.code=='KeyP'||e.code=='Escape')&&G.mode!='demo'&&G.phase!='over'&&!(menuOpen&&G.mode=='net'&&!net.r)){showMenu(!menuOpen);return}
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
const pack=()=>({s:[G.tick,PH.indexOf(G.phase),G.half,G.time,G.len,G.score[0],G.score[1],G.sel[0],G.sel[1],r1(G.charge[1]),G.scorer,G.tm[0],G.tm[1],paused?1:0,r1(G.charge[0]),G.sp,G.star,...G.st,G.sd,G.nt,G.timer|0,mauerBits(),opt.fr],b:[r1(G.ball.x),r1(G.ball.y),r1(G.ball.z),r2(G.ball.vx),r2(G.ball.vy),G.ball.owner,G.ball.hand,r1(G.ball.zx||0),r1(G.ball.zy||0),G.ball.fuss?1:0,G.ball.kr?1:0],
 p:G.pl.map(p=>[r1(p.x),r1(p.y),r2(p.vx),r2(p.vy),r1(p.dx),r1(p.dy),p.face,Math.max(0,p.slide),Math.max(0,p.stun),p.out,Math.max(0,p.air),p.ak,Math.max(0,p.dr),Math.max(0,p.bt),p.er,p.tt>0?p.tr*100+p.tt:0]),v:G.med?[G.med.o,G.med.v,G.med.t,r1(G.med.x),r1(G.med.y),r1(G.med.ex),r1(G.med.ey),G.med.A,G.med.C]:0,m:G.msg,y:[G.sayN,G.say],e:evs,f:G.phase=='card'?[G.foul.p,G.foul.card,G.foul.z]:0,x:G.pen?[G.pen.s,G.pen.k,G.pen.dv,r1(G.pen.aim),G.pen.t]:0});
const penOf=x=>Array.isArray(x)?{s:num(x[0],1,3)|0,k:num(x[1],0,2*M-1)|0,dv:num(x[2],-1,1)|0,aim:num(x[3],-40,40),t:num(x[4],0,999)}:null;
const PH=['restart','play','goal','card','half','over','med'];
const medOf=v=>Array.isArray(v)?{o:num(v[0],0,2*M-1)|0,v:num(v[1],1,2)|0,t:num(v[2],0,999),x:num(v[3],0,W),y:num(v[4],0,H),ex:num(v[5],0,W),ey:num(v[6],0,H),A:num(v[7],1,200),C:num(v[8],1,300)}:null;
function unpack(d){if(!Array.isArray(d?.s)||!Array.isArray(d.p)||!Array.isArray(d.b))return;const s=d.s,fst=G.mode!='net';if(fst)G=fresh('net');G.tick=num(s[0],0,1e9);G.phase=PH[num(s[1],0,6)|0];G.half=num(s[2],1,2);G.time=num(s[3],0,1e6);G.len=num(s[4],60,1e6);G.score=[num(s[5],0,99),num(s[6],0,99)];G.sel=[num(s[7],0,2*M-1)|0,num(s[8],0,2*M-1)|0];G.charge=[num(s[14],0,36),num(s[9],0,36)];G.scorer=num(s[10],0,1)|0;G.tm=[num(s[11],0,7)|0,num(s[12],0,7)|0];net.hp=!!s[13];G.sp=num(s[15],0,2)|0;G.star=num(s[16],-1,2*M-1)|0;G.st=[17,18,19,20,21,22,23,24].map(i=>num(s[i],0,1e6));G.sd=num(s[25],0,997)|0;G.nt=num(s[26],-1,9)|0;G.mau=num(s[28],0,65535)|0;G.fr=num(s[29],0,1)|0;{const z=num(s[27],0,999)|0;if(fst||Math.abs(z-G.timer)>9||z<=220!=G.timer<=220)G.timer=z}G.med=medOf(d.v);
 G.msg=String(d.m||'').slice(0,60);const b=G.ball,q=d.b;b.owner=num(q[5],-1,2*M-1)|0;b.hand=q[6]?1:0;b.zx=num(q[7],0,W);b.zy=num(q[8],0,H);b.fuss=q[9]?1:0;b.kr=q[10]?1:0;b.vx=num(q[3],-9,9);b.vy=num(q[4],-9,9);b.z=num(q[2],0,200);b.tx=num(q[0],0,W);b.ty=num(q[1],0,H);if(fst||hyp(b.tx-b.x,b.ty-b.y)>50){b.x=b.tx;b.y=b.ty}
 G.pl.forEach((p,i)=>{const a=d.p[i]||[];p.tx=num(a[0],-999,W);p.ty=num(a[1],-999,H);p.vx=num(a[2],-5,5);p.vy=num(a[3],-5,5);p.dx=num(a[4],-1,1);p.dy=num(a[5],-1,1);p.face=a[6]<0?-1:1;p.slide=num(a[7],0,99);p.stun=num(a[8],0,999);p.out=a[9]?1:0;p.air=num(a[10],0,30);p.ak=num(a[11],0,8)|0;p.dr=num(a[12],0,99);p.bt=num(a[13],0,999);p.er=num(a[14],0,9)|0;{const q=num(a[15],0,799)|0;p.tr=q/100|0;p.tt=q%100}if(fst||hyp(p.tx-p.x,p.ty-p.y)>40){p.x=p.tx;p.y=p.ty}});
 G.foul=Array.isArray(d.f)?{p:num(d.f[0],0,2*M-1)|0,card:num(d.f[1],0,2)|0,z:num(d.f[2],0,2)|0}:null;if(G.phase=='card'&&!G.foul)G.phase='play';G.pen=penOf(d.x);
 if(Array.isArray(d.y)&&d.y[0]!=net.sayN){net.sayN=d.y[0];const q=d.y[1];if(Array.isArray(q)&&Object.hasOwn(LINES,q[0]))speak(q[0],num(q[1],0,1)|0)}
 if(Array.isArray(d.e))for(const e of d.e)if(e?.[0]>net.evn){net.evn=e[0];if(!fst&&Object.hasOwn(SND,e[1]))SND[e[1]](num(e[2],0,9))}
 if(fst){dress();fetchClips();buildPads();showMenu(false);cv.focus({preventScroll:true})}}
function glide(){const b=G.ball,mv=!net.hp&&!net.wait;if(!mv)return;G.tick++;if(G.phase=='restart'&&G.timer>0)G.timer--;for(const p of [...on(),b]){if(G.phase=='play'){p.tx+=p.vx;p.ty+=p.vy}p.x+=(p.tx-p.x)*.35;p.y+=(p.ty-p.y)*.35}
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
function scene(k,prio,title,say=''){rec.clips.push({k,prio,title,say,at:rec.n,min:G.so?90:Math.min(90,(G.half-1)*45+Math.min(45,G.time/G.len*45|0)),sc:[...G.score],f:null})}
const TORART={'Kopfball!':'Kopfballtor','Volley!':'Volleytor','Flugkopfball!':'Flugkopfballtor','Lupfer!':'Lupfer-Tor','Abstauber!':'Abstauber','Direktabnahme!':'Direktabnahme'};
function record(){if(G.mode=='demo'||G.ueb)return;
 if(rec.G!==G||G.half==1&&G.time<rec.t){Object.assign(rec,{G,n:0,buf:[],clips:[],ph:G.phase,msg:'',air:null});heard=[]}
 rec.t=G.half==1?G.time:0;const n=++rec.n;
 if(n%3==0){const d=pack();rec.buf.push({n,s:d.s,b:d.b,p:d.p,v:d.v,m:d.m,f:d.f,x:d.x,q:heard});heard=[];if(rec.buf.length>130)rec.buf.shift()}
 const live=G.phase=='play'||G.phase=='goal';
 if(G.msg!=rec.msg){rec.msg=G.msg;if(G.msg=='Fallrückzieher!'){rec.air=['Fallrückzieher-Tor',n];scene('bike',3,'Fallrückzieher')}else if(TORART[G.msg])rec.air=[TORART[G.msg],n]}
 if(live)for(const h of heard)if(h[0]=='post')scene('post',2,'Pfostentreffer');else if(h[0]=='save'&&hyp(G.ball.vx,G.ball.vy)>2&&!rec.clips.some(c=>c.k=='save'&&n-c.at<200))scene('save',1,'Parade',line('parade',0));else if((h[0]=='wirr'&&h[1]==1||h[0]=='plumps'&&h[1]==2)&&!rec.clips.some(c=>c.k=='trick'&&n-c.at<400))scene('trick',2.5,h[0]=='plumps'?'Knoten in den Beinen':'Super-Dribbling');
 if(G.phase!=rec.ph){rec.ph=G.phase;
  if(G.phase=='goal'){const t=G.scorer,l=G.score[t]-G.score[1-t];rec.clips=rec.clips.filter(c=>c.k=='goal'||c.k=='red'||n-c.at>150);
   const a=rec.air&&n-rec.air[1]<90?rec.air[0]+' für ':'Tor für ';scene('goal',a=='Tor für '?4:5,a+art(t),l>1?line('trouble',1-t):line('tor',t))}
  if(G.phase=='card'&&G.foul?.card==2)scene('red',4.5,'Rote Karte für '+art(G.pl[G.foul.p].team),line('shower',0))}
 for(const c of rec.clips)if(!c.f&&(n>=c.at+(c.k=='red'?110:55)||G.phase=='over'&&G.timer<140))cutClip(c)}
function bestOf(){for(const c of rec.clips)if(!c.f)cutClip(c);const l=rec.clips.filter(c=>c.f.length>10).sort((a,b)=>b.prio-a.prio||b.at-a.at).slice(0,6).sort((a,b)=>a.at-b.at);
 // jeder Spruch nur einmal, die Dusche bei jeder Roten Karte
 let nr=0;const used=new Set;const out=l.map(c=>{let say=c.say;if(c.k!='red'&&used.has(say))say=c.k=='goal'&&nr++<2?line('super',0):'';used.add(say);if(say.startsWith('tr'))for(const t of[0,1])used.add(line('trouble',t));return{...c,say}});
 const[a,b]=G.score;if(a!=b&&!out.some(c=>c.say)){const win=a>b?0:1,c=out.filter(c=>c.k=='goal'&&c.title.endsWith(art(win))).pop();if(c)c.say=line('trouble',1-win)}
 return out}
function reel(){const l=rec.G===G?bestOf():[];if(!l.length){showMenu(true);return}
 if(menuOpen)showMenu(false);rep={l,i:-1,sp:G.sp,g:{...fresh('replay'),tm:[...G.tm]}};document.body.classList.add('reel');$('reel').hidden=false;nextScene()}
// Direkt nach dem Tor: noch einmal in Zeitlupe, danach geht es mit dem Anstoß weiter. Tippen überspringt
function torReel(){if(G.ueb)return false;const c=rec.G===G&&[...rec.clips].reverse().find(c=>c.k=='goal');if(!c||rec.n-c.at>300)return false;if(!c.f)cutClip(c);const f=c.f.filter(f=>f.n>=c.at-105&&f.n<=c.at+36);if(f.length<12)return false;
 const f2=c.f.filter(f=>f.n>=c.at-52&&f.n<=c.at+30);rep={l:[{...c,f,say:G.sup?line('super',0):''},...(f2.length>8?[{...c,f:f2,say:'',winkel:1}]:[])],i:-1,tor:1,sp:G.sp,g:{...fresh('replay'),tm:[...G.tm]}};document.body.classList.add('reel');$('reel').hidden=false;nextScene();return true}
function nextScene(){if(!rep)return;cutNow=1;if(++rep.i>=rep.l.length)return endReel();const c=rep.c=rep.l[rep.i];rep.pos=c.f[0].n;rep.k=0;rep.said=0;
 $('cap').textContent=rep.tor?'Wiederholung: '+c.title:`Beste Szenen ${rep.i+1} von ${rep.l.length}: ${c.min}. Minute, ${c.title}`;show(0,0);const b=rep.g.ball;rep.g.cam=clamp(b.x-VW/2,0,W-VW);rep.g.camy=clamp(b.y-VH/2,0,H-VH)}
function endReel(menu=true){if(rep?.tor){menu=false;G.timer=1;cutNow=1;for(const k in hit)delete hit[k]}rep=null;heard=[];document.body.classList.remove('reel');$('reel').hidden=true;hush();if(menu)showMenu(true)}
// Bild zwischen zwei Aufnahmen k und k+1
function show(k,u){const g=rep.g,A=rep.c.f[k],B=rep.c.f[k+1]||A,mix=(a,b)=>Math.abs(a-b)>40?a:a+(b-a)*u,b=g.ball;
 g.tick=mix(A.s[0],B.s[0]);g.phase=PH[A.s[1]];g.half=A.s[2];g.time=A.s[3];g.len=A.s[4];g.score=[A.s[5],A.s[6]];g.star=A.s[16]??-1;g.scorer=A.s[10];g.sd=A.s[25];g.st=A.s.slice(17,25);g.msg=A.m;g.foul=A.f?{p:A.f[0],card:A.f[1],z:A.f[2]}:null;
 b.x=mix(A.b[0],B.b[0]);b.y=mix(A.b[1],B.b[1]);b.z=mix(A.b[2],B.b[2]);b.vx=A.b[3];b.vy=A.b[4];b.owner=A.b[5];b.hand=A.b[6];b.fuss=A.b[9];g.pen=penOf(A.x);g.med=medOf(A.v);
 g.pl.forEach((p,i)=>{const a=A.p[i],z=B.p[i];p.x=mix(a[0],z[0]);p.y=mix(a[1],z[1]);p.vx=a[2];p.vy=a[3];p.dx=a[4];p.dy=a[5];p.face=a[6];p.slide=a[7];p.stun=a[8];p.out=a[9];p.air=a[10]>z[10]?mix(a[10],z[10]):a[10];p.ak=a[11];p.dr=a[12];p.bt=a[13];p.er=a[14]||0;p.tr=(a[15]||0)/100|0;p.tt=(a[15]||0)%100})}
function playReel(dt){const c=rep.c,f=c.f,rel=rep.pos-c.at,slow=rep.slow=c.k=='red'?1:rep.tor?rel>-58&&rel<8?.4:.85:rel>-32&&rel<6?.36:1;rep.pos+=dt*.06*slow*SPEED[rep.sp];
 while(rep.k<f.length-1&&f[rep.k+1].n<=rep.pos){rep.k++;for(const h of f[rep.k].q)if(!rep.tor||/kick|post|save/.test(h[0]))SND[h[0]](h[1])}
 if(rel>=0&&!rep.said){rep.said=1;if(c.say)speak(...(([k,t])=>[k,+t])(c.say.split(':')));rep.stay=rep.tor?350:c.say?3000:900}
 if(rep.k>=f.length-1){show(f.length-1,0);rep.stay-=dt;if(!(rep.stay>0))nextScene()}else show(rep.k,clamp((rep.pos-f[rep.k].n)/(f[rep.k+1].n-f[rep.k].n),0,1));
 if(!rep)return;const b=rep.g.ball,g=rep.g;g.cam+=(clamp(b.x-VW/2,0,W-VW)-g.cam)*.1;g.camy+=(clamp(b.y-VH/2,0,H-VH)-g.camy)*.1}
$('reel').onclick=()=>rep?.tor?endReel():nextScene();$('skip').onclick=e=>{e.stopPropagation();endReel()};$('scenes').onclick=()=>{audio();reel()};

/* ---------- Turnier ----------
   Acht Mannschaften. Kurz: Viertelfinale bis Finale. Groß: zwei Gruppen mit je drei Spieltagen, dann Halbfinale und Finale.
   Der Stand liegt im Browser, ein Turnier lässt sich also später fortsetzen.
   cup.r[Runde] = Liste der Spiele [a, b, Tore a, Tore b, Elfmeter a, Elfmeter b]; das eigene Spiel steht immer vorn.
   cup.g = die beiden Gruppen (nur groß), cup.s = Torjäger als { "Mannschaft:Name": Tore }. */
let cup=null,cupAuf=false;
const PLAN=c=>c.g?[4,4,4,2,1]:[4,2,1],gruppe=(c,i)=>!!c.g&&i<3,finale=(c,i)=>i==PLAN(c).length-1,rundeName=(c,i)=>gruppe(c,i)?`${i+1}. Spieltag`:finale(c,i)?'Finale':PLAN(c)[i]==2?'Halbfinale':'Viertelfinale';
const cupOk=c=>c&&Number.isInteger(c.t)&&TEAMS[c.t]&&(!c.g||Array.isArray(c.g)&&c.g.length==2&&c.g.every(g=>Array.isArray(g)&&g.length==4&&g.every(t=>TEAMS[t])))&&Array.isArray(c.r)&&c.r.length>0&&c.r.length<=PLAN(c).length&&c.r.every((r,i)=>Array.isArray(r)&&r.length==PLAN(c)[i]&&r.every(m=>Array.isArray(m)&&TEAMS[m[0]]&&TEAMS[m[1]]&&m.every(v=>v==null||Number.isInteger(v))));
try{const c=JSON.parse(localStorage.traumcup||'null');if(cupOk(c)){cup=c;const t={};for(const k in c.s||{}){const[m,n]=k.split(':');if(TEAMS[m]&&SPIELER.includes(n)&&c.s[k]>0)t[k]=c.s[k]|0}cup.s=t}}catch{}
const cupSave=()=>{try{localStorage.traumcup=JSON.stringify(cup)}catch{}},gespielt=m=>m[2]!=null,siegt=m=>m[2]!=m[3]?m[2]>m[3]?m[0]:m[1]:m[4]>m[5]?m[0]:m[1];
const TAGE=[[[0,1],[2,3]],[[0,2],[3,1]],[[0,3],[1,2]]],spieltag=(g,i)=>g.flatMap(l=>TAGE[i].map(([a,b])=>[l[a],l[b]]));
function cupNeu(gross){const l=TEAMS.map((_,i)=>i).filter(i=>i!=opt.a);for(let i=l.length-1;i>0;i--){const j=rnd()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}l.unshift(opt.a);
 if(gross){const g=[l.slice(0,4),l.slice(4)];cup={t:opt.a,s:{},g,r:[spieltag(g,0)]}}else cup={t:opt.a,s:{},r:[[0,2,4,6].map(i=>[l[i],l[i+1]])]};cupSave()}
// Tabelle: Punkte, dann Tordifferenz, dann Tore, dann der direkte Vergleich
function tabelle(c,k){const z=c.g[k].map(t=>({t,sp:0,p:0,f:0,a:0})),d={};for(const l of c.r.slice(0,3))for(const m of l){const x=z.find(q=>q.t==m[0]),y=z.find(q=>q.t==m[1]);if(!x||!y||!gespielt(m))continue;const[a,b]=[m[2],m[3]];x.sp++;y.sp++;x.f+=a;x.a+=b;y.f+=b;y.a+=a;x.p+=a>b?3:a==b?1:0;y.p+=b>a?3:a==b?1:0;d[x.t+','+y.t]=a-b;d[y.t+','+x.t]=b-a}
 return z.sort((x,y)=>y.p-x.p||y.f-y.a-x.f+x.a||y.f-x.f||(d[y.t+','+x.t]||0)||x.t-y.t)}
const cupLauf=()=>cup&&!gespielt(cup.r[cup.r.length-1][0]);
// Die Stufe r steuert Pokal und Schlussbild: 2 = Finale
function cupSpiel(){const i=cup.r.length-1,m=cup.r[i][0],fin=finale(cup,i);if(net.r)bye();start('one',{a:m[0],b:m[1],i,r:fin?2:PLAN(cup)[i]==2?1:0,gr:gruppe(cup,i),name:gruppe(cup,i)?`Gruppe A, ${rundeName(cup,i)}`:rundeName(cup,i),lv:Math.min(2,opt.level+(fin?1:0))})}
const trifft=(t,n,k=1)=>{const q=t+':'+n;cup.s[q]=(cup.s[q]||0)+k};
// Ergebnis eintragen, die übrigen Spiele der Runde auslosen und die nächste Runde ansetzen
function cupEnde(){if(!G.cup||!cup||G.cup.i!=cup.r.length-1)return;const i=G.cup.i,l=cup.r[i],m=l[0],gr=gruppe(cup,i);if(m[0]!=G.cup.a||m[1]!=G.cup.b||gespielt(m))return;m[2]=G.score[0];m[3]=G.score[1];if(G.so){m[4]=G.so.tore[0];m[5]=G.so.tore[1]}
 cup.s??={};track();for(const g of goals)if(g.n!='Eigentor')trifft(G.tm[g.t],g.n);
 const wuerfel=()=>[0,0,1,1,1,2,2,3][rnd()*8|0],wer=[5,5,5,3,4,7,7,6,1];for(const x of l.slice(1)){x[2]=wuerfel();x[3]=wuerfel();if(!gr&&x[2]==x[3]){const w=rnd()<.5;x[4]=w?5:4;x[5]=w?4:5}for(const k of[0,1])for(let n=0;n<x[2+k];n++)trifft(x[k],SPIELER[nameNr(x[k],wer[rnd()*wer.length|0])])}
 if(gr){if(i<2)cup.r.push(spieltag(cup.g,i+1));else{const A=tabelle(cup,0),B=tabelle(cup,1);if(A[0].t==cup.t)cup.r.push([[A[0].t,B[1].t],[B[0].t,A[1].t]]);else if(A[1].t==cup.t)cup.r.push([[A[1].t,B[0].t],[A[0].t,B[1].t]])}}
 else if(siegt(m)==cup.t&&l.length>1){const s=l.map(siegt),n=[];for(let k=0;k<s.length;k+=2)n.push([s[k],s[k+1]]);cup.r.push(n)}cupAuf=true;cupSave()}
const spielZeile=m=>`<div class="spiel${m[0]==cup.t||m[1]==cup.t?' ich':''}"><span>${TEAMS[m[0]].n}</span><b>${gespielt(m)?m[2]+' : '+m[3]:'– : –'}</b><span>${TEAMS[m[1]].n}</span>${m[4]!=null?`<small>${m[4]} : ${m[5]} im Elfmeterschießen</small>`:''}</div>`;
const gruppenBild=k=>`<h3>Gruppe ${'AB'[k]}</h3><table class="tab"><tr><th></th><th>Sp.</th><th>Tore</th><th>Pkt.</th></tr>${tabelle(cup,k).map((z,i)=>`<tr class="${z.t==cup.t?'ich ':''}${i<2?'weiter':''}"><td>${TEAMS[z.t].n}</td><td>${z.sp}</td><td>${z.f}:${z.a}</td><td>${z.p}</td></tr>`).join('')}</table>`;
function jaeger(){const l=Object.entries(cup.s||{}).map(([k,n])=>{const[t,w]=k.split(':');return{t:+t,w,n}}).sort((a,b)=>b.n-a.n||(b.t==cup.t)-(a.t==cup.t)||a.w.localeCompare(b.w)).slice(0,5);return l.length?`<h3>Torjäger</h3>`+l.map(x=>`<div class="tj${x.t==cup.t?' ich':''}"><b>${x.n}</b><span>${x.w[0]+x.w.slice(1).toLowerCase()}</span><i>${TEAMS[x.t].n}</i></div>`).join(''):''}
function cupZeigen(run){const an=cupAuf&&!!cup&&!(run&&!G.cup),weiter=cupLauf();$('cup').hidden=!an;document.body.classList.toggle('turnier',an);$('cupgo').textContent=weiter?`Turnier fortsetzen: ${rundeName(cup,cup.r.length-1)}`:'Kurzes Turnier';$('cupbig').hidden=!!weiter;$('cuprow').className=weiter?'':'pair';if(!an)return;
 const lauf=weiter,r=cup.r.length-1,m=cup.r[r][0],teil=(l,i)=>`<h3>${rundeName(cup,i)}</h3>`+l.map(spielZeile).join('');
 const ko=cup.r.map((l,i)=>gruppe(cup,i)?'':teil(l,i)).reverse().join(''),tage=cup.g?cup.r.slice(0,3).map(teil).reverse().join(''):'';
 $('cupl').innerHTML=(cup.g&&r<3?(lauf?teil([m],r):'')+gruppenBild(0)+gruppenBild(1)+jaeger()+(r||!lauf?cup.r.slice(0,lauf?r:3).map(teil).reverse().join(''):''):ko+jaeger()+(cup.g?gruppenBild(0)+gruppenBild(1)+tage:''));
 $('cups').hidden=!!run;$('cups').textContent=lauf?`${gruppe(cup,r)?'Gruppenspiel':rundeName(cup,r)} gegen ${TEAMS[m[1]].n} spielen`:'Neues Turnier';$('cupneu').hidden=!!run||!lauf;
 if(!run)$('mt').textContent=lauf?gruppe(cup,r)?r?'Weiter in der Gruppe':'Großes Turnier':r?`Weiter im ${rundeName(cup,r)}!`:'Turnier':gruppe(cup,r)?'Ausgeschieden in der Gruppe':siegt(m)==cup.t?'Turniersieg!':finale(cup,r)?'Das Finale ist verloren':'Ausgeschieden im '+rundeName(cup,r)}
$('cupgo').onclick=()=>{audio();if(!cupLauf())cupNeu(false);cupAuf=true;showMenu(true)};
$('cupbig').onclick=()=>{audio();cupNeu(true);cupAuf=true;showMenu(true)};
$('cups').onclick=()=>{if(cupLauf())return cupSpiel();cupNeu(!!cup.g);showMenu(true)};
$('cupneu').onclick=()=>{const b=$('cupneu');if(b.dataset.f){delete b.dataset.f;b.textContent='Turnier abbrechen';cup=null;cupAuf=false;try{localStorage.removeItem('traumcup')}catch{}if(G.cup&&G.phase=='over')start('demo');showMenu(true)}else{b.dataset.f=1;b.textContent='Wirklich abbrechen?';setTimeout(()=>{delete b.dataset.f;b.textContent='Turnier abbrechen'},4000)}};
$('cupx').onclick=()=>{cupAuf=false;if(G.cup&&G.phase=='over')start('demo');showMenu(true)};

/* ---------- Menü ---------- */
function showMenu(on){if(on&&rep?.tor)endReel();menuOpen=on;$('menu').hidden=!on;document.body.classList.toggle('play',!on);for(const k in key)key[k]=0;for(const p of pads)p.x=p.y=p.act=p.hit=0;
 const live=G&&G.mode!='demo',run=live&&G.phase!='over',nt=live&&G.mode=='net';paused=on&&run;$('resume').hidden=!run;$('row1').hidden=!!nt;$('scenes').hidden=!(live&&!run&&rec.G===G&&rec.clips.length);$('again').hidden=!(nt&&!run&&net.me==0);$('leave').hidden=!net.r;
 $('resume').textContent=run&&G.ueb?'Weiter üben':'Weiterspielen';$('mt').textContent=run?'Pause':live?G.msg:'Wer spielt gegen wen?';note(run?(nt?'':'Oder ein neues Spiel beginnen:'):live?`Endstand ${G.score[0]} : ${G.score[1]}. Noch ein Spiel?`:'');if(on)cupZeigen(run);
 
 if(on)hush();
 if(!on){if(G.mode!='demo')buildPads();if(G.mode!='demo')vollbild();cv.focus({preventScroll:true})}}
const pegel=regler({buehne:$('stage'),lies:lautWert,setz:v=>{opt[lautArt()]=v;if(v&&!opt.sound){opt.sound=true;audio();marks()}lautStell();save()}});
function save(){try{localStorage.traumpass=JSON.stringify(opt)}catch{}}
const SEG=[['lv','level'],['ln','len'],['fr','fr'],['sp','speed'],['md','mood'],['gq','gfx'],['zm','zoom'],['mk','mini']];
const shirtSVG=k=>`<svg viewBox="0 0 64 60" aria-hidden="true"><path d="M22 4 5 13l5 14 8-3v32h28V24l8 3 5-14L42 4c-4 6-16 6-20 0z" fill="${k.J}"/><path d="${{keil:'M18 30l14 8 14-8v6l-14 8-14-8z',ringe:'M18 24h28v4H18zm0 8h28v4H18z',zacken:'M18 34l5-6 5 6 4-6 5 6 5-6 4 6v5l-4-6-5 6-5-6-4 6-5-6-5 6z',karo:'M18 26h7v7h-7zm14 0h7v7h-7zm-7 7h7v7h-7zm14 0h7v7h-7zm-21 7h7v7h-7zm14 0h7v7h-7zm-7 7h7v9h-7zm14 0h7v9h-7z',seite:'M18 24h5v32h-5zm23 0h5v32h-5z',punkte:'M20 50h4v4h-4zm8 0h4v4h-4zm8 0h4v4h-4zm-12-7h3v3h-3zm8 0h3v3h-3zm8 0h3v3h-3zm-12-6h2v2h-2zm8 0h2v2h-2z',verlauf:'M18 44h28v12H18z'}[k.m]}" fill="${k.A}"/></svg>`;
function marks(){opt.laut=num(opt.laut,0,1);opt.fr=num(opt.fr,0,1)|0;opt.lautnet=num(opt.lautnet,0,1);lautStell();pegel.zeige();opt.speed=num(opt.speed,0,2)|0;opt.mood=num(opt.mood,0,2)|0;opt.gfx=num(opt.gfx,0,2)|0;opt.zoom=num(opt.zoom,0,1)|0;opt.mini=num(opt.mini,0,1)|0;opt.a=num(opt.a,0,7)|0;opt.b=num(opt.b,0,7)|0;if(opt.a==opt.b)opt.b=(opt.a+1)%8;
 for(const[id,k]of SEG)for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',+b.dataset.v==opt[k]);$('snd').textContent=opt.sound?'Ton an':'Ton aus';$('snd').setAttribute('aria-pressed',opt.sound);$('fan').textContent=opt.fans?'Fangesang an':'Fangesang aus';$('fan').setAttribute('aria-pressed',opt.fans);$('voc').hidden=!VOICES;$('voc').textContent=opt.voice?'Sprecher an':'Sprecher aus';$('voc').setAttribute('aria-pressed',opt.voice);
  $('ta').value=opt.a;$('tb').value=opt.b;const a=TEAMS[opt.a],b=clash(a,TEAMS[opt.b]);$('ka').innerHTML=shirtSVG(a);$('kb').innerHTML=shirtSVG(b);$('sa').textContent=STIL[a.s].n;$('sb').textContent=STIL[b.s].n}
for(const[i,k]of[['ta','a'],['tb','b']]){$(i).innerHTML=TEAMS.map((t,n)=>`<option value="${n}">${t.n}</option>`).join('');$(i).onchange=()=>{const o=k=='a'?'b':'a',old=opt[k];opt[k]=+$(i).value;if(opt[k]==opt[o])opt[o]=old;save();marks();if(G.mode=='demo')start('demo')}}
for(const[id,k]of SEG)$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const was=opt[k];opt[k]=+b.dataset.v;audio();save();marks();if(k=='gfx'&&was!=opt[k])loadView()});
const solo=m=>{if(net.r)bye();start(m)};$('one').onclick=()=>solo('one');$('two').onclick=()=>solo('two');$('uebgo').onclick=()=>{if(net.r)bye();start('one');ueben.starten()};$('leave').onclick=()=>bye();$('again').onclick=()=>start('net');$('pause').onclick=()=>{if(G.phase!='over')showMenu(true)};
const wirt=()=>open(String(1000+rnd()*9000|0));
// Online-Fassung: Mitspieler aus der Liste „Wer ist da?“ wählen (online/raum.js), der Link bleibt als zweiter Weg
if(window.RAUM?.halle){RAUM.spiel={wirt:()=>{if(!net.r)wirt()},gast:(c,p)=>{if(!net.r)open(c,p)}};const z=()=>{const n=RAUM.halle.zahl;$('net').textContent='Mitspieler suchen'+(n?` (${n} da)`:'')};addEventListener('raumhalle',z);z()}
$('net').onclick=()=>{if(net.r)return;if(window.RAUM?.halle&&net.room){RAUM.halle.auf();return}if(!net.room){note(net.off||!window.claude?.use?'Die Verbindung klappt in diesem Browser leider nicht.':'Die Verbindung wird noch aufgebaut. Bitte gleich noch einmal tippen.');return}wirt()};
$('fan').onclick=()=>{opt.fans=!opt.fans;save();marks();audio()};$('voc').onclick=()=>{opt.voice=!opt.voice;save();marks();if(!opt.voice)hush()};$('resume').onclick=()=>{audio();showMenu(false)};
$('tst').onclick=()=>{if(!menuOpen)showMenu(true);soundTest()};
$('snd').onclick=e=>{opt.sound=!opt.sound;if(!opt.sound)quiet?.pause();audio();save();marks();if(!menuOpen)cv.focus({preventScroll:true})};
// Vollbild: Wo der Browser es nicht anbietet (iPhone), verschwindet die Taste, und die Hilfe erklärt es
const FS=$('stage').requestFullscreen||$('stage').webkitRequestFullscreen,fsOn=()=>document.fullscreenElement||document.webkitFullscreenElement,fsOk=!!FS&&(document.fullscreenEnabled??document.webkitFullscreenEnabled)!==false;
if(!fsOk){$('full').hidden=true;$('fsh').hidden=!/iPhone|iPod/.test(navigator.userAgent)}
// Vollbild ist der Standard: Jeder Anpfiff schaltet es ein. Wer es verlässt (Taste im Menü oder Esc), bleibt beim Fenster, bis er es wieder einschaltet
async function vollbild(){if(!fsOk||opt.voll===0||fsOn())return;try{await FS.call($('stage'));if(document.body.classList.contains('touch'))await screen.orientation?.lock?.('landscape')}catch{}}
$('full').onclick=async()=>{const an=!!fsOn();opt.voll=an?0:1;save();try{await(an?(document.exitFullscreen||document.webkitExitFullscreen).call(document):FS.call($('stage')))}catch{note('Vollbild ist hier gesperrt. Das Spiel nutzt schon die ganze verfügbare Fläche.')}};
for(const e of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,()=>{$('full').textContent=fsOn()?'Vollbild beenden':'Vollbild';if(!fsOn()&&!menuOpen&&G&&G.mode!='demo'&&G.phase!='over'){if(!document.hidden&&!document.body.classList.contains('touch')){opt.voll=0;save()}showMenu(true)}});
$('how').onclick=()=>$('help').showModal();$('hx').onclick=()=>$('help').close();$('help').onclick=e=>{if(e.target==$('help'))$('help').close()};

/* ---------- Üben ---------- */
let pauseU=false;
const ueben=uebungen({get G(){return G},opt,give,passTo,loft,standard,elfmeter,goTo,run,menu:()=>menuOpen,schnitt:()=>{cutNow=1},still:hush,laden:fetchClips,jubel:()=>sfx.cheer(0),fokus:()=>cv.focus({preventScroll:true}),halt:v=>{pauseU=v;paused=v||menuOpen},ende:()=>{start('demo');showMenu(true)},
 // Der Trainer spricht die Anleitung, sobald die Aufnahme geladen ist
 sagen(n){if(!opt.voice||!opt.sound)return true;const c=clip[n];if(!c||c=='lädt'||!master)return false;hush();talk=play(n,1,master,.25);const g=fans.gain;g.setTargetAtTime(FANS*.45,ac.currentTime,.1);const s=talk;if(s)s.onended=()=>{if(talk==s||!talk){talk=null;g.setTargetAtTime(FANS,ac.currentTime,.35)}};return true}});

/* ---------- Anzeige ---------- */
// Torschützen und Spielstatistik, auf beiden Geräten aus dem Spielstand abgeleitet
let goals=[],gG=null,gN=0;
function track(){if(rep)return;const n=G.score[0]+G.score[1];if(gG!==G||n<gN){gG=G;gN=n;goals=n?goals.slice(0,n):[]}if(n>gN){gN=n;const p=G.star;goals.push({t:G.scorer,n:p>=0?SPIELER[nameNr(G.tm[G.pl[p].team],G.pl[p].n,G.pl[p].er)]:'Eigentor',m:minute()})}}
const minute=()=>Math.min(90,(G.half-1)*45+Math.min(45,G.time/G.len*45|0)+1);
// Nach dem gewonnenen Finale gehört das Bild zuerst dem Pokal
const pokalZeit=()=>G.cup?.r==2&&G.timer>110&&(G.so?G.so.tore[0]>G.so.tore[1]:G.score[0]>G.score[1]);
let sk='';
function stats(){const show=!rep&&G.mode!='demo'&&(G.phase=='half'||G.phase=='over'&&(menuOpen||!pokalZeit())),el=$('stat');el.hidden=!show||menuOpen;const box=$('statm');box.hidden=!(show&&menuOpen);if(!show)return;const k=G.st.join()+G.score+menuOpen;if(k==sk)return;sk=k;const s=G.st,q=s[0]+s[1]||1,pc=Math.round(s[0]/q*100),rows=[['Ballbesitz',pc,100-pc,' %'],['Schüsse',s[2],s[3],''],['Paraden',s[4],s[5],''],['Fouls',s[6],s[7],'']];
 const goal=t=>goals.filter(g=>g.t==t).map(g=>g.n+' '+g.m+'.').join(', ');const h=`<div class="tore"><span>${goal(0)}</span><span>${goal(1)}</span></div>`+rows.map(([n,a,b,u])=>`<div class="zeile"><b>${a}${u}</b><span>${n}</span><b>${b}${u}</b><div class="bal"><i style="width:${a+b?a/(a+b)*100:50}%;background:${KITS[0].J}"></i><i style="flex:1;background:${KITS[1].J}"></i></div></div>`).join('');
 el.querySelector('.in').innerHTML=box.innerHTML=h;put('stk',G.phase=='half'?'Halbzeit':G.so?`Abpfiff, ${G.so.tore.join(' : ')} im Elfmeterschießen`:'Abpfiff');put('st0',NAMES[0]);put('st1',NAMES[1]);put('sts',G.score.join(' : '))}
function lower(){const g=!G.ueb&&G.phase=='goal'&&!rep&&!menuOpen&&G.timer<205&&goals[goals.length-1],i=G.phase=='restart'&&G.half==1&&!G.time&&G.timer>84&&G.timer<EINLAUF-90&&!menuOpen&&!rep;$('low').classList.toggle('da',!!(g||i));if(g){put('l1',g.n);put('l2',g.m+'. Minute');put('lz',G.star>=0?String(NR[G.star%M]):'!');const k=KITS[g.t];$('lz').style.background=k.J;$('lz').style.color=k.g=='w'||k.J=='#f7f7f4'||k.g=='y'?'#141c2e':'#fff'}else if(i){put('l1',NAMES[0]+' gegen '+NAMES[1]);put('l2',G.cup?G.cup.name:['Abendspiel','Bei bestem Wetter','Regenschlacht'][opt.mood]);put('lz','TP');$('lz').style.background='#ff5a40';$('lz').style.color='#141c2e'}}
const put=(id,s)=>{const e=$(id);if(e.textContent!=s)e.textContent=s};
let clock='';
const KURZ=['DEU','ITA','FRA','SPA','ENG','NIE','BRA','ARG'];
function hud(){ueben.anzeige();put('score',G.mode=='demo'?'– : –':G.score.join(' : '));const m=(G.half-1)*45+Math.min(45,G.time/G.len*45|0);clock=G.mode=='demo'?'Vorschau':G.so?'Elfmeter':m+'. Minute';put('clock',G.mode=='demo'?'':G.so?'n. E.':G.nt>0&&G.time>=G.len?m+'+'+Math.min(G.nt,1+((G.time-G.len)/nachMin()|0))+"'":m+"'");elfer();
 const wt=G.mode=='net'&&G.phase!='over'?net.wait||(net.hp&&net.me||!net.me&&net.peer?.presence.z?'Das andere Gerät macht Pause':''):'';for(const i of[0,1]){put('n'+i,KURZ[G.tm[i]]+(G.mode=='net'&&net.me==i?' (du)':''));$('f'+i).style.background=KITS[i].J}track();stats();lower();const ruhig=G.phase=='half'||G.phase=='over'&&!pokalZeit()||G.phase=='goal'&&!rep&&!G.ueb&&G.timer<200||G.phase=='restart'&&G.half==1&&!G.time&&G.timer>84;put('msg',menuOpen?'':wt||(einlauf()?G.timer<EINLAUF-90?'':'Taste: weiter':ruhig?'':G.msg))}
// Punkte des Elfmeterschießens: gefüllt = drin, leer = noch offen, Kreuz = vergeben
let ek='';function elfer(){const s=!rep&&!menuOpen&&G.phase!='over'&&G.so,el=$('elfer');document.body.classList.toggle('schuss',!!s);el.hidden=!s;if(!s)return;const k=JSON.stringify(s.res)+G.tm;if(k==ek)return;ek=k;const n=Math.max(5,s.n[0],s.n[1]);el.innerHTML=[0,1].map(t=>`<div><span>${KURZ[G.tm[t]]}</span>${Array.from({length:Math.min(n,8)},(_,i)=>{const r=s.res[t][i+n-Math.min(n,8)];return`<i class="${r==null?'':r?'ja':'nein'}"></i>`}).join('')}<b>${s.tore[t]}</b></div>`).join('')}
const rc=$('radar').getContext('2d');
function radar(){const aus=!opt.mini||einlauf()||G.ball.hand||G.pen||G.phase=='goal'||G.phase=='half'||G.phase=='over'||G.phase=='card'||G.phase=='med'||$('low').classList.contains('da');$('radar').hidden=aus;document.body.classList.toggle('tafel',!$('stat').hidden);if(menuOpen||rep||aus)return;const x=rc,q=.3;x.clearRect(0,0,180,86);x.fillStyle='#0f2a1dcc';x.fillRect(0,0,180,86);x.strokeStyle='#ffffff88';x.strokeRect(6.5,6.5,167,72);x.beginPath();x.moveTo(90,7);x.lineTo(90,78);x.stroke();const at=(a,b)=>[6+(a-L)*q,6.5+(b-T)*q];
 for(const p of on()){const[a,b]=at(p.x,p.y),s=human(p.team)&&G.sel[p.team]==p.i;x.fillStyle=(p.n?KITS:GK)[p.team].J;x.beginPath();x.arc(a,b,s?4.4:3.2,0,7);x.fill();x.lineWidth=s?2:1;x.strokeStyle=s?(p.team?'#46d9ff':'#ffe14d'):'#0b1420';x.stroke();x.lineWidth=1}const[a,b]=at(G.ball.x,G.ball.y);x.fillStyle='#fff';x.strokeStyle='#0b1420';x.beginPath();x.arc(a,b,2.6,0,7);x.fill();x.stroke()}
let prev=0,acc=0,cutNow=1,seenPh='',seenPen=false;
function blink(){const f=$('cut');f.style.transition='none';f.style.opacity=1;f.offsetWidth;f.style.transition='opacity .45s';f.style.opacity=0}
function advance(t){const dt=Math.min(100,t-prev);prev=t;const pace=dt*(G.mode=='demo'?1:SPEED[G.sp]),host=G.mode=='net'&&net.me==0,guest=net.r&&net.me==1,stop=host&&G.phase!='over'&&(net.wait||net.peer?.presence.z);// nach dem Abpfiff geht es auch ohne das andere Gerät weiter
 if(rep&&guest&&G.phase!='over')endReel(false);let moving=true;
 if(rep){acc=0;playReel(dt);if(guest)sync(t,{x:0,y:0,act:0,hit:0})}
 else if(guest){acc+=pace;let i;while(acc>=1000/60){const q=read()[0];i=i?{...q,hit:i.hit||q.hit}:q;snap();if(G.mode=='net'){glide();record()}else step([q,q]);acc-=1000/60}if(menuOpen)i=null;sync(t,i||net.li);if(i)net.li={...i,hit:0};if(G.mode=='net'&&G.phase=='over'&&!net.ov){net.ov=setTimeout(()=>{if(G.mode=='net'&&G.phase=='over')reel()},3400)}else if(G.phase!='over'){if(net.ov&&menuOpen)showMenu(false);clearTimeout(net.ov);net.ov=0}}
 else if(paused||stop)moving=false;
 else{acc+=pace;while(acc>=1000/60){const q=read();if(host)q[1]=remote();snap();step(q);record();acc-=1000/60;if(rep||menuOpen){acc=0;break}}}
 if(!guest)sync(t);return{dt,moving}}
// Mitspieler, den ein kurzer Druck jetzt anspielen würde; vor dem Tor wird geschossen, dann bleibt die Marke weg
function passMarke(t){const w=G.ball.owner>=0?G.pl[G.ball.owner]:null;if(w&&!w.n&&w.team==t&&human(t)&&G.phase=='play'&&!G.pen&&G.mode!='net')return G.ball.kr||G.ball.std==3||!G.ball.fuss?-1:wurfZiel(w,w.wx||0,w.wy||0,G.charge[t]<9?0:(G.charge[t]-8)/28).i;
 if(!human(t)||G.phase!='play'||G.pen||G.ball.hand||G.ball.owner!=G.sel[t]||G.mode=='net'&&net.me!=t||G.charge[t]>9)return-1;const p=G.pl[G.sel[t]],d=adir(t);if(!p.n||!G.ball.std&&p.dx*d>.35&&Math.abs(p.y-MY)<105&&Math.abs((d>0?R:L)-p.x)<175)return-1;return passZiel(p,p.dx,p.dy)?.i??-1}
function show3d(dt,moving){const real=G;if(rep)G=rep.g;hud();const ph=G.phase;if(ph=='restart'&&/goal|half|over|med/.test(seenPh)||!rep&&!!G.pen!=seenPen&&(G.pen||ph!='goal')){cutNow=1}seenPen=!!G.pen;seenPh=ph;if(cutNow&&!menuOpen)blink();
 const live=G.mode!='demo'&&!rep;view?.draw(G,rep?1:clamp(acc/(1000/60),0,1),{dt:Math.max(1e-4,(moving?dt:0)/1000*(rep?rep.slow||1:1)),raw:dt,moving,kits:KITS,gk:GK,key:kitKey,wurf:live&&(G.ball.hand||G.ball.kr)&&G.ball.owner>=0&&(G.phase=='play'||G.phase=='restart')&&human(G.pl[G.ball.owner].team)&&(G.mode!='net'||net.me==G.pl[G.ball.owner].team),names:NAMES,score:$('score').textContent,clock,mau:G.mode=='net'&&net.me?G.mau:mauerBits(),mood:opt.mood,zoom:ZOOM[opt.zoom],pace:G.mode=='demo'?1:SPEED[G.sp],ziel:live&&G.pen&&G.pen.s<3&&G.mode!='two'&&G.pl[G.pen.k].team==(G.mode=='net'?net.me:0),mark:[0,1].map(t=>live&&!(G.ueb&&G.sel[t]!=G.ueb.ich&&G.ball.owner==G.sel[t]&&!G.ueb.da)&&human(t)&&!einlauf()),typ:[0,1].map(t=>typ(G.pl[G.sel[t]])),pz:[0,1].map(t=>live&&!einlauf()?passMarke(t):-1),menu:menuOpen&&!rep,touch:document.body.classList.contains('touch'),view:rep?'reel':G.mode=='demo'?'menu':'play',shot:rep?rep.tor?rep.c.winkel?rep.c.at%2?5:0:1+3*(rep.c.at%2):rep.i+(rep.c.k=='goal'?0:1):0,side:rep?(rep.c.f[rep.c.f.length-1].b[0]>320?1:-1):0,cut:!!cutNow,intro:G.phase=='restart'&&G.half==1&&!G.time&&G.timer>70&&!rep?Math.min(1,(G.timer-70)/150):0,ein:einlauf()?(EINLAUF-G.timer)/60:-1});cutNow=0;radar();music();crowd();G=real}
// Ein Fehler in einem einzelnen Bild darf das Spiel nie anhalten: das nächste Bild kommt immer
let fehler=0;function frame(t){const echt=G;if(!window.HALT)requestAnimationFrame(frame);try{teamsPruefen();const s=advance(t);show3d(s.dt,s.moving)}catch(e){if(rep&&G===rep.g)G=echt;acc=0;if(fehler++<5)console.error(e)}}
/* Bild laden: feine Fassung am Rechner, leichte am Handy */
// Männer- oder Frauenteams: auf zwei Geräten gilt die Wahl des Geräts, das das Spiel eröffnet hat
const frauen=()=>G?.mode=='net'&&net.me==1?G.fr|0:opt.fr;let gezeigt=0,laedt=0,nochmal=0;
function teamsPruefen(){if(view&&!laedt&&gezeigt!=frauen())loadView()}
async function loadView(){if(laedt){nochmal=1;return}laedt=1;gezeigt=frauen();const low=opt.gfx==2||opt.gfx==0&&(phone||(navigator.hardwareConcurrency||8)<4);try{if(view){const o=view;view=null;o.dispose();o.ren.forceContextLoss?.();const n=cv.cloneNode();cv.replaceWith(n);cv=n}await document.fonts?.load('700 40px "Barlow Condensed"').catch(()=>{});view=await createView(cv,low,gezeigt);cutNow=1;$('load').hidden=true}
 catch(e){console.error(e);$('load').hidden=false;$('load').textContent='Dieses Gerät kann das 3D-Bild gerade nicht zeigen. Bitte die Seite neu laden oder einen anderen Browser versuchen.'}laedt=0;if(nochmal){nochmal=0;return loadView()}}
async function boot(d){if(d?.G?.tm){G=d.G;dress();showMenu(true)}else{start('demo');showMenu(true)}marks();await loadView();if(!window.HALT)requestAnimationFrame(t=>{prev=t;frame(t)})}
window.claude?.hot?.snapshot?.(()=>({G:/demo|net/.test(G.mode)?null:G}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
if(window.PRUEF)window.PRUEF({ueben,standard,abstoss,einwurf,sanitaeter,get G(){return G},set G(v){G=v},get view(){return view},get rep(){return rep},advance,show3d,start,opt,give,shoot,kick,cross,foul,G_:()=>G,reel,showMenu,step,elfmeter,shootout,get cup(){return cup},net,key,pads});
