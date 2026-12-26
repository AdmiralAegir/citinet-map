// The 3D model of every landmark in data.js, made of boxes and rings. Used by build-buildings.mjs.
// Sizes are in metres. Small landmarks are drawn larger than life, so you can recognise them on a map.
//   box:  [dx, dy, width, depth, turn, base, top, colour]      dx = east, dy = north
//   ring: ['o', dx, dy, radius, hole, base, top, colour]       hole 0 = a solid disc
// Colours: s stone, m steel, k black, w white light, o gold, n copper, t green copper, r red, h pink, b dark zone colour, a light zone colour
const M=29;// Manhattan's grid is turned 29 degrees
const rot=t=>{const r=t*Math.PI/180;return (u,v)=>[u*Math.cos(r)-v*Math.sin(r),u*Math.sin(r)+v*Math.cos(r)];};
function kit(t=M){const p=[],R=rot(t);const f={p,
  b(u,v,w,d,lo,hi,k){const [x,y]=R(u,v);p.push([x,y,w,d,t,lo,hi,k]);return f;},
  c(u,v,r,lo,hi,k,hole=0){const [x,y]=R(u,v);p.push(['o',x,y,r,hole,lo,hi,k]);return f;},
  tiers(list){let lo=0;for(const [w,d,hi,k='s',line='a'] of list){f.b(0,0,w,d,lo,hi-4,k);f.b(0,0,w+2,d+2,hi-4,hi,line);lo=hi;}return f;},
  // a dome or a ball, as a stack of discs
  dome(u,v,r,lo,k,n=5,full=false){for(let i=0;i<n;i++){const q=full?-1+2*(i+.5)/n:(i+.5)/n,s=Math.sqrt(1-q*q);const base=full?lo+r*(1-1+2*i/n):lo+r*i/n,step=(full?2:1)*r/n;f.c(u,v,r*s,base,base+step+.5,k);}return f;},
  stairs(u,v,w,d,h,n,k){for(let i=0;i<n;i++)f.b(u,v,w*(1-i*.09),d*(1-i*.09),h*i/n,h*(i+1)/n,k);return f;},
  columns(n,w,v,h0,h1,k){for(let i=0;i<n;i++)f.b(-w/2+w*i/(n-1),v,4,4,h0,h1,k);return f;}};return f;}

/* megabuilding: four walls around an open shaft, on legs, with lit floors */
function block(h,t=M,s=1,sign='o'){const f=kit(t),q=48*s;for(const u of [-q,q])for(const v of [-q,q])f.b(u,v,20*s,20*s,0,h*.12,'m');
  [[0,-q,116*s,20*s,1],[0,q,116*s,20*s,.86],[-q,0,20*s,76*s,1],[q,0,20*s,76*s,.74]].forEach(([u,v,w,d,k],j)=>{f.b(u,v,w,d,h*.12,h*k,j%2?'b':'k');for(const l of [.12,.36,.6])f.b(u,v,w+3,d+3,h*l,h*l+4,'a');f.b(u,v,w*.9,d*.7,h*k,h*k+3,'a');});
  f.b(0,-59*s,44*s,4,h*.66,h*.84,sign);f.b(-59*s,0,4,36*s,h*.4,h*.56,'h');return f;}

/* suspension bridge between two shores, given in longitude and latitude. t = where the towers stand along it (0 to 1) */
const MY=111320,MX=MY*Math.cos(40.741*Math.PI/180);
function bridge([lon,lat],a,b,{t,h,deck=24,w=18,k='s',arch=true,cable='m',steps=9}){
  const A=[(a[0]-lon)*MX,(a[1]-lat)*MY],Z=[(b[0]-lon)*MX,(b[1]-lat)*MY],L=Math.hypot(Z[0]-A[0],Z[1]-A[1]),T=Math.atan2(Z[1]-A[1],Z[0]-A[0])*180/Math.PI,p=[],P=(q,off=0)=>{const n=off/L;return [A[0]+(Z[0]-A[0])*q-(Z[1]-A[1])*n,A[1]+(Z[1]-A[1])*q+(Z[0]-A[0])*n];};
  const add=(q,off,l,d,lo,hi,c)=>{const [x,y]=P(q,off);p.push([x,y,l,d,T,lo,hi,c]);};
  add(.5,0,L,w,deck,deck+5,'b');for(const s of [-1,1])add(.5,s*w/2,L,2,deck+5,deck+7,'a');
  for(const q of t){for(const s of [-1,1])add(q,s*(w/2+2),16,9,0,h,k);add(q,0,16,w,h-16,h,k);if(arch)add(q,0,14,w,h*.55,h*.62,k);add(q,0,18,w+16,h,h+4,'w');}
  // cables: short steps that hang between the towers and run down to the shores
  const hang=(q0,q1,h0,h1,low)=>{for(let i=0;i<steps;i++){const x=(i+.5)/steps,y=h0*(1-x)+h1*x-low*4*x*(1-x);for(const s of [-1,1])add(q0+(q1-q0)*x,s*(w/2+1),L*Math.abs(q1-q0)/steps+1,2.5,y-2.5,y+2.5,cable);}};
  for(let i=1;i<t.length;i++)hang(t[i-1],t[i],h,h,h-deck-16);
  hang(0,t[0],deck+6,h,h*.12);hang(t[t.length-1],1,h,deck+6,h*.12);return p;}

const pin=l=>[l.lon,l.lat];
const eggs=f=>{for(let i=0;i<8;i++){const u=-54+(i%4)*36,v=i<4?-17:17;[[7,0,8],[12,8,20],[15,20,44],[12,44,56],[7,56,64]].forEach(([r,a,b])=>f.c(u,v,r,a,b,'m'));f.c(u,v,15.6,29,34,'a');}f.b(0,0,126,5,64,68,'w');return f;};

export const MODELS={
  /* stone and steel that stood before 2027 */
  'empire-state':()=>kit().b(0,0,128,60,0,28,'s').b(0,0,98,54,28,110,'s').b(0,0,66,46,110,330,'s').b(0,0,68,14,110,334,'w').b(0,0,52,38,330,360,'s').b(0,0,30,26,360,392,'a').b(0,0,16,16,392,425,'w').b(0,0,5,5,425,500,'w').p,
  'grand-central':()=>kit().b(0,0,120,80,0,34,'s').columns(6,84,-42,6,34,'w').b(0,0,126,86,34,40,'t').b(0,0,92,52,40,56,'s').b(0,0,96,56,56,60,'t').c(0,-44,12,38,62,'o').c(0,-46,8,62,66,'w').p,
  'old-united-nations':()=>kit().b(0,0,96,26,0,215,'t').b(-49,0,4,28,0,220,'w').b(49,0,4,28,0,220,'w').b(-10,60,70,40,0,24,'s').c(-10,60,16,24,36,'w').p,
  'st-patricks':()=>kit().b(0,0,96,42,0,42,'s').b(0,0,96,14,42,58,'s').b(8,0,16,74,0,44,'s').b(-46,-17,15,15,0,74,'s').b(-46,17,15,15,0,74,'s').b(-46,-17,8,8,74,112,'w').b(-46,17,8,8,74,112,'w').p,
  'guggenheim':()=>{const f=kit();[[24,0,12],[27,14,25],[30,27,38],[33,40,51]].forEach(([r,a,b])=>f.c(0,0,r,a,b,'w'));[12,25,38].forEach((a,i)=>f.c(0,0,22+i*3,a,a+2,'k'));return f.b(34,20,26,52,0,64,'s').c(0,0,16,51,56,'a').p;},
  'queensboro-bridge':l=>bridge(pin(l),[-73.9634,40.7606],[-73.9475,40.7538],{t:[.15,.38,.55,.8],h:92,w:22,k:'m',arch:true,steps:6}),
  'the-garden':()=>kit().c(0,0,66,0,30,'s').c(0,0,69,30,36,'w').c(0,0,60,36,42,'b').c(0,0,44,42,47,'a',34).b(0,-68,60,4,8,28,'h').p,
  'the-vessel':()=>{const f=kit();[14,19,24,29,34].forEach((r,i)=>{f.c(0,0,r,4+i*15,14+i*15,'n',r-7);f.c(0,0,r+1.5,14+i*15,18+i*15,'o',r-7);});return f.b(62,0,56,46,20,26,'m').b(62,0,30,4,26,28,'w').b(62,0,4,30,26,28,'w').b(40,0,6,6,0,20,'m').b(84,0,6,6,0,20,'m').p;},
  'flatiron':()=>{const f=kit(M);for(let i=0;i<6;i++)f.b(0,34-i*13,10+i*9,13.5,0,132,'s');for(let i=0;i<6;i++)f.b(0,34-i*13,13+i*9,14,132,139,'a');for(let i=0;i<6;i++)f.b(0,34-i*13,11+i*9,14,44,47,'w');return f.p;},
  'washington-arch':()=>kit().b(-20,0,17,18,0,52,'w').b(20,0,17,18,0,52,'w').b(0,0,60,20,52,74,'w').b(0,0,64,23,74,79,'a').c(0,46,20,0,4,'a',15).p,
  'williamsburg-bridge':l=>bridge(pin(l),[-73.9845,40.7174],[-73.9613,40.7104],{t:[.34,.6],h:104,w:26,k:'m'}),
  'manhattan-bridge':l=>bridge(pin(l),[-73.9954,40.7150],[-73.9862,40.6993],{t:[.36,.62],h:104,w:26,k:'t'}),
  'brooklyn-bridge':l=>bridge(pin(l),[-74.0026,40.7105],[-73.9905,40.7012],{t:[.325,.665],h:94,w:22,k:'s'}),
  'old-exchange':()=>kit().stairs(0,0,74,54,10,2,'s').b(0,4,62,40,10,44,'s').columns(6,54,-20,10,44,'w').b(0,0,68,50,44,50,'a').b(0,0,50,44,50,56,'s').b(0,0,30,40,56,62,'s').p,
  'woolworth':()=>kit().b(0,0,66,62,0,110,'s').b(0,-12,32,32,110,205,'s').b(0,-12,34,34,200,205,'w').b(0,-12,26,26,205,228,'t').b(0,-12,18,18,228,248,'t').b(0,-12,9,9,248,272,'o').p,
  'statue-of-liberty':()=>{const f=kit(20);for(let i=0;i<4;i++)f.p.push([0,0,92,92,20+i*22.5,0,9,'s']);return f.b(0,0,34,34,9,52,'s').b(0,0,38,38,52,56,'w').b(0,0,20,18,56,84,'t').b(0,0,16,14,84,104,'t').b(8,0,6,6,98,130,'t').c(0,0,6,104,116,'t').c(0,0,10,114,118,'a',5).c(8,0,6,130,134,'o').c(8,0,4,134,146,'w').p;},
  'verrazzano':l=>bridge(pin(l),[-74.0578,40.6024],[-74.0328,40.6104],{t:[.27,.74],h:215,deck:66,w:32,k:'m',steps:12}),
  'gw-bridge':l=>bridge(pin(l),[-73.9700,40.8556],[-73.9440,40.8500],{t:[.12,.6],h:184,deck:62,w:34,k:'m',steps:12}),
  'sugar-house':()=>kit(35).b(0,0,84,46,0,48,'n').b(0,0,72,38,48,62,'a').b(24,0,15,15,62,104,'n').b(-20,-26,54,3,54,74,'o').p,
  'digester-eggs':()=>eggs(kit(35)).p,
  'big-allis':()=>{const f=kit(35).b(0,0,132,56,0,44,'s').b(0,0,135,59,44,47,'a');[-48,-16,16,48].forEach(u=>{for(let i=0;i<5;i++)f.c(u,8,8-i*.6,44+i*22,66+i*22,i%2?'w':'r');});return f.p;},
  'yankee-stadium':()=>{const f=kit(25);f.c(0,0,92,0,30,'s',58).c(0,0,95,30,36,'w',84).c(0,0,56,0,3,'g');for(let i=0;i<8;i++){const a=i*Math.PI/4+.39;f.b(Math.cos(a)*88,Math.sin(a)*88,18,5,58,70,'w');f.b(Math.cos(a)*88,Math.sin(a)*88,4,4,30,58,'m');}return f.p;},
  'the-apollo':()=>kit().b(0,0,40,56,0,30,'s').b(0,-29,34,6,12,18,'o').b(0,-31,6,6,18,62,'r').b(0,-31,8,3,24,60,'w').p,
  'st-john':()=>{const f=kit().b(0,0,150,40,0,50,'s').b(0,0,150,13,50,68,'s').b(10,0,28,84,0,50,'s').b(-70,-18,20,20,0,80,'s').b(-70,18,20,20,0,56,'s');for(const [u,v] of [[-81,7],[-81,29],[-59,29],[-59,7]])f.b(u,v,2.5,2.5,0,94,'o');[66,80,94].forEach(z=>f.b(-70,18,25,25,z,z+2,'o'));return f.dome(10,0,18,50,'t',4).p;},
  'savings-clock':()=>kit(20).b(0,0,58,50,0,64,'s').b(0,0,32,30,64,142,'s').b(0,0,35,33,120,138,'w').b(0,0,24,22,142,162,'s').dome(0,0,11,162,'o',4).p,
  'unisphere':()=>{const f=kit(0);f.c(0,0,52,0,3,'a',46).c(0,0,9,0,16,'m');const r=40;for(let i=0;i<9;i++){const q=-1+2*(i+.5)/9,s=Math.sqrt(1-q*q)*r;f.c(0,0,s,14+r*2*i/9,14+r*2*i/9+(i%2?3:9),i%2?'w':'m',Math.max(0,s-7));}return f.c(0,0,58,52,55,'w',55).c(0,0,54,70,73,'a',51).p;},
  'laguardia':()=>kit(40).b(0,40,150,26,0,14,'s').c(-20,0,8,0,60,'s').c(-20,0,14,60,72,'m').c(-20,0,15,64,67,'r').b(30,-50,190,26,0,3,'m').b(30,-50,170,2,3,4,'w').p,
  'wonder-wheel':()=>{const f=kit(5),r=44;// a wheel standing upright: a circle of small cabins
    for(let i=0;i<20;i++){const a=i*Math.PI/10,u=Math.cos(a)*r,z=52+Math.sin(a)*r;f.b(u,0,9,8,z-4.5,z+4.5,i%2?'o':'r');}
    for(let i=0;i<8;i++){const a=i*Math.PI/4;for(const q of [.35,.65])f.b(Math.cos(a)*r*q,0,8,3,50+Math.sin(a)*r*q,54+Math.sin(a)*r*q,'w');}
    f.b(0,0,9,12,46,58,'w');f.b(-13,0,4,10,0,46,'m').b(13,0,4,10,0,46,'m');
    f.b(-150,0,9,9,0,110,'r').c(-150,0,24,110,116,'r',17).b(-150,0,40,3,110,114,'r').b(-150,0,3,40,110,114,'r');return f.p;},
  'fresh-kills':()=>{const f=kit(0);[[230,0,12],[180,12,24],[130,24,36],[80,36,46]].forEach(([r,a,b])=>f.c(0,0,r,a,b,'g'));return f.b(0,0,4,4,46,130,'w').b(0,0,16,3,108,111,'r').b(0,0,10,3,122,125,'r').p;},
  /* built since */
  'omnifeed-tower':()=>kit().b(0,0,84,60,0,40,'k').b(0,-31,70,4,6,38,'h').b(0,0,46,42,40,470,'k').b(0,-22,34,3,70,430,'h').b(24,0,3,30,120,400,'c5').c(0,0,62,452,476,'w',52).c(0,0,64,458,470,'h',50).c(0,0,20,470,500,'k').b(0,0,4,4,500,590,'w').p,
  'continuity-tower':()=>kit().b(0,0,120,96,0,18,'k').b(0,-49,30,4,0,18,'o').b(-26,0,34,66,18,520,'k').b(26,0,34,66,18,520,'k').b(0,0,8,58,18,540,'o').b(-26,0,37,69,250,254,'o').b(26,0,37,69,250,254,'o').b(-26,0,37,69,516,522,'o').b(26,0,37,69,516,522,'o').b(-38,0,8,40,522,562,'o').b(38,0,8,40,522,562,'o').p,
  'arasaka-plaza':()=>kit().b(0,0,150,110,0,3,'w').b(0,0,70,70,3,20,'w').b(0,0,78,78,20,560,'k').b(0,-40,22,2,20,560,'r').b(0,40,22,2,20,560,'r').b(0,0,94,94,560,600,'k').b(0,0,96,96,566,570,'r').p,
  'zyrex-heights':()=>{const f=kit();for(let i=0;i<8;i++)f.b((i%2?7:-7),0,48,46,i*52,i*52+46,i%2?'b':'m').b(0,0,34,34,i*52+46,i*52+52,'g');return f.b(0,0,34,34,416,424,'w').p;},
  'halcyon-advisory':()=>kit().b(0,0,72,56,0,24,'m').b(0,0,54,44,24,300,'m').b(0,0,57,47,90,96,'w').b(0,0,57,47,180,186,'w').b(0,0,57,47,270,276,'w').c(0,0,26,300,308,'m').c(0,0,14,308,322,'a').p,
  'stuyvesant-stack':()=>block(250,M,.95,'o').p,
  'crown-court':()=>kit().stairs(0,0,96,84,14,3,'k').b(0,0,70,58,14,120,'k').columns(7,62,-31,14,120,'o').b(0,0,78,66,120,128,'o').b(0,0,40,40,128,210,'k').b(0,0,43,43,206,212,'o').p,
  'governors-island':()=>{const f=kit(20);f.c(-120,90,34,0,22,'n',22).c(-120,90,36,22,25,'w',31);f.b(20,0,150,110,0,30,'m').b(20,0,154,114,30,34,'r').b(-10,10,44,44,34,120,'k').b(-10,10,48,48,116,122,'r').b(60,-10,54,54,34,40,'k').b(60,-10,34,5,40,42,'o').b(60,-10,5,34,40,42,'o').b(-10,10,6,6,122,170,'r');for(const u of [120,150,180])f.b(u,-40,18,40,0,16,'k').b(u,-40,20,42,16,18,'r');return f.p;},
  'navy-yard':()=>{const f=kit(0);for(const u of [-50,0,50]){f.b(u,0,36,100,0,24,'b').b(u,0,38,102,24,27,'a').b(u,-52,26,4,4,18,'o');}f.b(-84,40,8,8,0,86,'m').b(-84,-40,8,8,0,86,'m').b(-84,0,10,110,86,95,'a').b(-84,10,26,26,48,58,'w').p;return f.p;},
  'concourse-one':()=>block(230,20,.95,'r').p,
  'the-third':()=>{const T=-52,f=kit(T);for(let i=0;i<5;i++){f.b(-200+i*82,0,20,40,0,i<4?62:34,'s');if(i<4){f.b(-200+i*82,0,23,43,62,66,'w');f.b(-159+i*82,0,62,14,i%2?18:4,i%2?52:38,'m');}}f.b(136,0,5,5,34,60,'r').p;return f.p;},
  'embers-rikers':()=>{const f=kit(20);for(const [u,v] of [[-60,-34],[0,-34],[60,-34],[-60,34],[0,34]])f.b(u,v,46,30,0,20,'k').b(u,v,48,32,20,22,'n');for(const u of [-104,104])for(const v of [-70,70])f.b(u,v,6,6,0,64,'m').b(u,v,20,8,64,72,'w');for(const v of [-78,78])f.b(0,v,214,5,0,14,'s');return f.b(60,34,50,40,0,5,'m').b(60,34,26,4,5,7,'n').b(60,34,4,26,5,7,'n').p;},
  'utica-stack':()=>block(330,0,1,'o').p,
  'flatbush-junction':()=>block(360,10,1.05,'h').p,
  'jamaica-terrace':()=>{const f=kit(30);for(let i=0;i<6;i++){const w=150-i*20;f.b(-i*9,0,w,90-i*7,i*48,i*48+44,i%2?'b':'k').b(-i*9,0,w+3,93-i*7,i*48+44,i*48+48,i%2?'o':'a');}return f.b(-50,0,8,8,288,350,'w').p;},
  'jackson-one':()=>block(300,0,.95,'n').p,
  'flushing-gate':()=>{const f=kit(20);for(const u of [-62,62])f.b(u,0,56,62,0,380,u<0?'k':'b').b(u,0,59,65,120,125,'a').b(u,0,59,65,250,255,'a').b(u,0,59,65,376,382,'o');return f.b(0,0,70,50,280,340,'m').b(0,0,72,53,336,342,'o').b(0,0,72,53,280,285,'o').b(0,0,184,84,0,34,'m').b(0,-43,150,4,10,30,'r').p;},
  'kennedy-skyport':()=>{const f=kit(-20);for(let i=0;i<6;i++)f.b(-250+i*100,-90,12,12,0,34,'m');f.b(0,-90,560,60,34,42,'k').b(0,-90,540,3,42,44,'w');for(let i=0;i<9;i++){const q=Math.abs(i-4)/4;f.b(-68+i*17,40,18,60-q*20,0,18+q*26,'w');}
    f.b(0,40,20,64,18,26,'a').c(120,60,9,0,96,'w').c(120,60,17,96,110,'a').c(120,60,7,110,130,'w');for(const u of [-190,200]){f.c(u,-90,26,42,48,'m').c(u,-90,24,48,50,'o',18);}
    f.c(200,-90,8,50,130,'w').c(200,-90,5,130,152,'r').b(200,-90,30,4,50,74,'w');return f.p;}
};
