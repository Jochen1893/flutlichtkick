// Stadion von Traumpass: Rasen, Ränge, Publikum, Dach, Flutlicht, Himmel, Tore, Banden.
// Maße: 10 Einheiten = 1 Meter. x längs, z quer (positiv = zur Kamera), y nach oben. Spielfeld ±280 × ±120.
import * as T from 'three';
export const HX=280,HZ=120,GOAL=30,GH=24,DEEP=17;
const C=h=>new T.Color(h),{sin,cos,abs,PI,min,max,random:rnd}=Math;
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};

/* Umriss des Stadions: abgerundetes Rechteck. Liefert Punkte mit Außenrichtung. */
const BX=324,BZ=152,BR=60;
function outline(step){const p=[],line=(x0,z0,x1,z1,nx,nz)=>{const n=max(1,Math.round(Math.hypot(x1-x0,z1-z0)/step));for(let i=0;i<n;i++)p.push([x0+(x1-x0)*i/n,z0+(z1-z0)*i/n,nx,nz])},
 arc=(cx,cz,a)=>{for(let i=0;i<10;i++){const q=a+i/10*PI/2;p.push([cx+cos(q)*BR,cz+sin(q)*BR,cos(q),sin(q)])}};
 line(BX,-(BZ-BR),BX,BZ-BR,1,0);arc(BX-BR,BZ-BR,0);line(BX-BR,BZ,-(BX-BR),BZ,0,1);arc(-(BX-BR),BZ-BR,PI/2);line(-BX,BZ-BR,-BX,-(BZ-BR),-1,0);arc(-(BX-BR),-(BZ-BR),PI);line(-(BX-BR),-BZ,BX-BR,-BZ,0,-1);arc(BX-BR,-(BZ-BR),PI*1.5);return p}
/* Querschnitt [Abstand, Höhe] entlang des Umrisses ziehen. near = nur die Kameraseite */
function loft(profile,path,near){const pos=[],n=path.length;
 for(let i=0;i<n;i++){const a=path[i],b=path[(i+1)%n];if((a[3]+b[3]>.1)!=near)continue;
  for(let k=0;k<profile.length-1;k++){const[p,q]=[profile[k],profile[k+1]],v=(s,r)=>[s[0]+s[2]*r[0],r[1],s[1]+s[3]*r[0]],A=v(a,p),B=v(b,p),D=v(a,q),E=v(b,q);pos.push(...A,...D,...B,...B,...D,...E)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g}

export const MOOD=[
 {n:'Abend',top:'#122a5c',mid:'#5b5a9c',low:'#ff9a6b',fog:'#54527e',sun:'#eaf1ff',si:3.9,dir:[-215,185,165],hs:'#8ea6f0',hg:'#3c5434',hi:.62,env:.45,exp:1.05,lamp:1,wet:0,star:1},
 {n:'Tag',top:'#2f7fd6',mid:'#7fbdf0',low:'#dff1fb',fog:'#bcd9ea',sun:'#fff0d2',si:5.2,dir:[-270,165,125],hs:'#bcd9ff',hg:'#5d7a42',hi:1.0,env:.6,exp:.92,lamp:0,wet:0,star:0},
 {n:'Regen',top:'#27313f',mid:'#46566a',low:'#74879a',fog:'#4a5968',sun:'#dfeaff',si:2.9,dir:[90,300,140],hs:'#9fb8d4',hg:'#34493a',hi:.8,env:.8,exp:1.08,lamp:1,wet:1,star:0}];

// Mähstreifen: Die Halme liegen abwechselnd zur Kamera hin und von ihr weg, dadurch wirken sie hell oder dunkel
const RASEN=`vec3 rasen(vec2 p,vec2 v,float big){float s=smoothstep(-.05,.05,sin((p.x+${HX}.)*3.14159/35.))*2.-1.,c=smoothstep(-.05,.05,sin((p.y+${HZ}.)*3.14159/40.))*2.-1.;
  vec3 g=vec3(.062,.158,.031);g*=1.+.24*s*(-v.y)+.13*c*v.x+.05*s;g=mix(g,g*vec3(1.35,1.06,.72),smoothstep(.45,.8,big)*.45);
  vec2 a=abs(p);float worn=exp(-pow((a.x-${HX-14}.)/20.,2.)-pow(p.y/22.,2.))*.42+exp(-dot(p,p)/500.)*.16;return mix(g,vec3(.16,.135,.062),worn*(.5+big*.7));}`;
export function buildStadium(scene,ren,low){
 const S={time:{value:0},joy:{value:new T.Vector2()},wave:{value:0},wet:{value:0},cho:{value:0},ball:{value:new T.Vector2},spur:{value:null},choC:{value:[0,1,2,3].map(()=>new T.Color('#888'))}},near=new T.Group,far=new T.Group;scene.add(near,far);
 /* ---- Spielspuren: Grätschen, Stollen und harte Schüsse reißen den Rasen auf. Eine kleine Leinwand über dem Feld, 600 × 280 Einheiten ---- */
 const spC=canvas(512,256,()=>{}),spX=spC.getContext('2d');spX.fillStyle='#000';spX.fillRect(0,0,512,256);const spT=new T.CanvasTexture(spC);spT.flipY=false;spT.generateMipmaps=false;spT.minFilter=T.LinearFilter;S.spur.value=spT;let spN=0,spZ=0;
 // Stelle x,z mit Radius r und Stärke a; das Bild geht nur gelegentlich an die Grafikkarte
 const trete=(x,z,r,a)=>{spX.globalAlpha=a;spX.fillStyle='#fff';spX.beginPath();spX.ellipse((x+300)*.8533,(z+140)*.9143,r*.8533,r*.8,0,0,7);spX.fill();spN++};
 const spurZeigen=neu=>{if(neu){spX.globalAlpha=1;spX.fillStyle='#000';spX.fillRect(0,0,512,256);spN=99}if(spN&&++spZ>(low?200:80)||neu){spZ=spN=0;spT.needsUpdate=true}};
 /* ---- Himmel ---- */
 const sky=new T.Mesh(new T.SphereGeometry(3000,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:C(0)},mid:{value:C(0)},low:{value:C(0)},star:{value:0}},
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 top,mid,low;uniform float star;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec3 q=normalize(d);float y=max(q.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.28,y));c=mix(c,top,smoothstep(.2,.75,y));
   vec2 p=q.xz/(y+.18)*2.2;float k=n(p)*.5+n(p*2.1+7.)*.3+n(p*4.3)*.2;c=mix(c,mix(low,vec3(1.),.35),smoothstep(.52,.86,k)*.5*smoothstep(.02,.25,y));
   vec2 s=floor(q.xz/(y+.4)*160.);c+=star*step(.9975,h(s))*smoothstep(.25,.7,y)*.7;gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));scene.add(sky);
 /* ---- Rasen: Streifen, Halme und Linien entstehen im Shader, dadurch bleiben die Linien immer scharf ---- */
 const blade=new T.CanvasTexture(canvas(512,512,(x,w,h)=>{x.fillStyle='#808080';x.fillRect(0,0,w,h);for(let i=0;i<16000;i++){const v=70+rnd()*130|0,a=rnd()*w,b=rnd()*h,l=5+rnd()*9,k=(rnd()-.5)*6;x.strokeStyle=`rgb(${v},${v},${v})`;x.lineWidth=.8+rnd();for(const[ox,oy]of[[0,0],[w,0],[0,h]]){x.beginPath();x.moveTo(a-ox,b-oy);x.lineTo(a+k-ox,b+l-oy);x.stroke()}}}));
 blade.wrapS=blade.wrapT=T.RepeatWrapping;blade.anisotropy=low?4:12;
 const turf=new T.MeshStandardMaterial({color:'#ffffff',roughness:.92});
 turf.onBeforeCompile=s=>{s.uniforms.blade={value:blade};s.uniforms.wet=S.wet;s.uniforms.spur=S.spur;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  varying vec2 vP;uniform sampler2D blade,spur;uniform float wet;float gLine,gB;${RASEN}
  float ln(float d,float w){float a=fwidth(d)+.02;return 1.-smoothstep(w-a*.5,w+a*.5,abs(d));}
  float rect(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return max(q.x,q.y);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
  vec2 p=vP,a=abs(p);gB=texture2D(blade,p/21.).r*.55+texture2D(blade,p.yx/67.).r*.45;float big=texture2D(blade,p/410.).r;
  // zur Kamera hin läuft der Rasen weiter, damit am Handy unter dem Spielfeld keine kahle Fläche steht
  float inn=step(a.x,${HX+22}.)*step(-${HZ+15}.,p.y);
  vec2 vd=normalize(cameraPosition.xz-p);float near=1.-smoothstep(90.,330.,distance(cameraPosition,vec3(p.x,0.,p.y)));
  vec3 g=rasen(p,vd,big);g*=mix(.80+gB*.40,.42+gB*1.16,near);g*=.86+texture2D(blade,p/137.).r*.28;
  float sp=texture2D(spur,(p+vec2(300.,140.))/vec2(600.,280.)).r;sp*=.45+.75*smoothstep(.25,.65,gB);g=mix(g,vec3(.088,.088,.034)*(.65+gB*.7),clamp(sp,0.,.72));
  g=mix(vec3(.030,.085,.060)*(.85+gB*.3),g,inn);
  // vor der Seitenauslinie: ruhiger dunkler Boden statt endlosem Rasen
  float lb=smoothstep(${HZ+13}.8,${HZ+14}.2,p.y);g=mix(g,vec3(.030,.040,.056)*(.80+gB*.42)*(.85+big*.35),lb);
  float w=.60,L=ln(rect(p,vec2(0.),vec2(${HX}.,${HZ}.)),w);float box=step(a.x,${HX}.)*step(a.y,${HZ}.);
  L=max(L,box*ln(p.x,w));L=max(L,ln(length(p)-40.,w));L=max(L,1.-smoothstep(1.7,2.,length(p)));
  L=max(L,box*ln(rect(vec2(a.x,p.y),vec2(${HX}.,0.),vec2(72.,66.)),w));L=max(L,box*ln(rect(vec2(a.x,p.y),vec2(${HX}.,0.),vec2(26.,42.)),w));
  L=max(L,1.-smoothstep(1.5,1.8,length(vec2(a.x-${HX-51}.,p.y))));L=max(L,step(a.x,${HX-72}.)*ln(length(vec2(a.x-${HX-51}.,p.y))-40.,w));L=max(L,box*ln(length(a-vec2(${HX}.,${HZ}.))-9.,w));
  gLine=L*(.72+gB*.4);g=mix(g,vec3(.80,.83,.79),clamp(gLine,0.,1.)*.90);diffuseColor.rgb=g*mix(1.,.72,wet);`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.90,.30+gB*.42,wet);')
  .replace('#include <normal_fragment_maps>','vec2 dB=vec2(dFdx(gB),dFdy(gB));normal=normalize(normal+vec3(-dB*1.3,0.));')};
 const ground=new T.Mesh(new T.PlaneGeometry(1500,900).rotateX(-PI/2),turf);ground.receiveShadow=true;scene.add(ground);

 /* ---- Halme für Nahaufnahmen: ein Feld, das der Kamera folgt ---- */
 let halme=null;if(!low){const N=70000,g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-.055,0,0,.055,0,0,-.035,.27,.02,.035,.27,.02,0,.54,.08],3));g.setAttribute('normal',new T.Float32BufferAttribute(Array(5).fill([0,1,0]).flat(),3));g.setIndex([0,1,2,1,3,2,2,3,4]);
  const w=new Float32Array(N*4);for(let i=0;i<N*4;i++)w[i]=rnd();g.setAttribute('w',new T.InstancedBufferAttribute(w,4));g.instanceCount=N;const m=new T.MeshStandardMaterial({roughness:.7,side:T.DoubleSide});const mit={value:new T.Vector2};
  m.onBeforeCompile=q=>{Object.assign(q.uniforms,{mit,spur:S.spur,time:S.time,blade:{value:blade}});q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 w;uniform vec2 mit;uniform float time;varying vec3 vH;varying vec2 vG;')
   .replace('#include <begin_vertex>',`vec2 F=vec2(150.,96.),o=mit+(fract(w.xy-mit/F)-.5)*F;vec2 e=abs(o-mit)/F*2.;float k=1.-smoothstep(.72,1.,max(e.x,e.y)),r=w.z*6.283,c=cos(r),s=sin(r);vec3 transformed=position*vec3(1.,(.6+w.w*.75)*k,1.);transformed.xz=mat2(c,s,-s,c)*transformed.xz;transformed.x+=position.y*position.y*(.35*sin(w.w*40.)+.12*sin(time*1.7+o.x*.06));transformed.xz+=o;vH=vec3(position.y/.54,w.w,k);vG=o;`);
   q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>\nuniform sampler2D blade,spur;varying vec3 vH;varying vec2 vG;${RASEN}float ln(float d,float w){return 1.-smoothstep(w-.1,w+.1,abs(d));}float rect(vec2 p,vec2 h){vec2 q=abs(p)-h;return max(q.x,q.y);}`)
   .replace('#include <color_fragment>',`vec2 p=vG,a=abs(p);vec3 g=rasen(p,normalize(cameraPosition.xz-p),texture2D(blade,p/410.).r);g=mix(g,vec3(.10,.085,.04),.6*texture2D(spur,(p+vec2(300.,140.))/vec2(600.,280.)).r);float L=ln(rect(p,vec2(${HX}.,${HZ}.)),.6),B=step(a.x,${HX}.)*step(a.y,${HZ}.);L=max(L,B*ln(p.x,.6));L=max(L,ln(length(p)-40.,.6));L=max(L,1.-step(2.,length(p)));vec2 n=vec2(a.x-${HX}.,p.y);L=max(L,B*max(ln(rect(n,vec2(72.,66.)),.6),ln(rect(n,vec2(26.,42.)),.6)));L=max(L,step(a.x,${HX-72}.)*ln(length(vec2(a.x-${HX-51}.,p.y))-40.,.6));L=max(L,1.-step(1.8,length(vec2(a.x-${HX-51}.,p.y))));
   g*=mix(.95,(.50+vH.x*.85)*(.78+vH.y*.44),vH.z);diffuseColor.rgb=mix(g,vec3(.72,.76,.70)*(.6+vH.x*.4),L*.8*step(vH.y,.75));`).replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;')};
  halme=new T.Mesh(g,m);halme.frustumCulled=false;halme.receiveShadow=true;halme.mit=mit.value;halme.visible=false;scene.add(halme)}

 /* ---- Ränge und Dach ---- */
 const RL=low?9:11,steps=[],up=[],path=outline(48);
 steps.push([-3,0],[-3,9]);for(let k=0;k<RL;k++)steps.push([k*8.6,9+k*4.7],[(k+1)*8.6,9+k*4.7]);const e=RL*8.6,yh=9+RL*4.7;steps.push([e,yh+14]);
 const U0=e+2,UY=yh+17;up.push([U0-9,UY-11],[U0-9,UY]);for(let k=0;k<9;k++)up.push([U0+k*8,UY+k*6],[U0+(k+1)*8,UY+k*6]);const RE=U0+76,RY=UY+92;up.push([RE,RY]);
 const conc=new T.MeshStandardMaterial({color:'#5a6276',roughness:.95,side:T.DoubleSide,flatShading:true}),roofM=new T.MeshStandardMaterial({color:'#d9dee6',roughness:.5,metalness:.3,side:T.DoubleSide,flatShading:true});
 const roof=[[U0+8,RY-3],[U0+8,RY+3],[RE+16,RY+16],[RE+16,RY+10],[U0+8,RY-3]];
 for(const[g,n]of[[near,true],[far,false]]){g.add(new T.Mesh(loft(steps,path,n),conc),new T.Mesh(loft(up,path,n),conc),new T.Mesh(loft(roof,path,n),roofM))}
 // Sitzreihen in Vereinsblau und Koralle
 const seatM=[new T.MeshStandardMaterial({color:'#2b3f66',roughness:.6,side:T.DoubleSide}),new T.MeshStandardMaterial({color:'#b8452f',roughness:.6,side:T.DoubleSide})];
 for(const[g,n]of[[near,true],[far,false]]){for(let k=0;k<RL;k++)g.add(new T.Mesh(loft([[k*8.6+4.6,10.6+k*4.7],[k*8.6+5.4,13+k*4.7]],path,n),seatM[k%5==2?1:0]));for(let k=0;k<9;k++)g.add(new T.Mesh(loft([[U0+k*8+4.6,UY+k*6+1.6],[U0+k*8+5.4,UY+k*6+4]],path,n),seatM[k%5==2?1:0]))}
 // Lichtband an Rang und Dachkante
 const ribbon=new T.MeshBasicMaterial({color:'#ff5a40',side:T.DoubleSide}),lampM=new T.MeshBasicMaterial({color:'#ffffff',side:T.DoubleSide});
 for(const[g,n]of[[near,true],[far,false]]){g.add(new T.Mesh(loft([[U0-9.4,UY-8],[U0-9.4,UY-3]],path,n),ribbon),new T.Mesh(loft([[U0+7.4,RY-2.4],[U0+7.4,RY+1.6]],path,n),lampM))}
 // Dachbinder
 {const m=new T.InstancedMesh(new T.BoxGeometry(2.2,2.2,76),new T.MeshStandardMaterial({color:'#aeb7c6',roughness:.6}),60),mf=m.clone(),o=new T.Object3D;let a=0,b=0;for(const p of outline(64)){o.position.set(p[0]+p[2]*(U0+44),RY-3,p[1]+p[3]*(U0+44));o.lookAt(p[0]+p[2]*900,RY+130,p[1]+p[3]*900);o.updateMatrix();p[3]>.1?m.setMatrixAt(a++,o.matrix):mf.setMatrixAt(b++,o.matrix)}m.count=a;mf.count=b;m.frustumCulled=mf.frustumCulled=false;near.add(m);far.add(mf)}

 /* ---- Publikum: eine kleine Figur, tausendfach, Bewegung im Shader ---- */
 const fan=(()=>{const pos=[],nor=[],part=[],add=(g,k)=>{g=g.index?g.toNonIndexed():g;pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)part.push(k)};
  // Schlauch aus Ellipsenringen [x,y,z,rx,rz], Normalen weich
  const rohr=(R,n)=>{const g=new T.BufferGeometry,P=[],I=[];for(const[x,y,z,a,b]of R)for(let i=0;i<n;i++){const w=(i+.5)*2*PI/n;P.push(x+sin(w)*a,y,z+cos(w)*b)}for(let r=0;r<R.length-1;r++)for(let i=0;i<n;i++){const j=(i+1)%n,u=r*n+i,v=r*n+j;I.push(u,v,u+n,v,v+n,u+n)}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
  const kugel=(d,f)=>{const g=new T.IcosahedronGeometry(1,d),q=g.attributes.position.array,n=new Float32Array(q.length);for(let i=0;i<q.length;i+=3){n[i]=q[i];n[i+1]=q[i+1];n[i+2]=q[i+2];f(q,i)}g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g};
  add(rohr([[0,2.1,0,1.08,.70],[0,3.3,.02,1.00,.66],[0,4.75,.08,1.36,.82],[0,5.66,0,1.46,.62],[0,6.14,-.06,.70,.48],[0,6.9,.04,.44,.42]],low?6:8),0);
  // Kopf: schmaleres Kinn, flaches Gesicht, Nase
  add(kugel(low?0:1,(q,i)=>{const[x,y,z]=[q[i],q[i+1],q[i+2]],k=y<0?1+.30*y:1;q[i]=x*.76*k;q[i+1]=7.72+y*1.02;q[i+2]=.10+z*.88*(z>0?.92+.08*k:1)+(z>.8&&abs(x)<.3&&abs(y)<.35?.14:0)}),1);
  // Haare: Halbschale, unten offen; der Rand wird je nach Frisur nach hinten verlängert
  {const g=kugel(low?0:1,(q,i)=>{const[x,y,z]=[q[i],q[i+1],q[i+2]];q[i]=x*.85;q[i+1]=8.02+y*.86;q[i+2]=-.12+z*.95}),q=g.attributes.position.array,n=g.attributes.normal.array,P=[],N=[];for(let i=0;i<q.length;i+=9){const y=(q[i+1]+q[i+4]+q[i+7])/3,z=(q[i+2]+q[i+5]+q[i+8])/3;if(y<8.02-.55*(z<.1)&&!low||low&&z>.4&&y<8)continue;for(let k=0;k<9;k++){P.push(q[i+k]);N.push(n[i+k])}}const h=new T.BufferGeometry;h.setAttribute('position',new T.Float32BufferAttribute(P,3));h.setAttribute('normal',new T.Float32BufferAttribute(N,3));add(h,3)}
  // Arme hängen im Netz gerade herunter; Schulter und Ellbogen beugt der Shader. Hand als Fäustling
  for(const q of[1,-1]){add(rohr([[q*1.40,1.72,0,.13,.20],[q*1.40,2.45,0,.25,.30],[q*1.40,4.02,0,.36,.38],[q*1.40,5.95,0,.40,.42]],low?4:5),2);add(rohr([[q*.56,-.6,.12,.42,.46],[q*.54,2.4,0,.56,.62]],low?4:5),4)}
  add(rohr([[0,6.02,.02,.94,.80],[0,6.62,.06,.80,.74]],low?5:6),5);
  // Pappe für die Choreo in den Kurven
  add(new T.PlaneGeometry(low?8.2:6.2,5.2).translate(0,10.9,1),6);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('part',new T.Float32BufferAttribute(part,1));return g})();
 const fanM=new T.MeshLambertMaterial();fanM.onBeforeCompile=s=>{Object.assign(s.uniforms,{time:S.time,joy:S.joy,wave:S.wave,cho:S.cho,choC:S.choC,ball:S.ball});
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
   attribute float part;attribute vec3 iC,iS;attribute vec4 iP;uniform float time,wave,cho;uniform vec2 joy,ball;uniform vec3 choC[4];varying vec3 vC,vL;varying vec4 vF;varying vec3 vH;
   vec3 haarF(float h){return h>.90?vec3(.36,.34,.33):h>.76?vec3(.36,.23,.09):h>.66?vec3(.22,.075,.025):mix(vec3(.018,.012,.010),vec3(.095,.052,.026),h*1.5);}`)
  .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   vec3 tp=position,ort=instanceMatrix[3].xyz;float hier=iP.y<.5?joy.x:iP.y<1.5?joy.y:.25*max(joy.x,joy.y),dort=iP.y<.5?joy.y:iP.y<1.5?joy.x:0.;
   float h4=fract(iP.x*7.31+iP.z*3.),hb=fract(iP.x*3.17+iP.z*11.3),hc=fract(iP.x*5.71+iP.z*7.7),fr=step(.62,hb);
   float w=wave*smoothstep(.05,0.,abs(fract(iP.w-time*.055)-.5)),zeig=step(310.,abs(ort.x))*step(abs(ort.z),112.)*smoothstep(iP.z*.55,iP.z*.55+.45,cho);
   float up=max(max(hier*step(.12,iP.z),w),zeig),weh=clamp(dort*1.4-.2,0.,1.)*step(.45,hc)*(1.-up),huf=abs(sin(time*(6.+iP.z*2.)+iP.x));
   if(part>1.5&&part<2.5){float sd=sign(position.x),t=time*(1.+hc*.5)+iP.x;vec3 d1=vec3(.16*sd,-1.,.10),d2=vec3(-.05*sd,-1.,.35);
    if(iP.z<.18){d1=vec3(.30*sd,-1.,-.18);d2=vec3(-.42*sd,-1.,.30);}
    else if(iP.z<.34){float k=.30+.26*sin(time*9.+iP.x*5.);d1=vec3(.12*sd,-.85,.50);d2=vec3((.12-k)*1.2*sd,.35,.85);}
    else if(iP.z<.48){d1=vec3(.16*sd,-1.,.34);d2=vec3(-1.05*sd,.12+.1*sd,.42);}
    else if(iP.z<.55){d1=vec3(.10*sd,-.62,.80);d2=vec3(-.36*sd,.95,.42);}
    else if(iP.z<.70&&sd>0.){d1=vec3(.2,-1.,.35);d2=vec3(-.30,.45+.1*sin(t),.9);}
    // enttäuscht: Hände an den Kopf
    d1=mix(d1,vec3(.95*sd,.42,.25),weh);d2=mix(d2,vec3(-.78*sd,.85,-.12),weh);
    vec3 u1=vec3((.42+.35*hb)*sd+.12*sin(time*5.+iP.x),1.,.16),u2=vec3((.10+.30*hc)*sd+.32*sin(time*7.+iP.x),1.,.10);
    if(hc<.28){u1=vec3(.55*sd,.55,.45);u2=vec3(-.05*sd,1.,.05);}else if(hc<.46&&sd<0.){u1=vec3(-.2,-1.,.25);u2=vec3(.15,-.5,.9);}
    d1=normalize(mix(d1,u1,up));d2=normalize(mix(d2,u2,up));if(zeig>.02){d1=normalize(vec3(.35*sd,1.,.2));d2=normalize(vec3(.05*sd,1.,.1));}
    float len=5.75-position.y;vec3 J=vec3(sd*1.38,5.60,0.),D=len<1.8?d1:d2,b=J+d1*min(len,1.73)+d2*max(0.,len-1.73),X=normalize(cross(vec3(.0,.12,1.),D)),Z=cross(D,X);
    tp=b+X*(position.x-sd*1.40)+Z*position.z;objectNormal=normalize(X*normal.x-D*normal.y+Z*normal.z);}
   // Kopf folgt dem Ball
   if(part>.5&&part<3.5&&(part<1.5||part>2.5)){float wi=atan(ball.x-ort.x,ball.y-ort.z)-atan(instanceMatrix[2].x,instanceMatrix[2].z)+.22*sin(time*.5+iP.x*3.);wi=clamp(atan(sin(wi),cos(wi)),-.95,.95)*step(.10,hb);float c=cos(wi),q=sin(wi),ne=.10*sin(time*.9+iP.x)-.42*weh+.18*up;
    if(part>2.5){// Frisuren: kurz, lang, Glatze, Mütze
     if(h4>.90&&fr<.5)tp=mix(tp,vec3(0.,7.8,-.1),.35);else if(fr>.5&&position.y<8.1&&position.z<.35){tp.y-=(1.05+.9*hc)*smoothstep(8.1,7.6,position.y);tp.xz*=1.06;}else if(hc>.80){tp.y=8.05+(position.y-8.05)*1.18;tp.xz*=1.05;}}
    tp=vec3(0.,6.75,0.)+(tp-vec3(0.,6.75,0.))*vec3(.90,.88,.90);tp.xz=mat2(c,-q,q,c)*tp.xz;objectNormal.xz=mat2(c,-q,q,c)*objectNormal.xz;tp.z+=(tp.y-7.)*ne*-1.;}
   if(part<.5){tp.x*=mix(1.,.86,fr);tp.xz*=1.+.16*step(.8,hc)*smoothstep(5.6,3.4,position.y);}
   if(part>5.5){if(zeig<.02)tp=vec3(0.,5.6,0.);else{tp.y=10.9+(position.y-10.9)*zeig+.35*sin(time*2.4-ort.z*.06);tp.x*=zeig;}}else if(part>4.5&&iP.z<.55)tp=vec3(0.,5.6,0.);
   if(part<5.5||zeig>.02){tp.y+=up*huf*1.5*hier+w*1.4;tp.x+=sin(time*(.7+iP.z)+iP.x)*.20*smoothstep(0.,8.,position.y);}`)
  .replace('#include <begin_vertex>',`vec3 transformed=tp;vL=position;vF=vec4(part,h4,hb,iP.z);
   vec3 haar=haarF(h4);bool muetze=hc>.80&&fr<.5;
   vC=part<.5?iC:part<1.5?iS:part<2.5?iC:part<3.5?(muetze?iC*1.25+.03:haar):part<4.5?mix(vec3(.030,.040,.075),vec3(.075,.068,.055),step(.7,hc))*(1.+iP.z):iC*1.5;vH=part<1.5&&part>.5?haar:iS;
   if(part>5.5){bool r=ort.x>0.;vec3 a=r?choC[2]:choC[0],b=r?choC[3]:choC[1];float q=fract((ort.z+112.)/64.);vC=q<.42?a:q<.5?vec3(.85):q<.92?b:vec3(.85);vC*=.92+.16*fract(iP.x*3.7);}
   vC*=part>1.5&&part<2.5?mix(.62,1.,smoothstep(2.,5.6,tp.y)):mix(.40,1.,smoothstep(.5,6.2,position.y));vH*=part>1.5&&part<2.5?mix(.62,1.,smoothstep(2.,5.6,tp.y)):1.;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vC,vL;varying vec4 vF;varying vec3 vH;').replace('#include <color_fragment>',`vec3 c=vC;float px=fwidth(vL.y),nah=1.-smoothstep(.10,.38,px),st=vF.w;
   if(vF.x<.5){// Kleidung: Trikot mit Streifen, Jacke mit Reißverschluss, Schal vorn
    bool vorn=vL.z>0.;if(st>.12&&st<.24)c*=mix(1.,mix(.45,1.,smoothstep(.40,.60,abs(fract(vL.y*.62)*2.-1.))),nah);else if(st>.72)c*=mix(1.,1.-.55*smoothstep(.10,.03,abs(vL.x))*step(0.,vL.z),nah)*(1.-.35*smoothstep(4.1,4.0,vL.y)*step(3.9,vL.y));
    if(st>.55&&st<.72&&vorn){float d=abs(abs(vL.x)-.45);c=mix(c,mix(vec3(.52,.50,.46),vC*.5+vec3(.10,.02,.02),step(.45,fract(vL.y*.9))),smoothstep(.26,.18,d)*step(3.7,vL.y));}
    c=mix(c,vH,smoothstep(6.22,6.34,vL.y));c*=.86+.22*sin(vL.y*3.1+vL.x*2.3+st*40.)*sin(vL.x*3.7-vL.y*1.3+st*17.)*nah+.10;}
   else if(vF.x<1.5){// Gesicht: Augen, Brauen, Mund, Wangen
    vec2 q=vL.xy-vec2(0.,7.72);float f=step(.25,vL.z)*nah,x=abs(q.x);c=mix(c,vH,f*.65*smoothstep(.055,.02,abs(q.y-.345+.25*(x-.28)*(x-.28)*4.)+max(0.,abs(x-.29)-.14)));
    c=mix(c,vec3(.62,.58,.54),f*smoothstep(.10,.07,length((vec2(x,q.y)-vec2(.28,.14))*vec2(.80,1.9))));c=mix(c,vec3(.02,.014,.01),f*smoothstep(.055,.035,length((vec2(x,q.y)-vec2(.28,.14))*vec2(1.,1.))));
    c*=1.-.22*f*smoothstep(.22,.10,length((vec2(x,q.y)-vec2(.27,.18))*vec2(.8,1.)));c*=mix(vec3(1.),vec3(1.05,.84,.80),f*smoothstep(.32,.05,length(vec2(x,q.y)-vec2(.42,-.18))));c*=1.-.30*f*smoothstep(.13,.02,length((q-vec2(0.,-.25))*vec2(.8,1.4)));
    c=mix(c,c*vec3(.62,.30,.28),f*smoothstep(.10,.05,length((q-vec2(0.,-.46))*vec2(.42,1.35))));if(vF.y<.30&&vF.z<.62)c=mix(c,vH,.50*step(.1,vL.z)*smoothstep(-.22,-.36,q.y)*smoothstep(.05,.10,length((q-vec2(0.,-.46))*vec2(.5,1.2))));}
   else if(vF.x<2.5)c=mix(c,vH,vF.z>.45&&st<.5?smoothstep(4.62,4.50,vL.y):smoothstep(2.62,2.50,vL.y));
   else if(vF.x<3.5)c*=1.+nah*.30*sin(atan(vL.x,vL.z+.1)*24.+vL.y*3.);
   else if(vF.x>4.5&&vF.x<5.5)c=mix(vC*.35+vec3(.10,.02,.02),vec3(.52,.50,.46),step(.5,fract(vL.x*1.3+.1)));
   diffuseColor.rgb=c;`)};
 const seats=[];const gap=low?7.4:5;for(const[prof,rows,o0,y0,dx,dy]of[[0,RL,3,9,8.6,4.7],[1,9,U0+3,UY,8,6]])for(let k=0;k<rows;k++){const l=outline(gap),n=l.length;l.forEach((p,i)=>{if((i+k*3)%26<1||rnd()<.05)return;const c=p[2]&&p[3];if(c&&i%1)return;const d=o0+k*dx,z=l[(i+1)%n],m=c?max(1,Math.round((BR+d)/BR*(low?.7:.9))):1;
  // in den Ecken wächst der Abstand nach oben hin, dort rücken Zuschauer dazwischen
  for(let j=0;j<m;j++){const t=(rnd()-.5)*1.6,v=j/m,X=p[0]+(z[0]-p[0])*v,Z=p[1]+(z[1]-p[1])*v,nx=p[2]+(z[2]-p[2])*v,nz=p[3]+(z[3]-p[3])*v;seats.push([X+nx*d-nz*t,y0+k*dy,Z+nz*d+nx*t,Math.atan2(-nx,-nz),i/n,p[3]>.1])}})}
 for(let i=seats.length-1;i>0;i--){const j=rnd()*(i+1)|0;[seats[i],seats[j]]=[seats[j],seats[i]]}
 const crowds=[];const SK=['#e6b592','#d9a078','#a86f48','#6d452c'].map(C);
 // In Blöcke geteilt: Was nicht im Bild ist, wird auch nicht gezeichnet
 const BL=20,block=s=>Math.min(BL-1,(Math.atan2(s[2]*1.6,s[0])/(2*PI)+.5)*BL|0);
 for(let bl=0;bl<2*BL;bl++){const nearSide=bl<BL,l=seats.filter(s=>s[5]==nearSide&&block(s)==bl%BL);if(!l.length)continue;const m=new T.InstancedMesh(fan.clone(),fanM,l.length),iC=new Float32Array(l.length*3),iS=iC.slice(),iP=new Float32Array(l.length*4),o=new T.Object3D;
  l.forEach((s,i)=>{o.position.set(s[0],s[1],s[2]);o.rotation.y=s[3]+(rnd()-.5)*.5;o.scale.setScalar(.88+rnd()*.2);o.updateMatrix();m.setMatrixAt(i,o.matrix);SK[rnd()*rnd()*4|0].toArray(iS,i*3);const side=s[0]<0?0:1;iP.set([rnd()*9,rnd()<.78?side:2,rnd(),s[4]],i*4)});
  m.geometry.setAttribute('iC',new T.InstancedBufferAttribute(iC,3));m.geometry.setAttribute('iS',new T.InstancedBufferAttribute(iS,3));m.geometry.setAttribute('iP',new T.InstancedBufferAttribute(iP,4));m.computeBoundingSphere();m.boundingSphere.radius+=8;(nearSide?near:far).add(m);crowds.push(m)}
 const NEUTRAL=['#e9e6df','#39405a','#8a93a8','#c2543f','#2d6f86','#d9b36a','#50405e','#1d2331'].map(C);
 function dressFans(kits){[0,1].forEach(t=>{S.choC.value[t*2].set(kits[t].J);S.choC.value[t*2+1].set(kits[t].A)});bankM.forEach((m,t)=>m.color.set(kits[t].J));for(const m of crowds){const a=m.geometry.attributes.iC,p=m.geometry.attributes.iP;for(let i=0;i<a.count;i++){const t=p.getY(i),q=rnd(),c=t<1.5&&q<.68?C(q<.5?kits[t].J:kits[t].A):NEUTRAL[rnd()*8|0].clone();c.multiplyScalar(.42+rnd()*.38);a.setXYZ(i,c.r,c.g,c.b)}a.needsUpdate=true}
  flags.forEach(f=>{const k=kits[f.side];f.m.material.color.set(f.i%2?k.J:k.A)})}
 // Fahnen in den Kurven
 const flags=[];const flagG=new T.PlaneGeometry(26,17,12,4);flagG.translate(13,0,0);
 for(let i=0;i<(low?14:28);i++){const side=i%2,m=new T.MeshLambertMaterial({side:T.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.time=S.time;s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;float f=position.x/26.;transformed.z+=sin(position.x*.32-time*7.+${i}.)*2.6*f;transformed.y+=sin(time*2.3+${i}.)*4.*f;`)};
  const f=new T.Mesh(flagG,m),k=i>>1,d=14+k%4*17+(k>6?9:0),z=(k%7-3)*27+(k>6?14:0);f.position.set((side?1:-1)*(BX+d),16+d*.55+14,z);f.rotation.y=side?PI/2+.4:-PI/2-.4;f.rotation.y=PI/2*(k%2?1:-1);far.add(f);const pole=new T.Mesh(new T.CylinderGeometry(.35,.35,26,5),roofM);pole.position.copy(f.position).add(new T.Vector3(0,-5,0));far.add(pole);flags.push({m:f,side,i:k})}

 // Blitzlichter in den Rängen, beim Torjubel viele
 const FN=low?120:320,fp=[],fr2=[];for(let i=0;i<FN;i++){const q=seats[rnd()*seats.length|0];fp.push(q[0],q[1]+7.6,q[2]);fr2.push(rnd())}const fg=new T.BufferGeometry;fg.setAttribute('position',new T.Float32BufferAttribute(fp,3));fg.setAttribute('r',new T.Float32BufferAttribute(fr2,1));
 const blitz=new T.Points(fg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:S.time,k:{value:0}},vertexShader:'attribute float r;uniform float time,k;varying float a;void main(){float t=time*(.35+k*1.6)+r*71.;a=step(1.-.18*(.25+k),fract(sin(floor(t)*91.7+r*517.)*4375.5))*pow(1.-fract(t),9.);vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(46.,a*7000./-v.z);}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),3.)*2.5+exp(-d*d*60.)*4.;gl_FragColor=vec4(vec3(.85,.92,1.)*g*a,1.);}'}));blitz.frustumCulled=false;scene.add(blitz);

 /* ---- Banden: eigene schlichte Schriftzüge ---- */
 const ADS=[['OGV Stetten','#1f6b3a','#ffffff'],['Filderkraut AG','#f4f7e6','#2f6b1f'],['Brunnenwirt','#173f73','#ffffff'],['Stuttgarter Hopfengold','#f2b632','#3a1f0c'],['TerraSound Studio','#3b2a55','#ffb27a']];
 const adC=canvas(512*ADS.length,64,(x)=>{ADS.forEach(([t,b,f],i)=>{x.fillStyle=b;x.fillRect(i*512,0,512,64);x.fillStyle=f;x.font='600 38px "Barlow Condensed",Arial Narrow,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,i*512+256,34,480)})}),torC=canvas(512*ADS.length,64,x=>{for(let i=0;i<2*ADS.length;i++){x.fillStyle=i%2?'#ffffff':'#ff5a40';x.fillRect(i*256,0,256,64);x.fillStyle=i%2?'#ff5a40':'#ffffff';x.font='700 58px "Barlow Condensed",Arial Narrow,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('TOR!',i*256+128,35)}});
 const tx=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=8;return t},adT=tx(adC),torT=tx(torC),adM=[];
 const board=(w,x,z,r,h=9)=>{const g=new T.BoxGeometry(w,h,1.6),t=adT.clone();t.repeat.x=w/(72*ADS.length);const m=new T.MeshBasicMaterial({map:t}),dk=new T.MeshStandardMaterial({color:'#1b2233'});adM.push(m);const b=new T.Mesh(g,[dk,dk,dk,dk,m,dk]);b.position.set(x,h/2,z);b.rotation.y=r;far.add(b)};
 board(576,0,-141,0);board(236,-311,0,PI/2);board(236,311,0,-PI/2);
 // Ersatzbänke vor der Gegengerade, links Mannschaft 0, rechts Mannschaft 1; hier sitzt, wer Rot gesehen hat
 const bankM=[0,1].map(t=>{const g=new T.Group,sm=new T.MeshStandardMaterial({color:'#c33',roughness:.5}),dk=new T.MeshStandardMaterial({color:'#232c3e',roughness:.5}),gl=new T.MeshStandardMaterial({color:'#cfe4f2',transparent:true,opacity:.26,roughness:.1,depthWrite:false,side:T.DoubleSide}),box=(w,h,d,x,y,z,m,r=0)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.rotation.x=r;q.castShadow=m!=gl;q.receiveShadow=true;g.add(q)};
  box(46,.5,13,0,.25,0,dk);for(let i=0;i<4;i++){const x=(i-1.5)*10.5;box(8,.8,5.4,x,4.3,-1.2,sm);box(8,7,.8,x,7.6,-4.2,sm,-.12);box(1.2,3.6,1.2,x,1.9,-1.6,dk)}
  for(const x of[-23,23]){box(.7,21,.7,x,10.5,5.4,dk);box(.7,21,.7,x,10.5,-5.6,dk);box(.7,.7,11.6,x,21,0,dk);box(.2,20,11,x,10.5,0,gl)}box(46.6,.5,13,0,21.4,0,gl);box(46.6,1.3,.7,0,21.3,6.4,sm);g.position.set(t?60:-60,0,-133);scene.add(g);return sm});

 // Spielertunnel in der Mitte der Gegengerade
 {const g=new T.Group,sw=new T.MeshBasicMaterial({color:'#04060a'}),dk=new T.MeshStandardMaterial({color:'#1d2638',roughness:.5}),pl=new T.MeshStandardMaterial({color:'#ff5a40',roughness:.45}),li=new T.MeshBasicMaterial({color:'#dfe9ff'}),box=(w,h,d,x,y,z,m)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.castShadow=m==dk;q.receiveShadow=true;g.add(q)};
  box(27,20,.4,0,10,-140,sw);for(const x of[-14.5,14.5]){box(1.6,21,17,x,10.5,-133,dk);box(1.9,21.4,1,x,10.7,-124.2,pl);box(.3,.5,15,x*.93,17.6,-133,li)}box(31,1.4,17,0,21.4,-133,dk);box(31.4,2.2,1,0,21.4,-124.2,pl);box(27.4,.2,16,0,.12,-133,dk);scene.add(g)}

 // Anzeigetafel über der Gegengerade
 const jc=canvas(1024,384,()=>{}),jt=new T.CanvasTexture(jc);jt.colorSpace=T.SRGBColorSpace;let jk='';
 const jum=new T.Mesh(new T.BoxGeometry(120,45,5),[0,0,0,0,1,0].map(q=>q?new T.MeshBasicMaterial({map:jt}):new T.MeshStandardMaterial({color:'#1b2233'})));jum.position.set(0,RY-26,-(BZ+U0+2));jum.rotation.x=.14;far.add(jum);
 function board2(txt,kits){const k=txt.join();if(k==jk)return;jk=k;const x=jc.getContext('2d');x.fillStyle='#0d1422';x.fillRect(0,0,1024,384);x.textAlign='center';x.textBaseline='middle';[0,1].forEach(t=>{x.fillStyle=kits[t].J;x.fillRect(t*512+(t?12:0),0,500,18);x.fillStyle='#fff';x.font='600 74px "Barlow Condensed",Arial Narrow,sans-serif';x.fillText(txt[t],t*512+256,84,460)});x.font='700 210px "Barlow Condensed",Arial Narrow,sans-serif';x.fillText(txt[2],512,236);x.fillStyle='#ff8a70';x.font='600 48px "Barlow Condensed",Arial Narrow,sans-serif';x.fillText(txt[3],512,352);jt.needsUpdate=true}

 /* ---- Flutlicht mit Lichthof ---- */
 const glowT=new T.CanvasTexture(canvas(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(235,243,255,.75)');g.addColorStop(.35,'rgba(190,215,255,.2)');g.addColorStop(1,'rgba(160,195,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}));
 const glowM=new T.SpriteMaterial({map:glowT,blending:T.AdditiveBlending,depthWrite:false,fog:false,opacity:.8});const lamps=[];
 for(const p of outline(120)){if((p[2]&&p[3])||lamps.length>13)continue;const s=new T.Sprite(glowM);s.position.set(p[0]+p[2]*(U0+4),RY,p[1]+p[3]*(U0+4));s.scale.setScalar(95);(p[3]>.1?near:far).add(s);lamps.push(s)}

 // Lichtkegel in der Abendluft
 const kegelM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{k:{value:.05}},vertexShader:'varying float h;varying vec3 n,v;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}',fragmentShader:'varying float h;varying vec3 n,v;uniform float k;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(vec3(.72,.83,1.)*f*h*h*k,1.);}'}),kegel=[];
 if(!low)for(const l of lamps){const c=new T.Mesh(new T.CylinderGeometry(10,85,330,24,1,true).translate(0,-165,0),kegelM);c.position.copy(l.position);const z=new T.Vector3(l.position.x*.25,0,l.position.z*.15).sub(l.position).normalize();c.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),z);c.frustumCulled=false;scene.add(c);kegel.push(c)}

 /* ---- Tore mit nachgebendem Netz ---- */
 const post=new T.MeshStandardMaterial({color:'#ffffff',roughness:.35}),nets=[];
 for(const s of[-1,1]){const g=new T.Group,cyl=(l,r)=>new T.CylinderGeometry(r,r,l,12),add=(m,x,y,z,rx=0,rz=0)=>{m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.castShadow=true;g.add(m);return m};
  for(const z of[-GOAL,GOAL]){add(new T.Mesh(cyl(GH+1,.75),post),0,GH/2,z);add(new T.Mesh(cyl(GH,.35),post),s*(DEEP),GH/2-1,z,0,s*.08);add(new T.Mesh(cyl(DEEP,.35),post),s*DEEP/2,GH,z,0,PI/2)}
  add(new T.Mesh(cyl(GOAL*2+1.5,.75),post),0,GH+.2,0,PI/2);add(new T.Mesh(cyl(GOAL*2,.35),post),s*DEEP,.4,0,PI/2);
  // Netzpunkte: Rückwand, Dach und Seiten
  const pts=[],seg=[],grid=(nu,nv,f)=>{const o=pts.length;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)pts.push(f(i/nu,j/nv));for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const k=o+i*(nv+1)+j;if(i<nu)seg.push(k,k+nv+1);if(j<nv)seg.push(k,k+1)}};
  grid(24,10,(u,v)=>[s*(DEEP+.6-v*1.2),v*GH,(u-.5)*GOAL*2]);grid(24,7,(u,v)=>[s*v*(DEEP-.6),GH-sin(v*PI)*1.2,(u-.5)*GOAL*2]);for(const z of[-GOAL,GOAL])grid(7,10,(u,v)=>[s*u*(DEEP+.3),v*GH,z+sin(u*PI)*sin(v*PI)*1.4*Math.sign(z)]);
  const geo=new T.BufferGeometry(),base=new Float32Array(pts.flat());geo.setAttribute('position',new T.BufferAttribute(base.slice(),3));geo.setIndex(seg);const ln=new T.LineSegments(geo,new T.LineBasicMaterial({color:'#f4f8ff',transparent:true,opacity:.62}));ln.frustumCulled=false;g.add(ln);g.position.x=s*HX;scene.add(g);nets.push({s,base,geo,amp:0,vel:0,at:[0,0,0],on:0})}
 function bulge(i,y,z,a){const n=nets[i];n.at=[0,y,z];n.vel+=a;n.on=1}
 function stepNets(dt){for(const n of nets){if(!n.on)continue;n.vel+=(-n.amp*160-n.vel*7)*dt;n.amp+=n.vel*dt;const p=n.geo.attributes.position,b=n.base;for(let i=0;i<p.count;i++){const x=b[i*3],y=b[i*3+1],z=b[i*3+2],d=((y-n.at[1])**2+(z-n.at[2])**2)/190,dep=min(1,abs(x)/DEEP),k=n.amp*Math.exp(-d)*dep*(y<.5?.2:1);p.setXYZ(i,x+n.s*k,y+k*.12,z+(abs(z)>29?Math.sign(z)*abs(k)*.3:0))}p.needsUpdate=true;if(abs(n.amp)<.03&&abs(n.vel)<.3)n.on=0}}
 // Eckfahnen
 for(const x of[-HX,HX])for(const z of[-HZ,HZ]){const m=new T.Mesh(new T.CylinderGeometry(.3,.3,15,6),post);m.position.set(x,7.5,z);m.castShadow=true;const f=new T.Mesh(new T.PlaneGeometry(6,4.4,4,1).translate(3,0,0),new T.MeshLambertMaterial({color:'#ff5a40',side:T.DoubleSide}));f.position.y=5;m.add(f);scene.add(m);nets.push&&(m.userData.f=f);flags.corner??=[];flags.corner.push(f)}

 /* ---- Licht ---- */
 const sun=new T.DirectionalLight('#fff',3);sun.castShadow=true;const q=low?1024:2048;sun.shadow.mapSize.set(q,q);Object.assign(sun.shadow.camera,{left:-230,right:230,top:170,bottom:-170,near:50,far:800});sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;sun.shadow.radius=low?2:3;scene.add(sun,sun.target);
 const fill=new T.DirectionalLight('#bcd2ff',.8);fill.position.set(200,180,-160);scene.add(fill,fill.target);if(!low){fill.castShadow=true;fill.shadow.mapSize.set(1024,1024);Object.assign(fill.shadow.camera,{left:-230,right:230,top:170,bottom:-170,near:50,far:800});fill.shadow.bias=-.0008;fill.shadow.normalBias=.5;fill.shadow.radius=3}const hemi=new T.HemisphereLight('#fff','#486',1);scene.add(hemi);scene.fog=new T.Fog('#667',650,2100);
 // Regen
 const RN=low?500:1200,rp=new Float32Array(RN*6);for(let i=0;i<RN;i++){const x=rnd(),y=rnd(),z=rnd();rp.set([x,y,z,x,y,z],i*6)}const rk=new Float32Array(RN*2).map((_,i)=>i%2);const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rp,3));rg.setAttribute('k',new T.BufferAttribute(rk,1));
 const rain=new T.LineSegments(rg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:S.time,c:{value:new T.Vector3}},vertexShader:'attribute float k;uniform float time;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y=fract(p.y-time*1.5);p=vec3(p.x*520.-260.+c.x,p.y*200.+k*9.,p.z*420.-210.+c.z);p.x+=k*1.4;a=k;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.78,.86,.95,.30*a);}'}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);

 const pm=new T.PMREMGenerator(ren);let envRT=null,curMood=-1;
 function mood(i){if(i==curMood)return;curMood=i;const m=MOOD[i],u=sky.material.uniforms;u.top.value.set(m.top);u.mid.value.set(m.mid);u.low.value.set(m.low);u.star.value=m.star;scene.fog.color.set(m.fog);sun.color.set(m.sun);sun.intensity=m.si;S.dir=new T.Vector3(...m.dir);hemi.color.set(m.hs);hemi.groundColor.set(m.hg);hemi.intensity=m.hi;fill.intensity=m.lamp?1.5:.3;kegel.forEach(c=>c.visible=!!m.lamp);kegelM.uniforms.k.value=m.wet?.045:.035;ren.toneMappingExposure=m.exp;S.wet.value=m.wet;rain.visible=!!m.wet;lampM.color.set(m.lamp?'#ffffff':'#c8d2de').multiplyScalar(m.lamp?5:1);glowM.opacity=m.lamp?.8:0;conc.color.set(i==1?'#8d96a8':'#5a6276');
  const e=new T.Scene;e.background=C(m.mid).multiplyScalar(.7);const fl=new T.Mesh(new T.PlaneGeometry(60,60).rotateX(-PI/2),new T.MeshBasicMaterial({color:C('#2f5a2c')}));fl.position.y=-3;e.add(fl);for(let k=0;k<8;k++){const l=new T.Mesh(new T.PlaneGeometry(5,1.6),new T.MeshBasicMaterial({color:C(m.sun).multiplyScalar(m.lamp?9:4),side:T.DoubleSide}));l.position.set(cos(k*PI/4)*9,5,sin(k*PI/4)*9);l.lookAt(0,0,0);e.add(l)}
  envRT?.dispose();envRT=pm.fromScene(e,.03);scene.environment=envRT.texture;scene.environmentIntensity=m.env}
 return{S,trete,spurZeigen,duenner(){for(const m of crowds)m.count=m.count>>1},near,far,mood,fill,halme,dressFans,board:board2,bulge,sun,
  step(t,dt,focus,cam,joy,goal,eng){blitz.material.uniforms.k.value+=((goal?1:0)-blitz.material.uniforms.k.value)*min(1,dt*3);
   if(halme){halme.visible=eng;if(eng)halme.mit.set(focus.x,focus.z)}const sw=eng?95:230;if(S.sw!=sw){S.sw=sw;for(const l of[sun,fill]){Object.assign(l.shadow.camera,{left:-sw,right:sw,top:sw*.74,bottom:-sw*.74});l.shadow.camera.updateProjectionMatrix()}}fill.target.position.set(focus.x,0,focus.z);fill.position.set(focus.x+190,200,focus.z-150);S.time.value=t;S.ball.value.set(focus.x,focus.z);S.joy.value.x+=(joy[0]-S.joy.value.x)*min(1,dt*4);S.joy.value.y+=(joy[1]-S.joy.value.y)*min(1,dt*4);S.wave.value=!goal&&t%95>70?1:0;near.visible=cam.position.z<138;
   for(const m of adM){const want=goal?torT:adT;if(m.userData.w!=want){m.userData.w=want;const r=m.map.repeat.x;m.map=want.clone();m.map.repeat.x=r;m.needsUpdate=true}m.map.offset.x=goal?floorStep(t*2)*.25/ADS.length:t*.048/ADS.length}
   for(const f of flags)f.m.visible=S.cho.value<.35;for(const f of flags.corner)f.rotation.y=.5+sin(t*3+f.id)*.25;
   sun.target.position.set(focus.x,0,focus.z);sun.position.copy(sun.target.position).add(S.dir);rain.material.uniforms.c.value.set(focus.x,0,focus.z+40);stepNets(min(dt,.03))}}}
const floorStep=x=>Math.floor(x);
