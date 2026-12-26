/* What the 3D city is made of: each zone's building styles, the landmarks, signs and adverts. render3d.js draws it.
   Loaded after the map itself, so a slow phone still gets the flat map first. */
window.CITINET_3D=function(CN){
"use strict";
const {map,D,places}=CN,B=window.CITINET_BUILDINGS;if(!B)return;
const T=window.CITINET_RENDER(map,B.o,drawSigns),{hex,MX,MY}=T,RAD=Math.PI/180;
const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t),near=(c,r,s=9)=>{const k=(r()-.5)*s*2;return c.map(v=>Math.max(0,Math.min(255,v+k+(r()-.5)*s*.5)));};// lighter or darker, but the same hue
const col={};Object.keys(D.districts).forEach(id=>col[id]=hex(D.districts[id].color));
function dice(a){let s=a|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ---------- one palette for the whole city: dark walls, and the zone shows in its light ----------
   wall: what its buildings are made of · light: the zone's own colour first, then its partners · low/tall: which kinds of building stand here */
const ZONE={
  crownspine:{wall:[[34,46,64],[42,54,72],[26,34,50]],light:['#4fd1e8','#b9ecff','#ff5fae'],low:['office','office','office','fins','fins','terrace'],tall:['steps','split','crown','mono','pods','drum','frame','mono']},
  ledger:    {wall:[[62,60,60],[50,52,58],[74,70,66]],light:['#efe3c2','#ffcf7a','#8fd8ff'],low:['office','stone','stone','terrace'],tall:['steps','mono','crown','frame']},
  neonward:  {wall:[[56,40,50],[44,36,50],[66,48,46]],light:['#ff4fa3','#49e0ff','#ffb03a'],low:['tenement','tenement','stacked','market'],tall:['pods','split','billboard','frame']},
  velvet:    {wall:[[60,46,58],[48,40,60],[70,54,56]],light:['#9b6dff','#ffb867','#ff7ac8'],low:['townhouse','townhouse','tenement','terrace'],tall:['drum','steps','crown']},
  northwall: {wall:[[72,48,38],[58,44,40],[80,58,44]],light:['#ff8a4c','#ffd28a','#6fe0d0'],low:['tenement','rowblock','stacked'],tall:['blockrow','frame']},
  scrapwick: {wall:[[50,56,46],[62,56,46],[44,50,50]],light:['#a6d65a','#ffa040','#e9ffb0'],low:['shed','shed','works','containers'],tall:['stacks','frame']},
  harborline:{wall:[[40,50,72],[50,60,78],[60,54,54]],light:['#5b8cff','#ffb450','#d8e6ff'],low:['shed','containers','works','rowblock'],tall:['stacks','blockrow']},
  grid:      {wall:[[50,46,42],[42,43,50],[58,50,42]],light:['#ffc85a','#ff7a5a','#7fd8ff'],low:['slab','slab','slab','tenement'],tall:['blockrow','frame','pods']},
  verge:     {wall:[[38,50,50],[50,52,50],[34,42,48]],light:['#3fd6b6','#ffc873','#bff5e6'],low:['cabin','cabin','ruin'],tall:['ruin','stacks']}
};
Object.values(ZONE).forEach(z=>z.light=z.light.map(hex));
const RED=[255,58,46],WHITE=[235,244,255],GREEN=[30,58,46],STEEL=[66,78,96],RUST=[104,62,42];

/* a drawing board on a spot in the city, turned with the street. The street side is at -v */
function board(x,y,turn){let first=true;const step=o=>{if(o.lod===1){if(!first)return {...o,lod:3};first=false;}return o;};const a=turn*RAD,c=Math.cos(a),s=Math.sin(a),at=(u,v)=>[x+u*c-v*s,y+u*s+v*c];
  return {at,
    box(u,v,w,d,lo,hi,col,style='flat',o={}){o=step(o);const [X,Y]=at(u,v);T.part({x:X,y:Y,w,d,lo,hi,turn:a+(o.turn||0)*RAD,col,style,...o,turn:a+(o.turn||0)*RAD});},
    drum(u,v,r,lo,hi,col,style='flat',o={}){o=step(o);const [X,Y]=at(u,v);T.part({x:X,y:Y,w:r*2,d:r*2,lo,hi,turn:a,col,style,round:1,...o});},
    // a straight beam between two points, for bracing, cables and cranes
    beam(u1,v1,z1,u2,v2,z2,th,col,o={}){const du=u2-u1,dv=v2-v1,l=Math.max(.5,Math.hypot(du,dv)),[X,Y]=at((u1+u2)/2,(v1+v2)/2),m=(z1+z2)/2;const sh=z2-z1;T.part({x:X,y:Y,w:l,d:th,lo:Math.max(0,m-th/2),hi:Math.max(th,m+th/2),turn:a+Math.atan2(dv,du),shear:sh,col,style:'flat',...o});},
    pool(u,v,r,c,p){const [X,Y]=at(u,v);T.glow(0,X,Y,.6,r,c,p);},halo(u,v,z,r,c,p){const [X,Y]=at(u,v);T.glow(1,X,Y,z,r,c,p);}};}
const NEON='neon';
/* rooftop life: water tanks, machines, shacks, pads and masts */
function roof(b,r,w,d,z,L,wall,kind,lod){const o={lod:2};
  if(w>13&&d>11&&r()<(kind==='city'?.3:.14)){const u=(r()-.5)*(w-10),v=(r()-.5)*(d-9);b.box(u,v,3.4,3.4,z,z+5,STEEL,'flat',o);b.drum(u,v,2.9,z+5,z+10,[86,62,46],'flat',o);b.drum(u,v,3.1,z+10,z+12.6,[52,42,38],'flat',{...o,tx:.05,ty:.05});}
  for(let i=0,n=1+r()*3|0;i<n;i++)b.box((r()-.5)*(w-7),(r()-.5)*(d-7),2.5+r()*5,2.5+r()*4,z,z+1.5+r()*3,mix(wall,STEEL,.5),'flat',o);
  if(r()<.24)b.box((r()-.5)*w*.4,(r()-.5)*d*.4,w*.3+3,d*.3+3,z,z+3.4+r()*3,near(wall,r,16),'home',{...o,lit:L[r()*3|0],seed:r()*255});
  if(r()<.13){const u=(r()-.5)*w*.7,h=9+r()*14;b.box(u,0,.7,.7,z,z+h,STEEL,'flat',o);if(r()<.5)b.halo(u,0,z+h,7,RED,.55);}}
function pad(b,u,v,r0,z,c){b.drum(u,v,r0,z,z+2.2,STEEL,'flat');b.drum(u,v,r0+.6,z+2.2,z+2.9,STEEL,NEON,{lit:c,hole:.9,power:.9});b.box(u,v,r0*.9,1.4,z+2.2,z+2.6,STEEL,NEON,{lit:WHITE,power:.6});b.halo(u,v,z+3,r0*1.6,c,.3);}
function blade(b,r,w,d,z0,z1,L,lod=2){const u=(r()<.5?-1:1)*(w/2-2.5),c=L[r()<.6?0:1+(r()*2|0)];b.box(u,-d/2-2,.8,3.6,z0,z1,STEEL,r()<.5?'sign':NEON,{lod,lit:c,seed:r()*127,power:1});b.halo(u,-d/2-3,(z0+z1)/2,(z1-z0)*.8+5,c,.32);b.pool(u,-d/2-7,20,c,.34);}
function board2(b,r,w,d,z,L){const W=Math.min(w*.8,26),H=W*(.45+r()*.2),c=L[r()*3|0];for(const q of [-.36,.36])b.box(W*q,-d*.2,.8,.8,z,z+3,STEEL,'flat',{lod:2});b.box(0,-d*.2,W,1.2,z+3,z+3+H,STEEL,'sign',{lod:2,lit:c,seed:r()*127});b.halo(0,-d*.2-2,z+3+H/2,W*.9,c,.26);}

/* ---------- kinds of building ---------- */
const KIND={
  tenement(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h,W,'home',{lit:L[0],seed:r()*255,lod:1});b.box(0,0,w+1,d+1,h,h+1.2,mix(W,[0,0,0],.25),'flat',{lod:2});
    if(r()<.45){const q=.5+r()*.35,k=h+4+r()*13;b.box((r()-.5)*w*.3,(r()-.5)*d*.3,w*q,d*q,h,k,near(W,r,22),'home',{lit:L[1],seed:r()*255,lod:1});roof(b,r,w*q,d*q,k,L,W,'city');}else roof(b,r,w,d,h+1,L,W,'city');
    if(r()<.4)blade(b,r,w,d,5,Math.min(h*.9,8+r()*18),L);else if(r()<.3)b.pool((r()-.5)*w,-d/2-6,18,L[r()*3|0],.26);
    if(r()<.1)board2(b,r,w,d,h+1,L);
    if(r()<.35)for(let z=8;z<h-3;z+=7)b.box(w*.22,-d/2-.9,w*.3,1.6,z,z+.5,STEEL,'flat',{lod:2});},
  stacked(b,r,w,d,h,Z,W,L){let z=0,q=1,i=0;while(z<h&&i<4){const k=Math.min(h,z+8+r()*13);b.box((r()-.5)*w*.22*(i?1:0),(r()-.5)*d*.2*(i?1:0),w*q,d*q,z,k,near(W,r,24),i%2?'block':'home',{lit:L[i%3],seed:r()*255,lod:1});z=k;q=.62+r()*.42;i++;}roof(b,r,w*.6,d*.6,z,L,W,'city');if(r()<.5)blade(b,r,w,d,5,Math.min(h*.85,26),L);
    if(r()<.4)b.drum(w/2+.6,d*.2,1.1,0,z*.9,RUST,'flat',{lod:2});},
  market(b,r,w,d,h,Z,W,L){const g=Math.min(h,16+r()*12);b.box(0,0,w,d,0,g,W,'home',{lit:L[0],seed:r()*255,lod:1});b.box(0,-d/2-1.5,w,3.4,5,6,STEEL,NEON,{lit:L[r()*3|0],lod:2,power:.8});b.box(0,-d/2-.7,w*.7,.9,7,7+Math.min(7,g*.4),STEEL,'sign',{lod:2,seed:r()*127,lit:L[0]});b.pool(0,-d/2-6,30,L[0],.42);b.halo(0,-d/2-3,8,18,L[0],.3);roof(b,r,w,d,g,L,W,'city');if(r()<.4)board2(b,r,w,d,g,L);},
  townhouse(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h*.82,W,'stone',{lit:L[1],seed:r()*255,lod:1});b.box(0,0,w,d,h*.82,h,mix(W,[20,18,34],.5),'home',{lit:L[0],seed:r()*255,lod:1,tx:.78,ty:.62});b.box(0,0,w+.8,d+.8,h*.82-1,h*.82,mix(W,WHITE,.18),'flat',{lod:2});if(r()<.22)b.box(0,0,w*.36,d*.3,h,h+3,[40,30,64],NEON,{lit:L[r()<.7?0:2],lod:2,power:.55});if(r()<.24)b.pool(0,-d/2-6,17,L[r()*3|0],.24);if(r()<.12)blade(b,r,w,d,5,13,L);},
  rowblock(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h,W,'home',{lit:L[0],seed:r()*255,lod:1});roof(b,r,w,d,h,L,W,'city');if(r()<.5)b.box(-w*.25,0,w*.32,d*.7,h,h+4+r()*5,near(W,r,20),'home',{lit:L[1],seed:r()*255,lod:1});if(r()<.12)b.box(w/2+.4,0,.6,d*.7,h*.2,h*.85,STEEL,'sign',{seed:r()*127,lit:L[0],lod:2,power:.6});if(r()<.12)blade(b,r,w,d,5,15,L);if(r()<.2)for(let i=-1;i<2;i++)b.box(i*w*.24+w*.1,d*.1,w*.18,d*.4,h+.6,h+1.6,[28,40,70],'flat',{lod:2});},
  office(b,r,w,d,h,Z,W,L){const p=Math.min(14,h*.2);b.box(0,0,w,d,0,p,mix(W,[14,18,28],.3),'office',{lit:L[0],seed:r()*255,lod:1});b.box(0,0,w*.88,d*.88,p,h,W,'office',{lit:L[r()<.8?0:1],seed:r()*255,lod:1});if(r()<.3)b.box(0,0,w*.9,d*.9,h-3,h-1.6,W,NEON,{lit:L[0],lod:1,power:.75});
    b.box((r()-.5)*w*.2,(r()-.5)*d*.2,w*.4,d*.45,h,h+5+r()*5,mix(W,STEEL,.4),'flat',{lod:2});roof(b,r,w*.8,d*.8,h,L,W,'glass');if(r()<.05)pad(b,0,0,Math.min(w,d)*.3,h+8,L[0]);if(r()<.12)b.box(0,-d*.44-.8,w*.4,1,p+4,Math.min(h-5,p+34),STEEL,'sign',{lod:2,seed:r()*127,lit:L[2]});if(r()<.25)b.pool(0,-d/2-8,26,L[0],.22);},
  terrace(b,r,w,d,h,Z,W,L){let z=0;for(let i=0;i<4;i++){const k=h*[.34,.6,.82,1][i],q=1-i*.19;b.box(0,i*d*.06,w*q,d*q,z,k,near(W,r,8),i?'office':'stone',{lit:L[0],seed:r()*255,lod:1});b.box(0,i*d*.06,w*q-1.2,d*q-1.2,k,k+1.1,GREEN,'green',{lod:2});z=k;}},
  fins(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h,mix(W,[10,14,24],.4),'mono',{lit:L[0],seed:r()*255,lod:1});for(let i=0,n=3+r()*3|0;i<n;i++)b.box(-w/2+(i+.5)*w/n,-d/2-.7,1.1,1.4,h*.12,h+4,W,i%2?'flat':NEON,{lit:L[0],lod:2,power:.8});roof(b,r,w,d,h,L,W,'glass');},
  stone(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h*.55,W,'stone',{seed:r()*255,lit:L[0],lod:1});b.box(0,0,w*.74,d*.74,h*.55,h*.86,W,'stone',{seed:r()*255,lit:L[0],lod:1});b.box(0,0,w*.46,d*.46,h*.86,h,mix(W,WHITE,.1),'stone',{seed:r()*255,lit:L[0],lod:1});if(r()<.18)b.box(0,0,w*.46,d*.46,h,h+w*.3,[62,96,88],'float',{lod:1,tx:.05,ty:.05});else roof(b,r,w*.4,d*.4,h,L,W,'glass');},
  shed(b,r,w,d,h,Z,W,L){const n=2+(w/30|0);b.box(0,0,w,d,0,h*.7,W,'works',{lit:L[1],seed:r()*255,lod:1});for(let i=0;i<n;i++)b.box(-w/2+(i+.5)*w/n,0,w/n,d,h*.7,h,near(W,r,14),'works',{lit:L[0],seed:r()*255,lod:1,tx:.12});if(r()<.3)b.drum(w*.3,d*.25,1.6,h*.6,h+9+r()*12,RUST,'flat',{lod:2});if(r()<.22){b.box(0,-d/2-.6,w*.24,1,1,h*.55,STEEL,NEON,{lit:L[1],lod:2,power:.6});b.pool(0,-d/2-9,24,L[1],.34);}if(r()<.1)board2(b,r,w,d,h,L);},
  works(b,r,w,d,h,Z,W,L){b.box(-w*.2,0,w*.6,d,0,h,W,'works',{lit:L[1],seed:r()*255,lod:1});for(let i=0,n=2+r()*2|0;i<n;i++){const u=w*.2+i*9,k=h*(.8+r()*1.1);b.drum(u,(r()-.5)*d*.4,4,0,k,near(STEEL,r,16),'works',{lod:1,lit:L[0]});b.drum(u,0,4.2,k*.7,k*.74,STEEL,NEON,{lod:2,lit:L[0],power:.6});}b.beam(w*.1,0,h*.8,w*.45,0,h*.8,1.2,RUST,{lod:2});if(r()<.4){const k=h+18+r()*20;b.drum(-w*.35,d*.2,2.2,0,k,RUST,'flat',{lod:1,tx:.7,ty:.7});b.halo(-w*.35,d*.2,k,8,RED,.5);}},
  containers(b,r,w,d,h,Z,W,L){const C=[[84,44,34],[34,58,80],[82,68,36],[42,60,46],[58,62,72]];for(let u=-w/2+7;u<w/2-5;u+=13.5)for(let v=-d/2+3;v<d/2-2;v+=6.2){const n=r()*4.4|0;if(r()<.12)continue;for(let i=0;i<n;i++)b.box(u,v,12.2,2.6*2,i*3,i*3+2.8,near(C[r()*5|0],r,8),'works',{lit:L[1],lod:i<1?1:2});}if(r()<.3){b.box(-w*.3,0,2,2,0,26,STEEL,'flat',{lod:1});b.beam(-w*.45,0,26,w*.4,0,26,2,[150,110,40],{lod:1});b.pool(0,0,34,L[1],.3);b.halo(-w*.3,0,27,12,L[1],.5);}},
  slab(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h,W,'block',{lit:L[r()<.75?0:1],seed:r()*255,lod:1});b.box(w*(r()<.5?-.3:.3),0,w*.2,d+3,0,h+5,mix(W,[20,22,30],.45),'mono',{lit:L[0],seed:r()*255,lod:1});roof(b,r,w,d,h,L,W,'city');roof(b,r,w*.8,d*.8,h,L,W,'city');if(r()<.22)board2(b,r,w,d,h,L);if(r()<.35)b.pool(0,-d/2-9,30,L[0],.26);if(r()<.1)b.box(0,-d/2-.8,w*.2,1,h*.45,h*.8,STEEL,'sign',{lod:2,lit:L[0],seed:r()*127});},
  cabin(b,r,w,d,h,Z,W,L){for(const [q,z] of [[0,0]]){b.box(0,0,w*.7,d*.7,z,h*.62,W,'home',{lit:L[1],seed:r()*255,lod:1});b.box(0,0,w*.78,d*.78,h*.62,h,mix(W,RUST,.35),'flat',{lod:1,ty:.05});}if(r()<.3){b.pool(0,-d*.5,16,L[1],.4);b.halo(w*.3,-d*.4,4,6,L[1],.6);}},
  ruin(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h*.45,mix(W,[14,18,20],.4),'flat',{lod:1});b.box(-w*.25,0,w*.5,d,h*.45,h*(.7+r()*.5),mix(W,[14,18,20],.4),'flat',{lod:1,tx:.8});if(r()<.5)b.box(w*.2,0,w*.4,d*.6,h*.45,h*.6,GREEN,'green',{lod:1});},
  /* towers */
  steps(b,r,w,d,h,Z,W,L){const s=r()*255,n=3+(r()*2|0);let z=0;for(let i=0;i<n;i++){const k=h*(1-(1-(i+1)/n)**1.5),q=1-i*.72/n;b.box(0,0,w*q,d*q,z,k,W,i?'office':'mono',{lit:L[0],seed:s+i,tx:.95,ty:.95});b.box(0,0,w*q+1,d*q+1,k-3,k-1.4,W,NEON,{lit:L[0],power:.8});z=k;}b.box(0,0,3,3,h,h*1.16,STEEL,'flat',{tx:.2,ty:.2});b.halo(0,0,h*1.16,16,RED,.7);b.halo(0,0,h,34,L[0],.2);},
  split(b,r,w,d,h,Z,W,L){for(const [u,k,s] of [[-w*.29,1,'mono'],[w*.29,.84,'office']]){b.box(u,0,w*.4,d*.84,0,h*k,W,s,{lit:L[0],seed:r()*255});b.box(u,0,w*.41,d*.85,h*k-2,h*k,W,NEON,{lit:L[0],power:.7});b.box(u,-d*.42-.6,2,1,h*.06,h*k,W,NEON,{lit:L[1],power:.8});}for(const k of [.28,.55,.72])b.box(0,0,w*.3,d*.5,h*k,h*k+9,mix(W,STEEL,.4),'office',{lit:L[1],seed:r()*255});pad(b,-w*.29,0,Math.min(w*.2,d*.38),h+1,L[0]);},
  crown(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h*.1,W,'office',{lit:L[0],seed:r()*255});b.box(0,0,w*.5,d*.5,h*.1,h*.72,W,'mono',{lit:L[0],seed:r()*255});b.box(0,0,w*.5,d*.5,h*.72,h*.8,mix(W,STEEL,.3),'flat',{tx:1.8,ty:1.8});b.box(0,0,w*.92,d*.92,h*.8,h*.93,W,'office',{lit:L[1],seed:r()*255});b.box(0,0,w*.94,d*.94,h*.8,h*.8+2.4,W,NEON,{lit:L[0]});for(const u of [-1,1])b.box(u*w*.26,0,1.4,d*.5+1,h*.1,h*.72,W,NEON,{lit:L[0],power:.7});b.box(0,0,w*.5,d*.5,h*.93,h,W,'flat',{tx:.5,ty:.5});b.halo(0,0,h*.8,40,L[0],.25);},
  mono(b,r,w,d,h,Z,W,L){const K=mix(W,[12,14,22],.6);b.box(0,0,w,d,0,h,K,'mono',{lit:L[0],seed:r()*255,tx:.72,ty:.8});b.box(0,-d*.45,2.2,d*.12,h*.05,h*.98,K,NEON,{lit:L[0],ty:.2,power:.95});b.box(0,0,w*.5,d*.5,h,h*1.05,K,'flat',{tx:.4,ty:.4});b.box(0,0,w+16,d+12,0,9,K,'office',{lit:L[0],seed:r()*255,tx:.92,ty:.92});b.halo(0,-d*.4,h*.96,24,L[0],.3);},
  pods(b,r,w,d,h,Z,W,L){b.box(0,0,w*.5,d*.5,0,h,mix(W,[16,18,26],.4),'mono',{lit:L[0],seed:r()*255});const S=[[-.4,0],[.4,0],[0,-.42],[0,.42],[-.36,-.36],[.36,.36]];for(let z=h*.06;z<h*.92;){const k=8+r()*16,[u,v]=S[r()*6|0];b.box(u*w,v*d,w*(.34+r()*.2),d*(.34+r()*.2),z,z+k,near(W,r,20),r()<.5?'home':'block',{lit:L[r()*3|0],seed:r()*255});z+=k*(.35+r()*.5);}b.box(0,0,2,2,h,h*1.12,STEEL,'flat');b.halo(0,0,h*1.12,14,RED,.7);b.box(0,-d*.26,w*.26,1.4,h*.5,h*.92,STEEL,'sign',{lit:L[0],seed:r()*127});},
  drum(b,r,w,d,h,Z,W,L){const R=Math.min(w,d)*.52;b.drum(0,0,R*1.15,0,h*.1,W,'office',{lit:L[0],seed:r()*255});b.drum(0,0,R,h*.1,h*.86,W,'office',{lit:L[0],seed:r()*255,tx:.86,ty:.86});for(const k of [.3,.52,.7])b.drum(0,0,R*(1.12-k*.14),h*k,h*k+3,W,NEON,{lit:L[0],power:.75});b.drum(0,0,R*.86,h*.86,h,mix(W,STEEL,.3),'mono',{lit:L[1],tx:.45,ty:.45});if(r()<.4){b.drum(0,0,R*1.25,h*.9,h*.9+2.4,W,NEON,{lit:L[0],hole:.9});b.halo(0,0,h*.9,46,L[0],.22);}},
  frame(b,r,w,d,h,Z,W,L){b.box(0,0,w*.78,d*.78,0,h,W,'office',{lit:L[0],seed:r()*255});const X=w*.45,Y=d*.45;for(const u of [-1,1])for(const v of [-1,1])b.box(u*X,v*Y,4,4,0,h+7,STEEL,'flat');const n=Math.max(2,Math.round(h/60));for(let i=0;i<n;i++){const a=h*i/n,e=h*(i+1)/n;for(const v of [-1,1]){b.beam(-X,v*Y,i%2?e:a,X,v*Y,i%2?a:e,2,STEEL);b.beam(-X,v*Y,e,X,v*Y,e,2,W,{style:NEON,lit:L[0],power:.7});}for(const u of [-1,1])b.beam(u*X,-Y,i%2?a:e,u*X,Y,i%2?e:a,2,STEEL);}b.box(0,0,w*.5,d*.5,h,h+12,mix(W,STEEL,.4),'flat');if(r()<.5)pad(b,0,0,Math.min(w,d)*.3,h+12,L[0]);},
  billboard(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h*.2,W,'office',{lit:L[0],seed:r()*255});b.box(0,0,w*.8,d*.8,h*.2,h,mix(W,[16,16,26],.4),'home',{lit:L[1],seed:r()*255});b.box(0,-d*.42,w*.62,1.6,h*.3,h*.9,STEEL,'sign',{seed:r()*127,lit:L[0]});b.box(w*.42,0,1.6,d*.6,h*.4,h*.96,STEEL,'sign',{seed:r()*127,lit:L[1]});b.halo(0,-d*.5,h*.6,h*.42,L[0],.3);b.pool(0,-d/2-10,50,L[0],.5);roof(b,r,w*.8,d*.8,h,L,W,'city');},
  blockrow(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h,W,'block',{lit:L[0],seed:r()*255});b.box(w*.32,0,w*.22,d+5,0,h+9,mix(W,[18,20,28],.5),'mono',{lit:L[0],seed:r()*255});b.box(-w*.2,0,w*.5,d*.8,h,h+12,near(W,r,14),'block',{lit:L[1],seed:r()*255});for(const k of [.33,.66])b.box(0,0,w+3,d+3,h*k,h*k+2,W,NEON,{lit:L[0],power:.6});if(r()<.5)b.box(-w*.15,-d/2-1,w*.36,1.4,h*.5,h*.86,STEEL,'sign',{lit:L[0],seed:r()*127});b.halo(w*.32,0,h+10,14,RED,.6);},
  stacks(b,r,w,d,h,Z,W,L){b.box(0,0,Math.min(w,70),d,0,h*.26,W,'works',{lit:L[1],seed:r()*255});for(let i=0,n=2+r()*2|0;i<n;i++){const u=-14+i*14,k=h*(1-i*.16);b.drum(u,0,5,0,k,near(RUST,r,14),'flat',{tx:.62,ty:.62});b.drum(u,0,4,k*.86,k*.9,W,NEON,{lit:RED,power:.8});b.halo(u,0,k,14,RED,.6);}}
};
const BOX=[];// every ordinary building, for tapping: x, y, width, depth, turn, height, zone
{let x=0,y=0;for(let i=0;i<B.b.length;i+=7){x+=B.b[i];y+=B.b[i+1];const w=B.b[i+2],d=B.b[i+3],t=B.b[i+4],h=B.b[i+5],z=B.zones[B.b[i+6]],Z=ZONE[z],r=dice(x*7919+y*104729+h);
  const tall=h>=(z==='grid'?165:z==='crownspine'||z==='ledger'?200:z==='neonward'?100:z==='velvet'?85:z==='northwall'?75:56),k=(tall?Z.tall:Z.low);BOX.push([x,y,w,d,t,h,z]);
  KIND[z==='grid'&&h<30?(r()<.7?'rowblock':'market'):k[r()*k.length|0]](board(x,y,t),r,w,d,h,Z,near(Z.wall[r()*3|0],r,7),r()<.7?Z.light:[Z.light[1],Z.light[0],Z.light[2]]);}}

/* ---------- megabuildings: the big shapes you steer by ---------- */
const MEGA={
  block(b,r,h,Z,W,L){const dk=mix(W,[14,16,24],.4);for(const u of [-50,50])for(const v of [-50,50]){b.box(u,v,20,20,0,h*1.04,dk,'mono',{lit:L[0],seed:r()*255});b.box(u,v,21,21,h*1.04-3,h*1.04,W,NEON,{lit:L[0]});b.halo(u,v,h*1.04,14,RED,.5);}
    [[0,-50,84,15,1],[0,50,84,15,.88],[-50,0,15,84,.95],[50,0,15,84,.76]].forEach(([u,v,w,d,k])=>{b.box(u,v,w,d,h*.13,h*k,W,'block',{lit:L[0],seed:r()*255});for(const q of [.13,.4,.67])b.box(u,v,w+2,d+2,h*q,h*q+2.4,W,NEON,{lit:L[q>.3?1:0],power:.7});b.box(u,v,w*.8,d*.6,h*k,h*k+5,dk,'home',{lit:L[1],seed:r()*255});});
    for(let i=0;i<14;i++){const s=r()*4|0,u=(r()-.5)*70,k=h*(.18+r()*.6),q=[[u,-59],[u,59],[-59,u],[59,u]][s];b.box(q[0],q[1],s<2?12:5,s<2?5:12,k,k+7,near(W,r,24),'home',{lit:L[r()*3|0],seed:r()*255});}
    b.box(0,0,92,92,h*.1,h*.13,dk,'flat');b.box(0,0,60,60,h*.13,h*.13+1,GREEN,'green');for(const k of [.34,.58])b.box(0,0,86,7,h*k,h*k+5,dk,'office',{lit:L[0]});},
  twin(b,r,h,Z,W,L){b.box(0,0,122,74,0,h*.07,W,'office',{lit:L[0],seed:9});b.box(0,0,110,64,h*.07,h*.1,GREEN,'green');for(const [u,k] of [[-34,1],[34,.86]]){b.box(u,0,42,54,h*.07,h*k*.62,W,'office',{lit:L[0],seed:r()*255,tx:.92,ty:.9});b.box(u*.94,0,34,44,h*k*.62,h*k,W,'mono',{lit:L[0],seed:r()*255,tx:.6,ty:.7});b.box(u,0,41,51,h*k*.62-3,h*k*.62,W,NEON,{lit:L[0]});b.box(u*.94,-21,3,3,h*k*.62,h*k,W,NEON,{lit:L[0],power:.9});b.box(u*.94,0,2.4,2.4,h*k,h*k*1.12,STEEL,'flat');b.halo(u*.94,0,h*k*1.12,18,RED,.7);}
    for(const k of [.24,.42,.54]){b.box(0,0,34,22,h*k,h*k+12,mix(W,STEEL,.3),'office',{lit:L[1],seed:r()*255});b.box(0,0,34,20,h*k+12,h*k+13,GREEN,'green');}b.halo(0,0,h*.62,70,L[0],.2);},
  sign(b,r,h,Z,W,L){b.box(0,0,64,50,0,h*.18,W,'home',{lit:L[0],seed:r()*255});b.box(0,0,46,36,h*.18,h,mix(W,[14,14,24],.5),'mono',{lit:L[0],seed:r()*255});b.box(0,-19.5,34,2,h*.28,h*.9,STEEL,'sign',{seed:r()*127,lit:L[0]});b.box(24.5,0,2,26,h*.4,h*.95,STEEL,'sign',{seed:r()*127,lit:L[1]});b.box(-24.5,0,2,26,h*.3,h*.7,STEEL,'sign',{seed:r()*127,lit:L[2]});b.box(0,19.5,34,2,h*.4,h*.9,STEEL,'sign',{seed:r()*127,lit:L[0]});for(const u of [-1,1])for(const v of [-1,1])b.box(u*24,v*19,3,3,h*.18,h+12,STEEL,'flat');b.drum(0,0,31,h+3,h+6,W,NEON,{lit:L[0],hole:.9});b.halo(0,-24,h*.6,h*.45,L[0],.36);b.halo(26,0,h*.65,h*.36,L[1],.3);b.pool(0,-34,90,L[0],.55);b.pool(38,0,60,L[1],.4);},
  works(b,r,h,Z,W,L){b.box(0,0,122,72,0,22,W,'works',{lit:L[1],seed:4});for(let i=0;i<5;i++)b.box(-49+i*24.4,0,24.4,72,22,31,near(W,r,10),'works',{lit:L[0],tx:.1,seed:i});[-42,-18,6].forEach((u,j)=>{const k=h*(1-j*.13);b.drum(u,18,8,22,k,near(RUST,r,12),'works',{tx:.62,ty:.62,lit:L[1]});b.drum(u,18,5.6,k*.88,k*.9,W,NEON,{lit:RED});b.halo(u,18,k,20,RED,.6);});for(const v of [-34,34]){for(const u of [40,50])b.box(u,v,3,3,0,h*.7,[150,110,40],'flat');for(let q=0;q<4;q++)b.beam(40,v,h*.7*q/4,50,v,h*.7*(q+1)/4,1.4,[150,110,40]);}b.box(45,0,9,100,h*.7,h*.7+6,[150,110,40],'flat');b.box(45,0,9.5,100.5,h*.7+2,h*.7+3,W,NEON,{lit:L[1],power:.7});b.pool(45,-40,70,L[1],.45);b.pool(-20,-44,60,L[0],.35);}
};
(B.mega||[]).forEach(([k,z,x,y,t,h],i)=>{const r=dice(i*991+x);MEGA[k](board(x,y,t),r,h,ZONE[z],near(ZONE[z].wall[i%3],r,5),ZONE[z].light);BOX.push([x,y,116,k==='works'||k==='twin'?72:k==='sign'?48:116,t,h,z,'mega']);});
(B.bridges||[]).forEach(([z,x,y,l,t,h])=>{const b=board(x,y,t),Z=ZONE[z];b.box(0,0,l,10,h,h+9,mix(Z.wall[0],STEEL,.4),'office',{lit:Z.light[0],seed:l});b.box(0,0,l,10.8,h-1,h,Z.wall[0],NEON,{lit:Z.light[0],power:.7});});

/* ---------- landmarks and listed places: hand-made models (tools/landmark-models.mjs and build-buildings.mjs) in the same materials ---------- */
const SOLID=[];const signCol={S0:[255,95,174],S1:[255,201,92],S2:[255,58,46],S5:[255,70,50]};
[...places,...(D.landmarks||[]).map(l=>({...l,mark:1}))].forEach(p=>{const s=B.landmarks[p.id];if(!s)return;const X=(p.lon-B.o[0])*MX,Y=(p.lat-B.o[1])*MY,Z=ZONE[p.district],L=Z.light,old=p.built==='old',home=['northwall','grid','neonward'].includes(p.district);let big=null,n=p.id.length*17;
  s.forEach(q=>{const o=q[0]==='o',[dx,dy,w,d,t,lo,hi,k]=o?[q[1],q[2],q[3]*2,q[3]*2,0,q[5],q[6],q[7]]:q,ex=o?{hole:q[3]?q[4]/q[3]:0,tx:q[8]??1,ty:q[8]??1,round:1}:{tx:q[8]??1,ty:q[9]??1,shear:q[10]||0};n+=7;
    const thin=Math.min(w,d)<9||hi-lo<9;let c,style='flat',lit=L[0],power=1,seed=n;
    if(/^[STW]\d/.test(k)){c=STEEL;style='sign';seed=(k[0]==='S'?128:0)+ +k.slice(1);lit=signCol[k]||L[0];if(hi-lo>14)T.glow(1,X+dx,Y+dy,(lo+hi)/2,Math.max(w,d)*.8,lit,.3);}
    else if(k==='b'){c=Z.wall[0];style=thin?'flat':p.mark&&!old&&home?'block':home?'home':['scrapwick','harborline'].includes(p.district)?'works':'office';}
    else if(k==='s'){c=[112,102,86];style=thin?'float':'stone';if(thin)c=[128,116,96];}
    else if(k==='m'){c=[84,96,114];style=!thin&&hi-lo>60?'office':'flat';}
    else if(k==='k'){c=[22,24,34];style=thin?'flat':'mono';}
    else if(k==='w'){if(old||p.known===undefined&&!p.mark){c=thin?[188,180,160]:[128,122,108];style=thin?'float':'stone';}else{c=[150,160,176];style=thin?NEON:'office';lit=WHITE;power=.8;}}
    else if(k==='o'){c=[196,150,70];style=thin&&!old?NEON:'float';lit=[255,201,92];power=.95;}
    else if(k==='n'){c=[134,82,58];style=thin?'float':'stone';}
    else if(k==='t'){c=[86,150,132];style='float';}
    else if(k==='g'){c=GREEN;style='green';}
    else{c=[40,40,50];style=NEON;lit=k==='r'?RED:k==='h'?[255,95,174]:k==='c5'?[73,224,255]:k==='c'&&p.fc?hex(p.fc):old?[255,214,150]:mix(L[0],WHITE,.15);power=.9;if(!thin){c=mix(Z.wall[0],lit,k==='a'?.12:.5);style=k==='a'?'office':'mono';}}
    T.part({x:X+dx,y:Y+dy,w,d,lo,hi,turn:t*RAD,col:c,style,lit,seed,power,...ex});
    if(hi-lo>6||w*d>400)SOLID.push([X+dx,Y+dy,w,d,t*RAD,lo,hi,p.id]);
    if(!big||w*d*(hi-lo)>big.v)big={v:w*d*(hi-lo),w,d,hi};});
  const top=Math.max(...s.map(q=>q[6]));if(top>150)T.glow(1,X,Y,top,20,old?[255,214,150]:RED,.55);
  if(!/bridge|verrazzano/.test(p.id))T.glow(0,X,Y,.6,Math.max(34,Math.max(big.w,big.d)*1.15),old?[255,190,110]:p.fc?hex(p.fc):L[0],p.mark?.42:.6);});
(B.runs||[]).forEach(r=>{const Z=ZONE[r.d],wall=r.id==='wall-line';r.s.forEach(([x1,y1,x2,y2],i)=>{const l=Math.hypot(x2-x1,y2-y1);if(l<2)return;const b=board((x1+x2)/2,(y1+y2)/2,Math.atan2(y2-y1,x2-x1)/RAD),o={lod:1};
  if(wall){b.box(0,0,l+4,9,0,r.top,[86,80,74],'flat',{...o,ty:.55});b.box(0,0,l+2,5.4,r.top,r.top+1.4,Z.wall[0],NEON,{...o,lit:Z.light[0],power:.6});for(let u=-l/2+14;u<l/2;u+=42){b.box(u,0,5,13,0,r.top*.86,[72,66,62],'flat',{...o,ty:.6});}if(i%3===0)b.halo(0,0,r.top+4,16,Z.light[1],.5);}
  else{b.box(0,0,l+9,r.w,r.base,r.top,[62,64,62],'flat',o);for(const v of [-1,1])b.box(0,v*r.w/2,l+5,.9,r.top,r.top+1.4,Z.wall[0],NEON,{...o,lit:Z.light[0],power:.65});for(let u=-l/2+10;u<l/2;u+=38)b.box(u,0,4,r.w*.6,0,r.base,[52,54,52],'flat',{lod:2});if(i%4===0)b.box(0,0,Math.min(l,22),r.w*.7,r.top,r.top+1.6,GREEN,'green',{lod:2});}});});

/* ---------- adverts and company signs: one picture, 2048 x 1024 ----------
   top left: eight tall adverts · bottom left: eight wide ones · right half: sixteen signs that landmarks ask for by number (S0 to S15) */
function drawSigns(x){const F=(s,w=700)=>`${w} ${s}px Rajdhani, "Arial Narrow", Arial, sans-serif`;
  const area=(X,Y,W,H,a,c,fn)=>{x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.translate(X,Y);const g=x.createLinearGradient(0,0,W*.3,H);g.addColorStop(0,a);g.addColorStop(1,c);x.fillStyle=g;x.fillRect(0,0,W,H);fn(W,H);x.fillStyle='rgba(0,0,0,.16)';for(let i=0;i<H;i+=8)x.fillRect(0,i,W,2);x.restore();};
  const word=(t,cx,cy,s,c='#fff',max=1e4,al='center')=>{x.font=F(s);const w=x.measureText(t).width;if(w>max){s*=max/w;x.font=F(s);}x.fillStyle=c;x.textAlign=al;x.textBaseline='middle';x.fillText(t,cx,cy);};
  const face=(cx,cy,r,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(cx,cy,r*.72,r,0,0,7);x.fill();x.beginPath();x.ellipse(cx,cy+r*2.1,r*1.7,r*1.15,0,0,7);x.fill();x.fillRect(cx-r*.3,cy+r*.7,r*.6,r*.6);};
  const eye=(cx,cy,r,c)=>{x.strokeStyle=c;x.lineWidth=r*.12;x.beginPath();x.ellipse(cx,cy,r,r*.52,0,0,7);x.stroke();x.fillStyle=c;x.beginPath();x.arc(cx,cy,r*.34,0,7);x.fill();};
  const up=(t,W,H,c,s=92)=>{x.save();x.translate(W/2,H/2);x.rotate(Math.PI/2);word(t,0,4,s,c,H*.92);x.restore();};
  const tall=[['#ff2f8e','#5a0c6b',(W,H)=>{face(W/2,150,44,'rgba(255,220,240,.92)');word('OMNI',W/2,360,52);word('FEED',W/2,408,52);word('WATCH',W/2,464,24,'#ffe3f2');}],['#071a2e','#0c3b56',(W,H)=>up('HOTEL',W,H,'#5ff0ff',120)],['#ffb11f','#d8420f',(W,H)=>{x.strokeStyle='#3a0d02';x.lineWidth=9;for(let i=0;i<4;i++){x.beginPath();x.moveTo(34+i*20,60);x.bezierCurveTo(20+i*20,90,50+i*20,110,34+i*20,140);x.stroke();}x.fillStyle='#3a0d02';x.beginPath();x.arc(W/2,170,48,0,Math.PI);x.fill();x.save();x.translate(0,60);up('RAMEN',W,H+60,'#2a0800',92);x.restore();}],
    ['#130a26','#3d1a72',(W,H)=>up('CHROME',W,H,'#d9b8ff',100)],['#c8102e','#4a0612',(W,H)=>{word('NICOLA',W/2,70,36);x.fillStyle='#fff';x.fillRect(44,130,40,180);x.fillStyle='#c8102e';x.fillRect(44,190,40,54);word('COLD',W/2,370,44);word('AGAIN',W/2,416,38);}],['#04221c','#0b6b52',(W,H)=>up('NOODLES',W,H,'#9dffd2',100)],['#eaf6ff','#7fb9e8',(W,H)=>{eye(W/2,150,46,'#08233c');word('KIROSHI',W/2,300,32,'#08233c');word('SEE',W/2,380,56,'#08233c');word('MORE',W/2,430,46,'#08233c');}],['#ff6a1f','#7a1446',(W,H)=>up('KARAOKE',W,H,'#fff2c8',100)]];
  tall.forEach(([a,c,f],i)=>area(i*128,0,128,512,a,c,f));
  const wide=[['#b1102a','#3b0714',(W,H)=>{word('CVN',W/2,104,120);word('LIVE',W/2,190,46,'#ffd0d6');}],['#052138','#0e6f9c',(W,H)=>{eye(W/2,96,66,'#8ff2ff');word('OMNIFEED',W/2,200,50);}],['#f5c518','#e07a08',(W,H)=>{word('BYTE',W/2,92,96,'#241400');word('BITES',W/2,172,96,'#241400');}],['#e8f4f1','#a8d8cc',(W,H)=>{x.fillStyle='#d3162d';x.fillRect(W/2-14,34,28,100);x.fillRect(W/2-50,70,100,28);word('TRAUMA TEAM',W/2,184,44,'#122',230);}],['#200a3d','#7a2bbd',(W,H)=>{face(70,100,38,'#e6c9ff');word('BE',180,90,60);word('SEEN',180,150,60);}],['#081418','#174a52',(W,H)=>{word('RENT',W/2,88,84,'#ffd166');word('DUE',W/2,166,84,'#ff7a5a');}],['#ff4fa3','#ff9a3d',(W,H)=>{word('KABUKI',W/2,100,76);word('OPEN LATE',W/2,176,46,'#40061f');}],['#0a1f4a','#3565d8',(W,H)=>{word('ALL FOODS',W/2,100,60);word('PROBABLY',W/2,170,46,'#bcd2ff');}]];
  wide.forEach(([a,c,f],i)=>area((i%4)*256,512+(i>>2)*256,256,256,a,c,f));
  const own=[['OMNIFEED','#ff2f8e','#3d0a3a'],['CONTINUITY','#15110a','#3a2a0c','#ffc95c'],['ARASAKA','#14060a','#3a0a10','#ff4a3c'],['ZYREX','#0a1f18','#12523c','#8effc8'],['HALCYON','#0c1622','#1c3850','#d4ecff'],['MILITECH ATLAS','#1a0806','#5c140c','#ffd9c8'],['EMBERS','#1c0d04','#8a3a08','#ffc38a'],['CIVICORE','#12141a','#3a3c44','#efe3c2'],['STUYVESANT','#0f1420','#30203c','#ffb03a'],['CONCOURSE 1','#1c0c06','#5a240e','#ff9a5c'],['UTICA','#14120a','#3e3412','#ffd566'],['FLATBUSH','#1a0a14','#4a1436','#ff7ac0'],['JACKSON HTS','#1a0f08','#5a2c10','#ffb478'],['FLUSHING GATE','#1c0608','#6a1014','#ffd34a'],['SKYPORT','#04181c','#0a4a50','#9ffff0'],['ORCHID','#140a20','#3e1f5c','#e2b8ff']];
  own.forEach(([t,a,c,k='#fff'],i)=>area(1024+(i%4)*256,(i>>2)*256,256,256,a,c,(W,H)=>{const p=t.split(' ');if(p.length>1){word(p[0],W/2,100,76,k,226);word(p[1],W/2,172,76,k,226);}else word(t,W/2,H/2,86,k,232);x.fillStyle=k;x.fillRect(20,28,W-40,7);x.fillRect(20,H-35,W-40,7);}));}

/* ---------- on the map ---------- */
const under=map.getLayer('stn-label')?'stn-label':'water-label';
// labels painted on the ground go under the buildings, routes and signs stay on top
['water-label','park-label','st-label','st-label-minor','ferry-label'].forEach(l=>map.getLayer(l)&&map.moveLayer(l,'hood'));
T.start('hood');
['route-case','route-glow','route-line','route-dash'].forEach(l=>map.getLayer(l)&&map.moveLayer(l,'hood'));
T.layer.still=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* what stands under this point of the screen? A landmark or place gives {id}, an ordinary building gives {b} */
CN.pick3D=pt=>{if(!on||map.getZoom()<12.9)return null;const r=T.ray(pt);if(!r)return null;let best=2,out=null;
  SOLID.forEach(s=>{const t=T.hit(r,s[0],s[1],s[2],s[3],s[4],s[5],s[6]);if(t!==null&&t<best){best=t;out={id:s[7]};}});
  BOX.forEach((q,i)=>{const t=T.hit(r,q[0],q[1],q[2],q[3],q[4]*RAD,0,q[5]);if(t!==null&&t<best){best=t;out={b:i};}});return out;};
CN.building=i=>{const q=BOX[i];return q&&{x:q[0],y:q[1],w:q[2],d:q[3],turn:q[4],h:q[5],zone:q[6],mega:q[7]==='mega',lon:B.o[0]+q[0]/MX,lat:B.o[1]+q[1]/MY};};
CN.lightUp=b=>T.select(b&&{x:b.x,y:b.y,w:b.w,d:b.d,h:b.h,turn:b.turn*RAD},b?mix(col[b.zone],WHITE,.35):null);
CN.count3D=()=>T.layer.drawn;CN.simpler=v=>{T.layer.lite=v;map.triggerRepaint();};// for slow phones: no rooftop details or glow

/* the 3D switch */
const btn=document.getElementById('b3d'),KM=(a,b)=>['match',['get','k'],['exwy','bridge','major'],a,b],FLAT=map.getPaintProperty('street-glow','line-opacity');let on=false;
function set(v,move,keep=true){on=v;btn.setAttribute('aria-pressed',String(v));T.show(v);
  ['marks','marks-big'].forEach(l=>map.setPaintProperty(l,'icon-opacity',v?['interpolate',['linear'],['zoom'],13.4,1,14,0]:1));// up close the model itself is the sign
  if(!v)CN.lightUp(null);
  // with buildings up, light belongs in the streets between them
  if(map.getLayer('street-glow'))map.setPaintProperty('street-glow','line-opacity',v?['interpolate',['linear'],['zoom'],9,KM(.16,.06),12,KM(.2,.1),14,KM(.34,.2),17,KM(.26,.18)]:FLAT);
  map.setMaxPitch(v?65:0.01);if(move)map.easeTo({pitch:v&&map.getZoom()>10.9?52:0,bearing:CN.BEARING,duration:700});if(keep)try{localStorage.setItem('cn-3d',v?'1':'0');}catch(_){}
  map.dragRotate[v?'enable':'disable']();map.touchPitch[v?'enable':'disable']();map.touchZoomRotate[v?'enableRotation':'disableRotation']();}
btn.hidden=false;btn.onclick=()=>set(!on,true);
let want=true;try{want=localStorage.getItem('cn-3d')!=='0';}catch(_){}
set(want,want);
CN.set3D=set;CN.is3D=()=>on;
// the whole city reads better flat; tilt comes back when you zoom in
let auto=false;map.on('zoomend',e=>{if(!on||auto)return;const z=map.getZoom(),p=map.getPitch();if((z<10.9&&p>5)||(z>=11.4&&p<5)){auto=true;map.easeTo({pitch:z<10.9?0:52,duration:500});map.once('moveend',()=>auto=false);}});
const needle=document.getElementById('needle'),compass=needle.closest('.compass');
map.on('rotate',()=>{needle.style.transform=`rotate(${-map.getBearing()}deg)`;});
compass.style.cursor='pointer';compass.setAttribute('role','button');compass.setAttribute('aria-label','Turn the map back');compass.onclick=()=>map.easeTo({bearing:CN.BEARING,duration:500});
};
