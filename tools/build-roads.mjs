// Builds roads.js (the route network) from streets.js, geo.js and data.js.
// Run after a change to those files: node tools/build-roads.mjs
// Roads: crossings become nodes, bridges and expressways only join where they should.
// Transit: every subway line becomes a chain of stations; ferries link their two ends.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const ctx={window:{}};vm.createContext(ctx);
for(const f of ['streets.js','geo.js','data.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),ctx);
const {CITINET_STREETS:ST,CITINET_GEO:G,CITINET:D}=ctx.window;

const LON0=-73.968,LAT0=40.741,MY=111320,MX=MY*Math.cos(LAT0*Math.PI/180);
const xy=([lon,lat])=>[(lon-LON0)*MX,(lat-LAT0)*MY];
const parts=g=>g.type[0]==='M'?g.coordinates:[g.coordinates];
const hyp=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function project(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l:0;t=t<0?0:t>1?1:t;const q=[a[0]+dx*t,a[1]+dy*t];return {t,q,d:hyp(p,q)};}
class Grid{constructor(s){this.s=s;this.m=new Map();}
  key(x,y){return Math.floor(x/this.s)*100003+Math.floor(y/this.s);}
  add(x,y,v){const k=this.key(x,y);const a=this.m.get(k);a?a.push(v):this.m.set(k,[v]);}
  addSeg(a,b,v){const n=Math.ceil(hyp(a,b)/(this.s/2))+1,seen=new Set();for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n,k=this.key(x,y);if(!seen.has(k)){seen.add(k);const r=this.m.get(k);r?r.push(v):this.m.set(k,[v]);}}}
  near(x,y){const out=new Set();for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=this.m.get(this.key(x+i*this.s,y+j*this.s));if(a)a.forEach(v=>out.add(v));}return out;}}

/* ---------- roads ---------- */
const FOOT=/PEDESTRIAN|PED |PED$|BIKE|GREENWAY|FOOTBRIDGE| OPAS|OVPS|PATH|TRAIL|TRL$|WALK$|BICYCLE|SQUIBB|HIGH BRG|HELL GATE|AMTRAK/;
const CLS={minor:0,major:1,exwy:2,bridge:3};
const lines=[];
ST.features.forEach(f=>{const n=f.properties.n,foot=FOOT.test(n);parts(f.geometry).forEach(c=>{if(c.length>1)lines.push({n,k:foot?4:CLS[f.properties.k],p:c.map(xy),cuts:[]});});});
const segGrid=new Grid(120),segs=[];
lines.forEach((l,li)=>{for(let i=1;i<l.p.length;i++){const id=segs.push([li,i-1])-1;segGrid.addSeg(l.p[i-1],l.p[i],id);}});
// 1. plain crossings between surface streets (expressways only meet major roads: treated as ramps)
const meets=(a,b)=>{if(a>b)[a,b]=[b,a];if(b===3)return false;if(b===2)return a>=1;return true;};
segGrid.m.forEach(ids=>{for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const [la,ia]=segs[ids[i]],[lb,ib]=segs[ids[j]];if(la===lb&&Math.abs(ia-ib)<2)continue;const A=lines[la],B=lines[lb];if(!meets(A.k,B.k))continue;
  const p=A.p[ia],q=A.p[ia+1],r=B.p[ib],s=B.p[ib+1],d1=[q[0]-p[0],q[1]-p[1]],d2=[s[0]-r[0],s[1]-r[1]],den=d1[0]*d2[1]-d1[1]*d2[0];if(Math.abs(den)<1e-6)continue;
  const t=((r[0]-p[0])*d2[1]-(r[1]-p[1])*d2[0])/den,u=((r[0]-p[0])*d1[1]-(r[1]-p[1])*d1[0])/den;if(t<0||t>1||u<0||u>1)continue;
  const x=[p[0]+d1[0]*t,p[1]+d1[1]*t];A.cuts.push([ia+t,x]);B.cuts.push([ib+u,x]);}});
// 2. loose ends snap to the nearest street
lines.forEach((l,li)=>{[0,l.p.length-1].forEach(e=>{const p=l.p[e];l.cuts.push([e,p]);
  const max=l.k===3?70:l.k===2?90:22;const c=[];
  segGrid.near(p[0],p[1]).forEach(id=>{const [lj,i]=segs[id];if(lj===li)return;const o=lines[lj];if(l.k!==4&&o.k===4)return;const r=project(p,o.p[i],o.p[i+1]);if(r.d<=max)c.push({r,o,i});});
  c.sort((a,b)=>a.r.d-b.r.d);c.slice(0,l.k>=2?3:2).forEach(({r,o,i})=>{o.cuts.push([i+r.t,r.q]);(l.links||(l.links=[])).push([p,r.q]);});});});
// 3. nodes (points closer than 7 m are one node)
const nodes=[],nGrid=new Grid(12);
const node=p=>{let best=-1,bd=7;nGrid.near(p[0],p[1]).forEach(i=>{const d=hyp(nodes[i],p);if(d<bd){bd=d;best=i;}});if(best>=0)return best;const i=nodes.push(p)-1;nGrid.add(p[0],p[1],i);return i;};
let edges=[];const names=[],nameIx=new Map();
const nm=n=>{if(!nameIx.has(n)){nameIx.set(n,names.length);names.push(n);}return nameIx.get(n);};
function simplify(p,tol){if(p.length<3)return p;let m=0,ix=0;for(let i=1;i<p.length-1;i++){const d=project(p[i],p[0],p[p.length-1]).d;if(d>m){m=d;ix=i;}}return m<=tol?[p[0],p[p.length-1]]:[...simplify(p.slice(0,ix+1),tol).slice(0,-1),...simplify(p.slice(ix),tol)];}
lines.forEach(l=>{l.cuts.sort((a,b)=>a[0]-b[0]);const name=nm(l.n);
  for(let i=1;i<l.cuts.length;i++){const [t0,a]=l.cuts[i-1],[t1,b]=l.cuts[i];const na=node(a),nb=node(b);if(na===nb)continue;const mid=[];for(let v=Math.floor(t0)+1;v<t1;v++)mid.push(l.p[v]);edges.push({a:na,b:nb,n:name,k:l.k,p:[a,...mid,b]});}
  (l.links||[]).forEach(([a,b])=>{const na=node(a),nb=node(b);if(na!==nb)edges.push({a:na,b:nb,n:name,k:l.k===4?4:l.k===3?1:Math.min(l.k,1),p:[a,b]});});});
// The map's street data leaves these out. NYC's tunnels plus a missing approach or two.
const at=(lon,lat,ok)=>{const p=xy([lon,lat]);let b=-1,bd=1e9;edges.forEach(e=>{if(!ok.includes(e.k))return;[e.a,e.b].forEach(i=>{const d=hyp(nodes[i],p);if(d<bd){bd=d;b=i;}});});return b;};
[['BATTERY TUNNEL',[-74.0152,40.7065],[-74.0038,40.6838]],['MIDTOWN TUNNEL',[-73.9722,40.7462],[-73.9530,40.7425]]].forEach(([n,a,b])=>{const i=at(...a,[0,1]),j=at(...b,[0,1]);edges.push({a:i,b:j,n:nm(n),k:3,p:[nodes[i],nodes[j]]});});
// Bridges whose ends stop short in the street data: join the networks on both shores.
{const p=nodes.map((_,i)=>i),f=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i;};edges.forEach(e=>{if(e.k!==4)p[f(e.a)]=f(e.b);});const main=(()=>{const n=new Map();edges.forEach(e=>n.set(f(e.a),(n.get(f(e.a))||0)+1));return [...n].sort((a,b)=>b[1]-a[1])[0][0];})();
 [['VERRAZZANO BRIDGE',[-74.0355,40.6105],[-74.058,40.6025]],['CROSS BAY BRIDGE',[-73.8195,40.600],[-73.8135,40.587]],['MARINE PARKWAY BRIDGE',[-73.8995,40.584],[-73.884,40.568]]].forEach(([n,a,b])=>{const pick=(q,same)=>{let bi=-1,bd=1e9;edges.forEach(e=>{if(e.k===4)return;[e.a,e.b].forEach(i=>{if((f(i)===main)!==same)return;const d=hyp(nodes[i],xy(q));if(d<bd){bd=d;bi=i;}});});return [bi,Math.round(bd)];};
  const [i,di]=pick(a,true),[j,dj]=pick(b,false);console.log(n,'snap',di,dj);edges.push({a:i,b:j,n:nm(n),k:3,p:[nodes[i],nodes[j]]});});}
// dedupe parallel edges
{const best=new Map();edges.forEach(e=>{e.len=0;for(let i=1;i<e.p.length;i++)e.len+=hyp(e.p[i-1],e.p[i]);const k=Math.min(e.a,e.b)+'_'+Math.max(e.a,e.b)+'_'+(e.k===4?1:0);const o=best.get(k);if(!o||e.len<o.len)best.set(k,e);});edges=[...best.values()];}
// keep the biggest connected network a car can use, and foot paths that touch it
const comp=(ok)=>{const p=nodes.map((_,i)=>i),f=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i;};edges.filter(ok).forEach(e=>p[f(e.a)]=f(e.b));return f;};
{const f=comp(e=>e.k!==4),n=new Map();edges.forEach(e=>{if(e.k!==4)n.set(f(e.a),(n.get(f(e.a))||0)+1);});const s=[...n.entries()].sort((a,b)=>b[1]-a[1]);console.log('road networks',s.slice(0,8).map(x=>{const q=nodes[x[0]];return x[1]+'@'+(q[0]/MX+LON0).toFixed(3)+','+(q[1]/MY+LAT0).toFixed(3);}).join(' '));
 const main=s[0][0];const g=comp(()=>true),mg=g(main);edges=edges.filter(e=>e.k===4?g(e.a)===mg:f(e.a)===main);}
// drop nodes that only pass a street through
{const inc=nodes.map(()=>[]);edges.forEach((e,i)=>{inc[e.a].push(i);inc[e.b].push(i);});
 nodes.forEach((_,n)=>{const l=inc[n].filter(i=>edges[i]);if(l.length!==2||l[0]===l[1])return;const e=edges[l[0]],o=edges[l[1]];if(e.n!==o.n||e.k!==o.k)return;const A=e.b===n?e.p:[...e.p].reverse(),a=e.b===n?e.a:e.b,B=o.a===n?o.p:[...o.p].reverse(),b=o.a===n?o.b:o.a;if(a===b)return;
  edges[l[0]]=null;edges[l[1]]=null;const i=edges.push({a,b,n:e.n,k:e.k,p:[...A,...B.slice(1)],len:e.len+o.len})-1;inc[a].push(i);inc[b].push(i);});edges=edges.filter(Boolean);}
const used=new Map(),outN=[];const re=i=>{if(!used.has(i)){used.set(i,outN.length);outN.push(nodes[i]);}return used.get(i);};
edges.sort((a,b)=>a.a-b.a);
const E=[];edges.forEach(e=>{const a=re(e.a),b=re(e.b),p=simplify(e.p,6).slice(1,-1);let [px,py]=outN[a].map(Math.round);const mid=[];p.forEach(q=>{const x=Math.round(q[0]),y=Math.round(q[1]);mid.push(x-px,y-py);px=x;py=y;});E.push(b-a,a,e.n,e.k,Math.round(e.len),mid.length,...mid);});
// delta-code the start node
{let i=0,last=0;while(i<E.length){const a=E[i+1];E[i+1]=a-last;last=a;i+=6+E[i+5];}}
const N=[];{let px=0,py=0;outN.forEach(([x,y])=>{x=Math.round(x);y=Math.round(y);N.push(x-px,y-py);px=x;py=y;});}

/* ---------- transit ---------- */
const stops=[],T=[];const sIx=new Map();
const stop=(name,p,kind)=>{const k=name+Math.round(p[0]/40)+'_'+Math.round(p[1]/40);if(!sIx.has(k)){sIx.set(k,stops.length);stops.push([name,Math.round(p[0]),Math.round(p[1]),kind]);}return sIx.get(k);};
const ST_ALL=G.stations.features.map(f=>({n:f.properties.n,r:f.properties.r.split(' '),p:xy(f.geometry.coordinates)}));
const report=[];
G.subway.features.forEach(f=>{const id=f.properties.s,serve=id[0]==='S'&&id.length===2?'S':id;
  const ps=parts(f.geometry).map(c=>c.map(xy));const cuts=ps.map(p=>p.map((q,i)=>[i,q,-1]));
  // branches: loose ends join the closest other part
  ps.forEach((p,i)=>[0,p.length-1].forEach(e=>{let b=null;ps.forEach((o,j)=>{if(i===j)return;for(let k=1;k<o.length;k++){const r=project(p[e],o[k-1],o[k]);if(!b||r.d<b.d)b={d:r.d,j,t:k-1+r.t,q:r.q};}});if(b&&b.d<220){cuts[b.j].push([b.t,b.q,-1]);cuts[i].push([e,b.q,-1]);}}));
  let on=0;ST_ALL.filter(s=>s.r.includes(serve)).forEach(s=>{const c=[];ps.forEach((o,j)=>{let b=null;for(let k=1;k<o.length;k++){const r=project(s.p,o[k-1],o[k]);if(!b||r.d<b.d)b={d:r.d,j,t:k-1+r.t,q:r.q};}if(b&&b.d<260)c.push(b);});if(!c.length)return;on++;const m=Math.min(...c.map(x=>x.d));const si=stop(s.n,s.p,0);c.filter(x=>x.d<m+60).forEach(x=>cuts[x.j].push([x.t,x.q,si]));});
  const nn=[],g=new Grid(30),adj=[];const nd=p=>{let b=-1,bd=14;g.near(p[0],p[1]).forEach(i=>{const d=hyp(nn[i],p);if(d<bd){bd=d;b=i;}});if(b>=0)return b;const i=nn.push(p)-1;adj.push([]);g.add(p[0],p[1],i);return i;};
  const stAt=new Map(),nodesOf=new Map();
  cuts.forEach(c=>{c.sort((a,b)=>a[0]-b[0]);let last=-1;c.forEach(([,q,s])=>{const i=nd(q);if(s>=0){stAt.set(i,s);(nodesOf.get(s)||nodesOf.set(s,new Set()).get(s)).add(i);}if(last>=0&&last!==i){const d=hyp(nn[last],nn[i]);adj[last].push([i,d]);adj[i].push([last,d]);}last=i;});});
  const seen=new Map();
  nodesOf.forEach((set,s)=>{const dist=new Map(),prev=new Map(),q=[...set].map(i=>[0,i]);set.forEach(i=>dist.set(i,0));
    while(q.length){q.sort((a,b)=>b[0]-a[0]);const [d,i]=q.pop();if(d>dist.get(i))continue;const t=stAt.get(i);
      if(t!==undefined&&t!==s){const k=Math.min(s,t)+'_'+Math.max(s,t),o=seen.get(k);if(!o||d<o.d){const path=[];for(let v=i;v!==undefined;v=prev.get(v))path.push(nn[v]);seen.set(k,{d,a:t,b:s,path});}continue;}
      adj[i].forEach(([j,w])=>{const nd2=d+w;if(nd2<(dist.get(j)??1e9)){dist.set(j,nd2);prev.set(j,i);q.push([nd2,j]);}});}});
  const li=T.push([id==='SIR'?'SIR':serve,f.properties.c,0,[]])-1;
  seen.forEach(e=>{const p=simplify(e.path,8).flatMap(q=>q.map(Math.round));T[li][3].push([e.a,e.b,Math.round(e.d),p]);});
  // is the whole line one chain?
  const pr=new Map();nodesOf.forEach((_,s)=>pr.set(s,s));const ff=i=>{while(pr.get(i)!==i)i=pr.get(i);return i;};seen.forEach(e=>pr.set(ff(e.a),ff(e.b)));report.push(`${id}:${on}st/${seen.size}ln/${new Set([...pr.keys()].map(ff)).size}part`);});
D.ferries.forEach(f=>{const p=f.path.map(([la,lo])=>xy([lo,la]));const ends=['Whitehall','Pier'];const near=q=>{let b=null;D.neighborhoods.forEach(n=>{const d=hyp(xy([n.lon,n.lat]),q);if(!b||d<b.d)b={d,n:n.name};});return b.n;};
  const a=stop(near(p[0])+' ferry pier',p[0],1),b=stop(near(p.at(-1))+' ferry pier',p.at(-1),1);let d=0;for(let i=1;i<p.length;i++)d+=hyp(p[i-1],p[i]);T.push([f.name+(/ferry/i.test(f.name)?'':' ferry'),'#6fc3ee',1,[[a,b,Math.round(d),p.flat().map(Math.round)]]]);});
console.log(report.join(' '));
const out={o:[LON0,LAT0],names,N,E,stops,lines:T};
const js='/* Route network for the map. Built by tools/build-roads.mjs; do not edit. */\nwindow.CITINET_ROADS='+JSON.stringify(out)+';\n';
fs.writeFileSync(path.join(ROOT,'roads.js'),js);
console.log('nodes',outN.length,'edges',edges.length,'stops',stops.length,'size',(js.length/1e6).toFixed(2)+' MB');
