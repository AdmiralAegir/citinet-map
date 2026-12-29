/* The look of the night: how walls, roofs, windows and wet streets catch the light. render3d.js puts these pieces into its shaders.
   Dark, not invisible: the sky and the roofs stay low, the lamps, windows and shop fronts do the work.
   FS = buildings, RF = the ground, GHOST = a building between you and your route steps aside. Without this file the city falls back to a plainer look. */
(()=>{const K=`
#define K_REF step(.4,u_q)
#define K_GHO 1.
#define K_WIN 1.
#define K_SEL 1.
`;
window.CITINET_NIGHT={
// street light per zone: colour, and how busy it is (0-255)
ZLIGHT:{neonward:[255,96,190,235],velvet:[190,130,255,140],ledger:[205,228,255,95],crownspine:[120,214,255,150],scrapwick:[255,150,56,110],grid:[255,186,112,96],harborline:[150,190,255,110],northwall:[255,120,56,110],verge:[90,225,205,60]},
FS:K+`float hq(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+1.),f.x),f.y);}
uniform vec3 u_eye;uniform sampler2D u_rm,u_zl;uniform vec4 u_rc,u_s0;uniform vec2 u_s1;
float ln(float x,float w){float d=abs(x),p=fwidth(x);return (1.-smoothstep(w,w+p,d))*min(1.,w/max(p*.5,1e-4));}
float pxl(float d,float w){return 1.-smoothstep(w*.5,w*.5+1.,d/max(fwidth(d),1e-5));}
vec4 zlt(vec2 p){vec2 q=p/56000.+.5;return texture(u_zl,vec2(q.x,1.-q.y));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec2 under(vec3 P){return u_eye.xy+(P.xy-u_eye.xy)*(u_eye.z/max(u_eye.z-P.z,1.));}
float route(vec2 p){vec2 q=(p-u_rc.xy)/(2.*u_rc.z)+.5;if(u_rc.w<.5||q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;return texture(u_rm,vec2(q.x,1.-q.y)).r;}
float insel(vec2 p){if(u_s0.z<.5)return 0.;vec2 d=p-u_s0.xy;d=vec2(d.x*u_s1.x+d.y*u_s1.y,-d.x*u_s1.y+d.y*u_s1.x);return step(abs(d.x),u_s0.z)*step(abs(d.y),u_s0.w);}
float selD(vec2 p){if(u_s0.z<.5)return 999.;vec2 d=p-u_s0.xy;d=abs(vec2(d.x*u_s1.x+d.y*u_s1.y,-d.x*u_s1.y+d.y*u_s1.x))-u_s0.zw;return length(max(d,0.));}
uniform sampler2D u_lm;uniform vec4 u_lc;
vec3 lamp(vec2 p){vec2 q=(p-u_lc.xy)/(2.*u_lc.z)+.5;if(u_lc.w<.5)return vec3(0.);vec2 e=smoothstep(vec2(0.),vec2(.06),q)*smoothstep(vec2(0.),vec2(.06),1.-q);vec3 c=texture(u_lm,q).rgb;return c*c*2.6*e.x*e.y;}
// the colour of a busy street. Only the entertainment zones change colour every few doors
vec3 street3(vec2 p,vec4 z){float q=ns2(p/70.);vec3 party=q<.42?vec3(1.,.10,.36):q<.66?vec3(1.,.50,.19):vec3(.08,.58,1.);return mix(mix(vec3(1.,.62,.33),z.rgb,.55),party,z.a>.75?.85:z.a>.52?.35:0.)*(.18+1.05*mix(z.a*.5,hot(p),.6));}
vec3 tone3(vec3 c){c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));float l=dot(c,vec3(.3,.55,.15));return clamp(mix(vec3(l),c,1.12),0.,1.);}
const vec3 SKY=vec3(.30,.38,.62),MOON=vec3(.62,.78,1.16);
// which bay of which floor is lit; fades into an even glow with distance, so windows never turn into noise
vec3 win(vec2 f,vec2 c,vec2 s,float p,float band,out float glass){vec2 w=max(fwidth(f),vec2(1e-4)),g=f/c,id=floor(g),r=g-id,px=w/c;float fine=1.-smoothstep(.30,.95,max(px.x,px.y));
  vec2 a=smoothstep(.5-.5*s-px*.5,.5-.5*s+px*.5,r)*(1.-smoothstep(.5+.5*s-px*.5,.5+.5*s+px*.5,r));float m=a.x*a.y;glass=mix(s.x*s.y,m,fine);
  float q=h1(id+v_seed*13.),cl=h1(floor(id/vec2(3.,2.))+v_seed*5.),row=h1(vec2(id.y*3.1,v_seed*7.));float on=max(step(q,p*step(cl,.45)*2.2),step(row,band)*step(q,.8));
  float t=h1(id.yx*1.7+v_seed*3.+9.);vec3 k=t<.62?vec3(1.,.56,.22):t<.9?vec3(1.,.76,.48):vec3(.50,.76,1.);
  float inside=mix(1.,.55+.75*smoothstep(.1,.9,r.y),fine);// brighter near the ceiling
  // far away: lit groups of floors, softer and fewer
  vec2 G=f/(c*vec2(5.,3.)),gi=floor(G),gr=G-gi;float far1=step(h1(gi+v_seed*3.),p*1.5+band)*step(.18,gr.y)*step(gr.y,.62)*s.x*.55;
  return mix(vec3(1.,.66,.34)*far1*(1.-smoothstep(.9,2.6,max(px.x,px.y)/3.)*.75),k*on*m*inside*(.4+1.1*h1(id+4.)),fine);}
// pictures that move, without a word on them: colour fields, a face of light, a falling product, a slow wave
vec3 screen(vec2 uv,float sd,float asp,float t){float k=floor(sd/37.),ph=h1(vec2(sd,3.));t+=ph*40.;float cut=floor(t/9.),mode=mod(k+cut,4.);vec2 p=(uv-.5)*vec2(asp,1.);
  vec3 A=v_lit,B=mix(vec3(.10,.13,.46),v_lit.bgr*vec3(.5,.35,1.),.25),C=vec3(1.,.93,.86);vec3 c;
  if(mode<1.){float w=sin(p.x*3.+t*.5)+sin(p.y*4.-t*.37+p.x*2.);c=mix(B,A,smoothstep(-1.2,1.4,w));c=mix(c,C,smoothstep(.10,.0,abs(p.y-.18*sin(p.x*4.+t*.6)))*.8);}
  else if(mode<2.){float d=length((p-vec2(.0,-.02))*vec2(1.35,1.));float f=smoothstep(.36,.34,d);c=mix(B*.35,A*.7,uv.y);c=mix(c,mix(A,C,.35)*(.55+.6*smoothstep(-.3,.35,p.x)),f);c=mix(c,vec3(.02),f*smoothstep(.03,.015,abs(p.y-.06))*step(.05,abs(p.x))*step(abs(p.x),.2));c+=A*.5*smoothstep(.05,.0,abs(d-.42-.03*sin(t)));}
  else if(mode<3.){c=mix(A*.25,B*.8,uv.y);float y=fract(uv.y*1.5+t*.08);vec2 q=vec2(p.x,(y-.5)*.8);float d=max(abs(q.x)*1.7,abs(q.y));c=mix(c,C,smoothstep(.22,.2,d));c=mix(c,A,smoothstep(.15,.13,d));c+=C*.3*smoothstep(.02,.0,abs(fract(p.x*4.)-.5)-.02);}
  else{float r=length(p)*5.-t*.7;c=mix(B*.4,A,smoothstep(.1,.9,sin(r)*.5+.5));c=mix(c,C,smoothstep(.16,.14,length(p)));}
  return lin(clamp(c,0.,1.));}
vec3 artN(){vec3 n=normalize(v_n);int fl=v_st>=128?128:v_st>=64?64:v_st>=32?32:0;int st=v_st-fl;bool roof=n.z>.85,big=fl==64,mark=fl==32,hero=fl==128;vec3 P=vec3(v_wp,v_z),V=normalize(u_eye-P);vec4 Z=zlt(v_wp);Z.rgb=lin(Z.rgb);float isSel=insel(v_wp),H=hot(v_wp);
  float ed=min(v_uv.x,1.-v_uv.x)*v_size.x,top=(1.-v_uv.y)*v_size.y,fw=max(fwidth(v_f.x),fwidth(v_f.y)),near=1.-smoothstep(.35,1.5,fw),mid=1.-smoothstep(1.2,4.5,fw),re=min(ed,(1.-abs(v_uv.y*2.-1.))*.5*v_size.y);
  float r1=h1(vec2(v_seed,2.)),r2=h1(vec2(v_seed,31.)),wake=h1(vec2(v_seed,71.));vec3 hue=clamp(v_col/max(dot(v_col,vec3(.3,.5,.2)),.02),.4,1.9);
  bool scrap=Z.b<.09&&Z.a<.5&&Z.r>.9;
  /* 1. dark materials: glass, concrete, brick, stone, rust. The differences are small on purpose */
  vec3 a;float gloss=0.;
  if(st==2){a=mix(vec3(.018,.023,.032),vec3(.034,.039,.047),r1);gloss=1.;}
  else if(st==3){a=mix(vec3(.018,.020,.027),vec3(.036,.037,.042),r1);gloss=.6;}
  else if(st==4)a=mix(vec3(.050,.053,.053),vec3(.082,.076,.064),r1);
  else if(st==5)a=vec3(.135,.118,.094)*(.75+.4*r1);
  else if(st==11)a=mix(vec3(.088,.040,.029),vec3(.086,.064,.048),r2)*(.75+.5*r1);
  else if(st==12||st==1)a=mix(vec3(.072,.066,.064),vec3(.082,.043,.036),smoothstep(.35,.7,r2))*(.75+.5*r1);
  else if(st==8)a=mix(vec3(.080,.077,.075),vec3(.058,.056,.059),r1);
  else if(st==9)a=vec3(.018,.028,.019)*(.7+.6*r1);
  else if(st==7)a=vec3(.030,.032,.037);
  else if(st==13)a=mix(vec3(.060,.052,.047),vec3(.045,.049,.056),r2);
  else a=mix(vec3(.050,.053,.060),lin(v_col)*.9,.55);
  if(mark&&st!=9)a=mix(a,lin(v_col)*.75,.5);a*=mix(vec3(1.),hue,st==9||st==2?.15:.62);if(hero)a*=1.12;
  vec3 gl=vec3(0.);float glass=0.;
  if(roof){vec3 rf=mix(vec3(.034,.038,.047),vec3(.062,.064,.071),r2*r2);if(st==4)rf=mix(a,vec3(.050,.052,.052),.55)*.8;if(st==2||st==3)rf=mix(vec3(.026,.030,.037),vec3(.044,.048,.056),r2);if(st==9||st==7)rf=a;if(st==0||st==10)rf=mix(rf,a,.7);
    if(st>=11||st==1){float lw=st==11?7.5:st==12?9.:13.,x=v_f.x+v_size.x*.5;rf*=.84+.30*h1(vec2(floor(x/lw),v_seed+3.));rf*=1.-.35*near*ln((abs(fract(x/lw)-.5)-.5)*lw,.16);}
    rf*=.85+.3*ns2(v_f*.2+v_seed);if(st==4){vec3 rust=vec3(.072,.034,.017);rf=mix(rf,rust,.8*smoothstep(.45,.75,ns2(v_f*.09+v_seed*3.)));rf*=1.-.2*near*step(.5,fract(v_f.x/1.6));}
    a=rf;gloss=0.;}
  else if(st!=6&&st!=14){
    if(st>=11&&st<14){float lw=st==11?7.5:st==12?18.:13.,x=v_f.x+v_size.x*.5,i=floor(x/lw);a*=.74+.5*h1(vec2(i,v_seed+3.));a*=1.-.35*near*ln((abs(fract(x/lw)-.5)-.5)*lw,.14);}
    else a*=mix(1.,.86+.28*h1(floor(v_f/vec2(11.,14.))+v_seed),st==2?.3:.8);
    a*=.82+.36*ns2(vec2(v_f.x*.3,v_f.y*.05)+v_seed);
    if(st==4){a*=mix(1.,.84+.26*(.5+.5*sin(v_f.x*3.9)),1.-smoothstep(.2,.7,fw));a=mix(a,vec3(.075,.030,.013),.85*smoothstep(.46,.76,ns2(vec2(v_f.x*.13,v_f.y*.09)+v_seed*3.)));}
    if(st==1||st>=11){gl=win(v_f,vec2(3.,3.5),vec2(.36,.46),wake<.5?.035:.14,0.,glass);if(st==11&&Z.a<.45){gl*=.6;a*=.8;}}
    else if(st==2){gl=win(v_f,vec2(3.,3.9),vec2(.84,.58),wake<.45?.02:.075,wake<.55?.008:.045,glass);a*=1.+1.1*(1.-glass);}
    else if(st==3){gl=win(v_f,vec2(9.,7.8),vec2(.70,.16),.04,.015,glass)*.8;a*=1.+.7*ln(mod(v_f.x+3.,6.)-3.,.35)*mid;}
    else if(st==4)gl=win(v_f,vec2(9.,6.),vec2(.45,.2),wake<.7?.025:.11,0.,glass);
    else if(st==5){gl=win(v_f,vec2(3.6,4.2),vec2(.30,.56),.085,.012,glass);a*=1.-.34*glass*mid;a*=1.+.5*mid*ln(mod(v_f.x+3.6,7.2)-3.6,.55);}// piers, all the way up
    else if(st==8){gl=win(v_f,vec2(3.2,3.6),vec2(.5,.42),.13,0.,glass);a*=1.-.3*mid*step(.80,fract(v_f.y/3.6));a*=1.-.45*mid*ln(mod(v_f.x+12.,24.)-12.,1.1);}
    else if(st==10)gl=a*vec3(1.,.72,.42)*1.6*exp(-(v_z-v_lo)/45.);
    a=mix(a,vec3(.014,.018,.026),glass*.7);gloss=max(gloss*(st==2?.35+.65*glass:1.),glass*.5);}
  /* 2. light: a dark blue sky, a weak moon, and then the lamps themselves */
  float o1=ao(P,n),s=max(dot(n,SUN),0.);if(s>.01)s*=sun(P,n);
  vec3 amb=mix(vec3(.42,.40,.50)*1.05,SKY,smoothstep(.0,.8,n.z))*mix(.40,.88,smoothstep(-.1,1.,n.z))*mix(o1,o1*o1,.7)*(1.+.7*smoothstep(50.,300.,v_z));
  vec3 L=lamp(v_wp+n.xy*7.),Lw=L*exp(-v_z/(8.+26.*clamp(dot(L,vec3(.5)),0.,1.)))*(roof?.30*exp(-v_z/9.):1.);
  vec3 S=street3(v_wp,Z);vec3 base=mix(lin(vec3(1.,.62,.33))*.10,S*.62,clamp(H*1.4*Z.a+(Z.a>.75?.42:.15),0.,1.))*exp(-v_z/7.)*(roof?.06:1.);
  vec3 c=a*(amb+MOON*s*.82+(Lw*7.+base*5.)*mix(.45,1.,o1));
  if((mark||hero)&&!roof&&st!=6&&st!=14)c+=a*mix(vec3(1.,.62,.32),Z.rgb,.25)*(hero?(st==8?1.5*exp(-v_z/24.)+.12:(st==1||st==2||st==12?3.4:1.9)*(.14+exp(-(v_z-v_lo)/8.))):1.7*(.10+exp(-(v_z-v_lo)/9.)))*exp(-v_z/190.);
  if(st==5&&!roof){float lit=mark?1.:step(.66,wake);c+=a*vec3(1.,.70,.40)*lit*(2.3*exp(-(v_z-v_lo)/13.)+.10)*step(6.,v_z);}
  /* 3. glass: only what shines anyway gives anything back */
  if(K_REF>.01&&gloss>.03&&!roof&&st!=6&&st!=14){vec3 R=reflect(-V,n);float F=.05+.95*pow(1.-clamp(dot(n,V),0.,1.),4.);float strip=ns2(vec2(v_f.x*.045+R.x*3.,R.z*8.+v_seed));vec3 e=mix(vec3(.030,.040,.072),vec3(.10,.115,.17),pow(1.-clamp(abs(R.z),0.,1.),3.))*(.5+1.*smoothstep(.5,.9,strip));e+=Z.rgb*Z.a*.12*exp(-P.z/70.)*smoothstep(.45,.9,strip);c+=e*gloss*(F+.10)*K_REF*mix(.4,1.,o1);}
  {float cool=smoothstep(1.4,2.6,Z.b/max(Z.r,.02));float g0=dot(gl,vec3(.4,.45,.15));gl=mix(gl,g0*vec3(.72,.94,1.22),cool*.72);}
  gl*=K_WIN*1.9*mix(1.,.62,smoothstep(1.2,2.6,v_far));
  if(!roof&&v_lo<.5&&v_z<4.8&&(st==1||st==2||st==8||st==5||st==12)){float b=v_f.x/6.,q=h1(vec2(floor(b),v_seed)),k=1.-smoothstep(.3,1.2,fwidth(b)),lv=clamp(max(dot(L,vec3(1.2)),H*Z.a),0.,hero?.45:1.);vec3 sc=q<.34?mix(v_lit*v_lit,vec3(1.,.6,.3),.25):q<.66?vec3(1.,.50,.19):vec3(0.);gl=mix(vec3(.10,.055,.03)*Z.a,sc*step(.12,fract(b))*step(.8,v_z)*step(v_z,4.),k)*mix(.12,1.7,lv);}
  if(st==14){float fr=1.-smoothstep(.25,.25+fw,min(ed,min(top,v_uv.y*v_size.y)));vec3 pic=screen(v_uv,v_seed,v_size.x/max(v_size.y,1.),u_time);vec2 px=fract(v_f/.9);pic*=mix(1.,.72+.5*step(.2,px.x)*step(.2,px.y),1.-smoothstep(.15,.5,fw));gl=roof?vec3(0.):pic*v_pow*2.*(1.-fr);c=vec3(.004);}
  if(st==6&&(mark||hero)&&roof&&v_size.x>9.&&v_size.y>9.){float q=1.-smoothstep(.5,.6+fw,abs(re-1.));c=vec3(.040,.043,.05)*(amb+MOON*s);gl=lin(v_lit)*(q*.4);}
  else if(st==6){float pw=hero?1.:mark?.7:big?.40:mix(.02,.75,H*Z.a);float wide=smoothstep(3.,14.,min(v_size.x,v_size.y));gl=lin(v_lit)*pw*v_pow*mix(2.6,.55,wide)*(roof&&!mark?.3:1.);c*=.3;}
  if(st==7&&roof){for(int i=0;i<2;i++){float sd=i==0?1.:-1.;float run=fract((v_f.x*sd-u_time*19.)/88.+h1(vec2(sd,v_seed)));gl+=(i==0?vec3(1.,.70,.38):vec3(1.,.035,.02))*(.05+1.15*exp(-run*7.))*ln(v_f.y-sd*v_size.y*.24,.7);}c+=vec3(.020,.022,.028)*ln(abs(v_f.y)-v_size.y*.44,.35);}
  // the edge of a roof is a parapet, not a line: a breath lighter, never white
  if(roof&&st!=6)c*=1.+.75*(1.-smoothstep(.5,.5+max(fw,.25),re))*mid;
  /* 4. picked: a film of amber over the real building, brighter where it turns away from you */
  if(isSel>.5&&K_SEL>.5){vec3 am=lin(vec3(1.,.74,.26));float rim=pow(1.-clamp(abs(dot(n,V)),0.,1.),2.);float e=pxl(roof?re:min(ed,top),1.5);c=c*1.7+am*(roof?.048:.030+.10*rim+.14*exp(-(v_z-v_lo)/4.))+am*(s*.05);e*=smoothstep(8.,34.,min(v_size.x,v_size.y)/max(length(fwidth(P)),.01));c=mix(c,am*1.05,e*.85);float gy=dot(gl,vec3(.35,.45,.2));gl=mix(gl,am*gy*1.1,.8)*.8;}
  c*=mix(1.,.58,u_dim);gl*=mix(1.,.34,u_dim);
  if(u_f.w>.5){float fk=focus(v_wp);c*=mix(.74,1.1,fk);gl*=mix(.60,1.05,fk);}
  if(K_GHO>.5&&st==7&&roof){float rr=smoothstep(.70,.95,route(P.xy));c=mix(c,lin(vec3(1.,.78,.27))*1.25,rr);gl*=1.-rr;}
  c+=gl;
  /* 5. air: rows of blocks come apart in a dark blue haze */
  float far=smoothstep(1.02,3.,v_far),low=exp(-v_z/60.);vec3 air=vec3(.0135,.0165,.030)+Z.rgb*Z.a*.008;c=mix(c,air,far*(.34+.42*low));c+=air*.35*low*smoothstep(.8,1.6,v_far)*(1.-u_dim*.6);
  return tone3(c);}
vec3 art(){return artN();}
`,
RF:K+`float hq(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+1.),f.x),f.y);}
uniform vec3 u_eye;uniform sampler2D u_rm,u_zl;uniform vec4 u_rc,u_s0;uniform vec2 u_s1;
float ln(float x,float w){float d=abs(x),p=fwidth(x);return (1.-smoothstep(w,w+p,d))*min(1.,w/max(p*.5,1e-4));}
vec4 zlt(vec2 p){vec2 q=p/56000.+.5;return texture(u_zl,vec2(q.x,1.-q.y));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float route(vec2 p){vec2 q=(p-u_rc.xy)/(2.*u_rc.z)+.5;if(u_rc.w<.5||q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;return texture(u_rm,vec2(q.x,1.-q.y)).r;}
float selD(vec2 p){if(u_s0.z<.5)return 999.;vec2 d=p-u_s0.xy;d=abs(vec2(d.x*u_s1.x+d.y*u_s1.y,-d.x*u_s1.y+d.y*u_s1.x))-u_s0.zw;return length(max(d,0.));}
uniform sampler2D u_lm;uniform vec4 u_lc;
vec3 lamp(vec2 p){vec2 q=(p-u_lc.xy)/(2.*u_lc.z)+.5;if(u_lc.w<.5)return vec3(0.);vec2 e=smoothstep(vec2(0.),vec2(.06),q)*smoothstep(vec2(0.),vec2(.06),1.-q);vec3 c=texture(u_lm,q).rgb;return c*c*2.6*e.x*e.y;}
// the colour of a busy street. Only the entertainment zones change colour every few doors
vec3 street3(vec2 p,vec4 z){float q=ns2(p/70.);vec3 party=q<.42?vec3(1.,.10,.36):q<.66?vec3(1.,.50,.19):vec3(.08,.58,1.);return mix(mix(vec3(1.,.62,.33),z.rgb,.55),party,z.a>.75?.85:z.a>.52?.35:0.)*(.18+1.05*mix(z.a*.5,hot(p),.6));}
vec3 tone3(vec3 c){c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));float l=dot(c,vec3(.3,.55,.15));return clamp(mix(vec3(l),c,1.12),0.,1.);}
const vec3 SKY=vec3(.30,.38,.62),MOON=vec3(.62,.78,1.16);
void fin3(vec3 c,float a,vec3 G,float wet){vec3 P=vec3(v_wp,.2),N=vec3(0,0,1),V=normalize(u_eye-P);float o1=ao(P,N),s=sun(P,N);vec3 L=lamp(v_wp);vec3 col=c*(SKY*mix(o1,o1*o1,.6)*.92+MOON*s*.58)+c*(L*9.+G);
  if(wet>.01&&K_REF>.01){vec2 d=normalize(P.xy-u_eye.xy);float r=ns2(vec2(dot(P.xy,vec2(-d.y,d.x))*.9,dot(P.xy,d)*.07));vec3 q=lamp(P.xy+d*9.)*.5+lamp(P.xy+d*20.)*.3+lamp(P.xy+d*36.)*.2;col+=(q*.9+street3(P.xy+d*14.,vec4(lin(zlt(v_wp).rgb),zlt(v_wp).a))*.10*smoothstep(.3,.9,hot(P.xy+d*14.)))*r*r*wet*.75*K_REF*(1.4-V.z)*(.25+.75*o1);}
  if(K_SEL>.5){float q=selD(v_wp);col+=lin(vec3(1.,.72,.24))*(.10*exp(-q/6.)+.42*(1.-smoothstep(.0,.5+fwidth(q),abs(q-5.)-.25)));}
  col*=mix(1.,.44,u_dim);{float rt=route(v_wp);col+=lin(vec3(1.,.70,.22))*rt*rt*.10;}if(u_f.w>.5)col*=mix(.78,1.08,focus(v_wp));vec3 air=vec3(.0135,.0165,.030);col=mix(col,air,smoothstep(1.02,2.9,v_far)*.66*a);o=vec4(tone3(col),a)*u_a;}
void groundN(){vec4 Z=zlt(v_wp);Z.rgb=lin(Z.rgb);float H=hot(v_wp),hw=v_w*.5,e=hw-abs(v_p.y),s=v_p.x+v_off,px=max(fwidth(v_p.x),fwidth(v_p.y)),near=1.-smoothstep(.8,3.,px);bool body=v_p.x>=0.&&v_p.x<=v_len;
 vec3 LC=lin(vec3(1.,.64,.34)),S=street3(v_wp,Z);float bz=clamp(H*1.5*Z.a+(Z.a>.75?.30:0.),0.,1.);LC=mix(LC,S*1.05,bz*.82);
 if(v_k==0){vec3 c=vec3(.040,.041,.045);c*=1.-.25*near*(ln(fract(s/3.)*3.-1.5,.05)+ln(fract(v_p.y/1.5)*1.5-.75,.05));c*=.85+.3*ns2(v_wp*.25);fin3(c,1.,S*(.5+5.*bz),.12);return;}
 if(v_k==1||v_k==2||v_k==3){bool ave=v_k!=1;vec3 c=ave?vec3(.028,.030,.035):vec3(.018,.0195,.024);c*=.85+.3*ns2(vec2(s*.1,v_p.y*.7)+v_seed);
  float gap=v_k==2?40.:78.,i=floor(s/gap),side=mod(i,2.)*2.-1.;vec2 q=vec2(s-(i+.5)*gap,v_p.y-side*(hw-1.));float r2=dot(q,q),on=step(v_k==2?.10:.45,h1(vec2(i,v_seed+1.)));vec3 G=v_k==3?LC*3.:LC*on*((v_k==2?8.:5.)*exp(-r2/150.)+14.*exp(-r2/7.))+LC*(v_k==2?1.5:.2)+S*bz*4.2;
  if(body&&v_k==2){c+=vec3(.05,.052,.055)*near*step(.5,fract(s/9.))*ln(abs(v_p.y)-hw*.5,.11);c+=vec3(.07,.058,.03)*ln(abs(v_p.y)-.3,.10)*near;}
  if(v_k==3){float x=min(v_p.x,v_len-v_p.x),y=e;float zx=step(x,4.)*step(.5,fract(v_p.y/1.5))*step(4.2,y),zy=step(y,4.)*step(.5,fract(v_p.x/1.5))*step(4.2,x);c+=vec3(.05)*(zx+zy)*near;}
  fin3(c,1.,G,(ave?.5:.35)+.5*ns2(v_wp*.06));vec3 t=vec3(0.);if(v_k==2&&body){for(int j=0;j<2;j++){float sd=j==0?1.:-1.;float run=fract((s*sd-u_time*13.)/120.+h1(vec2(sd,v_seed)));t+=(j==0?vec3(1.,.70,.40):vec3(1.,.05,.03))*(.012+.85*exp(-run*9.))*ln(v_p.y-sd*hw*.42,.45);}}
  o.rgb+=tone3(t)*u_a*mix(1.,.35,u_dim)*(1.-.75*smoothstep(1.02,2.6,v_far));return;}
 if(v_k==4){float g=34.,q=(fract(s/g)-.5)*g;fin3(vec3(.050,.052,.057),1.,LC*3.*exp(-(q*q+v_p.y*v_p.y)/18.),.1);return;}
 if(v_k==5){float d=-v_p.y;if(d<0.||!body)discard;float f=1.-d/hw,g=34.,q=(fract(s/g)-.5)*g;float w=.5+.5*sin(d*1.1-u_time+ns(vec2(s*.2,d*.25))*7.);o=vec4(tone3((LC*.07*exp(-q*q/(30.+d*2.))+vec3(.010,.013,.02))*f*f*mix(.7,w,near)),0.)*u_a*mix(1.,.4,u_dim);return;}
 vec2 q=v_p-vec2(v_len*.5,0.);vec3 c=v_k==9?vec3(.017,.024,.017)*(.6+.8*ns2(q*.4)):v_k==6?vec3(.050,.051,.055)*(.85+.3*h1(floor(q/6.)+v_seed)):vec3(.033,.031,.029)*(.6+.8*ns2(q*.4+v_seed*7.));fin3(c,1.,LC*2.2*exp(-dot(q,q)/260.)*step(.5,h1(vec2(v_seed,5.))),v_k==9?0.:.1);}
void artGround(){groundN();}
`,
GHOST:`{vec3 P=vec3(v_wp,v_z);if(K_GHO>.5&&insel(P.xy)<.5&&P.z>2.5){vec2 g=under(P);float m=max(route(g),K_SEL>.5?1.-smoothstep(2.,9.,selD(g)):0.);if(m>.35&&(int(v_kind+.5)&31)!=7){float e1=min(v_uv.x,1.-v_uv.x)*v_size.x,t1=v_n.z>.85?(1.-abs(v_uv.y*2.-1.))*.5*v_size.y:min(1.-v_uv.y,1.)*v_size.y;float edge=max(pxl(e1,1.2),pxl(t1,1.2));if(edge<.5&&v_z>1.){vec2 f=mod(gl_FragCoord.xy,4.);if(!(f.x<1.&&f.y<1.))discard;}}}}`};
})();
