/* Finding your way: the "you're looking at" sign, directions in words, and your own markers. Loaded after the map. */
window.CITINET_GUIDE=function(CN){
"use strict";
const {map,D,G,esc,crumb,dbody,drawer,openDrawer}=CN,$=id=>document.getElementById(id);
const MY=111320,MX=MY*Math.cos(40.741*Math.PI/180),gap=(a,b)=>Math.hypot((a[0]-b[0])*MX,(a[1]-b[1])*MY);
const LM=(D.landmarks||[]).map(l=>({...l,p:[l.lon,l.lat]}));

/* ---------- which zone is this ---------- */
const polys=G.districts.features.map(f=>({id:f.properties.id,p:(f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates]).map(r=>{const b=[1e9,1e9,-1e9,-1e9];r[0].forEach(([x,y])=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);});return {r,b};})}));
const inside=(p,r)=>{let c=false;r.forEach(g=>{for(let i=0,j=g.length-1;i<g.length;j=i++){const a=g[i],b=g[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}});return c;};
const zoneAt=q=>{for(const z of polys)for(const {r,b} of z.p)if(q[0]>=b[0]&&q[0]<=b[2]&&q[1]>=b[1]&&q[1]<=b[3]&&inside(q,r))return z.id;return null;};
CN.zoneAt=zoneAt;
const nearest=(q,list,max)=>{let best=null,d=max;list.forEach(x=>{const g=gap(q,x.p||[x.lon,x.lat]);if(g<d){d=g;best=x;}});return best&&{x:best,d};};

/* ---------- directions in words ---------- */
// in Manhattan people say uptown and downtown; everywhere else north and south
const manhattan=q=>['ledger','neonward','velvet','crownspine'].includes(zoneAt(q))&&q[0]<-73.94&&!(q[1]<40.7005);
const EIGHT=['east','northeast','north','northwest','west','southwest','south','southeast'];
function side(from,to){const a=Math.atan2((to[1]-from[1])*MY,(to[0]-from[0])*MX)*180/Math.PI;
  if(manhattan(from)&&manhattan(to)){const g=((a+29)%360+360)%360;return g>=45&&g<135?'uptown from':g>=225&&g<315?'downtown from':g<45||g>=315?'east of':'west of';}
  return EIGHT[Math.round(((a%360)+360)%360/45)%8]+' of';}
const meters=d=>d<950?Math.max(50,Math.round(d/50)*50)+' m':(d/1000).toFixed(1)+' km';
const the=n=>/^(The|Empire|Washington|Grand|OmniFeed|Continuity|Arasaka|Zyrex|Halcyon|St\.|Crown|Militech|Big|Yankee|Concourse|EMBERS|Utica|Flatbush|Jamaica|Jackson|Flushing|Kennedy|LaGuardia|Fresh)/.test(n)&&n!=='Empire State Building'?n.replace(/^The /,'the '):'the '+n;
const lower=n=>n.replace(/, .*/,'');
function anchor(q,skip,max=2600){let best=null,s=1e9;LM.forEach(l=>{if(l.id===skip)return;const d=gap(q,l.p),v=d*(l.size===1?.65:l.size===2?1:1.35);if(d<max&&v<s){s=v;best={x:l,d};}});return best;}
CN.where=(lon,lat,skip)=>{const q=[lon,lat],a=anchor(q,skip),out=[];
  if(a)out.push(a.d<90?`Right beside <a data-mark="${a.x.id}">${esc(the(lower(a.x.name)))}</a>.`:`${meters(a.d)} ${side(a.x.p,q)} <a data-mark="${a.x.id}">${esc(the(lower(a.x.name)))}</a>.`);
  let st=null,d=2200;G.stations.features.forEach(s=>{const g=gap(q,s.geometry.coordinates);if(g<d){d=g;st=s;}});
  if(st)out.push(`${Math.max(1,Math.round(d*1.25/80))} min walk from ${esc(st.properties.n)} station (${esc(st.properties.r)}).`);
  return out.join('<br>');};
CN.short=q=>{const a=anchor(q,null,2600);return a?(a.d<90?'At '+the(lower(a.x.name)):`${meters(a.d)} ${side(a.x.p,q)} ${the(lower(a.x.name))}`):'';};
CN.zoneAt=zoneAt;
// landmarks you go past on a route, in order
CN.passes=(segs,toLL,from,to,reach)=>{const seen=new Map();let run=0;segs.forEach(s=>{for(let i=1;i<s.pts.length;i++){const a=s.pts[i-1],b=s.pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/120));for(let j=0;j<n;j++){const q=toLL([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);LM.forEach(m=>{const g=gap(q,m.p);if(g<reach&&(!seen.has(m)||g<seen.get(m).g))seen.set(m,{g,at:run+l*j/n});});}run+=l;}});
  const all=[...seen].filter(([m])=>m.id!==from.id&&m.id!==to.id&&gap(m.p,[from.lon,from.lat])>200&&gap(m.p,[to.lon,to.lat])>200);
  return all.sort((a,b)=>a[0].size-b[0].size||a[1].g-b[1].g).slice(0,5).sort((a,b)=>a[1].at-b[1].at).map(x=>x[0]);};

/* ---------- the sign at the top: where you're looking ---------- */
const here=$('here'),hoods=D.neighborhoods||[];let shown='';
function sign(){const c=seen(),q=[c.lng,c.lat],zm=map.getZoom();let html='<b>NEW YORK</b><span>pick a zone</span>',key='all',color='';const on=CN.selected&&CN.selected();
  if(on&&on.kind==='district'&&zm<13){const d=D.districts[on.id];key='sel'+on.id;color=d.color;html=`<img src="img/logo-${on.id}.webp" alt="" width="26" height="26"><b>${esc(d.name)}</b>`;}
  else 
if(zm>=11.7){const z=zoneAt(q);if(z){const h=zm>=13?nearest(q,hoods.filter(n=>n.district===z),1100):null,l=zm>=13.6&&anchor(q,null,700);color=D.districts[z].color;
    const sub=l?'by '+the(lower(l.x.name)):h?h.x.name:'';key=z+sub;html=`<img src="img/logo-${z}.webp" alt="" width="26" height="26"><b>${esc(D.districts[z].name)}</b>${sub?`<span>${esc(sub)}</span>`:''}`;}
    else if(zm>=13.8){key='water';const l=anchor(q,null,900);html=`<b>ON THE WATER</b>${l?`<span>by ${esc(the(lower(l.x.name)))}</span>`:''}`;key+=l?l.x.id:'';}}
  if(key!==shown){shown=key;here.innerHTML=html;CN.signed&&CN.signed(here.querySelector('b').textContent,(here.querySelector('span')||{}).textContent||'');here.style.setProperty('--c',color||'var(--chrome-dim)');}}
map.on('moveend',sign);new MutationObserver(sign).observe(drawer,{attributes:true,attributeFilter:['class']});sign();here.hidden=false;
$('jumpList').innerHTML=Object.keys(D.districts).map(z=>`<button data-z="${z}" style="--c:${D.districts[z].color}"><img src="img/logo-${z}.webp" alt="" width="58" height="58">${esc(D.districts[z].name)}</button>`).join('');
here.onclick=()=>CN.togglePop(here,$('jumpPop'));
$('jumpList').addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(!b)return;CN.togglePop(here,$('jumpPop'),false);CN.select('district',b.dataset.z,true);});

/* ---------- markers ---------- */
const TYPES={meet:['MEET','#6df2b0','M12 4v16M5 9l7-5 7 5M6 20h12'],target:['TARGET','#ff5fae','M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],danger:['DANGER','#ff5a4d','M12 4l9 16H3zM12 10v4M12 17v.01'],ride:['RIDE','#ffd166','M4 16v-3l2-5h12l2 5v3zM7 16v2M17 16v2M4 13h16'],stash:['STASH','#c8a2ff','M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8'],note:['NOTE','#dfe9f3','M6 4h12v16l-6-4-6 4z']};
let S={crew:{},pins:[]},saved=true;
const num=(v,a,b)=>typeof v==='number'&&v>=a&&v<=b,okLL=p=>Array.isArray(p)&&num(p[0],-74.6,-73.4)&&num(p[1],40.3,41.1);
function clean(o){const r={crew:{},pins:[]};if(!o||typeof o!=='object')return r;
  D.homes.forEach(h=>{const p=o.crew&&o.crew[h.id];if(okLL(p))r.crew[h.id]=[+p[0].toFixed(5),+p[1].toFixed(5)];});
  (Array.isArray(o.pins)?o.pins:[]).slice(0,40).forEach((p,i)=>{if(p&&okLL(p.p)&&TYPES[p.t])r.pins.push({id:'pin-'+Date.now().toString(36)+i+Math.floor(Math.random()*1e4),t:p.t,n:String(p.n||'').slice(0,40),p:[+p.p[0].toFixed(5),+p.p[1].toFixed(5)]});});return r;}
try{S=clean(JSON.parse(localStorage.getItem('cn-markers')||'null'));}catch(_){}
const save=()=>{if(crew){clearTimeout(tell);tell=setTimeout(sync,250);return;}try{localStorage.setItem('cn-markers',JSON.stringify(S));saved=true;}catch(_){saved=false;}};
let open=null,offer=null;
/* inside a page that shares (share.js) the markers belong to the crew: the page keeps them, this only sends what you changed and draws what comes back */
let crew=null,tell=0;const flatPins=()=>Object.fromEntries([...Object.keys(S.crew).map(id=>['pc-'+id,{id:'pc-'+id,type:'crew',n:'',p:S.crew[id]}]),...S.pins.map(x=>[x.id,{id:x.id,type:x.t,n:x.n.trim(),p:x.p}])]);
function sync(){clearTimeout(tell);tell=0;if(!crew)return;const now=flatPins();Object.keys(now).forEach(id=>{if(JSON.stringify(now[id])!==JSON.stringify(crew.had[id]))CN.say('pin.save',{pin:now[id]});});Object.keys(crew.had).forEach(id=>{if(!now[id])CN.say('pin.del',{id});});crew.had=now;}
const byOf=id=>crew&&crew.by[S.crew[id]?'pc-'+id:id],may=id=>!crew||crew.gm||byOf(id)===crew.me||id===crew.me||!byOf(id);
const placed=id=>{const b=crew&&byOf(id);return b?`<div class="note">Placed by ${esc(crew.name(b))}. Everyone in the crew sees it and can move it.</div>`:'';};
function shareCrew(list,o){if(!list){if(crew){crew=null;S={crew:{},pins:[]};try{S=clean(JSON.parse(localStorage.getItem('cn-markers')||'null'));}catch(_){}draw();}return;}
  if(tell)sync();crew={...o,by:{},had:{}};S={crew:{},pins:[]};list.forEach(x=>{crew.by[x.id]=x.by;if(x.t==='crew'){if(D.homes.some(h=>'pc-'+h.id===x.id))S.crew[x.id.slice(3)]=x.p;}else if(TYPES[x.t])S.pins.push({id:x.id,t:x.t,n:x.n,p:x.p});});crew.had=flatPins();draw(drag&&drag.on?drag:undefined);
  const m=dbody.querySelector('.mkp');if(m&&open&&drawer.classList.contains('on')&&!m.contains(document.activeElement)){if(open==='all'||where(open))panel(open);else if(CN.held==='quick')CN.closeDrawer();else panel('all');}}
const pinName=p=>p.n||TYPES[p.t][0][0]+TYPES[p.t][0].slice(1).toLowerCase();
const glyph=t=>`<svg viewBox="0 0 24 24"><path d="${TYPES[t][2]}"/></svg>`;
// markers are part of the map itself: the same six-sided pin as the listed places, dark inside, a size smaller, and underneath them
const HEX='M36 6 58.5 19 58.5 45 36 58 13.5 45 13.5 19Z',pinSVG=(c,inner)=>`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="88" viewBox="0 0 72 88"><path d="M36 56V80" stroke="#01050b" stroke-width="6" stroke-linecap="round"/><path d="M36 56V80" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><circle cx="36" cy="82" r="4.6" fill="${c}" stroke="#01050b" stroke-width="2.5"/><path d="${HEX}" fill="none" stroke="#01050b" stroke-width="9" stroke-linejoin="round"/><path d="${HEX}" fill="#071425" stroke="${c}" stroke-width="3.4" stroke-linejoin="round"/>${inner}</svg>`;
const image=(id,svg)=>new Promise(ok=>{const i=new Image();i.onload=()=>{if(!map.hasImage(id))map.addImage(id,i,{pixelRatio:2});ok();};i.onerror=ok;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);});
Object.keys(TYPES).forEach(t=>image('mine-'+t,pinSVG(TYPES[t][1],`<g transform="translate(19.8 15.8) scale(1.35)" fill="none" stroke="${TYPES[t][1]}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="${TYPES[t][2]}"/></g>`)));
D.homes.forEach(h=>image('mine-'+h.id,pinSVG(h.color,`<text x="36" y="42.5" text-anchor="middle" font-family="Rajdhani,Arial,sans-serif" font-weight="700" font-size="30" fill="${h.color}">${esc(h.pc[0])}</text>`)));
map.addSource('mine',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
const zm=(...a)=>['interpolate',['linear'],['zoom'],...a];
map.addLayer({id:'mine',type:'symbol',source:'mine',layout:{'icon-image':['get','img'],'icon-anchor':'bottom','icon-size':zm(9,.5,11.3,.72,14,.9,16.5,1.1),'icon-offset':['case',['==',['get','aside'],1],['literal',[-36,0]],['literal',[0,0]]],'icon-allow-overlap':true,'icon-ignore-placement':true,
  'text-field':['step',['zoom'],'',12.6,['get','name']],'text-font':['Rajdhani SemiBold'],'text-size':zm(12.6,11.5,16,13),'text-variable-anchor-offset':['literal',['top',[0,.3],'right',[-1.3,-1.8],'left',[1.3,-1.8]]],'text-justify':'auto','text-optional':true,'text-max-width':12},
  paint:{'text-color':['get','c'],'text-halo-color':'#02060d','text-halo-width':2}},map.getLayer('pins')?'pins':undefined);
const all=()=>[...D.homes.filter(h=>S.crew[h.id]).map(h=>({id:h.id,p:S.crew[h.id],c:h.color,img:'mine-'+h.id,name:h.pc})),...S.pins.map(x=>({id:x.id,p:x.p,c:TYPES[x.t][1],img:'mine-'+x.t,name:pinName(x)}))];
const spot=[...D.places,...D.homes].map(x=>[x.lon,x.lat]);
function draw(moving){map.getSource('mine').setData({type:'FeatureCollection',features:all().map(m=>{const p=moving&&moving.id===m.id?moving.p:m.p;return {type:'Feature',properties:{id:m.id,c:m.c,img:m.img,name:m.name,aside:!(moving&&moving.id===m.id)&&spot.some(q=>gap(q,p)<45)?1:0},geometry:{type:'Point',coordinates:p}};})});}
// the middle of the part of the map you can see (the panel covers the rest)
function seen(){const p=CN.visible(),b=map.getContainer();return map.unproject([(p.left+b.clientWidth-p.right)/2,(p.top+b.clientHeight-p.bottom)/2]);}
// ...a little to the side if a marker already stands there
const mid=()=>{let c=seen();const near=all().map(m=>map.project(m.p));for(let i=0;i<8;i++){const a=map.project(c);if(!near.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<44))break;a.x+=50;c=map.unproject(a);}return [+c.lng.toFixed(5),+c.lat.toFixed(5)];};
function add(t,p,n=''){if(S.pins.length>=40)return;const x={id:'pin-'+Date.now().toString(36)+Math.floor(Math.random()*1e4),t,n,p};S.pins.push(x);save();draw();return x;}
const link=()=>location.href.split('#')[0]+'#markers='+btoa(unescape(encodeURIComponent(JSON.stringify({crew:S.crew,pins:S.pins.map(({t,n,p})=>({t,n,p}))})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const crewBtn=p=>`<button class="btn rbtn" data-crew="${p[0]},${p[1]}">TIME FOR THE CREW</button>`;
const routeBtns=id=>`<button class="btn rbtn main" data-route="to>${id}">ROUTE TO HERE</button><button class="btn rbtn" data-route="from>${id}">FROM HERE</button>`;
function panel(id){CN.reset();open=id;const x=S.pins.find(p=>p.id===id),h=D.homes.find(p=>p.id===id);let s='';
  if(x){crumb.innerHTML='<a data-k="all">MARKERS</a> › '+TYPES[x.t][0];
    s=`<div class="kicker">MARKER</div><label class="mname"><span>Name</span><input id="mkName" maxlength="40" value="${esc(x.n)}" placeholder="${esc(TYPES[x.t][0])}"></label>${types(x.t,'type')}
      <div class="list"><h5>WHERE IT IS</h5><div class="find">${CN.where(x.p[0],x.p[1])}</div></div>${placed(id)}<div class="note">Drag the marker to move it.</div><div class="actions">${routeBtns(id)}${crewBtn(x.p)}${may(id)?'<button class="btn" data-k="del">DELETE</button>':''}</div><div class="crewout"></div>`;}
  else if(h&&S.crew[id]){crumb.innerHTML='<a data-k="all">MARKERS</a> › CREW';const p=S.crew[id];
    s=`<div class="kicker">CREW MARKER</div><h2 style="color:${h.color}">${esc(h.pc)}</h2><div class="list"><h5>WHERE THEY ARE</h5><div class="find">${CN.where(p[0],p[1])}</div></div>${placed(id)}<div class="note">Drag the marker to move ${esc(h.pc)}.</div><div class="actions">${routeBtns(id)}${may(id)?'<button class="btn" data-k="home">SEND HOME</button>':''}</div>`;}
  else{open='all';crumb.textContent='CITINET::MARKERS';const n=S.pins.length+Object.keys(S.crew).length;
    s=`<h2>Markers</h2>${offer?`<div class="street-word"><small>SHARED WITH YOU</small>This link holds ${offer.pins.length+Object.keys(offer.crew).length} markers.<div class="actions"><button class="btn" data-k="take">SHOW THEM</button><button class="btn" data-k="skip">NOT NOW</button></div></div>`:''}
      <div class="ptext">Add one, then drag it where you want it. You can also hold a spot on the map, or tap a building.</div>${types('','add')}
      <div class="list"><h5>CREW</h5>${D.homes.map(m=>`<div class="row" data-k="${S.crew[m.id]?'open':'place'}" data-id="${m.id}" style="--c:${m.color}"><span class="sw"></span>${esc(m.pc)}<span class="meta">${S.crew[m.id]?esc(CN.short(S.crew[m.id])):'PUT ON MAP'}</span></div>`).join('')}</div>
      ${S.pins.length?`<div class="list"><h5>${crew?'MARKERS':'YOUR MARKERS'}</h5>${S.pins.map(p=>`<div class="row" data-k="open" data-id="${p.id}" style="--c:${TYPES[p.t][1]}"><span class="sw"></span>${esc(pinName(p))}<span class="meta">${esc(CN.short(p.p))}</span></div>`).join('')}</div>`:''}
      ${n&&(!crew||crew.gm)?`<div class="actions">${crew?'':'<button class="btn" data-k="share">COPY LINK WITH MARKERS</button>'}<button class="btn" data-k="clear">REMOVE ALL</button></div><div class="linkout"></div>`:''}
      <div class="note">${crew?'The whole crew sees these markers, and so does the stream.':saved?'Markers are saved on this device. Others only see them if you send the link.':'This browser does not save markers, so they are gone when you close the page.'}</div>`;}
  dbody.innerHTML=`<div class="mkp">${s}</div>`;dbody.scrollTop=0;openDrawer();}
const types=(cur,k)=>`<div class="mtypes">${Object.keys(TYPES).map(t=>`<button data-k="${k}" data-t="${t}" aria-pressed="${t===cur}" style="--c:${TYPES[t][1]}">${glyph(t)}${TYPES[t][0]}</button>`).join('')}</div>`;
function show(id){panel(id);const p=S.crew[id]||(S.pins.find(x=>x.id===id)||{}).p;if(p)map.easeTo({center:p,zoom:Math.max(map.getZoom(),13.5),padding:CN.visible()});}
let sure=false;
drawer.addEventListener('click',e=>{const t=e.target.closest('[data-k]');if(!t)return;const k=t.dataset.k,id=t.dataset.id;const x=S.pins.find(p=>p.id===open);if(k!=='clear')sure=false;
  if(k==='all')return panel('all');
  if(k==='open')return show(id);
  if(k==='add'){const n=add(t.dataset.t,mid());if(n)panel(n.id);return;}
  if(k==='type'&&x){x.t=t.dataset.t;save();draw();return panel(x.id);}
  if(k==='del'&&x){S.pins=S.pins.filter(p=>p!==x);save();draw();return panel('all');}
  if(k==='place'){S.crew[id]=mid();save();draw();return panel(id);}
  if(k==='home'){delete S.crew[open];save();draw();return panel('all');}
  if(k==='take'){const n=offer;offer=null;Object.assign(S.crew,n.crew);S.pins=[...S.pins,...n.pins].slice(0,40);save();draw();panel('all');const b=new maplibregl.LngLatBounds();[...Object.values(n.crew),...n.pins.map(p=>p.p)].forEach(p=>b.extend(p));if(!b.isEmpty())map.fitBounds(b,{bearing:CN.BEARING,padding:CN.pad(),maxZoom:14});return;}
  if(k==='skip'){offer=null;return panel('all');}
  if(k==='clear'){if(!sure){sure=true;t.textContent='TAP AGAIN TO REMOVE ALL';return;}sure=false;if(crew)return CN.say('pins.clear');S={crew:{},pins:[]};save();draw();return panel('all');}
  if(k==='share'){const l=link(),out=drawer.querySelector('.linkout'),see=()=>{out.style.display='block';out.textContent=l;};try{navigator.clipboard.writeText(l).then(()=>{t.textContent='COPIED';},see);}catch(_){see();}}});
crumb.addEventListener('click',e=>{if(e.target.closest('[data-k="all"]'))panel('all');});
dbody.addEventListener('input',e=>{if(e.target.id!=='mkName')return;const x=S.pins.find(p=>p.id===open);if(x){x.n=e.target.value.slice(0,40);save();draw();}});
$('pinBtn').hidden=false;$('pinBtn').onclick=()=>panel('all');
$('close').addEventListener('click',()=>open=null);
// drag a marker, or hold a spot on the map (or right-click) to drop one there
let hold=0,lastDrop=0,drag=null;const drop=(ll,touch)=>{if(touch&&crew&&CN.point)return CN.point(ll);if(CN.held==='quick')return;const x=add('note',[+ll.lng.toFixed(5),+ll.lat.toFixed(5)]);if(x){navigator.vibrate&&navigator.vibrate(15);panel(x.id);}};
const under=(pt,r)=>{const f=map.queryRenderedFeatures([[pt.x-r,pt.y-r],[pt.x+r,pt.y+r]],{layers:['mine']});return f.length?f[0].properties.id:null;};
const where=id=>S.crew[id]||(S.pins.find(x=>x.id===id)||{}).p;
function grab(e,r){const id=under(e.point,r);if(!id)return false;const a=map.project(where(id));drag={id,dx:a.x-e.point.x,dy:a.y-e.point.y,x:e.point.x,y:e.point.y,on:false,p:null};e.preventDefault();return true;}
function pull(e){if(!drag)return;if(!drag.on&&Math.hypot(e.point.x-drag.x,e.point.y-drag.y)<5)return;drag.on=true;map.getCanvas().style.cursor='grabbing';const q=map.unproject([e.point.x+drag.dx,e.point.y+drag.dy]);drag.p=[+q.lng.toFixed(5),+q.lat.toFixed(5)];draw(drag);}
function letGo(){if(!drag)return;const d=drag;drag=null;map.getCanvas().style.cursor='';if(!d.on||!d.p)return;CN.justDragged=Date.now();if(S.crew[d.id])S.crew[d.id]=d.p;else{const x=S.pins.find(x=>x.id===d.id);if(x)x.p=d.p;}save();draw();if(open===d.id||open==='all')panel(open);CN.route&&CN.route.moved(d.id);}
map.on('mousedown',e=>{if(e.originalEvent.button===0)grab(e,2);});map.on('mousemove',pull);window.addEventListener('mouseup',letGo);
map.on('mouseenter','mine',()=>{if(!drag)map.getCanvas().style.cursor='grab';});map.on('mouseleave','mine',()=>{if(!drag)map.getCanvas().style.cursor='';});
map.on('contextmenu',e=>{clearTimeout(hold);if(Date.now()-lastDrop<900)return;lastDrop=Date.now();drop(e.lngLat,e.originalEvent&&e.originalEvent.pointerType==='touch');});
map.on('touchstart',e=>{clearTimeout(hold);if(e.originalEvent.touches.length!==1){drag=null;return;}if(grab(e,9))return;hold=setTimeout(()=>{if(Date.now()-lastDrop<900)return;lastDrop=Date.now();drop(e.lngLat,true);},600);});
map.on('touchmove',e=>{clearTimeout(hold);if(drag&&e.originalEvent.touches.length===1){e.preventDefault();pull(e);}});map.on('touchend',letGo);
['touchend','touchcancel','dragstart','zoomstart'].forEach(k=>map.on(k,()=>clearTimeout(hold)));
CN.markers={points:()=>[...D.homes.filter(h=>S.crew[h.id]).map(h=>({id:h.id,name:h.pc+', on the map',lon:S.crew[h.id][0],lat:S.crew[h.id][1]})),...S.pins.map(p=>({id:p.id,name:pinName(p),lon:p.p[0],lat:p.p[1]}))],add,open:show,edit:panel,all:()=>S,link,types:TYPES,share:shareCrew,nameOf:id=>{const x=S.pins.find(p=>p.id===id);return x?pinName(x):'';},card:()=>open&&open!=='all'&&where(open)?{id:open,pin:S.pins.find(p=>p.id===open)||null,may:may(open),by:crew&&byOf(open)?crew.name(byOf(open)):'',near:CN.short(where(open))}:null};
function fromLink(){const m=(location.hash||'').match(/^#markers=([\w-]+)/);if(!m||m[1].length>8000)return;try{const o=clean(JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g,'+').replace(/_/g,'/'))))));if(o.pins.length||Object.keys(o.crew).length){offer=o;panel('all');}}catch(_){}}
draw();fromLink();window.addEventListener('hashchange',fromLink);
};
