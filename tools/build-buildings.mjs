// Builds buildings.js: an invented 2076 skyline that follows the real streets.
// Nothing here is a real building. Each district has its own recipe below; change the numbers and run
//   node tools/build-buildings.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {MODELS} from './landmark-models.mjs';
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const ctx={window:{}};vm.createContext(ctx);
for(const f of ['streets.js','geo.js','data.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),ctx);
const {CITINET_STREETS:ST,CITINET_GEO:G,CITINET:D}=ctx.window;

// infill: share of smaller buildings, with their own width, depth and height
// count: how many · w/d: footprint in metres · h: usual height · tall: chance of a tower, and its height · gap: free space around it
const RECIPE={
  crownspine:{count:3000,w:[45,85],d:[40,62],h:[55,170],tall:[.1,280,520],gap:5},
  ledger:    {count:900, w:[38,72],d:[36,58],h:[60,170],tall:[.12,250,420],gap:4},
  neonward:  {count:2600,w:[22,48],d:[20,36],h:[18,62], tall:[.05,110,210],gap:3},
  velvet:    {count:2400,w:[24,46],d:[22,36],h:[16,40], tall:[.035,90,170],gap:4},
  northwall: {count:3600,w:[34,78],d:[22,34],h:[18,42], tall:[.03,80,130],gap:8},
  scrapwick: {count:3400,w:[40,92],d:[32,64],h:[8,24],  tall:[.02,60,120],gap:8},
  harborline:{count:1700,w:[44,105],d:[28,48],h:[9,24], tall:[.02,60,110],gap:8},
  grid:      {count:20000,w:[52,112],d:[28,46],h:[45,125],tall:[.035,170,260],gap:10,infill:[.62,[24,60],[18,30],[9,26]]},
  verge:     {count:1800,w:[18,44],d:[16,30],h:[6,18],  tall:[.01,40,70],gap:14}
};
let seed=2076;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const pick=([a,b])=>a+(b-a)*rnd();
const LON0=-73.968,LAT0=40.741,MY=111320,MX=MY*Math.cos(LAT0*Math.PI/180);
const xy=([lon,lat])=>[(lon-LON0)*MX,(lat-LAT0)*MY];
const parts=g=>g.type[0]==='M'?g.coordinates:[g.coordinates];

/* ground plan: which 5 m squares are free, and which district they belong to */
const R=5,X0=-27000,Y0=-30000,W=10400,H=10400;
const free=new Uint8Array(W*H),zone=new Uint8Array(W*H);
function fillPoly(rings,fn){const es=[];rings.forEach(r=>{for(let i=0;i<r.length-1;i++){const a=r[i],b=r[i+1];if(a[1]!==b[1])es.push(a[1]<b[1]?[a,b]:[b,a]);}});if(!es.length)return;
  let lo=1e9,hi=-1e9;es.forEach(([a,b])=>{lo=Math.min(lo,a[1]);hi=Math.max(hi,b[1]);});
  const y1=Math.max(0,Math.floor((lo-Y0)/R)),y2=Math.min(H-1,Math.ceil((hi-Y0)/R));es.sort((a,b)=>a[0][1]-b[0][1]);let act=[],k=0;
  for(let y=y1;y<=y2;y++){const Y=Y0+(y+.5)*R;while(k<es.length&&es[k][0][1]<=Y)act.push(es[k++]);act=act.filter(e=>e[1][1]>Y);
    const xs=act.map(([a,b])=>a[0]+(b[0]-a[0])*(Y-a[1])/(b[1]-a[1])).sort((a,b)=>a-b);
    for(let i=0;i+1<xs.length;i+=2){const s=Math.max(0,Math.ceil((xs[i]-X0)/R-.5)),t=Math.min(W-1,Math.floor((xs[i+1]-X0)/R-.5));for(let x=s;x<=t;x++)fn(y*W+x);}}}
const polys=g=>(g.type==='MultiPolygon'?g.coordinates:[g.coordinates]).map(p=>p.map(r=>r.map(xy)));
G.land.features.forEach(f=>polys(f.geometry).forEach(p=>fillPoly(p,i=>free[i]=1)));
const ids=Object.keys(RECIPE);
G.districts.features.forEach(f=>{const z=ids.indexOf(f.properties.id)+1;polys(f.geometry).forEach(p=>fillPoly(p,i=>zone[i]=z));});
G.parks.features.forEach(f=>polys(f.geometry).forEach(p=>fillPoly(p,i=>free[i]=0)));
const open0=free.slice();// land without parks, before the streets are cut out: megabuildings may stand over a street
function disc(x,y,r){const n=Math.ceil(r/R),cx=Math.floor((x-X0)/R),cy=Math.floor((y-Y0)/R);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)if((i*i+j*j)*R*R<=r*r&&cx+i>=0&&cx+i<W&&cy+j>=0&&cy+j<H)free[(cy+j)*W+cx+i]=0;}
const HALF={minor:6,major:11,exwy:17,bridge:14};const segs=[];
ST.features.forEach(f=>parts(f.geometry).forEach(c=>{const p=c.map(xy);for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1)continue;const h=HALF[f.properties.k];
  for(let s=0;s<=l;s+=R)disc(a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l,h);
  if(l>=34&&(f.properties.k==='minor'||f.properties.k==='major')&&!/PATH|GREENWAY|TRAIL|FOOTBRIDGE/.test(f.properties.n))segs.push([a,b,l,h]);}}));

/* landmarks: one hand-made building per listed place. [dx,dy,width,depth,turn,base,top,colour] in metres.
   colour: b body, a district accent, w white light, k black, c the place's own type colour */
const M=29;// Manhattan's street grid is turned 29 degrees
const tiers=(w,d,h,n,t=M)=>{const o=[];for(let i=0;i<n;i++){const s=1-i*.62/n,b=h*(1-(1-i/n)**1.25),e=h*(1-(1-(i+1)/n)**1.25);o.push([0,0,w*s,d*s,t,b,e-3,'b'],[0,0,w*s+3,d*s+3,t,e-3,e,'a']);}return o;};
const LM={
  'club-dawn':[...tiers(62,62,330,5),[0,0,16,16,M,330,400,'w'],[0,0,5,5,M,400,470,'a']],
  'house-of-vanta':[[0,0,95,46,M,0,44,'k'],[0,0,98,50,M,44,48,'a'],[-30,17,18,18,M,0,96,'k'],[30,-17,18,18,M,0,96,'k'],[-30,17,20,20,M,96,100,'w'],[30,-17,20,20,M,96,100,'w'],[0,0,60,14,M,48,66,'a']],
  'civic-steps':[[0,0,110,80,M,0,5,'w'],[0,0,96,66,M,5,10,'b'],[0,0,80,50,M,10,42,'w'],[0,0,86,56,M,42,48,'a']],
  'records-hall':[[0,0,86,58,M,0,8,'w'],[0,0,72,44,M,8,46,'b'],[0,0,78,50,M,46,52,'w'],[0,0,26,26,M,52,150,'b'],[0,0,30,30,M,150,155,'a']],
  'canyon':[...tiers(56,50,420,4)],
  'crowngate':[[0,0,120,70,M,0,16,'w'],[0,0,124,74,M,16,20,'a'],[-34,0,40,46,M,20,560,'b'],[34,0,40,46,M,20,480,'b'],[0,0,40,16,M,300,316,'a'],[-34,0,43,49,M,560,566,'w'],[34,0,43,49,M,480,486,'w']],
  'enclaves':[[0,0,110,90,M,0,16,'k'],[0,0,114,94,M,16,19,'a'],[-30,0,26,40,M,0,230,'b'],[30,0,26,40,M,0,190,'b'],[-30,0,29,43,M,226,230,'a'],[30,0,29,43,M,186,190,'a']],
  'lifeline':[[0,0,64,52,M,0,230,'b'],[0,0,80,80,M,230,236,'w'],[0,0,30,8,M,236,240,'c'],[0,0,8,30,M,236,240,'c']],
  'winter-garden':[[0,0,90,60,M,0,18,'g'],[0,0,60,40,M,18,30,'g']],
  'orchid-hq':[...tiers(70,60,360,3,45),[0,0,20,20,45,360,430,'w']],
  'yards':[[0,0,130,90,20,0,12,'b'],[-40,10,10,10,20,0,75,'w'],[0,24,95,7,20,75,82,'a'],[40,38,10,10,20,82,95,'a']],
  'redline-wharf':[-90,0,90].flatMap((o,i)=>[[o*.5-14,o*.86,6,6,30,0,60+i*18,'w'],[o*.5+14,o*.86,6,6,30,0,60+i*18,'w'],[o*.5-20,o*.86,90,7,30,60+i*18,67+i*18,'a'],[o*.5,o*.86+12,24,10,30,8,20,'a']]),
  'afterimage':[[0,0,110,60,30,0,18,'b'],[0,0,114,64,30,18,21,'a'],[30,0,24,24,30,21,60,'w']],
  'iron-dragon-yard':[[0,0,100,70,40,0,14,'k'],[-25,0,26,26,40,14,120,'b'],[25,0,26,26,40,14,90,'b'],[-25,0,36,36,40,120,125,'r'],[25,0,36,36,40,90,95,'r']],
  'complexes':[[-75,0,46,110,0,0,190,'b'],[0,0,46,110,0,0,240,'b'],[75,0,46,110,0,0,170,'b'],[0,0,196,16,0,90,98,'a'],[-75,0,49,113,0,190,195,'a'],[0,0,49,113,0,240,245,'a'],[75,0,49,113,0,170,175,'a']],
  'transfer-junction':[[0,0,170,54,20,0,24,'b'],[0,0,176,60,20,24,29,'a'],[0,0,30,150,20,29,40,'w']],
  'eight-candles':[[0,0,46,30,0,0,16,'b'],...[...Array(8)].map((_,i)=>[-19+i*5.4,0,2.4,2.4,0,16,30,'w'])],
  'substation-9':[[0,0,70,50,30,0,20,'b'],...[-20,0,20].map(x=>[x,0,9,9,30,20,64,'w']),[0,0,74,54,30,20,23,'a']],
  'dees-radio-cars':[[0,0,46,34,30,0,14,'b'],[0,0,49,37,30,14,17,'a'],[10,5,3,3,30,17,85,'w']],
  'soup-circuit':[[0,0,52,30,30,0,20,'b'],[-20,-11,15,15,30,0,48,'w'],[-20,-11,6,6,30,48,85,'a']],
  'st-agatha':[[0,0,44,24,M,0,20,'b'],[-17,-9,13,13,M,0,46,'w'],[-17,-9,5,5,M,46,80,'a']],
  'cold-harbor':[[-60,0,90,50,0,0,22,'b'],[60,0,90,50,0,0,22,'b'],[-60,0,93,53,0,22,25,'a'],[60,0,93,53,0,22,25,'a']],
  'madame-sefs':[[0,0,34,30,M,0,30,'b'],[0,0,37,33,M,30,34,'a']],
  'sues-garage':[[0,0,54,34,20,0,14,'b'],[0,0,57,37,20,14,17,'a']]
};
const H0={corp:220,clinic:30,club:36,bar:24,food:14,civic:36,media:60,workshop:16,ripperdoc:16,residential:26,industrial:20,sanctuary:16};
const landmarks={};
D.places.forEach(p=>{const s=LM[p.id]||[[0,0,34,28,p.lon<-73.93&&p.lat>40.7?M:0,0,H0[p.type]||18,'b'],[0,0,37,31,p.lon<-73.93&&p.lat>40.7?M:0,H0[p.type]||18,(H0[p.type]||18)+4,'c']];
  landmarks[p.id]=s.map(b=>b.map(v=>typeof v==='number'?Math.round(v*10)/10:v));const [x,y]=xy([p.lon,p.lat]);disc(x,y,Math.max(...s.map(b=>Math.hypot(b[0],b[1])+Math.max(b[2],b[3])*.55))+4);});
/* the landmarks in data.js: their models are in landmark-models.mjs */
const r1=v=>typeof v!=='number'?v:Math.abs(v)<3?Math.round(v*100)/100:Math.round(v*10)/10;
const ALONE={'governors-island':760,'statue-of-liberty':260,'embers-rikers':620,'kennedy-skyport':900,'laguardia':420,'unisphere':260,'fresh-kills':500,'yankee-stadium':170,'washington-arch':90};// metres kept free of ordinary buildings around it
(D.landmarks||[]).forEach(l=>{const m=MODELS[l.id]?MODELS[l.id](l):[[0,0,50,40,M,0,120,'b'],[0,0,53,43,M,116,121,'a']];if(!MODELS[l.id])console.warn('no model yet for',l.id,'(it gets a plain tower)');
  landmarks[l.id]=m.map(b=>b.map(r1));const [x,y]=xy([l.lon,l.lat]);if(ALONE[l.id])disc(x,y,ALONE[l.id]);
  // keep the ground under it free of other buildings; long shapes such as bridges are cleared piece by piece
  m.forEach(b=>{if(b[0]==='o')disc(x+b[1],y+b[2],Math.min(b[3],110)+4);else{const n=Math.max(1,Math.ceil(b[2]/30)),c=Math.cos(b[4]*Math.PI/180),q=Math.sin(b[4]*Math.PI/180);for(let i=0;i<n;i++){const u=(-.5+(i+.5)/n)*b[2];disc(x+b[0]+u*c,y+b[1]+u*q,Math.max(b[2]/n,b[3])*.6+3);}}});});
/* megabuildings: big shapes you can navigate by. None of them is a listed place. n: how many · kind: the shape (drawn in city3d.js) · h: height · apart: metres between them */
const MEGA={
  crownspine:{n:4, kind:'twin', h:[430,640],apart:620},
  ledger:    {n:1, kind:'twin', h:[360,480],apart:420},
  neonward:  {n:5, kind:'sign', h:[190,290],apart:560},
  velvet:    {n:4, kind:'sign', h:[140,200],apart:650},
  northwall: {n:4, kind:'block',h:[170,240],apart:1100},
  scrapwick: {n:5, kind:'works',h:[110,170],apart:1100},
  harborline:{n:4, kind:'works',h:[100,150],apart:900},
  grid:      {n:9, kind:'block',h:[280,430],apart:1900}
};
const mega=[];
{const spots=[...D.places,...(D.landmarks||[])].map(p=>xy([p.lon,p.lat])),hoods=D.neighborhoods.map(n=>xy([n.lon,n.lat]));
 const dry=(x,y,r,z)=>{for(let a=0;a<16;a++)for(const k of [0,.5,1]){const i=Math.floor((y+Math.sin(a*Math.PI/8)*r*k-Y0)/R)*W+Math.floor((x+Math.cos(a*Math.PI/8)*r*k-X0)/R);if(!open0[i]||ids[zone[i]-1]!==z)return false;}return true;};
 for(const [z,m] of Object.entries(MEGA)){const zi=ids.indexOf(z)+1;let x1=W,x2=0,y1=H,y2=0;for(let y=0;y<H;y+=8)for(let x=0;x<W;x+=8)if(zone[y*W+x]===zi){x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);}
  const mine=[];for(let t=0;t<60000&&mine.length<m.n;t++){const x=X0+(x1+(x2-x1)*rnd())*R,y=Y0+(y1+(y2-y1)*rnd())*R;
   if(!dry(x,y,80,z)||spots.some(s=>Math.hypot(s[0]-x,s[1]-y)<210)||mine.some(s=>Math.hypot(s[0]-x,s[1]-y)<m.apart))continue;
   if(z==='grid'&&!hoods.some(h=>Math.hypot(h[0]-x,h[1]-y)<2600))continue;
   mine.push([x,y]);const lon=LON0+x/MX;mega.push([m.kind,z,Math.round(x),Math.round(y),lon<-73.93?29:Math.round(rnd()*8)*10,Math.round(pick(m.h))]);disc(x,y,78);}}}
// structures that run through the city: the flood wall and the dead expressway
const runs=[];
{const wall=D.places.find(p=>p.id==='wall-line');const [wx,wy]=xy([wall.lon,wall.lat]);
 const og=[];ST.features.filter(f=>/LONG ISLAND EXPY|BROOKLYN QUEENS EXPY|KOSCIUSZKO/.test(f.properties.n)).forEach(f=>parts(f.geometry).forEach(c=>{const p=c.map(xy);for(let i=1;i<p.length;i++){const m=[(p[i][0]+p[i-1][0])/2,(p[i][1]+p[i-1][1])/2],z=zone[Math.floor((m[1]-Y0)/R)*W+Math.floor((m[0]-X0)/R)];if(ids[z-1]==='scrapwick')og.push([...p[i-1],...p[i]].map(Math.round));}}));
 runs.push({id:'overgrid',d:'scrapwick',w:22,base:14,top:18,c:'a',s:og});
 const shore=[];polys(G.land.features[0].geometry).forEach(p=>p.forEach(r=>{for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];const near=[[0,0],[40,0],[-40,0],[0,40],[0,-40]].some(([dx,dy])=>ids[zone[Math.floor((m[1]+dy-Y0)/R)*W+Math.floor((m[0]+dx-X0)/R)]-1]==='northwall');if(near&&Math.hypot(m[0]-wx,m[1]-wy)<3600&&m[0]>-400)shore.push([...a,...b].map(Math.round));}}));
 runs.push({id:'wall-line',d:'northwall',w:12,base:0,top:26,c:'a',s:shore});}

/* fill the blocks */
const hot=D.neighborhoods.map(n=>xy([n.lon,n.lat]));
for(let i=segs.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[segs[i],segs[j]]=[segs[j],segs[i]];}
const n=Object.fromEntries(ids.map(i=>[i,0])),out=[];
const test=(cx,cy,w,d,c,s,fn)=>{for(let u=-w/2;u<=w/2+.1;u+=Math.min(R,w/2))for(let v=-d/2;v<=d/2+.1;v+=Math.min(R,d/2)){const x=cx+u*c-v*s,y=cy+u*s+v*c,ix=Math.floor((x-X0)/R),iy=Math.floor((y-Y0)/R);if(ix<0||iy<0||ix>=W||iy>=H||!fn(iy*W+ix))return false;}return true;};
for(let pass=0;pass<4;pass++)for(const [a,b,l,half] of segs){
  const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(ang),s=Math.sin(ang);
  for(const side of [1,-1]){let u=6+rnd()*20;while(u<l-14){
    const px=a[0]+c*u-s*side*(half+16),py=a[1]+s*u+c*side*(half+16);const ix=Math.floor((px-X0)/R),iy=Math.floor((py-Y0)/R);const z=ids[zone[iy*W+ix]-1];
    if(!z||n[z]>=RECIPE[z].count){u+=60;continue;}
    const q=RECIPE[z],small=q.infill&&rnd()<q.infill[0];let w=pick(small?q.infill[1]:q.w)*(1-pass*.14),d=pick(small?q.infill[2]:q.d)*(1-pass*.14);
    if(['grid','verge','northwall'].includes(z)&&pass<2){const m=Math.min(...hot.map(h=>Math.hypot(h[0]-px,h[1]-py)));if(rnd()>(z==='grid'?(m<1500?1:m<3000?.7:.4):m<1500?.9:m<3000?.4:.17)){u+=w+q.gap;continue;}}
    const off=half+3+d/2,cx=a[0]+c*(u+w/2)-s*side*off,cy=a[1]+s*(u+w/2)+c*side*off;
    if(test(cx,cy,w,d,c,s,i=>free[i]&&ids[zone[i]-1]===z)){test(cx,cy,w+q.gap,d+q.gap,c,s,i=>{free[i]=0;return true;});
      const tall=!small&&rnd()<q.tall[0],H=small?q.infill[3]:q.h,h=tall?q.tall[1]+(q.tall[2]-q.tall[1])*rnd()**1.6:H[0]+(H[1]-H[0])*rnd()**1.4;
      n[z]++;out.push([Math.round(cx),Math.round(cy),Math.round(w),Math.round(d),Math.round(ang*180/Math.PI+(side<0?540:360))%360,Math.round(h),ids.indexOf(z)]);u+=w+q.gap;}
    else u+=11;}}}
/* rows of low houses and workshops: they close the gaps along the streets. Depth up to 14 m means "row" to ground3d.js */
const lots=[],closeBy=(x,y,m)=>Math.min(...hot.map(h=>Math.hypot(h[0]-x,h[1]-y)))<m;
const near2=(x,y)=>Math.min(...hot.map(h=>Math.hypot(h[0]-x,h[1]-y))),byHot=segs.map(q=>[near2((q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2),q]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
// land just outside a zone's drawn border still belongs to it here
{let edge=[];for(let i=0;i<zone.length;i++)if(zone[i])edge.push(i);for(let k=0;k<140&&edge.length;k++){const next=[];for(const i of edge)for(const j of [i-1,i+1,i-W,i+W])if(j>=0&&j<zone.length&&!zone[j]&&open0[j]){zone[j]=zone[i];next.push(j);}edge=next;}}
{const ROWS={northwall:3000,grid:6400,scrapwick:900,harborline:1300,neonward:350,verge:200,velvet:160},n={};
for(const len of [105,60,30])for(const [a,b,l,half] of byHot){const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(ang),s=Math.sin(ang);for(const side of [1,-1])for(let u=7;u<l-len*.8-6;){
  const w=Math.min(len*(.85+.3*rnd()),l-u-6),d=11+rnd()*3,off=half+3.6+d/2,cx=a[0]+c*(u+w/2)-s*side*off,cy=a[1]+s*(u+w/2)+c*side*off,ix=Math.floor((cx-X0)/R),iy=Math.floor((cy-Y0)/R),z=ids[zone[iy*W+ix]-1];
  if(!ROWS[z]||(n[z]||0)>=ROWS[z]||rnd()<.12){u+=40;continue;}
  if(test(cx,cy,w,d,c,s,i=>free[i]&&ids[zone[i]-1]===z)){test(cx,cy,w+2,d+6,c,s,i=>{free[i]=0;return true;});n[z]=(n[z]||0)+1;lots.push([Math.round(cx),Math.round(cy),Math.round(w),Math.min(14,Math.round(d)),Math.round(ang*180/Math.PI+(side<0?540:360))%360,ids.indexOf(z)]);u+=w+5;}else u+=12;}}
console.log('rows',JSON.stringify(n));}
/* open lots: pieces of free ground along the streets, for squares, courts, markets and gardens (ground3d.js decides which) */
const LOTS={crownspine:420,ledger:160,neonward:420,velvet:420,northwall:900,scrapwick:800,harborline:500,grid:4200,verge:350},got={};
for(const pass of [0,1,2])for(const [a,b,l,half] of byHot){const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(ang),s=Math.sin(ang);for(const side of [1,-1])for(let u=8;u<l-18;){
  const w=[44,32,20][pass]*(.85+.3*rnd()),d=[28,22,15][pass]*(.85+.3*rnd()),off=half+3.4+d/2,cx=a[0]+c*(u+w/2)-s*side*off,cy=a[1]+s*(u+w/2)+c*side*off,ix=Math.floor((cx-X0)/R),iy=Math.floor((cy-Y0)/R),z=ids[zone[iy*W+ix]-1];
  if(!z||(got[z]||0)>=LOTS[z]*[.35,.7,1][pass]||rnd()<.35){u+=30;continue;}
  if(z==='grid'&&!closeBy(cx,cy,2600)){u+=60;continue;}
  if(u+w<l-6&&test(cx,cy,w,d,c,s,i=>free[i]&&ids[zone[i]-1]===z)){test(cx,cy,w+4,d+4,c,s,i=>{free[i]=0;return true;});got[z]=(got[z]||0)+1;lots.push([Math.round(cx),Math.round(cy),Math.round(w),Math.round(d),Math.round(ang*180/Math.PI+(side<0?540:360))%360,ids.indexOf(z)]);u+=w+8;}else u+=14;}}
/* big empty fields away from any street: rail yards, tanks, solar parks. Depth over 50 m means "field" */
{const F={scrapwick:420,harborline:300,grid:700,northwall:120,verge:160},n={};for(let y=Y0+80;y<Y0+H*R-80;y+=70)for(let x=X0+80;x<X0+W*R-80;x+=70){const i=Math.floor((y-Y0)/R)*W+Math.floor((x-X0)/R),z=ids[zone[i]-1];if(!F[z]||(n[z]||0)>=F[z]||(z==='grid'&&!closeBy(x,y,6500)))continue;
  if(test(x,y,58,58,1,0,k=>free[k]&&ids[zone[k]-1]===z)){test(x,y,60,60,1,0,k=>{free[k]=0;return true;});n[z]=(n[z]||0)+1;lots.push([Math.round(x),Math.round(y),58,58,0,ids.indexOf(z)]);}}console.log('fields',JSON.stringify(n));}
/* skybridges between neighbouring towers: [zone, x, y, length, turn, height] */
const BRIDGE={crownspine:[230,46],ledger:[210,14],neonward:[105,26]};const bridges=[];
for(const [z,[min,max]] of Object.entries(BRIDGE)){const T=out.filter(b=>ids[b[6]]===z&&b[5]>=min),used=new Set();let k=0;
 for(const a of T){if(k>=max)break;if(used.has(a))continue;const b=T.find(b=>{const l=Math.hypot(a[0]-b[0],a[1]-b[1]);return b!==a&&!used.has(b)&&l>65&&l<170;});if(!b)continue;used.add(a);used.add(b);k++;
  bridges.push([z,Math.round((a[0]+b[0])/2),Math.round((a[1]+b[1])/2),Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])),Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI),Math.round(Math.min(a[5],b[5])*(.3+.1*(k%3)))]);}}
out.sort((a,b)=>Math.floor(a[1]/800)-Math.floor(b[1]/800)||a[0]-b[0]);
let px=0,py=0;const flat=[];out.forEach(b=>{flat.push(b[0]-px,b[1]-py,...b.slice(2));px=b[0];py=b[1];});
lots.sort((a,b)=>Math.floor(a[1]/800)-Math.floor(b[1]/800)||a[0]-b[0]);px=py=0;const flatLots=[];lots.forEach(b=>{flatLots.push(b[0]-px,b[1]-py,...b.slice(2));px=b[0];py=b[1];});
const js='/* Invented 2076 buildings. Built by tools/build-buildings.mjs; do not edit. */\nwindow.CITINET_BUILDINGS='+JSON.stringify({o:[LON0,LAT0],zones:ids,b:flat,lots:flatLots,landmarks,runs,mega,bridges})+';\n';
fs.writeFileSync(path.join(ROOT,'buildings.js'),js);
console.log('mega',Object.keys(MEGA).map(z=>z+':'+mega.filter(m=>m[1]===z).length).join(),'bridges',bridges.length,'lots',lots.length,JSON.stringify(got));
console.log(n,'total',out.length,'runs',runs.map(r=>r.id+':'+r.s.length).join(),(js.length/1e6).toFixed(2)+' MB');
