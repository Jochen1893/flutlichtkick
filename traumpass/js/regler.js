/* Lautstärke während des Spiels: Lautsprecher-Taste oben rechts neben dem Mikrofon, darunter klappen zwei Schieber auf.
   „Spiel“ regelt alles, was aus dem Spiel kommt, „Mitspieler“ die Stimme aus dem Sprachchat (nur mit online/raum.js).
   regler({buehne,lies,setz}): lies() liefert die Lautstärke des Spiels von 0 bis 1, setz(v) stellt sie ein.
   raum.js meldet über das Ereignis „raumton“, ob der Sprachchat da ist, und bietet RAUM.stimme(v) an. */
const SVG=v=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>${v?'<path d="M15.5 9.2a4 4 0 0 1 0 5.600"/>'+(v>.5?'<path d="M18 6.5a8 8 0 0 1 0 11"/>':''):'<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
const CSS=`.lauter{all:unset;box-sizing:border-box;position:absolute;z-index:4;top:max(2px,calc(env(safe-area-inset-top) - 8px));right:calc(max(4px,env(safe-area-inset-right) - 8px) + 44px);width:44px;height:44px;display:grid;place-items:center;cursor:pointer;border-radius:50%;color:#fff;background:radial-gradient(circle,#0d142280 17px,#0000 18px);touch-action:manipulation}
.lauter:hover{background:radial-gradient(circle,#0d1422cc 17px,#0000 18px)}
.lauter.mitmikro{right:calc(max(8px,env(safe-area-inset-right)) + 96px)}.lauter:focus-visible{outline:3px solid #fff}
.laut{position:absolute;z-index:5;top:calc(max(10px,env(safe-area-inset-top)) + 40px);right:max(12px,env(safe-area-inset-right));width:min(270px,calc(100% - 24px));box-sizing:border-box;padding:8px 14px;border-radius:14px;background:#0d1422d9;color:#fff;font:15px/1.2 system-ui,sans-serif;touch-action:none}
.laut label{display:grid;grid-template-columns:80px 1fr;align-items:center;gap:10px}.laut input{width:100%;height:44px;margin:0;accent-color:#5dff9b;cursor:pointer;touch-action:none}.lauter[hidden],.laut[hidden],.laut label[hidden]{display:none}`;
export function regler({buehne,lies,setz}){
 const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 const t=document.createElement('button'),k=document.createElement('div');t.type='button';t.className='lauter';k.className='laut';k.hidden=true;k.setAttribute('role','group');k.setAttribute('aria-label','Lautstärke');
 k.innerHTML='<label>Spiel<input type="range" min="0" max="100" step="5"></label><label hidden>Mitspieler<input type="range" min="0" max="100" step="5"></label>';
 const [a,b]=k.querySelectorAll('input'),lb=b.parentNode;let uhr=0;buehne.append(t,k);
 const zeige=()=>{const v=lies(),R=window.RAUM||{};a.value=Math.round(v*100);b.value=Math.round((R.stimme?.()??1)*100);lb.hidden=!R.chat;t.classList.toggle('mitmikro',!!R.chat);t.innerHTML=SVG(v);t.setAttribute('aria-expanded',!k.hidden);t.setAttribute('aria-label','Lautstärke');t.title='Lautstärke'};
 // klappt nach ein paar Sekunden von selbst zu, damit nichts die Sicht verdeckt
 const zu=()=>{clearTimeout(uhr);k.hidden=true;zeige()},wach=()=>{clearTimeout(uhr);uhr=setTimeout(zu,6000)};
 t.onclick=()=>{k.hidden=!k.hidden;zeige();k.hidden?clearTimeout(uhr):wach();t.blur()};
 a.oninput=()=>{setz(a.value/100);t.innerHTML=SVG(a.value/100);wach()};b.oninput=()=>{window.RAUM?.stimme?.(b.value/100);wach()};
 // Nach dem Ziehen gehören die Pfeiltasten sofort wieder dem Spiel. Wer mit der Tabulatortaste kommt, bedient den Schieber mit den Pfeilen
 for(const i of[a,b]){for(const e of['pointerup','pointercancel'])i.addEventListener(e,()=>setTimeout(()=>i.blur()));i.addEventListener('keydown',e=>{if(/^Arrow/.test(e.key)){e.stopPropagation();wach()}})}
 for(const x of[t,k])for(const e of['pointerdown','touchstart'])x.addEventListener(e,v=>v.stopPropagation());
 t.addEventListener('keydown',e=>{if(e.key==' '||e.key=='Enter')e.stopPropagation()});
 addEventListener('raumton',zeige);zeige();return{zeige,zu}}
