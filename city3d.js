/* 3D city: draws buildings.js on the map. Loaded after the map itself, so a slow phone still gets the flat map first. */
window.CITINET_3D=function(CN){
"use strict";
const {map,D,places}=CN,B=window.CITINET_BUILDINGS;if(!B)return;
const MY=111320,MX=MY*Math.cos(B.o[1]*Math.PI/180),ll=(x,y)=>[B.o[0]+x/MX,B.o[1]+y/MY];
const box=(x,y,w,d,turn)=>{const a=turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a),r=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2],[-w/2,-d/2]].map(([u,v])=>ll(x+u*c-v*s,y+u*s+v*c));return {type:'Polygon',coordinates:[r]};};
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const col={};Object.keys(D.districts).forEach(id=>col[id]=D.districts[id].color);
const F=(p,g)=>({type:'Feature',properties:p,geometry:g});

/* buildings: 7 numbers each (dx, dy, width, depth, turn, height, zone) */
const body=[],glow=[];{let x=0,y=0;for(let i=0,n=0;i<B.b.length;i+=7,n++){x+=B.b[i];y+=B.b[i+1];const w=B.b[i+2],d=B.b[i+3],t=B.b[i+4],h=B.b[i+5],z=B.zones[B.b[i+6]];const v=(n*37)%10,T=h>=130?1:0;
  const add=(w,d,lo,hi,s)=>body.push(F({z,s,t:T,b:lo,h:hi},box(x,y,w,d,t))),band=(w,d,lo,hi)=>glow.push(F({z,t:T,b:lo,h:hi},box(x,y,w,d,t)));
  // light bands sit just under each roof edge: roofs stay dark, so the listed places stand out
  if(h>=240){const q=(n*13)%4,r=t*Math.PI/180,at=(u,b)=>[x+u*Math.cos(r),y+u*Math.sin(r)];
    if(q===1){// split tower: two slabs held together by lit floors
      for(const [u,k] of [[-w*.29,1],[w*.29,.86]]){const [X,Y]=at(u);body.push(F({z,s:v%3,t:T,b:0,h:h*k},box(X,Y,w*.38,d*.8,t)));glow.push(F({z,t:T,b:h*k,h:h*k+4},box(X,Y,w*.38,d*.8,t)));}
      for(const k of [.3,.62])band(w*.3,d*.5,h*k,h*k+7);}
    else if(q===2){// top-heavy tower: a slim shaft under a wide crown
      add(w,d,0,h*.12,v%3);add(w*.5,d*.5,h*.12,h*.74,v%3);add(w*.92,d*.92,h*.74,h*.9,v%3);band(w*.94,d*.94,h*.74-5,h*.74);}
    else if(q===3){// black slab with one seam of light
      add(w*.86,d*.6,0,h*.94,v%3);band(w*.07,d*.6+3,h*.08,h*.94);}
    else{add(w,d,0,h*.42,v%3);add(w*.76,d*.76,h*.42,h*.78,v%3);add(w*.46,d*.46,h*.78,h,v%3);band(w+2,d+2,h*.42-9,h*.42-4);band(w*.76+2,d*.76+2,h*.78-9,h*.78-4);band(w*.1,d*.1,h,h*1.14);}}
  else if(h>=130){add(w,d,0,h*.7,v%3);add(w*.62,d*.62,h*.7,h,v%3);if(v<6)band(w+2,d+2,h*.7-8,h*.7-4);}
  else{add(w,d,0,h,v%3);if(z==='grid'?v<3:z==='neonward'?v<4:v<2)band(w+1.5,d+1.5,h*.72,h*.72+2.2);
    if(z==='neonward'&&v>6)glow.push(F({z,t:T,b:h*.25,h:h*1.2},box(x+w*.4,y,3,8,t)));}
}}
/* landmarks and listed places: hand-made models, in their district's colour */
const ring=(x,y,r,hole)=>{const n=r>60?40:r>20?28:16,c=(q,rev)=>{const o=[];for(let i=0;i<=n;i++){const a=(rev?-i:i)*2*Math.PI/n;o.push(ll(x+Math.cos(a)*q,y+Math.sin(a)*q));}return o;};return {type:'Polygon',coordinates:hole>0?[c(r),c(hole,true)]:[c(r)]};};
const lm=[];[...places,...(D.landmarks||[]).map(l=>({...l,mark:1}))].forEach(p=>{const s=B.landmarks[p.id];if(!s)return;const x=(p.lon-B.o[0])*MX,y=(p.lat-B.o[1])*MY,c=col[p.district];
  const C={b:mix(c,'#0a1422',p.mark?.45:.12),a:mix(c,'#ffffff',.45),w:'#f3f8ff',k:p.mark?'#1a2233':'#0b0e16',c:p.fc||c,g:'#4fae7a',r:'#e8453c',s:'#cfc4a8',m:'#8398b3',o:'#ffc95c',n:'#cc8a5e',t:'#63b9a2',h:'#ff5fae',c5:'#5ac9e6'};
  s.forEach(q=>{if(q[0]==='o'){const [,dx,dy,r,hole,b,h,k]=q;lm.push(F({id:p.id,m:p.mark?1:0,c:C[k]||c,b,h},ring(x+dx,y+dy,r,hole)));return;}
    const [dx,dy,w,d,t,b,h,k]=q;lm.push(F({id:p.id,m:p.mark?1:0,c:C[k]||c,b,h},box(x+dx,y+dy,w,d,t)));});});
(B.runs||[]).forEach(r=>r.s.forEach(([x1,y1,x2,y2])=>{const l=Math.hypot(x2-x1,y2-y1);if(l<2)return;lm.push(F({id:r.id,c:mix(col[r.d],'#0a1422',.25),b:r.base,h:r.top},box((x1+x2)/2,(y1+y2)/2,l+r.w*.6,r.w,Math.atan2(y2-y1,x2-x1)*180/Math.PI)));}));

/* megabuildings and skybridges */
const mg=[];
(B.mega||[]).forEach(([kind,z,x,y,t,h],i)=>{const c=col[z],dark=mix('#0d1626',c,.2),mid=mix('#0d1626',c,.34),lit=mix(c,'#ffffff',.25),r=t*Math.PI/180;
  const b=(u,v,w,d,lo,hi,k)=>mg.push(F({c:k,b:lo,h:hi},box(x+u*Math.cos(r)-v*Math.sin(r),y+u*Math.sin(r)+v*Math.cos(r),w,d,t)));
  if(kind==='block'){// four walls around an open shaft, on legs, with lit floors
    for(const [u,v] of [[-48,-48],[48,-48],[-48,48],[48,48]])b(u,v,20,20,0,h*.12,mid);
    const S=[[0,-48,116,20],[0,48,116,20],[-48,0,20,76],[48,0,20,76]],H=[1,.86,1,.72];S.forEach(([u,v,w,d],j)=>{b(u,v,w,d,h*.12,h*H[j],j%2?mid:dark);for(const k of [.12,.4,.66])if(k<H[j]-.05)b(u,v,w+3,d+3,h*k,h*k+4,lit);b(u,v,w*.9,d*.7,h*H[j],h*H[j]+3,lit);});
    b(0,-59,34,3,h*.46,h*.62,lit);b(59,0,3,30,h*.44,h*.58,lit);}
  if(kind==='twin'){// two towers, joined, with a ring of light overhead
    b(0,0,118,70,0,h*.1,mid);b(0,0,121,73,h*.1,h*.1+4,lit);
    for(const [u,k] of [[-34,1],[34,.84]]){b(u,0,40,52,h*.1,h*k*.6,dark);b(u*.9,0,30,40,h*k*.6,h*k,mid);b(u,0,43,55,h*k*.6-5,h*k*.6,lit);b(u*.9,-20.5,4,3,h*k*.6,h*k,lit);}
    for(const k of [.34,.52])b(0,0,34,20,h*k,h*k+14,mid),b(0,0,34,22,h*k+14,h*k+17,lit);
    mg.push(F({c:lit,b:h*1.07,h:h*1.07+7},ring(x,y,52,45)));}
  if(kind==='sign'){// a tower that carries giant screens
    b(0,0,60,46,0,h*.2,mid);b(0,0,44,34,h*.2,h,dark);b(0,0,47,37,h-4,h,lit);
    b(0,-20,30,4,h*.3,h*.86,lit);b(25,0,4,24,h*.42,h*.94,mix(c,i%2?'#ffd166':'#5ac9e6',.75));b(-34,0,18,4,h*.24,h*.6,mix(c,'#ffffff',.6));}
  if(kind==='works'){// stacks and a gantry over a wide shed
    b(0,0,120,70,0,26,dark);b(0,0,123,73,26,29,lit);[-42,-18,6].forEach((u,j)=>{b(u,18,12,12,29,h*(1-j*.14),mid);b(u,18,14,14,h*(1-j*.14)-6,h*(1-j*.14),lit);});
    b(44,-24,8,8,29,h*.72,mid);b(44,24,8,8,29,h*.72,mid);b(44,0,10,96,h*.72,h*.72+9,lit);}
});
(B.bridges||[]).forEach(([z,x,y,l,t,h])=>{const c=col[z];mg.push(F({c:mix('#0d1626',c,.36),b:h,h:h+11},box(x,y,l,12,t)),F({c:mix(c,'#ffffff',.2),b:h+3,h:h+6},box(x,y,l,14,t)));});

const FC=f=>({type:'FeatureCollection',features:f}),src=(id,f)=>map.addSource(id,{type:'geojson',data:FC(f),maxzoom:15,tolerance:.1,buffer:16});
src('bld',body);src('bld-glow',glow);src('mega',mg);src('lm',lm);
const byZone=(dark,shades)=>['match',['get','z'],...Object.keys(col).flatMap(z=>[z,['match',['get','s'],0,mix(dark,col[z],shades[0]),1,mix(dark,col[z],shades[1]),mix(dark,col[z],shades[2])]]),dark];
// seen from far away the skyline is stretched, so towers still read as towers
const rise=(k,from)=>['interpolate',['linear'],['zoom'],from,0,from+.6,['*',from<12?1.6:1.3,['get',k]],15,['get',k]];
const L=(id,source,color,op,min,filter)=>map.addLayer({id,type:'fill-extrusion',source,minzoom:min,...(filter?{filter}:{}),paint:{'fill-extrusion-color':color,'fill-extrusion-base':rise('b',min),'fill-extrusion-height':rise('h',min),'fill-extrusion-opacity':op,'fill-extrusion-vertical-gradient':!id.startsWith('bld-glow')}},'water-label');
const shade=byZone('#101c2e',[.09,.14,.2]),neon=['match',['get','z'],...Object.entries(col).flat(),'#5ac9e6'],tall=['==',['get','t'],1],low=['==',['get','t'],0];
L('bld-low','bld',shade,.94,13,low);
L('bld-glow-low','bld-glow',neon,.9,13.6,low);
L('bld','bld',shade,.96,11.6,tall);
L('bld-glow','bld-glow',neon,.95,11.6,tall);
L('mega','mega',['get','c'],.97,11.2);
L('lm','lm',['get','c'],1,11.6);
const LAYERS=['bld','bld-glow','bld-low','bld-glow-low','mega','lm'];
['route-case','route-glow','route-line','route-dash'].forEach(l=>map.getLayer(l)&&map.moveLayer(l,'water-label'));// routes stay on top of the buildings
map.setLight({anchor:'viewport',position:[1.3,200,35],color:'#dcebff',intensity:.42});
map.on('mouseenter','lm',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','lm',()=>map.getCanvas().style.cursor='');

/* the 3D switch */
const btn=document.getElementById('b3d');let on=false;
function set(v,move,keep=true){on=v;btn.setAttribute('aria-pressed',String(v));LAYERS.forEach(l=>map.setLayoutProperty(l,'visibility',v?'visible':'none'));
  ['marks','marks-big'].forEach(l=>map.setPaintProperty(l,'icon-opacity',v?['interpolate',['linear'],['zoom'],13.6,1,14.2,0]:1));// up close the model itself is the sign
  map.setMaxPitch(v?65:0.01);if(move)map.easeTo({pitch:v&&map.getZoom()>10.9?52:0,bearing:CN.BEARING,duration:700});if(keep)try{localStorage.setItem('cn-3d',v?'1':'0');}catch(_){}
  map[v?'dragRotate':'dragRotate'][v?'enable':'disable']();map.touchPitch[v?'enable':'disable']();}
btn.hidden=false;btn.onclick=()=>set(!on,true);
let want=true;try{want=localStorage.getItem('cn-3d')!=='0';}catch(_){}
set(want,want);
CN.set3D=set;CN.is3D=()=>on;
// the whole city reads better flat; tilt comes back when you zoom in
let auto=false;map.on('zoomend',e=>{if(!on||auto)return;const z=map.getZoom(),p=map.getPitch();if((z<10.9&&p>5)||(z>=11.4&&p<5)){auto=true;map.easeTo({pitch:z<10.9?0:52,duration:500});map.once('moveend',()=>auto=false);}});
map.on('rotate',()=>{document.getElementById('needle').style.transform=`rotate(${-map.getBearing()}deg)`;});
};
