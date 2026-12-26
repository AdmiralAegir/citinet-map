/* Tap any building: a name, an address, who is on the ground floor and how you get in.
   Everything here is filler made from the building's position, so the same building always gives the same answer.
   Nothing in it is a listed place. Change or add lines freely; keep them short and specific. */
window.CITINET_REGISTER=function(CN){
"use strict";
const {map,D,esc,crumb,dbody,openDrawer}=CN,MY=111320,MX=MY*Math.cos(40.741*Math.PI/180);
function dice(a){let s=a|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const NAMES='Alder,Bexley,Calloway,Danforth,Ellery,Fenwick,Greer,Hallam,Ivers,Jessup,Lorimer,Maddox,Novak,Pruitt,Tremont,Ueda,Yoon,Zielinski,Marchetti,Delacroix,Oyelaran,Castellan,Lindqvist,Moreau,Petrov,Achebe,Haddad,Kowal,Navarro,Winthrop,Pemberton,Halloran,Tanaka,Morita,Hoshino,Lau,Cheung,Rossetti,Amato'.split(',');
// kind: what the name ends in · use: what the building is for · ground: ground floor · door: how you get in · note: what you notice
const Z={
  crownspine:{kind:['House','Residences','Exchange','Plaza','Tower','Centre'],use:['Offices, one company per floor','Serviced apartments, minimum stay a year','Law offices and a private clinic','Company housing for middle management','Trading floors, staffed in three shifts'],
    ground:['A coffee bar that takes CrownKey only','A lobby with nothing in it but light','A bank branch with no tellers','A florist. The flowers are real and priced that way','A showroom with one coat in it','A gym behind smoked glass'],
    door:['CrownKey at the gate, then a guard who already has your name','Revolving door, face scan, a smile from the desk','The front is staffed all night. Deliveries go round the back to the service level','The lobby is open to everyone. The elevators are not'],
    note:['The fountain runs on a timer and stops at midnight','Someone cleans the pavement twice a day, only as far as the property line','Every window on the top ten floors is dark','A drone checks the roof every quarter of an hour','The doorman is reading a paper book']},
  ledger:{kind:['Building','Chambers','House','Trust','Annex'],use:['Notaries, bailiffs and a translation office','Insurance archive, eleven floors of it','Finance offices, dark by nine','City overflow offices, on a lease that ended years ago','Law firms that share one waiting room'],
    ground:['A print shop that also does stamps','A sandwich counter, open until two in the afternoon','A pawn window with a law degree on the wall','A shuttered bank with a man asleep in the doorway','A locksmith'],
    door:['Sign the book, take a paper badge, wait','Open in office hours. After nine there is one guard for four buildings','A buzzer for each floor. Half of them still work','The side door is propped open for smokers until six'],
    note:['Boxes of files are stacked against the inside of the windows','The clock over the door is right, which is rare here','Water comes up through the basement grates at high tide','Somebody has chalked a case number on the step']},
  neonward:{kind:['Building','Arcade','Mansions','Court','Hotel'],use:['Rooms by the hour below, families above','Walk-up flats and a karaoke floor','Small workshops, one per landing','Capsule rooms, sixty to a floor','Flats, a dentist and two gambling rooms'],
    ground:['Noodles, eight stools, no menu','A phone repair stall that never closes','A claw machine arcade','A tattooist and a tailor who share a door','Fried chicken and SIM cards','A herbalist with a very good camera'],
    door:['Nobody stops you on the stairs. Everybody sees you','A steel gate, a buzzer and an auntie on a stool','The elevator needs a coin','Up the fire escape is faster'],
    note:['The sign has lost two letters and is better for it','Laundry hangs across the alley on five floors','Someone upstairs is practising the same song','Incense and hot oil, all the way up the stairwell','A cat sleeps on the transformer because it is warm']},
  velvet:{kind:['House','Mews','Studios','Rooms','Salon'],use:['Two floors of gallery, one of storage, one of secrets','Townhouse flats with a shared garden','Studios for people who already sold something','A members\' club with no sign','Private dining rooms, booked for months'],
    ground:['A wine bar with nine seats','A gallery showing one chair','A perfumer, by appointment','A bookshop that is mostly a front, and mostly profitable','A barber who remembers everyone'],
    door:['A bell with no name. Somebody looks before they open','The door is unlocked. The second one is not','You need a name on the list, or a better one to drop','The garden wall is low on the north side'],
    note:['Candles in the windows, and a very modern lock','A car waits outside with its lights off','The curtains move when you look up','Somebody has polished the brass this morning']},
  northwall:{kind:['Houses','Row','Block','Court','Terrace'],use:['Family flats, two or three to a kitchen','Rent-controlled flats and a church office','Row houses joined up inside by the people who live there','Flats over workshops','A block the tenants bought together'],
    ground:['A laundromat that doubles as the post office','Hardware, keys cut, bikes fixed','A church kitchen, soup at six','A barbershop with a police scanner','A corner shop with credit in a notebook'],
    door:['Kids on the steps. They will ask who you are here for','The lock is broken, and it is watched better than most','Knock. They know you are there','Through the kitchen, if you were raised right'],
    note:['A mural covers the whole side wall, repainted every spring','A lookout on the roof with a thermos','Sandbags by the door, stacked neatly','Somebody has painted the flood line from every year on the wall']},
  scrapwick:{kind:['Works','Garage','Sheds','Yard','Depot'],use:['Vehicle parts, sorted by nobody','A machine shop and somewhere to sleep above it','Battery recycling','Storage units, some of them lived in','Paint and bodywork, cash up front'],
    ground:['A roller door, half open','A tool library run by one very strict woman','A canteen in a shipping container','A tyre shop that sells everything else as well'],
    door:['There is a dog. There is always a dog','Walk in and somebody will shout','The gate is chained. The fence next to it is not','Ring the bell, then stand where the camera can see your hands'],
    note:['Sparks behind the glass at all hours','A crane swings over the roof and nobody looks up','The puddles have rainbows in them','An engine is running somewhere inside, and it sounds expensive']},
  harborline:{kind:['Warehouse','Stores','Sheds','Terminal','Building'],use:['Bonded storage, inspected on Tuesdays','Cold storage, fish on one side and medicine on the other','Courier sorting, busiest at four in the morning','Union housing','Ship supplies and marine electronics'],
    ground:['A dockers\' café, open at four','A loading bay with room for six trucks','A bar with the shift times on the wall','A pay office behind thick glass'],
    door:['Union card, or somebody who has one','The bay is open during a shift change. That is twelve minutes','A turnstile and a man who counts','Trucks go in without stopping if they are on the sheet'],
    note:['A shift clock you can hear from across the street','Salt has eaten the lower windows','Every pallet has a chalk mark and nobody will say what it means','Gulls on the roof, all facing the same way']},
  grid:{kind:['Houses','Block','Court','Towers','Terrace'],use:['Flats, about forty to a floor','Family flats with a school on the second level','Shift housing for transit staff','Flats, a clinic and a day care','Subsidised flats with a waiting list of six years'],
    ground:['A clinic with a ticket machine','A dollar store, though nothing is a dollar','A bakery that sells out by eight','A transit office with one window open','A community room with folding chairs'],
    door:['The door code is the year the block was built','Residents\' chip, or walk in behind somebody with groceries','A corridor captain at a folding table','The intercom works if you hit it'],
    note:['A list by the elevator says whose turn it is to clean','Three kinds of dinner on one landing','Balconies turned into bedrooms, all the way up','The elevator stops at the fourteenth floor, whatever you press','Kids have a football league in the car park']},
  verge:{kind:['House','Landing','Cabin','Store','Shed'],use:['A house on new stilts','Boat storage, and a family above it','Empty since the last big flood','A net loft that somebody has moved into','A house with a boat where the car should be'],
    ground:['Nothing. It floods','Nets, floats and an outboard motor','A stove, two chairs and a radio','A shop that opens when the light is on'],
    door:['Call out before you get close','The front door is painted shut. Use the back','There is a rope ladder, and it is up','It is open. That is not the same as welcome'],
    note:['A lantern in the window, lit in daylight','The water mark is above the door','Somebody has planted beans in a bathtub','A bell on a post, with a rope long enough to reach from a boat']}
};
/* the street a building stands on, and the next one over */
const segs=(window.CITINET_STREETS.features||[]).filter(f=>f.properties.n&&f.properties.n!=='UNNAMED ST'&&!/PATH|GREENWAY|TRAIL|FOOTBRIDGE|EXIT|RAMP|ENTRANCE/.test(f.properties.n)&&(f.properties.k==='minor'||f.properties.k==='major')).map(f=>({n:f.properties.n,p:f.geometry.type[0]==='M'?f.geometry.coordinates:[f.geometry.coordinates]}));
function streets(lon,lat){const best=new Map(),X=v=>(v[0]-lon)*MX,Y=v=>(v[1]-lat)*MY;segs.forEach(s=>s.p.forEach(l=>{let run=0;for(let i=1;i<l.length;i++){const ax=X(l[i-1]),ay=Y(l[i-1]),dx=X(l[i])-ax,dy=Y(l[i])-ay,q=dx*dx+dy*dy;if(!q)continue;const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/q)),d=Math.hypot(ax+t*dx,ay+t*dy);if(d<320){const b=best.get(s.n);if(!b||d<b.d)best.set(s.n,{n:s.n,d,at:run+t*Math.sqrt(q),side:ax*dy-ay*dx>0?1:0});}run+=Math.sqrt(q);}}));
  return [...best.values()].sort((a,b)=>a.d-b.d);}
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const nice=n=>n.replace(/\s+/g,' ').toLowerCase().split(' ').map(w=>/^\d+$/.test(w)?ord(+w):w[0].toUpperCase()+w.slice(1)).join(' ');
function address(b){const s=streets(b.lon,b.lat);if(!s.length)return ['No street address','Reach it by water'];const a=s[0],cross=s.find(x=>x.n!==a.n&&x.d<240&&/^[EW] \d/.test(x.n)!==/^[EW] \d/.test(a.n))||s[1];
  // numbered streets in Manhattan count outward from Fifth Avenue
  const fifth=Math.abs((b.lon+73.9857)*MX*Math.cos(29*Math.PI/180)-(b.lat-40.7484)*MY*Math.sin(29*Math.PI/180)),no=Math.max(1,Math.round((/^[EW] \d/.test(a.n)?fifth/2.95:a.at/3.1+4)/2)*2+a.side);
  return [`${no} ${nice(a.n)}`,cross?`near ${nice(cross.n)}`:''];}
CN.register=i=>{const b=CN.building(i);if(!b)return null;const r=dice(Math.round(b.x)*7919+Math.round(b.y)*104729),q=Z[b.zone],P=a=>a[r()*a.length|0],[a1,a2]=address(b),nm=P(NAMES);
  const kind=b.mega?'Megabuilding':P(q.kind),name=b.mega?`${nm} Megabuilding`:r()<.22?a1:`${nm} ${kind}`,home=/flat|famil|hous|room|apartment/i,use=b.mega?'Flats, shops, two schools and a market, all inside':P(q.use);
  return {...b,name,address:a1,near:a2,floors:Math.max(1,Math.round(b.h/(home.test(use)||b.mega?3.4:4.2))),use,ground:P(q.ground),door:P(q.door),note:P(q.note)};};
let openAt=null;
CN.openBuilding=i=>{const b=CN.register(i);if(!b)return;CN.reset();openAt=i;const d=D.districts[b.zone];crumb.textContent='CITINET::BUILDING REGISTER';
  const row=(k,v)=>`<div class="breg"><small>${k}</small>${esc(v)}</div>`;
  dbody.innerHTML=`<div class="bld"><div class="kicker">BUILDING REGISTER <span class="chip" data-go-district="${b.zone}" style="--c:${d.color}">${esc(d.code)} ${esc(d.name.toUpperCase())}</span></div><h2>${esc(b.name)}</h2><div class="tagline" style="--c:${d.color}">${esc(b.name===b.address?b.near:b.address+(b.near?', '+b.near:''))}</div>
    ${row('WHAT IT IS',`${b.use}. ${b.floors===1?'One floor':b.floors+' floors'}.`)}${row('GROUND FLOOR',b.ground+'.')}${row('GETTING IN',b.door+'.')}${row('YOU NOTICE',b.note+'.')}
    <div class="list"><h5>HOW TO FIND IT</h5><div class="find">${CN.where?CN.where(b.lon,b.lat):''}</div></div>
    <div class="actions">${CN.route?'<button class="btn rbtn main" data-b="to">ROUTE TO HERE</button>':''}<button class="btn" data-b="pin">PUT A MARKER HERE</button><button class="btn rbtn" data-crew="${b.lon.toFixed(5)},${b.lat.toFixed(5)}">TIME FOR THE CREW</button></div><div class="crewout"></div></div>`;
  dbody.scrollTop=0;openDrawer();CN.lightUp(b);map.easeTo({center:[b.lon,b.lat],zoom:Math.max(map.getZoom(),15.2),padding:CN.visible(),duration:600});};
dbody.addEventListener('click',e=>{const t=e.target.closest('[data-b]');if(!t||openAt===null)return;const b=CN.register(openAt),p=[+b.lon.toFixed(5),+b.lat.toFixed(5)];
  if(t.dataset.b==='pin'&&CN.markers){const m=CN.markers.add('note',p,b.name.slice(0,40));if(m)CN.markers.open(m.id);}
  if(t.dataset.b==='to'&&CN.route)CN.route.to({id:'@pt',name:b.name,lon:b.lon,lat:b.lat});});
// the light on the building goes out when another panel opens
new MutationObserver(()=>{if(openAt!==null&&!dbody.querySelector('.bld')){openAt=null;CN.lightUp(null);}}).observe(dbody,{childList:true});
new MutationObserver(()=>{if(openAt!==null&&!CN.drawer.classList.contains('on')){openAt=null;CN.lightUp(null);}}).observe(CN.drawer,{attributes:true,attributeFilter:['class']});
};
