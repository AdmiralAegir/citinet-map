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
  if(h>=240){add(w,d,0,h*.42,v%3);add(w*.76,d*.76,h*.42,h*.78,v%3);add(w*.46,d*.46,h*.78,h,v%3);band(w+2,d+2,h*.42-9,h*.42-4);band(w*.76+2,d*.76+2,h*.78-9,h*.78-4);band(w*.1,d*.1,h,h*1.14);}
  else if(h>=130){add(w,d,0,h*.7,v%3);add(w*.62,d*.62,h*.7,h,v%3);if(v<6)band(w+2,d+2,h*.7-8,h*.7-4);}
  else{add(w,d,0,h,v%3);if(z==='grid'?v<3:z==='neonward'?v<4:v<2)band(w+1.5,d+1.5,h*.72,h*.72+2.2);
    if(z==='neonward'&&v>6)glow.push(F({z,t:T,b:h*.25,h:h*1.2},box(x+w*.4,y,3,8,t)));}
}}
/* landmarks: the listed places, in their district's colour */
const lm=[];places.forEach(p=>{const s=B.landmarks[p.id];if(!s)return;const x=(p.lon-B.o[0])*MX,y=(p.lat-B.o[1])*MY,c=col[p.district];
  const C={b:mix(c,'#0a1422',.12),a:mix(c,'#ffffff',.55),w:'#f3f8ff',k:'#0b0e16',c:p.fc||c,g:'#5fe39a',r:'#e8453c'};
  s.forEach(([dx,dy,w,d,t,b,h,k])=>lm.push(F({id:p.id,c:C[k]||c,b,h},box(x+dx,y+dy,w,d,t))));});
(B.runs||[]).forEach(r=>r.s.forEach(([x1,y1,x2,y2])=>{const l=Math.hypot(x2-x1,y2-y1);if(l<2)return;lm.push(F({id:r.id,c:mix(col[r.d],'#0a1422',.25),b:r.base,h:r.top},box((x1+x2)/2,(y1+y2)/2,l+r.w*.6,r.w,Math.atan2(y2-y1,x2-x1)*180/Math.PI)));}));

const FC=f=>({type:'FeatureCollection',features:f}),src=(id,f)=>map.addSource(id,{type:'geojson',data:FC(f),maxzoom:15,tolerance:.1,buffer:16});
src('bld',body);src('bld-glow',glow);src('lm',lm);
const byZone=(dark,shades)=>['match',['get','z'],...Object.keys(col).flatMap(z=>[z,['match',['get','s'],0,mix(dark,col[z],shades[0]),1,mix(dark,col[z],shades[1]),mix(dark,col[z],shades[2])]]),dark];
// seen from far away the skyline is stretched, so towers still read as towers
const rise=(k,from)=>['interpolate',['linear'],['zoom'],from,0,from+.6,['*',from<12?1.6:1.3,['get',k]],15,['get',k]];
const L=(id,source,color,op,min,filter)=>map.addLayer({id,type:'fill-extrusion',source,minzoom:min,...(filter?{filter}:{}),paint:{'fill-extrusion-color':color,'fill-extrusion-base':rise('b',min),'fill-extrusion-height':rise('h',min),'fill-extrusion-opacity':op,'fill-extrusion-vertical-gradient':!id.startsWith('bld-glow')}},'water-label');
const shade=byZone('#101c2e',[.09,.14,.2]),neon=['match',['get','z'],...Object.entries(col).flat(),'#5ac9e6'],tall=['==',['get','t'],1],low=['==',['get','t'],0];
L('bld-low','bld',shade,.94,13,low);
L('bld-glow-low','bld-glow',neon,.9,13.6,low);
L('bld','bld',shade,.96,11.6,tall);
L('bld-glow','bld-glow',neon,.95,11.6,tall);
L('lm','lm',['get','c'],1,11.6);
const LAYERS=['bld','bld-glow','bld-low','bld-glow-low','lm'];
['route-case','route-glow','route-line','route-dash'].forEach(l=>map.getLayer(l)&&map.moveLayer(l,'water-label'));// routes stay on top of the buildings
map.setLight({anchor:'viewport',position:[1.3,200,35],color:'#dcebff',intensity:.42});
map.on('mouseenter','lm',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','lm',()=>map.getCanvas().style.cursor='');

/* the 3D switch */
const btn=document.getElementById('b3d');let on=false;
function set(v,move,keep=true){on=v;btn.setAttribute('aria-pressed',String(v));LAYERS.forEach(l=>map.setLayoutProperty(l,'visibility',v?'visible':'none'));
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
