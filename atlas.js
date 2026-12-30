/* The city from above, drawn on your own device: every building as a small dark shape, the taller the lighter, with warm light where the streets are busy.
   It is the whole-city view, the flat map on a phone, and the yards between the buildings in 3D. Nothing to download: the squares are drawn when you look at them. */
window.CITINET_ATLAS=function(CN){
"use strict";
const {map,D}=CN,{BOX,SOLID,MX,MY}=window.CITINET_BOXES(CN),O=CN.origin,PX=devicePixelRatio>1.4?768:512,RAD=Math.PI/180;
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),ZC={};Object.entries(D.districts).forEach(([k,d])=>ZC[k]=hex(d.color));
const fr=v=>v-Math.floor(v),rnd=n=>fr(Math.sin(n*127.1)*43758.5);
// busy streets: the same slow pattern as in night.js, so the warm spots are in the same place in 3D
const hot=(px,py)=>{const X=px/310,Y=py/310,i=Math.floor(X),j=Math.floor(Y);let u=X-i,v=Y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const n=(a,b)=>fr(Math.sin(a*127.1+b*311.7)*43758.5),q=(n(i,j)*(1-u)+n(i+1,j)*u)*(1-v)+(n(i,j+1)*(1-u)+n(i+1,j+1)*u)*v,t=Math.max(0,Math.min(1,(q-.56)/.24));return t*t*(3-2*t);};
// every shape once, low ones first, sorted into squares of a kilometre
const ALL=[];BOX.forEach((q,i)=>{if(q[5])ALL.push({x:q[0],y:q[1],w:q[2],d:q[3],c:Math.cos(q[4]*RAD),s:Math.sin(q[4]*RAD),h:q[5],z:q[6],r:rnd(i),big:q[7]==='mega'});});
{const zone={};[...D.places,...(D.landmarks||[])].forEach(p=>zone[p.id]=p.district);SOLID.forEach((q,i)=>ALL.push({x:q[0],y:q[1],w:q[2],d:q[3],c:Math.cos(q[4]*RAD),s:Math.sin(q[4]*RAD),h:q[6],z:zone[q[7]]||'grid',r:rnd(i+.5),big:true}));}
ALL.sort((a,b)=>a.h-b.h);const K=1000,CELL=new Map(),key=(i,j)=>(j+500)*1000+i+500;ALL.forEach((b,i)=>{b.hot=hot(b.x,b.y);const k=key(Math.floor(b.x/K),Math.floor(b.y/K)),l=CELL.get(k);l?l.push(i):CELL.set(k,[i]);});
// which patches of 74 metres have a building in or next to them; the rest is open ground
const G=74,BUILT=new Set();ALL.forEach(b=>{const i=Math.floor(b.x/G),j=Math.floor(b.y/G);for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)BUILT.add((j+c+5000)*1e4+i+a+5000);});
const merc=lat=>.5-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))/(2*Math.PI),unmerc=y=>(2*Math.atan(Math.exp((.5-y)*2*Math.PI))-Math.PI/2)*180/Math.PI;
const GLOW=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,178,104,1)');g.addColorStop(.35,'rgba(255,160,90,.34)');g.addColorStop(1,'rgba(255,150,80,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c;})();
// the land and the parks as one shape each, in metres, y down
const shape=fc=>{const p=new Path2D();fc.features.forEach(f=>(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).forEach(g=>g.forEach(r=>{r.forEach((c,i)=>p[i?'lineTo':'moveTo']((c[0]-O[0])*MX,-(c[1]-O[1])*MY));p.closePath();})));return p;};
const LAND=shape(window.CITINET_GEO.land),PARK=shape(window.CITINET_GEO.parks),CARS=['#3a4256','#59627a','#20263a','#6b2f34','#2f4a63','#7c8294'];
function draw(kind,z,tx,ty){const n=2**z,c=document.createElement('canvas');c.width=c.height=PX;const x=c.getContext('2d'),lon0=tx/n*360-180,lat0=unmerc((ty+.5)/n),k=PX*n/360/MX/1,// pixels per metre
    X0=(lon0-O[0])*MX,yTop=ty/n,Y=lat=>(merc(lat)-yTop)*n*PX,py=y=>Y(O[1]+y/MY),X1=((tx+1)/n*360-180-O[0])*MX,Yb=(unmerc((ty+1)/n)-O[1])*MY,Yt=(unmerc(ty/n)-O[1])*MY,pad=140,L=[];
  for(let j=Math.floor((Yb-pad)/K);j<=Math.floor((Yt+pad)/K);j++)for(let i=Math.floor((X0-pad)/K);i<=Math.floor((X1+pad)/K);i++){const l=CELL.get(key(i,j));if(l)for(const q of l)L.push(q);}
  if(!L.length&&kind!=='lots')return c;L.sort((a,b)=>a-b);
  // y runs along the map's own scale, so a square stays a square
  const px=v=>(v-X0)*k,box=(b,g,col,dx=0,dy=0,min=1.3)=>{x.setTransform(b.c,-b.s,b.s,b.c,px(b.x)+dx,py(b.y)+dy);x.fillStyle=col;const w=Math.max(min,(b.w+g)*k),h=Math.max(min,(b.d+g)*k);x.fillRect(-w/2,-h/2,w,h);},spot=(X,Y,r,a)=>{x.globalAlpha=a;x.drawImage(GLOW,X-r,Y-r,2*r,2*r);};
  if(kind==='lots'){// what lies between the buildings at night: yards and paving, lit where people are
    x.save();x.scale(k,k);x.translate(-X0,py(0)/k);x.clip(LAND,'evenodd');x.fillStyle='rgba(104,112,134,.17)';x.fill(LAND,'evenodd');x.globalCompositeOperation='destination-out';x.fillStyle='#000';x.fill(PARK);x.globalCompositeOperation='source-over';x.setTransform(1,0,0,1,0,0);
    for(const i of L)box(ALL[i],14,'rgba(92,98,116,.16)');
    // open ground: dark scrub instead of paving
    x.setTransform(1,0,0,1,0,0);
    for(let j=Math.floor(Yb/G)-1;j<=Yt/G+1;j++)for(let i=Math.floor(X0/G)-1;i<=X1/G+1;i++){if(BUILT.has((j+5000)*1e4+i+5000))continue;for(let n=0;n<16;n++){const q=rnd(i*13.7+j*5.3+n*1.9),r=rnd(q*917+n);x.globalAlpha=1;x.fillStyle=n<5?'rgba(6,14,16,.30)':r<.5?'rgba(18,46,38,.55)':'rgba(10,28,26,.6)';x.beginPath();x.arc(px((i+q)*G),py((j+r)*G),(n<5?26+20*r:3+7*rnd(q*31))*k,0,7);x.fill();}}
    // in each building's own direction: slabs, a row of parked cars, a few trees
    for(const i of L){const b=ALL[i];if(b.r>.5&&b.w<34)continue;const at=(u,v,w,h,col)=>{x.fillStyle=col;x.fillRect(u*k-w*k/2,v*k-h*k/2,w*k,h*k);};x.setTransform(b.c,-b.s,b.s,b.c,px(b.x),py(b.y));
      for(let u=-b.w/2-24;u<=b.w/2+24;u+=12)at(u,0,.5,b.d+52,'rgba(6,8,14,.34)');for(const v of [-1,1])for(const o of [8,20])at(0,v*(b.d/2+o),b.w+48,.5,'rgba(6,8,14,.34)');
      const side=b.r*977%1<.5?-1:1,row=b.d/2+13;for(let n=0,u=-b.w/2;u<b.w/2;u+=2.9,n++){const q=rnd(i*3.1+n);if(q<.62)at(u,side*row,2.1,4.7,CARS[q*50%CARS.length|0]);}
      for(let n=0;n<4;n++){const q=rnd(i*7.7+n),a=2+q*2.4;x.beginPath();x.arc((q-.5)*(b.w+30)*k,-side*(b.d/2+7+q*13)*k,a*k,0,7);x.fillStyle='rgba(28,58,44,.6)';x.fill();}}
    x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='lighter';
    // a lamp here and there, more of them where the streets are busy
    for(const i of L){const b=ALL[i];if(b.r<.34)spot(px(b.x)+(b.r-.17)*3*b.w*k,py(b.y)+(b.d*.5+7)*k,(16+22*b.hot)*k,.12+.22*b.hot);}
for(let j=Math.floor(Yb/G)-1;j<=Yt/G+1;j++)for(let i=Math.floor(X0/G)-1;i<=X1/G+1;i++){const q=rnd(i*13.7+j*5.3);if(BUILT.has((j+5000)*1e4+i+5000)&&q<.5)spot(px((i+q)*G),py((j+rnd(q*91))*G),26*k,.16);}x.restore();x.globalAlpha=1;return c;}
  // far out many lamps fall on the same dot, so each one counts for less
  const few=Math.min(1,Math.pow(30*k/5,1.15)),near=Math.max(0,Math.min(1,(z-12.5)/2));
  for(const i of L){const b=ALL[i];if(b.h>(near?9:22)){const l=near?Math.min(60,b.h*.34)*k:Math.min(9,b.h/26)*k*12;if(l>.4)box(b,0,`rgba(2,3,7,${.75-.2*near})`,l*.9,l*.5);}}
  for(const i of L){const b=ALL[i],c1=ZC[b.z]||ZC.grid,t=Math.min(1,Math.pow(b.h/230,.75)),v=[17,22,34].map((a,j)=>a*(1+.45*near)+t*[84,94,114][j]*(1-.3*near)+c1[j]*(.030+.12*t*(1-.45*near)+.008*near)+(b.r-.5)*7*near);
    if(near>.4){box(b,0,`rgb(${v.map(q=>Math.min(255,q*1.36+7)|0)})`);box(b,-2.2/k,`rgb(${v.map(q=>q|0)})`);if(b.h>26&&b.w*k>14&&b.d*k>14)box(b,-Math.min(b.w,b.d)*.42,`rgb(${v.map(q=>q*1.22|0)})`);}
    else box(b,0,`rgb(${v.map(q=>q|0)})`);}
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='lighter';
  for(const i of L){const b=ALL[i];if(b.hot>.25&&b.r<.5&&b.z!=='verge')spot(px(b.x)+near*(b.r-.25)*b.w*k*1.6,py(b.y)+near*(b.d*.5+4)*k,Math.max(5,30*k),(.16*(b.hot-.05)+.05*near)*few);if(b.h>140&&b.r<.6)spot(px(b.x),py(b.y),Math.max(3,9*k),.42*Math.min(1,few*2.2));}
  x.globalAlpha=1;return c;}
// one square at a time, with a breath in between, so the map keeps moving
let line=Promise.resolve();
maplibregl.addProtocol('cnatlas',(p,stop)=>{const [kind,z,x,y]=p.url.replace('cnatlas://','').split('/');line=line.catch(()=>{}).then(()=>new Promise(ok=>setTimeout(ok,0))).then(()=>{if(stop&&stop.signal.aborted)throw new DOMException('no longer needed','AbortError');return createImageBitmap(draw(kind,+z,+x,+y));});return line.then(data=>({data}));});
const src=(k,min,max)=>map.addSource('atlas-'+k,{type:'raster',tiles:[`cnatlas://${k}/{z}/{x}/{y}`],tileSize:512,minzoom:min,maxzoom:max,bounds:[-74.27,40.48,-73.68,40.93]});
src('city',9,17);src('lots',13,16);
const over=map.getLayer('park')?'dist-fill':undefined;
map.addLayer({id:'atlas-lots',type:'raster',source:'atlas-lots',minzoom:13,layout:{visibility:'none'},paint:{'raster-fade-duration':200,'raster-opacity':['interpolate',['linear'],['zoom'],13,0,13.4,1]}},over);
map.addLayer({id:'atlas-city',type:'raster',source:'atlas-city',paint:{'raster-fade-duration':200}},over);
};
