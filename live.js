/* The line between this map and a page that holds it in a frame (?cn=window, or ?cn=quick for a low strip, see quick.js). On its own the map never loads this file.
   The map stays its own app: it only answers a few messages, {cn:1, t:'...'}, and leaves out every one it doesn't know.
   From the page: hello {slot:[w,h]}, show {on}, focus {kind,id}, bench {three}, and what the crew shares (share.js).
   To the page: here, ready {ms,slot}, slot {slot}, full {kind,id}, bench {...}. */
window.CITINET_LIVE=function(CN){
"use strict";
const {map}=CN,page=window.parent,V=1;let home=null,room=null;
// "here" goes to whoever holds the map and says nothing; everything after that only to the page that answered
const say=(t,m)=>{if(home)page.postMessage({cn:V,t,...m},home);};
const ON=CN.on={};CN.say=say;

/* the page puts its own City and Battle switch in the top bar: keep a spot free and say where it is */
const spot=()=>{const b=CN.spot?CN.spot():(r=>r&&[r.left,r.top,r.width,r.height])(room&&room.getBoundingClientRect());return b?b.map(v=>Math.round(v*10)/10):null;};
ON.hello=m=>{const [w,h]=Array.isArray(m.slot)?m.slot.map(Number):[0,0];room?.remove();room=null;
  if(w>0&&w<400&&h>0&&h<60&&!CN.spot){room=document.createElement('div');room.style.cssText=`flex:none;width:${w}px;height:${h}px`;document.querySelector('.top .brand').after(room);}
  say('ready',{ms:Math.round(performance.now()),slot:spot()});};
addEventListener('resize',()=>{if(room||CN.spot)say('slot',{slot:spot()});});
// out of sight: nothing has to move. What came in meanwhile happens when you look again
ON.show=m=>{CN.asleep=m.on===false;if(CN.asleep)return;map.triggerRepaint();const f=CN.onWake;CN.onWake=null;f&&f();};

/* how well this device draws the map: a slow turn over the city, every frame timed */
let had=null;const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
ON.bench=async m=>{const t0=performance.now();let ok=true;try{had??=!CN.phone&&localStorage.getItem('cn-3d-night')!=='0';}catch(_){}

  const b3=document.getElementById('b3d'),is=()=>!!(CN.is3D&&CN.is3D());
  // on a computer the 3D city comes by itself a moment after the flat one: give it that moment
  if(m.three&&!CN.phone)for(let i=0;i<150&&!is();i++)await wait(100);
  if(!!m.three!==is()){b3.click();for(let i=0;i<300&&is()!==!!m.three;i++)await wait(100);ok=is()===!!m.three;}for(let i=0;i<300&&m.three&&CN.laying;i++)await wait(100);
  const open=Math.round(performance.now()-t0),c=map.getCenter(),z=map.getZoom(),b=map.getBearing(),p=map.getPitch();
  map.jumpTo({center:[-73.985,40.722],zoom:14.2,pitch:CN.pitch?CN.pitch(14.2):0});await wait(2500);
  const d=[];let last=performance.now(),run=true;const tick=n=>{d.push(n-last);last=n;if(run)requestAnimationFrame(tick);};requestAnimationFrame(tick);
  map.easeTo({center:[-73.965,40.752],duration:5000,easing:t=>t});await wait(5000);run=false;if(!m.three&&had)b3.click();
  map.jumpTo({center:c,zoom:z,bearing:b,pitch:p});
  const s=d.slice(1).sort((x,y)=>x-y),at=f=>Math.round((s[Math.floor((s.length-1)*f)]||0)*10)/10;
  let gpu='';try{const g=map.getCanvas().getContext('webgl2')||map.getCanvas().getContext('webgl'),x=g.getExtension('WEBGL_debug_renderer_info');gpu=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)).slice(0,120);}catch(_){}
  say('bench',{three:!!m.three,ok,open,fps:Math.round(s.length/5),mid:at(.5),slow:at(.95),gpu,size:[innerWidth,innerHeight],dpr:devicePixelRatio,stage:CN.stage??null});};

// the page can ask for one place, zone or landmark
ON.focus=m=>{if(['place','mark','district','rumor'].includes(m.kind)&&typeof m.id==='string')CN.select(m.kind,m.id,true);};
if(CN.held==='quick')window.CITINET_QUICK(CN);window.CITINET_SHARE(CN);

addEventListener('message',e=>{const m=e.data;if(e.source!==page||!m||m.cn!==V||typeof m.t!=='string')return;
  if(m.t==='hello'&&!home&&/^https?:/.test(e.origin))home=e.origin;if(e.origin!==home||!Object.hasOwn(ON,m.t))return;
  try{Promise.resolve(ON[m.t](m)).catch(x=>console.warn('CitiNet: '+m.t,x));}catch(x){console.warn('CitiNet: '+m.t,x);}});
page.postMessage({cn:V,t:'here'},'*');
};
