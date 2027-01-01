/* Route planner: car, transit, on foot and AV. Uses roads.js. Speeds and waits are game numbers: change them here. */
window.CITINET_ROUTES=function(CN){
"use strict";
const {map,D,G,places,esc,select,openDrawer,pad,drawer,dbody,crumb}=CN;
const RULES={
  day:  {road:[4.2,6.2,14,9],wait:240,ferryWait:480},   // metres per second on: small street, avenue, expressway, bridge
  night:{road:[6.5,9.5,21,14],wait:660,ferryWait:1080},
  walk:1.35, corner:4, cab:180, ride:10.5, stop:28, ferry:9, transfer:75, av:42, avBoard:300
};
const MODES={car:['CAR','#ffd166'],transit:['TRANSIT','#5ac9e6'],walk:['ON FOOT','#8ef0b0'],av:['AV','#ff7ad1']};
let R=null,net=null,loading=null,from=null,to=null,mode='car',time='day',res={},picking=null;

/* ---------- network ---------- */
function load(){return loading||(loading=new Promise((ok,no)=>{const s=document.createElement('script');s.src='roads.js';s.onload=()=>{try{build();ok();}catch(e){no(e);}};s.onerror=no;document.head.appendChild(s);}));}
let MX,MY=111320;const xy=(lon,lat)=>[(lon-R.o[0])*MX,(lat-R.o[1])*MY],ll=p=>[R.o[0]+p[0]/MX,R.o[1]+p[1]/MY];
function build(){R=window.CITINET_ROADS;MX=MY*Math.cos(R.o[1]*Math.PI/180);
  const n=R.N.length/2,X=new Float32Array(n),Y=new Float32Array(n);let x=0,y=0;for(let i=0;i<n;i++){x+=R.N[2*i];y+=R.N[2*i+1];X[i]=x;Y[i]=y;}
  const E=R.E,ea=[],eb=[],off=[];let a=0;for(let i=0;i<E.length;i+=6+E[i+5]){a+=E[i+1];ea.push(a);eb.push(a+E[i]);off.push(i);}
  const m=ea.length,deg=new Uint32Array(n+1);for(let e=0;e<m;e++){deg[ea[e]+1]++;deg[eb[e]+1]++;}for(let i=0;i<n;i++)deg[i+1]+=deg[i];
  const at=deg.slice(),adj=new Uint32Array(2*m);for(let e=0;e<m;e++){adj[at[ea[e]]++]=e;adj[at[eb[e]]++]=e;}
  // small grid to find the corner closest to a point
  const g=new Map();for(let i=0;i<n;i++){const k=Math.floor(X[i]/300)*1000+Math.floor(Y[i]/300);const q=g.get(k);q?q.push(i):g.set(k,[i]);}
  net={n,X,Y,ea,eb,off,deg,adj,g};}
const usable=(k,foot)=>foot?k!==2:k!==4;
function nearest(p,foot){const cx=Math.floor(p[0]/300),cy=Math.floor(p[1]/300);let b=-1,bd=1e12;
  for(let r=0;r<40;r++){for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;(net.g.get((cx+i)*1000+cy+j)||[]).forEach(v=>{const d=(net.X[v]-p[0])**2+(net.Y[v]-p[1])**2;if(d>=bd)return;for(let q=net.deg[v];q<net.deg[v+1];q++)if(usable(R.E[net.off[net.adj[q]]+3],foot)&&(foot||R.E[net.off[net.adj[q]]+3]<2)){b=v;bd=d;return;}});}if(b>=0&&(r*300)**2>bd)break;}
  return b;}
class Heap{constructor(){this.k=[];this.v=[];}get size(){return this.k.length;}
  push(k,v){const K=this.k,V=this.v;let i=K.length;K.push(k);V.push(v);while(i){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p;}K[i]=k;V[i]=v;}
  pop(){const K=this.k,V=this.v,top=[K[0],V[0]],k=K.pop(),v=V.pop(),n=K.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c;}K[i]=k;V[i]=v;}return top;}}
/* A*: the quickest way over the streets. Returns {t seconds, d metres, pts, legs:[name,metres]} */
function road(pa,pb,foot){const s=nearest(pa,foot),t=nearest(pb,foot);if(s<0||t<0)return null;
  const {X,Y,deg,adj,ea,eb,off,n}=net,E=R.E,v=foot?[RULES.walk,RULES.walk,1,RULES.walk,RULES.walk]:[...RULES[time].road,1],top=foot?RULES.walk:Math.max(...v);
  const cost=new Float32Array(n).fill(1e9),via=new Int32Array(n).fill(-1),done=new Uint8Array(n),h=i=>Math.hypot(X[i]-X[t],Y[i]-Y[t])/top,q=new Heap();cost[s]=0;q.push(h(s),s);
  while(q.size){const [,i]=q.pop();if(done[i])continue;done[i]=1;if(i===t)break;
    for(let a=deg[i];a<deg[i+1];a++){const e=adj[a],o=off[e],k=E[o+3];if(!usable(k,foot))continue;const j=ea[e]===i?eb[e]:ea[e];if(done[j])continue;const c=cost[i]+E[o+4]/v[k]+(foot||k===2?0:RULES.corner);if(c<cost[j]){cost[j]=c;via[j]=e;q.push(c+h(j),j);}}}
  if(!done[t])return null;
  const es=[];for(let i=t;i!==s;){const e=via[i];es.push([e,i]);i=ea[e]===i?eb[e]:ea[e];}es.reverse();
  const pts=[pa,[X[s],Y[s]]],legs=[];let d=0;es.forEach(([e,end])=>{const o=off[e],L=E[o+5],mid=[];let x=X[ea[e]],y=Y[ea[e]];for(let i=0;i<L;i+=2){x+=E[o+6+i];y+=E[o+7+i];mid.push([x,y]);}if(ea[e]===end)mid.reverse();pts.push(...mid,[X[end],Y[end]]);
    d+=E[o+4];const nm=R.names[E[o+2]],l=legs[legs.length-1];l&&l[0]===nm?l[1]+=E[o+4]:legs.push([nm,E[o+4]]);});
  pts.push(pb);const stub=Math.hypot(pa[0]-X[s],pa[1]-Y[s])+Math.hypot(pb[0]-X[t],pb[1]-Y[t]);
  return {t:cost[t]+stub/RULES.walk*(foot?1:.35),d:d+stub,pts,legs};}

/* ---------- transit ---------- */
let tn=null;
function transitNet(){if(tn)return tn;const S=R.stops,at=S.map(()=>[]),ride=[];R.lines.forEach((l,li)=>l[3].forEach((e,ei)=>{ride.push([li,ei]);at[e[0]].push([li,ei,e[1]]);at[e[1]].push([li,ei,e[0]]);}));
  const near=S.map((s,i)=>S.map((o,j)=>[j,Math.hypot(s[1]-o[1],s[2]-o[2])]).filter(([j,d])=>j!==i&&(d<330||(S[j][0]===s[0]&&d<450))));return tn={at,near};}
function transit(pa,pb){const {at,near}=transitNet(),S=R.stops,Q=RULES[time];
  const reach=p=>S.map((s,i)=>[i,Math.hypot(s[1]-p[0],s[2]-p[1])]).sort((a,b)=>a[1]-b[1]).slice(0,10).map(([i,d])=>{const w=d*1.25/RULES.walk;return d>1700?[i,d*1.4/7+RULES.cab+240,'cab']:[i,w,'walk'];});
  const cost=new Map(),prev=new Map(),q=new Heap(),K=[],id=new Map();const key=(s,l)=>{const k=s+'|'+l;if(!id.has(k)){id.set(k,K.length);K.push([s,l]);}return id.get(k);};
  const go=(k,c,p,how)=>{if(c<(cost.get(k)??1e9)){cost.set(k,c);prev.set(k,[p,how]);q.push(c,k);}};
  reach(pa).forEach(([i,c,h])=>go(key(i,-1),c,-1,[h]));const out=new Map(reach(pb).map(x=>[x[0],x]));let best=1e9,end=-1;
  while(q.size){const [c,k]=q.pop();if(c>cost.get(k))continue;if(c>=best)break;const [s,l]=K[k];
    if(l<0){const o=out.get(s);if(o&&prev.get(k)[0]>=0&&c+o[1]<best){best=c+o[1];end=k;}
      new Set(at[s].map(e=>e[0])).forEach(li=>go(key(s,li),c+(R.lines[li][2]?Q.ferryWait:Q.wait),k,['wait']));near[s].forEach(([j,d])=>go(key(j,-1),c+d/RULES.walk+45,k,['change',d]));}
    else{at[s].forEach(([li,ei,j])=>{if(li!==l)return;const e=R.lines[li][3][ei],f=R.lines[li][2];go(key(j,li),c+e[2]/(f?RULES.ferry:RULES.ride)+(f?60:RULES.stop),k,['ride',li,ei]);});go(key(s,-1),c+RULES.transfer/3,k,['off']);}}
  if(end<0)return null;
  const ch=[];for(let k=end;k>=0;){const [p,h]=prev.get(k);ch.push([k,h]);k=p;}ch.reverse();
  const steps=[],segs=[];const link=(a,b,how,label)=>{const foot=how==='walk',r=road(a,b,foot);if(!r)return 0;segs.push({c:foot?MODES.walk[1]:MODES.car[1],dash:foot,pts:r.pts});const t=r.t+(foot?0:RULES.cab);steps.push({c:foot?MODES.walk[1]:MODES.car[1],k:foot?'WALK':'CAB',n:label,t,d:r.d});return t;};
  const sp=i=>[S[i][1],S[i][2]];let t=link(pa,sp(K[ch[0][0]][0]),ch[0][1][0],'to '+S[K[ch[0][0]][0]][0]);let cur=null;
  for(let i=1;i<ch.length;i++){const [k,h]=ch[i],[s]=K[k],dt=cost.get(k)-cost.get(ch[i-1][0]);t+=dt;
    if(h[0]==='wait'){const l=R.lines[K[k][1]];cur={c:l[1],k:l[2]?'FERRY':l[0],n:'',a:S[s][0],w:dt,t:dt,d:0,stops:0,badge:!l[2],ln:l};steps.push(cur);}
    if(h[0]==='ride'){const l=R.lines[h[1]],e=l[3][h[2]],p=[];for(let j=0;j<e[3].length;j+=2)p.push([e[3][j],e[3][j+1]]);if(e[1]!==s)p.reverse();segs.push({c:l[1],pts:p});cur.t+=dt;cur.d+=e[2];cur.stops++;cur.b=S[s][0];cur.n=l[2]?`${l[0]}: ${cur.a} to ${cur.b}`:`${cur.a} to ${cur.b}`;}
    if(h[0]==='change'){steps.push({c:MODES.walk[1],k:'CHANGE',n:'walk to '+S[s][0],t:dt,d:h[1]});segs.push({c:MODES.walk[1],dash:true,pts:[sp(K[ch[i-1][0]][0]),sp(s)]});}}
  const last=K[end][0];t+=link(sp(last),pb,out.get(last)[2],'to '+to.name);
  return {t,d:steps.reduce((a,s)=>a+s.d,0),steps,segs};}

/* ---------- zones and checkpoints on the way ---------- */
const polys=G.districts.features.map(f=>({id:f.properties.id,p:(f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates]).map(r=>{let b=[1e9,1e9,-1e9,-1e9];r[0].forEach(([x,y])=>{b=[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)];});return {r,b};})}));
const inside=(p,r)=>{let c=false;r.forEach(ring=>{for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}});return c;};
const zoneAt=q=>{for(const z of polys)for(const {r,b} of z.p)if(q[0]>=b[0]&&q[0]<=b[2]&&q[1]>=b[1]&&q[1]<=b[3]&&inside(q,r))return z.id;return null;};
function crossed(segs){const zs=[];let run=0,last=null;segs.forEach(s=>{for(let i=1;i<s.pts.length;i++){const a=s.pts[i-1],b=s.pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/150));for(let j=1;j<=n;j++){const z=zoneAt(ll([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]));if(!z)continue;if(z===last)run+=l/n;else{last=z;run=l/n;}if(run>250&&zs[zs.length-1]!==z)zs.push(z);}}});
  const ends=[from,to].map(e=>zoneAt([e.lon,e.lat]));if(ends[0]&&zs[0]!==ends[0])zs.unshift(ends[0]);if(ends[1]&&zs[zs.length-1]!==ends[1])zs.push(ends[1]);return zs;}
// trains run under a zone line: on transit only the zone where you get out counts
function checks(zs,under){if(under)return (D.checkpoints||[]).filter(c=>c.enter&&zs.length>1&&zs[zs.length-1]===c.enter);return (D.checkpoints||[]).filter(c=>zs.some((z,i)=>i&&(c.enter?z===c.enter:c.between.includes(z)&&c.between.includes(zs[i-1]))));}

/* ---------- plan ---------- */
function plan(){res={};if(!from||!to)return;const a=xy(from.lon,from.lat),b=xy(to.lon,to.lat);
  const c=road(a,b,false);if(c)res.car={t:c.t+RULES.cab,d:c.d,segs:[{c:MODES.car[1],pts:c.pts}],legs:c.legs};
  const w=road(a,b,true);if(w)res.walk={t:w.t,d:w.d,segs:[{c:MODES.walk[1],dash:true,pts:w.pts}],legs:w.legs};
  const p=transit(a,b);if(p&&(!res.walk||p.t<res.walk.t))res.transit=p;
  const d=Math.hypot(a[0]-b[0],a[1]-b[1]);res.av={t:d/RULES.av+RULES.avBoard,d,segs:[{c:MODES.av[1],pts:[a,b]}]};
  Object.entries(res).forEach(([k,r])=>{r.zones=crossed(r.segs);r.checks=k==='av'?[]:checks(r.zones,k==='transit');r.t+=r.checks.reduce((s,c)=>s+c.minutes*60,0);});
  if(!res[mode])mode='car';}
// where a route goes through a checkpoint: the first spot in the zone it guards
function gate(segs,c){let last=null;for(const s of segs)for(let i=1;i<s.pts.length;i++){const a=s.pts[i-1],b=s.pts[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/60));for(let j=1;j<=n;j++){const p=ll([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]),z=zoneAt(p);if(!z)continue;if(last&&z!==last&&(c.enter?z===c.enter:c.between.includes(z)&&c.between.includes(last)))return p;last=z;}}return null;}
const mins=t=>{const m=Math.max(1,Math.round(t/60));return m<60?m+' min':Math.floor(m/60)+' h '+('0'+m%60).slice(-2);};
const dist=d=>d<950?Math.round(d/50)*50+' m':(d/1000).toFixed(1)+' km';
const FULL={AV:'AVENUE',ST:'STREET',PL:'PLACE',RD:'ROAD',DR:'DRIVE',BLVD:'BOULEVARD',PKWY:'PARKWAY',EXPY:'EXPRESSWAY',BRG:'BRIDGE',SQ:'SQUARE',LN:'LANE',CT:'COURT',HWY:'HIGHWAY'};
const nice=n=>n.replace(/\s+/g,' ').split(' ').map((w,i)=>i&&FULL[w]?FULL[w]:w).join(' ').toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
// the crew's shared route: a finished line that came from whoever shared it. It stays under your own plan
let crew=null;const ends=e=>({...e,lon:e.p[0],lat:e.p[1]});
function draw(){const r=res[mode];map.getSource('route').setData({type:'FeatureCollection',features:[...(crew?crew.segs.map(s=>({type:'Feature',properties:{c:s.c||crew.color,dash:s.dash?1:0},geometry:{type:'LineString',coordinates:s.pts}})):[]),...(r?r.segs.map(s=>({type:'Feature',properties:{c:mode==='transit'&&!s.dash?s.c:CN.wayColor||'#ffc94d',dash:s.dash?1:0},geometry:{type:'LineString',coordinates:s.pts.map(ll)}})):[])]});
  const HOW={car:'BY CAR',transit:'BY TRANSIT',walk:'ON FOOT',av:'BY AV'};
  if(CN.showRoute)CN.showRoute(r?{pts:r.segs.flatMap(s=>s.pts.map(ll)),time:mins(r.t),dist:dist(r.d).toUpperCase(),how:HOW[mode],start:from,end:to,gates:r.checks.map(c=>({at:gate(r.segs,c),min:c.minutes})).filter(g=>g.at)}:crew?{pts:crew.segs.flatMap(s=>s.pts),time:crew.time,dist:crew.dist.toUpperCase(),how:HOW[crew.mode],start:ends(crew.from),end:ends(crew.to),gates:crew.gates}:null);
  chip();}
function fit(){const r=res[mode];if(!r)return;const b=new maplibregl.LngLatBounds();r.segs.forEach(s=>s.pts.forEach(p=>b.extend(ll(p))));map.fitBounds(b,{bearing:CN.BEARING,pitch:CN.pitch?CN.pitch(13):0,padding:(p=>({top:p.top+(CN.phone&&to&&from&&to.lat>from.lat?80:30),bottom:p.bottom+30,left:p.left+20,right:p.right+20}))(pad()),maxZoom:15.4});}
const chipEl=document.getElementById('routechip');
function chip(){const r=res[mode];chipEl.classList.toggle('on',!!r&&!(drawer.classList.contains('on')&&dbody.querySelector('.rt')));if(r)chipEl.innerHTML=`<b>${MODES[mode][0]} · ${mins(r.t)}</b> ${esc(from.name)} › ${esc(to.name)}`;}

/* ---------- panel ---------- */
const LMS=D.landmarks||[];
const points=()=>[...D.homes.map(h=>({id:'home:'+h.id,name:h.pc+"'s place",lon:h.lon,lat:h.lat})),...places.map(p=>({id:p.id,name:p.name,lon:p.lon,lat:p.lat})),...LMS.map(p=>({id:p.id,name:p.name,lon:p.lon,lat:p.lat})),...(CN.markers?CN.markers.points():[])];
const find=id=>points().find(p=>p.id===id);
// choose a place by typing, or with one tap: crew, your markers, or a point on the map
let slot='from',typed='';
const colour=id=>{const h=D.homes.find(h=>'home:'+h.id===id);return h?h.color:'';};
function quick(){const own=CN.markers?CN.markers.points().slice(0,8):[],b=(id,n,c)=>`<button data-pick="${esc(id)}" style="--c:${c||'var(--line)'}">${esc(n)}</button>`;
  return `<div class="rquick"><small>${slot==='from'?'START AT':'GO TO'}</small>${D.homes.map(h=>b('home:'+h.id,h.pc+"'s place",h.color)).join('')}${own.map(p=>b(p.id,p.name,'#6df2b0')).join('')}<button data-pick="@map" style="--c:#ffd166">Tap the map</button></div>`;}
function found(){const f=typed.trim().toLowerCase();if(!f)return '';const has=p=>p.name.toLowerCase().includes(f),first=p=>p.name.toLowerCase().replace(/^the /,'').startsWith(f)?0:1;
  const l=points().filter(has).sort((a,b)=>first(a)-first(b)||a.name.localeCompare(b.name)).slice(0,8);
  return `<div class="rfound">${l.map(p=>{const q=places.find(x=>x.id===p.id)||LMS.find(x=>x.id===p.id);return `<div class="row" data-pick="${esc(p.id)}">${esc(p.name)}<span class="meta">${q?esc((D.districts[q.district]||{}).name||''):''}</span></div>`;}).join('')||'<div class="note">Nothing with that name.</div>'}</div>`;}
const pickList=()=>picking?'<div class="rquick"><small>TAP A POINT ON THE MAP</small><button data-pick="@stop">Never mind</button></div>':!typed&&from&&to?'':typed?found():quick();
function setEnd(id){typed='';if(id==='@stop'){picking=null;panel();return;}if(id==='@map'){picking=slot;panel();return;}picking=null;const p=find(id)||null;if(slot==='from')from=p;else to=p;slot=!from?'from':'to';update();}
function steps(r){const row=(c,k,n,m)=>`<div class="rstep" style="--c:${c}"><i>${esc(k)}</i><span>${esc(n)}</span><em>${m}</em></div>`;
  if(r.steps)return r.steps.map(s=>row(s.c,s.k,s.n+(s.stops?`, ${s.stops} ${s.stops===1?'stop':'stops'}`:''),mins(s.t))).join('');
  if(!r.legs)return row(MODES.av[1],'FLY','Rooftop to rooftop',dist(r.d));
  const L=[];r.legs.forEach(([n,d])=>{const l=L[L.length-1];if(l&&l[0]===n)l[1]+=d;else if(d<90&&l)l[1]+=d;else L.push([n,d]);});
  return L.map(([n,d],i)=>row(MODES[mode][1],i?'THEN':'START',n==='UNNAMED ST'?'Service road':nice(n),dist(d))).join('');}
function passes(r){if(mode==='transit'||!CN.passes)return '';const l=CN.passes(r.segs,ll,from,to,mode==='walk'?260:450);return l.length?`<div class="list"><h5>YOU PASS</h5><div class="find">${l.map(m=>`<a data-mark="${m.id}">${esc(m.name)}</a>`).join(', then ')}</div></div>`:'';}
let busy=false;
function panel(){CN.routed&&CN.routed();CN.reset();crumb.textContent='CITINET::ROUTE';const r=res[mode];
  dbody.innerHTML=`<div class="rt"><h2>Plan a route</h2>
  ${[['from','A',from,'Where from?'],['to','B',to,'Where to?']].map(([w,l,p,t])=>`<label class="rsel${slot===w&&!(from&&to)?' act':''}"><b>${l}</b><input data-end="${w}" value="${p?esc(p.name):''}" placeholder="${t}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="${t}"></label>`).join('')}<div id="rPick">${pickList()}</div>
  ${from||to?`<div class="actions"><button class="btn" data-r="swap">SWAP</button><button class="btn" data-r="time">${time==='day'?'BY DAY':'BY NIGHT'}</button><button class="btn" data-r="clear">CLEAR</button></div>`:''}
  <div id="rOut">${r?`<div class="rmodes">${Object.keys(MODES).map(m=>`<button data-m="${m}" aria-pressed="${m===mode}" ${res[m]?'':'disabled'} style="--c:${MODES[m][1]}"><small>${MODES[m][0]}</small>${res[m]?mins(res[m].t):'none'}</button>`).join('')}</div>
  <div class="rsum">${dist(r.d)}<span>${r.zones.map(z=>`<b style="color:${D.districts[z].color}">${esc(D.districts[z].name)}</b>`).join(' › ')}</span></div>
  ${r.checks.map(c=>`<div class="street-word"><small>CHECKPOINT · +${c.minutes} MIN</small>${esc(c.name)}</div>`).join('')}${passes(r)}<div class="list"><h5>THE WAY THERE</h5>${steps(r)}</div>${CN.shareBtn?CN.shareBtn():''}`:from&&to?'<div class="empty">No route found.</div>':''}</div></div>`;
  dbody.scrollTop=0;openDrawer();chip();}
async function update(){busy=!!(from&&to);panel();if(!from||!to){res={};draw();return;}document.getElementById('rOut').innerHTML='<div class="empty">CALCULATING ROUTE</div>';
  try{await load();}catch(e){document.getElementById('rOut').innerHTML='<div class="empty">The route data did not load. Check your connection and try again.</div>';loading=null;busy=false;CN.routed&&CN.routed();return;}
  await new Promise(r=>setTimeout(r,20));plan();busy=false;draw();panel();fit();}
dbody.addEventListener('focusin',e=>{const w=e.target.dataset.end;if(!w)return;slot=w;typed='';picking=null;e.target.select();dbody.querySelectorAll('.rsel').forEach(l=>l.classList.toggle('act',l.contains(e.target)));document.getElementById('rPick').innerHTML=quick();});
dbody.addEventListener('input',e=>{if(!e.target.dataset.end)return;typed=e.target.value;document.getElementById('rPick').innerHTML=typed.trim()?found():quick();});
dbody.addEventListener('keydown',e=>{if(e.key!=='Enter'||!e.target.dataset.end)return;const f=dbody.querySelector('.rfound [data-pick]');if(f){e.preventDefault();setEnd(f.dataset.pick);}});
drawer.addEventListener('click',e=>{const t=e.target.closest('[data-r],[data-m],[data-route],[data-pick]');if(!t)return;
  if(t.dataset.pick){setEnd(t.dataset.pick);return;}
  if(t.dataset.route){const [w,id]=t.dataset.route.split('>');const p=find(id);if(w==='from')from=p;else to=p;slot=from?'to':'from';update();return;}
  if(t.dataset.m){mode=t.dataset.m;draw();panel();fit();return;}
  if(t.dataset.r==='swap'){[from,to]=[to,from];update();}if(t.dataset.r==='time'){time=time==='day'?'night':'day';update();}if(t.dataset.r==='clear'){from=to=picking=null;slot='from';typed='';res={};draw();panel();}});
CN.intercept=e=>{if(!picking)return false;const z=zoneAt([e.lngLat.lng,e.lngLat.lat]);const p={id:'@pt',name:'Point in '+(z?D.districts[z].name:'the water'),lon:e.lngLat.lng,lat:e.lngLat.lat};if(picking==='from')from=p;else to=p;picking=null;slot=from?'to':'from';update();return true;};
chipEl.onclick=()=>panel();
document.getElementById('routeBtn').onclick=()=>panel();
document.getElementById('close').addEventListener('click',()=>{picking=null;chip();});

map.addSource('route',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
const w=(a,b)=>['interpolate',['linear'],['zoom'],10,a,16,b],lay={'line-cap':'round','line-join':'round'};
const W=(a,b)=>['interpolate',['exponential',1.6],['zoom'],11,a,17,b];
map.addLayer({id:'route-case',type:'line',source:'route',layout:lay,paint:{'line-color':'#03050a','line-width':W(8,30),'line-blur':1,'line-opacity':.9}},'water-label');
map.addLayer({id:'route-glow',type:'line',source:'route',layout:lay,paint:{'line-color':['get','c'],'line-width':W(16,64),'line-blur':W(14,56),'line-opacity':.34}},'water-label');
map.addLayer({id:'route-line',type:'line',source:'route',filter:['==',['get','dash'],0],layout:lay,paint:{'line-color':['get','c'],'line-width':W(4.6,17)}},'water-label');
map.addLayer({id:'route-dash',type:'line',source:'route',filter:['==',['get','dash'],1],layout:{'line-join':'round'},paint:{'line-color':['get','c'],'line-width':w(3.5,7),'line-dasharray':[1.2,.9]}},'water-label');
// in 3D the route lies on the streets, under the buildings; this hairline shows where it runs behind one
map.addLayer({id:'route-over',type:'line',source:'route',layout:{...lay,visibility:'none'},paint:{'line-color':['get','c'],'line-width':2.2,'line-opacity':.7}},'hood');CN.look&&CN.look();
// how long the crew needs to get to one place, each from home or from their marker
drawer.addEventListener('click',async e=>{const t=e.target.closest('[data-crew]');if(!t)return;const out=dbody.querySelector('.crewout');if(!out)return;const [lon,lat]=t.dataset.crew.split(',').map(Number);out.innerHTML='<small>WORKING IT OUT</small>';
  try{await load();}catch(_){loading=null;out.innerHTML='<div class="note">The route data did not load. Check your connection and try again.</div>';return;}
  await new Promise(r=>setTimeout(r,20));const b=xy(lon,lat),on=CN.markers?CN.markers.all().crew:{};
  const rows=D.homes.map(h=>{const p=on[h.id]||[h.lon,h.lat],a=xy(p[0],p[1]),r=road(a,b,false),w=Math.hypot(a[0]-b[0],a[1]-b[1])*1.25/RULES.walk;if(w<360)return {h,p,t:w,how:'on foot'};if(!r)return {h,p,t:1e9,how:''};
    const pts=[{pts:r.pts}],f=from,g=to;from={lon:p[0],lat:p[1]};to={lon,lat};const cs=checks(crossed(pts),false);from=f;to=g;return {h,p,t:r.t+RULES.cab+cs.reduce((s,c)=>s+c.minutes*60,0),how:'by car'};}).sort((a,b)=>a.t-b.t);
  if(!out.isConnected)return;const last=rows[rows.length-1];
  out.innerHTML=`<small>TIME FOR THE CREW, ${time==='day'?'DAYTIME':'AT NIGHT'}</small>${rows.map(r=>`<div class="crow" style="--c:${r.h.color}"><b>${esc(r.h.pc)}</b><span>${on[r.h.id]?'from marker':'from home'}, ${r.how}</span><em>${r.t<1e9?mins(r.t):'no road'}</em></div>`).join('')}${last.t<1e9?`<div class="note">Everyone is there after ${mins(last.t)}. ${esc(last.h.pc)} is last.</div>`:''}`;});
CN.route={crew:(c,look)=>{crew=c;draw();if(c&&look){const b=new maplibregl.LngLatBounds();c.segs.forEach(s=>s.pts.forEach(p=>b.extend(p)));map.fitBounds(b,{bearing:CN.BEARING,pitch:CN.pitch?CN.pitch(13):0,padding:(p=>({top:p.top+40,bottom:p.bottom+(CN.room?30:130),left:p.left+20,right:p.right+20}))(pad()),maxZoom:15.4});}},
  done:()=>{const r=res[mode];if(!r)return null;const f=p=>p.map(v=>+v.toFixed(5)),e=x=>({id:x.id,name:x.name,p:f([x.lon,x.lat])});return {from:e(from),to:e(to),mode,time:mins(r.t),dist:dist(r.d),extra:r.checks.reduce((n,c)=>n+c.minutes,0),segs:r.segs.map(s=>({...(s.dash?{dash:1}:mode==='transit'?{c:s.c}:{}),pts:s.pts.map(p=>f(ll(p)))})),gates:r.checks.map(c=>({at:gate(r.segs,c),min:c.minutes})).filter(g=>g.at).map(g=>({...g,at:f(g.at)}))};},
  now:()=>{const r=res[mode];return {from:from&&from.name,to:to&&to.name,mode,busy,can:Object.keys(res),...(r?{time:mins(r.t),dist:dist(r.d),extra:r.checks.reduce((n,c)=>n+c.minutes,0)}:{})};},
  end:(w,id)=>{const p=typeof id==='string'?find(id):id;if(!p)return;if(w==='from')from=p;else to=p;slot=from?'to':'from';update();},start:id=>{from=find(id)||null;},mode:m=>{if(!res[m])return;mode=m;draw();panel();fit();},clear:()=>{from=to=picking=null;slot='from';typed='';res={};draw();panel();CN.closeDrawer();},
  set:(a,b)=>{from=find(a);to=find(b);update();},redraw:()=>{if(res[mode])draw();},to:p=>{to=p;update();},moved:async id=>{if(!(from&&from.id===id)&&!(to&&to.id===id))return;if(from&&from.id===id)from=find(id);if(to&&to.id===id)to=find(id);if(!from||!to)return;await load();plan();draw();if(dbody.querySelector('.rt'))panel();},plan:async(a,b,m,t)=>{from=find(a);to=find(b);if(m)mode=m;if(t)time=t;await update();return Object.fromEntries(Object.entries(res).map(([k,r])=>[k,[mins(r.t),dist(r.d),r.zones.join('>'),r.steps?r.steps.map(s=>s.k+' '+s.n+' '+mins(s.t)).join(' | '):'']]));}};
};
