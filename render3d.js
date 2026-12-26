/* Draws the 3D city straight on the graphics card: lit windows, neon, screens and haze.
   city3d.js decides what gets built; this file only knows boxes, round shapes, beams and lights. */
window.CITINET_RENDER=function(map,o,signs){
"use strict";
const LAT=o[1]*Math.PI/180,MY=111320,MX=MY*Math.cos(LAT),CURVE=Math.tan(LAT)/(2*6378137),CHUNK=1000;
const STYLE={flat:0,home:1,office:2,mono:3,works:4,stone:5,neon:6,sign:7,block:8,green:9,float:10};
// lod: 0 = towers and landmarks (always), 1 = ordinary buildings, 2 = details you only see up close, 3 = the smaller parts of ordinary buildings
const FROM=[11.2,11.5,14.1,12.7],SIZE=40;

/* ---------- a growing list of parts ---------- */
function list(){let n=0,cap=4096,ab=new ArrayBuffer(cap*SIZE),f=new Float32Array(ab),u=new Uint16Array(ab),s=new Int16Array(ab),b=new Uint8Array(ab);const key=[];
  return {get n(){return n;},add(x,y,w,d,lo,hi,turn,col,style,lit,seed,tx,ty,shear,hole,power){
    if(n===cap){cap*=2;const q=new ArrayBuffer(cap*SIZE);new Uint8Array(q).set(b);ab=q;f=new Float32Array(ab);u=new Uint16Array(ab);s=new Int16Array(ab);b=new Uint8Array(ab);}
    const i=n*SIZE,h=i/2,q=i/4;f[q]=x;f[q+1]=y;u[h+4]=Math.min(65535,w*10);u[h+5]=Math.min(65535,d*10);u[h+6]=Math.max(0,lo*10);u[h+7]=Math.max(0,hi*10);
    s[h+8]=Math.cos(turn)*32767;s[h+9]=Math.sin(turn)*32767;s[h+10]=shear*10;b[i+22]=Math.min(255,Math.round(tx*127));b[i+23]=Math.min(255,Math.round(ty*127));
    b[i+24]=col[0];b[i+25]=col[1];b[i+26]=col[2];b[i+27]=style;b[i+28]=lit[0];b[i+29]=lit[1];b[i+30]=lit[2];b[i+31]=seed;b[i+32]=hole*255;b[i+33]=power*127;
    key.push((Math.floor(y/CHUNK)+500)*1000+Math.floor(x/CHUNK)+500);n++;},
    // put parts of the same square kilometre together, so squares out of view can be skipped
    pack(){const bag=new Map();for(let i=0;i<n;i++){const l=bag.get(key[i]);l?l.push(i):bag.set(key[i],[i]);}const ord=[...bag.keys()].sort((a,c)=>a-c).flatMap(k=>bag.get(k)),out=new Uint8Array(n*SIZE),ch=[];ord.forEach((j,i)=>{out.set(b.subarray(j*SIZE,j*SIZE+SIZE),i*SIZE);const k=key[j];let c=ch[ch.length-1];if(!c||c.k!==k)ch.push(c={k,from:i,n:0,top:0,x:(k%1000-500)*CHUNK,y:(Math.floor(k/1000)-500)*CHUNK,r:0});c.n++;c.top=Math.max(c.top,u[j*SIZE/2+7]/10);c.r=Math.max(c.r,u[j*SIZE/2+4]/20);});return {data:out,ch};}};}
const parts=FROM.map(()=>[list(),list(),list()]);// [lod][box, small round, big round]
const glows=[[],[]];// [on the ground, in the air]

/* ---------- shapes ---------- */
function boxMesh(){const v=[],ix=[];const face=(p,n)=>{const k=v.length/8;p.forEach((q,i)=>v.push(...q,0,...n,[-.5,.5,.5,-.5][i]));ix.push(k,k+1,k+2,k,k+2,k+3);};const h=.5;
  face([[-h,-h,0],[h,-h,0],[h,-h,1],[-h,-h,1]],[0,-1,0]);face([[h,-h,0],[h,h,0],[h,h,1],[h,-h,1]],[1,0,0]);face([[h,h,0],[-h,h,0],[-h,h,1],[h,h,1]],[0,1,0]);face([[-h,h,0],[-h,-h,0],[-h,-h,1],[-h,h,1]],[-1,0,0]);face([[-h,-h,1],[h,-h,1],[h,h,1],[-h,h,1]],[0,0,1]);return [v,ix];}
function roundMesh(n){const v=[],ix=[],q=(a,b,c,d)=>{const k=v.length/8;v.push(...a,...b,...c,...d);ix.push(k,k+1,k+2,k,k+2,k+3);};
  for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,A=[Math.cos(a)/2,Math.sin(a)/2],B=[Math.cos(b)/2,Math.sin(b)/2],u=i/n,w=(i+1)/n;
    q([...A,0,0,A[0]*2,A[1]*2,0,u],[...B,0,0,B[0]*2,B[1]*2,0,w],[...B,1,0,B[0]*2,B[1]*2,0,w],[...A,1,0,A[0]*2,A[1]*2,0,u]);
    q([...B,0,1,-B[0]*2,-B[1]*2,0,w],[...A,0,1,-A[0]*2,-A[1]*2,0,u],[...A,1,1,-A[0]*2,-A[1]*2,0,u],[...B,1,1,-B[0]*2,-B[1]*2,0,w]);
    q([...A,1,1,0,0,1,u],[...A,1,0,0,0,1,u],[...B,1,0,0,0,1,w],[...B,1,1,0,0,1,w]);}
  return [v,ix];}

const VS=`#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec4 a_v;layout(location=1) in vec4 a_n;
layout(location=2) in vec2 a_pos;layout(location=3) in vec4 a_size;layout(location=4) in vec2 a_dir;layout(location=5) in float a_sh;layout(location=6) in vec2 a_tp;
layout(location=7) in vec4 a_col;layout(location=8) in vec4 a_lit;layout(location=9) in vec2 a_ex;
uniform mat4 u_m;uniform float u_rise,u_stretch,u_round,u_curve,u_w0;
out vec2 v_f,v_uv,v_size;out vec3 v_n,v_col,v_lit;out float v_z,v_lo,v_far,v_pow;flat out int v_st;flat out float v_seed;
void main(){vec2 size=a_size.xy*.1;float lo=a_size.z*.1,hi=a_size.w*.1;vec2 t=mix(vec2(1.),a_tp*2.007874,a_v.z);
  vec2 q=a_v.xy*size*t*mix(1.,a_ex.x,a_v.w);vec2 w=a_pos+vec2(q.x*a_dir.x-q.y*a_dir.y,q.x*a_dir.y+q.y*a_dir.x);
  float z=mix(lo,hi,a_v.z)+a_v.x*a_sh*.1;vec3 n=a_n.xyz;
  if(n.z<.5){vec2 lean=(1.-a_tp*2.007874)*size*.5/max(hi-lo,.1);n=normalize(vec3(n.xy,max(0.,dot(abs(n.xy),lean))));}
  v_n=vec3(n.x*a_dir.x-n.y*a_dir.y,n.x*a_dir.y+n.y*a_dir.x,n.z);
  float fw=u_round>.5?size.x*3.1416:(abs(a_n.x)>.5?size.y:size.x);
  v_f=a_n.z>.5?q:vec2(a_n.w*fw,z);v_uv=a_n.z>.5?a_v.xy+.5:vec2(u_round>.5?fract(a_n.w*3.):a_n.w+.5,a_v.z);v_size=a_n.z>.5?size*a_tp*2.007874:vec2(fw,hi-lo);
  int code=int(a_col.a*255.+.5);v_st=code;v_seed=a_lit.a*255.;v_col=a_col.rgb;v_lit=a_lit.rgb;v_z=z;v_lo=lo;v_pow=a_ex.y*2.007874;
  gl_Position=u_m*vec4(w.x,w.y*(1.+u_curve*w.y),z*u_rise*u_stretch,1.);v_far=gl_Position.w/u_w0;}`;
const FS=`#version 300 es
precision highp float;precision highp int;
in vec2 v_f,v_uv,v_size;in vec3 v_n,v_col,v_lit;in float v_z,v_lo,v_far,v_pow;flat in int v_st;flat in float v_seed;
uniform sampler2D u_signs;uniform float u_time;uniform vec3 u_haze;out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
const vec3 WARM=vec3(1.,.74,.42),COOL=vec3(.66,.86,1.);
// a wall of windows. c = size of one window bay in metres, s = how much of it is glass, p = how many are lit, rows = how many floors are lit all along
vec3 windows(vec2 f,vec2 c,vec2 s,float p,float rows,float tint){
  // seen from far away, one light stands for a group of windows, so the city keeps sparkling instead of turning into mush
  vec2 w=max(fwidth(f),vec2(1e-4));float lv=max(0.,ceil(log2(max(w.x/c.x,w.y/c.y)*2.4)));c*=exp2(lv);vec2 g=f/c,id=floor(g),r=g-id,px=w/c;
  if(lv>0.)s=mix(s,vec2(.62,.5),.7);p*=lv>0.?.85:1.;
  vec2 a=smoothstep(.5-.5*s-px*.5,.5-.5*s+px*.5,r)*(1.-smoothstep(.5+.5*s-px*.5,.5+.5*s+px*.5,r));id+=lv*31.;
  float q=h1(id+v_seed*13.),row=h1(vec2(id.y*3.1,v_seed*7.));float on=max(step(q,p),step(row,rows)*step(q,.86));
  float tone=h1(id.yx*1.7+v_seed*3.+9.);vec3 c1=tone<tint?v_lit:tone<tint+(1.-tint)*.62?WARM:COOL;
  return c1*on*a.x*a.y*(.35+.75*h1(id+4.));}
float line(float x,float w){float d=abs(x),p=fwidth(x);return (1.-smoothstep(w,w+p,d))*min(1.,w/max(p*.5,1e-4));}
void main(){vec3 n=normalize(v_n);bool roof=n.z>.85;float side=dot(n.xy,vec2(-.55,.83));
  vec3 base=v_col*(.86+.42*side+.4*n.z),glow=vec3(0.);float street=exp(-v_z/16.);
  float ed=min(v_uv.x,1.-v_uv.x)*v_size.x,top=(1.-v_uv.y)*v_size.y;
  if(roof){float e=min(ed,(1.-abs(v_uv.y*2.-1.))*.5*v_size.y),p=fwidth(v_f.x)+fwidth(v_f.y);base=v_col*(.72+.16*h1(floor(v_f/9.)+v_seed));
    if(v_st!=6&&v_st!=0&&v_st!=9){base*=mix(1.,1.5,1.-smoothstep(.6,.6+p,e));}
    if(v_st==6)glow=v_lit*(min(v_size.x,v_size.y)<5.?.85:mix(.1,.95,1.-smoothstep(1.2,1.2+p,e)));if(v_st==7)glow=v_lit*.35;if(v_st==9)base*=.7+.6*h1(floor(v_f/3.));}
  else if(v_st==1)glow=windows(v_f,vec2(3.4,3.4),vec2(.42,.5),.24,.0,.16);
  else if(v_st==2){glow=windows(v_f,vec2(2.6,4.),vec2(.86,.5),.1,.17,.3);base*=.9+.2*step(.5,fract(v_f.y/4.));}
  else if(v_st==3){float seam=line(mod(v_f.x+6.,12.)-6.,.22);base*=1.-.35*seam;base*=1.+.35*line(mod(v_f.y,24.)-12.,.4);glow=windows(v_f,vec2(12.,8.),vec2(.72,.16),.1,.03,.55)*.9;}
  else if(v_st==4){base*=.82+.24*step(.5,fract(v_f.x/2.4));glow=windows(v_f,vec2(9.,7.),vec2(.5,.24),.16,.0,.25);base=mix(base,vec3(.2,.1,.05),.35*h1(floor(v_f/vec2(5.,9.))+v_seed));}
  else if(v_st==5){glow=windows(v_f,vec2(3.6,4.2),vec2(.36,.6),.3,.02,.0)*.8;base*=.88+.24*step(.4,fract(v_f.x/3.6));glow+=v_col*WARM*.55*exp(-(v_z-v_lo)/26.);}
  else if(v_st==6){float k=smoothstep(.3,.9,fwidth(v_f.y)/3.);float bars=mix(.55+.45*step(.38,fract(v_f.y/3.)),.83,k);glow=v_lit*(v_size.x>9.&&v_size.y>9.?bars:1.);base=vec3(0.);}
  else if(v_st==7){bool wide=v_seed>=128.;bool tall=!wide&&v_size.y>v_size.x*1.7;float i=mod(v_seed,wide?16.:8.);vec2 uv=vec2(v_uv.x,1.-v_uv.y);
    vec2 cell=wide?vec2(.5+mod(i,4.)*.125,floor(i/4.)*.25):tall?vec2(i*.0625,0.):vec2(mod(i,4.)*.125,.5+floor(i/4.)*.25),sz=wide?vec2(.125,.25):tall?vec2(.0625,.5):vec2(.125,.25);
    if(v_size.x<2.6)glow=v_lit*.8;else{vec3 t=texture(u_signs,cell+(.02+.96*uv)*sz).rgb;float roll=.88+.12*sin(uv.y*9.-u_time*1.6+v_seed);glow=t*roll*1.15;}base=vec3(.01);}
  else if(v_st==8){glow=windows(v_f,vec2(3.2,3.6),vec2(.6,.46),.36,.0,.28);float fl=mod(v_f.y,28.8);base*=.8+.45*step(fl,3.);glow+=v_lit*.75*line(fl-3.,.35);base*=1.-.4*line(mod(v_f.x,19.2)-9.6,.8);}
  else if(v_st==9)base*=.7+.6*h1(floor(v_f/2.5));
  else if(v_st==10)glow=v_col*WARM*.5*(.4+.6*exp(-(v_z-v_lo)/40.));
  // shop fronts: the bottom floor of every ordinary building
  if(!roof&&v_lo<.5&&v_z<5.&&(v_st==1||v_st==2||v_st==8||v_st==5)){vec2 b=vec2(v_f.x/5.5,v_z/5.);float q=h1(vec2(floor(b.x),v_seed));float k=1.-smoothstep(.3,1.2,fwidth(b.x));vec3 c=q<.3?v_lit:q<.62?WARM:q<.72?COOL:vec3(.0);glow=mix(vec3(.25)*WARM,c*step(.1,fract(b.x))*step(.16,b.y)*step(b.y,.8),k)*.95;}
  glow*=v_pow;base+=v_lit*street*.17+vec3(1.,.62,.3)*street*.06;
  vec3 c=base+glow;float far=smoothstep(1.15,2.9,v_far);c=mix(c,u_haze,far*(.72-.32*clamp(v_z/500.,0.,1.)));
  o=vec4(c,1.);}`;
const GV=`#version 300 es
precision highp float;layout(location=0) in vec2 a_q;layout(location=2) in vec4 a_p;layout(location=3) in vec4 a_c;
uniform mat4 u_m;uniform float u_curve,u_rise,u_ground;uniform vec2 u_px;uniform vec3 u_eye;out vec2 v_q;out vec4 v_c;
void main(){v_q=a_q;v_c=a_c;float r=a_p.w;vec3 p=vec3(a_p.x,a_p.y*(1.+u_curve*a_p.y),a_p.z*u_rise);
  if(u_ground>.5)gl_Position=u_m*vec4(p+vec3(a_q*r,0.),1.);else{gl_Position=u_m*vec4(p+u_eye*r*.5,1.);gl_Position.xy+=a_q*r*u_px;}}`;
const GF=`#version 300 es
precision highp float;in vec2 v_q;in vec4 v_c;uniform float u_time;out vec4 o;
void main(){float d=1.-min(1.,length(v_q));o=vec4(v_c.rgb*v_c.a*d*d*d,0.);}`;
/* ---------- adverts and company signs, drawn once onto one picture ---------- */
function signSheet(){const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d');x.fillStyle='#05060c';x.fillRect(0,0,2048,1024);
  signs(x);return c;}

let gl,prog,gprog,U,GU,mesh=[],bufs=null,gbuf=[],tex,on=false,vis=true,last=null,selBuf=null,sel=null;
const mk=(g,vs,fs)=>{const p=g.createProgram();[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]].forEach(([t,s])=>{const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw new Error('3D: '+g.getShaderInfoLog(h));g.attachShader(p,h);});g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error('3D: '+g.getProgramInfoLog(p));return p;};
const uni=(g,p,names)=>Object.fromEntries(names.map(n=>[n,g.getUniformLocation(p,'u_'+n)]));
const mul=(a,b)=>{const o=new Float64Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;};
function invert(m){const a=Array.from({length:4},(_,r)=>[m[r],m[4+r],m[8+r],m[12+r],+(r===0),+(r===1),+(r===2),+(r===3)]);
  for(let i=0;i<4;i++){let p=i;for(let r=i;r<4;r++)if(Math.abs(a[r][i])>Math.abs(a[p][i]))p=r;[a[i],a[p]]=[a[p],a[i]];const d=a[i][i];for(let k=0;k<8;k++)a[i][k]/=d;for(let r=0;r<4;r++)if(r!==i){const f=a[r][i];for(let k=0;k<8;k++)a[r][k]-=f*a[i][k];}}
  const o=new Float64Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[r][c+4];return o;}
const apply=(m,x,y,z)=>[0,1,2,3].map(r=>m[r]*x+m[4+r]*y+m[8+r]*z+m[12+r]);
const mc=maplibregl.MercatorCoordinate.fromLngLat(o,0),S=mc.meterInMercatorCoordinateUnits(),MODEL=[S,0,0,0,0,-S,0,0,0,0,S,0,mc.x,mc.y,0,1];
function inView(m,c){let L=0,R=0,B=0,T=0,N=0;const r=c.r;for(let i=0;i<8;i++){const y=c.y+(i&2?CHUNK+r:-r),p=apply(m,c.x+(i&1?CHUNK+r:-r),y*(1+CURVE*y),i&4?c.top*1.6:0);if(p[0]<-p[3])L++;if(p[0]>p[3])R++;if(p[1]<-p[3])B++;if(p[1]>p[3])T++;if(p[3]<=0)N++;}return !(L===8||R===8||B===8||T===8||N===8);}
const riseAt=(z,f)=>Math.max(0,Math.min(1,(z-f)/.5));
function bindPart(buf,m,from){gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);const q=from*SIZE,A=(l,n,t,norm,at)=>gl.vertexAttribPointer(l,n,t,norm,SIZE,q+at);
  A(2,2,gl.FLOAT,false,0);A(3,4,gl.UNSIGNED_SHORT,false,8);A(4,2,gl.SHORT,true,16);A(5,1,gl.SHORT,false,20);A(6,2,gl.UNSIGNED_BYTE,true,22);A(7,4,gl.UNSIGNED_BYTE,true,24);A(8,4,gl.UNSIGNED_BYTE,true,28);A(9,2,gl.UNSIGNED_BYTE,true,32);}
const layer={id:'city',type:'custom',renderingMode:'3d',
  onAdd(m,g){gl=g;prog=mk(g,VS,FS);gprog=mk(g,GV,GF);U=uni(g,prog,['m','rise','stretch','round','curve','w0','signs','time','haze']);GU=uni(g,gprog,['m','curve','rise','ground','px','eye','time']);
    mesh=[boxMesh(),roundMesh(8),roundMesh(32)].map(([v,ix])=>{const vao=g.createVertexArray();g.bindVertexArray(vao);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);
      g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,32,0);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,4,g.FLOAT,false,32,16);const e=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,e);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),g.STATIC_DRAW);
      for(let i=2;i<10;i++){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1);}return {vao,n:ix.length};});
    const gv=g.createVertexArray();g.bindVertexArray(gv);const qb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,qb);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);for(const i of [2,3]){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1);}mesh.glow=gv;
    bufs=parts.map(l=>l.map(p=>{if(!p.n)return null;const {data,ch}=p.pack(),b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);return {b,ch};}));parts.length=0;
    gbuf=glows.map(l=>{l.sort((a,b)=>a.k-b.k);const n=l.length,d=new Float32Array(n*8),ch=[];l.forEach((q,i)=>{d.set(q.v,i*8);let c=ch[ch.length-1];if(!c||c.k!==q.k)ch.push(c={k:q.k,from:i,n:0,top:300,r:40,x:(q.k%1000-500)*CHUNK,y:(Math.floor(q.k/1000)-500)*CHUNK});c.n++;});const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);l.length=0;return {b,ch};});
    selBuf=g.createBuffer();g.bindVertexArray(null);
    tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,signSheet());g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);},
  render(g,args){const z=map.getZoom();if(!vis||z<FROM[0])return;const m=mul(args.defaultProjectionData.mainMatrix,MODEL);last=m;const M32=new Float32Array(m);
    const c=map.getCenter(),cx=(c.lng-o[0])*MX,cy=(c.lat-o[1])*MY,w0=apply(m,cx,cy*(1+CURVE*cy),0)[3],stretch=z<13?1.55-.55*Math.max(0,(z-11.5)/1.5):1,H=map.getContainer(),t=performance.now()/1000%600;
    const ppm=512*2**z*S,eyeP=map.getPitch()*Math.PI/180,eyeB=map.getBearing()*Math.PI/180;
    const cull=ch=>ch.filter(q=>inView(m,q)),glow=(i,rise)=>{const G=gbuf[i];if(!G||z<13.2||layer.lite)return;g.useProgram(gprog);g.uniformMatrix4fv(GU.m,false,M32);g.uniform1f(GU.curve,CURVE);g.uniform1f(GU.rise,rise);g.uniform1f(GU.ground,i?0:1);g.uniform2f(GU.px,2*ppm*w0/H.clientWidth,2*ppm*w0/H.clientHeight);g.uniform3f(GU.eye,-Math.sin(eyeB)*Math.sin(eyeP),-Math.cos(eyeB)*Math.sin(eyeP),Math.cos(eyeP));
      g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);g.bindVertexArray(mesh.glow);g.bindBuffer(g.ARRAY_BUFFER,G.b);cull(G.ch).forEach(q=>{g.vertexAttribPointer(2,4,g.FLOAT,false,32,q.from*32);g.vertexAttribPointer(3,4,g.FLOAT,false,32,q.from*32+16);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,q.n);});};
    g.disable(g.CULL_FACE);g.disable(g.STENCIL_TEST);g.enable(g.DEPTH_TEST);glow(0,1);
    g.useProgram(prog);g.disable(g.BLEND);g.depthMask(true);g.uniformMatrix4fv(U.m,false,M32);g.uniform1f(U.curve,CURVE);g.uniform1f(U.w0,w0);g.uniform1f(U.stretch,stretch);g.uniform1f(U.time,layer.still?0:t);g.uniform3f(U.haze,.035,.075,.135);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,tex);g.uniform1i(U.signs,0);
    let drawn=0;for(let l=0;l<4;l++){const r=riseAt(z,FROM[l]);if(r<=0||(layer.lite&&l===2))continue;g.uniform1f(U.rise,r);bufs[l].forEach((B,k)=>{if(!B)return;g.uniform1f(U.round,k?1:0);
      // neighbouring squares sit next to each other in memory: draw them in one go
      let run=null;const flush=()=>{if(run){bindPart(B.b,mesh[k],run.from);g.drawElementsInstanced(g.TRIANGLES,mesh[k].n,g.UNSIGNED_SHORT,0,run.n);drawn+=run.n;}};cull(B.ch).forEach(q=>{if(run&&run.from+run.n===q.from)run.n+=q.n;else{flush();run={from:q.from,n:q.n};}});flush();});}
    layer.drawn=drawn;
    if(sel){g.uniform1f(U.rise,1);g.uniform1f(U.round,0);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_COLOR);g.depthMask(false);bindPart(selBuf,mesh[0],0);g.drawElementsInstanced(g.TRIANGLES,mesh[0].n,g.UNSIGNED_SHORT,0,1);}
    glow(1,riseAt(z,13.2));g.bindVertexArray(null);g.depthMask(true);g.disable(g.BLEND);}};

const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
return {STYLE,MX,MY,hex,layer,
  // one part. p: {lod,round,x,y,w,d,lo,hi,turn (radians),col,style,lit,seed,tx,ty,shear,hole,power}
  part(p){const l=parts[p.lod||0],k=p.round?(p.w>26?2:1):0;l[k].add(p.x,p.y,p.w,p.d,p.lo,p.hi,p.turn||0,p.col,STYLE[p.style||'flat'],p.lit||[90,200,230],(p.seed||0)&255,p.tx??1,p.ty??1,p.shear||0,p.hole||0,p.power??1);},
  glow(air,x,y,z,r,c,a){glows[air].push({k:(Math.floor(y/CHUNK)+500)*1000+Math.floor(x/CHUNK)+500,v:[x,y,z,r,c[0]/255,c[1]/255,c[2]/255,a]});},
  start(before){if(!(map.painter&&map.painter.context.gl instanceof WebGL2RenderingContext))throw new Error('3D needs WebGL 2');map.addLayer(layer,before);},
  show(v){vis=v;map.triggerRepaint();},
  // the ray under a point on the screen, in metres: which boxes does it hit first?
  ray(pt){if(!last)return null;const H=map.getContainer(),q=invert(last),nx=pt.x/H.clientWidth*2-1,ny=1-pt.y/H.clientHeight*2,un=z=>{const p=apply(q,nx,ny,z);return [p[0]/p[3],p[1]/p[3],p[2]/p[3]];};const a=un(-1),b=un(1);return {a,d:[b[0]-a[0],b[1]-a[1],b[2]-a[2]]};},
  hit(r,x,y,w,d,turn,lo,hi){y=y*(1+CURVE*y);const c=Math.cos(turn),s=Math.sin(turn),ox=r.a[0]-x,oy=r.a[1]-y,O=[ox*c+oy*s,-ox*s+oy*c,r.a[2]],V=[r.d[0]*c+r.d[1]*s,-r.d[0]*s+r.d[1]*c,r.d[2]],A=[-w/2,-d/2,lo],B=[w/2,d/2,hi];let t0=0,t1=1;
    for(let i=0;i<3;i++){if(Math.abs(V[i])<1e-9){if(O[i]<A[i]||O[i]>B[i])return null;continue;}let p=(A[i]-O[i])/V[i],q=(B[i]-O[i])/V[i];if(p>q)[p,q]=[q,p];t0=Math.max(t0,p);t1=Math.min(t1,q);if(t0>t1)return null;}return t0;},
  select(b,c){if(b){const p=list();p.add(b.x,b.y,b.w+4,b.d+4,0,b.h+3,b.turn,[0,0,0],STYLE.neon,c,0,1,1,0,0,.34);gl.bindBuffer(gl.ARRAY_BUFFER,selBuf);gl.bufferData(gl.ARRAY_BUFFER,p.pack().data,gl.DYNAMIC_DRAW);}sel=b||null;map.triggerRepaint();}};
};
