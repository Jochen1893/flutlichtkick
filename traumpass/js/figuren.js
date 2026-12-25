// Spielfiguren von Traumpass: Netz laden, einkleiden, bewegen. Vorne ist +z, links ist +x, Maße in Metern (Figur ×10).
import * as T from 'three';
import{HAUFEN}from'./haufen.js';
const {sin,cos,abs,PI,min,max,atan2,hypot}=Math,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=u=>u*u*(3-2*u),C=h=>new T.Color(h);
const S7=sin(.70),C7=cos(.70),AXL=new T.Vector3(-C7,-S7,0),AXR=new T.Vector3(-C7,S7,0),q=new T.Quaternion,v1=new T.Vector3,SO=[new T.Vector3(0,-.083,-.07),new T.Vector3(.01,-.083,.13)];
export async function loadBody(url){const b=Uint8Array.from(atob((await(await fetch(url)).json())[0].daten),c=>c.charCodeAt(0)).buffer,n=new DataView(b).getUint32(0,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;
 const at=(A,off,l)=>new A(b.slice(o+off,o+off+l*A.BYTES_PER_ELEMENT)),sc=(a,k)=>Float32Array.from(a,v=>v/k);
 const N=m.n;m.P=sc(at(Int16Array,0,N*3),16000);m.N=sc(at(Int16Array,N*6,N*3),32000);m.RA=at(Uint8Array,N*12,N*2);m.WI=at(Uint8Array,N*14,N*4);m.WW=at(Uint8Array,N*18,N*4);m.I=at(Uint16Array,N*22,m.f);
 const[h0,hn]=m.handschuh;m.I0=new Uint16Array([...m.I.slice(0,h0),...m.I.slice(h0+hn)]);
 const wi=new T.BufferAttribute(m.WI,4),ww=new T.BufferAttribute(m.WW,4,true);// Acht Gesichter: Grundkopf plus Verschiebung, Normalen des Kopfes je Gesicht neu
 const K0=m.kopf,uv=new Float32Array(N*2),ue=at(Uint16Array,K0.o,(K0.n+K0.na)*2),vk=at(Int8Array,K0.o+(K0.n+K0.na)*4,K0.v*(K0.n+K0.na)*3),fertig=[];
 for(let i=0;i<K0.n+K0.na;i++){const j=i<K0.n?K0.s+i:K0.a+i-K0.n;uv[j*2]=ue[i*2]/65535;uv[j*2+1]=ue[i*2+1]/65535}
 const uvA=new T.BufferAttribute(uv,2);m.fl=[];for(let i=0;i<m.f;i+=3)if(m.I[i]>=K0.s&&m.I[i]<K0.s+K0.n)m.fl.push(m.I[i],m.I[i+1],m.I[i+2]);
 // Mienen: blinzeln, Mund auf, lächeln, wütend; vierter Wert = Mundhöhle
 const E0=m.miene,ml=K0.n+E0.nz;m.mi=E0.k.map((k,a)=>{const q=at(Int8Array,E0.o+a*ml*4,ml*4),d=new Int8Array(N*4);d.set(q.subarray(0,K0.n*4),K0.s*4);d.set(q.subarray(K0.n*4),E0.z*4);return new T.BufferAttribute(d,4,true)});m.mk=new T.Vector4(...E0.k.map(k=>k*127));
 m.gesichter=K0.v;m.form=v=>fertig[v]??=(()=>{const P=m.P.slice(),Q=m.N.slice(),L=K0.n+K0.na;for(let i=0;i<L;i++){const j=(i<K0.n?K0.s+i:K0.a+i-K0.n)*3;for(let c=0;c<3;c++)P[j+c]+=vk[(v*L+i)*3+c]*K0.k}
  for(let i=E0.z;i<E0.z+E0.nz;i++)for(let c=0;c<3;c++)P[i*3+c]+=E0.m[v][c]*K0.k;
  const H=new Float32Array(N*3);for(let i=0;i<m.fl.length;i+=3){const a=m.fl[i]*3,b=m.fl[i+1]*3,c=m.fl[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const j of[a,b,c]){H[j]+=x;H[j+1]+=y;H[j+2]+=z}}
  // Normalen über die Nachbarn glätten, sonst wirken Wangen und Nase im Flutlicht kantig
  for(let k=0;k<2;k++){for(let i=K0.s;i<K0.s+K0.n;i++){const l=hypot(H[i*3],H[i*3+1],H[i*3+2])||1;for(let c=0;c<3;c++)H[i*3+c]/=l}const G=H.map(v=>v*1.5);for(let i=0;i<m.fl.length;i+=3)for(let e=0;e<3;e++){const a=m.fl[i+e]*3,b=m.fl[i+(e+1)%3]*3,w=H[a]*H[b]+H[a+1]*H[b+1]+H[a+2]*H[b+2];if(w>.55)for(let c=0;c<3;c++){G[a+c]+=H[b+c]*.5;G[b+c]+=H[a+c]*.5}}H.set(G)}
  for(let i=K0.s;i<K0.s+K0.n;i++){const l=hypot(H[i*3],H[i*3+1],H[i*3+2]);if(l>0)for(let c=0;c<3;c++)Q[i*3+c]=H[i*3+c]/l}
  return[new T.BufferAttribute(P,3),new T.BufferAttribute(Q,3)]})();
 // über createImageBitmap statt Bildadresse, damit es auch unter strengen Seitenregeln lädt
 {const c=document.createElement('canvas');c.width=1536;c.height=1024;const u=Uint8Array.from(atob(m.gesicht.split(',')[1]),q=>q.charCodeAt(0));try{c.getContext('2d').drawImage(await createImageBitmap(new Blob([u],{type:'image/webp'})),0,0)}catch(e){console.warn('Gesichtsmaske',e)}m.pixel=c.getContext('2d').getImageData(0,0,1536,1024).data;m.maske=new T.CanvasTexture(c)}m.maske.anisotropy=8;m.maske.needsUpdate=true;
 m.geo=(g,v=0)=>{const G=new T.BufferGeometry,[pos,nor]=m.form(v);G.setAttribute('position',pos);G.setAttribute('normal',nor);G.setAttribute('kuv',uvA);m.mi.forEach((a,i)=>G.setAttribute('mi'+i,a));G.setAttribute('skinIndex',wi);G.setAttribute('skinWeight',ww);G.setIndex(new T.BufferAttribute(g?m.I:m.I0,1));return G};
 const K=m.gelenk[4];m.hair=m.haare.map(([off,n,f,dk])=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(sc(at(Int16Array,off,n*3),16000),3));g.setAttribute('normal',new T.BufferAttribute(sc(at(Int16Array,off+n*6,n*3),32000),3));g.setIndex(new T.BufferAttribute(at(Uint16Array,off+n*12,f),1));g.setAttribute('dicke',new T.BufferAttribute(at(Uint8Array,dk,n),1,true));g.translate(-K[0],-K[1],-K[2]);return g});m.fell=[];return m}
/* Haare für Nahaufnahmen: schmale Bänder aus je fünf Haaren wachsen aus dem Haarnetz und folgen der Frisur */
// Frisuren: Männer kurz, wellig hochgestellt, zurückgekämmt (5), Locken, Seitenscheitel (6). Frauen Flechtzopf (2), Bob (7), Pferdeschwanz (2), Locken, Knoten (4)
const FRISUR=[[0,1,5,3,6],[2,7,2,3,4]];
function fell(m,h0){return m.fell[h0]??=(()=>{const h=FRISUR[m.w?1:0][h0],g=m.hair[h0],P=g.attributes.position.array,N=g.attributes.normal.array,D=g.attributes.dicke.array,I=g.index.array,n=P.length/3;
 let z=h*97+5;const R=()=>{z=(z*16807)%2147483647;return z/2147483647},lin=(a,b,v)=>clamp((v-a)/(b-a),0,1),G=.008,gitter=new Map,key=(x,y,w)=>(x+99)*40000+(y+99)*200+w+99;
 for(let i=0;i<n;i++){const k=key(P[i*3]/G|0,P[i*3+1]/G|0,P[i*3+2]/G|0);(gitter.get(k)??gitter.set(k,[]).get(k)).push(i)}
 const nah=p=>{let b=-1,d=1;const x=p[0]/G|0,y=p[1]/G|0,w=p[2]/G|0;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(let e=-1;e<2;e++)for(const i of gitter.get(key(x+a,y+c,w+e))??[]){const q=(P[i*3]-p[0])**2+(P[i*3+1]-p[1])**2+(P[i*3+2]-p[2])**2;if(q<d){d=q;b=i}}return b};
 const F=[];let S=0;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,x=P[b]-P[a],y=P[b+1]-P[a+1],w=P[b+2]-P[a+2],X=P[c]-P[a],Y=P[c+1]-P[a+1],W=P[c+2]-P[a+2];S+=hypot(y*W-w*Y,w*X-x*W,x*Y-y*X);F.push(S)}
 // Wuchsrichtung und Länge je Frisur; der Wirbel sitzt hinten oben
 const oben=p=>lin(.115,.170,p[1])*(1-.75*lin(.035,.080,abs(p[0])));
 const fluss=p=>{const o=oben(p),x=p[0],y=p[1],w=p[2];if(h==2)return w<-.140?[x*.6,-1,.02]:[-x,.138-y,-.125-w];if(h==4)return w<-.122?[-(y-.167),x,.1]:[-x,.167-y,-.128-w];if(h==7)return y>.150?[(x-.012)*9,-.25-3*abs(x),-.5]:[x*.6,-1,.05];if(h==5)return[x*.7,-.25*(1-o),-1];if(h==6)return[(x<-.036&&o>.2?-1:1)*o+x*3*(1-o),-.7*(1-o),.25*o-.35*(1-o)];if(h==1)return[x*2*(1-o)+.45*o+x*3*o,-.6*(1-o),1.1*o-.35*(1-o)];return[(x-.008)*8,(y-.19)*6-.25,(w+.045)*8]};
 const Z=[3000,3400,3200,3800,3200,3400,3400,4600][h],L=5,V=Z*L*2,pos=new Float32Array(V*3),nor=new Float32Array(V*3),tan=new Float32Array(V*3),su=new Float32Array(V*3),J=new Uint16Array(Z*(L-1)*6);let k=0,e=0,j=0;
 for(;k<Z;k++){let i;do{const q=R()*S;let a=0,b=F.length-1;while(a<b){const c=a+b>>1;F[c]<q?a=c+1:b=c}let u=R(),v=R();if(u+v>1){u=1-u;v=1-v}const A=I[a*3],B=I[a*3+1],C_=I[a*3+2];i=[A,B,C_,u,v]}while((D[i[0]]+D[i[1]]+D[i[2]])/765<.05+.10*R());
  const[A,B,C_,u,v]=i,p=[0,1,2].map(c=>P[A*3+c]*(1-u-v)+P[B*3+c]*u+P[C_*3+c]*v),d0=lin(.05,.45,D[A]/255),o=oben(p),r=R(),r2=R(),tail=h==2&&p[2]<-.140;
  const len=(h==0?.013+.005*o:h==1?.010+.024*o:h==2?(tail?.055:.034):h==3?.016+.012*o:h==5?.018+.012*o:h==6?.012+.014*o:h==7?.050:.034)*(.7+.6*r)*(.35+.65*d0),auf=h==0?.0022:h==1?.0020+.0085*o:h==3?.0050+.0050*o:h==5||h==6?.0016+.0030*o:.0009+.0012*r2*r2,wd=(h==3?.0017:h==1?.0021:.0023)*(.7+.6*r2)*(.5+.5*d0),dreh=(R()-.5)*(h==0?.7:h==1?.75:h==3?6.2:.16),ph=R()*6.28;
  let vi=nah(p);if(vi<0)vi=A;let T0=null;for(let l=0;l<L;l++){const t=l/(L-1),nn=[N[vi*3],N[vi*3+1],N[vi*3+2]];let f=fluss(p),c=cos(dreh),q=sin(dreh);
   let dt=f[0]*nn[0]+f[1]*nn[1]+f[2]*nn[2];f=f.map((v,c)=>v-nn[c]*dt);let ln=hypot(...f)||1;f=f.map(v=>v/ln);const sd=[f[1]*nn[2]-f[2]*nn[1],f[2]*nn[0]-f[0]*nn[2],f[0]*nn[1]-f[1]*nn[0]];let T1=f.map((v,a)=>v*c+sd[a]*q);
   if(h==3){const w=ph+t*5.5;T1=f.map((v,a)=>v*cos(w)+sd[a]*sin(w))}
   if(T0){T1=T1.map((v,a)=>v*.6+T0[a]*.4);ln=hypot(...T1)||1;T1=T1.map(v=>v/ln)}T0=T1;
   // Abstand zur Frisur: an der Wurzel darunter, zur Spitze hin angehoben
   const hh=(h==2||h==4||h==7?.0002:-.0018)+auf*(t<.6?t/.6:1-.25*(t-.6)),is=(p[0]-P[vi*3])*nn[0]+(p[1]-P[vi*3+1])*nn[1]+(p[2]-P[vi*3+2])*nn[2];for(let a=0;a<3;a++)p[a]+=nn[a]*(hh-is);
   const S1=[T1[1]*nn[2]-T1[2]*nn[1],T1[2]*nn[0]-T1[0]*nn[2],T1[0]*nn[1]-T1[1]*nn[0]],b=wd*(1-.45*t);for(const s of[-1,1]){const kipp=s*(r-.5)*.5;for(let a=0;a<3;a++){pos[e*3+a]=p[a]+(S1[a]*s+nn[a]*kipp)*b;nor[e*3+a]=nn[a]+S1[a]*s*.35;tan[e*3+a]=T1[a]}su[e*3]=s;su[e*3+1]=t;su[e*3+2]=r2;e++}
   if(l<L-1){const a=e-2;J[j++]=a;J[j++]=a+1;J[j++]=a+2;J[j++]=a+1;J[j++]=a+3;J[j++]=a+2;for(let c=0;c<3;c++)p[c]+=T1[c]*len/(L-1);const q=nah(p);if(q>=0)vi=q}}}
 const O=new T.BufferGeometry;O.setAttribute('position',new T.BufferAttribute(pos,3));O.setAttribute('normal',new T.BufferAttribute(nor,3));O.setAttribute('tang',new T.BufferAttribute(tan,3));O.setAttribute('su',new T.BufferAttribute(su,3));O.setIndex(new T.BufferAttribute(J,1));return O})()}
/* Vollbart: kurze Haarbänder auf Kiefer, Kinn und Oberlippe, die mit dem Mund mitgehen */
function bart(m,v){return(m.baerte??={})[v]??=(()=>{const P=m.form(v)[0].array,N=m.form(v)[1].array,K=m.gelenk[4],U=(()=>{const a=m.geo(false,v).attributes.kuv.array;return a})(),F=[];let S=0,z=v*131+7;const R=()=>{z=(z*16807)%2147483647;return z/2147483647};
 const dichte=i=>m.pixel[((clamp((1-U[i*2+1])*1024|0,0,1023))*1536+clamp(U[i*2]*1536|0,0,1535))*4+2]/255;
 for(let i=0;i<m.fl.length;i+=3){const[a,b,c]=[m.fl[i],m.fl[i+1],m.fl[i+2]];if(P[a*3+1]>1.70||P[a*3+2]<-.02||P[a*3+1]>1.64&&abs(P[a*3])<.056||P[a*3+1]<1.548||dichte(a)+dichte(b)+dichte(c)<.7)continue;const x=P[b*3]-P[a*3],y=P[b*3+1]-P[a*3+1],w=P[b*3+2]-P[a*3+2],X=P[c*3]-P[a*3],Y=P[c*3+1]-P[a*3+1],W=P[c*3+2]-P[a*3+2];S+=hypot(y*W-w*Y,w*X-x*W,x*Y-y*X);F.push([S,a,b,c])}
 const Z=F.length?6500:0,L=2,V=Z*L*2,at={position:3,normal:3,tang:3,su:3,m1:3,m2:3,m0:3,m3:3},A={};for(const k in at)A[k]=new Float32Array(V*3);const J=new Uint16Array(Z*(L-1)*6);let e=0,j=0;
 for(let k=0;k<Z;k++){let q=R()*S,a=0,b=F.length-1;while(a<b){const c=a+b>>1;F[c][0]<q?a=c+1:b=c}const T3=F[a];let u=R(),w=R();if(u+w>1){u=1-u;w=1-w}const g=[1-u-w,u,w],mi=(B,n)=>[0,1,2].map(c=>g[0]*B[T3[1]*n+c]+g[1]*B[T3[2]*n+c]+g[2]*B[T3[3]*n+c]),p=mi(P,3),n=mi(N,3),D=m.mi.map(a=>mi(a.array,4).map(v=>v/127));
  // Wuchs: nach unten und etwas nach vorn, am Schnurrbart zur Seite
  let f=[p[0]*3+(p[1]>1.598&&abs(p[0])<.03?Math.sign(p[0])*.9:0)+(R()-.5)*.5,-1,.18],dt=f[0]*n[0]+f[1]*n[1]+f[2]*n[2];f=f.map((v,c)=>v-n[c]*dt);const l=hypot(...f)||1;f=f.map(v=>v/l);const sd=[f[1]*n[2]-f[2]*n[1],f[2]*n[0]-f[0]*n[2],f[0]*n[1]-f[1]*n[0]],len=.0058*(.5+.9*R())*(p[1]<1.568?1.5:1),r2=R();
  for(let i=0;i<L;i++){const t=i/(L-1),h=.0002+.0014*t;for(const s of[-1,1]){for(let c=0;c<3;c++){A.position[e*3+c]=p[c]+f[c]*len*t+n[c]*h+sd[c]*s*.00075*(1-.4*t)-K[c];A.normal[e*3+c]=n[c];A.tang[e*3+c]=f[c];for(let y=0;y<4;y++)A['m'+y][e*3+c]=D[y][c]}A.su[e*3]=s;A.su[e*3+1]=t;A.su[e*3+2]=r2;e++}if(i<L-1){const a=e-2;J[j++]=a;J[j++]=a+1;J[j++]=a+2;J[j++]=a+1;J[j++]=a+3;J[j++]=a+2}}}
 const O=new T.BufferGeometry;for(const k in at)O.setAttribute(k,new T.BufferAttribute(A[k],3));O.setIndex(new T.BufferAttribute(J,1));return O})()}
function fellStoff(h,u){const m=new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide,envMapIntensity:.45});m.alphaToCoverage=true;m.onBeforeCompile=q=>{q.vertexShader='attribute vec3 tang,su;varying vec3 vT,vS;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvT=normalMatrix*tang;vS=su;'+(u?'{vec4 a=mie*mik;transformed+=m0*a.x+m1*a.y+m2*a.z+m3*a.w;}':''));if(u){q.uniforms.mie=u.mie;q.uniforms.mik=u.mik;q.vertexShader='attribute vec3 m0,m1,m2,m3;uniform vec4 mie,mik;\n'+q.vertexShader}
  q.fragmentShader='varying vec3 vT,vS;\nfloat h1(float p){return fract(sin(p*91.7)*4375.85);}\n'+q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float hb=(vS.x*.5+.5)*5.,hi=floor(hb),hz=h1(hi+vS.z*57.),ende=.62+.38*hz,dk=1.-abs(fract(hb)-.5)*2.,wf=fwidth(hb);
  // aus der Nähe einzelne Haare, weiter weg nur noch die gemittelte Deckung
  float duenn=1.-smoothstep(.35,1.,vS.y/ende);diffuseColor.a=mix(smoothstep(0.,.30+wf,dk-(1.-duenn)*.8),duenn*.8,smoothstep(.5,1.4,wf))*step(vS.y,ende);if(diffuseColor.a<.04)discard;
  diffuseColor.rgb*=(.34+.86*smoothstep(0.,.75,vS.y))*(.72+.55*hz)*(.85+.3*vS.z);`)
  .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
  .replace('#include <opaque_fragment>',`{vec3 t=normalize(vT),V=normalize(vViewPosition);float hell=clamp(dot(reflectedLight.directDiffuse,vec3(.4))/max(dot(diffuseColor.rgb,vec3(.4)),.02),0.,1.);
   vec3 H=normalize(directionalLights[0].direction+V);float a=dot(t,H)+(h1(floor((vS.x*.5+.5)*5.)+vS.z*31.)-.5)*.12,s=sqrt(max(0.,1.-a*a));outgoingLight+=hell*directionalLights[0].color*(pow(s,110.)*.030*vec3(1.)+pow(s,26.)*.10*diffuseColor.rgb)*smoothstep(.1,.5,vS.y);}
  #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'haar'+!!u;return m}

/* Trikot als Zeichnung: linke Hälfte Vorderseite, rechte Hälfte Rückseite */
function shirt(k,num,back){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),A=k.A,J=k.J;x.fillStyle=J;x.fillRect(0,0,1024,512);
 for(const o of[0,512]){x.save();x.beginPath();x.rect(o,0,512,512);x.clip();x.translate(o,0);x.fillStyle=A;const p=k.m;
  if(p=='keil'&&!o){x.beginPath();x.moveTo(60,232);x.lineTo(256,322);x.lineTo(452,232);x.lineTo(452,268);x.lineTo(256,358);x.lineTo(60,268);x.fill()}
  if(p=='verlauf'){const g=x.createLinearGradient(0,240,0,512);g.addColorStop(0,J);g.addColorStop(1,A);x.fillStyle=g;x.fillRect(0,240,512,272)}
  if(p=='ringe')for(const y of[190,232,274]){x.globalAlpha=1-(y-190)/130;x.fillRect(0,y,512,20)}
  if(p=='zacken'){x.lineWidth=22;x.strokeStyle=A;x.beginPath();for(let i=0;i<=16;i++)x.lineTo(i*32,235+(i%2)*46);x.stroke()}
  if(p=='karo'){x.globalAlpha=.5;for(let i=0;i<16;i++)for(let j=0;j<16;j++)if((i+j)%2)x.fillRect(i*32,j*32,32,32)}
  if(p=='seite'){x.fillRect(120,120,44,392);x.fillRect(348,120,44,392)}
  if(p=='punkte')for(let j=0;j<9;j++)for(let i=0;i<20;i++){x.beginPath();x.arc(i*28+(j%2)*14,506-j*27,11-j*1.15,0,7);x.fill()}
  x.restore()}
 const lum=C(J),L=.3*lum.r+.6*lum.g+.1*lum.b,ink=k.nr||(L>.3?'#141a2a':'#ffffff');
 if(num){x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.strokeStyle=J;x.fillStyle=ink;const t=(s,a,b,z,w)=>{x.font=`700 ${z}px "Barlow Condensed",Arial Narrow,sans-serif`;x.lineWidth=w;x.strokeText(s,a,b);x.fillText(s,a,b)};t(num,512+256,238,190,18);t(back,512+256,116,38,8);t(num,256,196,64,8)}
 // Zeichen auf der Brust: ein kleiner Bogenpass
 x.strokeStyle=ink;x.lineWidth=6;x.beginPath();x.arc(322,140,15,PI*1.05,PI*1.95);x.stroke();x.beginPath();x.fillStyle=ink;x.arc(340,142,6,0,7);x.fill();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const SKIN=['#efc3a4','#dda681','#c08a62','#a8764f','#8d6044'],HAIR=['#2a1b14','#15110f','#6b4226','#a67c48','#8a4526','#3a2a22'];
// Spieler je Mannschaft und Rückennummern der Startelf
export const M=8,NR=[1,2,3,7,11,9,4,10];
export const NAMES=['HAAKE','TILL','BOLTE','RUNGE','PFEIL','KNAUF','MOOS','ZANDER','KNOLLE','LERCHE','STICH','FUCHS',
 // Einwechselspieler
 'KRANZ','DORN','SPECHT','HOLM','WIESEL','RABE','TANNER','QUAST','BIRKE','LOHSE','PFLUG','HECHT','DACHS','AMSEL','KIESEL','HALM','STEIG','FELD','GRABE','LINSE','MARDER','NAGEL','ZOBEL','RISPE',
 'BORKE','TREMEL','SANDER','KIRSCH','LUX','MOHN','PANKE','REUSE','SCHILF','TORF','ULME','VOGT','WANNE','ZIRBE','BUCHE','DILL','ESPE','FARN','GINSTER','HAGEN','IHLE','JOST','KORN','LINDE','MALVE','NUSS','OLM','PLATT'];

// Jede Mannschaft hat ihre eigenen acht Namen, Einwechselspieler bekommen weitere
export const nameNr=(tm,n,er=0)=>(tm*M+n+er*27)%64;
// Hautton und Gesicht passen zusammen, der Rest ist Zufall
const KOPF=[[0,1,2,3],[1,0,3,7,2],[3,4,7,2],[4,5,6],[5,6,4]],kopfOf=(skin,s,n)=>{const l=KOPF[SKIN.indexOf(skin)];return l[(s*5+(s/4|0))%l.length]%n};
const SCHATTEN=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
export class Figur{
 constructor(body,o){this.b=body;const s0=o.seed,g=this.geo=body.geo(o.keeper,kopfOf(SKIN[(s0*7+(s0>7?2:0))%5],s0,body.gesichter));this.col=new T.BufferAttribute(new Float32Array(body.n*3),3);g.setAttribute('color',this.col);const kit=new Float32Array(body.n);for(let i=0;i<body.n;i++)kit[i]=body.RA[i*2];g.setAttribute('reg',new T.BufferAttribute(kit,1));
  this.u={kitMap:{value:null},go:{value:0},ti:{value:0},nass:{value:0},sch:{value:0},haar:{value:new T.Color},iris:{value:new T.Color},maske:{value:body.maske},bart:{value:0},som:{value:0},mal:{value:new T.Vector4},blick:{value:new T.Vector2},mie:{value:new T.Vector4},mik:{value:body.mk},schw:{value:0},dreck:{value:0}};const fein=body.n>6000;const m=this.mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,envMapIntensity:1.35});m.alphaToCoverage=fein;m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.u);s.vertexShader='attribute float reg;attribute vec2 kuv;attribute vec4 mi0,mi1,mi2,mi3;uniform vec4 mie,mik;varying float vI;varying vec2 vK;uniform float go,ti;varying float vR;varying vec3 vB;varying float vBn;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vI=mi0.w;{vec4 a=mie*mik;transformed+=mi0.xyz*a.x+mi1.xyz*a.y+mi2.xyz*a.z+mi3.xyz*a.w;}vR=reg;vK=kuv;vB=position;vBn=normal.z;
   // Das Trikot hängt locker über der Hose, der Hosenbund liegt darunter
   if(reg>.5&&reg<1.5&&abs(position.x)<.225){float k=1.-smoothstep(.97,1.30,position.y);transformed.x*=1.+.15*k;transformed.z*=1.+.07*k;transformed.y-=.032*k*k;}
   else if(reg>1.5&&reg<2.5){float k=smoothstep(.895,.965,position.y);transformed.xz*=1.-.30*k;}
   // Stoff flattert am Saum und an den Ärmeln, je schneller, desto mehr
   if(reg>.5&&reg<2.5){float h=reg<1.5?max(1.-smoothstep(.90,1.12,position.y),smoothstep(.22,.36,abs(position.x))*.7):1.-smoothstep(.65,.82,position.y);transformed+=normal*h*go*(.011*sin(ti*19.+position.y*31.+position.x*23.)+.007*sin(ti*31.-position.x*47.+position.z*20.));transformed.z-=h*go*.016;}`);
   s.fragmentShader=`uniform sampler2D kitMap;uniform float go,ti,nass,sch;uniform vec3 haar,iris;uniform sampler2D maske;uniform float bart,schw,som,dreck;uniform vec4 mal,mie;uniform vec2 blick;varying float vI;varying vec2 vK;float gR;vec3 rp;varying float vR;varying vec3 vB;varying float vBn;
   float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
   float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
   vec3 stoff(vec3 N,vec3 P,float h){vec3 X=dFdx(P),Y=dFdy(P),A=cross(Y,N),B=cross(N,X);float d=dot(X,A);vec3 g=sign(d)*(dFdx(h)*A+dFdy(h)*B);return normalize(abs(d)*N-g);}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(vR>.5&&vR<1.5){vec2 k=vec2(clamp(vB.x/.92+.5,.004,.996),clamp((vB.y-.88)/.64,.004,.996));vec4 a=texture2D(kitMap,vec2(k.x*.5,k.y)),b=texture2D(kitMap,vec2(1.-k.x*.5,k.y));diffuseColor.rgb*=mix(b,a,smoothstep(-.08,.08,vBn)).rgb;}
   // Falten im Stoff, Schatten unter den Armen und unter dem Trikotsaum: auch aus der Ferne zu sehen
   if(vR>.5&&vR<2.5){float ax=abs(vB.x),tief=1.-smoothstep(1.00,1.32,vB.y),se=vBn>0.?0.:4.;
    // gezogene Falten: lang in einer Richtung, schmal in der anderen, vom Bund schräg nach oben und von der Achsel zur Brust
    float f1=n3(vec3((vB.y+ax*.55)*15.-ti*.5*go,(vB.x-vB.y*.4)*3.2+se,vB.z*3.)),f2=n3(vec3((vB.y-vB.x*.8)*21.+7.,(vB.x+vB.y)*3.5+se,vB.z*4.+ti*.4*go)),f3=n3(vec3(vB.x*26.,vB.y*4.+se,vB.z*20.));
    float fa=vR<1.5?(.25+.75*tief)*(smoothstep(.50,.80,f1)*.62+smoothstep(.52,.82,f2)*.5):smoothstep(.50,.80,f3)*.7+smoothstep(.55,.85,f2)*.3;
    diffuseColor.rgb*=1.04-.40*fa;
    if(vR<1.5)diffuseColor.rgb*=1.-.30*smoothstep(.11,.17,abs(vB.x))*(1.-smoothstep(.20,.24,abs(vB.x)))*smoothstep(1.02,1.22,vB.y)*(1.-smoothstep(1.30,1.40,vB.y));else diffuseColor.rgb*=1.-.45*smoothstep(.80,.885,vB.y);}
   // Beine und Arme: Kniekehle, Kniescheibe und Ellbogen heben sich leicht ab
   if(vR<.5&&vB.y<1.45){float kn=exp(-pow((vB.y-.50)*17.,2.))*step(vB.y,.8);diffuseColor.rgb*=1.-kn*(vBn<0.?vec3(.20,.24,.26):vec3(.02,.10,.12));diffuseColor.rgb*=.93+.14*n3(vB*vec3(26.,14.,26.));}${fein?'':`
   // Kleines Modell: Haut und Hosenbund, die unter dem Stoff liegen, nicht durchstechen lassen
   if(vR<.5&&vB.y>.09&&vB.y<.405&&abs(vB.x)<.3||vR>1.5&&vR<2.5&&vB.y>.925)discard;`}
   // Gesicht: Farbmasken für Haaransatz, Brauen, Lippen und Bart, dazu Durchblutung und feine Unregelmäßigkeit
   rp=vec3(vB.x+.6*vB.y,vB.y-.6*vB.x+.4*vB.z,vB.z-.4*vB.y);gR=.5;if(vR<.5&&vB.y>1.47){vec3 mk=texture2D(maske,vK).rgb,b=diffuseColor.rgb;float x=abs(vB.x),hell=smoothstep(.05,.55,b.g);
    float rot=exp(-dot(vec2(x-.040,vB.y-1.628)*vec2(52.,60.),vec2(x-.040,vB.y-1.628)*vec2(52.,60.)))*smoothstep(.03,.06,vB.z)*.55+exp(-dot(vec3(vB.x,vB.y-1.630,vB.z-.118)*62.,vec3(vB.x,vB.y-1.630,vB.z-.118)*62.))*.6+smoothstep(.074,.084,x)*.6;
    b*=mix(vec3(1.),vec3(1.04,.76,.72),rot*(.40+.75*hell));b*=.95+.10*n3(vB*70.)+.05*n3(vB*260.)-.025;
    // Hautzonen: Stirn gelblicher, um die Augen dünner und bläulicher, dazu Flecken und Poren statt einer glatten Fläche
    float fl=n3(vB*38.+7.),po=n3(rp*760.)*.6+n3(rp.yzx*1500.)*.4,ds=1.-smoothstep(.25,.9,fwidth(vB.y)*760.),au=exp(-dot(vec2(x-.030,vB.y-1.6515)*vec2(58.,110.),vec2(x-.030,vB.y-1.6515)*vec2(58.,110.)))*step(.03,vB.z);
    b*=mix(vec3(1.),vec3(1.02,1.,.90),smoothstep(1.69,1.715,vB.y)*.6);b*=mix(vec3(1.),vec3(1.03,.90,.87),smoothstep(.45,.8,fl)*.75);b*=mix(vec3(1.),vec3(.86,.78,.82),au*.75);b*=1.-.16*ds*smoothstep(.50,.22,po)*smoothstep(.0,.05,vB.z);
    vec3 lp=mix(vec3(.86,.62,.60),vec3(.93,.62,.60),hell);b=mix(b,b*lp*(.90+.2*n3(vB*vec3(900.,120.,200.))),mk.g*.85);
    float st=mk.b*bart;b=mix(b,mix(b*.55,haar*.55,.55),min(st,.86));
    vec3 dkl=mix(haar*.62,vec3(.16,.095,.05),smoothstep(.12,.45,haar.g));b=mix(b,dkl,mk.r*.86);
    // Sommersprossen und kleine Male, je Person verschieden
    b*=1.-som*vec3(.20,.34,.40)*smoothstep(.60,.70,n3(rp*330.)*.62+n3(rp.zxy*560.+3.)*.38)*smoothstep(.055,.085,vB.z)*smoothstep(1.592,1.612,vB.y)*smoothstep(1.685,1.65,vB.y)*hell;b*=1.-.55*mal.w*smoothstep(.0026,.0014,distance(vB.xy,mal.xy))*step(.03,vB.z);// Mundhöhle; durch den offenen Mund sieht man auch auf das Halsrohr dahinter
    b=mix(b,vec3(.085,.016,.014),max(smoothstep(.25,.75,vI),step(.015,vB.z)*step(vB.z,.052)*step(x,.026)*step(1.568,vB.y)*step(vB.y,1.6)));float mh=smoothstep(.25,.75,vI);
    // Schweiß: feuchte Haut, einzelne Perlen auf Stirn und Schläfen
    b=mix(b,b*vec3(1.02,.88,.85),schw*.55);diffuseColor.rgb=b;gR=mix(.56,.58,mk.g)-.17*schw-.08*exp(-x*x*900.)*smoothstep(.06,.08,vB.z)+.2*max(mk.r,st);gR=mix(gR,1.,mh);}
   // Auge: Lederhaut, Iris mit dunklem Rand und Fasern, Pupille, Schatten des Oberlids
   if(vR>5.5&&vR<6.5){vec2 e0=vK*2.-1.,e=e0-blick;float r=length(e),w=atan(e.y,e.x),fa=.80+.35*n3(vec3(cos(w)*9.,sin(w)*9.,r*7.));vec3 c=vec3(.60,.555,.515)*(1.-.30*smoothstep(.45,.95,r));c=mix(c,vec3(.55,.30,.26),.22*smoothstep(.55,.9,abs(e0.x)));
    vec3 ir=iris*fa*mix(1.5,.75,smoothstep(.16,.40,r));ir=mix(ir,iris*.18,smoothstep(.345,.415,r));c=mix(c,ir,smoothstep(.435,.405,r));c=mix(c,vec3(.006),smoothstep(.175,.150,r));
    diffuseColor.rgb=c*(1.-.62*smoothstep(-.02,.42,e0.y))*(1.-.2*smoothstep(.2,.45,-e0.y));}
   // Wimpern: einzelne Härchen, unten kürzer und lichter; Zähne nur bei offenem Mund
   if(vR>7.5){float ob=step(.5,vK.y),v=(vK.y-.5*ob)*2.,u=vK.x*mix(20.,30.,ob),w=u+v*(vK.x-.35)*3.,k=abs(fract(w)-.5)*2.,wf=fwidth(w),ln=.65+.35*h3(vec3(floor(w),ob,3.));diffuseColor.rgb=vec3(.012,.008,.006);diffuseColor.a=max(mix(smoothstep(0.,.25+wf,(1.-v/ln)*.75-k*.62),.42*(1.-v),smoothstep(.6,1.5,wf))*mix(.22,1.,ob),smoothstep(.16,.04,v)*mix(.22,.9,ob));if(diffuseColor.a<${fein?".05":".5"})discard;}
   else if(vR>6.5&&mie.y<.18)discard;
   // Schmutz nach Grätschen und Stürzen: Hose, Knie, Stutzen, unterer Teil des Trikots
   if(dreck>.01&&vR<3.5&&vB.y<1.36){float w=vR<.5?.75*step(vB.y,.95):vR<1.5?smoothstep(1.36,.98,vB.y):1.,n=n3(vB*9.+3.)*.5+n3(vB*23.)*.3+n3(vB*70.)*.2;w*=smoothstep(.80-dreck*.42,1.12-dreck*.30,n);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.150,.115,.060),vec3(.120,.130,.050),smoothstep(.4,.7,n3(vB*6.))),w*.85);}
   if(vR>6.5&&vR<7.5)diffuseColor.rgb*=vec3(.95,.90,.80)*(.35+.65*smoothstep(.068,.084,vB.z));
   // ohne Schuh: helle Socke mit Loch am großen Zeh
   if(sch>.5&&vR>3.5&&vR<4.5&&vB.x<0.)diffuseColor.rgb=vB.z>.115?vec3(.72,.42,.30):vec3(.86,.84,.78);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vR<.5?gR-.12*nass:vR<3.5?.80-.3*nass:vR<4.5?.30:vR<5.5?.65:.22;')
   .replace('#include <normal_fragment_maps>',fein?`{float h=0.;if(vR>.5&&vR<2.5){vec3 q=vec3(vB.x*9.+vB.y*6.+vB.z*3.,vB.y*8.-vB.x*7.-ti*1.1*go,vB.z*9.+vB.x*4.-vB.y*3.);float n1=n3(q)*2.-1.,n2=n3(q.zxy*1.9+5.)*2.-1.;h=sqrt(n1*n1+.05)*-.0046+sqrt(n2*n2+.06)*-.0018;float w=fwidth(vB.y)*420.;h+=.00035*sin(vB.y*1250.)*(1.-smoothstep(.5,1.6,w*3.));h*=10.;}
     else if(vR>2.5&&vR<3.5)h=.0045*sin(vB.x*420.)*(1.-smoothstep(.5,1.4,fwidth(vB.x)*420.));else if(vR<.5)h=n3(vB*55.)*.003+(vB.y>1.5?(n3(rp*620.)*.0008+n3(rp.zxy*1250.)*.0009)*smoothstep(1.495,1.535,vB.y)*(1.-smoothstep(.3,1.,fwidth(vB.y)*900.))+n3(vB*160.)*.0010+texture2D(maske,vK).g*n3(vB*vec3(1100.,160.,300.))*.0016+texture2D(maske,vK).r*n3(vB*vec3(900.,160.,900.))*.002+schw*.0011*smoothstep(.62,.84,n3(vB*190.)*.6+n3(vB*330.)*.4)*smoothstep(1.60,1.67,vB.y):0.);normal=stoff(normal,-vViewPosition,h);}`:'')
   .replace('#include <opaque_fragment>',`float rn=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);if(vR>7.5)outgoingLight=diffuseColor.rgb;else if(vR>5.5&&vR<6.5){outgoingLight=min(outgoingLight,diffuseColor.rgb*1.05+.012)+vec3(.5)*smoothstep(.062,.035,length(vK*2.-1.-blick*.5-vec2(.10,.10)));}else if(vR<.5){outgoingLight+=diffuseColor.rgb*(vec3(.13,.06,.045)*(.3+rn)+.085);
   // Licht dringt in die Haut ein: rötlicher, weicher Übergang zwischen Licht und Schatten
   float nl=dot(normal,directionalLights[0].direction);outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(.030,.009,.005)*exp(-pow((nl-.02)*4.2,2.));}else if(vR<3.5)outgoingLight+=diffuseColor.rgb*rn*.22;
   #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'figur'+fein;
  const bones=body.knochen.map(()=>new T.Bone);body.eltern.forEach((p,i)=>{const G=body.gelenk[i],P=p<0?[0,0,0]:body.gelenk[p];bones[i].position.set(G[0]-P[0],G[1]-P[1],G[2]-P[2]);if(p>=0)bones[p].add(bones[i])});
  this.root=new T.Group;this.tilt=new T.Group;this.inner=new T.Group;this.root.add(this.tilt);this.tilt.add(this.inner);this.tilt.position.y=.95;this.inner.position.y=-.95;
  const mesh=this.mesh=new T.SkinnedMesh(g,m);bones[0].updateMatrixWorld(true);const sk=new T.Skeleton(bones);mesh.add(bones[0]);this.inner.add(mesh);mesh.bind(sk,new T.Matrix4);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;this.bones=bones;
  // Den Schatten wirft das kleine Modell am selben Skelett, das spart in jedem Bild viel Arbeit
  if(body.schatten){const k=new T.SkinnedMesh(body.schatten.sg??=body.schatten.geo(false),SCHATTEN);k.bind(sk,new T.Matrix4);k.castShadow=true;k.frustumCulled=false;this.inner.add(k);mesh.castShadow=false}
  const s=o.seed,h=o.hair??[0,1,3,2,0,4,1,0,2,3,1,0,0,4,1,3][s%16];this.skin=SKIN[(s*7+(s>7?2:0))%5];this.hairMat=new T.MeshStandardMaterial({color:HAIR[SKIN.indexOf(this.skin)>2?s%2:(s*5+1)%6],roughness:.78});this.u.haar.value=this.hairMat.color;this.seed=s;this.gesicht();const strich=this.hairMat;strich.onBeforeCompile=q=>{q.vertexShader='attribute float dicke;varying float vD;varying vec3 vH;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position;vD=dicke*.02;');
   // Strähnen vom Wirbel aus: feine Helligkeitsstreifen, die in der Ferne verschwinden
   // am Ansatz lösen sie sich in einzelne Haare auf
   q.fragmentShader='varying float vD;varying vec3 vH;\nfloat h2(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n'+q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float w=atan(vH.x,vH.z+.03),nah=1.-smoothstep(.4,1.6,fwidth(w)*70.),q0=n2(vec2(w*70.+n2(vH.yz*60.)*3.,vH.y*42.)),q1=n2(vec2(w*170.+n2(vH.yz*90.)*2.,vH.y*70.));
   if(vD<.0012+.0045*mix(.5,q1,nah))discard;diffuseColor.rgb*=mix(1.,.45+.75*q0+.45*q1,nah)*mix(.6,1.,smoothstep(.001,.009,vD));`)};const hr=new T.Mesh(body.hair[h],this.hairMat);hr.castShadow=true;bones[4].add(hr);if(fein){const f=this.fell=new T.Mesh(fell(body,h),fellStoff(h));f.material.color=this.hairMat.color;f.receiveShadow=true;f.visible=false;bones[4].add(f);this.haarig()}
  this.size=(.965+((s*37)%11)/11*.08)*(body.w?.945:1);this.statur();
  this.keeper=o.keeper;this.seed=s;this.cur=new Float32Array(51);this.tar=new Float32Array(51);this.X=new Float32Array(4);this.x=new Float32Array(4);this.ph=s;this.yaw=0;this.kick=0;this.wurf=0;this.abw=0;this.elb=[0,0]}
 // Vollbart nur bei einigen und nur in Nahaufnahmen; er hängt am Haarnetz und wird mit ihm gezeigt
 haarig(){if(!this.fell)return;const an=!this.b.w&&[1,4].includes(this.seed%7);if(an){const g=bart(this.b,kopfOf(this.skin,this.seed,this.b.gesichter));if(this.bartNetz)this.bartNetz.geometry=g;else{const m=fellStoff(0,this.u);m.color=this.hairMat.color;this.bartNetz=new T.Mesh(g,m);this.bartNetz.receiveShadow=true;this.fell.add(this.bartNetz)}}if(this.bartNetz)this.bartNetz.visible=an}
 // Statur: schmal bis kräftig, der Kopf bleibt dabei gleich groß
 statur(){const b=this.breit=.955+((this.seed*23)%13)/12*.095,z=10*this.size;this.root.scale.set(z*b,z,z*b);this.bones[4].scale.set(1/b,1,1/b)}
 // Einwechslung: andere Person im selben Trikot
 neu(seed){const s=this.seed=seed;this.skin=SKIN[(s*3+1)%5];this.hairMat.color.set(HAIR[SKIN.indexOf(this.skin)>2?s%2:(s*5+1)%6]);this.gesicht();const[p,n]=this.b.form(kopfOf(this.skin,s,this.b.gesichter));this.geo.setAttribute('position',p);this.geo.setAttribute('normal',n);this.stun0=0;this.statur();this.haarig()}
 gesicht(){const s=this.seed;this.u.som.value=[0,0,.9,0,.45,0][(s*5+2)%6];this.u.mal.value.set((s%2?1:-1)*(.024+(s*7%5)*.006),1.585+(s*3%7)*.009,0,s%3?1:0);this.u.bart.value=this.b.w?0:[.16,.85,.22,.34,.95,.12,.45][s%7];this.u.iris.value.set(SKIN.indexOf(this.skin)>1?['#3a2113','#2b180e'][s%2]:['#5d3d22','#54728c','#5f6d4a','#46301d','#6b8296'][s%5])}
 dress(k,num,nm=this.seed%64){this.u.kitMap.value?.dispose();this.u.kitMap.value=shirt(k,num,num?NAMES[nm]:'');const R=[C(this.skin),C('#fff'),C(k.P),C(k.C),C(k.B||['#f1f3f5','#17191f','#dcf23c','#f1f3f5','#ff5030','#17191f','#23b0e0','#f1f3f5','#17191f','#e9c23a','#ff5fa2'][(this.seed*7)%11]),C(k.H||'#ff5a40'),C('#f3f1ec'),C('#d9d3c4'),this.hairMat.color],J=C(k.J),J2=C(k.J).multiplyScalar(.72),{RA,P,n}=this.b,c=this.col;
  for(let i=0;i<n;i++){const r=RA[i*2],a=RA[i*2+1]/255,y=P[i*3+1],long=r==0&&(this.keeper||this.seed%7==5&&y>1.075)&&y>.8&&y<1.42&&abs(P[i*3])>.17,q=long?this.keeper?J:J2:R[r],s=r==4&&y<.018?.25:r==3&&y>.392?.8:1,d=a*s;let R0=q.r*d,G0=q.g*(r==0?a**1.25:d),B0=q.b*(r==0?a**1.35:d);
   c.setXYZ(i,R0,G0,B0)}c.needsUpdate=true}
 // Hilfen: Gliedmaßen in verständlichen Winkeln setzen
 leg(l,fwd,knee,out=0,foot=0){const i=(l?8:14)*3,t=this.tar;t[i]=-fwd;t[i+1]=0;t[i+2]=l?out:-out;t[i+3]=knee;t[i+6]=foot}
 arm(l,fwd,out,elb,twist=0){const i=(l?5:11)*3,t=this.tar;t[i]=-fwd;t[i+1]=twist;t[i+2]=l?out-.7:.7-out;t[i+3]=elb}
 set(i,x,y=0,z=0){const t=this.tar;t[i*3]=x;t[i*3+1]=y;t[i*3+2]=z}
 /* s: Zustand der Figur in diesem Bild; dt in Sekunden */
 pose(s,dt){
  // Drehung mit Trägheit: erst Blick und Schultern, dann der Körper
  let dreh=s.yaw-this.yaw;dreh=atan2(sin(dreh),cos(dreh));
  const t=this.tar,X=this.X;t.fill(0);X.fill(0); // X: Hüfthöhe, Neigung vor, Neigung seitlich, Sprunghöhe (m)
  const v=s.v,A=clamp(v/5.6,0,1),W=s.t+this.seed*1.7;let rate=16,hard=false;
  const vor=s.vor??1,quer=s.quer||0,dw=v<1.2?min(1,abs(this.w||0)/3):0;this.ph+=dt*2*PI*(v/(1.25+.27*v)*(vor<-.3?-1:1)+dw*1.5);const f=this.ph,sf=sin(f),cf=cos(f);
  // Schräglage in der Kurve, Vorlage beim Antritt, Rücklage beim Bremsen
  const acc=clamp((v-(this.v0??v))/dt,-22,22);this.v0=v;this.ac=(this.ac||0)+(acc-(this.ac||0))*min(1,dt*7);this.lean=(this.lean||0)+(clamp((this.yr||0)*v*.022,-.42,.42)-(this.lean||0))*min(1,dt*8);
  // Laufen: Knie zieht gebeugt nach vorn, Bein streckt sich zum Aufsetzen, drückt hinten lang ab; Ferse schwingt hoch
  const g=min(1,A*4),R=A*A*(3-2*A),L=(l,k,c,p)=>this.leg(l,(k*(.24+.56*A)*abs(vor)+.17*A)*g+.05*A*max(0,k),.10+.16*A+(1.55-.8*abs(quer))*(.45*A+.55*R)*Math.pow(max(0,c),1.3)+.22*A*max(0,p)*max(0,p)+dw*.55*max(0,c)*(1-A),.035+.05*abs(quer)+(l?1:-1)*quer*k*.42*min(1,A*2.2),-.16*A*max(0,k)+.50*A*max(0,-k)*(c<0?1:.6));
  L(true,sf,cos(f-.30),cos(f+PI));L(false,-sf,-cos(f-.30),cos(f));
  // Arme: Ellbogen gebeugt, hinten weit hoch, vorn vor die Brust; jeder Spieler schwingt etwas anders
  const aw=min(1,A*3),ar=.9+.2*((this.seed*7)%5)/4,sw=(l,k)=>this.arm(l,((k>0?.62:.95)*k*(.30+.70*A)*ar-.10*A)*aw+.06*(1-aw),.10+.10*A-.10*A*max(0,k),.30+1.22*A+.38*A*k,.25*A*max(0,k)*(l?-1:1));sw(true,-sf);sw(false,sf);
  X[1]=.03+.17*A*vor+this.ac*.018;X[2]=this.lean;X[0]=-.015-.045*A+.022*(1-R)*g*abs(cf);this.set(0,.03*A,.15*sf*A,.05*cf*A);this.set(1,.03,-.12*sf*A,-.04*cf*A);this.set(2,.03+sin(W*1.7)*.018*(1+(this.puste||0)*2.2),-.22*sf*A,0);this.set(4,-.17*A+.02,.17*sf*A,0);
  if(v<.5){// Stehen: Gewicht auf einem Bein, ab und zu Seitenwechsel; jeder hat seine Haltung
   const h=(this.seed*5+2)%7,q=W*(.13+.02*h)%2,u=clamp((q<1?q:2-q)*7-3,0,1),b=ease(u)*2-1,k=.055*b,l=b>0,m=abs(b);
   this.set(0,0,.10*b,k);this.set(1,0,-.05*b,-k*1.1);this.set(2,.05+sin(W*1.7)*.018*(1+(this.puste||0)*3),-.06*b,-k*.4);
   this.leg(true,.07+(l?0:.16*m),.10+(l?0:.30*m),.10-k+(l?0:.05*m));this.leg(false,.07+(l?.16*m:0),.10+(l?.30*m:0),.10+k+(l?.05*m:0));t[25]=.24;t[43]=-.24;X[0]=-.015;
   this.arm(true,.10+.03*sin(W*1.1),.10,.36);this.arm(false,.06-.03*sin(W*1.3),.10,.42);this.set(4,.03+.05*sin(W*.43),.30*sin(W*.31)*sin(W*.17+h),.03*b);
   if(s.wait){if(h==1||h==4){this.arm(true,-.50,.62,1.70,-1.3);this.arm(false,-.50,.62,1.70,1.3)}
    else if(h==2){this.arm(true,-.35,.75,1.75,-1.5);this.arm(false,-.30,.75,1.70,1.5)}
    else if(h==5&&(W*.11)%1<.45){/* lockert die Beine */const w=sin(W*9);X[3]=.035*abs(w);this.leg(true,.12+.10*max(0,w),.25+.45*max(0,w),.09);this.leg(false,.12+.10*max(0,-w),.25+.45*max(0,-w),.09);this.arm(true,.1,.18+.1*abs(w),.5);this.arm(false,.1,.18+.1*abs(w),.5)}
    else if(h==6&&(this.puste||0)>.35){/* Hände auf den Knien, holt Luft */X[0]=-.10;X[1]=.62;this.leg(true,.72,.62,.12);this.leg(false,.72,.62,.12);this.arm(true,.42,.06,.30);this.arm(false,.42,.06,.30);this.set(4,-.42)}}}
  // Seitwärts und rückwärts: tiefer Schwerpunkt, Arme offen
  if(vor<.8&&v>.4){const k=min(1,(1-vor)*1.2);X[0]-=.06*k;X[1]+=.10*k;this.arm(true,.25-sf*.2,.55*k+.15,.75);this.arm(false,.25+sf*.2,.55*k+.15,.75)}
  // Richtungswechsel: Blick und Schultern voraus, bei scharfer Wende tief in die Knie und mit dem äußeren Bein abstützen
  {const a=clamp(dreh,-1.3,1.3);this.set(4,t[12],a*.55,0);this.set(2,t[6],t[7]+a*.32,0);const h=clamp((abs(dreh)-.7)/1.1,0,1)*min(1,v/2.2);if(h>.02&&!s.stun){const l=dreh<0;X[0]-=.11*h;X[2]-=Math.sign(dreh)*.17*h;X[1]-=.08*h;const i=(l?8:14)*3;t[i+2]+=(l?1:-1)*.34*h;t[i+3]+=.25*h;this.arm(l,-.1,.45+.65*h,.5);this.arm(!l,.2,.3+.3*h,.9)}}
  if(this.keeper&&!s.hold&&!s.stolz&&v<3){const b=abs(sin(W*3.4));this.leg(true,.5,.85,.24);this.leg(false,.5,.85,.24);X[0]=-.10+.02*b;X[1]=.3;this.arm(true,.55,.5,.75);this.arm(false,.55,.5,.75);this.set(4,-.25)}
  if(s.hold){this.arm(true,.75,.1,1.35,-.35);this.arm(false,.75,.1,1.35,.35)}
  if(s.charge>0){const c=s.charge;this.leg(false,-.35-.75*c,.7+.8*c,.12);this.arm(true,.5*c,.6+.8*c,.3);this.arm(false,-.6*c,.4,.4);this.set(2,.05,.35*c,0);X[1]+=.08}
  if(this.kick>0){this.kick-=dt*2.9;const u=1-max(0,this.kick),k=sin(min(1,u*1.25)*PI)*(.5+.55*(this.kraft??1));rate=30;this.leg(false,1.35*k+.1,.15*(1-k)+.12,-.06,-.35*k);this.leg(true,-.18*k,.3,.05);this.arm(true,.7*k,.55+.65*k,.35);this.arm(false,-.7*k,.45,.5);this.set(2,.12*k,-.45*k,0);X[1]=.02-.10*k;X[3]=.03*k}
  // Ballannahme: 0 Innenseite, 1 Oberschenkel, 2 Brust; nimm = der Ball kommt, ann = er ist da und wird gedämpft
  if(s.nimm>0||s.ann!=null){const h=s.ann!=null?1-ease(s.ann):ease(s.nimm),z=s.ann!=null?s.ann:0,a=s.nart;rate=26;this.set(4,.22*h);
   if(a==2){X[1]-=(.34-.30*z)*h;X[0]-=.07*h;this.arm(true,-.35*h,.95*h+.2,.7);this.arm(false,-.35*h,.95*h+.2,.7);this.set(2,(-.22+.42*z)*h);this.leg(true,.3*h,.45*h+.12,.12);this.leg(false,-.1*h,.35*h+.12,.12);this.set(4,.35*h)}
   else if(a==1){this.leg(false,(1.15-.75*z)*h,1.25*h+.12,.08);this.arm(true,.35*h,.85*h,.5);this.arm(false,-.3*h,.75*h,.5);X[1]-=.05*h}
   else{this.leg(false,(.52-.75*z)*h,.32*h+.12,.20*h,-.12*h);t[43]=-.75*h;this.leg(true,.12,.34*h+.12,.06);X[0]-=.05*h;this.arm(true,.3*h,.7*h+.15,.5);this.arm(false,-.25*h,.6*h+.15,.5)}}
  // Mauer: Beine geschlossen, Hände schützend vor dem Körper; hoch = Sprung beim Schuss
  if(s.mauer&&!(s.stun>0)){rate=14;X[0]=-.03;X[1]=.07;this.leg(true,.05,.14,.02);this.leg(false,.05,.14,.02);this.arm(true,.42,-.10,.62,-.55);this.arm(false,.42,-.10,.62,.55);this.set(2,.06);this.set(4,-.02,s.look||0,0)}
  if(this.hoch!=null){this.hoch+=dt*1.9;const u=clamp(this.hoch,0,1),h=sin(PI*u);if(u>=1)this.hoch=null;if(h>.01){rate=28;X[3]=.42*h;this.leg(true,-.05,.14+.45*h,.02);this.leg(false,-.12,.14+.60*h,.02);this.set(4,-.12*h)}}
  // Hüpfer über die Grätsche
  if(this.hop!=null){this.hop+=dt*2.6;const u=min(1,this.hop),h=sin(PI*u);if(u>=1)this.hop=this.hop>1.8?null:this.hop;if(h>.01){rate=24;X[3]=.34*h;this.leg(true,.95*h,1.35*h,.10);this.leg(false,.35*h,1.55*h,.10);this.arm(true,.3,1.15*h+.15,.5);this.arm(false,.3,1.15*h+.15,.5)}}
  // Super-Dribbling: Übersteiger links und rechts, der Oberkörper täuscht mit
  if(s.dr>0&&!(s.stun>0)){const w=sin(W*15),k=cos(W*15);rate=30;this.leg(true,.25+.45*max(0,w),.35+.7*max(0,w),.05+.38*k*(w>0?1:.3));this.leg(false,.25+.45*max(0,-w),.35+.7*max(0,-w),.05-.38*k*(w<0?1:.3));this.arm(true,.1+.5*w,1.05,.5);this.arm(false,.1-.5*w,1.05,.5);this.set(0,0,.4*w,.10*k);this.set(2,.12,-.55*w,.16*k);X[0]=-.10;X[2]+=.16*k}
  // Hackentrick: Ball mit der Ferse hochlupfen, Körper weit nach vorn; Hackenpass: nur die Ferse schlägt aus
  if(s.hk>0){const u=s.hk,h=sin(PI*min(1,u/.34)),w=sin(PI*clamp((u-.2)/.8,0,1));rate=34;this.leg(false,-.55*h+.35*w,.4+1.75*h*(u<.34?1:.2),.04,.3*h);this.leg(true,.35*h-.1*w,.35+.2*h,.05);this.arm(true,.2-.3*h,1.0*h+.4,.5);this.arm(false,.2-.3*h,1.0*h+.4,.5);X[1]=.16+.42*h;X[3]=.10*w;this.set(4,-.45*w)}
  if(this.hacke>0){this.hacke-=dt*3.6;const h=sin(PI*clamp(1-this.hacke,0,1));rate=34;this.leg(false,-.35*h,.3+1.7*h,.03,.25*h);this.arm(true,.5*h,.6,.6);this.arm(false,-.2*h,.7*h+.3,.6);X[1]+=.12*h;this.set(2,.05,-.35*h,0);this.set(4,0,-.7*h,0)}
  // Schulter an Schulter: hineinlehnen, der Arm zum Gegner hält ihn auf Abstand, der andere balanciert
  if(s.druck){const l=s.druck<0,e=l?1:-1,b=.05*sin(W*17);rate=20;X[2]=-e*(.20+b);X[1]+=.13;X[0]-=.045;this.arm(l,-.25+.25*sf*A,.62,1.35);this.arm(!l,.25-.4*sf*A,1.05,.55);this.set(2,.10,-e*.22,-e*.06);this.set(4,0,e*.12,e*.08)}
  if(s.zupf==1){rate=20;this.arm(false,1.45+.08*sin(W*15),.10,.22);this.arm(true,-.3,.7,.7);X[1]-=.10;this.set(2,-.05,.25,0)}
  if(s.zupf==2){rate=18;X[1]-=.20;this.arm(true,.35,1.35,.45);this.arm(false,.35,1.35,.45);this.set(2,-.14,.12*sin(W*12),0);this.set(4,-.2,-.3,0)}
  // Aufstellung vor dem Spiel: aufrecht, Hände hinter dem Rücken oder an der Seite, einer winkt
  if(s.stolz&&v<.5){X[0]=-.01;X[1]=-.03;this.leg(true,.02,.06,.10);this.leg(false,.02,.06,.10);this.set(2,-.05+.015*sin(W*1.7));if(s.stolz==2){this.arm(false,.35,2.55+.16*sin(W*7),.5+.25*sin(W*7));this.arm(true,0,.16,.25)}else{this.arm(true,0,.16,.22);this.arm(false,0,.16,.22)}}
  if(s.finger){this.arm(false,1.35,.25,1.25);this.arm(true,-.50,.62,1.70,-1.3);this.set(4,-.22,-.25,0)}
  // Einwurf: bücken, Ball mit beiden Händen hinter den Kopf, beim Wurf schwingen Arme und Oberkörper nach vorn
  if(s.ein!=null){rate=13;if(s.ein<.34){this.leg(true,.75,1.15,.12);this.leg(false,.55,1.05,.12);this.arm(true,.95,.08,.1,-.1);this.arm(false,.95,.08,.1,.1);X[0]=-.30;X[1]=.95;this.set(4,.1)}
   else{const c=s.kraft||0;this.leg(true,.22,.25+.2*c,.12);this.leg(false,-.12,.2+.25*c,.12);this.arm(true,2.75+.25*c,.12,1.0+.35*c,-.2);this.arm(false,2.75+.25*c,.12,1.0+.35*c,.2);X[0]=-.03-.05*c;X[1]=-.06-.16*c;this.set(2,-.10-.14*c);this.set(4,.12)}}
  if(this.wurf>0){this.wurf-=dt*2.6;const u=1-max(0,this.wurf),k=min(1,u*3.2);rate=30;this.arm(true,2.7-1.5*k,.12,.8*(1-k)+.08,-.1);this.arm(false,2.7-1.5*k,.12,.8*(1-k)+.08,.1);this.leg(true,.35,.35,.05);this.leg(false,-.45,.35,.05);X[1]=.34*sin(min(1,u*1.4)*PI);this.set(2,.25*k)}
  if(s.want){this.arm(true,.4,.9,.6);this.arm(false,.4,.9,.6)}
  if(s.slide>0){rate=22;X[0]=-.66;X[1]=-1.02;this.leg(false,.52,.05,-.02,.2);this.leg(true,.75,1.75,.25);this.arm(true,-.9,.5,.3);this.arm(false,.4,1.1,.4);this.set(2,.3);this.set(4,.45)}
  else if(s.haufen){/* Jubelhaufen: Absprung, Flug, dann die ausgerechnete Lage aus haufen.js; danach nur noch atmen, strampeln, klopfen */
   const{r,u}=s.haufen,z=HAUFEN[r]||HAUFEN[0],k=ease(clamp(r?(u-.5)/.5:u*1.3,0,1)),d=ease(clamp(u*2.6,0,1)),m=(a,b)=>a+(b-a)*k,w=sin(W*7+r),frei=r>2?.32:.1;rate=24;
   X[0]=m(.95,z[3]*10/this.root.scale.y)-.95+(r?.55+.12*r:.35)*u*(1-u);X[1]=m(.85*d,z[4])+.012*sin(W*2.6);X[2]=z[5]*k;
   this.set(1,z[6]*k,z[7]*k,z[8]*k);this.set(2,m(-.15*d,z[9]),z[10]*k,z[11]*k);this.set(3,z[12]*k);this.set(4,m(-.35*d,z[13]-(r?0:.32)),(r?z[14]:.5)*k+.10*k*sin(W*2.1),0);
   this.leg(true,m(.7-.9*d,z[15]),m(.7,z[16])+frei*k*max(0,w),m(.14,z[17]),m(.4,z[18]));this.leg(false,m(-.1-.2*d,z[19]),m(.5,z[20])+frei*k*max(0,-w),m(.14,z[21]),m(.4,z[22]));
   this.arm(true,m(1.9*d,z[23]),m(.5,z[24]),m(.4,z[25])+.16*k*max(0,w),z[26]*k);
   if(r==5)this.arm(false,m(1.7*d,2.5+.2*w),m(.5,.8),.55+.3*w);else this.arm(false,m(1.7*d,z[27]),m(.5,z[28]),m(.4,z[29])+.16*k*max(0,-w),z[30]*k)}
  else if(s.stun>0&&s.ak==4){/* schwindlig: torkelt mit überkreuzten Beinen */const w=sin(W*7);rate=12;this.leg(true,.35*w,.5+.25*w,-.10+.25*max(0,w));this.leg(false,-.35*w,.5-.25*w,-.10+.25*max(0,-w));this.arm(true,.35*w,1.25+.35*w,.5);this.arm(false,-.35*w,1.25-.35*w,.5);X[0]=-.10;X[1]=.16*cos(W*5);X[2]=.30*w;this.set(2,0,.2*w,-.22*w);this.set(4,.2*sin(W*6),0,.35*cos(W*6))}
  else if(s.stun>0&&s.ak==3){/* auf dem Hosenboden, Kopf kreist */rate=15;X[0]=-.74;X[1]=-.22;this.leg(true,1.42,.25,.34,-.2);this.leg(false,1.42,.35,.34,-.2);this.arm(true,-.55,.5,.15);this.arm(false,-.55,.5,.15);this.set(2,.1);this.set(4,.22*sin(W*7),.3*cos(W*7),.25*cos(W*7))}
  else if(s.stun>0){if(s.stun>14||s.hurt){rate=12;X[0]=-.80;X[1]=1.42;this.arm(true,1.9,.6,1.2);this.arm(false,1.6,.4,1.2);this.leg(true,.15,.3,.1);this.leg(false,.1,.2,.1);this.set(4,-.3);if(s.hurt){X[1]=-1.45;X[2]=sin(W*2.6)*.75;this.leg(false,1.45,1.9,.1);this.leg(true,.3+.3*sin(W*5),.9,.1);this.arm(true,1.35,.05,.6,-.4);this.arm(false,1.35,.05,.7,.4);this.set(2,.45);this.set(4,.4)}}else if(s.s0>14){/* hochstemmen: erst auf ein Knie */X[0]=-.38;X[1]=.6;this.leg(true,1.2,1.7,.1);this.leg(false,.1,1.6,.1);this.arm(false,.9,.2,.2);this.arm(true,.7,.15,.5)}
   else{/* straucheln: schnelle kurze Schritte, Oberkörper kippt vor, die Arme rudern und fangen ihn ab */const u=clamp(1-s.stun/(s.s0||14),0,1),h=sin(PI*min(1,u*.85+.12)),w=W*19;rate=24;X[1]=.72*h;X[0]=-.17*h;X[2]=.14*sin(w*.5)*h;this.leg(true,.55*sin(w)+.45*h,.55+.7*max(0,cos(w)),.12);this.leg(false,-.55*sin(w)+.45*h,.55+.7*max(0,-cos(w)),.12);this.arm(true,.9*h+.9*sin(w*.8),1.15,.35);this.arm(false,.9*h-.9*sin(w*.8),1.15,.35);this.set(2,.12*h);this.set(4,-.35*h)}}
  // Aufstehen nach Sturz oder Grätsche: Hand am Boden, ein Knie, dann hoch in den Lauf
  if(this.auf>0&&!(s.stun>0)&&!(s.slide>0)){this.auf-=dt*2.4;const h=ease(clamp(this.auf*1.15,0,1));rate=18;X[0]-=.44*h;X[1]+=.62*h;const e=(l,a,b,c)=>{const i=(l?8:14)*3;t[i]=t[i]*(1-h)-a*h;t[i+3]=t[i+3]*(1-h)+b*h;t[i+6]=t[i+6]*(1-h)+c*h};e(true,1.25,1.65,0);e(false,.05,1.45,.3);if(h>.35)this.arm(false,.95,.2,.15);this.set(4,-.3*h)}
  if(s.air>0){if(s.ak==5){/* Volley: Körper kippt weg, das Schussbein schwingt hüfthoch durch */const u=1-s.air/18,k=sin(PI*clamp(u*1.25+.12,0,1)),n=clamp((u-.35)/.65,0,1);rate=34;X[2]=.42*k;X[1]=-.16*k;X[3]=.16*sin(PI*min(1,u*1.2));this.leg(false,1.35*k-.1*n,.35*(1-k)+.12,.62*k,-.45*k);this.leg(true,-.12*k,.30+.15*k,.10);this.arm(true,.55*k,1.35*k+.2,.35);this.arm(false,-.65*k,1.05*k+.2,.4);this.set(2,.10*k,-.55*k+.5*n,0);this.set(4,.18*k,.2*k,0)}
   else if(s.ak==6){/* Flugkopfball: waagerecht in den Ball, Landung auf der Brust */const u=clamp(1-s.air/26,0,1),k=ease(clamp(u*3.4+.25,0,1)),q=u*u;rate=30;X[1]=1.36*k;X[0]=-.16*k-.60*q;X[3]=.22*sin(PI*min(1,u*1.3));this.leg(true,-.22*k,.30+.35*sin(PI*u),.10);this.leg(false,-.38*k,.55-.25*u,.10);this.arm(true,.5+1.2*q,1.05-.5*q,.5);this.arm(false,.5+1.2*q,1.05-.5*q,.5);this.set(2,-.18*k);this.set(4,-.62*k+.35*sin(PI*clamp(u*4,0,1)))}
   else if(s.ak==7){/* Faustabwehr: hoch hinaus, beide Fäuste stoßen den Ball weg */const u=clamp(1-s.air/18,0,1),k=sin(PI*clamp(u*1.5+.2,0,1)),q=1-u;rate=34;X[3]=.52*sin(PI*min(1,u*1.05+.05));X[1]=.10*k;this.arm(true,2.55*q+.7*u,.12,.75*(1-k)+.05,-.25);this.arm(false,2.75*q+.7*u,.10,.75*(1-k)+.05,.25);this.leg(true,.75*k,1.25*k+.1,.08);this.leg(false,-.25*k,.55*k+.1,.08);this.set(2,-.12*k);this.set(4,-.30*k)}
   else if(s.ak==2){const u=clamp(1.12-s.air/30*.92,0,1);hard=true;rate=34;X[3]=sin(min(1,u*1.05)*PI)*.75;X[1]=-(ease(u))*2*PI;const k=sin(clamp(u*2.1,0,1)*PI);this.leg(false,1.75*k+.2,.1+.9*(1-k),0,-.3);this.leg(true,.55-.5*k,1.1,.1);this.arm(true,-.4,1.25,.3);this.arm(false,-.4,1.25,.3);this.set(4,.35)}
   else{const u=1-s.air/20;rate=26;X[3]=sin(u*PI)*.62;const k=ease(clamp(u*2.6,0,1));this.set(1,-.28+.5*k);this.set(2,-.35+.75*k);this.set(4,-.35+.75*k);this.leg(true,-.3,1.1,.06);this.leg(false,-.15,.7,.06);this.arm(true,.2-.7*k,1.0,1.1);this.arm(false,.2-.7*k,1.0,1.1)}}
  if(s.wirft){const c=s.wirft;rate=16;this.arm(false,2.5+.5*c,.45,.55,.1);this.arm(true,1.25,.2,.25);this.leg(true,.35+.25*c,.35,.06);this.leg(false,-.25-.2*c,.3,.06);X[1]=-.08-.14*c;this.set(2,-.05-.1*c,-.35*c,0)}
  // Abwurf: der rechte Arm schwingt gestreckt über den Kopf nach vorn
  if(this.abw>0){this.abw-=dt*2.2;const u=1-max(0,this.abw),k=min(1,u*3.4);rate=32;this.arm(false,3.0-2.3*k,.25,.35*(1-k)+.06);this.arm(true,1.2-1.7*k,.35,.4);this.leg(true,.5,.45,.06);this.leg(false,-.55*(1-u),.35,.06);X[1]=.38*sin(min(1,u*1.3)*PI);this.set(2,.2*k,.4*k-.2,0)}
  // Torwart: s.dive.p Absprung bis Ballkontakt, q Landung, g Aufstehen; hip und th so gewählt, dass die Hände am Ball sind
  let fest=0;
  if(s.dive){const d=s.dive,p=d.p,g=min(1,d.g),l=1-g*g*(3-2*g);
   if(d.steh){/* Ball kommt auf den Mann: Hände hinter den Ball, bei flachen Bällen in die Knie */const h=d.H,e=min(1,p*1.6)*l,t=clamp((.9-h)/.8,0,1);rate=24;if(e>.05){const a=h>1.55?2.6:h>.9?1.35+(h-.9)*.9:.75+.3*h;this.arm(true,a*e+.5*(1-e),.10,.55,-.25);this.arm(false,a*e+.5*(1-e),.10,.55,.25);X[0]=(-.10-.42*t)*e;X[1]=.12+.72*t*e;this.leg(true,.75*t+.2,.35+1.25*t,.12);this.leg(false,.15-.1*t,.35+1.45*t,.14);X[3]=h>1.9?.28*sin(PI*p)*e:0}}
   else{const e=p*p*(3-2*p),q=d.q*d.q,hip=d.hip+(.23-d.hip)*q,th=d.th+(1.5-d.th)*q,hock=.24*sin(PI*min(1,p*1.8));fest=1;rate=26;
    X[0]=((hip-.95)*e-hock*(1-e))*l-.34*sin(PI*g);X[1]=.10*l+.35*sin(PI*g);X[2]=-d.side*th*e*l;X[3]=0;
    const zu=d.halt?q:0,a=2.95-1.5*zu,w=.06+.05*zu,b=.10+1.35*zu;this.arm(true,(.5+(a-.5)*e)*l,w+.3*(1-e),b);this.arm(false,(.5+(a-.5)*e)*l,w+.3*(1-e),b);
    // oberes Bein angewinkelt, unteres gestreckt vom Absprung
    const o=.25+.75*e*(1-.5*q),n=.05+.2*(1-e);this.leg(d.side<0,o*l+.5*sin(PI*g),(.4+.9*e*(1-.4*q))*l+1.1*sin(PI*g),.10);this.leg(d.side>0,(n-.25*e*(1-q))*l+.2*sin(PI*g),(.2+.25*q)*l+1.2*sin(PI*g),.06);this.set(2,-.08*e*l,0,-d.side*.14*e*l);this.set(4,-.15*e*l)}}
  if(s.joy!=null&&!(s.stun>0)){const j=s.joy;rate=14;const u=abs(sin(W*5.2));if(j==1){/* Flieger */this.arm(true,.05,1.5+.25*sin(W*3),.05);this.arm(false,.05,1.5-.25*sin(W*3),.05);X[2]=.22*sin(W*3)}
   else if(j==2){/* Hüpfer mit Fäusten */X[3]=u*.42;this.arm(true,.2,2.6,.5);this.arm(false,.2,2.6,.5);this.leg(true,.2,.4+u*.9,.1);this.leg(false,.2,.4+u*.9,.1)}
   else if(j==3){/* Rutscher auf Knien */X[0]=-.50;X[1]=-.22;this.leg(true,.1,1.75,.22,.7);this.leg(false,.1,1.75,.22,.7);this.arm(true,.1,1.9,.35);this.arm(false,.1,1.9,.35);this.set(4,-.35)}
   else if(j==6){/* stemmt den Pokal */this.arm(true,2.8+.1*sin(W*5),-.12,.3,-.1);this.arm(false,2.8+.1*sin(W*5),-.12,.3,.1);X[3]=max(0,sin(W*5))*.16;this.set(4,-.3)}
   else if(j==4){/* Tänzchen */this.arm(true,.9+.5*sin(W*8),.7,1.6);this.arm(false,.9-.5*sin(W*8),.7,1.6);this.set(0,0,.5*sin(W*8),.12*sin(W*8));this.leg(true,.25+.3*max(0,sin(W*8)),.6,.2);this.leg(false,.25+.3*max(0,-sin(W*8)),.6,.2);X[0]=-.06}
   else{this.arm(false,.5,2.7,.15);this.arm(true,0,.3,.6)}}
  if(s.sad){/* enttäuscht: Kopf und Schultern hängen, die Arme baumeln; im Stehen Hände am Kopf oder in den Hüften */const k=this.seed%3;rate=9;this.set(2,.20);this.set(4,.44,.10*sin(W*.6),0);
   if(v<.6&&k==1){this.arm(true,1.9,.55,2.1,-.3);this.arm(false,1.9,.55,2.1,.3);this.set(4,.35)}else if(v<.6&&k==2){this.arm(true,-.50,.62,1.70,-1.3);this.arm(false,-.50,.62,1.70,1.3)}
   else if(v<4){this.arm(true,.16-.16*sf*A,.07,.16);this.arm(false,.16+.16*sf*A,.07,.16);X[1]+=.05}}
  if(s.plead){const u=.12*sin(W*9);this.arm(true,.75+u,.75,1.15,.5);this.arm(false,.75-u,.75,1.15,-.5);this.set(4,-.12,.25*sin(W*5),0);X[0]=-.05}
  // nach Rot: schimpft mit dem Schiedsrichter (Zeigefinger, dann Arme hoch), im Gehen winkt er ab
  if(s.zorn){const w=(W*.55)%1,h=sin(W*11);rate=20;if(v>.5){this.arm(false,1.5+.7*sin(W*6),.55,.35);this.set(4,.05,.35*sin(W*3),0)}else if(w<.55){this.arm(false,1.35+.22*h,.12,.35+.3*max(0,h));this.arm(true,-.25,.6,1.2,.5);X[1]=.20+.05*h;this.set(4,-.12+.08*h,.1*h);this.leg(true,.35,.35,.1);this.leg(false,-.15,.2,.12)}
   else{this.arm(true,1.0+.25*h,1.35,.75);this.arm(false,1.0-.25*h,1.35,.75);X[1]=.08;this.set(4,-.2,.3*sin(W*8),0);const st=max(0,sin(W*9));this.leg(true,.15+.75*st,.25+1.0*st,.08)}}
  // auf der Bank: 1 droht mit der Faust, 2 Kopf in den Händen, 3 schlägt auf die Schenkel und stampft
  if(s.sitz){const h=sin(W*13),k=max(0,sin(W*9));rate=9;X[0]=-.37;X[1]=.10;this.leg(true,1.50,1.42,.16);this.leg(false,1.50,1.42,.16);if(s.sitz==1){rate=20;this.arm(false,1.75+.25*h,.35,1.3);this.arm(true,.45,.25,.8);this.set(2,.12,-.1);this.set(4,-.12,.12*h)}
   else if(s.sitz==2){this.set(1,.25);this.set(2,.38);this.set(4,.42,.28*sin(W*4),0);this.arm(true,1.62,.12,2.0,-.35);this.arm(false,1.62,.12,2.0,.35)}
   else{rate=22;this.set(2,.22);this.set(4,.1,.35*sin(W*5),0);this.arm(true,.75+.5*k,.3,.9);this.arm(false,.75+.5*k,.3,.9);this.leg(false,1.50+.28*k,1.42,.16)}}
  // verletzt: auf der Trage liegen, humpeln, Sanitäter an der Trage oder als Stütze
  if(s.liegt){rate=10;X[0]=-.80;X[1]=-1.45;X[2]=0;X[3]=0;this.leg(true,.55+.1*sin(W*3),1.1,.1);this.leg(false,.05,.1,.08);this.arm(true,.75,.05,1.2,-.4);this.arm(false,.4,.2,.4);this.set(2,.1);this.set(4,.25,.35*sin(W*2.4))}
  if(s.hinkt){const k=max(0,sf);rate=18;this.leg(true,.30+.12*sf,.55+.25*k,.06,.3);this.arm(true,.55,.05,.55,-.3);this.arm(false,.5,1.35,.35);X[0]=-.06-.05*k;X[1]=.24;X[2]=-.16*k;this.set(2,.12);this.set(4,.25)}
  if(s.kniet){rate=12;X[0]=-.42;X[1]=.45;this.leg(true,1.35,1.6,.1);this.leg(false,.05,1.55,.1);this.arm(true,1.0+.15*sin(W*6),.1,.5);this.arm(false,.95-.15*sin(W*6),.1,.5);this.set(4,.2)}
  if(s.trage){this.arm(true,.10,.20,.12);this.arm(false,.10,.20,.12)}
  // Torwart ordnet die Abwehr: zeigt abwechselnd mit beiden Armen und ruft
  if(s.zeig){const l=s.zeig>1,h=.12*sin(W*6);rate=13;this.arm(l,1.35+h,.42,.10);this.arm(!l,.30,.55,.95);this.set(2,0,l?.28:-.28,0)}
  if(s.show){this.arm(false,.35,2.75,.12);this.arm(true,-.2,.3,.5);this.set(2,-.05)}
  if(s.fahne!=null)this.arm(false,s.fahne,s.fahne>2.5?.15:.12,s.fahne<.5?.25:.05);
  if(s.vort){this.arm(true,1.35,.12,.15);this.arm(false,1.35,.12,.15)}
  if(s.whistle){this.arm(true,1.05,.25,2.0,-.45)}
  // Miene: blinzeln in unregelmäßigen Abständen, dazu je nach Lage jubeln, schimpfen, ärgern, anstrengen, rufen, außer Atem sein
  {const z=this.mie??=[0,0,0,0],u=((s.t*(.23+.05*(this.seed%4))+this.seed*.37)%1)*4,w=max(0,sin(W*8.5)*.6+sin(W*13.7)*.4);let a=u<.09?1:u>.6&&u<.69&&this.seed%3==0?1:0,o=0,l=.08,b=0;
   const joy=s.joy!=null&&!(s.stun>0),puh=this.puste||0;
   if(joy||s.haufen){o=.62+.30*sin(W*2.6);l=.95;a=max(a,.22)}else if(s.zorn||s.sitz==1){b=1;o=.15+.65*w;l=0}else if(s.hurt||s.liegt||s.hinkt){b=.75;a=max(a,.62+.3*sin(W*3));o=.32+.22*sin(W*4);l=.35}
   else if(s.sad||s.sitz){b=.6;l=0;a=max(a,.18);o=this.seed%3==1?.28:0}else if(s.plead){b=.2;o=.12+.45*w;l=.2}else if(s.want||s.ruft){o=.2+.6*w;b=.15}
   else if(s.stun>0){a=max(a,s.ak==4||s.ak==3?.35:.7);o=.35}else if(this.kick>0||s.charge>0||s.slide>0||s.dive||s.air>0||s.druck){b=.7;o=.22;l=.3;a=max(a,.15)}
   else if(s.stolz){l=.25}else{o=puh*(.13+.10*sin(W*4.2))+.10*A;b=.12+.2*A}
   const q=[a,o,l,b];for(let i=0;i<4;i++)z[i]+=(q[i]-z[i])*(1-Math.exp(-dt*(i?11:34)));this.u.mie.value.set(...z);
   // Augen springen kurz voraus, der Kopf folgt; sonst wandert der Blick in kleinen Sprüngen
   const n=Math.floor(s.t*.9+this.seed*.61),zu=k=>{const v=sin(n*12.9+k*78.2+this.seed*3.1)*43758.5;return v-Math.floor(v)-.5},e=this.u.blick.value,m=1-Math.exp(-dt*28),bx=clamp((s.look!=null?(s.look-(this.cur[13]||0))*.45:0)+dreh*.25+zu(1)*.16,-.26,.26),by=clamp(-.02+zu(2)*.08-(s.sad?.12:0),-.16,.10);e.x+=(bx-e.x)*m;e.y+=(by-e.y)*m}
  if(s.look!=null&&!s.hurt)t[13]=clamp(s.look,-.85,.85);
  const k=1-Math.exp(-dt*rate),c=this.cur,x=this.x;for(let i=0;i<51;i++)c[i]+=(t[i]-c[i])*k;for(let i=0;i<4;i++)x[i]+=(X[i]-x[i])*(fest?1:k);if(hard){x[1]=X[1];this.flip=1}else if(this.flip){x[1]+=2*PI;if(x[1]>PI)x[1]-=2*PI;this.flip=0}
  for(let i=0;i<17;i++)if(i!=6&&i!=12)this.bones[i].rotation.set(c[i*3],c[i*3+1],c[i*3+2]);this.bones[6].quaternion.setFromAxisAngle(AXL,c[18]);this.bones[12].quaternion.setFromAxisAngle(AXR,c[36]);
  this.tilt.position.y=.95+x[0]+x[3];this.tilt.rotation.set(x[1],0,x[2]);
  const frei=this.auf>.35||this.hop<1||s.slide>0||s.stun>0||s.air>0||s.dive||x[3]>.05||s.joy==3||s.sitz;this.fk=this.fk||0;let ziel=0;if(!frei){this.tilt.updateMatrix();const m=this.sole(8),n=this.sole(14);ziel=clamp(.075*R*sf*sf-min(m,n),-.20,.20)}this.fk+=(ziel-this.fk)*min(1,dt*(frei?14:26));this.tilt.position.y+=this.fk;
  this.u.go.value+=(min(1,v/6+(s.dive||s.air>0?.6:0))-this.u.go.value)*min(1,dt*6);this.u.ti.value=(W%200);
  {const k=s.turn?34:15+v*.6;let n=max(1,Math.ceil(dt/.012)),h=dt/n,y0=this.yaw;this.w=this.w||0;for(let i=0;i<n;i++){let d=s.yaw-this.yaw;d=atan2(sin(d),cos(d));this.w+=(d*k*k-2*k*this.w)*h;this.yaw+=this.w*h}this.yaw=atan2(sin(this.yaw),cos(this.yaw));var st=atan2(sin(this.yaw-y0),cos(this.yaw-y0))}this.yr=(this.yr||0)*.8+clamp(st/dt,-9,9)*.2;this.root.rotation.y=this.yaw;this.root.position.set(s.x,s.hoch||0,s.z)}
 // tiefster Punkt des Schuhs (Meter über dem Boden), nur aus Hüfte, Oberschenkel, Wade, Fuß gerechnet
 sole(i){const b=this.bones,q=b[0],t=this.tilt;let lo=9;for(const p of SO){v1.copy(p).applyQuaternion(b[i+2].quaternion).add(b[i+2].position).applyQuaternion(b[i+1].quaternion).add(b[i+1].position).applyQuaternion(b[i].quaternion).add(b[i].position).applyQuaternion(q.quaternion).add(q.position);v1.y-=.95;v1.applyQuaternion(t.quaternion);lo=min(lo,v1.y+t.position.y)}return lo}
 hand(l,v){return this.bones[l?7:13].getWorldPosition(v)}
}
