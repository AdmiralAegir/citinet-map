/* The list behind every building: where it stands, how big it is, which ones have a name. No drawing here.
   atlas.js draws the flat map from it, city3d.js the 3D city, and both use it to find out what you tapped. */
window.CITINET_BOXES=function(CN){
"use strict";
if(CN.boxes)return CN.boxes;
const {D}=CN,B=window.CITINET_BUILDINGS,MY=111320,MX=MY*Math.cos(B.o[1]*Math.PI/180),RAD=Math.PI/180;
const BOX=[],M=[];// BOX: x, y, width, depth, turn, height, zone, 'mega', name id. M: kind, group, lowest point
// buildings.js holds one long text: 5 bits per letter, see tools/zone-shapes.mjs
{const t=B.b;let p=0,x=0,y=0;const num=()=>{let v=0,m=1,c;do{c=t.charCodeAt(p++)-48;v+=(c&31)*m;m*=32;}while(c&32);return v%2?-(v+1)/2:v/2;};
  for(let i=0;i<B.n;i++){x+=num();y+=num();const w=num()/2,d=num()/2,a=num()/10,h=num(),z=B.zones[num()],k=num(),g=num(),lo=num();BOX.push([x,y,w,d,a,h,z]);M.push([k,g,lo]);}}
// the megabuildings: how much ground each shape takes, and how high the Grid's own shapes really get
const SIZE={farm:[84,84],hive:[96,84],works:[116,72],twin:[116,72],arch:[116,62],sign:[116,48],rack:[116,68],icehouse:[112,80],shiphall:[108,150],court:[156,156],terraces:[168,76],cluster:[148,170],longhouses:[134,116]},OWN={court:122,terraces:104,cluster:172,longhouses:104};
const grow=(k,h)=>Math.min(1.7,Math.max(1,h/OWN[k])),mega=(B.mega||[]).map(([k,z,x,y,t,h])=>{const [w,d]=SIZE[k]||[116,112],q=[x,y,w,d,t,OWN[k]?OWN[k]*grow(k,h):h,z,'mega'];BOX.push(q);return q;});
// hand-made structures (structures.js) take the place of what stood there
const PLACED=window.PLACED||[];if(window.KITHIT)BOX.forEach(q=>{if(!q[7]&&window.KITHIT(q[0],q[1]))q[5]=0;});
const XY=p=>[(p.lon-B.o[0])*MX,(p.lat-B.o[1])*MY],NAMED=new Map();
(D.landmarks||[]).forEach(l=>{if(!l.own)return;const p=PLACED.find(q=>q.id===l.id);if(p){NAMED.set(l.id,p);return;}const [X,Y]=XY(l);let b=null,e=120;mega.forEach(q=>{const s=Math.hypot(q[0]-X,q[1]-Y);if(s<e){e=s;b=q;}});if(b){b[8]=l.id;NAMED.set(l.id,{x:b[0],y:b[1],w:b[2],d:b[3],turn:b[4],h:b[5]});}});
// models of places and landmarks: [x, y, w, d, turn, low, high, id]
const SOLID=[];PLACED.forEach(q=>SOLID.push([q.x,q.y,q.w,q.d,q.turn,0,q.h,q.id]));
[...D.places,...(D.landmarks||[])].forEach(p=>{const s=B.landmarks[p.id];if(!s)return;const [X,Y]=XY(p);s.forEach(q=>{const [dx,dy,w,d,t,lo,hi]=q[0]==='o'?[q[1],q[2],q[3]*2,q[3]*2,0,q[5],q[6]]:q;if(hi-lo>6||w*d>400)SOLID.push([X+dx,Y+dy,w,d,t,lo,hi,p.id]);});});
const byId=new Map([...D.places,...(D.landmarks||[])].map(p=>[p.id,p]));
/* the box a selection frame goes round, for a place, a landmark or a named building */
CN.boxOf=id=>{const n=NAMED.get(id);if(n)return {...n};const p=byId.get(id);if(!p)return null;const [X,Y]=XY(p);let a=null,h=14;SOLID.forEach(q=>{if(q[7]!==id)return;const v=q[2]*q[3]*(q[6]-q[5]);h=Math.max(h,q[6]);if(!a||v>a.v)a={x:q[0],y:q[1],w:q[2],d:q[3],turn:q[4],v};});a=a||{x:X,y:Y,w:24,d:24,turn:-29};return {x:a.x,y:a.y,w:a.w,d:a.d,turn:a.turn,h};};
CN.building=i=>{const q=BOX[i];return q&&{id:q[8],x:q[0],y:q[1],w:q[2],d:q[3],turn:q[4],h:q[5],zone:q[6],mega:q[7]==='mega',lon:B.o[0]+q[0]/MX,lat:B.o[1]+q[1]/MY};};
/* what stands here on the flat map? The smallest thing under your finger */
CN.pickFlat=(lon,lat)=>{const X=(lon-B.o[0])*MX,Y=(lat-B.o[1])*MY,on=q=>{const t=q[4]*RAD,dx=X-q[0],dy=Y-q[1];return Math.abs(dx*Math.cos(t)+dy*Math.sin(t))<=q[2]/2&&Math.abs(-dx*Math.sin(t)+dy*Math.cos(t))<=q[3]/2;};let best=1e9,out=null;
  SOLID.forEach(q=>{if(q[2]*q[3]<best&&on(q)){best=q[2]*q[3];out={id:q[7]};}});if(out)return out;BOX.forEach((q,i)=>{if(q[5]&&q[2]*q[3]<best&&on(q)){best=q[2]*q[3];out=q[8]?{id:q[8]}:{b:i};}});return out;};
CN.origin=B.o;CN.metres=(lon,lat)=>[(lon-B.o[0])*MX,(lat-B.o[1])*MY];
return CN.boxes={BOX,M,SOLID,MX,MY,OWN,grow};
};
