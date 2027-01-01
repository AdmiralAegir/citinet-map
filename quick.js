/* The map as a strip inside a page that holds it (?cn=quick). Same map, same places, same routes: this only gives it one bar, a small card
   for what you pick and a line for your route, instead of the top bar, the tools and the side panel. It always starts flat; 3D is a choice per opening. */
window.CITINET_QUICK=function(CN){
"use strict";
const {map,D,G,esc,dbody,drawer}=CN,$=(s,r=document)=>r.querySelector(s),B=document.body;
const P={q:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.800-3.800"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',to:'<path d="M5 12h14M13 6l6 6-6 6"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;CN.qsvg=svg;CN.qicon=P;
B.insertAdjacentHTML('beforeend',`<div class="q-bar"><i id="qRoom" style="flex:none"></i><div class="q-ttl"><b>New York</b><span></span></div>
<div class="q-s" id="qS"><input id="qIn" placeholder="Search the city" autocomplete="off" spellcheck="false" aria-label="Search the city"><button class="q-i" id="qGo" title="Search the city" aria-label="Search the city">${svg('q')}</button><div class="q-hits" id="qHits"></div></div>
<span id="qMore" style="display:contents"></span><div class="q-sg" role="group" aria-label="View"><button data-d="2" aria-pressed="true">2D</button><button data-d="3" aria-pressed="false">3D</button></div><i id="qRight" style="flex:none"></i></div>
<div class="q-z"><button class="q-i" data-z="1" aria-label="Zoom in">${svg('plus')}</button><button class="q-i" data-z="-1" aria-label="Zoom out">${svg('minus')}</button></div>
<div class="q-c" id="qC" hidden></div><div class="q-r" id="qR" hidden></div>`);

/* ---------- the bar ---------- */
CN.signed=(a,b)=>{const t=$('.q-ttl');$('b',t).textContent=a==='NEW YORK'?'New York':a;$('span',t).textContent=a==='NEW YORK'?'':b;};
const LIST=[...Object.keys(D.districts).map(id=>({k:'district',id,n:D.districts[id].name,z:id,w:'Zone'})),...D.places.map(p=>({k:'place',id:p.id,n:p.name,z:p.district})),...D.landmarks.map(p=>({k:'mark',id:p.id,n:p.name,z:p.district})),...D.homes.map(h=>({k:'home',id:h.id,n:h.pc+"'s place",z:h.district,c:h.color}))];
let end=null;// 'from' or 'to' while you pick one end of a route
const hits=()=>{const f=$('#qIn').value.trim().toLowerCase(),first=x=>x.n.toLowerCase().replace(/^the /,'').startsWith(f)?0:1,own=end&&CN.markers&&CN.markers.points?CN.markers.points().map(p=>({k:'own',id:p.id,n:p.name,w:'Marker'})):[];
  const l=(f?[...LIST,...own].filter(x=>x.n.toLowerCase().includes(f)).sort((a,b)=>first(a)-first(b)||a.n.localeCompare(b.n)):end?[...LIST.filter(x=>x.k==='home'),...own]:[]).filter(x=>!end||x.k!=='district').slice(0,8);
  $('#qHits').innerHTML=(end?`<p>${end==='from'?'Where do you start?':'Where do you go?'} Type a name, or click a place on the map.</p>`:'')+l.map(x=>`<button data-k="${x.k}" data-id="${esc(x.id)}" style="--z:${x.c||(D.districts[x.z]||{}).color||'#98a1ac'}"><u></u>${esc(x.n)}<small>${esc(x.w||(D.districts[x.z]||{}).name||'')}</small></button>`).join('')+(f&&!l.length?'<p>Nothing with that name.</p>':'');};
const seek=(on,e=null)=>{end=e;$('#qS').classList.toggle('on',on);$('#qIn').value='';$('#qIn').placeholder=e==='from'?'Start at':e==='to'?'Go to':'Search the city';hits();if(on)$('#qIn').focus();};
const take=(k,id)=>{if(end){const w=end;seek(false);CN.route&&CN.route.end(w,k==='home'?'home:'+id:id);}else{seek(false);CN.select(k,id,true);}};
$('#qGo').onclick=()=>seek(!$('#qS').classList.contains('on'));$('#qIn').oninput=hits;
$('#qIn').onkeydown=e=>{if(e.key==='Escape')seek(false);if(e.key==='Enter'){const b=$('#qHits button');if(b)b.click();}};
$('#qHits').onclick=e=>{const b=e.target.closest('button');if(b)take(b.dataset.k,b.dataset.id);};
// picking an end of the route: the next place you click is it
CN.grabbed=(k,id)=>{if(!end||k==='district'||k==='rumor')return false;take(k,id);return true;};

/* ---------- 2D and 3D ---------- */
const is=()=>!!(CN.is3D&&CN.is3D()),btn=d=>$(`[data-d="${d}"]`);
const show=()=>['2','3'].forEach(d=>btn(d).setAttribute('aria-pressed',String((d==='3')===is())));
CN.flat=async three=>{if(three===is())return;if(three&&!CN.set3D){btn('3').classList.add('busy');await CN.three();btn('3').classList.remove('busy');}else if(CN.set3D)CN.set3D(three,true,false);if(!three)map.easeTo({pitch:0,bearing:CN.BEARING,duration:400});show();if(three&&!is())btn('3').disabled=true;};
B.addEventListener('click',e=>{const d=e.target.closest('[data-d]'),z=e.target.closest('[data-z]');if(d)CN.flat(d.dataset.d==='3');if(z)map.zoomTo(map.getZoom()+.7*z.dataset.z);});

/* ---------- what you picked: the top of its record, small ---------- */
let was=null;const card=$('#qC');
const plain=s=>{const n=$(s,dbody);return n?n.textContent.trim():'';};
const pinCard=c=>{const t=c.pin&&CN.markers.types[c.pin.t],h=!c.pin&&D.homes.find(h=>h.id===c.id);card.style.setProperty('--z',t?t[1]:h?h.color:'');
  card.innerHTML=`<div><button class="q-x" aria-label="Close">${svg('x')}</button><small>${esc(t?t[0][0]+t[0].slice(1).toLowerCase():'Crew')}${c.by?`, placed by ${esc(c.by)}`:''}</small>${t?`<input class="q-n" maxlength="40" value="${esc(c.pin.n)}" placeholder="Give it a name" aria-label="Name of this marker">`:`<b>${esc(h.pc)}</b>`}<p>${esc(c.near)}</p><div class="q-a"><button class="m" data-c="go">Route here</button>${c.may?'<button data-c="del">Remove</button>':''}</div></div>`;card.hidden=false;};
function draw(){was=null;const mk=drawer.classList.contains('on')&&$('.mkp',dbody)&&CN.markers.card&&CN.markers.card();if(mk){if(!card.contains(document.activeElement)||document.activeElement.tagName!=='INPUT')pinCard(mk);return;}const own=!drawer.classList.contains('on')||$('.rt,.mkp',dbody)||!$('h2',dbody);if(own){card.hidden=true;return;}
  const s=CN.selected(),d=s&&D.districts[s.kind==='district'?s.id:([...D.places,...D.landmarks,...D.homes,...D.rumors].find(x=>x.id===s.id)||{}).district],kind=($('.kicker',dbody)||{firstChild:null}).firstChild;
  const go=$('[data-b="to"],[data-route^="to>"]',dbody),word=(kind&&kind.textContent||'').trim().toLowerCase();
  card.style.setProperty('--z',d?d.color:'');card.innerHTML=`<div><button class="q-x" aria-label="Close">${svg('x')}</button><small>${esc([d&&s.kind!=='district'?d.name:'',word&&word[0].toUpperCase()+word.slice(1)].filter(Boolean).join(', '))}</small><b>${esc(plain('h2'))}</b><p>${esc(plain('.tagline')||plain('.ptext')||plain('.street-word'))}</p><div class="q-a">${go?'<button class="m" data-c="go">Route here</button>':''}${(CN.cardMore||[]).map(f=>f()).join('')}${s&&s.kind!=='home'?'<button data-c="full">Full record</button>':''}</div></div>`;card.hidden=false;}
CN.opened=()=>{was??=setTimeout(draw,0);};
new MutationObserver(CN.opened).observe(drawer,{attributes:true,attributeFilter:['class']});
card.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('q-x'))return CN.closeDrawer();
  if(b.dataset.c==='go'){const g=$('[data-b="to"],[data-route^="to>"]',dbody);if(g&&CN.route){if(!CN.route.now().from&&home)CN.route.start(home);g.click();}}
  if(b.dataset.c==='del'){const g=$('[data-k="del"],[data-k="home"]',dbody);g&&g.click();CN.closeDrawer();}
  if(b.dataset.c==='full'){const s=CN.selected();if(s)CN.say('full',{kind:s.kind,id:s.id});}};

card.addEventListener('input',e=>{const i=$('#mkName',dbody);if(i&&e.target.classList.contains('q-n')){i.value=e.target.value;i.dispatchEvent(new Event('input',{bubbles:true}));}});
card.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('q-n'))e.target.blur();});

/* ---------- your route, or the one the crew shares ---------- */
let home=null;const strip=$('#qR'),M=[['car','Car'],['transit','Transit'],['walk','On foot'],['av','AV']];
CN.strip=()=>{const r=CN.route&&CN.route.now(),on=!!(r&&(r.from||r.to));return on?r:CN.crewWay?{crew:CN.crewWay}:null;};
CN.routed=()=>{const r=CN.strip();B.classList.toggle('q-way',!!r);CN.room.top=r?78:24;strip.hidden=!r;if(r&&r.crew){strip.style.setProperty('--k',r.crew.color);strip.innerHTML=CN.crewStrip(r.crew);}else if(r){const e=(w,l,p)=>`<button class="q-e${p?'':' none'}" data-e="${w}" title="Choose another place"><i>${l}</i><span>${esc(p||(w==='from'?'Where from?':'Where to?'))}</span></button>`;
  strip.style.setProperty('--k','#ffc94d');strip.innerHTML=`<span class="who"><small>Only you see this</small><b>Your route</b></span>${e('from','A',r.from)}${svg('to')}${e('to','B',r.to)}${r.busy?'<span class="n"><em>Working it out</em></span>':r.time?`<span class="q-sg">${M.map(([m,n])=>`<button data-m="${m}" aria-pressed="${m===r.mode}"${r.can.includes(m)?'':' disabled'}>${n}</button>`).join('')}</span><span class="n"><b>${r.dist}</b><b>${r.time}</b>${r.extra?`<em>incl. checkpoint +${r.extra} min</em>`:''}</span>`:r.from&&r.to?'<span class="n"><em>No route found</em></span>':''}<span class="gap"></span>${(CN.stripMore||[]).map(f=>f(r)).join('')}<button data-e="clear">Clear</button>`;}
  size();};
strip.onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.sh)return;if(b.dataset.m)return CN.route.mode(b.dataset.m);if(b.dataset.e==='clear'){seek(false);return CN.route.clear();}if(b.dataset.e)seek(true,b.dataset.e);};
let high='';const size=()=>{const h=B.className.includes('q-way')+innerHeight;if(h!==high){high=h;map.resize();}};
CN.room={top:24,bottom:24,left:30,right:60};

/* ---------- the page that holds us ---------- */
const hello=CN.on.hello;
CN.on.hello=m=>{const w=(v,hi)=>Number(v)>0&&Number(v)<hi?Number(v):0,slot=Array.isArray(m.slot)?m.slot:[0,0];
  $('#qRoom').style.cssText=`flex:none;width:${w(slot[0],400)}px;height:${w(slot[1],46)}px`;$('#qRight').style.cssText=`flex:none;width:${w(m.right,300)}px`;
  if(/^#[0-9a-f]{6}$/i.test(m.accent||'')){B.style.setProperty('--pc',m.accent);const h=D.homes.find(h=>h.color.toLowerCase()===m.accent.toLowerCase());home=h?'home:'+h.id:null;}
  hello(m);};
CN.spot=()=>{const r=$('#qRoom').getBoundingClientRect();return r.width?[r.left,r.top,r.width,r.height]:null;};
// closed by the page: back to flat, so it opens light the next time
const rest=CN.on.show;CN.on.show=m=>{if(m.on===false&&is())CN.flat(false);rest(m);};
CN.BARE=true;setTimeout(()=>map.resize(),0);show();
};
