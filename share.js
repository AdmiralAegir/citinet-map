/* What the crew shares on the map: pointing, markers and one route. Only inside a page that holds the map (live.js); on its own the map never loads this.
   The page keeps everything and says who is who. This draws it, and sends what you do.
   From the page: crew {me, gm, people:{id:{name,color,face}}, on}, shared {pins, route}, ping {at, by}, look {at, zoom}.
   To the page: point {at, near}, bring {at, zoom, near}, pin.save {pin}, pin.del {id}, pins.clear, route.share {route}, route.clear. */
window.CITINET_SHARE=function(CN){
"use strict";
const {map,D,esc}=CN,ON=CN.on,B=document.body,$=s=>document.querySelector(s),quick=CN.held==='quick';
let me='',gm=false,on=false,people={},armed=null,route=null,mine=false;
const who=id=>people[id]||{name:id==='gm'?'GM':'Someone',color:'#eceef1'};
document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="share.css">');
const I={pin:'<path d="M12 21s-6.500-6.200-6.500-11a6.500 6.500 0 0 1 13 0c0 4.800-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.200"/>',point:'<circle cx="12" cy="12" r="2.500"/><circle cx="12" cy="12" r="7.500"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3"/>',all:'<path d="M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M21 15v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4"/><circle cx="12" cy="12" r="2.500"/>',to:'<path d="M5 12h14M13 6l6 6-6 6"/>'};
const svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const face=p=>p.face?`<img class="sh-f" src="${esc(p.face)}" alt="">`:`<i class="sh-f">${esc(p.name[0])}</i>`;

/* ---------- where you click ---------- */
const KNOWN=[...D.places,...D.landmarks],five=p=>p.map(v=>+v.toFixed(5));
// on a tower in 3D you mean the tower, not the ground behind it
function aim(e){const t=CN.is3D&&CN.is3D()&&e.point&&CN.pick3D&&CN.pick3D(e.point);if(t){const k=t.id&&KNOWN.find(x=>x.id===t.id)||(t.b!=null&&CN.building&&CN.building(t.b));if(k&&k.lon)return five([k.lon,k.lat]);}return five([e.lngLat.lng,e.lngLat.lat]);}
const near=p=>{const k=KNOWN.find(x=>Math.hypot((x.lon-p[0])*84300,(x.lat-p[1])*111320)<45);return k?k.name:CN.short?CN.short(p):'';};
CN.point=ll=>{const p=Array.isArray(ll)?ll:five([ll.lng,ll.lat]);CN.say('point',{at:p,near:near(p)});};
const then=CN.intercept;let own=then;
Object.defineProperty(CN,'intercept',{configurable:true,get:()=>e=>{if(on&&(armed||e.originalEvent&&e.originalEvent.altKey)){const a=armed,p=aim(e);arm(null);if(!a||a==='point')CN.point(p);else{const m=CN.markers.add(a,p);if(m)CN.markers.edit(m.id);}return true;}return own?own(e):false;},set:f=>{own=f;}});

/* ---------- the buttons ---------- */
const hint=document.createElement('div');hint.className='sh-hint';hint.hidden=true;hint.setAttribute('role','status');B.append(hint);
function arm(k){armed=k;hint.hidden=!k;if(k)hint.innerHTML=`${k==='point'?'Click what you want to point at':'Click where the marker goes'}<small>Esc to stop</small>`;B.classList.toggle('sh-arm',!!k);menu(false);if(btn.point)btn.point.setAttribute('aria-pressed',String(k==='point'));}
addEventListener('keydown',e=>{if(e.key==='Escape'&&armed){e.stopPropagation();arm(null);}},true);
const btn={};let box=null;const menu=v=>{if(box){box.classList.toggle('on',v);btn.more.setAttribute('aria-pressed',String(v));}};
const cap=s=>s[0]+s.slice(1).toLowerCase(),bring=()=>{const c=map.getCenter(),p=five([c.lng,c.lat]);CN.say('bring',{at:p,zoom:+map.getZoom().toFixed(2),near:near(p)});arm(null);};
function buttons(){
  if(quick){if(!box){const s=$('#qMore');s.innerHTML=`<div class="q-s sh-m"><button class="q-i" id="shMore" title="Point at something, or place a marker" aria-label="Point at something, or place a marker">${svg(I.pin)}</button><div class="q-hits"></div></div>`;box=s.firstChild;btn.more=$('#shMore');btn.more.onclick=()=>menu(!box.classList.contains('on'));
      box.lastChild.onclick=e=>{const b=e.target.closest('button');if(b)b.dataset.p==='bring'?bring():arm(b.dataset.p);};}
    box.style.display=on?'':'none';const row=(k,c,g,n,x)=>`<button data-p="${k}" style="--z:${c}">${svg(g)}${n}<small>${x||''}</small></button>`,T=CN.markers?CN.markers.types:{};
    box.lastChild.innerHTML=row('point','var(--pc)',I.point,'Point',matchMedia('(pointer:coarse)').matches?'or hold':'or Alt + click')+Object.keys(T).map(t=>row(t,T[t][1],`<path d="${T[t][2]}"/>`,cap(T[t][0]),'Marker')).join('')+(gm?row('bring','#eceef1',I.all,'Bring everyone here','GM'):'');}
  else{const add=(id,k,c,g,n,t,f)=>{if(!btn[k]){$('#pinBtn').insertAdjacentHTML('beforebegin',`<button class="tool" id="${id}" title="${t}" aria-pressed="false" style="--c:${c}">${svg(g)}<span>${n}</span></button>`);btn[k]=$('#'+id);btn[k].onclick=f;}};
    add('shPoint','point','#eceef1',I.point,'POINT','Point at something (or Alt + click)',()=>arm(armed==='point'?null:'point'));if(gm)add('shBring','bring','#eceef1',I.all,'BRING ALL','Everyone looks at what you see now',bring);
    btn.point.hidden=!on;if(btn.bring)btn.bring.hidden=!on||!gm;}}

/* ---------- pings: a few seconds, then gone. They never move your map ---------- */
const P=new Map(),edge=p=>{const w=map.getContainer().clientWidth,h=map.getContainer().clientHeight,s=map.project(p.at),out=s.x<0||s.y<0||s.x>w||s.y>h;p.el.classList.toggle('out',out);if(out){p.arw.style.left=Math.max(60,Math.min(w-60,s.x))+'px';p.arw.style.top=Math.max(28,Math.min(h-(quick?30:90),s.y))+'px';p.arw.firstChild.style.transform=`rotate(${Math.atan2(s.y-h/2,s.x-w/2)}rad)`;}p.arw.hidden=!out;};
map.on('move',()=>P.forEach(edge));const gone=id=>{const p=P.get(id);if(!p)return;clearTimeout(p.t);p.m.remove();p.arw.remove();P.delete(id);};
ON.ping=m=>{if(!Array.isArray(m.at)||CN.asleep)return;gone(m.by);const w=who(m.by),el=document.createElement('div'),arw=document.createElement('button');el.className='sh-ping';el.style.setProperty('--k',w.color);el.innerHTML=`<u></u><u></u><u></u><b></b><span>${face(w)}${esc(w.name)}</span>`;
  arw.className='sh-arw';arw.style.setProperty('--k',w.color);arw.innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 4l17 8-17 8 4-8z"/></svg>${esc(w.name)}`;arw.title='Go and look';arw.onclick=()=>map.easeTo({center:m.at});map.getContainer().append(arw);
  const p={at:m.at,el,arw,m:new maplibregl.Marker({element:el,anchor:'center'}).setLngLat(m.at).addTo(map),t:setTimeout(()=>gone(m.by),6000)};P.set(m.by,p);edge(p);};
ON.look=m=>{const go=()=>map.easeTo({center:m.at,zoom:m.zoom,bearing:CN.bearing?CN.bearing(m.at,m.zoom):CN.BEARING,pitch:CN.pitch?CN.pitch(m.zoom):0,duration:1200});if(CN.asleep)CN.onWake=go;else go();};

/* ---------- the shared route ---------- */
const nums=r=>`<span class="n"><b>${esc(r.dist)}</b><b>${esc(r.time)}</b>${r.extra?`<em>incl. checkpoint +${r.extra} min</em>`:''}</span>`;
CN.crewStrip=r=>{const w=who(r.by);return `${face(w)}<span class="who"><small>Shared route</small><b>${esc(w.name)}</b></span><span class="q-e"><i>A</i><span>${esc(r.from.name)}</span></span>${svg(I.to)}<span class="q-e"><i>B</i><span>${esc(r.to.name)}</span></span>${nums(r)}<span class="gap"></span><button data-sh="fit">Show whole route</button>${r.by===me?'<button data-sh="stop">Stop sharing</button>':gm?'<button data-sh="stop">Take it off</button>':''}`;};
const bar=quick?null:document.createElement('div');if(bar){bar.className='sh-bar';bar.hidden=true;B.append(bar);}
const share=()=>{const r=CN.route.done();if(r){mine=true;CN.say('route.share',{route:r});}};
CN.shareBtn=()=>on?`<div class="actions"><button class="btn main" data-sh="share">SHARE ROUTE</button></div><div class="note">${route?`This takes the place of ${esc(route.by===me?'your':who(route.by).name+"'s")} shared route.`:'Until you share it, only you see this route.'}</div>`:'';
(CN.stripMore||=[]).push(r=>on&&r.time?`<button class="m" data-sh="share"${route?` title="Takes the place of the route that is shared now"`:''}>Share route</button>`:'');
(CN.cardMore||=[]).push(()=>on?'<button data-sh="here">Point here</button>':'');
B.addEventListener('click',e=>{const b=e.target.closest('[data-sh]');if(!b)return;const k=b.dataset.sh;if(k==='share')share();if(k==='fit'&&route)CN.route.crew(route,true);if(k==='stop')CN.say('route.clear');
  if(k==='here'){const s=CN.selected(),x=s&&[...KNOWN,...D.homes,...D.rumors].find(x=>x.id===s.id),c=x?[x.lon,x.lat]:map.getCenter().toArray();CN.say('point',{at:five(c),near:x&&(x.name||x.pc+"'s place")||near(c)});}});
function way(r){const fresh=r&&(!route||route.id!==r.id);route=r?{...r,color:who(r.by).color}:null;CN.crewWay=route;if(!CN.route)return;
  if(fresh&&mine&&r.by===me)CN.route.clear();mine=false;// your plan became the crew's route
  CN.routed&&CN.routed();const busy=fresh&&CN.asleep;CN.route.crew(route,fresh&&!busy);if(busy)CN.onWake=()=>route&&CN.route.crew(route,true);
  if(bar){bar.hidden=!route;if(route){bar.style.setProperty('--k',route.color);bar.innerHTML=CN.crewStrip(route);}}}

/* ---------- from the page ---------- */
let last=null;
ON.crew=m=>{me=String(m.me||'');gm=!!m.gm;on=!!m.on;people={};Object.entries(m.people||{}).forEach(([id,p])=>{people[id]={name:String(p.name||'').slice(0,40)||'Someone',color:/^#[0-9a-f]{6}$/i.test(p.color||'')?p.color:'#eceef1',face:/^data:image\//.test(p.face||'')?p.face:''};});buttons();if(!on){arm(null);last=null;way(null);CN.markers&&CN.markers.share(null);}else if(last)ON.shared(last);};
ON.shared=m=>{if(!on){last=m;return;}last=m;CN.markers&&CN.markers.share(Array.isArray(m.pins)?m.pins:[],{me,gm,name:id=>who(id).name});way(m.route||null);};
};
