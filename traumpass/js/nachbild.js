// Nachbearbeitung für „Schön“: Leuchten heller Flächen, weiche Kontaktschatten, Tiefenschärfe, Farbstimmung.
import * as T from 'three';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD='varying vec2 u;uniform sampler2D a,b,c,d;uniform vec2 px;uniform float k,near,far;float lin(float z){return near*far/(far-z*(far-near));}\n';
export function createPost(ren){
 const half={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false},R=(w,h,o=half)=>new T.WebGLRenderTarget(w,h,o);
 const sc=R(4,4,{...half,depthBuffer:true,samples:4});sc.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);
 const ao=R(4,4,{...half,type:T.UnsignedByteType}),dofT=R(4,4),down=[0,1,2,3,4].map(()=>R(4,4)),up=[0,1,2,3].map(()=>R(4,4));
 const mat=(f,u={},o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:HEAD+f,uniforms:{a:{value:null},b:{value:null},c:{value:null},d:{value:null},px:{value:new T.Vector2},k:{value:0},near:{value:1},far:{value:1},...u},depthTest:false,depthWrite:false,...o});
 // Kontaktschatten aus der Tiefe: Wo Flächen dicht beieinander liegen, wird es dunkler
 const mAO=mat(`uniform mat4 pi;uniform float sz;vec3 P(vec2 q){float z=texture2D(a,q).r;vec4 v=pi*vec4(vec3(q,z)*2.-1.,1.);return v.xyz/v.w;}
 void main(){vec3 p=P(u);if(-p.z>1400.){gl_FragColor=vec4(1.);return;}
  vec3 r=P(u+vec2(px.x,0.))-p,l=p-P(u-vec2(px.x,0.)),t=P(u+vec2(0.,px.y))-p,e=p-P(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(e.z)?t:e));
  float g=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),s=0.,rad=min(sz/-p.z,.09);
  for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;float h=g+float(i)*2.4;vec2 o=vec2(cos(h),sin(h))*f*rad;o.x*=px.x/px.y;vec3 v=P(u+o)-p;float dd=dot(v,v);s+=max(0.,dot(v,n)-.12-.0012*-p.z)/(dd+.9)*step(dd,170.);}
  gl_FragColor=vec4(clamp(1.-s*.34,0.,1.));}`,{pi:{value:new T.Matrix4},sz:{value:1}});
 const mBright=mat('void main(){vec3 q=vec3(0.);for(int i=0;i<4;i++)q+=min(texture2D(a,u+px*vec2(i%2==0?-.5:.5,i<2?-.5:.5)).rgb,vec3(9.));q*=.25;float l=max(q.r,max(q.g,q.b));gl_FragColor=vec4(q*smoothstep(k,k*2.2,l),1.);}');
 const mDown=mat('void main(){vec3 q=texture2D(a,u).rgb*4.;q+=texture2D(a,u+px*vec2(1.,1.)).rgb+texture2D(a,u+px*vec2(-1.,1.)).rgb+texture2D(a,u+px*vec2(1.,-1.)).rgb+texture2D(a,u-px).rgb;gl_FragColor=vec4(q/8.,1.);}');
 const mUp=mat('void main(){vec3 q=vec3(0.);q+=texture2D(a,u+px*vec2(-1.,0.)).rgb+texture2D(a,u+px*vec2(1.,0.)).rgb+texture2D(a,u+px*vec2(0.,1.)).rgb+texture2D(a,u+px*vec2(0.,-1.)).rgb;q+=2.*(texture2D(a,u+px*.5).rgb+texture2D(a,u-px*.5).rgb+texture2D(a,u+px*vec2(.5,-.5)).rgb+texture2D(a,u+px*vec2(-.5,.5)).rgb);gl_FragColor=vec4(q/12.*.85+texture2D(b,u).rgb,1.);}');
 // Tiefenschärfe: c = Brennweite in Einheiten, k = Stärke
 const COC='float coc(float z){return clamp((z-foc)/z*k,-1.,1.);}';
 const mDof=mat(`uniform float foc;${COC}void main(){float z0=lin(texture2D(b,u).r),c0=abs(coc(z0)),g=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));vec3 s=min(texture2D(a,u).rgb,vec3(7.));float w=1.;
  for(int i=0;i<28;i++){float f=sqrt((float(i)+.5)/28.);float h=g+float(i)*2.39996;vec2 q=u+vec2(cos(h),sin(h))*f*11.*px;float z=lin(texture2D(b,q).r),c1=abs(coc(z));if(z>z0+2.)c1=min(c1,c0);float v=smoothstep(f-.12,f+.12,c1);s+=min(texture2D(a,q).rgb,vec3(7.))*v;w+=v;}gl_FragColor=vec4(s/w,c0);}`,{foc:{value:100}});
 const mEnd=mat(`#include <tonemapping_pars_fragment>
uniform float foc,dof,bl,t,asp;uniform vec3 lift,gain;uniform sampler2D dep;${COC}
 void main(){vec4 e=vec4(0.);vec3 q=texture2D(a,u).rgb;float s=0.,wt=0.,z=lin(texture2D(dep,u).r);
  for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){vec2 o=u+(vec2(float(i),float(j))-.5)*px*2.;float w=1./(1.+abs(lin(texture2D(dep,o).r)-z)*.5);s+=texture2D(b,o).r*w;wt+=w;}q*=mix(1.,s/wt,.85);
  if(dof>.01){vec4 f=(texture2D(d,u+px*vec2(.9,.35))+texture2D(d,u+px*vec2(-.35,.9))+texture2D(d,u+px*vec2(-.9,-.35))+texture2D(d,u+px*vec2(.35,-.9)))*.25;q=mix(q,f.rgb,smoothstep(.10,.42,max(abs(coc(z)),0.)));}
  q+=texture2D(c,u).rgb*bl;gl_FragColor=vec4(q,1.);
  gl_FragColor=sRGBTransferOETF(vec4(ACESFilmicToneMapping(gl_FragColor.rgb),1.));
  vec3 g=gl_FragColor.rgb;float l=dot(g,vec3(.25,.65,.1));g=mix(vec3(l),g,1.08);g=mix(g,g*g*(3.-2.*g),.30);g=g*gain+lift*(1.-l)*(1.-l);
  vec2 v=(u-.5)*vec2(min(asp,1.9),1.);g*=1.-smoothstep(.45,1.25,length(v))*.42;g+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.99,78.23)))*43758.5)-.5)*.012;gl_FragColor=vec4(g,1.);}`,{foc:mDof.uniforms.foc,dof:{value:0},bl:{value:.1},t:{value:0},asp:{value:1.7},lift:{value:new T.Vector3},gain:{value:new T.Vector3(1,1,1)},dep:{value:null},toneMappingExposure:{value:1}});
 // Letzter Schritt: Kanten glätten. Helle Trikots vor dunklem Rasen treppen sonst trotz Mehrfachabtastung
 const ldr=R(4,4,{type:T.UnsignedByteType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
 const mAA=mat(`float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
 void main(){vec3 m=texture2D(a,u).rgb;float n=L(texture2D(a,u+px*vec2(-1.,-1.)).rgb),e=L(texture2D(a,u+px*vec2(1.,-1.)).rgb),w=L(texture2D(a,u+px*vec2(-1.,1.)).rgb),s=L(texture2D(a,u+px).rgb),c=L(m),lo=min(c,min(min(n,e),min(w,s))),hi=max(c,max(max(n,e),max(w,s)));
  if(hi-lo<max(.045,hi*.11)){gl_FragColor=vec4(m,1.);return;}
  vec2 d=vec2(-((n+e)-(w+s)),(n+w)-(e+s));d=clamp(d/(min(abs(d.x),abs(d.y))+max((n+e+w+s)*.03125,.0078)),-6.,6.)*px;
  vec3 A=.5*(texture2D(a,u+d*(1./3.-.5)).rgb+texture2D(a,u+d*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(a,u-d*.5).rgb+texture2D(a,u+d*.5).rgb);float l=L(B);gl_FragColor=vec4(l<lo||l>hi?A:B,1.);}`);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene,qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad);
 let W=0,H=0;const v2=new T.Vector2;
 const pass=(m,to,a,tw,th)=>{m.uniforms.a.value=a;if(tw)m.uniforms.px.value.set(1/tw,1/th);quad.material=m;ren.setRenderTarget(to);ren.render(qs,qc)};
 function size(){ren.getDrawingBufferSize(v2);if(v2.x==W&&v2.y==H)return;W=v2.x;H=v2.y;sc.setSize(W,H);ldr.setSize(W,H);const w=W>>1,h=H>>1;ao.setSize(w,h);dofT.setSize(w,h);down.forEach((r,i)=>r.setSize(Math.max(2,w>>i),Math.max(2,h>>i)));up.forEach((r,i)=>r.setSize(Math.max(2,w>>i),Math.max(2,h>>i)))}
 const LOOK=[{lift:[.008,.012,.026],gain:[1.03,1,.975],bl:.16},{lift:[.012,.012,.012],gain:[1.02,1.005,.97],bl:.07},{lift:[.008,.020,.030],gain:[.965,1,1.03],bl:.16}];
 return{on:true,ao:true,render(scene,cam,o){size();ren.setRenderTarget(sc);ren.render(scene,cam);const z=sc.depthTexture;for(const m of[mAO,mDof,mEnd]){m.uniforms.near.value=cam.near;m.uniforms.far.value=cam.far}
  if(this.ao){mAO.uniforms.pi.value.copy(cam.projectionMatrixInverse);mAO.uniforms.sz.value=9.5/(2*Math.tan(cam.fov*Math.PI/360));pass(mAO,ao,z,W,H)}else{ren.setRenderTarget(ao);const c=ren.getClearColor(new T.Color),al=ren.getClearAlpha();ren.setClearColor(0xffffff,1);ren.clear();ren.setClearColor(c,al)}
  mBright.uniforms.k.value=1.15;pass(mBright,down[0],sc.texture,W,H);for(let i=1;i<5;i++)pass(mDown,down[i],down[i-1].texture,down[i-1].width,down[i-1].height);for(let i=3;i>=0;i--){mUp.uniforms.b.value=down[i].texture;const s=i==3?down[4]:up[i+1];pass(mUp,up[i],s.texture,s.width,s.height)}
  const U=mEnd.uniforms;U.toneMappingExposure.value=ren.toneMappingExposure;mDof.uniforms.foc.value=o.focus;mDof.uniforms.k.value=mEnd.uniforms.k.value=o.dof;U.dof.value=o.dof;if(o.dof>.01){mDof.uniforms.b.value=z;pass(mDof,dofT,sc.texture,W>>1,H>>1)}
  U.b.value=ao.texture;U.c.value=up[0].texture;U.d.value=dofT.texture;U.dep.value=z;U.t.value=(performance.now()%997)*.37;U.asp.value=W/H;const L=LOOK[o.mood];U.lift.value.set(...L.lift);U.gain.value.set(...L.gain);U.bl.value=L.bl;pass(mEnd,ldr,sc.texture,W,H);pass(mAA,null,ldr.texture,W,H)},
  dispose(){for(const r of[sc,ldr,ao,dofT,...down,...up])r.dispose()}}}
