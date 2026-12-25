// Übungsplatz von Traumpass: erklärt jeden Trick, macht ihn einmal vor und zählt dann drei eigene Versuche.
// Regeln und Bewegungen kommen unverändert aus spiel.js; hier stehen nur Aufbau, Anleitung, Vorführung und Auswertung der Übungen.
const MY=184,{hypot,abs,sign}=Math,weg=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const $=i=>document.getElementById(i),I=(x=0,y=0,act=0,hit=0)=>({x,y,act,hit}),druck=(t,a,n,x=0,y=0)=>I(x,y,t>=a&&t<a+n?1:0,t==a?1:0);
const NOETIG=3,touch=()=>document.body.classList.contains('touch');
export function uebungen(X){
 const G=()=>X.G,p=i=>G().pl[i],ich=()=>p(G().ueb.ich);
 const hin=(i,x,y,dx=1)=>{const q=p(i);Object.assign(q,{out:0,x,y,ox:x,oy:y,dx,dy:0,face:dx});return q};
 // Gegner vor dem Ballführenden, Abstand reicht für etwa eineinhalb Sekunden Anlauf
 const duell=()=>{hin(4,250,MY);hin(12,365,MY,-1);X.give(p(4));G().ueb.ich=4};
 const nah=()=>weg(p(4),p(12));
 // Vorführung der Tricks: anlaufen, vor dem Gegner die Folge lenken, danach weiterlaufen
 const folge=(u,ab,n,l)=>{if(u.t<30)return I();if(!u.f&&nah()<ab)u.f=u.t;const k=u.f?(u.t-u.f)/n|0:-1;return k>=0&&k<l.length?I(...l[k]):I(1)};
 const trickZu=art=>u=>{const a=ich(),g=p(12);if(u.gut)return;if(art==3?g.ak==4&&g.stun>0:u.w==art)return u.gut=1,'ok';
  if(art==3&&u.dr&&!(a.dr>0))return'Näher an den Gegner heran';if(a.dr>0)u.dr=1;
  if(a.x>g.x+16)return'Vorbei, aber ohne Trick'};
 const tor=u=>{const g=G(),b=g.ball;if(g.phase=='goal')return'ok';if(b.nr!=u.nr&&!u.s)u.s=u.t;if(u.s&&(b.owner==8||u.t-u.s>150))return b.owner==8?'Gehalten! Ziel weiter in die Ecke':'Das war nichts'};
 const L=[
  {id:'pass',n:'Passen',x:'Lenke zu einem Mitspieler und tippe kurz auf die Taste. Der dünne Ring zeigt, wer den Ball bekommt.',k:['→','●'],
   bau(){hin(4,270,MY);hin(3,365,140,-1);hin(7,365,235,-1);X.give(p(4));G().ueb.ich=4},
   zu(u){const o=G().ball.owner;if(o==3||o==7)return'ok'},stand:u=>G().ball.nr!=u.nr?2:hypot(u.i.x,u.i.y)>.3?1:0,
   vor:u=>u.t<34?I():druck(u.t,50,4,.88,u.dreh%2?.47:-.47)},
  {id:'schuss',n:'Schießen',x:'Lauf auf das Tor zu und halte die Taste. Der Ring am Fuß zeigt die Kraft. Hoch oder runter lenken wählt die Ecke, Loslassen schießt.',k:['→','● halten','↗ oder ↘','loslassen'],tor:1,
   bau(){hin(5,440,176);hin(8,597,MY,-1);X.give(p(5));G().ueb.ich=5},zu:tor,stand:u=>{const c=G().charge[0];return G().ball.nr!=u.nr?4:c>9?abs(u.i.y)>.3?3:2:abs(u.i.x)>.3?1:0},
   vor:u=>u.t<30?I():druck(u.t,50,28,.8,u.t>58?.6:0)},
  {id:'ueber',n:'Übersteiger',x:'Lauf auf den Gegner zu. Kurz vor ihm: nur hoch lenken und gleich wieder nach rechts. Lass Rechts dabei wirklich los.',xt:'Lauf auf den Gegner zu. Kurz vor ihm: den Kreis gerade nach oben schieben und gleich wieder nach rechts.',k:['→','↑','→'],tr:1,
   bau:duell,zu:trickZu(1),vor:u=>folge(u,34,7,[[0,-1]])},
  {id:'hacke',n:'Hackentrick',x:'Lauf auf den Gegner zu. Kurz vor ihm: einmal nach links und sofort wieder nach rechts. Der Ball fliegt über den Gegner.',k:['→','←','→'],tr:2,
   bau:duell,zu:trickZu(2),vor:u=>folge(u,36,6,[[-1,0]])},
  {id:'super',n:'Super-Dribbling',x:'Dreimal schnell hin und her lenken: hoch, runter, hoch. Dann am Gegner vorbei, ihm wird schwindlig. Im Spiel danach fünf Sekunden warten.',k:['→','↑','↓','↑'],tr:3,
   bau:duell,zu:trickZu(3),vor:u=>folge(u,48,7,[[0,-1],[0,1],[0,-1]])},
  {id:'hpass',n:'Hackenpass',x:'Lauf nach rechts. Hinter Dir läuft ein Mitspieler mit: kurz nach links lenken und dabei tippen.',k:['→','←','●'],
   bau(){hin(4,240,MY);hin(3,185,190);X.give(p(4));G().ueb.ich=4},
   zu(u){const a=p(4);if(a.tr==3&&a.tt>0)u.h=1;if(G().ball.owner==3)return u.h?'ok':'Mehr Tempo, und nur kurz nach links'},stand:u=>u.h?3:u.i.x<-.3?2:u.i.x>.3?1:0,
   mit(q){const a=p(4);if(G().ball.owner!=4)return false;X.goTo(q,a.x-52,a.y+7,1.3);return true},
   vor:u=>u.t<30?I():u.t<78?I(1):u.t<84?druck(u.t,79,4,-1):I()},
  {id:'direkt',n:'Direktabnahme',x:'Der Pass kommt von der Seite. Drück die Taste, solange der Ball noch rollt. Dein Spieler schießt dann mit der ersten Berührung.',k:['Ball rollt','●','Schuss'],pass:1,
   bau(){hin(5,478,190);hin(3,508,92);hin(8,597,MY,-1);X.give(p(3));G().ueb.ich=5},
   zu(u){if(u.da&&/^Direkt/.test(G().msg))return'ok';if(u.da&&G().ball.owner==5&&!(p(5).eins>0))return'Früher drücken, solange der Ball rollt'},stand:u=>!u.da?0:p(5).eins>0?2:1,
   coach(u){if(u.t==55){u.da=1;X.passTo(p(3),p(5))}},vor:u=>druck(u.t,68,4)},
  {id:'kopf',n:'Kopfball und Volley',x:'Die Flanke kommt hoch herein. Drück die Taste, wenn der Ball in der Luft auf Dich zukommt. Dein Spieler läuft von selbst hin.',k:['Flanke','●','Kopfball'],pass:1,
   bau(){hin(5,500,205);hin(3,540,78);hin(8,597,MY,-1);X.give(p(3));G().ueb.ich=5},
   zu(u){const b=G().ball;if(u.da&&/ball!$|Volley|Fallrück/.test(G().msg))return'ok';if(u.da&&(b.owner==5||b.owner<0&&b.z<2&&u.t-u.da>40||b.owner==8))return'Früher drücken, solange der Ball fliegt'},stand:u=>!u.da?0:p(5).want>0?2:1,
   coach(u){if(u.t==55){u.da=u.t;X.loft(p(3),530,192,p(5))}},vor:u=>druck(u.t,80,4)},
  {id:'graet',n:'Grätsche',x:'Hol Dir den Ball: Lauf dem Gegner entgegen und tippe kurz, wenn er nah ist. Langes Halten grätscht härter und gibt schnell ein Foul.',k:['→','●'],
   bau(){hin(4,270,MY);hin(12,400,MY,-1);X.give(p(12));G().sel[0]=4;G().ueb.ich=4},
   zu(u){if(G().ball.owner==4)return'ok';if(p(12).x<p(4).x-22)return'Er ist vorbei. Etwas früher grätschen'},stand:u=>p(4).slide>0?2:nah()<60?1:0,
   vor:u=>{if(u.t<30)return I();if(!u.f&&nah()<36)u.f=u.t;return u.f?druck(u.t,u.f,4,-sign(p(4).x-p(12).x)):I(1)}},
  {id:'frei',n:'Freistoß',x:'Hoch oder runter lenken wählt die Torecke. Taste halten, bis der Ring gut halb voll ist, dann loslassen: Der Ball geht über die Mauer.',k:['↑ oder ↓','● halten','loslassen'],tor:1,ki:1,
   bau(){hin(5,440,150);hin(3,430,230);hin(8,597,MY,-1);for(const[i,y]of[[9,160],[10,190],[11,175],[14,205]])hin(i,520,y,-1);X.standard(1,0,452,152);const g=G();g.ueb.ich=g.ball.owner},
   zu:tor,stand:u=>{const c=G().charge[0];return G().ball.nr!=u.nr||G().ball.lauf?3:c>9?2:abs(u.i.y)>.3?1:0},vor:u=>u.t<50?I():druck(u.t,85,30,0,1)},
  {id:'elf',n:'Elfmeter',x:'Links oder rechts lenken wählt die Ecke. Taste halten für mehr Kraft, dann loslassen. Ist der Ring rot, geht der Ball oft drüber.',k:['← oder →','● halten','loslassen'],tor:1,ki:1,
   bau(){hin(5,520,MY);hin(8,597,MY,-1);X.elfmeter(0,p(5));G().msg='';G().ueb.ich=5},zu:tor,
   stand:u=>{const g=G();return g.ball.nr!=u.nr||g.pen?.s>1?3:g.charge[0]>5?2:abs(g.pen?.aim||0)>7?1:0},vor:u=>u.t<85?I():druck(u.t,125,20,u.dreh%2?-1:1)},
  {id:'alles',n:'Frei üben',x:'Probiere alles aus: drei gegen drei auf ein Tor. Es zählt nichts, und der Ball kommt immer wieder zu Dir.',k:[],ki:1,offen:1,
   bau(){hin(4,300,MY);hin(3,340,110);hin(5,400,230);hin(8,597,MY,-1);hin(12,420,170,-1);hin(9,470,130,-1);hin(14,500,215,-1);X.give(p(4));G().ueb.ich=4},
   zu(u){const g=G(),o=g.ball.owner;if(g.phase=='goal')return g.scorer?'Weiter geht’s':'Tor!';u.v=o>7?(u.v||0)+1:0;if(u.v>70||g.ball.x<150)return'Weiter geht’s'}}];
 let fertig={};try{for(const k of JSON.parse(localStorage.traumueb||'[]'))fertig[k]=1}catch{}
 // Aufbau: alle vom Platz, dann stellt die Übung ihre Spieler auf
 function neu(){const g=G(),u=g.ueb,l=L[u.i0];for(const q of g.pl)Object.assign(q,{out:2,x:-999,y:-999,ox:-999,oy:-999,vx:0,vy:0,mx:0,my:0,slide:0,stun:0,cd:0,air:0,ak:0,want:0,dr:0,dk:0,lauf:0,tt:0,tr:0,eins:0,yel:0,bt:0,fc:0,sprint:0});
  Object.assign(g.ball,{x:320,y:MY,z:0,vx:0,vy:0,vz:0,owner:-1,to:-1,safe:0,hold:0,hand:0,cv:0,std:0,an:0,rs:0,lauf:0,fuss:0,kr:0});
  Object.assign(g,{phase:'play',timer:0,pen:null,aus:null,foul:null,med:null,mauer:null,posten:null,rueck:null,vt:null,hau:null,ein:null,req:null,score:[0,0],star:-1,dom:0,tp:[0,0],dc:[0,0],wg:[{},{}],zk:0,charge:[0,0],ck:[0,0],msg:'',fl:0,time:0,nz:0,nt:-1,sch:-999,frz:0,ab:0,fk:0,half:1,level:0,ende:0});
  Object.assign(u,{t:0,s:0,f:0,da:0,h:0,w:0,gut:0,dr:0,v:0,alt:0,quer:0,pause:0,ok:0,i:I()});u.dreh++;l.bau(u);g.sel[0]=u.ich;const b=g.ball,o=p(b.owner);if(o&&!b.std){b.x=o.x+o.dx*7;b.y=o.y}b.ox=b.x;b.oy=b.y;u.nr=b.nr;
  if(u.vorf){g.sp=0;g.msg='So geht’s';g.fl=80}else{g.sp=X.opt.speed;if(u.jetzt){g.msg='Jetzt Du!';g.fl=70;u.jetzt=0}}X.schnitt();zeigen()}
 function lade(i,vorf=true){const g=G(),u=g.ueb;u.i0=(i+L.length)%L.length;const l=L[u.i0];g.ueb.ki=l.ki||0;u.n=0;u.vorf=vorf&&!!l.vor;u.jetzt=0;u.sag=1;X.still();X.laden();try{localStorage.traumueb1=l.id}catch{}neu()}
 function schluss(ok,txt){const g=G(),u=g.ueb,l=L[u.i0];u.ok=ok;u.pause=ok?g.phase=='goal'?85:65:60;if(ok&&!u.vorf&&!l.offen)u.n++;
  const voll=u.n>=NOETIG&&!l.offen;if(voll&&!u.vorf){if(ok)X.jubel();fertig[l.id]=1;try{localStorage.traumueb=JSON.stringify(Object.keys(fertig))}catch{}u.pause=130}
  g.msg=u.vorf?'':voll?'Geschafft! '+l.n+' sitzt':ok&&!l.offen?['Sehr gut!','Klasse!','Stark!'][u.dreh%3]:txt;g.fl=u.pause+9;zeigen()}
 // Vor jedem Rechenschritt: liefert die Eingabe, die gilt (eigene oder vorgeführte)
 function schritt(ein){const g=G(),u=g.ueb,l=L[u.i0];g.time=0;g.nc=1e9;g.ein=null;u.t++;if(u.sag&&X.sagen('u'+l.id))u.sag=0;
  let e=ein[0];
  if(u.vorf){// Wer lenkt oder drückt, übernimmt sofort
   const ruhig=!e.x&&!e.y&&!e.act;if(ruhig)u.frei=1;else if(u.frei&&u.t>8||e.hit){u.frei=0;u.vorf=false;u.jetzt=1;neu();return[I(),I()]}}
  if(u.pause){if(--u.pause<=0){u.frei=0;if(u.vorf){u.vorf=false;u.jetzt=1;neu()}else if(u.n>=NOETIG&&!l.offen)lade(u.i0+1);else neu();return[I(),I()]}
   if(u.vorf)e=u.ok?I(1):I();if(g.phase=='goal'){e=I();g.timer=Math.max(g.timer,70)}u.i=e;return[{...e,act:0,hit:0},I()]}
  if(u.vorf)e=l.vor(u);
  if(l.pass&&!u.da||!l.ki&&g.sel[0]!=u.ich)e=I();l.coach?.(u);u.i=e;
  // In der Vorführung springt der Torwart daneben
  if(u.vorf&&!p(8).out)for(let i=8;i<16;i++)p(i).cd=9;
  // Auswertung des bisherigen Verlaufs
  let r=null;if(g.phase=='card'||g.phase=='med')r=l.id=='graet'?'Foul! Kürzer tippen und von vorn kommen':'Foul! Noch einmal';
  r=l.zu(u)||r||(g.phase=='goal'&&!l.offen?'ok':null);if(r&&(g.phase=='card'||g.phase=='med')){if(r!='ok'){const m=r;g.phase='play';g.foul=null;for(const q of g.pl)q.stun=Math.min(q.stun,50);schluss(false,m);return[I(),I()]}}
  if(r){schluss(r=='ok',r);e={...e,act:0,hit:0}}
  if(!u.vorf&&!l.offen&&u.t>1500){u.vorf=!!l.vor;neu();return[I(),I()]}
  return[e,I()]}
 // Der Ball ist im Aus: kein Einwurf und kein Abstoß, die Übung beginnt einfach neu
 function aus(){const g=G(),u=g.ueb;if(!u.pause)schluss(false,L[u.i0].tor?g.last?'Gehalten! Gleich noch einmal':'Daneben! Gleich noch einmal':'Im Aus. Gleich noch einmal')}
 // Meldung aus der Lenkerkennung: w ist der erkannte Trick (0 keiner), z ihr Zähler. Liefert den Trick, der hier gelten soll
 function merk(w,z,a,e){const g=G(),u=g.ueb,l=L[u.i0];if(!l.tr)return w;const n=z.n||0;if(u.pause)return 0;
  if(w&&w!=l.tr){if(l.tr==2&&w==1)tipp('Das war ein Übersteiger. Lenke ganz nach links');else if(l.tr==1&&w==2)tipp('Das war ein Hackentrick. Lenke nach oben');w=0}
  else if(!w&&u.alt>0&&!n&&!(l.tr==3&&u.alt>2))tipp('Etwas schneller hintereinander');
  // Schräg gelenkt statt losgelassen: der häufigste Grund, warum nichts passiert
  if(!w&&!n&&abs(e.x)>.5&&abs(e.y)>.5&&nah()<70){if(++u.quer==12)tipp(touch()?'Schieb gerade nach oben, nicht schräg':'Lass Rechts dabei kurz los')}else if(!e.y)u.quer=0;
  u.alt=n;if(w&&w<3&&!(nah()<46)){tipp('Erst näher an den Gegner heran');return 0}if(w)u.w=w;return w}
 const tipp=s=>{const g=G();if(g.ueb.vorf)return;g.msg=s;g.fl=110};
 // Mitspieler und Gegner stehen bereit, statt selbst zu spielen; true heißt: hier erledigt
 function andere(q){const g=G(),u=g.ueb,l=L[u.i0],b=g.ball;if(l.ki)return false;if(q.stun>0||q.slide>0||q.air>0)return true;if(l.mit&&!q.team&&l.mit(q))return true;
  if(q.team&&b.owner==q.i){X.run(q,-1,Math.sin(u.t*.05)*.35,.62);return true}
  if(q.team&&l.tr&&u.t>30&&!u.gut){const a=ich(),d=weg(a,q);if(d>26)X.goTo(q,q.x-9,q.y+Math.max(-9,Math.min(9,a.y-q.y)),.42);else{q.vx*=.8;q.vy*=.8}q.dx=sign(a.x-q.x)||-1;q.dy=0;return true}
  if(!q.team&&b.to==q.i&&b.owner<0)return false;
  q.vx*=.8;q.vy*=.8;const x=b.x-q.x,y=b.y-q.y,m=hypot(x,y)||1;q.dx=x/m;q.dy=y/m;if(abs(q.dx)>.2)q.face=sign(q.dx);return true}
 /* Anzeige: schmale Tafel oben links, darunter leuchten die Schritte und die gerade gelenkte Richtung */
 let bild='';
 function zeigen(){const u=G().ueb,l=L[u.i0];$('ut').textContent=l.n;$('ux').textContent=touch()&&l.xt||l.x;$('un').innerHTML=l.offen?'':Array.from({length:NOETIG},(_,i)=>`<i class="${i<u.n?'ja':''}"></i>`).join('');$('un').setAttribute('aria-label',l.offen?'':`${u.n} von ${NOETIG} geschafft`);
  $('us').innerHTML=l.k.map(k=>`<span>${k}</span>`).join('');$('uv').hidden=!l.vor;$('uv').textContent=u.vorf?'Selbst üben':'Vormachen';bild=''}
 function anzeige(){const u=G()?.ueb,an=!!u&&!X.menu();$('ueb').hidden=!an;document.body.classList.toggle('ueben',!!u);if(!an)return;const l=L[u.i0],z=G().wg[0],n=u.pause?u.ok?9:0:l.tr?u.gut?9:u.i.x||u.i.y||z.n?1+(z.n||0):0:l.stand?.(u)||0,e=u.i,s=[n,e.x>.3,e.x<-.3,e.y>.3,e.y<-.3,e.act,u.vorf].join();if(s==bild)return;bild=s;
  [...$('us').children].forEach((c,i)=>c.className=i<n?'ja':'');const t=$('uk').children;[e.y<-.3,e.x<-.3,e.y>.3,e.x>.3,e.act].forEach((a,i)=>t[i].className=a?'an':'')}
 function liste(){$('uebll').innerHTML=L.map((l,i)=>`<button data-i="${i}"><b>${l.n}</b><span>${l.offen?'ohne Zählen':fertig[l.id]?'✓ geschafft':'noch offen'}</span></button>`).join('');X.halt(true);$('uebl').showModal()}
 $('uebll').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('uebl').close();lade(+b.dataset.i)};
 $('uebl').onclose=()=>{X.halt(false);X.fokus()};$('ublz').onclick=()=>$('uebl').close();$('uebl').onclick=e=>{if(e.target==$('uebl'))$('uebl').close()};
 const taste=f=>()=>{f();X.fokus()};$('uz').onclick=taste(()=>lade(G().ueb.i0-1));$('uw').onclick=taste(()=>lade(G().ueb.i0+1));
 $('uv').onclick=taste(()=>{const u=G().ueb;u.vorf=!u.vorf;u.frei=0;u.jetzt=!u.vorf;if(u.vorf)u.sag=1;neu()});$('ul').onclick=liste;$('ue').onclick=()=>X.ende();
 return{L,schritt,aus,merk,andere,anzeige,lade,starten(i){G().ueb={i0:0,n:0,t:0,ich:4,dreh:0,vorf:true,i:I()};if(i==null){let k='';try{k=localStorage.traumueb1}catch{}i=Math.max(0,L.findIndex(l=>l.id==k))}lade(i)},clip:()=>'u'+L[G().ueb.i0].id,ids:L.map(l=>'u'+l.id)}}
