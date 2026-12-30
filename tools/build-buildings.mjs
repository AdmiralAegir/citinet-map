// Builds buildings.js: New York in 2077, block by block.
// It finds the real city blocks between the streets, decides what kind of block each one is (from its zone, the skyline
// and its neighbours) and then builds the whole block as one plan. No building here is a real one. Change the numbers and run
//   node tools/build-buildings.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {MODELS} from './landmark-models.mjs';
import {swapShapes,moveBig,MEGA_KINDS,pack} from './zone-shapes.mjs';
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const ctx={window:{}};vm.createContext(ctx);
for(const f of ['streets.js','geo.js','data.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),ctx);
const {CITINET_STREETS:ST,CITINET_GEO:G,CITINET:D}=ctx.window;
D.landmarks=(D.landmarks||[]).filter(l=>!l.own);// structures.js draws these itself and clears its own ground, so the rest of the city stays as it is

/* the skyline: where the city rises. [lon, lat, height 0 to 1, reach in metres]. Between Midtown and the Ledger it dips, as it always did */
const PEAKS=[[-73.978,40.7575,1,950],[-73.9685,40.7565,.72,620],[-73.9835,40.7655,.8,560],[-74.0015,40.7535,.72,420],[-73.987,40.7475,.5,520],[-74.0105,40.7073,1,430],[-74.0065,40.7125,.7,330],[-73.985,40.6925,.55,480],[-73.943,40.7475,.62,520],[-73.9615,40.7205,.3,420],
  [-73.9225,40.8265,.4,650],[-73.8995,40.862,.34,600],[-73.8301,40.7596,.6,520],[-73.801,40.7022,.55,560],[-73.8913,40.7466,.42,480],[-73.9476,40.6323,.42,520],[-73.9315,40.6689,.4,620],[-73.9102,40.665,.45,650],[-73.952,40.651,.3,420],[-73.845,40.72,.36,520],[-74.0735,40.6435,.5,480],[-73.979,40.576,.3,500],[-73.962,40.777,.36,900],[-73.978,40.781,.36,900],[-73.984,40.729,.22,500]];
const ZONES=['crownspine','ledger','neonward','velvet','northwall','scrapwick','harborline','grid','verge'];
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
const ids=ZONES;
G.districts.features.forEach(f=>{const z=ids.indexOf(f.properties.id)+1;polys(f.geometry).forEach(p=>fillPoly(p,i=>zone[i]=z));});
G.parks.features.forEach(f=>polys(f.geometry).forEach(p=>fillPoly(p,i=>free[i]=0)));
const land=free.slice();const open0=free.slice();// land without parks, before the streets are cut out: megabuildings may stand over a street
const ang=new Int16Array(W*H).fill(-1);// which way the nearest street runs, in tenths of a degree, folded to 0 to 90
function disc(x,y,r,t=-1){const n=Math.ceil(r/R),cx=Math.floor((x-X0)/R),cy=Math.floor((y-Y0)/R);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)if((i*i+j*j)*R*R<=r*r&&cx+i>=0&&cx+i<W&&cy+j>=0&&cy+j<H){const k=(cy+j)*W+cx+i;free[k]=0;if(t>=0)ang[k]=t;}}
const HALF={minor:6,major:11,exwy:17,bridge:14};const segs=[];
ST.features.forEach(f=>parts(f.geometry).forEach(c=>{const p=c.map(xy);for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1)continue;const h=HALF[f.properties.k],t=Math.round(((Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI)%90+90)%90*10)%900;
  for(let s=0;s<=l;s+=R)disc(a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l,h,t);
  if(l>=34&&(f.properties.k==='minor'||f.properties.k==='major')&&!/PATH|GREENWAY|TRAIL|FOOTBRIDGE/.test(f.properties.n))segs.push([a,b,l,h]);}}));

/* landmarks: one hand-made building per listed place. [dx,dy,width,depth,turn,base,top,colour] in metres.
   colour: b body, a district accent, w white light, k black, c the place's own type colour */
const M=-29;// Manhattan's cross streets run 29 degrees down from due east, so u = along the street towards the East River, v = up the avenue
const tiers=(w,d,h,n,t=M)=>{const o=[];for(let i=0;i<n;i++){const s=1-i*.62/n,b=h*(1-(1-i/n)**1.25),e=h*(1-(1-(i+1)/n)**1.25);o.push([0,0,w*s,d*s,t,b,e-3,'b'],[0,0,w*s+3,d*s+3,t,e-3,e,'a']);}return o;};
const LM={
  // finished glass, then bare floors on steel, then the lit bar on top; two lifts run up the outside
  'high-steel':[[0,0,54,54,M,0,9,'k'],[0,0,44,44,M,9,182,'b'],[0,0,45.5,45.5,M,180,182,'m'],[0,0,15,15,M,182,250,'k'],...[-20,0,20].flatMap(u=>[-20,0,20].filter(v=>u||v).map(v=>[u,v,2.6,2.6,M,182,250,'m'])),...[193,204,215,226,237].map(z=>[0,0,43,43,M,z,z+1.2,'m']),[0,0,46,46,M,249,251,'o'],[0,0,45,45,M,251,274,'k'],...[257,265].map(z=>[0,0,45.6,45.6,M,z,z+.8,'o']),[0,0,47,47,M,273,275,'o'],[0,-29,40,13,M,249,250.4,'m'],[0,-35.2,40,.8,M,250.4,252,'o'],[-11,8,17,17,M,275,276.6,'m'],[12,-8,17,17,M,275,276.6,'m'],[-11,8,5,5,M,276.6,277.2,'w'],[12,-8,5,5,M,276.6,277.2,'w'],...[-10,10].flatMap((v,i)=>[[24.6,v,2.2,3.4,M,0,272,'m'],[26,v,1,1,M,4,268,'o'],[26,v,5,6,M,i?150:58,i?157:65,'o']])],
  'the-danforth':[[0,0,64,48,M,0,18,'k'],[0,0,65,49,M,17,18.4,'o'],[0,3,44,34,M,18,92,'m'],[0,3,45,35,M,55,56,'m'],[0,3,46,36,M,91,93,'a'],[0,-27,30,8,M,0,2,'s'],[0,-24.6,16,.8,M,2,13,'o'],[-19,-29,5,5,M,0,6,'m'],[19,-29,5,5,M,0,6,'m'],[-24,-22,4,4,M,18,23,'m'],[24,-22,4,4,M,18,23,'m']],
  // bow towards the city, the island on the south side, one aircraft lift out over the water
  'the-intrepid':[[0,0,236,27,M,0,12,'m'],[126,0,20,14,M,0,12,'m'],[0,0,262,38,M,12,15,'k'],[0,0,240,.9,M,15,15.5,'w'],[-30,-14,46,9,M,15,29,'m'],[-34,-14,24,8,M,29,40,'m'],[-34,-14,24.6,8.6,M,36,37.2,'o'],[-34,-14,3,3,M,40,62,'m'],[-34,-14,12,2,M,54,55.4,'w'],[-104,25,18,13,M,9,11,'m'],[0,-13.8,190,.8,M,6,9.5,'o'],[0,13.8,190,.8,M,6,9.5,'o'],...[[-84,7],[-52,8],[12,7],[44,-6],[80,5]].flatMap(([u,v])=>[[u,v,13,6,M,15,18.4,'k'],[u,v,13.4,1,M,16,16.8,'w']]),...[-112,-8,64,112].map(u=>[u,17,1.4,1.4,M,15,29,'w'])],
  'corrigans':[[-19,0,25,44,M,0,58,'s'],[19,0,25,44,M,0,66,'s'],[0,0,13,42,M,0,20,'s'],[0,-21.4,6,.8,M,3,8,'o']],
  'sunset-lanes':[[0,0,40,24,20,0,8,'b'],[0,0,41,25,20,8,9,'m'],[-9,-12.5,14,.8,20,1,5,'w'],[13,-12.5,5,.8,20,0,4,'o'],[13,-17,8,8,20,0,1,'o']],
  'stitchcraft':[[0,0,40,26,20,0,22,'s'],[0,0,41,27,20,22,24,'m'],[0,-13.4,30,.8,20,1,8,'w'],[0,-13.4,34,.8,20,11,19,'o']],
  // rows of vehicles on an open lot, a hut and light masts
  'switchs-lot':[[0,0,84,56,20,0,1,'k'],[-34,20,12,9,20,1,8,'b'],[-34,20,13,10,20,8,9,'o'],...[-18,-4,10,24].flatMap(v=>[...Array(8)].map((_,i)=>[-22+i*7.6+(v>20?8:0),v-4,3,6.4,20,1,3.6,['m','r','w','k','n'][(i*3+v+18)%5]])).filter(b=>b[0]<38),...[-40,40].flatMap(u=>[-26,26].map(v=>[u,v,1.4,1.4,20,1,20,'w']))],
  'plasma-0-60':[[0,0,24,18,M,0,12,'k'],[0,0,25,19,M,12,14,'a'],[0,-9.4,20,.8,M,1,10,'w'],[0,0,7,7,M,14,30,'w']],
  // a gallery floor of glass under a plain white cube
  'baptiste':[[0,0,34,28,M,0,12,'w'],[0,0,40,32,M,12,46,'s'],[0,0,41,33,M,28,29,'o'],[0,-16.4,6,.8,M,14,44,'o'],[0,0,26,20,M,46,50,'k']],
  'the-anvil':[['o',0,0,72,0,0,8,'k'],['o',0,0,66,0,8,34,'m',1.16],['o',0,0,78,68,34,38,'r'],['o',0,0,74,0,34,50,'k',.7],['o',0,0,40,33,50,53,'r'],...[...Array(12)].map((_,i)=>{const a=i*Math.PI/6;return [Math.cos(a)*76,Math.sin(a)*76,5,5,0,0,46,'m'];})],
  // hotel and casino on legs above the high water, two leaning wings and a crown of light
  'the-marquess':[...[-36,-12,12,36].flatMap(u=>[-16,16].map(v=>[u,v,6,6,0,0,14,'s'])),[0,0,92,48,0,14,36,'k'],[0,0,95,51,0,18,20,'o'],[0,0,95,51,0,33,36,'o'],[-20,0,28,30,0,36,168,'b'],[20,0,28,30,0,36,204,'b'],...[60,90,120,150].flatMap(z=>[[-20,0,29.4,31.4,0,z,z+2,'o'],[20,0,29.4,31.4,0,z,z+2,'o']]),[20,0,29.4,31.4,0,180,182,'o'],[0,0,14,18,0,100,112,'w'],[-20,0,32,34,0,168,174,'o'],[20,0,32,34,0,204,212,'o'],[20,0,10,10,0,212,236,'o']],
  // six open glass decks, a car on every one
  'halden-motors':[...[0,8,16,24,32,40].flatMap((z,i)=>[[0,0,58,30,M,z,z+1.4,'w'],[-18+(i*13)%36,-9,4.6,9,M,z+1.4,z+3.6,['r','o','m','n','w','r'][i]],[2+(i*17)%22,6,4.6,9,M,z+1.4,z+3.6,['m','w','r','o','n','m'][i]]]),[0,2,54,22,M,1,46,'k'],[24,13,8,8,M,0,54,'m'],[0,0,59,31,M,48,50,'w']],
  'hotel-mirabel':[[0,0,30,24,M,0,48,'b'],[0,0,31,25,M,0,6,'k'],...[...Array(11)].map((_,i)=>[((i*7)%3-1)*8,-12.6,7,1.4,M,7+i*3.7,9.6+i*3.7,['h','o','a','r'][i%4]]),[0,0,31.4,25.4,M,48,51,'h'],[0,0,9,9,M,51,60,'h',.2]],
  'silvercup':[[-34,0,60,64,20,0,22,'s'],[34,0,60,64,20,0,22,'s'],[-34,0,61,65,20,22,23.4,'m'],[34,0,61,65,20,22,23.4,'m'],...[-34,34].flatMap(u=>[-16,16].map(v=>[u,v,40,5,20,23.4,26,'w'])),[-34,-32.8,22,1.2,20,0,16,'o'],[34,-32.8,22,1.2,20,0,16,'k'],[0,26,12,12,20,0,62,'b'],[0,26,13,13,20,58,62,'o']],
  'concourse-bail':[[0,0,22,18,30,0,15,'s'],[0,0,23,19,30,15,16.4,'m'],[0,-9.4,16,.8,30,1,5,'w'],[0,-10,2,2,30,7,14,'r']],
  // white villas on floats around a central pier, a gatehouse and a fence of lights
  'tidewater':[[0,0,190,5,0,0,2.4,'s'],...[-75,-45,-15,15,45,75].flatMap((u,i)=>[-24,24].flatMap(v=>[[u,v,22,24,0,0,2,'s'],[u,v,16,16,0,2,8,'w'],[u+(i%2?2:-2),v,12,12,0,8,13,'k'],[u,v*1.4,8,3,0,2,2.6,'g'],[u,v/2.4,2.4,14,0,0,1.8,'s']])),[-104,0,16,14,0,0,9,'w'],[-104,0,17,15,0,9,10,'o'],...[-90,-54,-18,18,54,90].flatMap(u=>[-46,46].map(v=>[u,v,1.2,1.2,0,0,9,'o']))],
  'club-dawn':[...tiers(62,62,330,5),[0,0,16,16,M,330,400,'w'],[0,0,5,5,M,400,470,'a']],
  'house-of-vanta':[[0,0,95,46,M,0,44,'k'],[0,0,98,50,M,44,48,'a'],[-30,17,18,18,M,0,96,'k'],[30,-17,18,18,M,0,96,'k'],[-30,17,20,20,M,96,100,'w'],[30,-17,20,20,M,96,100,'w'],[0,0,60,14,M,48,66,'a']],
  'civic-steps':[[0,0,110,80,M,0,5,'w'],[0,0,96,66,M,5,10,'b'],[0,0,80,50,M,10,42,'w'],[0,0,86,56,M,42,48,'a']],
  'records-hall':[[0,0,86,58,M,0,8,'w'],[0,0,72,44,M,8,46,'b'],[0,0,78,50,M,46,52,'w'],[0,0,26,26,M,52,150,'b'],[0,0,30,30,M,150,155,'a']],
  'crowngate':[[0,0,120,70,M,0,16,'w'],[0,0,124,74,M,16,20,'a'],[-34,0,40,46,M,20,560,'b'],[34,0,40,46,M,20,480,'b'],[0,0,40,16,M,300,316,'a'],[-34,0,43,49,M,560,566,'w'],[34,0,43,49,M,480,486,'w']],
  'lifeline':[[0,0,64,52,M,0,230,'b'],[0,0,80,80,M,230,236,'w'],[0,0,30,8,M,236,240,'c'],[0,0,8,30,M,236,240,'c']],
  'winter-garden':[[0,0,90,60,M,0,18,'g'],[0,0,60,40,M,18,30,'g']],
  'orchid-hq':[...tiers(70,60,360,3,45),[0,0,20,20,45,360,430,'w']],
  'yards':[[0,0,130,90,20,0,12,'b'],[-40,10,10,10,20,0,75,'w'],[0,24,95,7,20,75,82,'a'],[40,38,10,10,20,82,95,'a']],
  'redline-wharf':[-90,0,90].flatMap((o,i)=>[[o*.5-14,o*.86,6,6,30,0,60+i*18,'y'],[o*.5+14,o*.86,6,6,30,0,60+i*18,'y'],[o*.5-20,o*.86,90,7,30,60+i*18,67+i*18,'y'],[o*.5,o*.86+12,24,10,30,8,20,'b']]),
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
// the numbers above are along and across the street, so turn them with the building
for(const [id,m] of Object.entries(LM))if(id!=='redline-wharf')m.forEach(b=>{if(b[0]!=='o'&&(b[0]||b[1])){const t=b[4]*Math.PI/180;[b[0],b[1]]=[b[0]*Math.cos(t)-b[1]*Math.sin(t),b[0]*Math.sin(t)+b[1]*Math.cos(t)];}});
const H0={corp:220,clinic:30,club:36,bar:24,food:14,civic:36,media:60,workshop:16,ripperdoc:16,residential:26,industrial:20};
const landmarks={};
const r1=v=>typeof v!=='number'?v:Math.abs(v)<3?Math.round(v*100)/100:Math.round(v*10)/10;
/* the block grid at a spot: the direction of the closest street, 0 to 90 degrees */
const cell=(x,y)=>Math.floor((y-Y0)/R)*W+Math.floor((x-X0)/R);
const gridAt=(x,y)=>{const n=new Map();for(let r=0;r<=60;r+=10)for(let a=0;a<16;a++){const t=ang[cell(x+Math.cos(a*Math.PI/8)*r,y+Math.sin(a*Math.PI/8)*r)];if(t>=0){const k=Math.round(t/20)%45,o=n.get(k)||[0,0];o[0]+=1/(1+r/20);o[1]=t/10;n.set(k,o);}}let best=[0,null];n.forEach(o=>{if(o[0]>best[0])best=o;});return best[1];};
/* set a model down properly: turned with the streets around it, and moved off the street into its own block */
const FREE=/bridge|intrepid|tidewater|verrazzano|statue|governors|embers|skyport|laguardia|fresh-kills|the-third|unisphere|wonder|navy-yard|wall-line|overgrid|redline|blackwater|breakers|vessel|washington-arch|flatiron/,shift=[];
const OLD=new Set((D.landmarks||[]).filter(l=>l.built==='old').map(l=>l.id));// real landmarks stay where they really are
function settle(id,m,x,y){if(FREE.test(id))return [m,x,y];
  const main=m.reduce((a,b)=>b[0]!=='o'&&(!a||b[2]*b[3]>a[2]*a[3])?b:a,null),t0=main?main[4]:0,g=gridAt(x,y);let dt=g===null?0:((g-t0)%90+90)%90;if(dt>45)dt-=90;
  const c=Math.cos(dt*Math.PI/180),s=Math.sin(dt*Math.PI/180),q=k=>m.map(b=>{const o=b.slice(),i=b[0]==='o'?1:0;[o[i],o[i+1]]=[(b[i]*c-b[i+1]*s)*k,(b[i]*s+b[i+1]*c)*k];if(i)o[3]*=k,o[4]*=k;else{o[2]*=k;o[3]*=k;o[4]+=dt;}return o;});
  const cost=(p,X,Y)=>{let bad=0,n=0;for(const b of p){const o=b[0]==='o',lo=o?b[5]:b[5];if(lo>14)continue;const [dx,dy,w,d,t]=o?[b[1],b[2],b[3]*1.7,b[3]*1.7,0]:b,C=Math.cos(t*Math.PI/180),S=Math.sin(t*Math.PI/180);for(let u=-w/2;u<=w/2+.1;u+=Math.max(4,w/9))for(let v=-d/2;v<=d/2+.1;v+=Math.max(4,d/9)){n++;const i=cell(X+dx+u*C-v*S,Y+dy+u*S+v*C);if(!free[i])bad+=land[i]?1:3;}}return n?bad/n:0;};
  let best=null;const before=cost(q(1),x,y);for(const k of [1,.88,.76]){const p=q(k);for(let r=0;r<=(OLD.has(id)?24:72);r+=6)for(let a=0;a<(r?16:1);a++){const X=x+Math.cos(a*Math.PI/8)*r,Y=y+Math.sin(a*Math.PI/8)*r,e=cost(p,X,Y)+r*.0022+(1-k)*.55;if(!best||e<best.e)best={e,p,X,Y,k,r};}}
  shift.push([id,Math.round(dt),Math.round(best.r),best.k,before.toFixed(2),cost(best.p,best.X,best.Y).toFixed(2)]);return [best.p,best.X,best.Y];}
const claim=(m,x,y)=>m.forEach(b=>{// keep the ground under it free of other buildings; long shapes such as bridges are cleared piece by piece
  if(b[0]==='o')disc(x+b[1],y+b[2],Math.min(b[3],110)+4);else{const n=Math.max(1,Math.ceil(b[2]/12)),k=Math.max(1,Math.ceil(b[3]/12)),c=Math.cos(b[4]*Math.PI/180),q=Math.sin(b[4]*Math.PI/180);for(let i=0;i<n;i++)for(let j=0;j<k;j++){const u=(-.5+(i+.5)/n)*b[2],v=(-.5+(j+.5)/k)*b[3];disc(x+b[0]+u*c-v*q,y+b[1]+u*q+v*c,Math.max(b[2]/n,b[3]/k)*.6+4);}}});
const spots=[],moved=[],ALONE={'governors-island':760,'statue-of-liberty':260,'embers-rikers':620,'kennedy-skyport':900,'laguardia':420,'unisphere':260,'fresh-kills':500,'yankee-stadium':170,'washington-arch':90};// metres kept free of ordinary buildings around it
const place=(p,m)=>{const [x0,y0]=xy([p.lon,p.lat]),[q,x,y]=settle(p.id,m,x0,y0);landmarks[p.id]=q.map(b=>{const o=b.slice(),i=b[0]==='o'?1:0;const far=Math.hypot(x-x0,y-y0)>15;if(!far){o[i]+=x-x0;o[i+1]+=y-y0;}return o.map(r1);});spots.push([x,y,p.built?170:85]);if(Math.hypot(x-x0,y-y0)>15)moved.push([p.id,LON0+x/MX,LAT0+y/MY]);claim(q,x,y);if(ALONE[p.id])disc(x,y,ALONE[p.id]);};
// the landmarks in data.js have their models in landmark-models.mjs. They choose their spot first, the listed places after them
(D.landmarks||[]).forEach(l=>{if(!MODELS[l.id])console.warn('no model yet for',l.id,'(it gets a plain tower)');place(l,MODELS[l.id]?MODELS[l.id](l):[[0,0,50,40,M,0,120,'b'],[0,0,53,43,M,116,121,'a']]);});
D.places.forEach(p=>place(p,LM[p.id]||[[0,0,34,28,M,0,H0[p.type]||18,'b'],[0,0,35.5,29.5,M,H0[p.type]||18,(H0[p.type]||18)+1.6,'c']]));
/* megabuildings: big shapes you can navigate by. None of them is a listed place. n: how many · kind: the shape (drawn in city3d.js) · h: height · apart: metres between them */
const MEGA={
  crownspine:{n:5, kind:['twin','arch','twin'],h:[430,640],apart:560},
  ledger:    {n:1, kind:['twin'],h:[360,480],apart:420},
  neonward:  {n:7, kind:['sign','hive','hive'],h:[180,290],apart:480},
  velvet:    {n:5, kind:['sign','garden'],h:[130,200],apart:600},
  northwall: {n:7, kind:['block','hive','round'],h:[150,240],apart:900},
  scrapwick: {n:7, kind:['works','farm','works','hive'],h:[100,170],apart:900},
  harborline:{n:6, kind:MEGA_KINDS.harborline,h:[100,160],apart:800},
  grid:      {n:15,kind:MEGA_KINDS.grid,h:[190,400],apart:1500},
  verge:     {n:4, kind:['farm','round'],h:[90,150],apart:2600}
};
const quiet=[...D.landmarks||[]].filter(l=>ALONE[l.id]).map(l=>[...xy([l.lon,l.lat]),ALONE[l.id]+90]);// islands and squares that stay as they are
const mega=[];
{const hoods=D.neighborhoods.map(n=>xy([n.lon,n.lat]));
 const dry=(x,y,r,z)=>{for(let a=0;a<16;a++)for(const k of [0,.5,1]){const i=Math.floor((y+Math.sin(a*Math.PI/8)*r*k-Y0)/R)*W+Math.floor((x+Math.cos(a*Math.PI/8)*r*k-X0)/R);if(!open0[i]||ids[zone[i]-1]!==z)return false;}return true;};
 for(const [z,m] of Object.entries(MEGA)){const zi=ids.indexOf(z)+1;let x1=W,x2=0,y1=H,y2=0;for(let y=0;y<H;y+=8)for(let x=0;x<W;x+=8)if(zone[y*W+x]===zi){x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);}
  const mine=[];for(let t=0;t<60000&&mine.length<m.n;t++){const x=X0+(x1+(x2-x1)*rnd())*R,y=Y0+(y1+(y2-y1)*rnd())*R;
   if(!dry(x,y,80,z)||spots.some(s=>Math.hypot(s[0]-x,s[1]-y)<210)||quiet.some(s=>Math.hypot(s[0]-x,s[1]-y)<s[2])||z==='crownspine'&&!PEAKS.some(([a,b,h,r])=>h>.3&&Math.hypot(xy([a,b])[0]-x,xy([a,b])[1]-y)<r*1.1)||mine.some(s=>Math.hypot(s[0]-x,s[1]-y)<m.apart))continue;
   if(z==='grid'&&!hoods.some(h=>Math.hypot(h[0]-x,h[1]-y)<2600))continue;
   mine.push([x,y]);mega.push([m.kind[mine.length%m.kind.length],z,Math.round(x),Math.round(y),Math.round(gridAt(x,y)??0),Math.round(pick(m.h))]);disc(x,y,78);}}}
// structures that run through the city: the flood wall and the dead expressway
const runs=[];
{const wall=D.places.find(p=>p.id==='wall-line');const [wx,wy]=xy([wall.lon,wall.lat]);
 const og=[];ST.features.filter(f=>/LONG ISLAND EXPY|BROOKLYN QUEENS EXPY|KOSCIUSZKO/.test(f.properties.n)).forEach(f=>parts(f.geometry).forEach(c=>{const p=c.map(xy);for(let i=1;i<p.length;i++){const m=[(p[i][0]+p[i-1][0])/2,(p[i][1]+p[i-1][1])/2],z=zone[Math.floor((m[1]-Y0)/R)*W+Math.floor((m[0]-X0)/R)];if(ids[z-1]==='scrapwick')og.push([...p[i-1],...p[i]].map(Math.round));}}));
 runs.push({id:'overgrid',d:'scrapwick',w:22,base:14,top:18,c:'a',s:og});
 const shore=[];polys(G.land.features[0].geometry).forEach(p=>p.forEach(r=>{for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];const near=[[0,0],[40,0],[-40,0],[0,40],[0,-40]].some(([dx,dy])=>ids[zone[Math.floor((m[1]+dy-Y0)/R)*W+Math.floor((m[0]+dx-X0)/R)]-1]==='northwall');if(near&&Math.hypot(m[0]-wx,m[1]-wy)<3600&&m[0]>-400)shore.push([...a,...b].map(Math.round));}}));
 runs.push({id:'wall-line',d:'northwall',w:12,base:0,top:26,c:'a',s:shore});}

/* ---------- the city plan ---------- */
// land just outside a zone's drawn border still belongs to it here
{let edge=[];for(let i=0;i<zone.length;i++)if(zone[i])edge.push(i);for(let k=0;k<140&&edge.length;k++){const next=[];for(const i of edge)for(const j of [i-1,i+1,i-W,i+W])if(j>=0&&j<zone.length&&!zone[j]&&land[j]){zone[j]=zone[i];next.push(j);}edge=next;}}
const TOP=PEAKS.map(([lon,lat,h,r])=>[...xy([lon,lat]),h,r]);
const rise=(x,y)=>{let k=0;for(const [a,b,h,r] of TOP){const d=((x-a)**2+(y-b)**2)/(r*r);if(d<6)k=Math.max(k,h*Math.exp(-d*.8))+.25*Math.min(k,h*Math.exp(-d*.8));}return Math.min(1,k);};
const hash=(a,b)=>{let t=Math.imul(a*374761393+b*668265263|0,1274126177);t^=t>>>15;return(t>>>0)/4294967296;};
// slow, smooth chance: neighbouring blocks get the same answer, so parts of a zone have a character of their own
const drift=(x,y,s,q=0)=>{const X=x/s,Y=y/s,i=Math.floor(X),j=Math.floor(Y),f=X-i,g=Y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return (hash(i+q*97,j)*(1-u)+hash(i+1+q*97,j)*u)*(1-v)+(hash(i+q*97,j+1)*(1-u)+hash(i+1+q*97,j+1)*u)*v;};
/* kinds of mass; city3d.js draws each of them */
const KINDS=['rows','wall','houses','stone','podium','steps','split','crown','mono','drum','frame','plug','stilts','arcology','slab','shed','works','containers','office','terrace','carpet','fin','shard','twist','bundle','gate','graft','pile','dome','tanks','hulk','cool','ring','cross','zig','hall','mill','glass','ship','racks','cold','silos','stacks'],KI=Object.fromEntries(KINDS.map((k,i)=>[k,i]));
const arcs=[],apart=(x,y,m)=>!arcs.some(q=>Math.hypot(q[0]-x,q[1]-y)<m)&&arcs.push([x,y]);// cities in one building: rare, and never close together
const out=[],lots=[],pods=[],n=Object.fromEntries(ids.map(i=>[i,0]));let group=0;
const known=[...D.neighborhoods,...D.places,...(D.landmarks||[]).filter(l=>!/verrazzano|fresh|laguardia|skyport/.test(l.id))].map(n=>xy([n.lon,n.lat]));
const lab=new Int32Array(W*H),stack=new Int32Array(W*H);
const fl=h=>Math.max(1,Math.round(h/3.4))*3.4;// whole floors
const between=(a,b)=>a+(b-a)*rnd();
const recent=[];// never the same tower twice in a row, or three doors down
const fresh=l=>{const o=l.filter(k=>!recent.includes(k)),k=(o.length?o:l)[Math.floor(rnd()*(o.length||l.length))];recent.push(k);if(recent.length>5)recent.shift();return k;};
const one=o=>{let t=0;for(const k in o)t+=o[k];t*=rnd();for(const k in o)if((t-=o[k])<=0)return k;return Object.keys(o)[0];};// {kind: weight}

function block(cells,id,z){
  /* the block's own grid: the direction of the streets around it */
  const votes=new Float64Array(45);for(const i of cells)for(const j of [i-1,i+1,i-W,i+W]){const t=ang[j];if(!free[j]&&t>=0)votes[Math.round(t/20)%45]++;}
  let bi=0,bv=-1;for(let i=0;i<45;i++){const v=votes[i]+.7*(votes[(i+1)%45]+votes[(i+44)%45]);if(v>bv){bv=v;bi=i;}}
  let sum=0,cnt=0;for(const i of cells)for(const j of [i-1,i+1,i-W,i+W]){let t=ang[j];if(free[j]||t<0)continue;t/=10;let d=t-bi*2;if(d>45)d-=90;if(d<-45)d+=90;if(Math.abs(d)<3.1){sum+=d;cnt++;}}
  let a=cnt?bi*2+sum/cnt:0;const at=i=>[X0+(i%W+.5)*R,Y0+(Math.floor(i/W)+.5)*R];
  const span=t=>{const c=Math.cos(t*Math.PI/180),s=Math.sin(t*Math.PI/180),U=[],V=[];for(let q=0,st=Math.max(1,cells.length>>9);q<cells.length;q+=st){const [x,y]=at(cells[q]);U.push(x*c+y*s);V.push(-x*s+y*c);}U.sort((p,q)=>p-q);V.sort((p,q)=>p-q);const e=Math.floor(U.length*.012);return [U[e]-R/2,U[U.length-1-e]+R/2,V[e]-R/2,V[V.length-1-e]+R/2];};
  let e=span(a);if(e[1]-e[0]<e[3]-e[2]){a+=90;e=span(a);}
  const rad=a*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),um=(e[0]+e[1])/2,vm=(e[2]+e[3])/2,L=e[1]-e[0],D=e[3]-e[2],to=(u,v)=>[(um+u)*c-(vm+v)*s,(um+u)*s+(vm+v)*c];
  const inside=(u,v)=>{const [x,y]=to(u,v),i=cell(x,y);return lab[i]===id;};
  // does it fit? A piece that sticks out over a street is cut back; if too little is left it is not built
  const fit=(u,v,w,d,minW,minD)=>{let u0=u-w/2,u1=u+w/2,v0=v-d/2,v1=v+d/2;const col=(q)=>{let k=0,m=0;for(let t=v0+2;t<=v1-1.9;t+=Math.max(3,(v1-v0-4)/5)){m++;if(inside(q,t))k++;}return m?k/m:0;},row=(q)=>{let k=0,m=0;for(let t=u0+2;t<=u1-1.9;t+=Math.max(3,(u1-u0-4)/14)){m++;if(inside(t,q))k++;}return m?k/m:0;};
    for(let k=0;k<60;k++){if(u1-u0<minW||v1-v0<minD)return null;const l=col(u0+2),r=col(u1-2),b=row(v0+2),t=row(v1-2),m=Math.min(l,r,b,t);if(m>=.84)break;if(m===b)v0+=3;else if(m===t)v1-=3;else if(m===l)u0+=4;else u1-=4;}
    let k=0,m=0;for(let p=u0+3;p<=u1-2.9;p+=Math.max(4,(u1-u0-6)/9))for(let q=v0+3;q<=v1-2.9;q+=Math.max(4,(v1-v0-6)/5)){m++;if(inside(p,q))k++;}return m&&k/m>.86?[(u0+u1)/2,(v0+v1)/2,u1-u0,v1-v0]:null;};
  const [cx,cy]=to(0,0),f=rise(cx,cy),g=(group=(group+1)%61),reg=cells.length*R*R/(L*D);
  const put=(kind,u,v,w,d,h,o={})=>{const q=o.raw?[u,v,w,d]:fit(u,v,w,d,o.minW||10,o.minD||8);if(!q)return null;const [x,y]=to(q[0],q[1]);
    // nothing may tower over a landmark or a listed place: close by, buildings stay low
    if(h>38)for(const [a,b,m] of spots){const e=Math.hypot(a-x,b-y);if(e<m)h=Math.min(h,34+e*(m>100?.34:.6));}if(o.lo&&h<o.lo+30)return null;
    out.push([Math.round(x),Math.round(y),Math.round(q[2]*2)/2,Math.round(q[3]*2)/2,Math.round((a+(o.flip?180:0)+(o.turn||0)+720)%360*10)/10,Math.round(h),ids.indexOf(z),KI[kind],g,Math.round(o.lo||0)]);n[z]++;return q;};
  const lot=(u,v,w,d)=>{const q=fit(u,v,Math.min(w,66),Math.min(d,44),14,12);if(!q)return;const [x,y]=to(q[0],q[1]);lots.push([Math.round(x),Math.round(y),Math.round(q[2]),Math.round(Math.max(15,q[3])),Math.round((a+360)%360),ids.indexOf(z)]);};

  const home=Math.min(...known.map(q=>Math.hypot(q[0]-cx,q[1]-cy))),fine=home<1000||f>.25;
  /* one side of a street: buildings of different width, height and depth next to each other, and now and then a gap where people made something.
     kinds: {kind: weight}. Close to the places on the map the buildings are narrow, far away they are wide, so the city stays light */
  const street=(kinds,h,dep,v,flip,o={})=>{const l=o.l||L,m=o.m||0,size=(o.size||1)*(fine?1:2.3);let u=-l/2,last=0;
    while(u<l/2-9){let w=(rnd()<.24?between(17,26):rnd()<.72?between(28,50):between(52,88))*size;if(l/2-u-w<16*size)w=l/2-u;const mid=u>-l/2+20&&u+w<l/2-20;
      if(mid&&rnd()<(o.gap??.07)&&w<60){lot(m+u+w/2,v,w-4,dep);u+=w;last=0;continue;}
      const q=rnd(),wild=o.wild??1;let k=q<.5?between(.86,1.12):q<.74?between(.5,.78):q<.94?between(1.25,1.7):between(1.8,o.spike||2);k=1+(k-1)*wild;if(Math.abs(k-last)<.09)k+=.16;last=k;
      put(one(kinds),m+u+w/2,v+(flip?-1:1)*between(0,o.shy??2.5),w-.4,dep*between(.88,1.18),fl(h*k),{flip,minD:7});u+=w;}};
  const both=(kinds,h,dep,o={})=>{const two=D>dep*2+8;if(!two){street(kinds,h,Math.min(D,dep*1.6),0,false,o);return;}
    for(const e of [-1,1])street(kinds,h*(o.lop?1+e*o.lop:1),dep,e*(D/2-dep/2),e>0,o);
    const mid=D-dep*2;if(mid>34&&o.back!==0){if(rnd()<.5)street(o.back||kinds,h*.6,Math.min(15,mid*.42),0,rnd()<.5,{...o,l:L*between(.5,.85),gap:.3});else lot(0,0,Math.min(L-16,70),mid-8);}else if(mid>13&&rnd()<.3)lot(between(-.2,.2)*L,0,Math.min(L*.5,54),mid-3);};
  /* four sides around a court */
  const court=(kinds,h,dep,o={})=>{const e=Math.min(dep+4,L*.2);for(const q of [-1,1]){street(kinds,h,dep,q*(D/2-dep/2),q>0,{...o,l:L-2*e-1,gap:.02});put(one(o.ends||kinds),q*(L/2-e/2),0,e,D,fl(h*(q>0?between(1.2,2.1):between(.7,1.1))),{minD:14,flip:q>0});}lot(0,0,L-2*e-8,D-2*dep-5);};
  const tower=(kind,u,v,w,d,h,o={})=>put(kind,u,v,w,d,h,{minW:20,minD:18,...o});
  const pickOf=l=>l[Math.floor(rnd()*l.length)];
  const cut=(l,want)=>{const k=Math.max(1,Math.round(l/want));return [...Array(k)].map((_,i)=>[-l/2+(i+.5)*l/k,l/k]);};
  const yard=(want=2)=>{for(const [u,w] of cut(L,46).slice(0,want))lot(u,0,w-6,Math.min(26,D-8));};

  if(L<18||D<9)return;
  // far from anything on the map: one low mass per block, so the city runs on to its edge without costing much. Here and there something stands up
  if(home>(z==='grid'?2300:z==='northwall'?2100:1500)&&f<.2&&['grid','northwall','verge'].includes(z)){if(z==='verge'&&drift(cx,cy,1700,12)<.45)return;const q=rnd();
    if(z!=='verge'&&q<.05&&L>60&&D>40){put(fresh(['ring','cross','zig','cool','tanks','slab']),0,0,Math.min(L,64),Math.min(D,54),between(36,110),{minD:24});return;}
    put('carpet',0,0,L*(q<.2?.6:1),D,(z==='verge'?6:8+5*drift(cx,cy,900,13))*(q>.86?1.9:q>.7?1.35:1));return;}
  if(D<20){// a thin strip between two streets
    if(z==='crownspine'||z==='ledger'){if(D>14)put(f>.4?'office':'stone',0,0,Math.min(L,70),D,fl(30+f*60*rnd()));}else if(rnd()<.75)put(['scrapwick','harborline'].includes(z)?one({shed:3,containers:2,glass:2}):z==='verge'?'houses':'rows',0,0,L,D,['scrapwick','harborline','verge'].includes(z)?7:fl(12));return;}
  const roll=rnd(),wet=()=>{for(let i=0;i<12;i++)if(!open0[cell(cx+Math.cos(i*.5236)*190,cy+Math.sin(i*.5236)*190)])return true;return false;};// is there water close by?

  if(z==='crownspine'||z==='ledger'){const led=z==='ledger',corn=led?34+46*f:24+34*f;
    const T=led?['steps','mono','crown','bundle','shard','split','frame','fin','drum']:['mono','steps','crown','split','frame','drum','fin','shard','twist','bundle','gate'];
    if(L>125&&D>50&&f>.3&&roll<.14&&reg>.8&&apart(cx,cy,led?700:1050)){put('arcology',0,0,Math.min(L,230),D,Math.round(110+190*f));return;}
    if(f<.24&&!led){if(roll<.18&&D>44)court({rows:3,wall:2,stone:1},fl(22+30*f),15);else both({rows:5,wall:3,stone:1.4,graft:.5,office:.6},fl(18+34*f),15,{wild:.8,spike:3});return;}
    if(f<.5){both(led?{stone:5,wall:1,office:1.4,graft:1.2}:{wall:4,stone:1.6,office:2,graft:.9},corn,led?22:19,{spike:2.6});
      if(D>44&&roll<.35+f*.5&&L>100)tower(fresh(T),between(-.22,.22)*L,0,between(28,42),Math.min(36,D-10),110+210*f*between(.5,1.25));return;}
    // the core: parcels of different size side by side. Towers on a shared base or on their own square, old stone in between
    let u=-L/2,last='';while(u<L/2-24){let w=between(48,L>170?112:92);if(L/2-u-w<44)w=L/2-u;const m=u+w/2,r=rnd(),k=rnd(),tall=k<.1?between(1.25,1.45):k<.45?between(.42,.68):between(.7,1.08),h=((led?120:110)+(led?230:330)*f**1.35)*tall;u+=w;
      if(r<.2&&last!=='stone'){last='stone';put('stone',m,0,w-1,D,fl(60+90*f*between(.4,1.15)));continue;}
      if(r<.27&&last!=='lot'){last='lot';lot(m,0,w-8,D-8);continue;}
      if(r<.36){last='graft';put('graft',m,0,w-2,D-2,fl(70+110*f*rnd()));continue;}
      if(r<.52&&D>40){last='own';const q=tower(fresh(T),m,D*.08,Math.min(64,w*.74),Math.min(52,D*.74),h*1.06);if(q)lot(m,-D*.4,w-6,15);continue;}// straight from the ground, with a forecourt
      last='pod';const pod=fl((led?24:18)+between(0,18)),q=put('podium',m,0,w-1.2,D,pod,{minD:24,minW:26});if(!q)continue;const [px,py]=to(q[0],q[1]);pods.push([px,py,z,pod,a]);
      if(q[2]>84&&rnd()<.6){tower(fresh(T),q[0]-q[2]*.26,q[1],q[2]*.36,Math.min(42,q[3]*.7),h);tower(fresh(T),q[0]+q[2]*.26,q[1],q[2]*.34,Math.min(38,q[3]*.62),h*between(.45,.8));}
      else tower(fresh(T),q[0]+between(-.1,.1)*q[2],q[1],Math.min(54,q[2]*between(.5,.72)),Math.min(46,q[3]*between(.6,.8)),h);}return;}

  if(z==='neonward'){const c=drift(cx,cy,420,3),h=12+22*drift(cx,cy,340,4)+26*f,mix={wall:6,pile:2.2,graft:1.3,plug:.7,hall:.5};
    if(L>90&&D>40&&roll<.07&&apart(cx,cy,900)){put('arcology',0,0,Math.min(L,150),D,fl(70+60*rnd()));return;}
    if(roll<.13&&D>30&&L>60){put('hall',0,0,Math.min(L,130),D,between(15,21));return;}// a covered market as big as the block
    if(roll<.2&&D>40){court(mix,h,15,{ends:{pile:2,wall:2}});return;}
    both(mix,h,D>60?19:Math.max(12,D*.36),{wild:1.3,spike:4.4,gap:.1,lop:rnd()<.3?.35:0});
    const r=rnd();if(D>34&&L>60&&r<.17+.2*c)tower('stilts',between(-.2,.2)*L,0,between(34,60),Math.min(34,D-6),between(70,150)+60*f,{lo:h*1.4+9});else if(D>40&&r<.3+.2*c)tower(fresh(['plug','pile','bundle','twist']),between(-.24,.24)*L,0,30,Math.min(28,D-12),between(70,160)+90*f);return;}

  if(z==='velvet'){const h=13+7*drift(cx,cy,500,5);if(f>.42){for(const [u,w] of cut(L,between(70,104))){const r=rnd();if(r<.4)put(r<.12?'graft':'stone',u,0,w-1,D,fl(36+64*f*rnd()));else if(r<.48)lot(u,0,w-6,D-6);else{put('podium',u,0,w-1.2,D,fl(between(14,30)),{minD:24});tower(fresh(['split','steps','crown','drum','shard','fin','twist']),u,0,Math.min(44,w*between(.4,.62)),Math.min(36,D*.66),90+170*f*between(.4,1.25));}}return;}
    if(L>80&&D>40&&roll<.05){put('terrace',0,0,Math.min(L,120),D,fl(between(36,60)));return;}
    if(D>42&&roll<.11){put('dome',0,0,Math.min(L,D,74),Math.min(D,74),between(20,34));for(const e of [-1,1])if(L>130)put('rows',e*(L/2-15),0,28,D,fl(h),{flip:e>0});return;}// a winter garden under glass
    if(D>30&&roll<.17){put('hall',0,0,Math.min(L,100),D,between(13,18));return;}
    if(D>44&&roll<.42){court({rows:5,stone:1.2,wall:.8},h,13,{wild:.5});return;}
    both({rows:8,stone:1,graft:.6,wall:1},h,14,{wild:.55,size:1.5,spike:2.6,gap:.05});if(rnd()<.08&&D>40)tower(fresh(['steps','crown','drum','twist','fin']),between(-.2,.2)*L,0,30,Math.min(30,D-12),between(60,130));return;}

  if(z==='northwall'){const c=drift(cx,cy,1500,6),near=1-Math.min(1,Math.hypot(cx-xy([-73.915,40.825])[0],cy-xy([-73.915,40.825])[1])/7000),low=near<.42&&c<.5;
    if(f>.22&&D>34&&roll<.4){both({wall:4,slab:1,graft:1,pile:1.2},28+20*f,17,{spike:3});return;}
    if(!low&&D>44&&L>70){
      if(roll<.1){const k=fresh(['cross','ring','zig','slab']);for(const [u,w] of cut(L,between(62,96)))put(k,u,0,Math.min(w-8,56),Math.min(D-8,52),fl(between(34,92)),{minD:24});return;}
      if(roll<.15){put('hulk',between(-.1,.1)*L,0,Math.min(L*.6,60),Math.min(D-8,44),between(34,70),{minD:20});lot(L*.38,0,L*.2,D-10);return;}
      if(roll<.5){court({wall:5,graft:.5,pile:.5},19+7*c,15,{wild:.8,ends:{wall:3,slab:1,pile:.7}});return;}}
    if(!low)both({wall:7,rows:2,pile:1,graft:.4,hall:.3},18+7*c,15,{spike:2.6,back:{rows:1,wall:1}});else both(c>.3?{rows:6,wall:1.2,houses:1}:{houses:6,rows:1},c>.3?10:7.5,12,{size:1.9,wild:.7,back:0});return;}

  if(z==='scrapwick'||z==='harborline'){const har=z==='harborline',c=drift(cx,cy,900,8);
    if(f>.34){both({wall:3,office:2,shed:1,graft:1},28+20*f,18,{spike:3});if(D>44)tower(fresh(har?['frame','drum','bundle','fin']:['frame','split','bundle','hulk']),0,0,34,Math.min(34,D-10),70+190*f*between(.5,1.2));return;}
    if(!har&&c<.27||har&&c<.2){both({rows:5,wall:1.5,shed:1,pile:.7},11,13,{size:1.5,back:{shed:2,glass:1}});return;}
    if(roll<(har?.012:.02)&&D>50&&L>60){const n=L>150?2:1;for(const [u] of cut(L,L/n))put('cool',u,0,Math.min(58,D-6),Math.min(58,D-6),between(48,86));return;}
    const K=har?{shed:4,containers:3,tanks:1.6,works:1.2,glass:.8,hall:.6,...(wet()?{ship:3}:{})}:{shed:4,containers:1.6,tanks:1.5,works:1.4,hulk:.8,glass:1.3,pile:.5};
    let u=-L/2;while(u<L/2-16){let w=rnd()<.25?between(86,130):between(30,72);if(L/2-u-w<26)w=L/2-u;const m=u+w/2;u+=w;if(rnd()<.12){lot(m,0,w-6,D-6);continue;}
      const H=k=>k==='hulk'?between(26,58):k==='pile'?between(20,34):k==='tanks'?between(12,30):k==='glass'?7:k==='shed'&&rnd()<.14?between(24,38):between(8,18);
      if(D>66&&rnd()<.75){const t=between(.38,.62);for(const e of [-1,1]){const k=one(K),q=e<0?t:1-t;put(k,m,e<0?-D/2+D*t/2:D/2-D*(1-t)/2,w-5,D*q-4,H(k),{flip:e>0});}}else{const k=one(K);put(k,m,0,w-5,D-3,H(k));}}return;}

  if(z==='grid'){const c=drift(cx,cy,2300,9),e=drift(cx,cy,1100,10);
    if(f>.5&&D>34){for(const [u,w] of cut(L,between(66,100))){if(rnd()<.15){lot(u,0,w-6,D-6);continue;}put('podium',u,0,w-1.2,D,fl(between(12,24)),{minD:20});tower(fresh(['slab','frame','split','bundle','zig','fin','drum']),u,0,Math.min(48,w*.6),Math.min(34,D*.66),80+170*f*between(.4,1.2));}return;}
    if(e>.7&&D>46&&L>90){// estates. Every one has its own plan, and one block in it always breaks the pattern
      const k=['slab','cross','ring','zig','slab','cross'][Math.floor(drift(cx,cy,430,21)*5.99)],h=34+74*drift(cx,cy,700,11);
      if(roll<.12){lot(0,0,Math.min(L-10,80),D-10);return;}if(roll<.2){put('hall',0,0,Math.min(L,90),Math.min(D,46),15);return;}
      const n=Math.max(1,Math.round(L/(k==='slab'?56:74)));for(const [u,w] of cut(L,L/n))if(rnd()<.9)put(k,u,between(-.08,.08)*D,k==='slab'?16:Math.min(w-10,k==='zig'?64:50),k==='slab'?D-8:k==='zig'?17:Math.min(D-8,50),fl(h*(rnd()<.2?between(1.4,1.9):between(.7,1.15))),{minD:k==='zig'?12:20,minW:12});return;}
    if(f>.2){both({wall:5,graft:.8,slab:.6,pile:.6,office:.6},18+26*f,17,{spike:3});return;}
    // one block in eight is something else, and a corner now and then stands up: that is what tells one street from the next
    if(D>34&&L>54&&roll<.125){const q=roll/.125;if(q<.34){const k=fresh(['ring','cross','zig','slab','pile']),t=between(28,78);put(k,L>110?between(-.2,.2)*L:0,0,k==='slab'?17:Math.min(L-8,58),Math.min(D-6,k==='zig'?18:52),t,{minD:12,minW:14});if(L>110)lot(L*.36,0,L*.2,D-10);}
      else if(q<.5)put('hall',0,0,Math.min(L,96),Math.min(D,46),between(12,17));else if(q<.62)put('glass',0,0,Math.min(L,90),D-8,7);else if(q<.7)put(fresh(['tanks','hulk','cool']),0,0,Math.min(L,58),Math.min(D,50),between(22,48),{minD:20});
      else if(D>44)court({rows:4,wall:2,houses:1},c>.5?14:10,12,{wild:1.1,ends:{wall:2,slab:.6,pile:.8}});else lot(0,0,L-10,D-10);return;}
    const o={size:1.7,wild:1.1,spike:3,back:0,lop:roll>.7?.3:0};if(roll>.86&&L>90){const e=roll>.93?1:-1;o.l=L-27;o.m=-e*13.5;put(one({wall:4,pile:1.4,graft:1}),e*(L/2-13),0,25,D,fl(between(18,42)),{minD:12});}
    if(c>.5)both({rows:7,wall:c>.62?2.5:.9},c>.62?12:10,13,o);else both({houses:7,rows:1.6,wall:.3},7.5,11.5,o);return;}

  /* the Verge: what the sea left, and what grows there now */
  {const sunk=drift(cx,cy,1700,12);if(f>.3&&D>34){both({wall:3,slab:1,hulk:.6},18,16,{spike:3});return;}
    if(roll<.05&&D>30){put('mill',0,0,30,Math.min(30,D),between(52,88));return;}if(roll<.13&&D>30){put('glass',0,0,Math.min(L,90),D-6,7);return;}if(roll<.15&&D>34){put('ship',0,0,Math.min(L,76),Math.min(D,26),14);return;}if(roll<.17&&D>34){put('hulk',0,0,40,Math.min(34,D),between(20,44));return;}
    if(sunk<.38&&rnd()<.55){if(rnd()<.3)lot(0,0,40,24);return;}both({houses:6,rows:.6,glass:.5},7,11,{size:2,wild:.6,gap:.12,back:0});}
}
/* find the blocks. Very big pieces of land have no streets drawn, so they get inner lanes of their own */
{const lanes=(cells)=>{// cut a big piece into parts of about 190 by 95 metres, along the grid next to it
   const v=new Float64Array(45);for(const i of cells)for(const j of [i-1,i+1,i-W,i+W])if(!free[j]&&ang[j]>=0)v[Math.round(ang[j]/20)%45]++;let b=0;v.forEach((q,i)=>{if(q>v[b])b=i;});const c=Math.cos(b*2*Math.PI/180),s=Math.sin(b*2*Math.PI/180);
   for(const i of cells){const x=(i%W+.5)*R,y=(Math.floor(i/W)+.5)*R,u=x*c+y*s,w=-x*s+y*c;if(((u%200)+200)%200<11||((w%100)+100)%100<11){free[i]=0;ang[i]=b*20;}}};
 const flood=(i,id)=>{let p=0;const c=[];stack[p++]=i;lab[i]=id;while(p){const j=stack[--p];c.push(j);for(const k of [j-1,j+1,j-W,j+W])if(free[k]&&!lab[k]){lab[k]=id;stack[p++]=k;}}return c;};
 let id=0;const big=[];for(let i=W+1;i<W*H-W-1;i++){if(!free[i]||lab[i])continue;const c=flood(i,++id);if(c.length*R*R>42000)big.push(c);}
 big.forEach(c=>{lanes(c);c.forEach(i=>lab[i]=0);});
 id=0;lab.fill(0);const F={scrapwick:420,harborline:260,grid:420,northwall:90,verge:160},had={};
 for(let i=W+1;i<W*H-W-1;i++){if(!free[i]||lab[i])continue;const c=flood(i,++id),A=c.length*R*R;if(A<420)continue;const v={};for(let q=0;q<c.length;q+=5)v[zone[c[q]]]=(v[zone[c[q]]]||0)+1;const zi=+Object.entries(v).sort((a,b)=>b[1]-a[1])[0][0];if(!zi)continue;const z=ids[zi-1];
  block(c,id,z);}}
console.log('blocks built:',JSON.stringify(n));
console.log('swapped in the port and the yards:',swapShapes(out,ids,KINDS));{const left=moveBig(out,mega);out.length=0;for(const b of left)out.push(b);}
/* the upper level: bridges that tie neighbouring bases together over the side streets */
const bridges=[];{const used=new Set();for(const [i,p] of pods.entries())for(let j=i+1;j<pods.length;j++){const q=pods[j],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);if(l<58||l>105||q[2]!==p[2])continue;const t=p[4]*Math.PI/180,u=dx*Math.cos(t)+dy*Math.sin(t);if(Math.abs(u)>12||used.has(i+'x')&&used.has(j+'x'))continue;used.add(i+'x');used.add(j+'x');bridges.push([p[2],Math.round((p[0]+q[0])/2),Math.round((p[1]+q[1])/2),Math.round(l-30),Math.round(Math.atan2(dy,dx)*180/Math.PI),Math.round(Math.min(p[3],q[3])-9)]);}}
// written small: every number as text, 5 bits at a time (the same way as streets.js); city3d.js reads it back
out.sort((a,b)=>Math.floor(a[1]/600)-Math.floor(b[1]/600)||a[0]-b[0]);
let px=0,py=0;const text=pack(out);
{const a=(D.landmarks||[]).find(l=>l.id==='washington-arch');if(a){const [x,y]=xy([a.lon,a.lat]),c=Math.cos(M*Math.PI/180),s=Math.sin(M*Math.PI/180);for(const [u,v] of [[-62,-30],[62,-30],[-62,8],[62,8],[0,-52]])lots.push([Math.round(x+u*c-v*s),Math.round(y+u*s+v*c),56,34,331,ids.indexOf('velvet')]);}}
lots.sort((a,b)=>Math.floor(a[1]/800)-Math.floor(b[1]/800)||a[0]-b[0]);px=py=0;const flatLots=[];lots.forEach(b=>{flatLots.push(b[0]-px,b[1]-py,...b.slice(2));px=b[0];py=b[1];});
const js='/* Invented 2077 buildings. Built by tools/build-buildings.mjs; do not edit. */\nwindow.CITINET_BUILDINGS='+JSON.stringify({o:[LON0,LAT0],zones:ids,kinds:KINDS,n:out.length,b:text,lots:flatLots,landmarks,runs,mega,bridges})+';\n';
fs.writeFileSync(path.join(ROOT,'buildings.js'),js);
console.log('turned and moved (degrees, metres, size, on the street before and after):\n'+shift.map(q=>q.join(' ')).join('\n'));
const by={};out.forEach(b=>{const k=KINDS[b[7]];by[k]=(by[k]||0)+1;});console.log(JSON.stringify(by),'bridges',bridges.length,'lots',lots.length,'mega',mega.length,'total',out.length,(js.length/1e6).toFixed(2)+' MB');
// the pins follow their buildings: write the settled spots back into data.js
{let d=fs.readFileSync(path.join(ROOT,'data.js'),'utf8');for(const [id,lon,lat] of moved){const i=d.indexOf('"id":"'+id+'"');if(i<0){console.warn('not in data.js:',id);continue;}const e=d.indexOf('\n',i);let l=d.slice(i,e<0?undefined:e);l=l.replace(/"lat":\s*-?[\d.]+/,'"lat":'+lat.toFixed(5)).replace(/"lon":\s*-?[\d.]+/,'"lon":'+lon.toFixed(5));d=d.slice(0,i)+l+(e<0?'':d.slice(e));}fs.writeFileSync(path.join(ROOT,'data.js'),d);console.log('pins moved:',moved.length);}
