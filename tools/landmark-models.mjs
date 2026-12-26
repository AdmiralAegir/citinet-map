// The 3D model of every landmark in data.js, made of boxes and rings. Used by build-buildings.mjs.
// Sizes are in metres. Small landmarks are drawn larger than life, so you can recognise them on a map.
//   box:  [dx, dy, width, depth, turn, base, top, colour, tx, ty, slope]   dx = east, dy = north. tx/ty = how wide the top is (1 = straight, 0 = a point). slope = metres it climbs along its width
//   ring: ['o', dx, dy, radius, hole, base, top, colour, taper]             hole 0 = a solid disc
// Colours: s stone, m steel, k black glass, w white light, o gold, n copper, t green copper, r red, h pink, b the zone's own walls, a the zone's light, g plants
// Signs: S0 to S15 is a company sign, T0 to T7 a tall advert, W0 to W7 a wide one (drawn in city3d.js). Put them on a thin box
const M=29;// Manhattan's grid is turned 29 degrees
const rot=t=>{const r=t*Math.PI/180;return (u,v)=>[u*Math.cos(r)-v*Math.sin(r),u*Math.sin(r)+v*Math.cos(r)];};
function kit(t=M){const p=[],R=rot(t);const f={p,
  b(u,v,w,d,lo,hi,k,tx=1,ty=tx,sl=0){const [x,y]=R(u,v);p.push(tx===1&&ty===1&&!sl?[x,y,w,d,t,lo,hi,k]:[x,y,w,d,t,lo,hi,k,tx,ty,sl]);return f;},
  c(u,v,r,lo,hi,k,hole=0,tp=1){const [x,y]=R(u,v);p.push(tp===1?['o',x,y,r,hole,lo,hi,k]:['o',x,y,r,hole,lo,hi,k,tp]);return f;},
  tiers(list){let lo=0;for(const [w,d,hi,k='s',line='a'] of list){f.b(0,0,w,d,lo,hi-4,k);f.b(0,0,w+2,d+2,hi-4,hi,line);lo=hi;}return f;},
  // a dome or a ball, as a stack of discs
  dome(u,v,r,lo,k,n=5,full=false){const at=q=>Math.sqrt(Math.max(0,1-q*q))*r;for(let i=0;i<n;i++){const q0=full?-1+2*i/n:i/n,q1=full?-1+2*(i+1)/n:(i+1)/n,a=Math.max(at(q0),r*.12),e=at(q1),z=q=>lo+r*(full?q+1:q);f.c(u,v,a,z(q0),z(q1)+.3,k,0,Math.min(2,Math.max(.02,e/a)));}return f;},
  stairs(u,v,w,d,h,n,k){for(let i=0;i<n;i++)f.b(u,v,w*(1-i*.09),d*(1-i*.09),h*i/n,h*(i+1)/n,k);return f;},
  columns(n,w,v,h0,h1,k){for(let i=0;i<n;i++)f.b(-w/2+w*i/(n-1),v,4,4,h0,h1,k);return f;}};return f;}

/* megabuilding: four walls around an open shaft between corner towers, with add-ons people built themselves. sign = its name */
function block(h,t=M,s=1,sign='S8',ad='T0'){const f=kit(t),q=50*s;for(const u of [-q,q])for(const v of [-q,q])f.b(u,v,20*s,20*s,0,h*1.05,'k').b(u,v,21*s,21*s,h*1.05-3,h*1.05,'a');
  [[0,-q,82*s,16*s,1],[0,q,82*s,16*s,.86],[-q,0,16*s,82*s,.94],[q,0,16*s,82*s,.74]].forEach(([u,v,w,d,k],j)=>{f.b(u,v,w,d,h*.12,h*k,'b');for(const l of [.12,.4,.68])f.b(u,v,w+2,d+2,h*l,h*l+2.4,'a');f.b(u,v,w*.7,d*.6,h*k,h*k+6,'b');});
  for(let i=0;i<16;i++){const c=(i*37%70)-35,z=h*(.17+.62*((i*29)%16)/16),e=59*s,p=[[c,-e],[c,e],[-e,c],[e,c]][i%4];f.b(p[0]*s,p[1],i%4<2?13:6,i%4<2?6:13,z,z+8,'b');}
  f.b(0,0,84*s,8,h*.36,h*.36+5,'m').b(0,0,8,84*s,h*.56,h*.56+5,'m').b(0,0,60*s,60*s,h*.12,h*.12+2,'g');
  f.b(0,-60*s,46*s,2.4,h*.7,h*.7+42*s,sign).b(-60*s,0,2.4,42*s,h*.72,h*.72+42*s,sign).b(60*s,8,2.4,20*s,h*.24,h*.24+66*s,ad).b(-26*s,-60*s,16*s,2.4,h*.2,h*.2+60*s,'T'+((+ad.slice(1)+3)%8));return f;}

/* suspension bridge between two shores, given in longitude and latitude. t = where the towers stand along it (0 to 1) */
const MY=111320,MX=MY*Math.cos(40.741*Math.PI/180);
function bridge([lon,lat],a,b,{t,h,deck=24,w=18,k='s',arch=true,cable='m',steps=9}){
  const A=[(a[0]-lon)*MX,(a[1]-lat)*MY],Z=[(b[0]-lon)*MX,(b[1]-lat)*MY],L=Math.hypot(Z[0]-A[0],Z[1]-A[1]),T=Math.atan2(Z[1]-A[1],Z[0]-A[0])*180/Math.PI,p=[],P=(q,off=0)=>{const n=off/L;return [A[0]+(Z[0]-A[0])*q-(Z[1]-A[1])*n,A[1]+(Z[1]-A[1])*q+(Z[0]-A[0])*n];};
  const add=(q,off,l,d,lo,hi,c,sl=0)=>{const [x,y]=P(q,off);p.push(sl?[x,y,l,d,T,lo,hi,c,1,1,sl]:[x,y,l,d,T,lo,hi,c]);};
  add(.5,0,L,w,deck,deck+5,'b');for(const s of [-1,1])add(.5,s*w/2,L,2,deck+5,deck+7,'a');
  for(const q of t){for(const s of [-1,1])add(q,s*(w/2+2),16,9,0,h,k);add(q,0,16,w,h-16,h,k);if(arch)add(q,0,14,w,h*.55,h*.62,k);add(q,0,18,w+16,h,h+4,'w');}
  // cables: straight pieces that hang between the towers and run down to the shores, with hangers down to the deck
  const hang=(q0,q1,h0,h1,low)=>{const Y=x=>h0*(1-x)+h1*x-low*4*x*(1-x);for(let i=0;i<steps;i++){const x=(i+.5)/steps,a=Y(i/steps),e=Y((i+1)/steps),y=(a+e)/2,q=q0+(q1-q0)*x;for(const s of [-1,1]){add(q,s*(w/2+1),L*Math.abs(q1-q0)/steps+1,2.2,y-1.4,y+1.4,cable,e-a);if(y>deck+12)add(q,s*(w/2+1),1,1,deck+6,y,'m');}}};
  for(let i=1;i<t.length;i++)hang(t[i-1],t[i],h,h,h-deck-16);
  hang(0,t[0],deck+6,h,h*.12);hang(t[t.length-1],1,h,deck+6,h*.12);return p;}

const pin=l=>[l.lon,l.lat];
const eggs=f=>{for(let i=0;i<8;i++){const u=-54+(i%4)*36,v=i<4?-17:17;[[7,0,10,1.6],[11.2,10,24,1.37],[15.3,24,40,1],[15.3,40,54,.74],[11.3,54,64,.5]].forEach(([r,a,b,t])=>f.c(u,v,r,a,b,'m',0,t));f.c(u,v,16,30,32.5,'a',14);}f.b(0,0,126,5,64,68,'w');return f;};

export const MODELS={
  /* stone and steel that old New York */
  'empire-state':()=>kit().b(0,0,128,60,0,28,'s').b(0,0,98,54,28,110,'s').b(0,0,80,50,110,150,'s').b(0,0,66,46,150,318,'s').b(0,0,58,42,318,342,'s').b(0,0,46,36,342,362,'s').b(0,0,48,38,340,343,'a').b(0,0,26,24,362,384,'s',.8).b(0,0,17,17,384,420,'w',.7).c(0,0,7,420,432,'o',0,.4).b(0,0,4,4,432,505,'m',.2).p,
  'grand-central':()=>kit().b(0,0,120,80,0,34,'s').columns(6,84,-42,6,34,'w').b(0,0,126,86,34,40,'t').b(0,0,92,52,40,56,'s').b(0,0,96,56,56,60,'t').c(0,-44,12,38,62,'o').c(0,-46,8,62,66,'w').p,
  'old-united-nations':()=>kit().b(0,0,96,24,0,215,'m').b(-49,0,4,26,0,219,'s').b(49,0,4,26,0,219,'s').b(0,0,90,20,215,221,'g').b(0,-13,60,1.4,150,206,'W5').b(-10,60,74,42,0,20,'s').b(-10,60,74,42,20,27,'s',1,.6).dome(-10,60,17,26,'t',4).p,
  'st-patricks':()=>kit().b(0,0,96,42,0,34,'s').b(0,0,96,42,34,48,'t',1,.35).b(0,0,96,15,34,58,'s').b(0,0,96,15,58,68,'t',1,.03).b(8,0,16,74,0,44,'s').b(8,0,16,74,44,60,'t',.05,1).b(-46,-17,15,15,0,74,'s').b(-46,17,15,15,0,74,'s').b(-46,-17,13,13,74,124,'w',.03).b(-46,17,13,13,74,124,'w',.03).c(-55,0,5,34,36,'o').p,
  'guggenheim':()=>{const f=kit();[[24,0,12],[27,14,25],[30,27,38],[33,40,51]].forEach(([r,a,b])=>f.c(0,0,r,a,b,'w'));[12,25,38].forEach((a,i)=>f.c(0,0,22+i*3,a,a+2,'k'));return f.b(34,20,26,52,0,64,'s').c(0,0,16,51,56,'a').p;},
  'queensboro-bridge':l=>bridge(pin(l),[-73.9634,40.7606],[-73.9475,40.7538],{t:[.15,.38,.55,.8],h:92,w:22,k:'m',arch:true,steps:6}),
  'the-garden':()=>{const f=kit();f.c(0,0,66,0,30,'s').c(0,0,69,30,35,'a',62).c(0,0,64,34,44,'k',0,.72).c(0,0,47,44,47,'o',42).c(0,0,20,44,52,'m',0,.5);for(let i=0;i<16;i++){const a=i*Math.PI/8;f.b(Math.cos(a)*67,Math.sin(a)*67,4,4,0,36,'w');}return f.b(0,-69,64,2.4,6,34,'W7').b(69,0,2.4,40,6,34,'W4').p;},
  'the-vessel':()=>{const f=kit();[14,19,24,29,34].forEach((r,i)=>{f.c(0,0,r,4+i*15,14+i*15,'n',r-7);f.c(0,0,r+1.5,14+i*15,18+i*15,'o',r-7);});return f.b(62,0,56,46,20,26,'m').b(62,0,30,4,26,28,'w').b(62,0,4,30,26,28,'w').b(40,0,6,6,0,20,'m').b(84,0,6,6,0,20,'m').p;},
  'flatiron':()=>{const f=kit(M);for(let i=0;i<6;i++)f.b(0,34-i*13,10+i*9,13.5,0,132,'s');for(let i=0;i<6;i++)f.b(0,34-i*13,13+i*9,14,132,139,'a');for(let i=0;i<6;i++)f.b(0,34-i*13,11+i*9,14,44,47,'w');return f.p;},
  'washington-arch':()=>kit().b(-20,0,17,18,0,52,'w').b(20,0,17,18,0,52,'w').b(0,0,60,20,52,74,'w').b(0,0,64,23,74,79,'a').c(0,46,20,0,4,'a',15).p,
  'williamsburg-bridge':l=>bridge(pin(l),[-73.9845,40.7174],[-73.9613,40.7104],{t:[.34,.6],h:104,w:26,k:'m'}),
  'manhattan-bridge':l=>bridge(pin(l),[-73.9954,40.7150],[-73.9862,40.6993],{t:[.36,.62],h:104,w:26,k:'t'}),
  'brooklyn-bridge':l=>bridge(pin(l),[-74.0026,40.7105],[-73.9905,40.7012],{t:[.325,.665],h:94,w:22,k:'s'}),
  'old-exchange':()=>kit().stairs(0,0,74,54,10,2,'s').b(0,4,62,40,10,44,'s').columns(6,54,-20,10,44,'w').b(0,0,68,50,44,50,'a').b(0,0,50,44,50,56,'s').b(0,0,30,40,56,62,'s').p,
  'woolworth':()=>kit().b(0,0,66,62,0,110,'s').b(-24,20,12,12,110,122,'t',.1).b(24,20,12,12,110,122,'t',.1).b(0,-12,32,32,110,198,'s').b(0,-12,34,34,198,203,'w').b(0,-12,28,28,203,216,'s').b(0,-12,26,26,216,252,'t',.32).b(0,-12,9,9,250,262,'o').b(0,-12,8,8,262,282,'t',.03).b(-33.6,0,1.6,28,60,88,'S7').b(0,-32,28,1.6,60,88,'S7').p,
  'statue-of-liberty':()=>{const f=kit(20);for(let i=0;i<4;i++)f.p.push([0,0,92,92,20+i*22.5,0,9,'s']);f.b(0,0,40,40,9,24,'s',.86).b(0,0,32,32,24,52,'s',.84).b(0,0,31,31,52,56,'o').c(0,0,11,56,82,'t',0,.72).c(0,0,8,82,102,'t',0,.7).c(0,0,3,102,105,'t').dome(0,0,5.4,103,'t',5,true).b(7,0,5,5,92,132,'t',.7);for(let i=0;i<7;i++){const a=(i-3)*.36+Math.PI/2;f.b(Math.cos(a)*7,-2,1.2,1.2,112,118+Math.sin(a)*4,'o',.2);}return f.b(-8,-4,6,9,86,100,'t').c(7,0,3.6,132,136,'o').c(7,0,3,136,148,'o',0,.1).p;},
  'verrazzano':l=>bridge(pin(l),[-74.0578,40.6024],[-74.0328,40.6104],{t:[.27,.74],h:215,deck:66,w:32,k:'m',steps:12}),
  'gw-bridge':l=>bridge(pin(l),[-73.9700,40.8556],[-73.9440,40.8500],{t:[.12,.6],h:184,deck:62,w:34,k:'m',steps:12}),
  'sugar-house':()=>kit(35).b(0,0,84,46,0,48,'n').b(0,0,74,38,48,62,'m',.95,.5).b(24,0,14,14,48,112,'n',.75).b(0,-23.6,50,1.6,50,72,'W2').b(-20,0,40,2,62,66,'o').p,
  'digester-eggs':()=>eggs(kit(35)).p,
  'big-allis':()=>{const f=kit(35).b(0,0,132,56,0,44,'s').b(0,0,135,59,44,47,'a');[-48,-16,16,48].forEach(u=>{for(let i=0;i<5;i++)f.c(u,8,8-i*.6,44+i*22,66+i*22,i%2?'w':'r');});return f.p;},
  'yankee-stadium':()=>{const f=kit(25);f.c(0,0,92,0,30,'s',58).c(0,0,95,30,36,'w',84).c(0,0,56,0,3,'g');for(let i=0;i<8;i++){const a=i*Math.PI/4+.39;f.b(Math.cos(a)*88,Math.sin(a)*88,18,5,58,70,'w');f.b(Math.cos(a)*88,Math.sin(a)*88,4,4,30,58,'m');}return f.p;},
  'the-apollo':()=>kit().b(0,0,40,56,0,30,'s').b(0,-29,34,6,12,18,'o').b(0,-32,2,7,18,62,'T7').p,
  'st-john':()=>{const f=kit().b(0,0,150,40,0,50,'s').b(0,0,150,13,50,68,'s').b(10,0,28,84,0,50,'s').b(-70,-18,20,20,0,80,'s').b(-70,-18,20,20,80,94,'t',.1).b(-70,18,20,20,0,56,'s');for(const [u,v] of [[-81,7],[-81,29],[-59,29],[-59,7]])f.b(u,v,2.5,2.5,0,94,'o');[66,80,94].forEach(z=>f.b(-70,18,25,25,z,z+2,'o'));return f.dome(10,0,18,50,'t',4).p;},
  'savings-clock':()=>kit(20).b(0,0,58,50,0,64,'s').b(0,0,32,30,64,142,'s').b(0,0,34,32,120,138,'o').b(0,0,24,22,142,158,'s').dome(0,0,11,158,'t',5).b(0,0,2.4,2.4,168,184,'o',.1).p,
  'unisphere':()=>{const f=kit(0);f.c(0,0,52,0,3,'a',46).c(0,0,9,0,16,'m');const r=40;for(let i=0;i<9;i++){const q=-1+2*(i+.5)/9,s=Math.sqrt(1-q*q)*r;f.c(0,0,s,14+r*2*i/9,14+r*2*i/9+(i%2?3:9),i%2?'w':'m',Math.max(0,s-7));}return f.c(0,0,58,52,55,'w',55).c(0,0,54,70,73,'a',51).p;},
  'laguardia':()=>kit(40).b(0,40,150,26,0,14,'s').c(-20,0,8,0,60,'s').c(-20,0,14,60,72,'m').c(-20,0,15,64,67,'r').b(30,-50,190,26,0,3,'m').b(30,-50,170,2,3,4,'w').p,
  'wonder-wheel':()=>{const f=kit(5),r=44;// a wheel standing upright: a circle of small cabins
    for(let i=0;i<20;i++){const a=i*Math.PI/10,u=Math.cos(a)*r,z=52+Math.sin(a)*r;f.b(u,0,9,8,z-4.5,z+4.5,i%2?'o':'r');}
    for(let i=0;i<8;i++){const a=i*Math.PI/4;for(const q of [.35,.65])f.b(Math.cos(a)*r*q,0,8,3,50+Math.sin(a)*r*q,54+Math.sin(a)*r*q,'w');}
    f.b(0,0,9,12,46,58,'w');f.b(-13,0,4,10,0,46,'m').b(13,0,4,10,0,46,'m');
    f.b(-150,0,16,16,0,110,'r',.4).c(-150,0,24,110,113,'h',18).b(-150,0,40,3,110,114,'r').b(-150,0,3,40,110,114,'r');return f.p;},
  'fresh-kills':()=>{const f=kit(0);[[230,0,12],[180,12,24],[130,24,36],[80,36,46]].forEach(([r,a,b])=>f.c(0,0,r,a,b,'g'));return f.b(0,0,4,4,46,130,'w').b(0,0,16,3,108,111,'r').b(0,0,10,3,122,125,'r').p;},
  /* built since */
  'omnifeed-tower':()=>{const f=kit();f.b(0,0,92,66,0,34,'k').b(0,-34,80,2.4,4,32,'S0').b(47,0,2.4,56,4,32,'W1').b(0,0,46,42,34,452,'k',.9).b(0,-22.4,30,2.4,250,430,'T0').b(0,-23,34,2.4,60,94,'S0');for(const u of [-1,1])for(const v of [-1,1])f.b(u*25,v*23,4,4,34,470,'m').b(u*26,v*24,1.4,1.4,60,452,'h');f.b(25,0,2.4,28,300,430,'T3').b(-25,0,2.4,28,140,270,'T0').b(25,0,2.4,28,120,220,'W4');for(const z of [120,200,280,360])f.b(0,0,54,50,z,z+3,'m');return f.c(0,0,62,452,476,'k',50).c(0,0,63.5,455,458,'h',60).c(0,0,63.5,470,473,'h',60).c(0,0,62.8,459,469,'c5',61).c(0,0,24,452,486,'m',0,.6).c(0,0,50,462,464,'m',22).b(0,0,5,5,486,590,'m',.2).c(0,0,9,520,523,'h',7).c(0,0,6,546,549,'h',4).p;},
  'continuity-tower':()=>{const f=kit();f.b(0,0,130,104,0,16,'k',.94).b(0,-53,60,2,2,14,'S1').b(-26,0,36,68,16,505,'k',.84,.9).b(26,0,36,68,16,505,'k',.84,.9).b(0,0,7,50,16,530,'o',.6,1);for(const z of [130,255,380])f.b(-26,0,37.5-z/90,69-z/75,z,z+2.4,'o').b(26,0,37.5-z/90,69-z/75,z,z+2.4,'o');for(const u of [-1,1])f.b(u*25,0,30,56,505,512,'o').b(u*30,0,14,44,512,566,'k',.2,.7).b(u*36.4,0,1.4,34,512,560,'o',1,.6);return f.b(0,-34.5,40,2,440,480,'S1').b(0,34,40,2,440,480,'S1').p;},
  'arasaka-plaza':()=>{const f=kit();f.b(0,0,160,120,0,3,'s').b(0,0,96,90,3,16,'k',.86).b(0,0,72,72,16,548,'k',.8);for(const [u,v] of [[0,-1],[0,1],[-1,0],[1,0]])f.b(u*33.5,v*33.5,u?2:3,u?3:2,20,548,'r');for(const u of [-1,1])for(const v of [-1,1])f.b(u*34,v*34,12,12,3,420,'k',.6);return f.b(0,0,60,60,548,560,'m',1.55).b(0,0,94,94,560,600,'k').b(0,0,95.5,95.5,563,566,'r').b(0,-47.6,38,1.6,562,600,'S2').b(0,47.6,38,1.6,562,600,'S2').b(-47.6,0,1.6,38,562,600,'S2').b(47.6,0,1.6,38,562,600,'S2').b(0,0,70,70,600,616,'k',.5).b(-55,-46,14,14,3,7,'g').b(55,-46,14,14,3,7,'g').p;},
  'zyrex-heights':()=>{const f=kit();for(let i=0;i<9;i++){const u=i%2?8:-8,v=i%3?5:-6;f.b(u,v,50,46,i*47,i*47+38,i%2?'b':'m').b(u,v,52,48,i*47+36,i*47+38,'a').b(u,v,48,44,i*47+38,i*47+41,'g').b(0,0,26,26,i*47+38,i*47+47,'k');}return f.b(0,-32,30,1.8,376,406,'S3').b(34,0,1.8,30,376,406,'S3').b(0,0,20,20,424,452,'m',.4).b(0,0,3,3,452,490,'m',.2).p;},
  'halcyon-advisory':()=>{const f=kit();f.b(0,0,78,62,0,20,'m',.92).b(0,0,54,46,20,300,'m',.86,.86);for(const u of [-1,1])f.b(u*28,0,3,50,20,316,'w',1,.5);return f.b(0,-24.5,30,1.6,240,270,'S4').b(0,24.5,30,1.6,240,270,'S4').b(0,0,53,45,150,152,'w').c(0,0,25,300,306,'m').c(0,0,26,306,308,'a',23).c(0,0,14,306,330,'k',0,.4).p;},
  'stuyvesant-stack':()=>block(250,M,.95,'S8','T2').p,
  'crown-court':()=>{const f=kit();f.stairs(0,0,100,88,14,4,'s').b(0,0,70,58,14,112,'k').columns(7,62,-31,14,112,'o').columns(7,62,31,14,112,'o');for(let i=0;i<5;i++)f.b(-33,-24+i*12,3,3,14,112,'o').b(33,-24+i*12,3,3,14,112,'o');return f.b(0,0,78,66,112,120,'m').b(0,0,79,67,120,122,'o').b(0,0,46,42,122,206,'k',.8).b(0,0,36,33,206,224,'o',.1).b(0,-22,24,1.6,150,176,'W0').p;},
  'governors-island':()=>{const f=kit(20);f.c(-120,90,34,0,22,'n',22).c(-120,90,36,22,24,'o',33);f.b(20,0,150,110,0,12,'m',.96).b(20,0,140,100,12,40,'k',.8,.76).b(20,0,142,102,11,13,'r').b(-12,8,54,54,30,136,'k',.62).b(-12,8,38,38,134,137,'r').b(-12,-17,30,1.8,84,114,'S5').b(13,8,1.8,30,84,114,'S5');for(const [u,v] of [[-12,-36],[-12,52],[-56,8],[32,8]])f.b(u,v,9,9,12,78,'k',.5);f.c(66,-8,30,38,42,'m').c(66,-8,30.5,42,43.4,'r',28).b(66,-8,28,3,42,43,'w').b(66,-8,3,28,42,43,'w').b(-12,8,5,5,136,186,'m',.2);for(const u of [124,152,180])f.b(u,-40,20,42,0,12,'m').b(u,-40,20,42,12,19,'k',.2,1).b(u,-61.4,14,1,2,10,'r');for(const u of [-70,110])for(const v of [-80,90])f.b(u,v,5,5,0,30,'m').b(u,v,9,9,30,34,'w');return f.p;},
  'navy-yard':()=>{const f=kit(0);for(const u of [-50,0,50]){f.b(u,0,36,100,0,18,'b').b(u,0,36,100,18,27,'b',.4,1).b(u,-50.8,26,1.4,3,15,'o');}for(const v of [-40,40]){f.b(-88,v,5,5,0,86,'m',.6).b(-74,v,5,5,0,86,'m',.6);}f.b(-81,0,14,118,82,90,'o').b(-81,-10,18,18,90,97,'m').b(-81,26,1,1,40,82,'m').c(-81,26,11,30,38,'w',0,.4).c(86,-20,20,0,5,'m').c(86,-20,20.6,5,6.2,'a',18).c(86,30,20,0,5,'m').c(86,30,20.6,5,6.2,'a',18);return f.p;},
  'concourse-one':()=>block(230,20,.95,'S9','T4').p,
  'the-third':()=>{const T=-52,f=kit(T);for(let i=0;i<5;i++){f.b(-200+i*82,0,20,40,0,i<4?62:34,'s');if(i<4){f.b(-200+i*82,0,23,43,62,66,'w');f.b(-159+i*82,0,62,14,i%2?18:4,i%2?52:38,'m');}}f.b(136,0,5,5,34,60,'r').p;return f.p;},
  'embers-rikers':()=>{const f=kit(20);for(const [u,v] of [[-60,-34],[0,-34],[60,-34],[-60,34],[0,34]])f.b(u,v,46,30,0,13,'k').b(u,v,46,30,13,21,'n',1,.2).b(u,v-15.6,20,1,2,11,'o');for(const u of [-104,104])for(const v of [-70,70])f.b(u,v,6,6,0,64,'m',.5).b(u,v,18,8,64,70,'w');for(const v of [-78,78])f.b(0,v,214,4,0,14,'s',1,.4);return f.c(62,34,24,0,3,'m').c(62,34,24.6,3,4.4,'o',22).b(62,34,20,3,3,4,'w').b(62,34,3,20,3,4,'w').b(0,0,8,8,0,56,'m',.6).b(0,-3,34,1.8,34,66,'S6').b(0,3,34,1.8,34,66,'S6').p;},
  'utica-stack':()=>block(330,0,1,'S10','T5').p,
  'flatbush-junction':()=>block(360,10,1.05,'S11','T7').p,
  'jamaica-terrace':()=>{const f=kit(30);for(let i=0;i<6;i++){const w=150-i*20;f.b(-i*9,0,w,90-i*7,i*48,i*48+45,i%2?'b':'k').b(-i*9,0,w+2,92-i*7,i*48+42,i*48+44.4,i%2?'o':'a');if(i<5)f.b(-i*9+w/2-10,0,16,80-i*7,i*48+45,i*48+48,'g');}return f.b(20,-46,26,2,60,112,'T1').b(-40,-39,30,2,150,180,'W5').b(-50,0,16,16,285,300,'m',.5).b(-50,0,5,5,300,356,'m',.2).p;},
  'jackson-one':()=>block(300,0,.95,'S12','T2').p,
  'flushing-gate':()=>{const f=kit(20);for(const u of [-62,62]){f.b(u,0,56,62,34,372,u<0?'k':'b',.92);for(const z of [125,250])f.b(u,0,57,63,z,z+2.4,'a');f.b(u,0,62,68,372,378,'o').b(u,0,58,64,378,398,'r',.5).b(u,0,30,33,398,402,'o').b(u,0,26,29,402,418,'r',.1);}f.b(0,0,74,46,284,330,'m').b(0,0,78,52,330,334,'o').b(0,0,78,56,334,350,'r',.9,.35).b(0,-24,40,2,288,326,'S13').b(0,24,40,2,288,326,'S13');return f.b(0,0,184,84,0,30,'m').b(0,0,188,88,30,33,'a').b(0,-43,150,2,6,26,'W2').b(-62,-32,22,2,150,236,'T2').b(62,-32,22,2,60,146,'T5').p;},
  'kennedy-skyport':()=>{const f=kit(-20);for(let i=0;i<6;i++)f.b(-250+i*100,-90,12,12,0,34,'m',1.4);f.b(0,-90,560,60,34,42,'k').b(0,-90,562,62,38,39.4,'w').b(0,-90,520,2,42,43,'w');
    for(let i=0;i<12;i++){const q=(i-5.5)/5.5,H=14+44*Math.sqrt(Math.max(0,1-q*q));f.b(-77+i*14,40,14.4,70,0,H,i%2?'s':'m');}for(const v of [4,76])f.b(0,v,170,1.6,2,10,'a');f.b(0,3.6,34,1.6,14,48,'S14');
    f.c(120,60,9,0,96,'s',0,.7).c(120,60,9,92,102,'m',0,1.9).c(120,60,17,102,112,'k').c(120,60,17.6,106,108,'a',15).c(120,60,17,112,120,'m',0,.4).b(120,60,2,2,120,150,'m');for(const u of [-210,-130,-50,30,110]){f.c(u,-90,24,42,45,'m').c(u,-90,24.6,45,46.2,'a',22);}
    f.c(210,-90,9,44,120,'w').c(210,-90,9,120,146,'w',0,.1).c(198,-90,3.4,44,100,'m').c(222,-90,3.4,44,100,'m').b(236,-90,8,8,42,128,'r',.6).b(226,-90,20,3,100,103,'m');return f.p;}
};
