/* Everything between the buildings: streets, raised expressways, squares, courts, markets, parks, the waterfront and parked cars.
   Called by city3d.js once the buildings stand; it works in small steps so the map keeps moving.
   T is render3d.js; board() and the palette come from city3d.js. */
window.CITINET_GROUND=async function(CN,T,K){
"use strict";
const {ZONE,board,near,mix,dice,BOX,STEEL,RUST,GREEN,RED}=K;
const {D,G}=CN,B=window.CITINET_BUILDINGS,ST=window.CITINET_STREETS,NEON='neon',{MX,MY}=T,O=B.o,xy=p=>[(p[0]-O[0])*MX,(p[1]-O[1])*MY];
// work for a moment, then let the map draw
// (the longer a drawing takes on this device, the longer each piece of work may be)
const door=new MessageChannel(),wait=[];door.port1.onmessage=()=>wait.shift()();let since=performance.now(),slice=10;
const rest=()=>performance.now()-since<slice?0:new Promise(ok=>{const t=performance.now();wait.push(()=>{since=performance.now();slice=Math.max(10,Math.min(45,since-t));ok();});setTimeout(()=>door.port2.postMessage(0),3);});
const NONE=[90,112,140],SAND=[150,110,40];
/* which zone is this? The zone of the closest building, or null out on the water */
const CELL=160,cells=new Map(),ck=(x,y)=>Math.floor(y/CELL)*4096+Math.floor(x/CELL);BOX.forEach(b=>{const k=ck(b[0],b[1]);if(!cells.has(k))cells.set(k,b[6]);});
const zoneOf=(x,y)=>{for(const r of [0,1,2,3])for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const z=cells.get(ck(x+i*CELL,y+j*CELL));if(z)return z;}return null;};
const HALF={minor:6,major:11},FOOT=/PATH|PTH|GREENWAY|TRAIL|FOOTBRIDGE|PED |OPAS/,MODELLED=/QUEENSBORO|WILLIAMSBURG BR|MANHATTAN BR|BROOKLYN BR|VERRAZZANO|GEORGE WASHINGTON|GW BR/,RUNS=/LONG ISLAND EXP|BROOKLYN QUEENS EXPY|KOSCIUSZKO/;
/* streets as flat strips, expressways on legs */
const roads=[];let up=0;
let fi=-1;for(const f of ST.features){fi++;if(!(fi%60))await rest();const {n,k}=f.properties,parts=f.geometry.type[0]==='M'?f.geometry.coordinates:[f.geometry.coordinates];if(FOOT.test(n)&&k==='bridge')continue;
  parts.forEach((l,pi)=>{let run=0;const p=l.map(xy);for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<1)continue;const z=zoneOf((a[0]+b[0])/2,(a[1]+b[1])/2),c=z?ZONE[z].light[0]:NONE;
    if(k==='minor'||k==='major'){const h=HALF[k];if(z)T.strip(a,b,(h+27)*2,11,c,run,fi%89);T.strip(a,b,(h+3)*2,0,c,run);T.strip(a,b,h*2,k==='major'?2:1,c,run,fi%97);roads.push({a,b,len,h,z,k,i:fi*31+i});}
    else if(!(k==='bridge'&&MODELLED.test(n))&&!(z==='scrapwick'&&RUNS.test(n))){// a raised road; lit edges, legs every 40 metres
      const turn=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI,q=board((a[0]+b[0])/2,(a[1]+b[1])/2,turn),lift=(k==='bridge'?13:8)+((fi*7+pi*3)%10)*.09,o={lod:1};
      q.box(0,0,len+7,15,lift,lift+1.8,[50,56,68],'deck',{lod:1,lit:c,seed:(fi*13+pi)%255});for(const v of [-7.7,7.7])q.box(0,v,len+3,.7,lift+.4,lift+2.6,STEEL,NEON,{lod:3,lit:c,power:.5});
      for(let u=-len/2+12;u<len/2;u+=42){q.box(u,0,2.6,7,0,lift,[46,52,62],'flat',{lod:2,ty:1.7});if((up++)%3===0)q.pool(u,0,17,c,.22);}
      if(!z&&k!=='bridge')T.strip(a,b,24,0,c,run);else if(z)T.strip(a,b,30,10,c,run,.3);}
    run+=len;}});}
/* crossings: where an avenue meets another street */
await rest();
const at=new Map(),RK=(x,y)=>Math.floor(y/120)*8192+Math.floor(x/120);roads.forEach(r=>{const n=Math.max(1,Math.ceil(r.len/60)),s=new Set();for(let i=0;i<=n;i++)s.add(RK(r.a[0]+(r.b[0]-r.a[0])*i/n,r.a[1]+(r.b[1]-r.a[1])*i/n));s.forEach(k=>{const l=at.get(k);l?l.push(r):at.set(k,[r]);});});
const done=new Set(),cross=[];
let ri=0;for(const r of roads){if(!(++ri%400))await rest();if(r.k!=='major'||!r.z)continue;const dx=r.b[0]-r.a[0],dy=r.b[1]-r.a[1],n=Math.max(1,Math.ceil(r.len/60)),s=new Set();for(let i=0;i<=n;i++)s.add(RK(r.a[0]+dx*i/n,r.a[1]+dy*i/n));
  s.forEach(k=>(at.get(k)||[]).forEach(q=>{if(q===r)return;const ex=q.b[0]-q.a[0],ey=q.b[1]-q.a[1],w=dx*ey-dy*ex;if(Math.abs(w)<r.len*q.len*.75)return;const t=((q.a[0]-r.a[0])*ey-(q.a[1]-r.a[1])*ex)/w,u=((q.a[0]-r.a[0])*dy-(q.a[1]-r.a[1])*dx)/w,m=6/r.len,v=6/q.len;if(t<-m||t>1+m||u<-v||u>1+v)return;
    const x=r.a[0]+dx*t,y=r.a[1]+dy*t,ix=Math.round(x/30),iy=Math.round(y/30);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(done.has((ix+i)*1e5+iy+j))return;done.add(ix*1e5+iy);const ux=dx/r.len,uy=dy/r.len,L=q.h+4.6;T.strip([x-ux*L,y-uy*L],[x+ux*L,y+uy*L],(r.h+4.6)*2,3,ZONE[r.z].light[0],0);cross.push({x,y,r,q});}));}

/* ---------- street life ---------- */
const tree=(b,u,v,s,c,lod=2)=>{b.box(u,v,.7*s,.7*s,0,3*s,[58,44,36],'flat',{lod});b.drum(u,v,2.7*s,2.4*s,5.4*s,c,'green',{lod,tx:.75,ty:.75});b.drum(u,v,2*s,5.2*s,8*s,mix(c,[70,120,90],.25),'green',{lod,tx:.15,ty:.15});};
const TREE=[34,66,50],string=(b,u,h,c,z)=>{b.beam(u,-h,z,u,0,z-1.6,.35,STEEL,{style:NEON,lit:c,power:.95,lod:2});b.beam(u,0,z-1.6,u,h,z,.35,STEEL,{style:NEON,lit:c,power:.95,lod:2});};
const post=(b,u,v,c)=>{b.box(u,v,.45,.45,0,8.6,STEEL,'flat',{lod:4});b.box(u,v-Math.sign(v)*1.3,.7,2.8,8.4,8.8,STEEL,NEON,{lit:c,lod:4});};
const LAMP=[255,196,130];
const LIFE={
  crownspine(b,r,h,u,L,big){if(big&&r()<.13){b.box(u,0,7,h*2+8,11,16,[40,52,70],'office',{lit:L[0],seed:r()*255,lod:1});b.box(u,0,7.6,h*2+8,10.4,11,STEEL,NEON,{lit:L[0],lod:2,power:.8});return;}for(const s of [-1,1]){if(r()<.5)tree(b,u,s*(h+1.6),.8,TREE);else{b.box(u,s*(h+.8),.6,.6,0,5.4,STEEL,NEON,{lit:L[r()<.7?0:1],lod:2,power:.85});}}},
  ledger(b,r,h,u,L){for(const s of [-1,1])b.box(u,s*(h+.9),.8,.8,0,2.6,STEEL,NEON,{lit:L[0],lod:2,power:.8});if(r()<.12){b.box(u,-h-.6,1,1,0,7,STEEL,'flat',{lod:2});b.box(u,h+.6,1,1,0,7,STEEL,'flat',{lod:2});b.box(u,0,1.4,h*2+2,6.6,8,[60,60,64],'flat',{lod:2});b.box(u,0,1.6,h*2,6.2,6.6,STEEL,NEON,{lit:RED,lod:2,power:.8});b.pool(u,0,16,RED,.3);}},
  neonward(b,r,h,u,L){if(r()<.4){const c=L[r()*3|0],n=1+(r()*2.4|0);for(let i=0;i<n;i++)string(b,u+i*5,h+3,r()<.6?c:L[r()*3|0],9.5+r()*3);b.pool(u,0,17,c,.3);b.halo(u,0,8,12,c,.22);}if(r()<.42){const s=r()<.5?-1:1;for(let i=0;i<3;i++){b.box(u+i*3.4-3,s*(h+.6),2.8,2.4,0,2.5,[64,44,50],'flat',{lod:4});b.box(u+i*3.4-3,s*(h+.3),3.1,3.2,2.5,3.5,STEEL,NEON,{lit:L[(i+(r()*3|0))%3],lod:2,ty:.3,power:.7});}}},
  velvet(b,r,h,u,L){if(r()<.4)string(b,u,h+3,L[1],8.6);for(const s of [-1,1])if(r()<.5)tree(b,u+s*4,s*(h+1.5),.75,[48,60,60]);if(r()<.18){b.box(u,h+1,4.4,1.8,2.7,3.2,STEEL,NEON,{lit:L[0],lod:2,power:.7});b.pool(u,h,11,L[0],.3);}},
  northwall(b,r,h,u,L){if(r()<.3){for(const q of [0,2.2,4.6])b.beam(u+q,-h-3,11,u+q+1.5,h+3,10+q*.3,.18,[70,66,64],{lod:2});}if(r()<.16){const s=r()<.5?-1:1;b.drum(u,s*(h+.8),.8,0,1.2,RUST,'flat',{lod:4});b.halo(u,s*(h+.8),1.8,6,[255,130,50],.7);b.pool(u,s*h,13,[255,130,50],.42);}if(r()<.1)for(let i=0;i<3;i++)b.box(u,-h*.6+i*h*.6,1.1,h*.5,0,1.1,[92,86,80],'flat',{lod:2,tx:.5});},
  scrapwick(b,r,h,u,L){if(r()<.24){for(const q of [0,1.7])b.beam(u+q,-h-3,6.8,u+q,h+3,6.8,1.1,RUST,{lod:2});for(const s of [-1,1])b.box(u+.8,s*(h+2.6),2.6,1,0,6.8,STEEL,'flat',{lod:2});}if(r()<.4){const s=r()<.5?-1:1;for(let i=0;i<4;i++)b.box(u+r()*8-4,s*(h+1.4),1.4+r()*2.4,1.2+r()*1.4,0,.8+r()*1.9,near(r()<.5?RUST:STEEL,r,14),'flat',{lod:4,turn:r()*60});}},
  harborline(b,r,h,u,L,big){if(r()<(big?.16:.07)){for(const s of [-1,1])b.box(u,s*(h+2),1.5,1.5,0,13,SAND,'flat',{lod:2});b.box(u,0,2,h*2+5.5,12.2,14,SAND,'flat',{lod:2});b.box(u,r()*h-h/2,3,3,9.4,12.2,STEEL,'flat',{lod:2});b.pool(u,0,18,L[1],.34);b.halo(u,0,12,9,L[1],.4);}if(r()<.2)b.box(u,(r()<.5?-1:1)*(h+1.3),6.2,2.4,0,2.6,near([44,60,84],r,16),'flat',{lod:4});},
  grid(b,r,h,u,L,big){if(big&&r()<.09){b.box(u,0,4,h*2+8,7.5,10.6,[52,50,50],'home',{lit:L[1],seed:r()*255,lod:2});for(const s of [-1,1])b.box(u,s*(h+2.4),3,1.6,0,7.5,STEEL,'flat',{lod:2});}else if(r()<.25)tree(b,u,(r()<.5?-1:1)*(h+1.6),.8,TREE);},
  verge(b,r,h,u,L){if(r()<.25){const s=r()<.5?-1:1;b.box(u,s*(h+1),.3,.3,0,4,[80,70,58],'flat',{lod:4});b.halo(u,s*(h+1),4.2,5,L[1],.6);b.pool(u,s*h,11,L[1],.3);}if(r()<.3)tree(b,u,(r()<.5?-1:1)*(h+3),.7,[40,58,52]);}
};
const STEP={crownspine:[34,30],ledger:[24,30],neonward:[30,30],velvet:[36,32],northwall:[52,60],scrapwick:[60,60],harborline:[60,60],grid:[78,190],verge:[90,120]},PARK={crownspine:.16,ledger:.12,neonward:.24,velvet:.26,northwall:.24,scrapwick:.14,harborline:.14,grid:.05,verge:.03};
const CARS=[[40,44,54],[56,58,66],[24,26,34],[70,40,40],[38,56,72],[78,70,52]];
for(const q of roads){if(!(++ri%60))await rest();if(!q.z||q.len<26)continue;const Z=ZONE[q.z],r=dice(q.i*977+q.a[0]*3|0),b=board((q.a[0]+q.b[0])/2,(q.a[1]+q.b[1])/2,Math.atan2(q.b[1]-q.a[1],q.b[0]-q.a[0])*180/Math.PI),big=q.k==='major',st=STEP[q.z][big?0:1];
  for(let u=-q.len/2+13+r()*8;u<q.len/2-12;u+=st*(.8+r()*.4))LIFE[q.z](b,r,q.h,u,Z.light,big);
  if(big)for(let u=-q.len/2+17,i=0;u<q.len/2-14;u+=68,i++)post(b,u,i%2?q.h+.7:-q.h-.7,LAMP);
  // cars along the kerb
  for(let u=-q.len/2+15;u<q.len/2-15;u+=7.2)for(const s of [-1,1])if(r()<PARK[q.z]){const c=near(CARS[r()*6|0],r,8),v=s*(q.h-1.4);b.box(u,v,4.8,1.9,.3,1.1,c,'flat',{lod:4});b.box(u-.2,v,2.6,1.7,1.1,1.7,mix(c,[10,14,22],.6),'flat',{lod:4,tx:.7,ty:.86});if(r()<.3)b.box(u-s*2.42,v,.12,1.6,.7,.95,STEEL,NEON,{lit:r()<.7?RED:LAMP,lod:4});}}
/* big crossings get a ring of light overhead */
cross.forEach((c,i)=>{const z=c.r.z,m={crownspine:4,neonward:6,ledger:9,velvet:16,harborline:14,scrapwick:18,northwall:16,grid:11}[z];if(c.q.k!=='major'||!m||i%m)return;const Z=ZONE[z],b=board(c.x,c.y,Math.atan2(c.r.b[1]-c.r.a[1],c.r.b[0]-c.r.a[0])*180/Math.PI),R=c.r.h+1;
  for(const u of [-1,1])for(const v of [-1,1])b.box(u*(R+1.4),v*(R+1.4),.9,.9,0,13,STEEL,'flat',{lod:2});for(const s of [-1,1]){b.box(0,s*(R+1.4),R*2+3,.7,12.4,13,STEEL,'flat',{lod:2});b.box(s*(R+1.4),0,.7,R*2+3,12.4,13,STEEL,'flat',{lod:2});}b.drum(0,0,R*.86,12.2,13,STEEL,NEON,{lit:Z.light[i%2],hole:.93,lod:2,power:.95});b.pool(0,0,R*2.4,Z.light[i%2],.4);b.halo(0,0,12,R*1.5,Z.light[i%2],.22);});

/* ---------- open lots: the ground where nothing was built ---------- */
const stall=(b,r,u,v,c)=>{b.box(u,v,3.4,2.6,0,2.3,[60,46,48],'flat',{lod:4});b.box(u,v,4.2,3.6,2.3,3.6,STEEL,NEON,{lit:c,lod:2,power:.62,ty:.15});};
const LOT={
  square(b,r,w,d,Z,L,s){s(6);const R=Math.min(w,d)*.5;b.drum(0,0,R*.4,0,.9,[70,80,96],'flat',{lod:2});b.drum(0,0,R*.36,.9,1.1,STEEL,NEON,{lit:L[0],lod:2,hole:.8});b.halo(0,0,3,R*.6,L[0],.3);for(const u of [-1,1])for(const v of [-1,1])tree(b,u*w*.36,v*d*.34,.9,TREE);if(r()<.4){b.box(0,0,1,1,1,11+r()*8,STEEL,NEON,{lit:L[0],lod:2,tx:.2,ty:.2,power:.9});}},
  market(b,r,w,d,Z,L,s){s(6);for(let u=-w/2+4;u<w/2-3;u+=5.4)for(let v=-d/2+3.4;v<d/2-2.6;v+=6.2)if(r()<.78)stall(b,r,u,v,L[r()*3|0]);string(b,-w*.2,d/2,L[1],8);string(b,w*.2,d/2,L[2],8);b.pool(0,0,Math.max(w,d)*.7,L[r()*2|0],.42);},
  court(b,r,w,d,Z,L,s){s(7);for(const u of [-1,1]){b.box(u*(w/2-1.4),0,.3,.3,0,3.6,STEEL,'flat',{lod:4});b.box(u*(w/2-2),0,.2,1.8,3,4.1,STEEL,NEON,{lit:L[0],lod:4,power:.5});}for(const u of [-1,1])for(const v of [-1,1])b.box(u*(w/2-.4),v*(d/2-.4),.4,.4,0,9,STEEL,'flat',{lod:2});b.halo(-w/2,d/2,9,7,LAMP,.5);b.halo(w/2,-d/2,9,7,LAMP,.5);b.pool(0,0,w*.6,LAMP,.2);},
  parking(b,r,w,d,Z,L,s){s(8);for(let u=-w/2+2.7;u<w/2-1.6;u+=2.7)for(const v of [-1,1])if(r()<.55){const c=near(CARS[r()*6|0],r,8);b.box(u,v*(d/2-3.4),1.9,4.7,.3,1.1,c,'flat',{lod:4});b.box(u,v*(d/2-3.4),1.7,2.6,1.1,1.7,mix(c,[10,14,22],.6),'flat',{lod:4,tx:.86,ty:.7});}},
  garden(b,r,w,d,Z,L,s){s(9);for(let i=0,n=3+w*d/110;i<n;i++)tree(b,(r()-.5)*(w-5),(r()-.5)*(d-5),.6+r()*.6,near(TREE,r,10));if(r()<.3)b.pool(0,0,w*.4,[90,255,190],.16);},
  homes(b,r,w,d,Z,L,s){s(10);for(let u=-w/2+7;u<w/2-5;u+=13)for(let v=-d/2+3;v<d/2-2;v+=5.6){const n=1+(r()*2.6|0);for(let i=0;i<n;i++)b.box(u+(r()-.5)*2,v,11.6,3.4,i*3,i*3+2.8,near(Z.wall[r()*3|0],r,20),'home',{lit:L[r()*3|0],seed:r()*255,lod:i?3:1});}if(r()<.5)string(b,0,d/2,L[1],7);b.pool(0,0,w*.45,L[1],.24);},
  scrap(b,r,w,d,Z,L,s){s(10);for(let i=0,n=6+w*d/60;i<n;i++){const q=1.5+r()*4;b.box((r()-.5)*(w-6),(r()-.5)*(d-6),q,q*.8,0,.8+r()*3.6,near(r()<.5?RUST:STEEL,r,18),'flat',{lod:i<5?2:4,turn:r()*90,tx:.6+r()*.4,ty:.6});}if(r()<.4){b.box(w*.3,0,1.2,1.2,0,14,SAND,'flat',{lod:2});b.beam(w*.42,0,13,-w*.3,0,16,.9,SAND,{lod:2});b.halo(w*.3,0,14,6,RED,.5);}},
  solar(b,r,w,d,Z,L,s){s(10);for(let v=-d/2+3;v<d/2-2;v+=4.4)b.box(0,v,w-4,3,.8,2.2,[26,40,78],'flat',{lod:2,ty:.2});},
  pool(b,r,w,d,Z,L,s){s(10);b.box(0,0,w*.7,d*.6,0,.3,[14,34,46],'flat',{lod:1});if(r()<.4)b.box(w*.1,0,8,2.6,.3,1.9,[96,88,76],'flat',{lod:2,tx:.8,ty:.7,turn:r()*50});}
};
/* a row of low houses, or of workshops in the working districts */
const ROOFC=[44,42,48];
function rows(b,r,w,d,Z,L,z){const work=z==='scrapwick'||z==='harborline';let u=-w/2;while(u<w/2-4){let q=work?12+r()*9:7+r()*5;if(w/2-u-q<5)q=w/2-u;const h=work?5+r()*5:z==='verge'?4+r()*4:8+r()*(z==='neonward'?12:6),x=u+q/2,W=near(Z.wall[r()*3|0],r,26);
  b.box(x,0,q-.3,d,0,h,W,work?'works':'home',{lit:L[r()<.7?0:r()*3|0],seed:r()*255,lod:3});
  if(work)b.box(x,-d/2-.3,q*.42,.5,.3,4,STEEL,r()<.35?NEON:'flat',{lit:L[r()*2|0],power:.45,lod:2});
  else{b.box(x,0,q-.1,d+.5,h,h+.9,mix(W,ROOFC,.5),'flat',{lod:2});if(r()<.7)b.box(x+(r()-.5)*q*.4,-d/2-1,1.8,2,0,1.3,[86,82,80],'flat',{lod:4});if(r()<.35)b.box(x+(r()-.5)*q*.4,(r()-.5)*d*.5,2.4,2.2,h+.9,h+2.6,STEEL,'flat',{lod:2});if(r()<.16)b.box(x,-d/2-.5,q*.7,1,3,3.7,STEEL,NEON,{lit:L[r()*3|0],lod:2,power:.7});}
  u+=q;}}
const tank=(b,u,v,r,h,W,c)=>{b.drum(u,v,r,0,h,W,'flat',{lod:3});b.drum(u,v,r+.3,h*.72,h*.72+.7,STEEL,NEON,{lit:c,lod:2,power:.6});};
const FIELD={
  rail(b,r,Z,L,s){s(10);for(let v=-24;v<=24;v+=8){b.box(0,v,57,1.5,0,.25,[70,66,60],'flat',{lod:2});if(r()<.6){const n=1+(r()*3|0),u0=-20+r()*12;for(let i=0;i<n;i++)b.box(u0+i*14.5,v,13.6,3.1,.5,4.4,near([[86,58,44],[56,66,76],[74,78,60]][r()*3|0],r,16),'works',{lit:L[0],seed:r()*255,lod:3});}}b.box(25,25,.8,.8,0,17,STEEL,'flat',{lod:2});b.halo(25,25,17,11,LAMP,.6);b.pool(22,22,46,LAMP,.3);},
  tanks(b,r,Z,L,s){s(10);for(const u of [-15,15])for(const v of [-15,15])if(r()<.85)tank(b,u,v,9+r()*3,8+r()*9,near([66,72,80],r,10),L[0]);b.beam(-15,0,5,15,0,5,.9,RUST,{lod:2});b.pool(0,0,50,L[0],.2);},
  solar(b,r,Z,L,s){s(10);for(let v=-24;v<=24;v+=7.5)b.box(0,v,52,4.6,1,3,[26,42,84],'flat',{lod:3,ty:.25});},
  stacks(b,r,Z,L,s){s(10);for(let u=-22;u<=22;u+=14.5)for(let v=-24;v<=24;v+=5.4){const n=r()*4|0;for(let i=0;i<n;i++)b.box(u,v,12.2,2.5,i*2.7,i*2.7+2.6,near([[52,78,112],[110,62,44],[92,88,60],[58,92,82]][r()*4|0],r,14),'flat',{lod:3});}b.box(0,0,1,1,0,19,STEEL,'flat',{lod:2});b.halo(0,0,19,12,LAMP,.6);b.pool(0,0,52,LAMP,.3);},
  heaps(b,r,Z,L,s){s(10);for(let i=0;i<5;i++){const q=12+r()*13;b.box((r()-.5)*38,(r()-.5)*38,q,q*(.6+r()*.5),0,4+r()*8,near(mix(r()<.6?RUST:STEEL,[30,28,28],.45),r,14),'flat',{lod:3,tx:.35,ty:.3,turn:r()*90});}for(let i=0;i<9;i++)b.box((r()-.5)*50,(r()-.5)*50,3+r()*3,2,0,1+r()*2,near(STEEL,r,24),'flat',{lod:4,turn:r()*90});if(r()<.3){b.box(0,0,2,2,0,24,SAND,'flat',{lod:2});b.beam(-8,0,23,24,0,25,1.3,SAND,{lod:2});b.halo(0,0,24,7,RED,.6);}},
  farm(b,r,Z,L,s){s(9);for(const v of [-19,0,19]){b.box(0,v,50,12,0,5,[40,70,66],'office',{lit:[120,255,190],seed:r()*255,lod:3,ty:.7});}b.pool(0,0,54,[90,240,170],.22);},
  grove(b,r,Z,L,s){s(9);for(let i=0;i<13;i++)tree(b,(r()-.5)*52,(r()-.5)*52,.9+r()*.8,near(TREE,r,10),i<6?3:2);}
};
const FMIX={scrapwick:['heaps','heaps','rail','rail','stacks','tanks'],harborline:['stacks','stacks','stacks','tanks','rail'],grid:['grove','farm','solar','grove','rail'],northwall:['grove','farm','solar'],verge:['heaps','grove','tanks']};
const MIXED={crownspine:['square','square','garden'],ledger:['square','square','parking'],neonward:['market','market','court','homes'],velvet:['garden','square','garden','court'],northwall:['court','garden','homes','parking','market'],scrapwick:['scrap','scrap','homes','parking'],harborline:['scrap','parking','solar','homes'],grid:['court','garden','parking','homes','solar','market'],verge:['pool','pool','garden','homes']};
{let x=0,y=0;const L=B.lots||[];for(let i=0;i<L.length;i+=6){if(!(i%90))await rest();x+=L[i];y+=L[i+1];const w=L[i+2],d=L[i+3],t=L[i+4],z=B.zones[L[i+5]],Z=ZONE[z],r=dice(x*31+y*17),b=board(x,y,t),seed=r();
  if(d<=14){rows(b,r,w,d,Z,Z.light,z);continue;}
  const lay=kind=>T.strip(b.at(-w/2,0),b.at(w/2,0),d,kind,Z.light[0],0,seed);
  if(d>50){const lay=kind=>T.strip([x-35.5,y],[x+35.5,y],71,kind,Z.light[0],0,seed);// neighbouring fields share one use, so big yards read as one place
    const M=FMIX[z],q=dice(Math.round(x/420)*131+Math.round(y/420)*17);FIELD[M[q()*M.length|0]](b,r,Z,Z.light,lay);}
  else{const M=MIXED[z];LOT[M[r()*M.length|0]](b,r,w,d,Z,Z.light,lay);}}}

await rest();
/* ---------- parks: trees, and the lakes of light in between ---------- */
const inside=(p,g)=>{let c=false;g.forEach(r=>{for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}});return c;};
G.parks.features.forEach(f=>(f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates]).forEach(g=>{const p=g.map(r=>r.map(xy)),X=p[0].map(q=>q[0]),Y=p[0].map(q=>q[1]),r=dice(77);for(let x=Math.min(...X);x<Math.max(...X);x+=27)for(let y=Math.min(...Y);y<Math.max(...Y);y+=27){const q=[x+(r()-.5)*24,y+(r()-.5)*24];const clump=Math.sin(q[0]/95)+Math.cos(q[1]/120)+Math.sin((q[0]+q[1])/210);if(clump<-.5||r()<.25||!inside(q,p))continue;const b=board(q[0],q[1],r()*90);tree(b,0,0,1+r()*.9,near(TREE,r,10),r()<.45?1:2);if(r()<.03){b.halo(0,0,5,22,[90,255,200],.22);b.pool(0,0,34,[80,240,190],.24);}}}));

await rest();
/* ---------- the waterfront: a lit quay, and its light on the water ---------- */
G.land.features.forEach(f=>(f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates]).forEach(g=>g.forEach(r=>{const p=r.map(xy);let area=0;for(let i=1;i<p.length;i++)area+=p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1];let run=0;const L=p.length;
  for(let i=1;i<L;i++){let a=p[i-1],b=p[i];const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<4)continue;const z=zoneOf((a[0]+b[0])/2,(a[1]+b[1])/2);if(!z)continue;const c=ZONE[z].light[0];if(area<0)[a,b]=[b,a];// walk with the land on the left
    T.strip(a,b,72,5,c,run);const nx=-(b[1]-a[1])/len*3.4,ny=(b[0]-a[0])/len*3.4;if(z!=='verge')T.strip([a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],7,4,c,run);run+=len;}})));
await T.more(rest);
return {roads:roads.length,cross:cross.length};
};
