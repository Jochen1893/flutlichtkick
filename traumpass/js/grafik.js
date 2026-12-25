// Verbindet den Spielstand mit dem 3D-Bild: Figuren, Ball, Schiedsrichter, Markierungen, Funken, Kameras.
import * as T from 'three';
import{buildStadium,HX,HZ,GH,GOAL,DEEP}from'./stadion.js';
import{loadBody,Figur,M,NR,nameNr}from'./figuren.js';
import{createPost}from'./nachbild.js';
const {sin,cos,abs,PI,min,max,hypot,atan2,random:rnd}=Math,clamp=(v,a,b)=>v<a?a:v>b?b:v,MX=320,MZ=184,R=1.5;
// Torjubel, für jedes Tor im Spiel ein anderer: 0 Traube um den Torschützen, 1 alle auf einen Haufen, 2 die Traube fällt um.
// Aus dem Spielstand berechnet, damit beide Geräte dasselbe zeigen. Das erste Tor bekommt immer den Haufen
export const jubelArt=G=>G.star<0?0:[1,0,1,2][(G.score[0]+G.score[1]+3)%4],JUBEL=G=>jubelArt(G)==1?310:230;
export const P_COL=['#ffe14d','#46d9ff'];
export async function createView(cv,low,frauen=0){
 const ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.toneMapping=T.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;
 const scene=new T.Scene,cam=new T.PerspectiveCamera(26,1.78,8,4000);let dpr=min(devicePixelRatio||1,low?1.6:2),W=0,H=0;
 const w=frauen?'-w':'';const post=low?null:createPost(ren);const[body,klein]=await Promise.all([loadBody(`modell/figur${w}${low?'-klein':''}.json`),low?null:loadBody(`modell/figur${w}-klein.json`).catch(()=>null)]);body.schatten=klein;const sta=buildStadium(scene,ren,low);
 const figs=[];for(let i=0;i<2*M;i++){const f=new Figur(body,{seed:i,keeper:i%M==0});scene.add(f.root);f.off=[0,0];figs.push(f)}
 const ref=new Figur(body,{seed:9,hair:0});scene.add(ref.root);ref.at=[-20,-30];ref.v=0;ref.dress({J:'#232a3a',A:'#ff8fb0',P:'#232a3a',C:'#232a3a',m:'seite',B:'#ffffff'},'');
 // Sanitäter und Trage, nur bei Verletzungen zu sehen
 const sani=[0,1].map(i=>{const f=new Figur(body,{seed:i?7:4,hair:i?4:0});scene.add(f.root);f.root.visible=false;f.dress({J:'#ff8a1f',A:'#f4f6f8',P:'#26314a',C:'#26314a',m:'seite',B:'#1b2233'},'');return f});
 const trage=new T.Group;{const st=new T.MeshStandardMaterial({color:'#d9dee6',roughness:.4,metalness:.5}),tu=new T.MeshStandardMaterial({color:'#ff6a2b',roughness:.8});for(const x of[-3,3]){const m=new T.Mesh(new T.CylinderGeometry(.28,.28,27,8).rotateX(PI/2),st);m.position.x=x;m.castShadow=true;trage.add(m)}const m=new T.Mesh(new T.BoxGeometry(6,.35,20),tu);m.castShadow=true;trage.add(m);trage.visible=false;scene.add(trage)}
 const card=new T.Mesh(new T.BoxGeometry(.13,.19,.01),new T.MeshBasicMaterial({color:'#ffd93a'}));card.position.set(-.10,-.17,.03);ref.bones[13].add(card);card.visible=false;
 // Linienrichter: je eine Hälfte, einer an jeder Seitenlinie, auf Höhe des vorletzten Verteidigers
 const HZL=128,linie=[0,1].map(i=>{const f=new Figur(body,{seed:i?12:3,hair:i?2:0});scene.add(f.root);f.dress({J:'#232a3a',A:'#ff8fb0',P:'#232a3a',C:'#232a3a',m:'seite',B:'#ffffff'},'');f.at=[i?-120:120,i?HZL:-HZL];f.v=0;f.za=9;
  const st=new T.Mesh(new T.CylinderGeometry(.012,.012,.62,6),new T.MeshStandardMaterial({color:'#e9e4d8',roughness:.6})),tu=new T.Mesh(new T.PlaneGeometry(.34,.28),new T.MeshStandardMaterial({color:i?'#ffd23a':'#ff7a2a',roughness:.8,side:T.DoubleSide}));st.position.set(-.04,-.36,.03);tu.position.set(-.04,-.52,.2);tu.rotation.y=PI/2;st.castShadow=tu.castShadow=true;f.bones[13].add(st,tu);return f});
 function linienrichter(G,o,dt,run,t,bx,bz,weg,blob){const on=G.phase,m=G.msg||'',neu=m!=S.lm&&/^(Einwurf|Ecke|Abstoß) /.exec(m);S.lm=m;
  if(neu&&!o.cut){const w=neu[1],i=w=='Einwurf'?(bz<0?0:1):bx>0?0:1,f=linie[i],d=(m.endsWith(o.names[0])?1:-1)*(G.half==1?1:-1);f.za=0;f.zw=w=='Ecke'?.85:w=='Abstoß'?1.5:1.85;f.zy=w=='Einwurf'?d*(i?PI-1.15:1.15):w=='Ecke'?(i?-PI/2:PI/2):i?PI:0}
  linie.forEach((f,i)=>{f.root.visible=!weg&&!(i&&o.touch);if(!f.root.visible)return;const h=i?-1:1,L=[];for(const p of G.pl)if(!p.out&&(p.team==0?1:-1)*(G.half==1?1:-1)==-h)L.push((p.x-MX)*h);L.sort((a,b)=>b-a);
   let x=h*clamp(max(L[1]||0,min(bx*h,HX)),2,HX-2);const aus=(G.ball.hand||/^Einwurf/.test(m))&&abs(bz)>HZL-16&&(bz>0)==!!i&&abs(bx-f.at[0])<20;if(aus)x=bx+(f.at[0]>=bx?20:-20);const dx=x-f.at[0];if(o.cut&&abs(dx)>60)f.at[0]=x;const w=run&&(f.za>2.3||aus)?Math.sign(dx)*min(abs(dx),66*dt*min(1,abs(dx)/14)):0;if(abs(dx)>1.5||f.v>1)f.at[0]+=w;f.v+=(abs(w)/dt/10-f.v)*min(1,dt*8);f.za+=dt*run;
   const feld=i?PI:0,zeigt=f.za<2.3,seit=f.v<3.4,q=Math.sign(dx)*(i?-1:1);f.pose({x:f.at[0],z:f.at[1],v:f.v,t,yaw:zeigt&&f.za>.7?f.zy:seit?feld:dx>0?PI/2:-PI/2,vor:seit&&f.v>.4?0:1,quer:seit&&f.v>.4?q:0,look:seit&&!zeigt?clamp((bx-f.at[0])*(i?-1:1)/90,-1,1):0,fahne:zeigt?f.za<.7?3:f.zw:f.v>3.4?.35:.12},dt);blob(f.at[0],f.at[1],13)})}
 // Ball: weißer Grund, drei geschwungene Bänder
 const bt=document.createElement('canvas');bt.width=512;bt.height=256;{const x=bt.getContext('2d');x.fillStyle='#fbfbf8';x.fillRect(0,0,512,256);for(const[c,w,o,a]of[['#18233a',34,0,62],['#ff5a40',13,.42,62],['#18233a',26,PI,-58]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();for(let i=-8;i<=520;i+=4)x.lineTo(i,128+sin(i/512*4*PI+o)*a);x.stroke()}}
 const btx=new T.CanvasTexture(bt);btx.colorSpace=T.SRGBColorSpace;const ball=new T.Mesh(new T.SphereGeometry(R,28,20),new T.MeshStandardMaterial({map:btx,roughness:.38}));ball.castShadow=true;scene.add(ball);
 // Weiche Schatten direkt unter den Füßen und unter dem Ball
 const bl=document.createElement('canvas');bl.width=bl.height=64;{const x=bl.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(0,14,6,.75)');g.addColorStop(1,'rgba(0,14,6,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}
 const blobs=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(bl),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),2*M+4);blobs.frustumCulled=false;blobs.renderOrder=1;scene.add(blobs);
 // Ring am Boden mit Kraftanzeige, Pfeil über dem Kopf, Ziel des Passes
 const ringM=c=>new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,uniforms:{c:{value:new T.Color(c)},f:{value:0}},vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;uniform vec3 c;uniform float f;void main(){float r=length(p),e=fwidth(r)*1.2,a=smoothstep(.62-e,.62,r)*smoothstep(.74+e,.74,r)*.95;float ang=fract(atan(p.x,-p.y)/6.28319+1.);float b=smoothstep(.78-e,.78,r)*smoothstep(1.,1.-e,r)*step(.01,f);vec3 q=mix(vec3(1.,.86,.25),vec3(1.,.16,.1),smoothstep(.7,.95,f));vec3 k=c;if(b>0.){k=ang<f?q:vec3(.02,.04,.08);a=ang<f?.95:.45*b;}a+=smoothstep(.62,.0,r)*.12;gl_FragColor=vec4(k,a);\n#include <colorspace_fragment>\n}'});
 const rings=P_COL.map(c=>{const m=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-PI/2),ringM(c));m.scale.setScalar(12);m.position.y=.12;m.renderOrder=2;scene.add(m);const a=new T.Mesh(new T.ConeGeometry(2.1,3.4,4).rotateX(PI),new T.MeshBasicMaterial({color:c,toneMapped:false}));scene.add(a);return{m,a}});
 // Kleines Zeichen für den Spielertyp über dem Pfeil: Blitz, Ball mit Schweif, Zickzack
 const typT=[1,2,3].map(n=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#0f1a2ecc';x.beginPath();x.arc(32,32,30,0,7);x.fill();x.fillStyle=x.strokeStyle='#ffffff';x.lineWidth=6;x.lineJoin=x.lineCap='round';x.beginPath();if(n==1){for(const[a,b]of[[36,10],[18,36],[30,36],[26,54],[46,28],[34,28]])x.lineTo(a,b);x.fill()}else if(n==2){x.arc(42,24,10,0,7);x.fill();x.beginPath();for(const[a,b,c,d]of[[30,26,14,34],[34,34,16,46],[42,40,30,52]]){x.moveTo(a,b);x.lineTo(c,d)}x.stroke()}else{for(const[a,b]of[[14,44],[26,20],[38,44],[50,20]])x.lineTo(a,b);x.stroke()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}),typS=[0,1].map(()=>{const s=new T.Sprite(new T.SpriteMaterial({map:typT[0],transparent:true,depthWrite:false,toneMapped:false,opacity:.85}));s.scale.setScalar(5);s.visible=false;scene.add(s);return s});
 const goalRing=new T.Mesh(new T.RingGeometry(6.2,7.2,32).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));goalRing.position.y=.1;scene.add(goalRing);
 // Wer den nächsten Pass bekommt
 const passR=P_COL.map(c=>{const m=new T.Mesh(new T.RingGeometry(4.6,5.4,32).rotateX(-PI/2),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));m.position.y=.1;scene.add(m);return m});
 // Zielkreis beim Einwurf
 const wurfK=new T.Group;for(const[a,b,c]of[[5.2,6.6,.9],[0,1.5,.9],[6.6,12,.16]]){const m=new T.Mesh(new T.RingGeometry(a,b,36).rotateX(-PI/2),new T.MeshBasicMaterial({color:P_COL[0],transparent:true,opacity:c,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));wurfK.add(m)}wurfK.position.y=.14;scene.add(wurfK);
 // Zielkreis im Tor beim Elfmeter
 const zielK=new T.Mesh(new T.RingGeometry(2.4,3.3,28).rotateY(PI/2),new T.MeshBasicMaterial({color:P_COL[0],side:T.DoubleSide,transparent:true,opacity:.85,depthTest:false,toneMapped:false}));zielK.renderOrder=5;scene.add(zielK);
 // Schweif des Balls
 const TN=16,tp=new Float32Array(TN*6),ta=new Float32Array(TN*2),tg=new T.BufferGeometry;tg.setAttribute('position',new T.BufferAttribute(tp,3));tg.setAttribute('a',new T.BufferAttribute(ta,1));{const ix=[];for(let i=0;i<TN-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);tg.setIndex(ix)}
 const trail=new T.Mesh(tg,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float v;void main(){gl_FragColor=vec4(1.,1.,1.,v);}'}));trail.frustumCulled=false;scene.add(trail);const hist=[];
 // Grashalme und Konfetti
 const PN=low?160:360,bits=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({side:T.DoubleSide}),PN),pp=[...Array(PN)].map(()=>({l:0}));bits.frustumCulled=false;bits.setColorAt(0,new T.Color('#fff'));scene.add(bits);let pi=0;const cc=new T.Color,ob=new T.Object3D;
 function spark(x,y,z,vx,vy,vz,l,s,c,g){const i=pi++%PN;pp[i]={x,y,z,vx,vy,vz,l,s,g,r:rnd()*6};bits.setColorAt(i,cc.set(c));bits.instanceColor.needsUpdate=true}
 const chips=(x,z,vx,vz,n)=>{for(let i=0;i<n;i++)spark(x,.6,z,vx*(8+rnd()*22)+(rnd()-.5)*22,14+rnd()*30,vz*(8+rnd()*22)+(rnd()-.5)*22,.5+rnd()*.4,.5+rnd()*.7,rnd()<.8?'#4c8f36':'#6b5431',110)};
 // Verlorener Schuh, aus dem Netz der Figur geschnitten
 const boot=(()=>{const g=body.geo(false).toNonIndexed(),P=g.attributes.position,N=g.attributes.normal,I=body.I0,a=[],n=[];for(let i=0;i<I.length;i+=3)if([0,1,2].every(k=>body.RA[I[i+k]*2]==4&&body.P[I[i+k]*3]<0))for(let k=0;k<3;k++){a.push(P.getX(i+k),P.getY(i+k),P.getZ(i+k));n.push(N.getX(i+k),N.getY(i+k),N.getZ(i+k))}
  const q=new T.BufferGeometry;q.setAttribute('position',new T.Float32BufferAttribute(a,3));q.setAttribute('normal',new T.Float32BufferAttribute(n,3));q.center();const m=new T.Mesh(q,new T.MeshStandardMaterial({color:'#f4f6f8',roughness:.35,side:T.DoubleSide}));m.scale.setScalar(12);m.castShadow=true;m.visible=false;scene.add(m);return m})();
 // Schwindel: drei kleine Bälle kreisen um den Kopf
 const kreis=new T.InstancedMesh(new T.SphereGeometry(.85,14,10),new T.MeshStandardMaterial({map:btx,roughness:.4}),12);kreis.frustumCulled=false;kreis.count=0;scene.add(kreis);let kn=0;
 const S={owner:-1,phase:'',v:{p:new T.Vector3(250,120,240),t:new T.Vector3,f:26},cut:1,bx:0,by:0,bz:0,bvx:0,scene:-1,slow:0,n:0,shake:0,mt:0,eng:false,dof:0,fok:new T.Vector3};
 const sieger=G=>{const[a,b]=G.so?.done?G.so.tore:G.score;return a==b?-1:a>b?0:1};
 // Pokal nach dem Finale: der Torjäger der Sieger stemmt ihn in die Höhe
 const pokal=new T.Group;{const gold=new T.MeshStandardMaterial({color:'#ffc93d',metalness:.95,roughness:.22}),k=new T.Mesh(new T.LatheGeometry([[.0,0],[1.5,0],[1.5,.5],[.5,1.0],[.38,2.0],[.9,2.6],[1.9,3.6],[2.3,5.2],[2.1,5.25],[1.6,3.7],[0,3.0]].map(p=>new T.Vector2(...p)),28),gold);k.castShadow=true;pokal.add(k);const s=new T.Mesh(new T.CylinderGeometry(1.7,1.8,.9,28),new T.MeshStandardMaterial({color:'#232c3e',roughness:.4}));s.position.y=-.45;pokal.add(s);for(const x of[-1,1]){const h=new T.Mesh(new T.TorusGeometry(1.05,.17,10,20,PI*1.25),gold);h.position.set(x*2.05,4.0,0);h.rotation.z=x>0?-PI*.62:PI*.38;pokal.add(h)}pokal.visible=false;scene.add(pokal)}
 const v3=new T.Vector3,v4=new T.Vector3,dv=new T.Vector3,qx=new T.Quaternion,Z=new T.Vector3(0,1,0);
 let kitK='';
 function resize(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;if(w!=W||h!=H||S.dpr!=dpr){W=w;H=h;S.dpr=dpr;ren.setPixelRatio(min(dpr,Math.sqrt((post?3.4e6:2.2e6)/(w*h))));ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}}
 /* Einlaufen: zwei Reihen aus dem Tunnel, an der Aufstellung nach außen, dann Blick zur Haupttribüne. Alles folgt aus der Zeit u,
    damit beide Geräte dasselbe sehen. Wer am weitesten außen steht, geht vorn. */
 const EZ=-34,E1=139+EZ;
 function einlaufen(f,i,u,dt,t){const n=i%M,sg=i<M?-1:1,vor=M-1-n,aus=2+8.6*n,w=max(0,u-1.5)*34+34-10*vor,s=min(w,E1+aus),da=w>=E1+aus,x=sg*(7+max(0,s-E1)),z=-139+min(s,E1);f.root.visible=s>1;f.lx=null;f.off[0]=f.off[1]=0;f.dv=f.bk=f.tw=null;f.puste=0;f.u.schw.value=0;f.u.sch.value=0;
  const s0={x,z,v:da?0:3.2,yaw:da?0:s<E1?0:sg*PI/2,t,look:da?.35*sin(t*.5+i*1.9):0,stolz:n==5&&u>5.6?2:1};if(u<.05)f.yaw=s0.yaw;f.pose(s0,dt)}
 // Nach Rot: das letzte Stück zur Ersatzbank laufen, hinsetzen und weiterschimpfen. Reine Anzeige, das Spiel läuft ohne den Spieler weiter
 function bank(f,i,team,neu,dt,t,o){let q=f.bk;f.lx=null;f.off[0]=f.off[1]=0;f.dv=null;f.tw=null;f.u.sch.value=0;f.u.nass.value=o.mood==2?1:0;
  if(!q){const frei=[1,2,0,3].find(n=>!figs.some((g,j)=>g!=f&&(j/M|0)==team&&g.bk?.n==n)),x=(team?60:-60)+(frei-1.5)*10.5;q=f.bk={n:frei,x,s:neu?0:3,X:neu?x+(team?-34:34):x,Z:neu?-119:-134};f.yaw=neu?(team?PI/2:-PI/2):0;f.v0=neu?4:0;f.kick=f.wurf=0}
  const s={t,yaw:0,v:0,look:0},dx=q.x-q.X,dz=(abs(dx)>3?-121:-128)-q.Z,d=hypot(dx,dz);
  if(!q.s&&d>1.2){const w=min(d,42*dt);q.X+=dx/d*w;q.Z+=dz/d*w;s.v=4.2;s.yaw=atan2(dx,dz);s.zorn=1}
  else{q.s+=dt;const c=(q.s+i*.7*(q.s>8?1:0))%9,auf=c>1.3&&c<3.4,Z=q.s<.35||auf?-128:-134;q.Z+=(Z-q.Z)*min(1,dt*6);q.X=q.x;s.yaw=clamp(atan2(ref.at[0]-q.X,ref.at[1]-q.Z),-.75,.75)*(auf?1:.5);if(auf)s.zorn=1;else if(q.s>.35)s.sitz=c<1.4?1:c<6.6?2:3}
  s.x=q.X;s.z=q.Z;f.pose(s,dt||1e-4)}
 /* G: Spielstand, a: Anteil zwischen zwei Rechenschritten, o: Anzeigeangaben */
 function draw(G,a,o){const dt=min(.05,o.dt),t=(S.mt+=dt),b=G.ball,on=G.phase;resize();sta.mood(o.mood);
  // Neues Spiel: frischer Rasen, saubere Trikots; in der Pause wird umgezogen, Eingewechselte sind sauber
  if(o.view!='reel'){const neu=S.spG!==G;if(neu||on=='half'&&S.spH!='half')for(const f of figs)f.dreck=neu?0:(f.dreck||0)*.3;figs.forEach((f,i)=>{const e=G.pl[i].er;if(f.erV!==e){f.erV=e;f.dreck=0}});S.spG=G;S.spH=on;sta.spurZeigen(neu)}
  const kk=o.key;if(kk!=kitK){kitK=kk;figs.forEach((f,i)=>{const t=i/M|0,n=i%M;f.dress(n?o.kits[t]:o.gk[t],String(NR[n]+(f.er?[11,2,13][f.er-1]||20:0)),nameNr(G.tm[t],n,f.er||0))});sta.dressFans(o.kits)}
  sta.board([o.names[0],o.names[1],o.score,o.clock],o.kits);
  const lp=(p,c,k)=>{const q=p[k];return q==null||abs(p[c]-q)>22?p[c]:q+(p[c]-q)*a},run=o.moving?1:0,pace=o.pace;
  let bx=lp(b,'x','ox')-MX,bz=lp(b,'y','oy')-MZ,by=lp(b,'z','oz');
  // Schuss erkannt?
  const sp=hypot(b.vx,b.vy);if(S.owner>=0&&b.owner<0&&on=='play'&&sp>1){const f=figs[S.owner],p=G.pl[S.owner];if(S.hand)f.wurf=1;else if(!p.n&&!G.pen&&!S.fuss&&!b.fuss)f.abw=1;else if(p.tt>0&&p.tr==3)f.hacke=1;else if(!(p.air>0)){f.kick=1;f.kraft=clamp((sp-1.4)/3,0,1);chips(bx,bz,b.vx/sp,b.vy/sp,sp>3.6?12:4)}}S.owner=b.owner;S.hand=b.hand;S.fuss=b.fuss;
  // Elfmeter: Schussbewegung im Moment des Kontakts
  if(G.pen&&G.pen.s==3&&S.ps==2){figs[G.pen.k].kick=1;figs[G.pen.k].kraft=1;chips(bx,bz,b.vx/(sp||1),b.vy/(sp||1),8)}S.ps=G.pen?G.pen.s:0;
  // Ball im Tor bleibt im Netz hängen
  if(abs(bx)>HX+1&&abs(bz)<GOAL&&by<GH){const ov=abs(bx)-HX-(DEEP-2.4);if(ov>0){bx=Math.sign(bx)*(HX+DEEP-2.4)}if(on=='goal'&&S.phase=='play'||S.net==1){S.net=0;S.netT=.09}}
  if(S.netT>0){S.netT-=dt;if(S.netT<=0)sta.bulge(bx>0?1:0,by+2,bz,130)}
  if(on=='goal'&&S.phase!='goal'){S.shake=0;const k=o.kits[G.scorer];S.conf={t:2.6,c:[k.J,k.A,'#ffffff','#ff5a40']}}
  if(S.conf&&S.conf.t>0&&on=='goal'){S.conf.t-=dt;const n=low?2:5;for(let i=0;i<n;i++){const p=G.pl[G.star>=0?G.star:0],x=G.star>=0?p.x-MX:bx,z=G.star>=0?p.y-MZ:bz;spark(x+(rnd()-.5)*150,26+rnd()*34,z+(rnd()-.5)*110,(rnd()-.5)*22,-4,(rnd()-.5)*22,3.2,1+rnd()*.8,S.conf.c[rnd()*4|0],5)}}
  // Super-Dribbling: der Ball tanzt quer zur Laufrichtung
  if(b.owner>=0&&(G.pl[b.owner].dr>0)){const p=G.pl[b.owner],w=sin((t+b.owner*1.7)*15)*3.1*min(1,p.dr/10);bx+=p.dy*w;bz-=p.dx*w;if(run&&rnd()<.35)chips(bx,bz,p.dx*.5,p.dy*.5,1)}
  if(o.cut&&on!='goal')S.conf=null;S.phase=on;
  // Freistoßmauer: Wer steht (o.mau), hält die Hände schützend vor sich; beim Schuss springt die ganze Reihe
  if(S.std==1&&!b.std&&b.owner<0&&on=='play')figs.forEach((f,i)=>{if(S.mau>>i&1)f.hoch=-.12-rnd()*.12});S.std=b.std;if(b.std==1)S.mau=o.mau|0;
  // Annahme erkennen: freier Ball kommt zu einem Feldspieler
  if(b.owner>=0&&S.frei&&on=='play'&&!b.hand&&!b.std&&(b.owner%M||b.fuss)&&hypot(b.vx-S.frei[0],b.vy-S.frei[1])>.5){const f=figs[b.owner];f.ann=0;f.art=S.frei[2]>8.5?2:S.frei[2]>4.5?1:0}S.frei=b.owner<0?[b.vx,b.vy,b.z]:null;
  // Figuren
  kn=0;let bi=0;const blob=(x,z,s,h=0)=>{ob.position.set(x,.08,z);ob.rotation.set(0,0,0);ob.scale.setScalar(s*(1+h*.02));ob.updateMatrix();blobs.setMatrixAt(bi++,ob.matrix)};
  const win=on=='over'?sieger(G):-1,puste=clamp(((G.half==2?.5:0)+min(1,G.time/(G.len||1))*.5-.35)/.6,0,1);
  const einl=o.ein>=0;sta.S.cho.value+=((einl||o.intro>.25?1:0)-sta.S.cho.value)*min(1,dt*2.2);
  figs.forEach((f,i)=>{const p=G.pl[i],rot=on=='card'&&G.foul&&G.foul.card==2&&G.foul.p==i;f.root.visible=true;if((p.er||0)!=(f.er||0)){f.er=p.er||0;f.neu(i+2*M*f.er);const u=i/M|0,n=i%M;f.dress(n?o.kits[u]:o.gk[u],String(NR[n]+(f.er?[11,2,13][f.er-1]||20:0)),nameNr(G.tm[u],n,f.er))}if(einl){einlaufen(f,i,o.ein,dt,t);if(f.root.visible)blob(f.root.position.x,f.root.position.z,13);return}if(on=='med'&&G.med&&G.med.o==i)return;if(p.out==2){/* beim Üben nicht dabei */f.root.visible=false;f.root.position.set(0,0,-900);return}if(p.out||rot&&G.foul.z==2){bank(f,i,p.team,rot,dt*run,t,o);blob(f.root.position.x,f.root.position.z,13,0);return}f.bk=null;let x=lp(p,'x','ox')-MX,z=lp(p,'y','oy')-MZ;
   // kleine Sprünge (Freistoß, Ecke) weich ausgleichen
   if(f.lx!=null){const d=hypot(x-f.lx,z-f.lz);if(d>9&&d<130&&!o.cut){f.off[0]+=f.lx-x;f.off[1]+=f.lz-z}else if(d>=130||o.cut)f.off[0]=f.off[1]=0}f.lx=x;f.lz=z;const ein=b.hand&&b.owner==i,k=Math.exp(-dt*(ein?3.4:5));f.off[0]*=k;f.off[1]*=k;const ov=hypot(...f.off);x+=f.off[0];z+=f.off[1];
   const still=on=='med'||on=='restart'||on=='half'||on=='over',v=on=='card'&&!(rot&&G.foul.z==1)?0:hypot(p.vx,p.vy)*6*pace*run*(still?0:1)+min(6,ov*.35),own=b.owner==i,yb=atan2(bx-x,bz-z),keep=i%M==0;
   let yaw=ov>4?atan2(-f.off[0],-f.off[1]):v<.5&&!own&&!p.air&&!(p.slide>0)&&!(p.stun>0)?yb:keep&&abs(p.vy)>.4&&!own?atan2(p.vx+(i<M?1:-1)*(G.half==1?1:-1)*1.2,p.vy):atan2(p.dx,p.dy);
   const s={x,z,v,yaw,t,wait:still||on=='card',hold:own&&keep&&!b.fuss,wirft:own&&keep&&!b.fuss&&G.charge[p.team]>8?clamp((G.charge[p.team]-6)/30,0,1):0,charge:G.charge[p.team]>6&&own&&!ein&&(!keep||b.fuss)?clamp((G.charge[p.team]-6)/30,0,1):0,want:p.want>0,slide:on=='card'?0:p.slide,stun:p.stun,air:p.air-(run?a:0),ak:p.ak,dr:p.dr||(p.tt>0&&p.tr==1?p.tt:0),hk:p.tt>0&&p.tr==2?1-p.tt/36:0,druck:p.tt>0&&(p.tr==4||p.tr==5)?p.tr==4?-1:1:0,zupf:p.tt>0&&p.tr>5?p.tr-5:0,finger:own&&keep&&!b.fuss&&on=='play'&&(G.sd+G.st[4]*3+G.st[5]*5+G.st[2]+G.st[3])%4==1};f.puste=puste;f.u.schw.value=puste*(keep?.35:1);if(s.wirft)s.finger=false;if(s.finger)s.hold=false;if(p.air<=0)s.air=0;if(p.ak==2&&p.air>0)s.yaw=atan2(-(p.face||1),0),s.turn=40;
   if(on=='play'&&!keep&&!ein&&!p.air&&!(p.stun>0)&&!(p.slide>0)){
    const geg=b.owner>=0&&b.owner!=i&&G.pl[b.owner].team!=p.team,db=hypot(bx-x,bz-z),ks=b.owner<0&&sp>1&&(b.to==i||db<45)?((x-bx)*b.vx+(z-bz)*b.vy)/sp/sp:-1;
    // Verteidiger bleiben beim langsamen Laufen dem Ball zugewandt und gehen seitwärts oder rückwärts mit; ebenso, wer einen Pass erwartet
    if(ov<4&&v>=.5&&v<3.4&&(geg&&db<85&&db>9||ks>0&&ks<30&&db<60)){s.yaw=yb;const r=atan2(p.vx,p.vy)-f.yaw;s.vor=cos(r);s.quer=sin(r)}
    if(ks>0&&ks<15&&abs((x-bx)*b.vy-(z-bz)*b.vx)/sp<11){s.nimm=1-ks/15;s.nart=by-R>8.5?2:by-R>4.5?1:0}
    // über eine Grätsche springen
    for(const g of G.pl)if(g.slide>0&&g.team!=p.team&&!g.out&&v>1.5){const q=hypot(g.x-p.x,g.y-p.y);if(q<20&&(g.x-p.x)*p.dx+(g.y-p.y)*p.dy>-4)f.hop??=0}
   }
   if(own&&f.ann!=null&&f.ann<1){f.ann+=dt*pace*2.7;s.ann=min(1,f.ann);s.nart=f.art}else f.ann=null;
   if(on=='play'&&(o.mau>>i&1)){s.mauer=1;s.v=min(s.v,.4);s.look=0}
   // Straucheln, Fallen und Aufstehen: Anfang merken
   if(p.stun>0&&!(f.ps>0)){f.s0=p.stun;f.sv=v}else if(p.stun>f.ps+2)f.s0=p.stun;if(!(p.stun>0)&&f.ps>0&&f.s0>14&&(p.ak<3||p.ak==6||p.ak==8))f.auf=1;if(!(p.slide>0)&&f.pg>0&&!(p.stun>0))f.auf=.9;f.ps=p.stun;f.pg=p.slide;s.s0=f.s0;s.sv=f.sv;
   // Einwurf: hinlaufen, Ball aufheben, über den Kopf nehmen
   if(ein){f.tw=ov>5||f.tw==null?0:min(9,f.tw+dt);if(ov<=5){s.v=0;s.ein=f.tw;s.kraft=clamp((G.charge[p.team]-6)/30,0,1);s.yaw=atan2(p.dx,p.dy)}}else f.tw=null;
   let l=yb-f.yaw;if(ein)l=0;s.look=atan2(sin(l),cos(l));if(abs(s.look)>2.2)s.look=0;
   if(on=='card'&&G.foul){if(G.foul.o==i&&p.stun>0||p.stun>200){s.hurt=1;s.stun=99}else if(G.foul.p==i&&v<.3){s[rot&&S.zeigt?'zorn':'plead']=1;s.yaw=atan2(ref.at[0]-x,ref.at[1]-z)}}
   if(rot&&G.foul.z==1)s.zorn=1;
   if(on=='goal'){if(p.team==G.scorer){const st=G.star==i,ha=jubelArt(G)==1;s.joy=st?(ha||G.timer>112?1:jubelArt(G)?[3,4,2][i%3]:3):v>1.2?5:2;if(!st&&v<=1.2&&i%4==1)s.joy=4;if(v<1){s.yaw=st?0:atan2(G.pl[max(0,G.star)].x-MX-x,G.pl[max(0,G.star)].y-MZ-z);if(G.star<0)s.yaw=0;s.look=0}}else s.sad=1}
   // Jubelhaufen: tr = Reihenfolge im Haufen, unten liegt der Torschütze
   if(p.stun>0&&p.ak==8){const r=p.tt>0?p.tr:0;s.hk=s.druck=s.zupf=0;s.joy=null;f.hz=(f.hz||0)+dt*(run||.0001);s.haufen={r,u:min(1,f.hz*2.1)};s.v=0;s.look=0}else f.hz=0;
   // Nach dem Gegentor: mit hängenden Köpfen zurück zum Anstoß, die Torschützen traben jubelnd zurück
   if(on=='goal')S.nach=G.scorer;else if(on!='restart'||!/^Anstoß/.test(G.msg||''))S.nach=null;
   if(on=='restart'&&S.nach!=null&&!o.cup){if(p.team!=S.nach)s.sad=1;else if(v>1.2&&(i==G.star||i%3==1))s.joy=5}
   if(on=='over'&&win>=0){if(p.team==win){s.joy=G.cup&&G.cup.r==2&&i==on2(G)?6:i%3==1?4:2;s.yaw=.3*(i%5-2)}else s.sad=1;s.look=0}
   // Ist der Ball weit weg, dirigiert der Torwart seine Abwehr
   if(keep&&on=='play'&&!own&&!(p.air>0)&&b.owner>=0&&G.pl[b.owner].team!=p.team&&G.tick%360<110&&abs(x-bx)>120&&abs(x-bx)<330){s.zeig=G.tick%360<55?1:2;s.ruft=1}
   if(keep&&p.air>0)f.dv=null;
   // Torwart: Flugparade
   if(keep&&!(p.air>0)){const gx=(p.team==0?1:-1)*(G.half==1?-1:1),tv=b.vx*gx,tm=tv>.9&&b.owner<0?(x-bx)*gx/tv:-1,elf=G.pen&&G.pen.s==3&&G.pen.dv&&(G.pen.k/M|0)!=p.team;
    if(!G.pen||G.pen.s<3)f.pv=0;
    const Z=bz+b.vy*max(0,tm),H=max(.12,(by+(b.vz||0)*max(0,tm)-.055*max(0,tm)**2+R)*.1);
    if(!f.dv&&!f.pv&&run&&on=='play'&&tm>1&&(elf||!G.pen&&tv>1.6&&tm<17&&abs(Z)<GOAL+10&&H<3)){const s0=elf?G.pen.dv*(1):Math.sign(Z-z);f.pv=elf?1:0;
     f.dv={p:0,q:0,g:0,z0:z,w:s0,side:-s0*(Math.sign(sin(f.yaw))||1),A:Z,H,steh:!elf&&abs(Z-z)<8,k:0,elf}}
    // Herausstürmen: flach vor die Füße des Stürmers werfen
    if(p.slide>0){s.slide=0;if(!f.dv){const s0=Math.sign(bz-z)||1;f.dv={p:0,q:0,g:0,z0:z,w:s0,side:-s0*(Math.sign(sin(f.yaw))||1),A:bz,H:.14,steh:0,k:0,am:1}}}
    const d=f.dv;if(d){const n=dt*pace*60;
     if(d.am&&d.p<.98){d.p=min(1,d.p+n/8);d.A+=(clamp(bz,z-14,z+14)-d.A)*min(1,n*.3)}else if(!d.k&&tm>.4){// Flug: Hände und Ball treffen sich im selben Moment
      d.p+=(1-d.p)*min(1,n/(tm+.6));let A=Z;if(d.elf&&abs(Z-d.w*21)>13)A=d.w*27;else if(abs(Z-z)>15&&!d.elf)A=z+Math.sign(Z-z)*15;const m=min(1,n*.35);d.A+=(A-d.A)*m;d.H+=(clamp(H,.12,2.5)-d.H)*m;d.nah=1}
     else if(d.steh||d.k){d.k=d.k||1}else{d.k=1;d.p=1}
     if(d.k){d.k+=n;if(d.steh){if(d.k>16||own)d.g+=n/14}else{d.p=1;d.q=min(1,d.k/13);if(d.k>(on=='goal'?70:own?34:26))d.g+=n/26}}
     d.halt=own;const e=d.p*d.p*(3-2*d.p),l=1-min(1,d.g)**2*(3-2*min(1,d.g));
     if(!d.steh){d.hip=clamp(d.H*.72,.24,1.45);d.th=Math.acos(clamp((d.H-d.hip)/1.12,-.1,.97));const Y=d.A-d.w*(sin(d.th)*11.2+1);s.z=z+(d.z0+(Y-d.z0)*e-z)*l;s.v=0;s.look=0}
     s.dive=d;s.sad=0;if(d.g<.5)s.yaw=gx>0?-PI/2:PI/2;if(d.g>=1)f.dv=null}}
   // Schuh verloren
   if(p.bt>0&&!(f.bt>0)&&p.bt>380){const h=hypot(b.vx,b.vy)||1;S.bo={x,y:3,z,vx:b.vx/h*62,vy:62,vz:b.vy/h*62+14,i}}f.bt=p.bt;f.u.sch.value=p.bt>0?1:0;if(S.bo&&S.bo.i==i&&!(p.bt>0))S.bo=null;
   // Spuren im Rasen und Schmutz am Trikot
   if(o.view=='play'&&run&&!still){const r=p.slide>0?1.7:p.stun>14&&v>.3?1.3:0;if(r){sta.trete(x,z,r,.16);f.dreck=min(1,(f.dreck||0)+dt*(o.mood==2?1.1:.55))}else if(on=='play'&&v>1.5&&(abs(f.yr)>4.5&&rnd()<.3||rnd()<.006))sta.trete(x+rnd()*2-1,z+rnd()*2-1,1.1,.15)}
   f.u.dreck.value=f.dreck||0;
   f.u.nass.value=o.mood==2?1:0;if(o.cut){f.w=0;f.auf=0;f.hop=f.hoch=null;f.yaw=s.yaw;f.dv=null;f.kick=0;f.v0=v;f.yr=0}
   // Bei Karten steht niemand zwischen Kamera und Schiedsrichter
   if(on=='card'&&G.foul&&i!=G.foul.p&&i!=G.foul.o&&cam.position.y<34){const q=G.pl[G.foul.p],e=z-q.y+MZ;if(e>9&&e<95&&abs(x-q.x+MX-e*.33)<34)f.root.visible=false}
   // Beim Pokal bleibt der Blick auf den Kapitän frei
   if(on=='over'&&G.cup&&G.cup.r==2&&win==0){const w=on2(G),q=G.pl[w];if(w>=0&&i!=w&&z>q.y-MZ+2&&z<q.y-MZ+110&&abs(x-q.x+MX)<60)f.root.visible=false}
   f.pose(s,dt);if(p.stun>0&&(p.ak==3||p.ak==4)&&on!='card'&&kn<10){f.root.updateMatrixWorld(true);f.bones[4].getWorldPosition(v3);for(let n=0;n<3;n++){const w=t*5+n*2.094;ob.position.set(v3.x+cos(w)*4.4,v3.y+4.6+sin(w*2)*.4,v3.z+sin(w)*4.4);ob.rotation.set(t*6,w,0);ob.scale.setScalar(1);ob.updateMatrix();kreis.setMatrixAt(kn++,ob.matrix)}}if(p.slide>0&&run&&rnd()<.6)chips(x+p.vx*4,z+p.vy*4,p.vx/3,p.vy/3,2);if(f.root.visible)blob(x,z,13,0)});
  {const q=S.bo;boot.visible=!!q;if(q){q.vy-=95*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<1){q.y=1;q.vy=q.vy<-20?-q.vy*.35:0;q.vx*=.5;q.vz*=.5}else if(q.vy)boot.rotation.set(t*13,t*5,0);if(q.y<=1&&!q.vy)boot.rotation.set(0,1.1,0);boot.position.set(q.x,q.y,q.z)}}
  {const w=on=='over'&&G.cup&&G.cup.r==2&&win==0?on2(G):-1;pokal.visible=w>=0;if(w>=0){const f=figs[w];f.root.updateMatrixWorld(true);f.hand(true,v3);f.hand(false,v4);v3.add(v4).multiplyScalar(.5);pokal.position.set(v3.x,v3.y+1.7,v3.z);pokal.rotation.y=f.yaw;const k=o.kits[win],c=[k.J,k.A,'#ffd76a','#ffffff'];if(!o.menu)for(let i=0;i<(low?1:3);i++)spark(v3.x+(rnd()-.5)*130,40+rnd()*24,v3.z+(rnd()-.5)*80,(rnd()-.5)*20,-4,(rnd()-.5)*20,3.2,1+rnd()*.8,c[rnd()*4|0],5)}}
  verletzt(G,dt*run,t);kreis.count=kn;kreis.instanceMatrix.needsUpdate=true;
  // Schiedsrichter: nach manchem Tor tanzt er kurz heimlich mit und tut dann, als wäre nichts gewesen
  if(einl){const w=max(0,o.ein-1.5)*34+49,z=-139+min(w,E1);ref.at=[0,z];ref.v=0;if(o.ein<.05)ref.yaw=0;ref.pose({x:0,z,v:w<E1?3.2:0,yaw:0,t,look:0,stolz:1},dt);card.visible=false;blob(0,z,13)}else {const cd=on=='card'&&G.foul,p=cd&&G.pl[G.foul.p];let tx=clamp(bx-30,-230,230),tz=clamp(bz*.6-46,-100,70);if(cd&&!p.out){if(S.cp!=G.foul.p){S.cp=G.foul.p;S.cx=p.x-MX;S.cz=p.y-MZ}tx=S.cx-15;tz=S.cz-5}else S.cp=-1;const mit=on=='goal'&&G.star>=0&&(G.sd+G.score[0]*5+G.score[1]*7)%3==0;if(mit){const q=figs[G.star].root.position;tx=q.x+17;tz=q.z-15}if(!cd&&!mit)for(const f of figs){const q=f.root.position,e=hypot(ref.at[0]-q.x,ref.at[1]-q.z);if(e<17&&e>.1){const k=(17-e)/e*1.6;tx+=(ref.at[0]-q.x)*k;tz+=(ref.at[1]-q.z)*k}}
   const dx=tx-ref.at[0],dz=tz-ref.at[1],d=hypot(dx,dz),mv=run||cd?min(d,(cd||mit?150:75)*dt*min(1,d/16)):0;if(o.cut&&d>90){ref.at=[tx,tz]}else if(d>2){ref.at[0]+=dx/d*mv;ref.at[1]+=dz/d*mv}ref.v+=(mv/dt/10-ref.v)*min(1,dt*9);
   const show=cd&&G.foul.card&&d<9;S.zeigt=!!show;ref.pose({x:ref.at[0],z:ref.at[1],v:ref.v,t,yaw:ref.v>1?atan2(dx,dz):cd?atan2(S.cx-ref.at[0],S.cz-ref.at[1]):atan2(bx-ref.at[0],bz-ref.at[1]),show,vort:on=='play'&&G.msg=='Vorteil!',whistle:cd&&!show&&d<30,look:0,joy:mit&&d<9&&G.timer>42&&G.timer<120?4:null},dt);card.visible=!!show;if(show)card.material.color.set(G.foul.card>1?'#e2281e':'#ffd93a');blob(ref.at[0],ref.at[1],13)}
  linienrichter(G,o,dt,run,t,bx,bz,einl||o.view=='menu'||on=='over'||!!G.so,blob);
  // Ball: im Spiel etwas größer, damit man ihn gut sieht, in Nahaufnahmen in echter Größe
  S.bg=(S.bg||1)+((S.eng?.75:1)-(S.bg||1))*(o.cut?1:min(1,dt*5));ball.scale.setScalar(S.bg);
  if(b.hand&&b.owner>=0){const f=figs[b.owner],p=G.pl[b.owner];if(f.tw>.22){f.root.updateMatrixWorld(true);f.hand(true,v3);f.hand(false,v4);v3.add(v4).multiplyScalar(.5);v3.y+=.5;ball.position.lerp(v3,o.cut?1:min(1,dt*26))}else ball.position.set(p.x-MX,R*S.bg,p.y-MZ+(p.y<MZ?1.5:-1.5))}
  else if(b.owner>=0&&!(b.owner%M)&&!b.fuss&&on!='goal'){const f=figs[b.owner];f.root.updateMatrixWorld(true);if(!f.dv&&G.charge[b.owner/M|0]>8){f.hand(false,v3);v3.y+=1.6}else if(!f.dv&&(G.sd+G.st[4]*3+G.st[5]*5+G.st[2]+G.st[3])%4==1&&on=='play'){f.hand(false,v3);v3.y+=2.6;ball.rotateY(dt*14)}else{f.hand(true,v3);f.hand(false,v4);v3.add(v4).multiplyScalar(.5);v3.x+=sin(f.yaw)*1.4;v3.z+=cos(f.yaw)*1.4}ball.position.lerp(v3,o.cut?1:min(1,dt*22))}else{
   // Ballführung: Der rechte Fuß tippt den Ball an, er rollt voraus und wird im Schritt wieder eingeholt; er folgt der Körperdrehung
   const f=b.owner>=0&&figs[b.owner],p=f&&G.pl[b.owner],eng=f&&on=='play'&&!b.std&&!b.hand&&!(b.an>0)&&!(p.dr>0)&&!(p.tt>0&&p.tr==2)&&(f.ann==null)&&!(p.stun>0);S.fk=(S.fk||0)+((eng?1:0)-(S.fk||0))*min(1,dt*9);if(!f)S.fk=0;
   if(S.fk>.01){const q=f.root.position,v=hypot(p.vx,p.vy)*6*pace,A=clamp(v/5.6,0,1),u=((f.ph-4.4)/(2*PI)%1+1)%1,r=6.2+A*1.3+(1.2+3.2*p.sprint)*A*4*u*(1-u),k=S.fk;bx+=(q.x+sin(f.yaw)*r-cos(f.yaw)*1.1-bx)*k;bz+=(q.z+cos(f.yaw)*r+sin(f.yaw)*1.1-bz)*k}
   if(b.owner<0&&S.wb){const g=S.wb;g[2]-=dt*7;if(g[2]>0){bx+=g[0]*g[2];bz+=g[1]*g[2]}else S.wb=null}else if(f)S.wb=[bx-(lp(b,'x','ox')-MX),bz-(lp(b,'y','oy')-MZ),1];
   ball.position.set(bx,by+R*S.bg,bz)}
  dv.set(ball.position.x-S.bx,0,ball.position.z-S.bz);const dl=dv.length();if(dl>.01&&dl<40){dv.set(dv.z,0,-dv.x).normalize();
   // Am Boden rollt der Ball, in der Luft behält er seinen Drall: Lupfer und lange Bälle drehen rückwärts, angeschnittene um die Hochachse
   const luft=b.owner<0&&by>1.2;if(!luft){S.dr=dl/R*.7;S.luft=0}else if(!S.luft){S.luft=1;S.dr=b.vz>1.15?-min(.45,.16+sp*.05):min(.3,sp*.07)}
   ball.quaternion.premultiply(qx.setFromAxisAngle(dv,luft?S.dr*dt*60*pace:S.dr));if(luft&&b.cv)ball.quaternion.premultiply(qx.setFromAxisAngle(v3.set(0,1,0),-Math.sign(b.cv)*min(.35,Math.abs(b.cv)*14)*dt*60*pace))}S.bx=ball.position.x;S.bz=ball.position.z;blob(S.bx,S.bz,6.5,ball.position.y);blobs.count=bi;blobs.instanceMatrix.needsUpdate=true;
  if(dl>40||o.cut)hist.length=0;hist.unshift(ball.position.clone());if(hist.length>TN)hist.pop();{const str=b.owner<0?clamp((sp-3)/2.4,0,1)*.5:0;S.tr=(S.tr||0)+(str-(S.tr||0))*min(1,dt*8);trail.visible=S.tr>.02&&hist.length>3;if(trail.visible){for(let i=0;i<TN;i++){const h=hist[min(i,hist.length-1)],n=hist[min(i+1,hist.length-1)];v3.subVectors(h,n);v4.subVectors(cam.position,h);v3.cross(v4);const l=v3.length()||1,w=R*.85*(1-i/TN);v3.multiplyScalar(w/l);tp.set([h.x+v3.x,h.y+v3.y,h.z+v3.z,h.x-v3.x,h.y-v3.y,h.z-v3.z],i*6);ta[i*2]=ta[i*2+1]=S.tr*(1-i/TN)**1.5}tg.attributes.position.needsUpdate=tg.attributes.a.needsUpdate=true}}
  // Markierungen
  rings.forEach((r,t)=>{const i=G.sel[t],p=G.pl[i],s=o.mark[t]&&!p.out&&!(G.pen&&i!=G.pen.k)&&(on=='play'||on=='restart');r.m.visible=r.a.visible=!!s;if(!s)return;r.a.visible=!G.pen;const f=figs[i].root.position;r.m.position.x=f.x;r.m.position.z=f.z;r.m.material.uniforms.f.value=G.charge[t]>5?G.charge[t]/36:0;r.a.position.set(f.x,24.5+sin(performance.now()/180)*.7,f.z);r.a.rotation.y=performance.now()/500});
  typS.forEach((s,t)=>{const a=rings[t].a,y=o.typ?.[t]||0;s.visible=a.visible&&y>0;if(s.visible){if(s.material.map!=typT[y-1]){s.material.map=typT[y-1]}s.position.copy(a.position);s.position.y+=5}});
  passR.forEach((m,t)=>{const i=o.pz?o.pz[t]:-1;m.visible=i>=0&&!o.menu;if(m.visible){const q=figs[i].root.position;m.position.x=q.x;m.position.z=q.z}});
  wurfK.visible=!!o.wurf&&!o.menu;if(wurfK.visible){wurfK.position.x=b.zx-MX;wurfK.position.z=b.zy-MZ;for(const m of wurfK.children)m.material.color.set(P_COL[b.owner/M|0])}
  zielK.visible=!!o.ziel;if(o.ziel){const q=G.pl[G.pen.k],d=(q.team==0?1:-1)*(G.half==1?1:-1),c=clamp((G.charge[q.team]-6)/30,0,1);zielK.position.set(d*HX,4+c*13+(c>.88?6:0),G.pen.aim);zielK.material.color.set(c>.88?'#ff3a1e':P_COL[q.team])}
  {const p=b.to>=0&&b.owner<0&&on=='play'?G.pl[b.to]:null;goalRing.visible=!!p&&!p.out&&o.mark[p.team];if(goalRing.visible){goalRing.position.x=p.x-MX;goalRing.position.z=p.y-MZ}}
  // Teilchen
  if(o.cut)for(const p of pp)p.l=0;
  for(let i=0;i<PN;i++){const p=pp[i];if(p.l>0){p.l-=dt;p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.15){p.y=.15;p.vx=p.vz=p.vy=0}ob.position.set(p.x,p.y,p.z);const k=p.y>.2?t*5+p.r:p.r;ob.rotation.set(p.y>.2?k:-PI/2,k*.7,p.r);ob.scale.set(p.s*(p.g>50?.22:1),p.s*(p.g>50?1:.7),1)}else ob.scale.setScalar(0);ob.updateMatrix();bits.setMatrixAt(i,ob.matrix)}bits.instanceMatrix.needsUpdate=true;
  camera(G,o,dt,t,bx,by,bz);
  // Einzelne Haare nur bei Köpfen, die groß genug im Bild sind
  if(!low){const k=H*2.4/(2*Math.tan(cam.fov*PI/360));for(const f of[...figs,ref,...linie])if(f.fell)f.fell.visible=k/cam.position.distanceTo(f.root.position)>34}
  const j=on=='goal'?(G.scorer==0?[1,0]:[0,1]):on=='over'&&win>=0?(win?[0,.7]:[.7,0]):[0,0],ls=G.half==1?j:j; // Fans sitzen links/rechts wie ihre Mannschaft zu Beginn
  sta.step(performance.now()/1000,dt,cam.userData.f||v3.set(0,0,0),cam,ls,on=='goal',S.eng);if(post&&post.on)post.render(scene,cam,{focus:max(20,cam.position.distanceTo(S.fok)),dof:S.dof,mood:o.mood});else ren.render(scene,cam);tune(o.raw)}
 // nach dem Abpfiff: jemand aus der Siegermannschaft im Bild
 /* Verletzung: alles folgt aus G.med, damit beide Geräte dasselbe sehen */
 function verletzt(G,dt,t){const m=G.phase=='med'&&G.med,da=!!m;sani.forEach(f=>f.root.visible=da);trage.visible=da&&m.v==2;if(!da){S.med=null;return}
  const sx=m.x-MX,sz=m.y-MZ,ex=m.ex-MX,ez=m.ey-MZ,l=hypot(ex-sx,ez-sz)||1,ux=(ex-sx)/l,uz=(ez-sz)/l,yaw=atan2(ux,uz),a=clamp(m.t/m.A,0,1),w=clamp((m.t-m.A-45)/m.C,0,1),b=clamp((m.t-m.A-18)/24,0,1),hoch=m.v==2?7.2*b*b*(3-2*b):0,neu=S.med!==m.o;S.med=m.o;
  const cx=sx+(ex-sx)*w,cz=sz+(ez-sz)*w,hin=a<1,f=figs[m.o],q=1-a,vg=w>0&&w<1?(m.v==2?4.6:1.9):0;
  sani.forEach((g,i)=>{const r=m.v==2?(i?-15.5:15.5):0,seite=m.v==2?0:i?-7.5:7.5,X=(hin?sx+(ex-sx)*q:cx)+ux*r-uz*seite,Z=(hin?sz+(ez-sz)*q:cz)+uz*r+ux*seite,kn=!hin&&w==0&&b<.35;
   if(neu)g.yaw=yaw+PI;g.pose({x:X,z:Z,v:hin?6.2:vg,t,yaw:hin?yaw+PI:kn||w==0&&m.v==1?atan2(cx-X,cz-Z):yaw,look:0,kniet:kn?1:0,trage:m.v==2&&!kn?1:0},dt)});
  // Trage: beim Hinlaufen zwischen den beiden, dann unter dem Spieler
  if(m.v==2){trage.position.set(hin?sx+(ex-sx)*q:cx,hin?6.4:max(.5,hoch),hin?sz+(ez-sz)*q:cz);trage.rotation.y=yaw}
  const steht=m.v==1&&b>.4;f.dv=null;f.lx=null;f.off[0]=f.off[1]=0;
  f.pose({x:cx+(b>.2&&m.v==2?ux*3:0),z:cz+(b>.2&&m.v==2?uz*3:0),v:steht?vg:0,t,yaw,look:0,liegt:steht?0:1,hinkt:steht?1:0,hoch:m.v==2?max(0,hoch-1.3*min(1,b*2)):0},dt)}
 const v0=new T.Vector3,on2=G=>{const t=sieger(G);if(t<0)return-1;for(const n of[5,7,4,3])if(!G.pl[t*M+n].out)return t*M+n;return-1};
 function camera(G,o,dt,t,bx,by,bz){const V=S.v,as=cam.aspect,tall=clamp((1.5-as)/.9,0,1),P=v3,L=v4;let f=26,k=2.6,dof=0,eng=false,aufBank=G.phase=='card'&&G.foul?.card==2&&G.foul.z==2,cut=o.cut||!!S.bank!=aufBank||S.view!=o.view&&(o.view=='reel'||S.view=='reel');{const e=o.ein>=0?o.ein<1.7?1:o.ein<5.3?2:3:0;if(e!=(S.einU||0)){S.einU=e;cut=true}}S.view=o.view;S.bank=aufBank;
  if(o.view=='menu'){const w=t*.055+.6;P.set(cos(w)*245,58+24*sin(t*.11),sin(w)*118);L.set(bx*.35,14+tall*10,bz*.3);f=34+tall*22;k=1.6;dof=.25}
  // Im Menü rückt das Bild in den freien Bereich neben oder über der Karte
  {const m=o.menu?(W>700?[-min(460,W)/2,0]:[0,H*.34]):o.touch&&o.view=='play'?[0,H*(as<1?.07:.055)]:[0,0],k2=min(1,dt*6);S.ox=(S.ox||0)+(m[0]-(S.ox||0))*(cut?1:k2);S.oy=(S.oy||0)+(m[1]-(S.oy||0))*(cut?1:k2);if(abs(S.ox)+abs(S.oy)>1)cam.setViewOffset(W,H,S.ox,S.oy,W,H);else if(cam.view)cam.clearViewOffset()}
  if(o.view=='menu'){}
  else if(o.ein>=0){const u=o.ein;eng=true;if(u<1.7){P.set(-128-u*9,24+u*2,26-u*4);L.set(-400,54,-6);f=46+tall*18;k=99;dof=0;eng=false}
   else if(u<5.3){const w=u-1.7;P.set(52-w*3,15+w*2.4,-30+w*9);L.set(0,10,-108+w*18);f=33+tall*16;k=99;dof=.5;S.fok.set(0,10,max(-100,-108+w*20))}
   else{const w=min(1,(u-5.3)/3.4),x=-64+w*128;P.set(x+5,15.5,EZ+29+tall*8);L.set(x-3,14.2,EZ);f=31+tall*12;k=99;dof=1;S.fok.set(x-3,14,EZ)}}
  else if(o.view=='reel'){const m=o.shot%3,s=bx>=0?1:-1,c=o.side||s;if(m==0){P.set(clamp(bx-c*45,-250,250),21,131);L.set(bx,8+by*.5,bz);f=clamp(3600/max(60,hypot(P.x-bx,P.z-bz)),15,40)}else if(m==1){P.set(c*(HX+58),50,clamp(-bz*.5,-60,60)+(o.shot%2?22:-22));L.set(bx,6+by*.4,bz);f=clamp(6200/max(80,hypot(P.x-bx,P.z-bz)),16,44)}else{P.set(clamp(bx-c*105,-255,255),40,clamp(bz+62,-60,128));L.set(bx+c*22,6+by*.4,bz);f=36}f*=1+tall*.7;k=5;dof=.95;eng=true;S.fok.set(bx,4,bz)}
  else if(G.phase=='goal'&&G.star>=0&&G.timer<JUBEL(G)-34){const p=figs[G.star].root.position,J=JUBEL(G)-34,w=(J-G.timer)/J,h=figs[G.star].hz>0?1:0;P.set(clamp(p.x-52+w*60,-262,262),11+w*9+h*5,min(133,p.z+56));L.set(p.x,11.5-h*5.5,p.z);f=25+tall*14;k=2.6;dof=1.25;eng=true;S.fok.set(p.x,10,p.z)}
  else if(G.pen){const q=G.pl[G.pen.k],d=(q.team==0?1:-1)*(G.half==1?1:-1);P.set(d*(HX-137),27+tall*6,-d*13);L.set(d*HX,7+tall*3,0);f=clamp(2*Math.atan(47/(137*as))*180/PI,21,62);k=3;dof=.1;S.fok.set(d*(HX-40),4,0)}
  else if(aufBank){const q=G.foul.p>=M?1:-1,x=q*60;P.set(x-q*20,15,-134+66+tall*16);L.set(x-q*4,9.5,-131);f=27+tall*12;k=1.5;dof=1;eng=true;S.fok.set(x,10,-131)}
  else if(G.phase=='med'&&G.med){const m=G.med,u=clamp((m.t-m.A-45)/m.C,0,1);L.set(m.x-MX+(m.ex-m.x)*u,7,m.y-MZ+(m.ey-m.y)*u);m.v==2?P.set(L.x+(L.x>0?-78:78),25,min(L.z+52,HZ+56)):P.set(L.x+34,24,min(L.z+88,HZ+62));f=27+tall*15;k=2.4;dof=.6;eng=true;S.fok.set(L.x,8,L.z)}
  else if(G.phase=='card'&&G.foul){const p=G.pl[G.foul.p];if(p.out){L.set(bx,5,bz)}else L.set(p.x-MX-5,11,p.y-MZ);P.set(L.x+26,17,L.z+78);f=25+tall*14;k=G.foul.z==1?5:2.2;dof=1.1;eng=true;S.fok.set(L.x,10,L.z)}
  else if(G.phase=='over'){const w=on2(G),p=w>=0?figs[w].root.position:v0.set(0,0,0);const hoch=G.cup&&G.cup.r==2&&w>=0&&w<M;P.set(clamp(p.x+cos(t*.16)*(hoch?22:46),-250,250),15,min(132,p.z+74));L.set(p.x,hoch?14-tall*3:11,p.z);f=30+tall*16;k=1.3;dof=.9;eng=true;S.fok.copy(L)}
  else if(o.intro>0){const q=1-o.intro;P.set(-150+q*150,16+q*q*70,120+q*60);L.set(-20+q*20,9-q*6,-10+q*8);f=32+tall*16;k=o.cut?99:1.9;dof=.5*(1-q);eng=q<.6;S.fok.set(0,6,0)}
  else{const wide=o.zoom||1,w=(300-tall*105-(o.touch&&as<1?30:0))*wide;f=26+tall*12;const D=w/(as*2*Math.tan(f*PI/360)),ld=clamp(G.ball.vx*13,-34,34),zx=o.wurf?(G.ball.zx-MX-bx)*(.55+tall*.2)||0:0,zz=o.wurf?(G.ball.zy-MZ-bz)*.4||0:0,x=clamp(bx+ld+zx,-(HX+34-w*.5),HX+34-w*.5),e=.50+tall*(o.touch&&as<1?.27:.16),vis=D*2*Math.tan(f*PI/360)/sin(e);const tz=o.touch&&as>=1,
   // Die vordere Seitenlinie bleibt nah am unteren Rand (Y: 0 = Bildmitte, 1 = Rand). Am Handy hebt sie sich nur dort, wo der Ball sonst unter den Tasten läge
   rand=clamp((abs(bx)-(HX+34-w*.5)-w*.10)/(w*.14),0,1),Y=o.touch?(as<1?.56+.11:.74-rand*.44+.11):.73,q=Y*Math.tan(f*PI/360),dz=q*D/(sin(e)+q*cos(e)),z=clamp((bz+zz)*(tz?.88:.8)+(tz?6:4),-max(0,HZ+10-vis*.42),max(-HZ*.5,HZ-dz));L.set(x,2,z);P.set(x*.93,L.y+sin(e)*D,z+cos(e)*D);k=2.7}
  if(!isFinite(P.x+P.y+P.z+L.x+L.y+L.z)||!isFinite(f)){P.set(0,170,215);L.set(0,2,0);f=30}if(!isFinite(V.p.x+V.p.y+V.p.z+V.t.x+V.t.y+V.t.z+V.f)){V.p.copy(P);V.t.copy(L);V.f=f}const q=cut?1:1-Math.exp(-dt*k);V.p.lerp(P,q);V.t.lerp(L,cut?1:1-Math.exp(-dt*k*1.25));V.f+=(f-V.f)*q;cam.position.copy(V.p);if(eng){const h=.35;cam.position.x+=(sin(t*1.3)+sin(t*2.9)*.4)*h;cam.position.y+=(sin(t*1.7+1.)+sin(t*3.3)*.3)*h*.6}cam.lookAt(V.t);S.eng=eng&&V.p.y<44;S.dof+=(dof-S.dof)*(cut?1:min(1,dt*4));if(!eng)S.fok.copy(V.t);if(abs(cam.fov-V.f)>.01){cam.fov=V.f;cam.updateProjectionMatrix()}cam.userData.f=V.t}
 // Bildschärfe an das Gerät anpassen, damit es flüssig bleibt
 let fr=[],step=0;function tune(ms){if(!(ms>0)||ms>200||document.hidden)return;fr.push(ms);if(fr.length<90)return;const m=fr.sort((a,b)=>a-b)[60];fr=[];if(m>21.5&&step<9){step++;if(post&&step==1){post.ao=false;sta.fill.castShadow=false}else if(post&&step==3)post.on=false;else if(dpr>.8)dpr=max(.75,dpr*.82);else if(!S.duenn){S.duenn=1;sta.duenner()}else sta.sun.castShadow=false}}
 return{draw,post,dispose(){post?.dispose();ren.dispose()},ren,scene,cam,figs,ref,sta,S,get dpr(){return dpr}}
}
