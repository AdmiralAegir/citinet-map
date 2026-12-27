/* Draws the 3D city straight on the graphics card: lit windows, neon, streets and haze.
   city3d.js decides what gets built; this file only knows boxes, round shapes, beams and lights. */
window.CITINET_RENDER=function(map,o){
"use strict";
const LAT=o[1]*Math.PI/180,MY=111320,MX=MY*Math.cos(LAT),CURVE=Math.tan(LAT)/(2*6378137),CHUNK=1000;
const STYLE={flat:0,home:1,office:2,mono:3,works:4,stone:5,neon:6,deck:7,block:8,green:9,float:10,rows:11,wall:12,houses:13};
// lod: 0 = towers and landmarks (always), 1 = ordinary buildings, 2 = details you only see up close, 3 = the smaller parts of ordinary buildings, 4 = parked cars and other small street things
const FROM=[11.2,11.5,14.1,12.7,14.9],GROUND=13.1,SIZE=36;
/* Rules for iPhones, whose graphics layer (Metal) has expensive detours. No `flat` in the shaders: with it, the phone rewrites the corner list for every draw call.
   Every value in a buffer starts at a multiple of 4 bytes: otherwise the phone converts the whole buffer first. And few draw calls: the streets are one. */

/* ---------- a growing list of parts ---------- */
const keyOf=(x,y)=>(Math.floor(y/CHUNK)+500)*1000+Math.floor(x/CHUNK)+500;
function list(){let n=0,cap=256,ab=new ArrayBuffer(cap*SIZE),f=new Float32Array(ab),u=new Uint16Array(ab),s=new Int16Array(ab),b=new Uint8Array(ab);
  return {get n(){return n;},add(x,y,w,d,lo,hi,turn,col,style,lit,seed,tx,ty,shear,hole,power){
    if(n===cap){cap*=2;const q=new ArrayBuffer(cap*SIZE);new Uint8Array(q).set(b);ab=q;f=new Float32Array(ab);u=new Uint16Array(ab);s=new Int16Array(ab);b=new Uint8Array(ab);}
    const i=n*SIZE,h=i/2,q=i/4;f[q]=x;f[q+1]=y;u[h+4]=Math.min(65535,w*10);u[h+5]=Math.min(65535,d*10);u[h+6]=Math.max(0,lo*10);u[h+7]=Math.max(0,hi*10);
    s[h+8]=Math.cos(turn)*32767;s[h+9]=Math.sin(turn)*32767;b[i+20]=col[0];b[i+21]=col[1];b[i+22]=col[2];b[i+23]=style;b[i+24]=lit[0];b[i+25]=lit[1];b[i+26]=lit[2];b[i+27]=seed;
    b[i+28]=Math.min(255,Math.round(tx*127));b[i+29]=Math.min(255,Math.round(ty*127));b[i+30]=hole*255;b[i+31]=power*127;f[q+8]=shear;n++;},
    whole(){return b.subarray(0,n*SIZE);},
    // put parts of the same square kilometre together, so squares out of view can be skipped
    pack(){const key=new Uint32Array(n),ord=new Uint32Array(n),out=new Uint8Array(n*SIZE),ch=[];for(let i=0;i<n;i++){key[i]=keyOf(f[i*SIZE/4],f[i*SIZE/4+1]);ord[i]=i;}ord.sort((a,c)=>key[a]-key[c]||a-c);
      for(let i=0;i<n;i++){const j=ord[i];out.set(b.subarray(j*SIZE,j*SIZE+SIZE),i*SIZE);const k=key[j];let c=ch[ch.length-1];if(!c||c.k!==k)ch.push(c={k,from:i,n:0,top:0,x:(k%1000-500)*CHUNK,y:(Math.floor(k/1000)-500)*CHUNK,r:0});c.n++;c.top=Math.max(c.top,u[j*SIZE/2+7]/10);c.r=Math.max(c.r,u[j*SIZE/2+4]/20);}return {data:out,ch};}};}
const fresh=()=>FROM.map(()=>[list(),list(),list()]);let parts=fresh();// [lod][box, small round, big round]
let glows=[[],[]];// [on the ground, in the air]
/* The whole city is kept as plain masses (lod 0, 1 and 3). Everything small is built per square kilometre, only around where you look, and thrown away again:
   that is what keeps a phone from running out of memory. `take` says which lods are being collected right now */
let take=[1,1,0,1,0],lights=false;
/* ---------- the ground: streets, squares and the waterfront, as flat strips from one point to another ----------
   kind: 0 pavement, 1 side street, 2 avenue, 3 crossing, 4 quay, 5 light on the water, 6 square, 7 ball court, 8 parking, 9 garden, 10 yard */
let strips=[];const strip=(a,b,w,kind,c,off,seed)=>strips.push({o:[5,4,0,10,9,8,7,6,1,2,3].indexOf(kind),v:[a[0],a[1],b[0],b[1],w,kind,off||0,seed||0,c[0]/255,c[1]/255,c[2]/255,0]});
const RV=`#version 300 es
precision highp float;layout(location=0) in vec2 a_q;layout(location=2) in vec4 a_ab;layout(location=3) in vec4 a_w;layout(location=4) in vec4 a_c;
uniform mat4 u_m;uniform float u_curve,u_w0;out vec2 v_p;out vec3 v_c;out float v_len,v_w,v_far,v_off,v_seed,v_kd;
void main(){vec2 d=a_ab.zw-a_ab.xy;float l=max(length(d),.01);d/=l;vec2 n=vec2(-d.y,d.x);v_kd=a_w.y;int k=int(a_w.y+.5);float ex=k<3?a_w.x*.5:k==4?2.:0.;
  float u=a_q.x*.5+.5;u=mix(-ex,l+ex,u);vec2 p=a_ab.xy+d*u+n*a_q.y*a_w.x*.5;v_p=vec2(u,a_q.y*a_w.x*.5);v_len=l;v_w=a_w.x;v_off=a_w.z;v_seed=a_w.w;v_c=a_c.rgb;gl_Position=u_m*vec4(p.x,p.y*(1.+u_curve*p.y),0.,1.);v_far=gl_Position.w/u_w0;}`;
const RF=`#version 300 es
precision highp float;precision highp int;in vec2 v_p;in vec3 v_c;in float v_len,v_w,v_far,v_off,v_seed,v_kd;int v_k;uniform float u_time,u_a;uniform vec3 u_haze;out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float line(float x,float w){float d=abs(x),p=fwidth(x);return (1.-smoothstep(w,w+p,d))*min(1.,w/max(p*.5,1e-4));}
const vec3 LAMP=vec3(1.,.66,.36);
void main(){v_k=int(v_kd+.5);float hw=v_w*.5,s=v_p.x+v_off,e=hw-abs(v_p.y),px=max(fwidth(v_p.x),fwidth(v_p.y)),near=1.-smoothstep(.8,3.,px);vec3 c;float a=1.;bool body=v_p.x>=0.&&v_p.x<=v_len;
  if(v_k==0){c=vec3(.066,.08,.108);float t=line(fract(s/3.)*3.-1.5,.06)+line(fract(v_p.y/1.5)*1.5-.75,.05);c*=1.-.35*t*near;c+=v_c*.05;}
  else if(v_k==1||v_k==2){// wet tarmac: it catches the light of the shops along both sides
    c=vec3(.026,.032,.046)*(.8+.5*ns(vec2(s,v_p.y)*.6)*near);float wet=ns(vec2(s*.12,v_p.y*.5+v_seed));float sh=smoothstep(hw,0.,e);c+=v_c*(.10*sh+.34*sh*wet*wet+.035);
    float gap=v_k==2?34.:46.,i=floor(s/gap),side=mod(i,2.)*2.-1.;vec2 q=vec2(s-(i+.5)*gap,v_p.y-side*(hw-1.));float r2=dot(q,q);c+=LAMP*(.30*exp(-r2/85.)+.55*exp(-r2/7.));
    if(body){if(v_k==2){float d=step(.5,fract(s/9.));c+=vec3(.5,.55,.62)*.5*near*d*line(abs(v_p.y)-hw*.5,.13);c+=v_c*.55*line(abs(v_p.y)-.35,.12);}else c+=vec3(.4,.45,.52)*.3*near*step(.62,fract(s/7.))*line(v_p.y,.1);}
    c+=v_c*.5*line(e-.28,.16)*(v_k==2?1.:.55);}// a strip of light in the kerb
  else if(v_k==3){float x=min(v_p.x,v_len-v_p.x),y=e;c=vec3(.03,.037,.053);float zx=step(x,4.)*step(.5,fract(v_p.y/1.5))*step(4.2,y),zy=step(y,4.)*step(.5,fract(v_p.x/1.5))*step(4.2,x);float z=mix((zx+zy),(step(x,4.)+step(y,4.))*.4,1.-near);c+=mix(vec3(.5,.55,.6),v_c,.45)*.62*z;c+=v_c*.05+LAMP*.12*exp(-min(dot(v_p-vec2(0,hw),v_p-vec2(0,hw)),dot(v_p-vec2(v_len,-hw),v_p-vec2(v_len,-hw)))/60.);}
  else if(v_k==4){c=vec3(.085,.1,.13);c*=1.-.4*near*line(fract(s/6.)*6.-3.,.12);c+=v_c*.6*line(v_p.y+hw-.7,.3);float g=26.,q=(fract(s/g)-.5)*g;c+=LAMP*(.5*exp(-(q*q+v_p.y*v_p.y)/14.)+.8*exp(-(q*q+v_p.y*v_p.y)/1.6));}
  else if(v_k==5){float g=26.,q=(fract(s/g)-.5)*g,d=-v_p.y;if(d<0.||!body)discard;float f=1.-d/hw;float w=.55+.45*sin(d*1.3-u_time*1.1+ns(vec2(s*.25,d*.3))*7.);c=(LAMP*.42*exp(-q*q/(5.+d*.5))+v_c*.2*ns(vec2(s*.05,3.)))*f*f*mix(.7,w,near);a=0.;}
  else{vec2 q=v_p-vec2(v_len*.5,0.);float b=min(min(v_p.x,v_len-v_p.x),e);vec3 pave=vec3(.06,.073,.1);
    if(v_k==6){vec2 g=abs(fract(q/6.)-.5)*6.;c=pave*(.8+.35*h1(floor(q/6.)+v_seed));c+=v_c*.42*near*(line(g.x-2.95,.05)+line(g.y-2.95,.05));float r=length(q);c+=v_c*(.75*line(r-min(hw,v_len*.5)*.62,.22)+.4*line(r-min(hw,v_len*.5)*.4,.14));}
    else if(v_k==7){c=mix(vec3(.05,.075,.12),vec3(.13,.05,.04),step(v_seed,.5));float w=.09;float x=abs(q.x),L=v_len*.5-1.6,H=hw-1.4;float m=line(b-1.5,w)+line(q.x,w)*step(abs(q.y),H)+line(length(q)-1.8,w)+line(length(vec2(x-L+1.5,q.y))-6.2,w)*step(x,L)+line(abs(q.y)-2.4,w)*step(L-5.8,x)*step(x,L)+line(x-L+5.8,w)*step(abs(q.y),2.4);c+=mix(vec3(.8),v_c,.35)*min(m,1.)*.75;c+=LAMP*.12;}
    else if(v_k==8){c=vec3(.036,.043,.06);c+=vec3(.5,.55,.6)*.6*near*line(fract(v_p.x/2.7)*2.7-1.35,.07)*step(2.5,abs(v_p.y))*step(b,99.);c+=LAMP*.22*exp(-dot(q,q)/90.);}
    else if(v_k==9){c=vec3(.028,.058,.044)*(.7+.7*ns(q*.5));c=mix(c,vec3(.09,.085,.075),line(abs(q.y+sin(q.x*.25)*1.5),.8)*.8);c+=vec3(.2,.9,.6)*.09*smoothstep(.72,.95,ns(q*.35+v_seed*9.));}
    else c=vec3(.05,.048,.045)*(.6+.8*ns(q*.4+v_seed*7.));
    c+=v_c*.3*line(b-.25,.16);}
  float far=smoothstep(1.15,2.9,v_far);if(v_k!=5)c=mix(c,u_haze*a,far*.6);else c*=1.-far;o=vec4(c,a)*u_a;}`;
/* ---------- shapes ---------- */
function boxMesh(){const v=[],ix=[];const face=(p,n)=>{const k=v.length/8;p.forEach((q,i)=>v.push(...q,0,...n,[-.5,.5,.5,-.5][i]));ix.push(k,k+1,k+2,k,k+2,k+3);};const h=.5;
  face([[-h,-h,0],[h,-h,0],[h,-h,1],[-h,-h,1]],[0,-1,0]);face([[h,-h,0],[h,h,0],[h,h,1],[h,-h,1]],[1,0,0]);face([[h,h,0],[-h,h,0],[-h,h,1],[h,h,1]],[0,1,0]);face([[-h,h,0],[-h,-h,0],[-h,-h,1],[-h,h,1]],[-1,0,0]);face([[-h,-h,1],[h,-h,1],[h,h,1],[-h,h,1]],[0,0,1]);return [v,ix];}
function roundMesh(n,open=true){const v=[],ix=[],q=(a,b,c,d)=>{const k=v.length/8;v.push(...a,...b,...c,...d);ix.push(k,k+1,k+2,k,k+2,k+3);};
  for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,A=[Math.cos(a)/2,Math.sin(a)/2],B=[Math.cos(b)/2,Math.sin(b)/2],u=i/n,w=(i+1)/n;
    q([...A,0,0,A[0]*2,A[1]*2,0,u],[...B,0,0,B[0]*2,B[1]*2,0,w],[...B,1,0,B[0]*2,B[1]*2,0,w],[...A,1,0,A[0]*2,A[1]*2,0,u]);
    if(!open){q([...A,1,0,0,0,1,u],[...B,1,0,0,0,1,w],[0,0,1,0,0,0,1,w],[0,0,1,0,0,0,1,u]);continue;}// solid: no inside
    q([...B,0,1,-B[0]*2,-B[1]*2,0,w],[...A,0,1,-A[0]*2,-A[1]*2,0,u],[...A,1,1,-A[0]*2,-A[1]*2,0,u],[...B,1,1,-B[0]*2,-B[1]*2,0,w]);
    q([...A,1,1,0,0,1,u],[...A,1,0,0,0,1,u],[...B,1,0,0,0,1,w],[...B,1,1,0,0,1,w]);}
  return [v,ix];}

const VS=`#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec4 a_v;layout(location=1) in vec4 a_n;
layout(location=2) in vec2 a_pos;layout(location=3) in vec4 a_size;layout(location=4) in vec2 a_dir;layout(location=5) in vec4 a_col;layout(location=6) in vec4 a_lit;layout(location=7) in vec4 a_tx;layout(location=8) in float a_sh;
#define a_tp a_tx.xy
#define a_ex a_tx.zw
uniform mat4 u_m;uniform float u_rise,u_stretch,u_round,u_curve,u_w0;
out vec2 v_f,v_uv,v_size;out vec3 v_n,v_col,v_lit;out float v_z,v_lo,v_far,v_pow,v_kind,v_sd;
void main(){vec2 size=a_size.xy*6553.5;float lo=a_size.z*6553.5,hi=a_size.w*6553.5;vec2 t=mix(vec2(1.),a_tp*2.007874,a_v.z);
  vec2 q=a_v.xy*size*t*mix(1.,a_ex.x,a_v.w);vec2 w=a_pos+vec2(q.x*a_dir.x-q.y*a_dir.y,q.x*a_dir.y+q.y*a_dir.x);
  float z=mix(lo,hi,a_v.z)+a_v.x*a_sh;vec3 n=a_n.xyz;
  if(n.z<.5){vec2 lean=(1.-a_tp*2.007874)*size*.5/max(hi-lo,.1);n=normalize(vec3(n.xy,max(0.,dot(abs(n.xy),lean))));}
  v_n=vec3(n.x*a_dir.x-n.y*a_dir.y,n.x*a_dir.y+n.y*a_dir.x,n.z);
  float fw=u_round>.5?size.x*3.1416:(abs(a_n.x)>.5?size.y:size.x);
  v_f=a_n.z>.5?q:vec2(a_n.w*fw,z);v_uv=a_n.z>.5?a_v.xy+.5:vec2(u_round>.5?fract(a_n.w*3.):a_n.w+.5,a_v.z);v_size=a_n.z>.5?size*a_tp*2.007874:vec2(fw,hi-lo);
  v_kind=a_col.a*255.;v_sd=a_lit.a*255.;v_col=a_col.rgb;v_lit=a_lit.rgb;v_z=z;v_lo=lo;v_pow=a_ex.y*2.007874;
  gl_Position=u_m*vec4(w.x,w.y*(1.+u_curve*w.y),z*u_rise*u_stretch,1.);v_far=gl_Position.w/u_w0;}`;
const FS=`#version 300 es
precision highp float;precision highp int;
in vec2 v_f,v_uv,v_size;in vec3 v_n,v_col,v_lit;in float v_z,v_lo,v_far,v_pow,v_kind,v_sd;int v_st;float v_seed;
uniform float u_time,u_calm;uniform vec3 u_haze;out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
const vec3 WARM=vec3(1.,.74,.42),COOL=vec3(.66,.86,1.);
// a wall of windows. c = size of one window bay in metres, s = how much of it is glass, p = how many are lit, rows = how many floors are lit all along
vec3 windows(vec2 f,vec2 c,vec2 s,float p,float rows,float tint){
  // seen from far away, one light stands for a group of windows, so the city keeps sparkling instead of turning into mush
  vec2 w=max(fwidth(f),vec2(1e-4));float lv=max(0.,ceil(log2(max(w.x/c.x,w.y/c.y)*2.4)));c*=exp2(lv);vec2 g=f/c,id=floor(g),r=g-id,px=w/c;
  if(lv>0.)s=mix(s,vec2(.62,.5),.7);p*=(lv>0.?.85:1.)*(1.-.62*u_calm);rows*=1.-.5*u_calm;
  vec2 a=smoothstep(.5-.5*s-px*.5,.5-.5*s+px*.5,r)*(1.-smoothstep(.5+.5*s-px*.5,.5+.5*s+px*.5,r));id+=lv*31.;
  float q=h1(id+v_seed*13.),row=h1(vec2(id.y*3.1,v_seed*7.));float on=max(step(q,p),step(row,rows)*step(q,.86));
  float tone=h1(id.yx*1.7+v_seed*3.+9.);vec3 c1=tone<tint?v_lit:tone<tint+(1.-tint)*.62?WARM:COOL;
  return c1*on*a.x*a.y*(.35+.75*h1(id+4.));}
float line(float x,float w){float d=abs(x),p=fwidth(x);return (1.-smoothstep(w,w+p,d))*min(1.,w/max(p*.5,1e-4));}
// some houses are asleep, some are having a party
float awake(float id){float q=h1(vec2(id+.5,v_seed+17.));return q<.3?.22:q<.8?.85:1.55;}
// a street wall is one mass; every house along it gets its own tone
vec3 lots(float id){float q=h1(vec2(id,v_seed+3.)),t=h1(vec2(id,v_seed+9.));return (.7+.6*q)*mix(vec3(1.12,.98,.88),vec3(.88,1.,1.14),t);}
void main(){v_st=int(v_kind+.5);v_seed=floor(v_sd+.5);vec3 n=normalize(v_n);bool roof=n.z>.85;float side=dot(n.xy,vec2(-.55,.83));
  vec3 base=v_col*(.86+.42*side+.4*n.z),glow=vec3(0.);float street=exp(-v_z/16.);
  float ed=min(v_uv.x,1.-v_uv.x)*v_size.x,top=(1.-v_uv.y)*v_size.y;
  if(roof){float e=min(ed,(1.-abs(v_uv.y*2.-1.))*.5*v_size.y),p=fwidth(v_f.x)+fwidth(v_f.y);base=v_col*(.72+.16*h1(floor(v_f/9.)+v_seed));
    if(v_st!=6&&v_st!=0&&v_st!=9&&v_st<11){base*=mix(1.,1.5,1.-smoothstep(.6,.6+p,e));}
    if(v_st>=11){float lw=v_st==11?7.5:v_st==12?18.:13.,x=v_f.x+v_size.x*.5,id=floor(x/lw),r=fract(x/lw),near=1.-smoothstep(1.,3.5,fwidth(x));base=v_col*.74*lots(id);base*=1.+near*(.5*line((abs(r-.5)-.5)*lw,.2)-.25*step(.5,h1(floor(v_f/2.6)+id))*step(.7,h1(floor(v_f/vec2(5.2,2.6))+id)));
      if(v_st==13){base*=v_f.y>0.?1.25:.8;base=mix(base,vec3(.018,.034,.032),smoothstep(.7,.72,r));}}
    if(v_st==6)glow=v_lit*(min(v_size.x,v_size.y)<5.?.85:mix(.1,.95,1.-smoothstep(1.2,1.2+p,e)));if(v_st==9)base*=.7+.6*h1(floor(v_f/3.));
    if(v_st==7){float p2=fwidth(v_f.y),k=1.-smoothstep(1.,4.,p2);base=v_col*.8;glow+=vec3(.55,.6,.7)*.5*k*line(abs(v_f.y)-v_size.y*.17,.14)*step(.45,fract(v_f.x/11.));
      float lane=sign(v_f.y),run=fract((v_f.x*lane-u_time*17.)/74.+h1(vec2(lane,v_seed)));glow+=(lane>0.?vec3(1.,.86,.66):vec3(1.,.2,.12))*.75*exp(-run*9.)*line(abs(v_f.y)-v_size.y*.27,.9);glow+=v_lit*.05;}}
  else if(v_st==1)glow=windows(v_f,vec2(3.4,3.4),vec2(.42,.5),.24,.0,.16);
  else if(v_st==2){glow=windows(v_f,vec2(2.6,4.),vec2(.86,.5),.1,.17,.3);base*=.9+.2*step(.5,fract(v_f.y/4.));}
  else if(v_st==3){float seam=line(mod(v_f.x+6.,12.)-6.,.22);base*=1.-.35*seam;base*=1.+.35*line(mod(v_f.y,24.)-12.,.4);glow=windows(v_f,vec2(12.,8.),vec2(.72,.16),.1,.03,.55)*.9;}
  else if(v_st==4){base*=.82+.24*step(.5,fract(v_f.x/2.4));glow=windows(v_f,vec2(9.,7.),vec2(.5,.24),.16,.0,.25);base=mix(base,vec3(.2,.1,.05),.35*h1(floor(v_f/vec2(5.,9.))+v_seed));}
  else if(v_st==5){glow=windows(v_f,vec2(3.6,4.2),vec2(.36,.6),.3,.02,.0)*.8;base*=.88+.24*step(.4,fract(v_f.x/3.6));glow+=v_col*WARM*.55*exp(-(v_z-v_lo)/26.);}
  else if(v_st==6){float k=smoothstep(.3,.9,fwidth(v_f.y)/3.);float bars=mix(.55+.45*step(.38,fract(v_f.y/3.)),.83,k);glow=v_lit*(v_size.x>9.&&v_size.y>9.?bars:1.);base=vec3(0.);}
  else if(v_st==8){glow=windows(v_f,vec2(3.2,3.6),vec2(.6,.46),.36,.0,.28);float fl=mod(v_f.y,28.8);base*=.8+.45*step(fl,3.);glow+=v_lit*.75*line(fl-3.,.35);base*=1.-.4*line(mod(v_f.x,19.2)-9.6,.8);}
  else if(v_st>=11){float lw=v_st==11?7.5:v_st==12?18.:13.,x=v_f.x+v_size.x*.5,id=floor(x/lw),r=fract(x/lw);base*=lots(id);base*=1.-.45*line((abs(r-.5)-.5)*lw,.16);
    glow=v_st==12?windows(v_f,vec2(3.,3.4),vec2(.5,.52),.3,.0,.2):windows(v_f,vec2(2.5,3.4),vec2(.42,.5),.24,.0,.12);glow*=awake(id);if(v_st==12)base*=1.+.45*(1.-smoothstep(1.,1.3,top))*(1.-smoothstep(.5,2.,fwidth(v_f.y)));
    if(v_st==13){float gap=smoothstep(.7,.72,r);base=mix(base,vec3(.02,.035,.035),gap);glow*=1.-gap;}}
  else if(v_st==9)base*=.7+.6*h1(floor(v_f/2.5));
  else if(v_st==10)glow=v_col*WARM*.5*(.4+.6*exp(-(v_z-v_lo)/40.));
  // shop fronts: the bottom floor of every ordinary building
  if(!roof&&v_lo<.5&&v_z<5.&&(v_st==1||v_st==2||v_st==8||v_st==5||v_st==12)){vec2 b=vec2(v_f.x/5.5,v_z/5.);float q=h1(vec2(floor(b.x),v_seed));float k=1.-smoothstep(.3,1.2,fwidth(b.x));vec3 c=q<.3?v_lit:q<.62?WARM:q<.72?COOL:vec3(.0);glow=mix(vec3(.25)*WARM,c*step(.1,fract(b.x))*step(.16,b.y)*step(b.y,.8),k)*.95;}
  if(!roof&&v_st>0&&v_st<9&&v_st!=6&&v_st!=7&&v_z>5.)glow*=mix(awake(floor(v_f.y/30.)),1.,.45);
  glow*=v_pow;base+=v_lit*street*.17+vec3(1.,.62,.3)*street*.06;
  // from high up: darker walls and fewer, brighter lights, so towers, streets and names stand out. The zone still tints its roofs
  float low=u_calm*(1.-smoothstep(22.,75.,v_z));
  base=mix(base,base*.55+v_lit*.05+(roof?v_lit*.035:vec3(0.)),u_calm);base=mix(base,vec3(.022,.032,.052)+v_lit*(roof?.075:.05),low*.72);glow*=1.-.6*low;
  // the taller, the more it catches the zone's light: from high up the skyline shows as a glowing mountain
  base+=mix(v_lit,vec3(.7,.85,1.),.35)*u_calm*smoothstep(60.,330.,v_z)*(roof?.42:.15+.12*max(side,0.));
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
let gl,prog,gprog,U,GU,mesh=[],bufs=null,gbuf=null,moveBuf=null,movers=null,on=false,vis=true,last=null,selBuf=null,sel=null;
const mk=(g,vs,fs)=>{const p=g.createProgram();[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]].forEach(([t,s])=>{const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw new Error('3D: '+g.getShaderInfoLog(h));g.attachShader(p,h);});g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error('3D: '+g.getProgramInfoLog(p));return p;};
const uni=(g,p,names)=>Object.fromEntries(names.map(n=>[n,g.getUniformLocation(p,'u_'+n)]));
const mul=(a,b)=>{const o=new Float64Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;};
function invert(m){const a=Array.from({length:4},(_,r)=>[m[r],m[4+r],m[8+r],m[12+r],+(r===0),+(r===1),+(r===2),+(r===3)]);
  for(let i=0;i<4;i++){let p=i;for(let r=i;r<4;r++)if(Math.abs(a[r][i])>Math.abs(a[p][i]))p=r;[a[i],a[p]]=[a[p],a[i]];const d=a[i][i];for(let k=0;k<8;k++)a[i][k]/=d;for(let r=0;r<4;r++)if(r!==i){const f=a[r][i];for(let k=0;k<8;k++)a[r][k]-=f*a[i][k];}}
  const o=new Float64Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[r][c+4];return o;}
const apply=(m,x,y,z)=>[0,1,2,3].map(r=>m[r]*x+m[4+r]*y+m[8+r]*z+m[12+r]);
const mc=maplibregl.MercatorCoordinate.fromLngLat(o,0),S=mc.meterInMercatorCoordinateUnits(),MODEL=[S,0,0,0,0,-S,0,0,0,0,S,0,mc.x,mc.y,0,1];
function inView(m,c){let L=0,R=0,B=0,T=0,N=0;const r=c.r;for(let i=0;i<8;i++){const y=c.y+(i&2?CHUNK+r:-r),p=apply(m,c.x+(i&1?CHUNK+r:-r),y*(1+CURVE*y),i&4?c.top*1.6:0);if(p[0]<-p[3])L++;if(p[0]>p[3])R++;if(p[1]<-p[3])B++;if(p[1]>p[3])T++;if(p[3]<=0)N++;}return !(L===8||R===8||B===8||T===8||N===8);}
// how far away a kind of part is still drawn (1 = the middle of the screen). A phone looks less far
const far=(l,z)=>l===3?(layer.phone?(z<14?1.15:1.7):2.2):layer.phone?(z<13?(l===1?1.3:3):2.6):z>13.5?3.4:7;
const riseAt=(z,f)=>Math.max(0,Math.min(1,(z-f)/.5));
function bindPart(buf,m,from){gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);const q=from*SIZE,A=(l,n,t,norm,at)=>gl.vertexAttribPointer(l,n,t,norm,SIZE,q+at);
  A(2,2,gl.FLOAT,false,0);A(3,4,gl.UNSIGNED_SHORT,true,8);A(4,2,gl.SHORT,true,16);A(5,4,gl.UNSIGNED_BYTE,true,20);A(6,4,gl.UNSIGNED_BYTE,true,24);A(7,4,gl.UNSIGNED_BYTE,true,28);A(8,1,gl.FLOAT,false,32);}
function camera(args){const m=mul(args.defaultProjectionData.mainMatrix,MODEL);const c=map.getCenter(),cx=(c.lng-o[0])*MX,cy=(c.lat-o[1])*MY;return {m,w0:apply(m,cx,cy*(1+CURVE*cy),0)[3]};}
let rprog,RU,rvao;
const up=(g,data)=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);return b;};
const packParts=p=>{if(!p.n)return null;const {data,ch}=p.pack();return {b:up(gl,data),ch};};
const glowData=l=>{const d=new Float32Array(l.length*8);l.forEach((q,i)=>d.set(q.v,i*8));return d;};
const packGlows=l=>{l.sort((a,b)=>a.k-b.k);const ch=[];l.forEach((q,i)=>{let c=ch[ch.length-1];if(!c||c.k!==q.k)ch.push(c={k:q.k,from:i,n:0,top:300,r:40,x:(q.k%1000-500)*CHUNK,y:(Math.floor(q.k/1000)-500)*CHUNK});c.n++;});return {b:up(gl,glowData(l)),ch};};
/* one square kilometre of detail */
const squares=new Map();// 'g'+key = the ground, 'd'+key = everything small on it
function square(id,k,fn){const keep=[parts,strips,glows,take,lights];parts=fresh();strips=[];glows=[[],[]];take=[1,1,1,1,1];lights=true;let q=null;
  try{fn(mask=>{take=mask;});const box=(top,r)=>[{k,from:0,n:0,top,r,x:(k%1000-500)*CHUNK,y:(Math.floor(k/1000)-500)*CHUNK}];q={id,k,born:performance.now(),box:box(id[0]==='g'?1:260,id[0]==='g'?250:130)[0],bytes:0,parts:parts.map(l=>l.map(p=>{if(!p.n)return null;const w=p.whole();q_bytes+=w.byteLength;return {b:up(gl,w),n:p.n};}))};
    if(id[0]==='g'){q.strips=strips;ground.dirty=true;q_bytes+=strips.length*48;}
    q.glow=glows.map(l=>{if(!l.length)return null;const d=glowData(l);q_bytes+=d.byteLength;return {b:up(gl,d),n:l.length};});q.bytes=q_bytes;q_bytes=0;squares.set(id,q);}
  finally{[parts,strips,glows,take,lights]=keep;}map.triggerRepaint();return q;}
let q_bytes=0;const FRONTSIDE=0;
function drop(id){const q=squares.get(id);if(!q)return;squares.delete(id);[...q.parts.flat(),...q.glow].forEach(p=>p&&gl.deleteBuffer(p.b));if(q.strips)ground.dirty=true;}
// all streets on screen in one buffer, painted from the bottom up: pavements, then side streets, avenues and crossings, so junctions join by themselves
const ground={dirty:false,n:0,b:null,at:0};
function pour(){const all=[];squares.forEach(q=>q.strips&&all.push(q.strips));const flat=all.flat().sort((a,b)=>a.o-b.o),d=new Float32Array(flat.length*12);flat.forEach((p,i)=>d.set(p.v,i*12));if(!ground.b)ground.b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ground.b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);ground.n=flat.length;ground.dirty=false;ground.at=performance.now();}
const age=q=>{const a=Math.min(1,(performance.now()-q.born)/450);if(a<1)map.triggerRepaint();return a;};
const groundLayer={id:'city-ground',type:'custom',renderingMode:'2d',
  onAdd(m,g){rprog=mk(g,RV,RF);RU=uni(g,rprog,['m','curve','w0','time','haze','a']);const vao=g.createVertexArray();g.bindVertexArray(vao);const q=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,q);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);for(const i of [2,3,4]){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1);}
    g.bindVertexArray(null);rvao=vao;},
  render(g,args){const z=map.getZoom(),a=Math.max(0,Math.min(1,(z-GROUND)/.6));if(!vis||a<=0||layer.bare)return;if(ground.dirty){if(performance.now()-ground.at>180)pour();else map.triggerRepaint();}if(!ground.n)return;const {m,w0}=camera(args);g.useProgram(rprog);g.uniformMatrix4fv(RU.m,false,new Float32Array(m));g.uniform1f(RU.curve,CURVE);g.uniform1f(RU.w0,w0);g.uniform1f(RU.time,layer.still?0:performance.now()/1000%600);g.uniform3f(RU.haze,.035,.075,.135);
    g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.disable(g.STENCIL_TEST);g.depthMask(false);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.bindVertexArray(rvao);
    g.uniform1f(RU.a,a);g.bindBuffer(g.ARRAY_BUFFER,ground.b);for(let i=0;i<3;i++)g.vertexAttribPointer(2+i,4,g.FLOAT,false,48,i*16);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,ground.n);
    g.bindVertexArray(null);g.depthMask(true);g.enable(g.DEPTH_TEST);}};
const layer={id:'city',type:'custom',renderingMode:'3d',
  onAdd(m,g){gl=g;prog=mk(g,VS,FS);gprog=mk(g,GV,GF);U=uni(g,prog,['m','rise','stretch','round','curve','w0','time','haze','calm']);GU=uni(g,gprog,['m','curve','rise','ground','px','eye','time']);
    mesh=[boxMesh(),roundMesh(8,false),roundMesh(28)].map(([v,ix])=>{const vao=g.createVertexArray();g.bindVertexArray(vao);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);
      g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,32,0);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,4,g.FLOAT,false,32,16);const e=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,e);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),g.STATIC_DRAW);
      for(let i=2;i<9;i++){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1);}return {vao,n:ix.length};});
    const gv=g.createVertexArray();g.bindVertexArray(gv);const qb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,qb);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);for(const i of [2,3]){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1);}mesh.glow=gv;
    bufs=[parts.map(l=>l.map(packParts))];parts=fresh();gbuf=glows.map(packGlows);glows=[[],[]];moveBuf=g.createBuffer();
    selBuf=g.createBuffer();g.bindVertexArray(null);},
  render(g,args){const z=map.getZoom();if(!vis||z<FROM[0])return;const m=mul(args.defaultProjectionData.mainMatrix,MODEL);last=m;const M32=new Float32Array(m);
    const c=map.getCenter(),cx=(c.lng-o[0])*MX,cy=(c.lat-o[1])*MY,w0=apply(m,cx,cy*(1+CURVE*cy),0)[3],stretch=z<13?1.55-.55*Math.max(0,(z-11.5)/1.5):1,H=map.getContainer(),t=performance.now()/1000%600;
    const ppm=512*2**z*S,eyeP=map.getPitch()*Math.PI/180,eyeB=map.getBearing()*Math.PI/180;
    const cull=ch=>ch.filter(q=>inView(m,q)),near=[...squares.values()].filter(q=>q.id[0]==='d'&&inView(m,q.box)),glow=(i,rise)=>{if(z<13.2||layer.lite)return;g.useProgram(gprog);g.uniformMatrix4fv(GU.m,false,M32);g.uniform1f(GU.curve,CURVE);g.uniform1f(GU.rise,rise);g.uniform1f(GU.ground,i?0:1);g.uniform2f(GU.px,2*ppm*w0/H.clientWidth,2*ppm*w0/H.clientHeight);g.uniform3f(GU.eye,-Math.sin(eyeB)*Math.sin(eyeP),-Math.cos(eyeB)*Math.sin(eyeP),Math.cos(eyeP));
      g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);g.bindVertexArray(mesh.glow);const draw=(b,from,n)=>{g.bindBuffer(g.ARRAY_BUFFER,b);g.vertexAttribPointer(2,4,g.FLOAT,false,32,from*32);g.vertexAttribPointer(3,4,g.FLOAT,false,32,from*32+16);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,n);};cull(gbuf[i].ch).forEach(q=>draw(gbuf[i].b,q.from,q.n));near.forEach(q=>q.glow[i]&&draw(q.glow[i].b,0,q.glow[i].n));};
    g.disable(g.CULL_FACE);g.disable(g.STENCIL_TEST);g.enable(g.DEPTH_TEST);glow(0,1);
    if(movers&&movers.n){// trains and boats: small lights, the same size on the screen at every zoom
      g.useProgram(gprog);g.uniformMatrix4fv(GU.m,false,M32);g.uniform1f(GU.curve,CURVE);g.uniform1f(GU.rise,1);g.uniform1f(GU.ground,0);g.uniform2f(GU.px,2*ppm*w0/H.clientWidth,2*ppm*w0/H.clientHeight);g.uniform3f(GU.eye,0,0,0);const d=movers.at(1/ppm);
      g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);g.disable(g.DEPTH_TEST);g.bindVertexArray(mesh.glow);g.bindBuffer(g.ARRAY_BUFFER,moveBuf);g.bufferData(g.ARRAY_BUFFER,d,g.STREAM_DRAW);g.vertexAttribPointer(2,4,g.FLOAT,false,32,0);g.vertexAttribPointer(3,4,g.FLOAT,false,32,16);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,movers.n);g.enable(g.DEPTH_TEST);}
    g.useProgram(prog);g.disable(g.BLEND);g.depthMask(true);g.uniformMatrix4fv(U.m,false,M32);g.uniform1f(U.curve,CURVE);g.uniform1f(U.w0,w0);g.uniform1f(U.stretch,stretch);g.uniform1f(U.time,layer.still?0:t);g.uniform1f(U.calm,Math.max(0,Math.min(1,(14.5-z)/1.6)));g.uniform3f(U.haze,.035,.075,.135);
    const depth=q=>{const y=q.y+CHUNK/2;return apply(m,q.x+CHUNK/2,y*(1+CURVE*y),0)[3]/w0;};g.enable(g.CULL_FACE);g.cullFace(FRONTSIDE?g.FRONT:g.BACK);g.frontFace(g.CCW);
    let drawn=0;for(let l=0;l<FROM.length;l++){const r=riseAt(z,FROM[l]);if(r<=0||(layer.lite&&(l===2||l===4))||(layer.few&&l))continue;g.uniform1f(U.rise,r);bufs.forEach(set=>set[l].forEach((B,k)=>{if(!B)return;g.uniform1f(U.round,k?1:0);
      // neighbouring squares sit next to each other in memory: draw them in one go. Small parts far away are left out
      let run=null;const flush=()=>{if(run){bindPart(B.b,mesh[k],run.from);g.drawElementsInstanced(g.TRIANGLES,mesh[k].n,g.UNSIGNED_SHORT,0,run.n);drawn+=run.n;}};
      for(const q of B.ch){if(depth(q)>far(l,z)||!inView(m,q))continue;if(run&&run.from+run.n===q.from)run.n+=q.n;else{flush();run={from:q.from,n:q.n};}}flush();}));
      near.forEach(q=>{if((l===2||l===4)&&depth(q.box)>(layer.phone?1.12:1.55))return;const f=age(q);g.uniform1f(U.rise,r*f);q.parts[l].forEach((B,k)=>{if(!B)return;g.uniform1f(U.round,k?1:0);bindPart(B.b,mesh[k],0);g.drawElementsInstanced(g.TRIANGLES,mesh[k].n,g.UNSIGNED_SHORT,0,B.n);drawn+=B.n;});});}
    g.disable(g.CULL_FACE);layer.drawn=drawn;
    if(sel){g.uniform1f(U.rise,1);g.uniform1f(U.round,0);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_COLOR);g.depthMask(false);bindPart(selBuf,mesh[0],0);g.drawElementsInstanced(g.TRIANGLES,mesh[0].n,g.UNSIGNED_SHORT,0,1);}
    glow(1,riseAt(z,13.2));g.bindVertexArray(null);g.depthMask(true);g.disable(g.BLEND);}};

const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
return {STYLE,MX,MY,hex,layer,
  // one part. p: {lod,round,x,y,w,d,lo,hi,turn (radians),col,style,lit,seed,tx,ty,shear,hole,power}
  part(p){if(!take[p.lod||0])return;const l=parts[p.lod||0],k=p.round?(p.w>26||p.hole?2:1):0;l[k].add(p.x,p.y,p.w,p.d,p.lo,p.hi,p.turn||0,p.col,STYLE[p.style||'flat'],p.lit||[90,200,230],(p.seed||0)&255,p.tx??1,p.ty??1,p.shear||0,p.hole||0,p.power??1);},
  // small lights belong to the details, unless they are part of a landmark (`always`)
  glow(air,x,y,z,r,c,a,always){if(lights||always)glows[air].push({k:keyOf(x,y),v:[x,y,z,r,c[0]/255,c[1]/255,c[2]/255,a]});},
  strip,start(before,ground){if(!(map.painter&&map.painter.context.gl instanceof WebGL2RenderingContext))throw new Error('3D needs WebGL 2');map.addLayer(groundLayer,ground);map.addLayer(layer,before);},
  more(){bufs.push(parts.map(l=>l.map(packParts)));parts=fresh();map.triggerRepaint();},
  square,drop,squares,keyOf,CHUNK,
  // which square kilometres are on screen, the closest to the middle first
  around(reach){if(!last)return [];const c=map.getCenter(),cx=(c.lng-o[0])*MX,cy=(c.lat-o[1])*MY,out=[],n=Math.ceil(reach/CHUNK),i0=Math.floor(cx/CHUNK),j0=Math.floor(cy/CHUNK);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const x=(i0+i)*CHUNK,y=(j0+j)*CHUNK,d=Math.hypot(x+CHUNK/2-cx,y+CHUNK/2-cy);if(d>reach)continue;const k=(j0+j+500)*1000+i0+i+500;if(inView(last,{x,y,r:0,top:30}))out.push([d,k]);}return out.sort((a,b)=>a[0]-b[0]).map(q=>q[1]);},
  set movers(v){movers=v;},
  show(v){vis=v;map.triggerRepaint();},
  // the ray under a point on the screen, in metres: which boxes does it hit first?
  ray(pt){if(!last)return null;const H=map.getContainer(),q=invert(last),nx=pt.x/H.clientWidth*2-1,ny=1-pt.y/H.clientHeight*2,un=z=>{const p=apply(q,nx,ny,z);return [p[0]/p[3],p[1]/p[3],p[2]/p[3]];};const a=un(-1),b=un(1);return {a,d:[b[0]-a[0],b[1]-a[1],b[2]-a[2]]};},
  hit(r,x,y,w,d,turn,lo,hi){y=y*(1+CURVE*y);const c=Math.cos(turn),s=Math.sin(turn),ox=r.a[0]-x,oy=r.a[1]-y,O=[ox*c+oy*s,-ox*s+oy*c,r.a[2]],V=[r.d[0]*c+r.d[1]*s,-r.d[0]*s+r.d[1]*c,r.d[2]],A=[-w/2,-d/2,lo],B=[w/2,d/2,hi];let t0=0,t1=1;
    for(let i=0;i<3;i++){if(Math.abs(V[i])<1e-9){if(O[i]<A[i]||O[i]>B[i])return null;continue;}let p=(A[i]-O[i])/V[i],q=(B[i]-O[i])/V[i];if(p>q)[p,q]=[q,p];t0=Math.max(t0,p);t1=Math.min(t1,q);if(t0>t1)return null;}return t0;},
  select(b,c){if(b){const p=list();p.add(b.x,b.y,b.w+4,b.d+4,0,b.h+3,b.turn,[0,0,0],STYLE.neon,c,0,1,1,0,0,.34);gl.bindBuffer(gl.ARRAY_BUFFER,selBuf);gl.bufferData(gl.ARRAY_BUFFER,p.whole(),gl.DYNAMIC_DRAW);}sel=b||null;map.triggerRepaint();}};
};
