/* Tap any building: a name and an address.
   Everything here is filler made from the building's position, so the same building always gives the same answer.
   Nothing in it is a listed place. Change or add lines freely; keep them short and specific. */
window.CITINET_REGISTER=function(CN){
"use strict";
const {map,D,esc,crumb,dbody,openDrawer}=CN,MY=111320,MX=MY*Math.cos(40.741*Math.PI/180);
function dice(a){let s=a|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const NAMES='Alder,Bexley,Calloway,Danforth,Ellery,Fenwick,Greer,Hallam,Ivers,Jessup,Lorimer,Maddox,Novak,Pruitt,Tremont,Ueda,Yoon,Zielinski,Marchetti,Delacroix,Oyelaran,Castellan,Lindqvist,Moreau,Petrov,Achebe,Haddad,Kowal,Navarro,Winthrop,Pemberton,Halloran,Tanaka,Morita,Hoshino,Lau,Cheung,Rossetti,Amato'.split(',');
// what a name ends in
const Z={
  crownspine:['House','Residences','Exchange','Plaza','Tower','Centre'],
  ledger:['Building','Chambers','House','Trust','Annex'],
  neonward:['Building','Arcade','Mansions','Court','Hotel'],
  velvet:['House','Mews','Studios','Rooms','Salon'],
  northwall:['Houses','Row','Block','Court','Terrace'],
  scrapwick:['Works','Garage','Sheds','Yard','Depot'],
  harborline:['Warehouse','Stores','Sheds','Terminal','Building'],
  grid:['Houses','Block','Court','Towers','Terrace'],
  verge:['House','Landing','Cabin','Store','Shed']
};
/* the street a building stands on, and the next one over */
const segs=(window.CITINET_STREETS.features||[]).filter(f=>f.properties.n&&f.properties.n!=='UNNAMED ST'&&!/PATH|GREENWAY|TRAIL|FOOTBRIDGE|EXIT|RAMP|ENTRANCE/.test(f.properties.n)&&(f.properties.k==='minor'||f.properties.k==='major')).map(f=>({n:f.properties.n,p:f.geometry.type[0]==='M'?f.geometry.coordinates:[f.geometry.coordinates]}));
function streets(lon,lat){const best=new Map(),X=v=>(v[0]-lon)*MX,Y=v=>(v[1]-lat)*MY;segs.forEach(s=>s.p.forEach(l=>{let run=0;for(let i=1;i<l.length;i++){const ax=X(l[i-1]),ay=Y(l[i-1]),dx=X(l[i])-ax,dy=Y(l[i])-ay,q=dx*dx+dy*dy;if(!q)continue;const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/q)),d=Math.hypot(ax+t*dx,ay+t*dy);if(d<320){const b=best.get(s.n);if(!b||d<b.d)best.set(s.n,{n:s.n,d,at:run+t*Math.sqrt(q),side:ax*dy-ay*dx>0?1:0});}run+=Math.sqrt(q);}}));
  return [...best.values()].sort((a,b)=>a.d-b.d);}
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const nice=n=>n.replace(/\s+/g,' ').toLowerCase().split(' ').map(w=>/^\d+$/.test(w)?ord(+w):w[0].toUpperCase()+w.slice(1)).join(' ');
function address(b){const s=streets(b.lon,b.lat);if(!s.length)return ['No street address','Reach it by water'];const a=s[0],cross=s.find(x=>x.n!==a.n&&x.d<240&&/^[EW] \d/.test(x.n)!==/^[EW] \d/.test(a.n))||s[1];
  // numbered streets in Manhattan count outward from Fifth Avenue
  const fifth=Math.abs((b.lon+73.9857)*MX*Math.cos(29*Math.PI/180)-(b.lat-40.7484)*MY*Math.sin(29*Math.PI/180)),no=Math.max(1,Math.round((/^[EW] \d/.test(a.n)?fifth/2.95:a.at/3.1+4)/2)*2+a.side);
  return [`${no} ${nice(a.n)}`,cross?`near ${nice(cross.n)}`:''];}
CN.register=i=>{const b=CN.building(i);if(!b)return null;const r=dice(Math.round(b.x)*7919+Math.round(b.y)*104729),P=a=>a[r()*a.length|0],[a1,a2]=address(b),nm=P(NAMES),kind=b.mega?'Megabuilding':P(Z[b.zone]);
  return {...b,name:b.mega?`${nm} Megabuilding`:r()<.22?a1:`${nm} ${kind}`,address:a1,near:a2};};
let openAt=null;
CN.openBuilding=i=>{const b=CN.register(i);if(!b)return;CN.reset();openAt=i;const d=D.districts[b.zone];crumb.textContent='CITINET::BUILDING REGISTER';
  dbody.innerHTML=`<div class="bld"><div class="kicker">BUILDING REGISTER <span class="chip" data-go-district="${b.zone}" style="--c:${d.color}">${esc(d.code)} ${esc(d.name.toUpperCase())}</span></div><h2>${esc(b.name)}</h2><div class="tagline" style="--c:${d.color}">${esc(b.name===b.address?b.near:b.address+(b.near?', '+b.near:''))}</div>
    <div class="list"><h5>HOW TO FIND IT</h5><div class="find">${CN.where?CN.where(b.lon,b.lat):''}</div></div>
    <div class="actions">${CN.route?'<button class="btn rbtn main" data-b="to">ROUTE TO HERE</button>':''}<button class="btn" data-b="pin">PUT A MARKER HERE</button><button class="btn rbtn" data-crew="${b.lon.toFixed(5)},${b.lat.toFixed(5)}">TIME FOR THE CREW</button></div><div class="crewout"></div></div>`;
  dbody.scrollTop=0;openDrawer();CN.frame&&CN.frame(b,[b.name,(b.name===b.address?b.near:b.address).toUpperCase()]);map.easeTo({center:[b.lon,b.lat],zoom:Math.max(map.getZoom(),15.4),padding:CN.visible(),duration:600});};
dbody.addEventListener('click',e=>{const t=e.target.closest('[data-b]');if(!t||openAt===null)return;const b=CN.register(openAt),p=[+b.lon.toFixed(5),+b.lat.toFixed(5)];
  if(t.dataset.b==='pin'&&CN.markers){const m=CN.markers.add('note',p,b.name.slice(0,40));if(m)CN.markers.open(m.id);}
  if(t.dataset.b==='to'&&CN.route)CN.route.to({id:'@pt',name:b.name,lon:b.lon,lat:b.lat});});
// the light on the building goes out when another panel opens
new MutationObserver(()=>{if(openAt!==null&&!dbody.querySelector('.bld')){openAt=null;CN.frame&&CN.frame(null);}}).observe(dbody,{childList:true});
new MutationObserver(()=>{if(openAt!==null&&!CN.drawer.classList.contains('on')){openAt=null;CN.frame&&CN.frame(null);}}).observe(CN.drawer,{attributes:true,attributeFilter:['class']});
};
