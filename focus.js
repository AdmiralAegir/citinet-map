/* What you look at: the frame round a building, the light on a route, how the camera stands, and how much work the 3D may do. Loaded after the map. */
window.CITINET_FOCUS=function(CN){
"use strict";
const {map,D,esc}=CN,$=id=>document.getElementById(id),AM='#ffc94d',DARK='#05080e';
const art=()=>CN.T3&&CN.T3.NIGHT&&CN.is3D&&CN.is3D()?CN.T3.art:null,bend=y=>y*(1+CN.T3.CURVE*y);

/* ---------- the frame and the name tag ---------- */
map.getContainer().insertAdjacentHTML('beforeend','<svg class="frame" id="frame" aria-hidden="true"></svg>');
const svg=$('frame');let box=null,tag=null,last='';
function light(){const a=art();if(!a)return;if(!box){a.s0=[0,0,0,0];a.f=[0,0,1,0];}else{const t=box.turn*Math.PI/180;a.s0=[box.x,bend(box.y),box.w/2+1.2,box.d/2+1.2];a.s1=[Math.cos(t),Math.sin(t)];a.f=[box.x,bend(box.y),Math.max(330,Math.hypot(box.w,box.d)*1.6),2];}map.triggerRepaint();}
function edges(){const t=box.turn*Math.PI/180,c=Math.cos(t),s=Math.sin(t),up=art(),P=[],M=CN.boxes;for(const u of [-1,1])for(const w of [-1,1])for(const z of up?[0,box.h]:[0]){const x=box.x+u*box.w/2*c-w*box.d/2*s,y=box.y+u*box.w/2*s+w*box.d/2*c;if(up){const p=CN.T3.project(x,y,z);if(!p)return null;P.push(p);}else{const p=map.project([CN.origin[0]+x/M.MX,CN.origin[1]+y/M.MY]);P.push([p.x,p.y]);}}
  const X=P.map(p=>p[0]),Y=P.map(p=>p[1]),g=map.getZoom()>14?11:7;return [Math.min(...X)-g,Math.min(...Y)-g,Math.max(...X)+g,Math.max(...Y)+g];}
function draw(){if(!box){if(last)svg.innerHTML=last='';return;}const q=edges();let h='';if(q&&map.getZoom()>12.4){const [x0,y0,x1,y1]=q.map(v=>Math.round(v*2)/2),l=Math.min(20,(x1-x0)*.28),d=`M${x0} ${y0+l}V${y0}H${x0+l}M${x1-l} ${y0}H${x1}V${y0+l}M${x1} ${y1-l}V${y1}H${x1-l}M${x0+l} ${y1}H${x0}V${y1-l}`;
    h=`<path d="${d}" fill="none" stroke="#04070c" stroke-width="5.4" stroke-opacity=".8"/><path d="${d}" fill="none" stroke="${AM}" stroke-width="2.4"/>`;
    if(tag){const w=Math.max(tag[0].length*9.4,(tag[1]||'').length*7.4)+26,see=CN.visible(),R=map.getContainer().clientWidth-see.right,left=x1+26+w>R,top=see.top+(CN.phone?50:6),T=Math.max(top,y0-38);let lx=left?x0-26-w:x1+26;if(left&&lx<8)lx=Math.max(8,Math.min(R-w-8,(x0+x1-w)/2));const over=lx<x1&&lx+w>x0,ty=over?(y0-54<top?y1+10:y0-54):T;
      h+=`${over?'':`<path d="M${left?x0:x1} ${y0+6}L${left?lx+w:lx} ${ty+26}" stroke="${AM}" stroke-width="1.6"/>`}<g transform="translate(${lx} ${ty})"><path d="M0 0H${w-10}L${w} 10V${tag[1]?44:30}H0Z" fill="${DARK}" fill-opacity=".94" stroke="${AM}" stroke-width="1.2"/><path d="M0 0V${tag[1]?44:30}" stroke="${AM}" stroke-width="5"/><text class="t1" x="13" y="20">${esc(tag[0])}</text>${tag[1]?`<text class="t2" x="13" y="36">${esc(tag[1])}</text>`:''}</g>`;}}
  if(h!==last)svg.innerHTML=last=h;}
map.on('render',draw);
CN.frame=(b,t)=>{box=b||null;tag=t||null;light();draw();map.triggerRepaint();};

/* ---------- a route: the streets light up, the rest steps back ---------- */
let way=null,chips=[];
const chip=(ll,html,cls,anchor,offset,spots)=>{const e=document.createElement('div');e.className='rchip '+(cls||'');e.innerHTML=html;const m=new maplibregl.Marker({element:e,anchor:CN.phone?'center':anchor||'left',offset:CN.phone?[0,0]:offset||[16,0]}).setLngLat(ll).addTo(map);m.spots=spots||[ll];chips.push(m);if(CN.phone)e.style.visibility='hidden';};
/* on a phone there is little room: every sign takes the spot beside its point that covers the fewest names */
const NAMES=['dist-label','homes','pins','pins-top','marks-big'],DIRS=[[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1],[.4,1],[-.4,1],[.4,-1],[-.4,-1]];let wait=0;
function settle(){if(!way||!chips.length)return;const see=CN.visible(),W=map.getContainer().clientWidth,H=map.getContainer().clientHeight-see.bottom,sign=$('here').getBoundingClientRect(),taken=[[sign.left,sign.top,sign.right,sign.bottom]],on=l=>map.getLayer(l),names=NAMES.filter(on);
  // the big pin and its name can still be fading in, so their room is set aside beforehand
  const g=D.places.find(x=>x.id===way.end.id);if(g){const p=map.project([g.lon,g.lat]);taken.push([p.x-22,p.y-70,p.x+22,p.y],[p.x+34,p.y-60,p.x+37+g.name.length*7.6,p.y-34,12]);}
 
  [...chips].reverse().forEach(m=>{const e=m.getElement(),w=e.offsetWidth/2,h=e.offsetHeight/2;let best=1e9,pick=null;
    m.spots.forEach((ll,i)=>{const p=map.project(ll);[1,1.8,2.6].forEach(far=>DIRS.forEach((d,k)=>{const o=[d[0]*(w+13*far),d[1]*(h+13*far)],x=p.x+o[0],y=p.y+o[1],b=[x-w,y-h,x+w,y+h],hit=l=>map.queryRenderedFeatures([[b[0]-3,b[1]-3],[b[2]+3,b[3]+3]],{layers:l}).length;
      let c=i*.6+k*.1+far+(b[0]<4||b[2]>W-4||b[1]<58||b[3]>H-4?90:0)+taken.reduce((n,t)=>n+(b[0]<t[2]+4&&b[2]>t[0]-4&&b[1]<t[3]+4&&b[3]>t[1]-4?t[4]||40:0),0);if(c<best)c+=hit(names)*20+(on('route-line')&&hit(['route-line'])?9:0);if(c<best){best=c;pick={ll,o,b};}}));});
    if(pick){m.setLngLat(pick.ll).setOffset(pick.o);taken.push(pick.b);}e.style.visibility='';});}
const later=t=>{clearTimeout(wait);wait=setTimeout(()=>{settle();wait=setTimeout(settle,1500);},t);};// once more when the names have faded in
map.on('moveend',e=>{if(CN.phone&&way&&!e.originalEvent)later(350);});
/* r: {pts:[[lon,lat],...], time, dist, how, start, end, gates:[{at,min}]} or null */
CN.showRoute=r=>{const had=!!way;way=r;chips.forEach(c=>c.remove());chips=[];if(r){const p=r.pts,at=f=>p[Math.floor(p.length*f)];chip(at(.5),`<b>${esc(r.time)}</b><small>${esc(CN.phone?r.dist:r.dist+' '+r.how)}</small>`,'','left',[16,0],[.5,.4,.6,.3,.7,.2,.8].map(at));r.gates.forEach(g=>chip(g.at,`<b>+${g.min} min</b><small>CHECKPOINT</small>`,'w','right',[-16,0]));if(!CN.phone)chip([r.start.lon,r.start.lat],`<b>${esc(r.start.name)}</b><small>START</small>`,'q','bottom',[0,-14]);if(!D.places.some(x=>x.id===r.end.id))chip([r.end.lon,r.end.lat],`<b>${esc(r.end.name)}</b><small>YOU ARE GOING HERE</small>`,'e','bottom',[0,-14]);if(CN.phone)later(900);}
  CN.goal=r?r.end.id:null;CN.drawPins&&CN.drawPins();document.body.classList.toggle('on-route',!!r);['hood','st-label','st-label-minor'].forEach(l=>map.getLayer(l)&&map.setPaintProperty(l,'text-opacity',r?.35:CN.TXT[l]));look();if(had&&!r){hand=null;steepBtn();if(CN.is3D&&CN.is3D())map.easeTo({pitch:CN.pitch(),duration:600});}};
function wayLight(){const a=art();if(!a)return;a.dim=way?1:0;CN.T3.routePic(way?way.pts.map(p=>{const m=CN.metres(p[0],p[1]);return [m[0],bend(m[1])];}):null,30);}

/* ---------- which layer lies on which ---------- */
function look(){const on=!!(CN.is3D&&CN.is3D()),city=map.getLayer('city')&&on;if(map.getLayer('atlas-lots')){map.setLayoutProperty('atlas-lots','visibility',on?'visible':'none');map.setPaintProperty('atlas-city','raster-opacity',on?['interpolate',['linear'],['zoom'],12.8,1,13.4,0]:way?.62:1);}
  if(map.getLayer('route-line')){['route-case','route-glow','route-line','route-dash'].forEach(l=>map.moveLayer(l,city?'city':'water-label'));map.setLayoutProperty('route-over','visibility',city?'visible':'none');map.moveLayer('route-over','hood');}
  // street names lie on top of the buildings, not behind them
  ['st-label-minor','st-label'].forEach(l=>map.moveLayer(l,map.getLayer('route-over')?'route-over':'hood'));
  map.setPaintProperty('land','fill-color',on?['interpolate',['linear'],['zoom'],12.8,'#0c1018',13.4,'#12151d']:'#0c1018');wayLight();light();steepBtn();const q=$('qual');if(q)q.hidden=!on;}
CN.look=look;

/* ---------- the camera ---------- */
const store={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(_){}}};
// almost in line with the streets of each zone: you look down them instead of across them
const TURN={neonward:-8,scrapwick:-4,grid:22,ledger:-6,crownspine:14,velvet:14,northwall:14,harborline:14,verge:0};
let steep=store.get('cn-steep')==='1',hand=null;// hand: what you chose while a route is on
const isSteep=()=>way?hand??true:steep;
CN.pitch=(z=map.getZoom())=>!(CN.is3D&&CN.is3D())||z<10.9?0:z<12.7?46:isSteep()?36:56;
CN.bearing=(p,z=map.getZoom())=>{const c=p||map.getCenter().toArray(),id=z>13&&CN.zoneAt&&CN.zoneAt(c);return id&&TURN[id]!==undefined?TURN[id]:CN.BEARING;};
const sb=$('zsteep');function steepBtn(){sb.hidden=!(CN.is3D&&CN.is3D());sb.setAttribute('aria-pressed',String(isSteep()));}
sb.onclick=()=>{if(way)hand=!isSteep();else{steep=!steep;store.set('cn-steep',steep?'1':'0');}steepBtn();const z=map.getZoom();map.easeTo({pitch:CN.pitch(Math.max(z,12.7)),...(z<12.7?{zoom:13.4}:{}),duration:600});};

/* ---------- how much the 3D may cost ---------- */
const LV=['low','medium','high'];let q=store.get('cn-quality'),picked=LV.includes(q);if(!picked)q=CN.phone?'low':'medium';
const bar=$('qual');function show(){bar.querySelectorAll('[data-q]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.q===q)));}
CN.setQuality=k=>{q=k;show();CN.T3&&CN.T3.quality(q);};
// one step down when the device can't keep up; false when there is nothing left to give
CN.lessQuality=()=>{const i=LV.indexOf(q);if(!i)return false;CN.setQuality(LV[i-1]);return true;};
bar.onclick=e=>{const b=e.target.closest('[data-q]');if(b){picked=true;store.set('cn-quality',b.dataset.q);CN.setQuality(b.dataset.q);}};show();
CN.ready3D=()=>{CN.T3.quality(q);look();};
look();
};
