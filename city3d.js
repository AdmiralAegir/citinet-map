/* What the 3D city is made of: each zone's building styles and the landmarks. ground3d.js adds the streets; render3d.js draws it.
   Loaded after the map itself, so a slow phone still gets the flat map first. */
window.CITINET_3D=function(CN){
"use strict";
const {map,D,places}=CN,B=window.CITINET_BUILDINGS;if(!B)return;
const T=window.CITINET_RENDER(map,B.o),{hex,MX,MY}=T,RAD=Math.PI/180;
const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t),near=(c,r,s=9)=>{const k=(r()-.5)*s*2;return c.map(v=>Math.max(0,Math.min(255,v+k+(r()-.5)*s*.5)));};// lighter or darker, but the same hue
const col={};Object.keys(D.districts).forEach(id=>col[id]=hex(D.districts[id].color));
function dice(a){let s=a|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ---------- one palette for the whole city: dark walls, and the zone shows in its light ----------
   wall: what its buildings are made of · light: the zone's own colour first, then its partners. What stands where is decided in tools/build-buildings.mjs */
const ZONE={
  crownspine:{grow:2,wall:[[34,46,64],[42,54,72],[26,34,50]],light:['#4fd1e8','#b9ecff','#ff5fae']},
  ledger:    {wall:[[62,60,60],[50,52,58],[74,70,66]],light:['#efe3c2','#ffcf7a','#8fd8ff']},
  neonward:  {grow:3,blade:.3,awning:.45,wall:[[56,40,50],[44,36,50],[66,48,46]],light:['#ff4fa3','#49e0ff','#ffb03a']},
  velvet:    {blade:.05,awning:.12,wall:[[60,46,58],[48,40,60],[70,54,56]],light:['#9b6dff','#ffb867','#ff7ac8']},
  northwall: {grow:2,awning:.1,wall:[[72,48,38],[58,44,40],[80,58,44]],light:['#ff8a4c','#ffd28a','#6fe0d0']},
  scrapwick: {wall:[[50,56,46],[62,56,46],[44,50,50]],light:['#a6d65a','#ffa040','#e9ffb0']},
  harborline:{wall:[[40,50,72],[50,60,78],[60,54,54]],light:['#5b8cff','#ffb450','#d8e6ff']},
  grid:      {grow:2,awning:.12,wall:[[50,46,42],[42,43,50],[58,50,42]],light:['#ffc85a','#ff7a5a','#7fd8ff']},
  verge:     {wall:[[38,50,50],[50,52,50],[34,42,48]],light:['#3fd6b6','#ffc873','#bff5e6']}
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
function blade(b,r,w,d,z0,z1,L,lod=2){const u=(r()<.5?-1:1)*(w/2-1.5),c=L[r()<.6?0:1+(r()*2|0)];b.box(u,-d/2-.7,.7,1.3,z0,z1,STEEL,NEON,{lod,lit:c,power:.95});b.halo(u,-d/2-2,(z0+z1)/2,(z1-z0)*.7+4,c,.26);b.pool(u,-d/2-7,20,c,.32);}

/* ---------- kinds of building ---------- */
const TANK=[86,62,46];
/* what people put on a roof, one thing per house along the wall */
function tops(b,r,w,d,z,L,W,lot,rich){for(let u=-w/2+lot/2;u<w/2;u+=lot){const q=r(),v=(r()-.5)*(d-7),o={lod:2};if(q<.2*rich){for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]])b.box(u+i*1.5,v+j*1.5,.5,.5,z,z+4,STEEL,'flat',o);b.drum(u,v,2.3,z+4,z+8,TANK,'flat',o);b.drum(u,v,2.5,z+8,z+10,[52,42,38],'flat',{...o,tx:.05,ty:.05});}
    else if(q<.45*rich)b.box(u,v,3.4,4.2,z,z+3,mix(W,STEEL,.35),'flat',o);else if(q<.62*rich)b.box(u,0,lot*.72,d*.6,z,z+.9,GREEN,'green',o);else if(q<.76*rich)for(const j of [-1,1])b.box(u,j*d*.18,lot*.6,2.6,z+.5,z+1.7,[26,40,78],'flat',{...o,ty:.3});else if(q<.84*rich)b.box(u,v,.4,.4,z,z+8+r()*7,STEEL,'flat',o);}}
// trees and sheds in the yards behind a street wall
function yard(b,r,w,d,n){for(let u=-w/2+6;u<w/2-4;u+=n){const q=r(),v=d/2+5+r()*7;if(q<.55){const s=.6+r()*.6;b.box(u,v,.6,.6,0,2.6*s,[52,42,36],'flat',{lod:2});b.drum(u,v,2.8*s,2.2*s,7*s,[30+r()*12,62+r()*14,48],'green',{lod:2,tx:.3,ty:.3});}else if(q<.72)b.box(u,v,3+r()*3,3,0,2.4+r(),[52,54,62],'flat',{lod:4});}}
const KIND={
  // a street wall: houses side by side, built as one mass. The shader gives every house its own tone, windows and shop front
  wall(b,r,w,d,h,Z,W,L,lo,g){b.box(0,0,w,d,0,h,W,'wall',{lit:L[0],seed:r()*255,lod:1});const add=w>26&&(g*5+(w|0))%7<(Z.grow||1);let top=h;
    if(add){// a newer layer on top of the old street: set back, with a line of light where the two meet
      const k=h+(2+(g%3))*3.4,q=w-3-(g%4)*3;b.box(0,1.2,q,d-4.5,h,k,mix(W,STEEL,.45),'office',{lit:L[1],seed:r()*255,lod:3});b.box(0,1.2,q+.6,d-3.9,h,h+.7,W,NEON,{lit:L[0],lod:2,power:.7});top=k;}
    tops(b,r,w-(add?6:2),d-(add?6:2),top,L,W,9,1);if(d<30)yard(b,r,w,d,17);if(r()<(Z.blade||.06))blade(b,r,w,d,5,Math.min(h*.9,20),L);if(r()<.4)b.pool((r()-.5)*w*.6,-d/2-6,19,L[r()*3|0],.26);
    if(Z.awning)for(let u=-w/2+4.5;u<w/2-3;u+=9)if(r()<Z.awning)b.box(u,-d/2-.9,7,1.8,3.6,4.3,STEEL,NEON,{lit:L[r()*3|0],lod:2,power:.6,ty:.4});},
  rows(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h,W,'rows',{lit:L[0],seed:r()*255,lod:1});tops(b,r,w-2,d-2,h,L,W,7.5,.7);yard(b,r,w,d,13);b.box(0,-d/2-.35,w,.7,h-1.1,h-.3,mix(W,WHITE,.2),'flat',{lod:2});for(let u=-w/2+3.7;u<w/2-2;u+=7.5)if(r()<.8)b.box(u+1.6,-d/2-1.1,1.7,2.2,0,1.5,mix(W,WHITE,.14),'flat',{lod:4,ty:.6});if(r()<.35)b.pool((r()-.5)*w*.7,-d/2-6,15,L[r()<.6?1:0],.2);},
  houses(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h,W,'houses',{lit:L[1],seed:r()*255,lod:1});for(let u=-w/2+4.5;u<w/2-4;u+=13)if(r()<.7)b.box(u,0,8.4,d*.98,h,h+2.6,mix(near(W,r,16),[20,22,26],.4),'flat',{lod:2,ty:.06});},
  carpet(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h,mix(W,[16,20,28],.35),d>30?'rows':'houses',{lit:L[1],seed:r()*255,lod:1});},
  podium(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h,mix(W,[16,22,32],.25),'wall',{lit:L[0],seed:r()*255,lod:1});b.box(0,0,w+.6,d+.6,h-1.6,h-.4,W,NEON,{lit:L[0],lod:3,power:.62});b.box(0,0,w-4,d-4,h,h+.9,GREEN,'green',{lod:2});for(let u=-w/2+8;u<w/2-5;u+=16)for(const v of [-1,1])if(r()<.6)b.drum(u,v*(d/2-6),2.4,h+1,h+6,[40,78,60],'green',{lod:2,tx:.3,ty:.3});if(r()<.6)b.pool(0,-d/2-8,30,L[0],.3);},
  /* the old city with a new one standing over it: a tower on legs above the roofs */
  stilts(b,r,w,d,h,Z,W,L,lo){const X=w*.4,Y=d*.36,K=mix(W,[14,16,26],.45);for(const u of [-1,1])for(const v of [-1,1])b.box(u*X,v*Y,3.6,3.6,0,lo+2,STEEL,'flat');for(const v of [-1,1])b.beam(-X,v*Y,lo*.45,X,v*Y,lo,1.6,STEEL);b.box(0,0,w,d,lo,lo+3,K,'flat');b.box(0,0,w+.8,d+.8,lo+.6,lo+1.8,W,NEON,{lit:L[0],power:.95});b.halo(0,0,lo-3,w*.8,L[0],.42);b.pool(0,-d/2,w,L[0],.4);
    const n=3,q=(h-lo-3)/n;for(let i=0;i<n;i++){const z=lo+3+i*q;b.box((i%2?1:-1)*w*.05,0,w*(.96-i*.13),d*(.96-i*.08),z,z+q-2.4,i%2?mix(W,STEEL,.4):W,i%2?'office':'wall',{lit:L[i%2],seed:r()*255});b.box((i%2?1:-1)*w*.05,0,w*(.9-i*.13),d*(.9-i*.08),z+q-2.4,z+q,K,'flat');}b.box(-w*.2,0,1.2,1.2,h,h+14,STEEL,'flat',{lod:2});b.halo(-w*.2,0,h+14,9,RED,.6);},
  /* a core with homes plugged in, floor by floor around it, in a steady spiral */
  plug(b,r,w,d,h,Z,W,L){const q=Math.min(w,d);b.box(0,0,q*.5,q*.5,0,h,mix(W,[14,16,24],.5),'mono',{lit:L[0],seed:r()*255});const S=[[-1,0],[0,-1],[1,0],[0,1]];let i=0;for(let z=10;z<h-9;z+=10.2,i++)for(const j of [0,2]){const [u,v]=S[(i+j)%4];b.box(u*q*.4,v*q*.4,u?q*.34:q*.62,v?q*.34:q*.62,z,z+9,i%3?W:mix(W,STEEL,.4),'home',{lit:L[i%2],seed:i*7+j,lod:1});if(i%3===0)b.box(u*q*.4,v*q*.4,(u?q*.34:q*.62)+.6,(v?q*.34:q*.62)+.6,z-.5,z+.4,W,NEON,{lit:L[0],power:.7,lod:2});}b.halo(0,0,h,12,RED,.6);},
  /* a city in one building: two stepped hills that lean together over a street of light, gardens on every step */
  arcology(b,r,w,d,h,Z,W,L){const n=8,t=w*.3,s=(w/2-t/2)/(n-.6),K=mix(W,[14,20,30],.3),q=h/n;for(let i=0;i<n;i++){const D=d*(1-i*.055),z=i*q;for(const m of [-1,1]){const u=m*(w/2-t/2-i*s);if(i===n-1&&m>0)continue;const W1=i===n-1?t*1.25:t,U=i===n-1?0:u;b.box(U,0,W1,D,z,z+q-1.2,i%2?K:W,i%3===2?'office':'wall',{lit:L[i%2],seed:i*9+m,lod:1});b.box(U,0,W1+.8,D+.8,z+q-1.2,z+q,W,NEON,{lit:L[0],power:i%2?.4:.6,lod:1});if(i<n-1)b.box(m*(w/2-i*s-s*.42),0,s*.7,D-2,z+q,z+q+1.6,GREEN,'green',{lod:2});}}
    b.box(0,0,w*.36,d*.5,0,5,K,'flat',{lod:1});b.box(0,0,w*.3,2.4,5,5.8,W,NEON,{lit:L[1],lod:1});b.halo(0,0,h*.16,w*.26,L[1],.4);b.pool(0,-d/2-10,w*.5,L[0],.4);b.box(0,0,2,2,h,h*1.14,STEEL,'flat');b.halo(0,0,h*1.14,16,RED,.7);},
  /* estates: tall slabs in step */
  slab(b,r,w,d,h,Z,W,L){const s=d>w?1:0,l=Math.max(w,d);b.box(0,0,w,d,0,h,W,'block',{lit:L[0],seed:r()*255,lod:1});for(const k of [-.28,.28])b.box(s?0:k*l,s?k*l:0,s?w+3:7,s?7:d+3,0,h+5,mix(W,[18,20,28],.5),'mono',{lit:L[0],seed:r()*255,lod:3});if(h>60)b.box(0,0,w+.8,d+.8,h-4,h-2.6,W,NEON,{lit:L[0],lod:3,power:.55});for(let i=0;i<3;i++)b.box(s?0:(i-1)*l*.2,s?(i-1)*l*.2:0,4,4,h,h+3.4,STEEL,'flat',{lod:2});b.pool(0,0,l*.6,L[0],.2);},
  office(b,r,w,d,h,Z,W,L){const p=Math.min(14,h*.2);b.box(0,0,w,d,0,p,mix(W,[14,18,28],.3),'office',{lit:L[0],seed:r()*255,lod:1});b.box(0,0,w*.88,d*.88,p,h,W,'office',{lit:L[r()<.8?0:1],seed:r()*255,lod:1});if(r()<.3)b.box(0,0,w*.9,d*.9,h-3,h-1.6,W,NEON,{lit:L[0],lod:1,power:.75});
    b.box((r()-.5)*w*.2,(r()-.5)*d*.2,w*.4,d*.45,h,h+5+r()*5,mix(W,STEEL,.4),'flat',{lod:2});roof(b,r,w*.8,d*.8,h,L,W,'glass');if(r()<.05)pad(b,0,0,Math.min(w,d)*.3,h+8,L[0]);if(r()<.25)b.pool(0,-d/2-8,26,L[0],.22);},
  terrace(b,r,w,d,h,Z,W,L){let z=0;for(let i=0;i<4;i++){const k=h*[.34,.6,.82,1][i],q=1-i*.19;b.box(0,i*d*.06,w*q,d*q,z,k,near(W,r,8),i?'office':'stone',{lit:L[0],seed:r()*255,lod:1});b.box(0,i*d*.06,w*q-1.2,d*q-1.2,k,k+1.1,GREEN,'green',{lod:2});z=k;}},
  stone(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h*.55,W,'stone',{seed:r()*255,lit:L[0],lod:1});b.box(0,0,w*.74,d*.74,h*.55,h*.86,W,'stone',{seed:r()*255,lit:L[0],lod:1});b.box(0,0,w*.46,d*.46,h*.86,h,mix(W,WHITE,.1),'stone',{seed:r()*255,lit:L[0],lod:1});if(r()<.18)b.box(0,0,w*.46,d*.46,h,h+w*.3,[62,96,88],'float',{lod:1,tx:.05,ty:.05});else roof(b,r,w*.4,d*.4,h,L,W,'glass');},
  shed(b,r,w,d,h,Z,W,L){const n=2+(w/30|0);b.box(0,0,w,d,0,h*.7,W,'works',{lit:L[1],seed:r()*255,lod:1});for(let i=0;i<n;i++)b.box(-w/2+(i+.5)*w/n,0,w/n,d,h*.7,h,near(W,r,14),'works',{lit:L[0],seed:r()*255,lod:1,tx:.12});if(r()<.3)b.drum(w*.3,d*.25,1.6,h*.6,h+9+r()*12,RUST,'flat',{lod:2});if(r()<.22){b.box(0,-d/2-.6,w*.24,1,1,h*.55,STEEL,NEON,{lit:L[1],lod:2,power:.6});b.pool(0,-d/2-9,24,L[1],.34);}},
  works(b,r,w,d,h,Z,W,L){b.box(-w*.2,0,w*.6,d,0,h,W,'works',{lit:L[1],seed:r()*255,lod:1});for(let i=0,n=2+r()*2|0;i<n;i++){const u=w*.2+i*9,k=h*(.8+r()*1.1);b.drum(u,(r()-.5)*d*.4,4,0,k,near(STEEL,r,16),'works',{lod:1,lit:L[0]});b.drum(u,0,4.2,k*.7,k*.74,STEEL,NEON,{lod:2,lit:L[0],power:.6});}b.beam(w*.1,0,h*.8,w*.45,0,h*.8,1.2,RUST,{lod:2});if(r()<.4){const k=h+18+r()*20;b.drum(-w*.35,d*.2,2.2,0,k,RUST,'flat',{lod:1,tx:.7,ty:.7});b.halo(-w*.35,d*.2,k,8,RED,.5);}},
  containers(b,r,w,d,h,Z,W,L){const C=[[84,44,34],[34,58,80],[82,68,36],[42,60,46],[58,62,72]];for(let u=-w/2+7;u<w/2-5;u+=13.5)for(let v=-d/2+3;v<d/2-2;v+=6.2){const n=r()*4.4|0;if(r()<.12)continue;for(let i=0;i<n;i++)b.box(u,v,12.2,2.6*2,i*3,i*3+2.8,near(C[r()*5|0],r,8),'works',{lit:L[1],lod:i<1?1:2});}if(r()<.3){b.box(-w*.3,0,2,2,0,26,STEEL,'flat',{lod:1});b.beam(-w*.45,0,26,w*.4,0,26,2,[150,110,40],{lod:1});b.pool(0,0,34,L[1],.3);b.halo(-w*.3,0,27,12,L[1],.5);}},
  /* towers */
  steps(b,r,w,d,h,Z,W,L){const s=r()*255,n=3+(r()*2|0);let z=0;for(let i=0;i<n;i++){const k=h*(1-(1-(i+1)/n)**1.5),q=1-i*.72/n;b.box(0,0,w*q,d*q,z,k,W,i?'office':'mono',{lit:L[0],seed:s+i,tx:.95,ty:.95});b.box(0,0,w*q+1,d*q+1,k-3,k-1.4,W,NEON,{lit:L[0],power:.8});z=k;}b.box(0,0,3,3,h,h*1.16,STEEL,'flat',{tx:.2,ty:.2});b.halo(0,0,h*1.16,16,RED,.7);b.halo(0,0,h,34,L[0],.2);},
  split(b,r,w,d,h,Z,W,L){for(const [u,k,s] of [[-w*.29,1,'mono'],[w*.29,.84,'office']]){b.box(u,0,w*.4,d*.84,0,h*k,W,s,{lit:L[0],seed:r()*255});b.box(u,0,w*.41,d*.85,h*k-2,h*k,W,NEON,{lit:L[0],power:.7});b.box(u,-d*.42-.6,2,1,h*.06,h*k,W,NEON,{lit:L[1],power:.8});}for(const k of [.28,.55,.72])b.box(0,0,w*.3,d*.5,h*k,h*k+9,mix(W,STEEL,.4),'office',{lit:L[1],seed:r()*255});pad(b,-w*.29,0,Math.min(w*.2,d*.38),h+1,L[0]);},
  crown(b,r,w,d,h,Z,W,L){b.box(0,0,w,d,0,h*.1,W,'office',{lit:L[0],seed:r()*255});b.box(0,0,w*.5,d*.5,h*.1,h*.72,W,'mono',{lit:L[0],seed:r()*255});b.box(0,0,w*.5,d*.5,h*.72,h*.8,mix(W,STEEL,.3),'flat',{tx:1.8,ty:1.8});b.box(0,0,w*.92,d*.92,h*.8,h*.93,W,'office',{lit:L[1],seed:r()*255});b.box(0,0,w*.94,d*.94,h*.8,h*.8+2.4,W,NEON,{lit:L[0]});for(const u of [-1,1])b.box(u*w*.26,0,1.4,d*.5+1,h*.1,h*.72,W,NEON,{lit:L[0],power:.7});b.box(0,0,w*.5,d*.5,h*.93,h,W,'flat',{tx:.5,ty:.5});b.halo(0,0,h*.8,40,L[0],.25);},
  mono(b,r,w,d,h,Z,W,L){const K=mix(W,[12,14,22],.6);b.box(0,0,w,d,0,h,K,'mono',{lit:L[0],seed:r()*255,tx:.72,ty:.8});b.box(0,-d*.45,2.2,d*.12,h*.05,h*.98,K,NEON,{lit:L[0],ty:.2,power:.95});b.box(0,0,w*.5,d*.5,h,h*1.05,K,'flat',{tx:.4,ty:.4});b.box(0,0,w+16,d+12,0,9,K,'office',{lit:L[0],seed:r()*255,tx:.92,ty:.92});b.halo(0,-d*.4,h*.96,24,L[0],.3);},
  drum(b,r,w,d,h,Z,W,L){const R=Math.min(w,d)*.52;b.drum(0,0,R*1.15,0,h*.1,W,'office',{lit:L[0],seed:r()*255});b.drum(0,0,R,h*.1,h*.86,W,'office',{lit:L[0],seed:r()*255,tx:.86,ty:.86});for(const k of [.3,.52,.7])b.drum(0,0,R*(1.1-k*.14),h*k,h*k+1.8,W,NEON,{lit:L[0],power:.45});b.drum(0,0,R*.86,h*.86,h,mix(W,STEEL,.3),'mono',{lit:L[1],tx:.45,ty:.45});if(r()<.14){b.drum(0,0,R*1.25,h*.9,h*.9+2.4,W,NEON,{lit:L[0],hole:.9});b.halo(0,0,h*.9,46,L[0],.22);}},
  frame(b,r,w,d,h,Z,W,L){b.box(0,0,w*.78,d*.78,0,h,W,'office',{lit:L[0],seed:r()*255});const X=w*.45,Y=d*.45;for(const u of [-1,1])for(const v of [-1,1])b.box(u*X,v*Y,4,4,0,h+7,STEEL,'flat');const n=Math.max(2,Math.round(h/60));for(let i=0;i<n;i++){const a=h*i/n,e=h*(i+1)/n;for(const v of [-1,1]){b.beam(-X,v*Y,i%2?e:a,X,v*Y,i%2?a:e,2,STEEL);b.beam(-X,v*Y,e,X,v*Y,e,2,W,{style:NEON,lit:L[0],power:.7});}for(const u of [-1,1])b.beam(u*X,-Y,i%2?a:e,u*X,Y,i%2?e:a,2,STEEL);}b.box(0,0,w*.5,d*.5,h,h+12,mix(W,STEEL,.4),'flat');if(r()<.5)pad(b,0,0,Math.min(w,d)*.3,h+12,L[0]);},
  stacks(b,r,w,d,h,Z,W,L){b.box(0,0,Math.min(w,70),d,0,h*.26,W,'works',{lit:L[1],seed:r()*255});for(let i=0,n=2+r()*2|0;i<n;i++){const u=-14+i*14,k=h*(1-i*.16);b.drum(u,0,5,0,k,near(RUST,r,14),'flat',{tx:.62,ty:.62});b.drum(u,0,4,k*.86,k*.9,W,NEON,{lit:RED,power:.8});b.halo(u,0,k,14,RED,.6);}}
};
const BOX=[];// every ordinary building, for tapping: x, y, width, depth, turn, height, zone
// buildings.js holds one long text: 5 bits per letter, see tools/build-buildings.mjs
const M=[],HERE=new Map();// every mass with its kind; and which ones stand in which square kilometre
{const t=B.b;let p=0,x=0,y=0;const num=()=>{let v=0,m=1,c;do{c=t.charCodeAt(p++)-48;v+=(c&31)*m;m*=32;}while(c&32);return v%2?-(v+1)/2:v/2;};
  for(let i=0;i<B.n;i++){x+=num();y+=num();const w=num()/2,d=num()/2,a=num()/10,h=num(),z=B.zones[num()],k=num(),g=num(),lo=num();BOX.push([x,y,w,d,a,h,z]);M.push([k,g,lo]);const q=T.keyOf(x,y),l=HERE.get(q);l?l.push(i):HERE.set(q,[i]);}}
// a whole block shares its walls and its light, so a street reads as one place
const raise=i=>{const [x,y,w,d,t,h,z]=BOX[i],[k,g,lo]=M[i],Z=ZONE[z],r=dice(x*7919+y*104729+h),q=dice(g*271+z.length);const W=near(near(Z.wall[g*7%3],q,9),r,3),n=g%9;KIND[B.kinds[k]](board(x,y,t),r,w,d,h,Z,W,n<6?Z.light:n<8?[Z.light[1],Z.light[0],Z.light[2]]:[Z.light[2],Z.light[0],Z.light[1]],lo,g);};
for(let i=0;i<M.length;i++)raise(i);
CN.details=k=>(HERE.get(k)||[]).forEach(raise);

/* ---------- megabuildings: the big shapes you steer by ---------- */
const MEGA={
  block(b,r,h,Z,W,L){const dk=mix(W,[14,16,24],.4);for(const u of [-50,50])for(const v of [-50,50]){b.box(u,v,20,20,0,h*1.04,dk,'mono',{lit:L[0],seed:r()*255});b.box(u,v,21,21,h*1.04-3,h*1.04,W,NEON,{lit:L[0]});b.halo(u,v,h*1.04,14,RED,.5);}
    [[0,-50,84,15,1],[0,50,84,15,.88],[-50,0,15,84,.95],[50,0,15,84,.76]].forEach(([u,v,w,d,k])=>{b.box(u,v,w,d,h*.13,h*k,W,'block',{lit:L[0],seed:r()*255});for(const q of [.13,.4,.67])b.box(u,v,w+2,d+2,h*q,h*q+2.4,W,NEON,{lit:L[q>.3?1:0],power:.7});b.box(u,v,w*.8,d*.6,h*k,h*k+5,dk,'home',{lit:L[1],seed:r()*255});});
    for(let i=0;i<14;i++){const s=r()*4|0,u=(r()-.5)*70,k=h*(.18+r()*.6),q=[[u,-59],[u,59],[-59,u],[59,u]][s];b.box(q[0],q[1],s<2?12:5,s<2?5:12,k,k+7,near(W,r,24),'home',{lit:L[r()*3|0],seed:r()*255});}
    b.box(0,0,92,92,h*.1,h*.13,dk,'flat');b.box(0,0,60,60,h*.13,h*.13+1,GREEN,'green');for(const k of [.34,.58])b.box(0,0,86,7,h*k,h*k+5,dk,'office',{lit:L[0]});},
  twin(b,r,h,Z,W,L){b.box(0,0,122,74,0,h*.07,W,'office',{lit:L[0],seed:9});b.box(0,0,110,64,h*.07,h*.1,GREEN,'green');for(const [u,k] of [[-34,1],[34,.86]]){b.box(u,0,42,54,h*.07,h*k*.62,W,'office',{lit:L[0],seed:r()*255,tx:.92,ty:.9});b.box(u*.94,0,34,44,h*k*.62,h*k,W,'mono',{lit:L[0],seed:r()*255,tx:.6,ty:.7});b.box(u,0,41,51,h*k*.62-3,h*k*.62,W,NEON,{lit:L[0]});b.box(u*.94,-21,3,3,h*k*.62,h*k,W,NEON,{lit:L[0],power:.9});b.box(u*.94,0,2.4,2.4,h*k,h*k*1.12,STEEL,'flat');b.halo(u*.94,0,h*k*1.12,18,RED,.7);}
    for(const k of [.24,.42,.54]){b.box(0,0,34,22,h*k,h*k+12,mix(W,STEEL,.3),'office',{lit:L[1],seed:r()*255});b.box(0,0,34,20,h*k+12,h*k+13,GREEN,'green');}b.halo(0,0,h*.62,70,L[0],.2);},
  sign(b,r,h,Z,W,L){b.box(0,0,64,50,0,h*.18,W,'home',{lit:L[0],seed:r()*255});b.box(0,0,46,36,h*.18,h,mix(W,[14,14,24],.5),'mono',{lit:L[0],seed:r()*255});for(const u of [-1,1])for(const v of [-1,1])b.box(u*24,v*19,3,3,h*.18,h+12,STEEL,'flat');for(let i=0;i<5;i++)for(const v of [-1,1])b.box(-14+i*7,v*18.6,1.3,1.3,h*(.24+r()*.3),h*(.7+r()*.28),W,NEON,{lit:L[i%2],power:.95});for(let i=0;i<3;i++)for(const u of [-1,1])b.box(u*23.6,-9+i*9,1.3,1.3,h*(.24+r()*.3),h*(.7+r()*.28),W,NEON,{lit:L[(i+1)%3],power:.95});b.drum(0,0,31,h+3,h+6,W,NEON,{lit:L[0],hole:.9});b.halo(0,-24,h*.6,h*.45,L[0],.36);b.halo(26,0,h*.65,h*.36,L[1],.3);b.pool(0,-34,90,L[0],.55);b.pool(38,0,60,L[1],.4);},
  works(b,r,h,Z,W,L){b.box(0,0,122,72,0,22,W,'works',{lit:L[1],seed:4});for(let i=0;i<5;i++)b.box(-49+i*24.4,0,24.4,72,22,31,near(W,r,10),'works',{lit:L[0],tx:.1,seed:i});[-42,-18,6].forEach((u,j)=>{const k=h*(1-j*.13);b.drum(u,18,8,22,k,near(RUST,r,12),'works',{tx:.62,ty:.62,lit:L[1]});b.drum(u,18,5.6,k*.88,k*.9,W,NEON,{lit:RED});b.halo(u,18,k,20,RED,.6);});for(const v of [-34,34]){for(const u of [40,50])b.box(u,v,3,3,0,h*.7,[150,110,40],'flat');for(let q=0;q<4;q++)b.beam(40,v,h*.7*q/4,50,v,h*.7*(q+1)/4,1.4,[150,110,40]);}b.box(45,0,9,100,h*.7,h*.7+6,[150,110,40],'flat');b.box(45,0,9.5,100.5,h*.7+2,h*.7+3,W,NEON,{lit:L[1],power:.7});b.pool(45,-40,70,L[1],.45);b.pool(-20,-44,60,L[0],.35);}
};
(B.mega||[]).forEach(([k,z,x,y,t,h],i)=>{const r=dice(i*991+x);MEGA[k](board(x,y,t),r,h,ZONE[z],near(ZONE[z].wall[i%3],r,5),ZONE[z].light);BOX.push([x,y,116,k==='works'||k==='twin'?72:k==='sign'?48:116,t,h,z,'mega']);});
(B.bridges||[]).forEach(([z,x,y,l,t,h])=>{const b=board(x,y,t),Z=ZONE[z];b.box(0,0,l,10,h,h+9,mix(Z.wall[0],STEEL,.4),'office',{lit:Z.light[0],seed:l});b.box(0,0,l,10.8,h-1,h,Z.wall[0],NEON,{lit:Z.light[0],power:.7});});

/* ---------- landmarks and listed places: hand-made models (tools/landmark-models.mjs and build-buildings.mjs) in the same materials ---------- */
const SOLID=[];
[...places,...(D.landmarks||[]).map(l=>({...l,mark:1}))].forEach(p=>{const s=B.landmarks[p.id];if(!s)return;const X=(p.lon-B.o[0])*MX,Y=(p.lat-B.o[1])*MY,Z=ZONE[p.district],L=Z.light,old=p.built==='old',home=['northwall','grid','neonward'].includes(p.district);let big=null,n=p.id.length*17;
  s.forEach(q=>{const o=q[0]==='o',[dx,dy,w,d,t,lo,hi,k]=o?[q[1],q[2],q[3]*2,q[3]*2,0,q[5],q[6],q[7]]:q,ex=o?{hole:q[3]?q[4]/q[3]:0,tx:q[8]??1,ty:q[8]??1,round:1}:{tx:q[8]??1,ty:q[9]??1,shear:q[10]||0};n+=7;
    const thin=Math.min(w,d)<9||hi-lo<9;let c,style='flat',lit=L[0],power=1,seed=n;
    if(k==='b'){c=Z.wall[0];style=thin?'flat':p.mark&&!old&&home?'block':home?'home':['scrapwick','harborline'].includes(p.district)?'works':'office';}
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
  const top=Math.max(...s.map(q=>q[6]));if(top>150)T.glow(1,X,Y,top,20,old?[255,214,150]:RED,.55,1);
  if(!/bridge|verrazzano/.test(p.id))T.glow(0,X,Y,.6,Math.max(34,Math.max(big.w,big.d)*1.15),old?[255,190,110]:p.fc?hex(p.fc):L[0],p.mark?.42:.6,1);});
(B.runs||[]).forEach(r=>{const Z=ZONE[r.d],wall=r.id==='wall-line';r.s.forEach(([x1,y1,x2,y2],i)=>{const l=Math.hypot(x2-x1,y2-y1);if(l<2)return;const b=board((x1+x2)/2,(y1+y2)/2,Math.atan2(y2-y1,x2-x1)/RAD),o={lod:1};
  if(wall){b.box(0,0,l+4,9,0,r.top,[86,80,74],'flat',{...o,ty:.55});b.box(0,0,l+2,5.4,r.top,r.top+1.4,Z.wall[0],NEON,{...o,lit:Z.light[0],power:.6});for(let u=-l/2+14;u<l/2;u+=42){b.box(u,0,5,13,0,r.top*.86,[72,66,62],'flat',{...o,ty:.6});}if(i%3===0)b.halo(0,0,r.top+4,16,Z.light[1],.5);}
  else{b.box(0,0,l+9,r.w,r.base,r.top,[62,64,62],'flat',o);for(const v of [-1,1])b.box(0,v*r.w/2,l+5,.9,r.top,r.top+1.4,Z.wall[0],NEON,{...o,lit:Z.light[0],power:.65});for(let u=-l/2+10;u<l/2;u+=38)b.box(u,0,4,r.w*.6,0,r.base,[52,54,52],'flat',{lod:2});if(i%4===0)b.box(0,0,Math.min(l,22),r.w*.7,r.top,r.top+1.6,GREEN,'green',{lod:2});}});});

/* ---------- on the map ---------- */
const under=map.getLayer('stn-label')?'stn-label':'water-label';
// labels painted on the ground go under the buildings, routes and signs stay on top
['water-label','park-label','st-label','st-label-minor','ferry-label'].forEach(l=>map.getLayer(l)&&map.moveLayer(l,'hood'));
T.start('hood',map.getLayer('ferry')?'ferry':'hood');
['route-case','route-glow','route-line','route-dash'].forEach(l=>map.getLayer(l)&&map.moveLayer(l,'hood'));
T.layer.still=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* what stands under this point of the screen? A landmark or place gives {id}, an ordinary building gives {b} */
CN.pick3D=pt=>{if(!on||map.getZoom()<12.9)return null;const r=T.ray(pt);if(!r)return null;let best=2,out=null;
  SOLID.forEach(s=>{const t=T.hit(r,s[0],s[1],s[2],s[3],s[4],s[5],s[6]);if(t!==null&&t<best){best=t;out={id:s[7]};}});
  BOX.forEach((q,i)=>{const t=T.hit(r,q[0],q[1],q[2],q[3],q[4]*RAD,0,q[5]);if(t!==null&&t<best){best=t;out={b:i};}});return out;};
CN.building=i=>{const q=BOX[i];return q&&{x:q[0],y:q[1],w:q[2],d:q[3],turn:q[4],h:q[5],zone:q[6],mega:q[7]==='mega',lon:B.o[0]+q[0]/MX,lat:B.o[1]+q[1]/MY};};
CN.lightUp=b=>T.select(b&&{x:b.x,y:b.y,w:b.w,d:b.d,h:b.h,turn:b.turn*RAD},b?mix(col[b.zone],WHITE,.35):null);
CN.T3=T;T.layer.phone=CN.phone;CN.origin=B.o;CN.count3D=()=>T.layer.drawn;

/* the 3D switch */
const btn=document.getElementById('b3d'),KEEP=['st-minor','st-major','st-exwy','st-flow','street-glow','sub','dist-pat'].filter(l=>map.getLayer(l)).map(l=>{const p=l==='dist-pat'?'fill-opacity':'line-opacity';return [l,p,map.getPaintProperty(l,p)];});
// same opacity as before up to zoom 13.1, then down to (almost) nothing at 13.7
const fade=(val,l)=>{const end=l==='sub'?.62:0,out=[];let last=null;for(let i=3;i<val.length;i+=2){if(val[i]<13.1){out.push(val[i],val[i+1]);last=val[i+1];}}return ['interpolate',['linear'],['zoom'],...out,13.1,last,13.7,end];};
let on=false,streets=false,laid=false;
function set(v,move,keep=true){on=v;btn.setAttribute('aria-pressed',String(v));T.show(v);
  ['marks','marks-big'].forEach(l=>map.setPaintProperty(l,'icon-opacity',v?['interpolate',['linear'],['zoom'],13.4,1,14,0]:1));// up close the model itself is the sign
  if(!v)CN.lightUp(null);
  // the drawn street lines hand over to the 3D streets as you zoom in
  KEEP.forEach(([l,prop,val])=>map.setPaintProperty(l,prop,v&&streets?fade(val,l):val));
  map.setMaxPitch(v?65:0.01);if(move)map.easeTo({pitch:v&&map.getZoom()>10.9?52:0,bearing:CN.BEARING,duration:700});if(keep)try{localStorage.setItem('cn-3d',v?'1':'0');}catch(_){}
  map.dragRotate[v?'enable':'disable']();map.touchPitch[v?'enable':'disable']();map.touchZoomRotate[v?'enableRotation':'disableRotation']();}
btn.hidden=false;btn.onclick=()=>set(!on,true);
/* stage 0: buildings, 1: also the streets, 2: also everything small. See pace() in index.html */
CN.most=CN.light>1?0:CN.light?1:2;CN.stage=0;CN.setStage=n=>{const was=streets;CN.stage=n;T.layer.bare=n<1;T.layer.lite=n<2;streets=n>0&&laid;if(was!==streets)set(on,false,false);try{n?localStorage.setItem('cn-stage',n):localStorage.removeItem('cn-stage');}catch(_){}CN.around&&CN.around();map.triggerRepaint();};
let want=true;try{want=localStorage.getItem('cn-3d')!=='0';}catch(_){}
if(CN.light>4)want=false;T.layer.few=CN.light>3;
CN.setStage(CN.phone?0:CN.most);set(want,want,CN.light<5);
btn.addEventListener('click',()=>{try{if(on&&CN.light>4)localStorage.setItem('cn-less',4);}catch(_){}});// asked for the buildings back: start with them next time too
if(CN.light){const c=document.getElementById('modechip');if(c){c.textContent=['','FEWER DETAILS AFTER A CRASH','BUILDINGS ONLY AFTER A CRASH','BUILDINGS ONLY AFTER A CRASH','LARGE BUILDINGS ONLY AFTER A CRASH','FLAT MAP AFTER A CRASH · 3D IS UNDER LAYERS'][CN.light];c.classList.add('on');setTimeout(()=>c.classList.remove('on'),6000);}}
CN.set3D=set;CN.is3D=()=>on;
// the buildings stand; now lay the streets, squares and waterfront between them, in the background
if(window.CITINET_GROUND){CN.laying=true;CN.streets3D=new Promise(ok=>setTimeout(ok,250)).then(()=>window.CITINET_GROUND(CN,T,{ZONE,board,near,mix,dice,BOX,STEEL,RUST,GREEN,RED})).then(n=>{laid=true;CN.setStage(CN.stage);return n;}).catch(e=>console.warn('CitiNet: streets off',e)).finally(()=>{CN.laying=false;});}
// the whole city reads better flat; tilt comes back when you zoom in
let auto=false;map.on('zoomend',e=>{if(!on||auto)return;const z=map.getZoom(),p=map.getPitch();if((z<10.9&&p>5)||(z>=11.4&&p<5)){auto=true;map.easeTo({pitch:z<10.9?0:52,duration:500});map.once('moveend',()=>auto=false);}});
const needle=document.getElementById('needle'),compass=needle.closest('.compass');
map.on('rotate',()=>{needle.style.transform=`rotate(${-map.getBearing()}deg)`;});
compass.style.cursor='pointer';compass.setAttribute('role','button');compass.setAttribute('aria-label','Turn the map back');compass.onclick=()=>map.easeTo({bearing:CN.BEARING,duration:500});
};
