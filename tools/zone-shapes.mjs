// The plan in build-buildings.mjs follows the skyline of today, and that put office towers in the port and in the scrapyards.
// Harborline and Scrapwick keep their own shapes: whatever belongs in Manhattan is swapped here, on the same plot, so nothing else in the city moves.
// build-buildings.mjs uses this for a full rebuild. To change only these shapes in the buildings.js that is there now, run
//   node tools/zone-shapes.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// the big shapes per zone, in turn; city3d.js and structures.js draw them
export const MEGA_KINDS={harborline:['shiphall','rack','icehouse'],grid:['court','round','terraces','arch','cluster','longhouses','farm','arch']};
export const NEW_KINDS=['racks','cold','silos','stacks'];
const hash=(a,b)=>{let t=Math.imul(a*374761393+b*668265263|0,1274126177);t^=t>>>15;return(t>>>0)/4294967296;};

/* out: [x, y, width, depth, turn, height, zone, kind, group, lo] with zone and kind as numbers. Returns how many were swapped */
export function swapShapes(out,zones,kinds){const KI=Object.fromEntries(kinds.map((k,i)=>[k,i])),of=l=>new Set(l.map(k=>KI[k]));let n=0;
  const TALL=of(['frame','drum','bundle','fin','split']),OFFICE=of(['frame','drum','bundle','fin','split','wall','office','graft','stone','cool']);
  for(const b of out){const har=zones[b[6]]==='harborline';if(!har&&zones[b[6]]!=='scrapwick'||!OFFICE.has(b[7]))continue;
    if(b[5]<26&&b[7]!==KI.cool&&!(har&&b[7]===KI.office))continue;// low brick houses fit anywhere
    if(!har&&b[7]===KI.cool)continue;// cooling towers are at home in Scrapwick
    const q=hash(b[0],b[1]),e=hash(b[1],b[0]),tall=TALL.has(b[7]);let to,h;
    if(har){if(b[7]===KI.cool)[to,h]=['silos',34+16*e];
      else if(tall)[to,h]=q<.55?['racks',44+34*e]:['silos',36+22*e];
      else if(q<.34)[to,h]=['racks',18+18*e];else if(q<.62)[to,h]=['cold',14+12*e];
      else if(q<.8||Math.min(b[2],b[3])<14)[to,h]=['shed',10+9*e];else[to,h]=['containers',12];}
    else if(tall)[to,h]=q<.45?['hulk',44+46*e]:q<.75?['stacks',70+50*e]:['pile',30+18*e];
    else if(q<.3)[to,h]=['hulk',22+20*e];else if(q<.55)[to,h]=['works',12+8*e];else if(q<.8)[to,h]=['pile',18+14*e];else[to,h]=['shed',10+10*e];
    b[7]=KI[to];b[5]=Math.round(h);b[9]=0;n++;}
  return n;}

/* buildings.js holds one long text: every number as text, 5 bits at a time; city3d.js reads it back */
const num=v=>{let q=v<0?-v*2-1:v*2,s='';while(q>=32){s+=String.fromCharCode(48+(32|(q&31)));q=Math.floor(q/32);}return s+String.fromCharCode(48+q);};
export function pack(out){let px=0,py=0,text='';out.forEach(b=>{text+=num(b[0]-px)+num(b[1]-py)+num(b[2]*2)+num(b[3]*2)+num(Math.round(b[4]*10))+b.slice(5).map(num).join('');px=b[0];py=b[1];});return text;}
export function unpack(B){let i=0,x=0,y=0;const out=[],get=()=>{let r=0,m=1,v;do{v=B.b.charCodeAt(i++)-48;r+=(v&31)*m;m*=32;}while(v&32);return r%2?-(r+1)/2:r/2;};
  for(let k=0;k<B.n;k++){x+=get();y+=get();out.push([x,y,get()/2,get()/2,get()/10,get(),get(),get(),get(),get()]);}return out;}

const me=fileURLToPath(import.meta.url);
if(process.argv[1]&&path.resolve(process.argv[1])===me){const file=path.join(path.dirname(me),'..','buildings.js'),src=fs.readFileSync(file,'utf8'),ctx={window:{}};vm.runInNewContext(src,ctx);const B=ctx.window.CITINET_BUILDINGS;
  NEW_KINDS.forEach(k=>B.kinds.includes(k)||B.kinds.push(k));const out=unpack(B),n=swapShapes(out,B.zones,B.kinds);B.b=pack(out);
  const at={};B.mega.forEach(m=>{const l=MEGA_KINDS[m[1]];if(!l)return;at[m[1]]=(at[m[1]]||0)+1;m[0]=l[at[m[1]]%l.length];});
  fs.writeFileSync(file,src.slice(0,src.indexOf('window.CITINET_BUILDINGS'))+'window.CITINET_BUILDINGS='+JSON.stringify(B)+';\n');console.log('swapped:',n,'of',out.length);}
