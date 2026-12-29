/* =====================================================================
   CITINET // NYC ZONE MAP — CONTENT FILE
   Everything players can see lives here. It is PUBLIC: never put GM secrets in it.

   AFTER A SESSION: don't edit this file by hand. Add sessions/S<number>.json
   (see sessions/README.md) and GitHub updates this file for you.

   HOW TO EDIT BY HAND (on GitHub: open this file, click the pencil, commit):
   - Add a place: copy one block in places, give it a new unique id, and paste
     its coordinates from Google Maps (right-click a spot > the numbers at the top
     are lat, lon).
   - Mark something new after a session: set "isNew": true (and old ones back to false).
   - Rumors (street tags) are fuzzy circles: radius is in meters (150 = a couple of blocks).
   - neighborhoods are the small grey area names that appear when you zoom in.
   - Update STAMP below after each session.
   - type options: civic, media, corp, market, club, bar, food, landmark, garden, school, arena, hotel,
     clinic, street, retail, industrial, business, workshop, ripperdoc, courier,
     harbor, transit, residential, shop, water
   ===================================================================== */
window.CITINET = {
  stamp: "UPDATED AFTER SESSION 12",
  applied: [12],
  districts: {
    "ledger": {
      "label": [
        -74.0085,
        40.7078
      ],
      "name": "The Ledger",
      "code": "ZN-05",
      "color": "#efe3c2",
      "tag": "The city keeps its paper here.",
      "text": "Courts, Records Hall and the finance canyon at the island's tip. Office hours rule: by nine at night the towers are lit and the streets are empty.",
      "street": "Watch the soup carts. Short line Friday, something sealed lands Monday.",
      "pattern": "dots"
    },
    "neonward": {
      "label": [
        -73.9838,
        40.7222
      ],
      "name": "Neon Ward",
      "code": "ZN-01",
      "color": "#ff4fa3",
      "tag": "The neighborhood the cameras love.",
      "text": "Chinatown, Japantown and the Strip: markets under the tracks, shrine light, clubs that run until the second sunset. Loud, crowded, and harder to change than it looks.",
      "street": "Second sunset skipped a block on the Strip last Tuesday. Skipped it.",
      "pattern": "none"
    },
    "velvet": {
      "label": [
        -74.0062,
        40.7392
      ],
      "name": "Velvet Quarter",
      "code": "ZN-02",
      "color": "#9b6dff",
      "tag": "Where taste is a jurisdiction.",
      "text": "The old west side: galleries, townhouse salons, lounges with frosted doors. Every room opens onto a better room, if somebody invites you.",
      "street": "Tips in the Quarter pay better than my day job. I'm a lawyer.",
      "pattern": "hatch"
    },
    "crownspine": {
      "label": [
        -73.979,
        40.77
      ],
      "name": "Crownspine",
      "code": "ZN-04",
      "color": "#4fd1e8",
      "tag": "Premium life, conditionally.",
      "text": "Midtown's towers and the quiet blocks above them. Service plazas, trauma rooftops and gated addresses. Your CrownKey decides which doors open.",
      "street": "If your pass dies, get to the glass garden. They can't scan you there.",
      "pattern": "none"
    },
    "northwall": {
      "name": "Northwall",
      "code": "ZN-07",
      "color": "#ff8a4c",
      "tag": "It noticed you before you noticed it.",
      "text": "Row blocks along the flood wall the neighbors finished themselves. Murals, lookouts, church kitchens. Cheap rent, slow ambulances, long memories.",
      "street": "Volt's lantern route changed this year. Ended a block early.",
      "pattern": "hatch"
    },
    "scrapwick": {
      "label": [
        -73.906,
        40.735
      ],
      "name": "Scrapwick",
      "code": "ZN-06",
      "color": "#a6d65a",
      "tag": "Everything here used to be something else.",
      "text": "Salvage yards, workshop rows and a dead elevated expressway that comes alive on race nights. The best mechanics in the city, and the loosest questions.",
      "street": "The city's re-tendering the transit maintenance contract. Scrapwick's not even on the list. Again.",
      "pattern": "dots"
    },
    "harborline": {
      "label": [
        -74.006,
        40.6705
      ],
      "name": "Harborline",
      "code": "ZN-08",
      "color": "#5b8cff",
      "tag": "The district that owns the clock.",
      "text": "Piers, bonded yards and the courier hub on the Brooklyn waterfront. The union runs the cranes, the riders run the packages, and everyone keeps their word.",
      "street": "The Commodore bit a Crown liaison last Tuesday. Drew blood. Ferry crew gave the bird a fish.",
      "pattern": "hatch"
    },
    "grid": {
      "name": "The Grid",
      "code": "ZN-03",
      "color": "#dcb95a",
      "tag": "Where the city actually lives.",
      "text": "Megablocks, transfer stations and clinics across inland Brooklyn and Queens. Rosters, rotations and corridor ledgers keep eight million people moving.",
      "street": "The new gates read your teeth. Smile at the array and it waves you through.",
      "pattern": "none"
    },
    "verge": {
      "name": "The Verge",
      "code": "ZN-09",
      "color": "#3fd6b6",
      "tag": "The city's edge of record.",
      "text": "Staten Island's far shore and the drowned edge of Jamaica Bay. Boat families, salvage lines and lantern-lit piers. The water decides the day.",
      "street": "Count the bells in fog. If you get nine, you counted somebody's church.",
      "pattern": "dots"
    }
  },
  // route planner: known checkpoints and the time they add. enter = one zone, between = the line between two zones
  checkpoints: [
    {"enter":"ledger","name":"CrownKey Phase 2 checkpoint screens entry to the Ledger.","minutes":4},
    {"between":["crownspine","neonward"],"name":"Halcyon corridor checkpoint between Crownspine and Neon Ward.","minutes":6}
  ],
  // where a zone's logo stands in the whole-city view, when its own spot is too crowded
  logosFar: {"velvet":[-74.10,40.80],"neonward":[-74.13,40.762],"ledger":[-74.155,40.722],"harborline":[-74.085,40.672]},
  places: [
    {"id":"civic-steps","name":"Civic Steps","district":"ledger","area":"Civic Steps","type":"civic","lat":40.71435,"lon":-74.00172,"tag":"The city's public stage.","text":"Marble stairs worn into shallow bowls by three generations of press conferences. A CrownKey Phase 2 checkpoint now screens entry to the district.","known":true,"isNew":false},
    {"id":"lr-aux","name":"LR-AUX Intake","district":"ledger","area":"The Court Spine","type":"civic","lat":40.71780,"lon":-74.00375,"tag":"Auxiliary review, public counter.","text":"An intake office inside the Court Spine. Walk-ins 08:00–22:00, no appointment needed. Bring your notice.","known":true,"isNew":false},
    {"id":"records-hall","name":"Records Hall","district":"ledger","area":"Court Spine","type":"civic","lat":40.71314,"lon":-74.00495,"tag":"The city's paper memory.","text":"Deeds, dockets, permits and seals, kept by clerical families who have held the same counters for generations.","known":true,"isNew":false},
    {"id":"press-pen","name":"Press Pen","district":"ledger","area":"Civic Steps","type":"media","lat":40.7122,"lon":-74.0072,"tag":"Accredited press only.","text":"Camera positions, credential checks, and reporters waiting for somebody to say something. Freelancers stand outside the fence, where the pictures are often better.","known":false,"isNew":false},
    {"id":"perrin","name":"Perrin & Daughters, Stationers","district":"ledger","area":"Court Spine flank","type":"shop","lat":40.71511,"lon":-74.00595,"tag":"Pens, paper, and a chair.","text":"A stationer on the Court Spine's flank. Clerks come for the pens and stay because nobody hurries you here.","known":false,"isNew":false},
    {"id":"st-agatha","name":"Saint Agatha's Mercy Chapel","district":"ledger","area":"The fringe","type":"landmark","lat":40.71815,"lon":-74.00800,"tag":"Closed.","text":"A small chapel on the district's northern fringe. The door is chained, the soup line is gone and so is the listing.","known":true,"isNew":false},
    {"id":"lantern-market","name":"The Lantern Market & Tinkers' Alley","district":"neonward","area":"Chinatown","type":"market","lat":40.7184,"lon":-73.9962,"tag":"Best cheap food in the city. Second-hand chrome after dark.","text":"A hundred stalls by day. At night the alley under the tracks opens: used cyberware, hacked gear, knives, noodles. Bring cash and check what you're buying.","known":false,"isNew":false},
    {"id":"mosaic-row","name":"Mosaic Row","district":"neonward","area":"Chinatown–Japantown seam","type":"market","lat":40.7222,"lon":-73.9925,"tag":"Twenty stalls of everything.","text":"Lanterns, holographic fish floats, street chefs and talismans that are also hardware. A fixer with a folded umbrella keeps the Japantown corner.","known":false,"isNew":false},
    {"id":"house-of-vanta","name":"House of VANTA","district":"neonward","area":"The Strip","type":"club","lat":40.72486,"lon":-73.99140,"tag":"The club everyone posts from.","text":"The biggest name on the Strip, owned by VANTA, the company behind Scarlett Knox and Mika. A runway, a DJ booth and a glass mezzanine for business. Grey suits pat you down. On 14 October somebody opened fire at the photographers' rope.","known":true,"isNew":true},
    {"id":"shrine-row","name":"Shrine Row","district":"neonward","area":"The Strip, dark end","type":"landmark","lat":40.72372,"lon":-73.98481,"tag":"Where the second sunset stops.","text":"Real flame, prayer tags and thirty years of recorded voices. Nobody touches Shrine Row.","known":false,"isNew":false},
    {"id":"data-kiosk","name":"Data Kiosk Plaza","district":"neonward","area":"The Strip seam","type":"media","lat":40.73066,"lon":-73.98950,"tag":"OmniFeed at street level.","text":"Free terminals, and advertising on every surface around them. OmniFeed pays for the plaza and sells what people do there.","known":false,"isNew":false},
    {"id":"bytebites","name":"ByteBites","district":"neonward","area":"Junction 8","type":"food","lat":40.72614,"lon":-73.98990,"tag":"Feeds every courier in the city.","text":"A street cart with synthetic-protein specials and an animated menu. Auntie Binh runs a tab for riders on bad weeks.","known":false,"isNew":false},
    {"id":"rafes-bar","name":"Rafe's Bar","district":"neonward","area":"Japantown","type":"bar","lat":40.72870,"lon":-73.98713,"tag":"Amber light, corners built for talking.","text":"Old access passes framed behind the bar. Rafe pours, listens and never writes anything down.","known":true,"isNew":false},
    {"id":"displacement-site","name":"Construction Site, Japantown","district":"neonward","area":"Japantown","type":"landmark","lat":40.72751,"lon":-73.98445,"tag":"LEASING SOON.","text":"A CrownKey redevelopment, months behind schedule. The hoarding shows a photo of the street that used to be here.","known":true,"isNew":false},
    {"id":"kissaten","name":"Kissaten Tsubaki","district":"neonward","area":"Japantown","type":"food","lat":40.72954,"lon":-73.99050,"tag":"Eleven seats. One cup at a time.","text":"An old coffee room run by Mr. Ohta. The prices are wrong in your favor and nobody is in a hurry.","known":false,"isNew":false},
    {"id":"gallery-mile","name":"Gallery Mile","district":"velvet","area":"Gallery Mile","type":"landmark","lat":40.7482,"lon":-74.0045,"tag":"The wine is free.","text":"Openings every week. The paintings cost more than the building you live in, and half the crowd came to see who else did.","known":false,"isNew":false},
    {"id":"sapphire","name":"Sapphire Lounge","district":"velvet","area":"Gallery Mile","type":"club","lat":40.74410,"lon":-74.00387,"tag":"The soft entrance.","text":"You can simply walk in. Superb cocktails, low light, beautiful people, and Glassboy on the door deciding how good your table is.","known":false,"isNew":false},
    {"id":"quarter-houses","name":"The Quarter Houses","district":"velvet","area":"Townhouse row","type":"club","lat":40.73520,"lon":-74.00413,"tag":"Members, and whoever they bring.","text":"Private townhouses: dinner houses, listening houses, card houses where a hand can cost a year's rent. If you're not a member, arrive with one.","known":false,"isNew":false},
    {"id":"eidolon","name":"Eidolon Clinic","district":"velvet","area":"Mirror Clinic Strip","type":"clinic","lat":40.74172,"lon":-73.99640,"tag":"The best faces in the city.","text":"Cosmetic surgery for people who don't ask the price. Pale walls, soft light, and a receptionist who remembers you. By appointment.","known":false,"isNew":false},
    {"id":"blackstairs","name":"Blackstairs","district":"velvet","area":"Blackstairs","type":"street","lat":40.7372,"lon":-73.9978,"tag":"Where the Quarter's staff live.","text":"Dormitories, laundries and uniform lockers behind the townhouses. At four in the morning the flower market opens and the florists fight over roses.","known":false,"isNew":false},
    {"id":"pearls","name":"Pearl's","district":"velvet","area":"Blackstairs","type":"food","lat":40.7377,"lon":-73.9989,"tag":"Staff refuge.","text":"A small room below the glamour where the Quarter's staff eat. Nobody is sorted here.","known":false,"isNew":false},
    {"id":"el-coffee","name":"Coffee Counter Under the El","district":"velvet","area":"Chelsea","type":"food","lat":40.74571,"lon":-74.00285,"tag":"9th Avenue, under the tracks.","text":"A standing counter beneath the el. Good coffee, train noise every four minutes.","known":true,"isNew":false},
    {"id":"madame-sefs","name":"Madame Sef's","district":"velvet","area":"West Village","type":"club","lat":40.73292,"lon":-74.00056,"tag":"The house that stayed her own.","text":"An independent members' club and the city's proudest holdout. Live music on Thursdays.","known":true,"isNew":false},
    {"id":"club-dawn","name":"Club Dawn","district":"crownspine","area":"Chrysler Building","type":"club","lat":40.75158,"lon":-73.97522,"tag":"Chrysler Building.","text":"A members' club high in the Chrysler Building. Dress well. Discretion is the house rule.","known":true,"isNew":false},
    {"id":"crowngate","name":"CrownGate Service Plaza","district":"crownspine","area":"The Spine Proper","type":"corp","lat":40.75615,"lon":-73.98023,"tag":"Sign up. Renew. Appeal.","text":"BlackCrown's front desk for CrownKey. Soft chimes, frosted glass, free water. Upgrades are done while you wait. Appeals get a case number.","known":false,"isNew":false},
    {"id":"winter-garden","name":"The Winter Garden","district":"crownspine","area":"The Spine Proper","type":"garden","lat":40.7537,"lon":-73.9838,"tag":"Glass, koi and quiet.","text":"A public garden at the base of the Spine. Benches, warm air, nobody asks why you're here.","known":false,"isNew":false},
    {"id":"platinum-walk","name":"Platinum Walk","district":"crownspine","area":"Platinum Walk","type":"retail","lat":40.76260,"lon":-73.97385,"tag":"The most expensive street in New York.","text":"Couture, private dining and Draven Kells, who sculpts bodies for people you've seen on screens. Security will ask what you're shopping for.","known":false,"isNew":false},
    {"id":"service-veins","name":"Service Veins","district":"crownspine","area":"Service Veins","type":"street","lat":40.75902,"lon":-73.98943,"tag":"The level under the towers.","text":"Canteens, freight lifts and a clinic for the cleaners, cooks and drivers who keep the Spine running. Louder, warmer and much cheaper than upstairs.","known":false,"isNew":false},
    {"id":"lifeline","name":"LifeLine Rooftop","district":"crownspine","area":"Trauma Row","type":"clinic","lat":40.76482,"lon":-73.95593,"tag":"Trauma Team's main landing pad.","text":"Cover starts at €$500 a month. For €$1,000 they get to you faster. Without it, they fly over.","known":false,"isNew":false},
    {"id":"wall-line","name":"The Wall Line","district":"northwall","area":"The Wall Line","type":"landmark","lat":40.8078,"lon":-73.9309,"tag":"The wall the neighbors built.","text":"Generations of murals, corner memorials, reinforced stoops. The block will know your plates before you park.","known":false,"isNew":false},
    {"id":"soup-circuit","name":"The Soup Circuit","district":"northwall","area":"Saint Avenue","type":"food","lat":40.81545,"lon":-73.92234,"tag":"Feeds, treats, organizes.","text":"A church-hall kitchen on Saint Avenue. Hot meals every day, nurses from four to seven, and never enough hands on the kettles.","known":false,"isNew":false},
    {"id":"long-table","name":"The Long Table","district":"northwall","area":"Saint Avenue","type":"food","lat":40.8126,"lon":-73.9182,"tag":"Sunday. The Avenue. Everybody eats.","text":"After services, a street-length table down Saint Avenue. Anyone may sit.","known":false,"isNew":false},
    {"id":"substation-9","name":"Substation 9","district":"northwall","area":"The Commons","type":"industrial","lat":40.81790,"lon":-73.91458,"tag":"Northwall's own power.","text":"A hand-restored substation. When the grid drops, the lights come back here first.","known":false,"isNew":false},
    {"id":"dees-radio-cars","name":"Dee's Radio Cars","district":"northwall","area":"The Wall Line","type":"business","lat":40.80839,"lon":-73.91995,"tag":"Call the base. Car's on its way.","text":"A corner garage on the Wall Line with a radio mast on the roof. Nine cars, twenty-six years, open all night.","known":true,"isNew":false},
    {"id":"overgrid","name":"The Overgrid","district":"scrapwick","area":"The Overgrid","type":"landmark","lat":40.7362,"lon":-73.9148,"tag":"Six miles of dead expressway.","text":"Officially closed. On race nights thousands of people line the barriers for the engines, the grilled food and the betting.","known":true,"isNew":false},
    {"id":"sues-garage","name":"Sue's Garage","district":"scrapwick","area":"Ironworks Row","type":"workshop","lat":40.73870,"lon":-73.93333,"tag":"The best hands on the circuit.","text":"A three-bay shop on Ironworks Row. The radio is always half a station off.","known":true,"isNew":false},
    {"id":"vexler","name":"Vexler's Workshop","district":"scrapwick","area":"Ironworks Row","type":"ripperdoc","lat":40.73958,"lon":-73.93206,"tag":"No sign. Look for the eye.","text":"A narrow front on Ironworks Row, two doors from Sue's. A cybereye in a jar of gel watches you from the window.","known":true,"isNew":false},
    {"id":"jules-bench","name":"Jules's Bench","district":"scrapwick","area":"Ironworks Row","type":"workshop","lat":40.73840,"lon":-73.93439,"tag":"Tuning, three doors from Sue's.","text":"Jules Varga's bench seat. Something under a dust sheet in the back.","known":true,"isNew":false},
    {"id":"yards","name":"The Yards","district":"scrapwick","area":"The Yards","type":"industrial","lat":40.72847,"lon":-73.94020,"tag":"If it's a wreck, it ends up here.","text":"Cranes, mountains of sorted scrap and boats unloading salvage from the river. Swap meet on Saturdays: engines, plating, whole trucks.","known":false,"isNew":false},
    {"id":"thermos","name":"The Thermos","district":"scrapwick","area":"The Yards","type":"food","lat":40.72940,"lon":-73.93787,"tag":"Coffee at the Yards' gate.","text":"A hut with an urn that's never empty. Everyone waiting on a weigh-in ends up here.","known":false,"isNew":false},
    {"id":"orchid-hq","name":"Orchid Biolabs HQ","district":"scrapwick","area":"Long Island City","type":"corp","lat":40.74755,"lon":-73.94254,"tag":"The company behind STABILIS.","text":"Labs and offices in a white tower on the Long Island City skyline. A good part of the city takes Orchid's medicine every morning. Visitors by appointment.","known":true,"isNew":false},
    {"id":"afterimage","name":"Afterimage Dispatch Hub","district":"harborline","area":"Bonded Yard 9","type":"courier","lat":40.69530,"lon":-73.99640,"tag":"Packages sacred. Questions never.","text":"The couriers' base, open all night. Route boards, cipher lockers, and riders asleep on their bikes between runs. They carry for everybody.","known":true,"isNew":false},
    {"id":"slipbar","name":"Slipbar Row","district":"harborline","area":"The Line","type":"bar","lat":40.68765,"lon":-74.00025,"tag":"Where the harbor drinks.","text":"Dock bars, packed at every shift change. Cheap beer, loud arguments, the odd fight. Maeve Orsini's place is the one people mean when they say the Row.","known":false,"isNew":false},
    {"id":"chowder-line","name":"The Chowder Line","district":"harborline","area":"Fish Exchange","type":"food","lat":40.68370,"lon":-74.00405,"tag":"Dawn at the Fish Exchange.","text":"A ladle, a bowl, a spoon. Night crews eat first.","known":false,"isNew":false},
    {"id":"redline-wharf","name":"Redline Wharf","district":"harborline","area":"The Line","type":"harbor","lat":40.6740,"lon":-74.0127,"tag":"The union's home pier.","text":"Cranes working all night and the hiring hall board. One hall or nothing.","known":false,"isNew":false},
    {"id":"iron-dragon-yard","name":"Iron Dragon Yard","district":"harborline","area":"The Line, old end","type":"harbor","lat":40.6498,"lon":-74.015,"tag":"Dragon ground.","text":"The oldest wharf on the Line belongs to the Iron Dragons. Ships that tie up here pay them, and so do most of the people who work here.","known":false,"isNew":false},
    {"id":"transfer-junction","name":"Transfer Junction","district":"grid","area":"Transfer Junction","type":"transit","lat":40.67831,"lon":-73.90475,"tag":"The Grid's pulse.","text":"The interchange where the district rotates, twice a day, at crush volume. Mind the new gate arrays.","known":false,"isNew":false},
    {"id":"complexes","name":"The Complexes","district":"grid","area":"The Complexes","type":"residential","lat":40.66494,"lon":-73.91000,"tag":"Megablocks, studio to two-bed.","text":"Stacked studios, shared corridors, courtyard markets on Saturdays. Waitlists measured in years.","known":true,"isNew":false},
    {"id":"community-board","name":"Community Board Room","district":"grid","area":"Service Plaza","type":"civic","lat":40.67000,"lon":-73.92509,"tag":"Folding chairs, urn coffee.","text":"Where the Grid fights its paperwork hand to hand: appeals, filings, eligibility.","known":false,"isNew":false},
    {"id":"gridline","name":"The Gridline","district":"grid","area":"The Gridline","type":"workshop","lat":40.6698,"lon":-73.9398,"tag":"Where the Grid repairs itself.","text":"Honest fixes and parts stalls along the workshop seam.","known":false,"isNew":false},
    {"id":"rudys","name":"Rudy's Coffee & Cake","district":"grid","area":"The Gridline","type":"food","lat":40.6706,"lon":-73.9416,"tag":"Formica and cake.","text":"A coffee shop on the Gridline seam. Nobody seems to buy the cakes.","known":true,"isNew":false},
    {"id":"chisel","name":"Chisel's Pawn Cathedral","district":"grid","area":"The Gridline","type":"shop","lat":40.67110,"lon":-73.94431,"tag":"Pawn, under stained glass.","text":"Cash for anything he can sell again: guns, jewellery, instruments, wedding rings. Loans too. Chisel is friendly about it and writes everything down.","known":false,"isNew":false},
    {"id":"orchid-window","name":"Orchid Dosing Window","district":"grid","area":"Clinic Row","type":"clinic","lat":40.65443,"lon":-73.95030,"tag":"Clinic Row, north end.","text":"Corporate and clean. The morning queue is half the neighborhood.","known":false,"isNew":false},
    {"id":"k-cho","name":"K. Cho Community Clinic","district":"grid","area":"Clinic Row","type":"clinic","lat":40.65233,"lon":-73.95050,"tag":"Sliding scale.","text":"An underfunded community clinic on Clinic Row.","known":false,"isNew":false},
    {"id":"kess","name":"Aurelio Kess Medical Supply","district":"grid","area":"Clinic Row","type":"shop","lat":40.6511,"lon":-73.9502,"tag":"Thirty-one years at this address.","text":"Gloves to the ceiling, a kettle on the hotplate. Medical supply, fair prices, credit for the free clinics.","known":true,"isNew":false},
    {"id":"golden-bowl","name":"The Golden Bowl","district":"grid","area":"Clinic Row","type":"food","lat":40.6491,"lon":-73.9512,"tag":"The best congee south of the river.","text":"Open 05:00–14:00, closed Mondays. Run by the Bà and her two nephews.","known":false,"isNew":false},
    {"id":"eight-candles","name":"Eight Candles Clinic","district":"grid","area":"Clinic Row","type":"clinic","lat":40.64750,"lon":-73.94967,"tag":"Clinic Row, south end.","text":"Donation-run and candle-lit. Staffed by the city's most stubborn people.","known":true,"isNew":false},
    {"id":"breakers","name":"The Breakers","district":"verge","area":"The Breakers","type":"landmark","lat":40.5852,"lon":-73.82,"tag":"The salvage grounds.","text":"A reef of collapsed blocks that broke the first floods. Salvage boats thread it on flat mornings.","known":false,"isNew":false},
    {"id":"schoolhouse","name":"The Schoolhouse","district":"verge","area":"The Breakers","type":"school","lat":40.58840,"lon":-73.81446,"tag":"Boots off, voices down.","text":"Twenty-two years of lessons on the Breakers' dry edge. Kids pole in with their boots around their necks.","known":false,"isNew":false},
    {"id":"blackwater","name":"Blackwater Reach","district":"verge","area":"Blackwater Reach","type":"water","lat":40.606,"lon":-73.823,"tag":"The deep channels.","text":"Drowned avenues where the water runs dark. Boats cross on routes learned by wake.","known":false,"isNew":false},
    {"id":"cold-harbor","name":"Cold Harbor","district":"verge","area":"Cold Harbor","type":"harbor","lat":40.63920,"lon":-74.18000,"tag":"Refrigerated warehousing.","text":"Cold-storage rows from the port's bonded era, still running on the far shore.","known":false,"isNew":false},
    {"id":"strip-cab-rank","name":"Cab Rank, Foot of the Strip","district":"neonward","area":"The Strip","type":"transit","lat":40.72432,"lon":-73.99200,"tag":"Three cabs, roof lights on, steam off the grate.","text":"Where the Strip runs out and the cabs wait. A noodle cart under a torn awning packs up late. If you need to leave the Ward without being looked at, this is where you start.","known":true,"isNew":true},
    {"id":"softclock-parlour","name":"SoftClock's Parlour","district":"ledger","area":"The Canyon","type":"business","lat":40.70450,"lon":-74.00895,"tag":"Time is the only thing she sells.","text":"A quiet room off the finance canyon. Clocks on every wall, every one ticking, none of them agreeing. Tea is poured for you. You don't come without an invitation.","known":true,"isNew":true},
    {"id":"cold-room","name":"The Cold Room","district":"scrapwick","area":"Scrapwick row houses","type":"residential","lat":40.72620,"lon":-73.90743,"tag":"A green keypad on a dark row house.","text":"Narrow brick row houses between the salvage yards. One door with a green-lit keypad. A 24-hour laundromat across the road, one dryer always turning, and a bodega cat asleep on the onions. There's an alley out the back.","known":true,"isNew":true},
    {"id":"high-steel","name":"High Steel","district":"crownspine","area":"Crownspine South","type":"bar","lat":40.74830,"lon":-73.97556,"tag":"The unfinished tower with the lights on at the top.","text":"Glass to the fortieth floor, bare steel above it, and a bar across the top five. Two orange construction lifts run up the outside. Edgerunners, fixers and the people who want to hire them drink here, and so does anyone who likes the view.","known":false,"isNew":true},
    {"id":"the-danforth","name":"The Danforth","district":"harborline","area":"South Harborline","type":"bar","lat":40.63945,"lon":-74.03336,"tag":"Twenty-two floors on the last street before the water.","text":"A dark office tower with most of its windows lit. The lobby is black marble four storeys high, and the bar is the old reception desk. Mercenary crews rent the offices upstairs. Two burnt-out gun turrets still stand by the steps.","known":false,"isNew":true},
    {"id":"the-intrepid","name":"The Intrepid","district":"crownspine","area":"Pier 86","type":"bar","lat":40.7645,"lon":-74.0008,"tag":"An old aircraft carrier, settled in the mud.","text":"Pier 86, at the end of West 46th. AVs land on the flight deck under floodlights. Below it, workshops and a bar share the hangar. Bring a job or a broken engine.","known":false,"isNew":true},
    {"id":"corrigans","name":"Corrigan's","district":"ledger","area":"The Canyon","type":"bar","lat":40.70616,"lon":-74.00840,"tag":"One lit window between the shuttered banks.","text":"A narrow saloon forty metres deep, with dark wood on the left and green leather booths on the right. The armoured cars outside belong to the customers.","known":false,"isNew":true},
    {"id":"sunset-lanes","name":"Sunset Lanes","district":"scrapwick","area":"The Overgrid","type":"bar","lat":40.7352,"lon":-73.9139,"tag":"Twelve lanes. Four of them work.","text":"A bowling alley in the basement under a tyre shop, below the dead expressway. Cheap beer, a pool table and the races on the big screen. Ray Tillman runs it with two sons.","known":false,"isNew":true},
    {"id":"stitchcraft","name":"Stitchcraft","district":"scrapwick","area":"Warehouse Mile","type":"shop","lat":40.7345,"lon":-73.9275,"tag":"Good clothes. You can be shot in them.","text":"A tailor who builds armour into jackets, coats and evening wear, with plates you can't see. Fittings by appointment. The waiting list is worth it.","known":false,"isNew":true},
    {"id":"switchs-lot","name":"Switch's Lot","district":"scrapwick","area":"The Yards","type":"shop","lat":40.73070,"lon":-73.93531,"tag":"It runs. Ask what else.","text":"Used cars, bikes and vans in long rows, prices on the windscreen, keys at the hut. Everything here has been somewhere else first.","known":false,"isNew":true},
    {"id":"plasma-0-60","name":"Plasma 0-60","district":"ledger","area":"The Canyon","type":"food","lat":40.7078,"lon":-74.0093,"tag":"Coffee in eleven seconds.","text":"Drones build the drinks at impossible speed while traders shout about money at the counter. Bev takes the orders and the tips.","known":false,"isNew":true},
    {"id":"baptiste","name":"Baptiste","district":"crownspine","area":"Platinum Walk","type":"retail","lat":40.76128,"lon":-73.97480,"tag":"Designer chrome, one piece at a time.","text":"Solange Baptiste's showroom. Arms, eyes and spines in glass cases, lit like jewellery. There are no prices on anything. New collection on 20 October.","known":false,"isNew":true},
    {"id":"the-anvil","name":"The Anvil","district":"grid","area":"Flushing","type":"arena","lat":40.75597,"lon":-73.84472,"tag":"Full chrome. No guns. No other rules worth knowing.","text":"A new arena for fighters with more metal than bone. Steel floor, front rows behind armoured glass, bars on every level. Mako Desmond fights for the title on 29 October.","known":false,"isNew":true},
    {"id":"the-marquess","name":"The Marquess","district":"grid","area":"Coney Island","type":"hotel","lat":40.5745,"lon":-73.985,"tag":"Hotel, casino, chapel, open all night.","text":"A gold-lit tower on legs above the high water. Tables on the first four floors, suites above them, and a chapel with a queue on Saturdays.","known":false,"isNew":true},
    {"id":"halden-motors","name":"Halden Motors","district":"crownspine","area":"Eleventh Avenue","type":"retail","lat":40.767,"lon":-73.995,"tag":"Six floors of cars you want.","text":"New sports cars and AVs behind glass, turning slowly under the lights. If you look the part, a salesman lets you sit in one.","known":false,"isNew":true},
    {"id":"hotel-mirabel","name":"Hotel Mirabel","district":"neonward","area":"The Strip","type":"hotel","lat":40.72275,"lon":-73.98922,"tag":"Rooms by the hour. Every room is different.","text":"Twelve floors of themed suites. Couples, sex workers and their clients, famous people in sunglasses. The desk takes cash and forgets faces.","known":false,"isNew":true},
    {"id":"silvercup","name":"Silvercup Studios","district":"scrapwick","area":"Long Island City","type":"media","lat":40.75140,"lon":-73.94427,"tag":"Where Dante Ravel gets blown up.","text":"Sound stages for action films and series. They hire extras, drivers and anybody who can fall off a building twice and look good doing it.","known":false,"isNew":true},
    {"id":"concourse-bail","name":"Concourse Bail Bonds","district":"northwall","area":"Pressure Blocks","type":"business","lat":40.82558,"lon":-73.91474,"tag":"Out tonight. Ten percent.","text":"Open around the clock. They pay your bail and you pay them. If you run, they pay somebody to bring you back.","known":false,"isNew":true},
    {"id":"tidewater","name":"Tidewater Estates","district":"verge","area":"The Breakers","type":"residential","lat":40.588,"lon":-73.8255,"tag":"Waterfront living, from €$2 million.","text":"New floating villas behind a fence, with their own guards and their own generator. The sales office has a fountain.","known":false,"isNew":true}
  ],
  // landmarks: buildings to find your way by. built: "old" is from old New York, "new" was built in the decades before 2076. size: 1 is visible from far away, 3 only up close.
  // Each one has a 3D model in tools/landmark-models.mjs, except the ones with "own": structures.js and city3d.js draw those
  landmarks: [
    {"id":"lucky-nine","name":"Lucky Nine","district":"neonward","lat":40.7254,"lon":-73.98844,"built":"new","size":2,"own":1,"tag":"Nine floors. The house wins on all of them.","text":"Card rooms, karaoke and noodle counters, stacked nine tiers high. Some nights a dragon made of drones comes off the roof and circles the Strip."},
    {"id":"hoshino-baths","name":"Hoshino Baths","district":"neonward","lat":40.7216,"lon":-73.99127,"built":"new","size":3,"own":1,"tag":"Hot water by the hour.","text":"Five floors of public baths, with capsules upstairs for whoever missed the last train. Phones and weapons stay in the lockers."},
    {"id":"strip-arcade","name":"The Strip Arcade","district":"neonward","lat":40.72359,"lon":-73.99063,"built":"new","size":3,"own":1,"tag":"The Strip, out of the rain.","text":"The shops along this stretch paid for the roof together. Every year they argue about who pays for the repairs."},
    {"id":"the-carousel","name":"The Carousel","district":"neonward","lat":40.72371,"lon":-73.99108,"built":"new","size":3,"own":1,"tag":"Meet me upstairs.","text":"A round walkway over the busiest crossing in the Ward. It was built for pedestrians. The food stalls took half of it within a month."},
    {"id":"big-yellow","name":"Big Yellow","district":"scrapwick","lat":40.73484,"lon":-73.93562,"built":"new","size":2,"own":1,"tag":"Look up. It’s the yellow one.","text":"A shipyard crane over a hill of dead cars. The yard buys by weight and sells by the part."},
    {"id":"three-stacks","name":"Three Stacks","district":"scrapwick","lat":40.73515,"lon":-73.93195,"built":"new","size":2,"own":1,"tag":"If the air tastes like pennies, the wind is from here.","text":"A smelter that runs day and night. Copper, aluminium and steel leave in bars, and nobody at the gate asks where the wire came from."},
    {"id":"cell-block","name":"The Cell Block","district":"scrapwick","lat":40.73295,"lon":-73.93319,"built":"new","size":3,"own":1,"tag":"Dead batteries, live voltage.","text":"Five silos of old batteries waiting to be taken apart. When one starts to burn, the streets around it close for a day."},
    {"id":"brower-court","name":"Brower Court","district":"grid","lat":40.67421,"lon":-73.94314,"built":"new","size":2,"own":1,"tag":"One gate. People notice who uses it.","text":"Four walls of homes around a garden the size of a city block. Kids can play outside here without anyone watching, because everyone is."},
    {"id":"kingston-steps","name":"Kingston Steps","district":"grid","lat":40.6684,"lon":-73.94314,"built":"new","size":2,"own":1,"tag":"The market is underneath.","text":"Homes stacked like a hillside, with a garden on every step. The street market below it runs from Friday to Sunday."},
    {"id":"nostrand-nine","name":"Nostrand Nine","district":"grid","lat":40.67417,"lon":-73.93759,"built":"new","size":2,"own":1,"tag":"Nine towers, nine tenants’ committees.","text":"Nine towers on one deck, with shops and a clinic inside it. The committees agree on almost nothing except the rent."},
    {"id":"the-long-houses","name":"The Long Houses","district":"grid","lat":40.67406,"lon":-73.94829,"built":"new","size":2,"own":1,"tag":"Three blocks, two bridges, no rain.","text":"Three long apartment blocks joined in the air. You can walk through all of them without going outside, and most couriers do."},
    {"id":"marcy-walls","name":"Marcy Walls","district":"grid","lat":40.6903,"lon":-73.9497,"built":"new","size":3,"own":1,"tag":"Same address, higher up.","text":"Built where the old Marcy Houses stood. Some families have lived here for five generations."},
    {"id":"clarendon-steps","name":"Clarendon Steps","district":"grid","lat":40.639,"lon":-73.9337,"built":"new","size":3,"own":1,"tag":"There’s a waiting list for the tomatoes too.","text":"A stepped block with vegetable plots on every level. The wait for a plot is nine years. An apartment goes faster."},
    {"id":"kissena-towers","name":"Kissena Towers","district":"grid","lat":40.7625,"lon":-73.8234,"built":"new","size":3,"own":1,"tag":"English is the third language on the signs.","text":"Nine towers over the old shopping street. The food court takes up two floors and closes for an hour a day, to mop."},
    {"id":"new-lots-terrace","name":"New Lots Terrace","district":"grid","lat":40.67,"lon":-73.8816,"built":"new","size":3,"own":1,"tag":"Mind the elevator.","text":"City housing until it was sold. The new owner kept the tenants and stopped fixing the elevators."},
    {"id":"kensington-rows","name":"Kensington Rows","district":"grid","lat":40.6461,"lon":-73.9773,"built":"new","size":3,"own":1,"tag":"The playground is on the bridge.","text":"Three long blocks with a primary school in the middle one. At half past three the bridges are full of kids."},
    {"id":"midwood-deck","name":"Midwood Deck","district":"grid","lat":40.6307,"lon":-73.9635,"built":"new","size":3,"own":1,"tag":"Remember where you parked.","text":"Nine towers on top of a parking garage. Cars get parked down there, stripped down there, and sometimes sold back to their owners down there."},
    {"id":"lefferts-row","name":"Lefferts Row","district":"grid","lat":40.662,"lon":-73.9574,"built":"new","size":3,"own":1,"tag":"Good signal, bad stairs.","text":"The tallest of the long blocks in the Grid. People on the top floors rent out their roof to antenna companies."},
    {"id":"bay-ridge-stack","name":"Bay Ridge Stack","district":"harborline","lat":40.6371,"lon":-74.0228,"built":"new","size":2,"own":1,"tag":"A warehouse standing up.","text":"Thousands of containers in one steel frame, moved by lifts. Nobody works inside, and Local 88 still has something to say about that."},
    {"id":"fort-hamilton-stack","name":"Fort Hamilton Stack","district":"harborline","lat":40.6243,"lon":-74.0367,"built":"new","size":3,"own":1,"tag":"Trucks queue from three in the morning.","text":"The second container tower, close to the Verrazzano. Drivers sleep in line and wake up when the truck in front moves."},
    {"id":"the-icehouse","name":"The Icehouse","district":"harborline","lat":40.6919,"lon":-73.9932,"built":"new","size":3,"own":1,"tag":"Minus thirty, all year.","text":"Frozen food for half of Brooklyn. In August people take the job for the temperature."},
    {"id":"empire-stores","name":"Empire Stores","district":"harborline","lat":40.70365,"lon":-73.99157,"built":"new","size":3,"own":1,"tag":"Coffee, then. Vaccines, now.","text":"A cold store on the site of the old coffee warehouse. What’s inside is worth more than the building, so the doors have guards."},
    {"id":"bush-terminal-dock","name":"Bush Terminal Dry Dock","district":"harborline","lat":40.65657,"lon":-74.01464,"built":"new","size":2,"own":1,"tag":"There’s always one in, and the next one is late.","text":"A dock with a roof over it, so ships get repaired whatever the weather. The painted cranes in front can lift a ferry."},
    {"id":"dry-dock-six","name":"Dry Dock Six","district":"harborline","lat":40.7011,"lon":-73.9763,"built":"new","size":3,"own":1,"tag":"In at midnight, out by six.","text":"The Navy Yard’s covered dock. Ferries get their hulls scraped here at night and sail again in the morning."},
    {"id":"empire-state","name":"Empire State Building","district":"velvet","lat":40.74844,"lon":-73.98565,"built":"old","size":1,"tag":"Lost? Look for the needle.","text":"Still standing, still lit at dusk. The upper floors change tenants every few years. The stairwell doors never got new locks."},
    {"id":"grand-central","name":"Grand Central","district":"crownspine","lat":40.75270,"lon":-73.97699,"built":"old","size":1,"tag":"Meet at the clock.","text":"The four-faced clock is still the best-known meeting spot in the city. Trains below, gates on the ramps, and a ceiling somebody still cleans by hand."},
    {"id":"omnifeed-tower","name":"OmniFeed Tower","district":"crownspine","lat":40.75800,"lon":-73.98465,"built":"new","size":1,"tag":"The halo over Midtown.","text":"The ring of screens at the top can be read from three boroughs. OmniFeed sells it by the minute, and there's a waiting list."},
    {"id":"continuity-tower","name":"Continuity Tower","district":"crownspine","lat":40.76730,"lon":-73.98255,"built":"new","size":1,"tag":"BlackCrown's address, on the corner of the park.","text":"Dark stone, gold light, one gate. The Consortium finished it in four years. Outside, the line for the enrolment hall goes round the block."},
    {"id":"arasaka-plaza","name":"Arasaka Plaza","district":"crownspine","lat":40.76973,"lon":-73.96470,"built":"new","size":1,"tag":"Black glass. Impeccable manners.","text":"A lobby of polished stone, perfectly courteous staff, and floors above it that no public record describes."},
    {"id":"zyrex-heights","name":"Zyrex Heights","district":"crownspine","lat":40.77672,"lon":-73.95600,"built":"new","size":2,"tag":"The apartment comes with the position.","text":"A residential tower that leases to employers, not to tenants. People move in with a promotion and out with a bad quarter."},
    {"id":"halcyon-advisory","name":"Halcyon Advisory","district":"crownspine","lat":40.75559,"lon":-73.96728,"built":"new","size":2,"tag":"They don't patrol. They recommend.","text":"Grey glass on Second Avenue. Analysts on every floor, and a garage full of sedans that look like police cars and aren't."},
    {"id":"old-united-nations","name":"The Old United Nations","district":"crownspine","lat":40.7489,"lon":-73.968,"built":"old","size":2,"tag":"The flags are gone. The lease was renewed.","text":"The green slab by the river rents by the floor now. Some doors still have a country's name on them. Some of those countries don't exist."},
    {"id":"st-patricks","name":"St. Patrick's Cathedral","district":"crownspine","lat":40.75855,"lon":-73.97603,"built":"old","size":3,"tag":"The doors stay open all night.","text":"Two stone spires between glass towers. In winter the back pews fill up after midnight, and nobody gets woken before six."},
    {"id":"guggenheim","name":"The Guggenheim","district":"crownspine","lat":40.78294,"lon":-73.95888,"built":"old","size":3,"tag":"The white spiral on the avenue.","text":"Openings are by invitation now. There's one ramp up and the same ramp down, so everyone sees who you came with."},
    {"id":"queensboro-bridge","name":"Queensboro Bridge","district":"crownspine","lat":40.75775,"lon":-73.9565,"built":"old","size":2,"tag":"Midtown at one end, the workshops at the other.","text":"A century and a half of steel over Roosevelt Island. The lower deck is slower, louder and has fewer cameras."},
    {"id":"the-garden","name":"The Garden","district":"velvet","lat":40.7505,"lon":-73.9934,"built":"old","size":2,"tag":"Fights on Friday, hymns on Sunday.","text":"The round arena on top of the old station. Zadie Lux plays five nights from 19 October, all sold out. Tickets are changing hands on Eighth Avenue for a month's wages."},
    {"id":"the-vessel","name":"The Vessel","district":"velvet","lat":40.7538,"lon":-74.0022,"built":"old","size":2,"tag":"A hundred and fifty stairs to nowhere.","text":"The copper honeycomb above the west side rail yards. AV taxis wait on the deck beside it, and the drivers eat on the steps."},
    {"id":"flatiron","name":"Flatiron Building","district":"velvet","lat":40.7411,"lon":-73.9897,"built":"old","size":1,"tag":"The thin edge where Broadway cuts Fifth.","text":"Everybody knows the building. Hardly anybody knows who owns it. Good corner to meet on, because you can leave in three directions."},
    {"id":"washington-arch","name":"Washington Square Arch","district":"velvet","lat":40.7312,"lon":-73.9971,"built":"old","size":2,"tag":"Chess by day, buskers by night.","text":"The marble arch at the foot of Fifth. The chess tables are never empty, and the regulars notice who sits down to play and who sits down to watch."},
    {"id":"stuyvesant-stack","name":"Stuyvesant Stack","district":"neonward","lat":40.7318,"lon":-73.978,"built":"new","size":2,"tag":"Eleven thousand neighbors, four working elevators.","text":"The Ward's own megabuilding, on the river side. Every floor has a noodle counter, and every floor says theirs is the original."},
    {"id":"williamsburg-bridge","name":"Williamsburg Bridge","district":"neonward","lat":40.7136,"lon":-73.9725,"built":"old","size":2,"tag":"The Ward on one side, the workshops on the other.","text":"Trains down the middle, scooters where the bikes used to be. On a clear night you can hear the Strip from halfway across."},
    {"id":"manhattan-bridge","name":"Manhattan Bridge","district":"neonward","lat":40.7075,"lon":-73.9908,"built":"old","size":2,"tag":"The blue one. The one that hums.","text":"Every train makes the whole bridge sing, and Chinatown sets its clocks by it."},
    {"id":"brooklyn-bridge","name":"Brooklyn Bridge","district":"ledger","lat":40.706,"lon":-73.9966,"built":"old","size":1,"tag":"Everybody walks it once.","text":"Stone towers, old cables, and a wooden walkway between the Ledger and Harborline. Couples hang locks on the railing. So do crews, after a job."},
    {"id":"old-exchange","name":"The Old Exchange","district":"ledger","lat":40.70682,"lon":-74.01104,"built":"old","size":3,"tag":"The bell still rings. Nobody trades.","text":"Six stone columns and a floor kept the way it was on the day the market died. The Canyon rents it out for parties."},
    {"id":"woolworth","name":"The Woolworth Building","district":"ledger","lat":40.71250,"lon":-74.00835,"built":"old","size":2,"tag":"Civicore keeps its offices here.","text":"A green copper crown over a gold lobby. Permits, procurement, and a waiting room with very good chairs. Nobody says no. It just takes a while."},
    {"id":"crown-court","name":"Crown Court","district":"ledger","lat":40.70904,"lon":-74.00655,"built":"new","size":2,"tag":"Faster than justice.","text":"BlackCrown's private court. You agree to it on page nineteen of something else, and you find that page afterwards."},
    {"id":"statue-of-liberty","name":"Statue of Liberty","district":"ledger","lat":40.6892,"lon":-74.0445,"built":"old","size":1,"tag":"The water comes up to her steps.","text":"The torch has its own generator, and the dock families take turns filling it. Ferries still slow down when they pass."},
    {"id":"governors-island","name":"Militech-Atlas, Governors Island","district":"ledger","lat":40.6895,"lon":-74.0168,"built":"new","size":1,"tag":"Readiness is a service.","text":"The arms company's proving ground, a short boat ride from the Ledger. An old round fort, a new landing deck, and test fire on weekday mornings. No tours."},
    {"id":"navy-yard","name":"The Navy Yard","district":"harborline","lat":40.7003,"lon":-73.9712,"built":"new","size":2,"tag":"AVs go in broken. They come out different.","text":"Dry docks turned into repair bays, big enough for a cargo lifter. The welders work under Local 88 rules, so nothing moves during lunch."},
    {"id":"verrazzano","name":"Verrazzano Bridge","district":"harborline","lat":40.6066,"lon":-74.0447,"built":"old","size":1,"tag":"The gate to the harbor.","text":"Every container the city lives on passes under it. Harborline on one shore, the Verge on the other."},
    {"id":"sugar-house","name":"The Sugar House","district":"scrapwick","lat":40.71409,"lon":-73.96755,"built":"old","size":3,"tag":"Brick walls, glass belly, yellow sign.","text":"The old sugar refinery on the river. Workshops upstairs, water in the basement, and a yellow sign the neighbors won't let go dark."},
    {"id":"digester-eggs","name":"The Eggs","district":"scrapwick","lat":40.73416,"lon":-73.94475,"built":"old","size":2,"tag":"Eight steel eggs and a smell.","text":"The waste plant on Newtown Creek, lit blue at night. If the wind is wrong you can find it with your eyes closed."},
    {"id":"big-allis","name":"Big Allis","district":"scrapwick","lat":40.759,"lon":-73.9455,"built":"old","size":2,"tag":"Red and white stacks on the river.","text":"The old power station. In the dark winters people came down to the water just to look at the smoke, because smoke meant heat."},
    {"id":"yankee-stadium","name":"Yankee Stadium","district":"northwall","lat":40.8296,"lon":-73.9262,"built":"old","size":1,"tag":"Lights on, gates open.","text":"In the dark winters it was the biggest kitchen in the city. People still leave a can of something at Gate 4 on opening day."},
    {"id":"concourse-one","name":"Concourse One","district":"northwall","lat":40.83396,"lon":-73.91822,"built":"new","size":2,"tag":"The block committee runs the elevators.","text":"A megabuilding on the ridge, painted floor by floor by whoever lived there that year. You can read its age from the street."},
    {"id":"the-apollo","name":"The Apollo","district":"northwall","lat":40.81011,"lon":-73.94985,"built":"old","size":3,"tag":"Be good or be gone.","text":"Amateur Night has run every week since the lights came back. The crowd decides, and the crowd is never wrong for long."},
    {"id":"st-john","name":"Cathedral of St. John","district":"northwall","lat":40.8038,"lon":-73.9619,"built":"old","size":3,"tag":"Still not finished.","text":"They laid the first stone in 1892. Every generation adds a piece and leaves the scaffolding for the next one."},
    {"id":"the-third","name":"The City's Third","district":"northwall","lat":40.7992,"lon":-73.8928,"built":"new","size":2,"tag":"What the city paid for.","text":"Flood gates that stop a third of the way across the water. City Hall ran out of money, or interest. Northwall finished its own wall on weekends."},
    {"id":"embers-rikers","name":"EMBERS Field Base, Rikers","district":"northwall","lat":40.7915,"lon":-73.8826,"built":"new","size":2,"tag":"Temporary. Until further notice.","text":"The emergency task force parks its armor here, behind floodlights, one bridge from the city. The sign says TEMPORARY. It has been repainted twice."},
    {"id":"gw-bridge","name":"George Washington Bridge","district":"northwall","lat":40.8525,"lon":-73.9585,"built":"old","size":1,"tag":"The way out.","text":"Two decks over the Hudson. People who leave the city for good like to do it on the upper one, for the view."},
    {"id":"savings-clock","name":"The Savings Bank Clock","district":"grid","lat":40.68565,"lon":-73.97757,"built":"old","size":2,"tag":"Four faces. One of them is right.","text":"The tall clock tower where Brooklyn's avenues meet. Locals know which side to look at, and won't tell you."},
    {"id":"utica-stack","name":"Utica Stack","district":"grid","lat":40.66882,"lon":-73.93140,"built":"new","size":2,"tag":"If the elevator is out, everyone knows your floor.","text":"A megabuilding on top of the Utica Avenue station. Barbers on four, a school on eleven, and a rooftop pitch with a waiting list."},
    {"id":"flatbush-junction","name":"Flatbush Junction","district":"grid","lat":40.63235,"lon":-73.94763,"built":"new","size":2,"tag":"The end of the line, stacked forty floors high.","text":"The 2 and the 5 stop here and the buses take over. The ground floor is one long market with six ways out."},
    {"id":"jamaica-terrace","name":"Jamaica Terrace","district":"grid","lat":40.70220,"lon":-73.80093,"built":"new","size":2,"tag":"Halfway to everywhere.","text":"A megabuilding over the old rail hub. Shift workers rent beds here by the four hours, between two jobs and two trains."},
    {"id":"jackson-one","name":"Jackson Heights One","district":"grid","lat":40.74622,"lon":-73.89130,"built":"new","size":2,"tag":"A hundred kitchens, windows open.","text":"The elevated 7 runs right past the fourth floor. Regulars pick their dinner by smell and get off at the next stop."},
    {"id":"flushing-gate","name":"Flushing Gate","district":"grid","lat":40.75975,"lon":-73.83005,"built":"new","size":1,"tag":"Last stop on the 7. Follow the steam.","text":"The Grid's eastern door: two joined megabuildings with a food hall across the first six floors."},
    {"id":"unisphere","name":"The Unisphere","district":"grid","lat":40.7461,"lon":-73.8448,"built":"old","size":1,"tag":"The world, slightly rusted.","text":"A steel globe twelve floors high in the park at Flushing. Families meet here on Sundays because nobody can miss it."},
    {"id":"kennedy-skyport","name":"Kennedy Skyport","district":"grid","lat":40.644,"lon":-73.783,"built":"new","size":1,"tag":"Last call for everywhere else.","text":"The old airport, raised on legs when the bay came up. Orbital shuttles for people with clearance, freight for everybody else, and one white curved terminal that people still dress up for."},
    {"id":"laguardia","name":"LaGuardia, Closed","district":"grid","lat":40.775,"lon":-73.873,"built":"old","size":3,"tag":"All flights delayed since the flood.","text":"The water took the runways and left the control tower. On dry nights people race on the strip that's left."},
    {"id":"wonder-wheel","name":"The Wonder Wheel","district":"grid","lat":40.574,"lon":-73.979,"built":"old","size":1,"tag":"Still turning.","text":"Coney Island's wheel, with the dead parachute tower beside it. At high tide the boardwalk is a pier. The hot dogs are real, mostly."},
    {"id":"fresh-kills","name":"Fresh Kills Hill","district":"verge","lat":40.578,"lon":-74.187,"built":"old","size":3,"tag":"The highest ground on the shore.","text":"Fifty years of the city's garbage with grass on top. There are goats now, and a radio mast nobody has claimed."}
  ],
  rumors: [
    {"id":"velvet-code","name":"Velvet Code Club","district":"velvet","lat":40.7405,"lon":-74.0068,"radius":175,"tag":"No listing. The door code goes around privately. Having it says something about you."},
    {"id":"skullhand","name":"Skullhand Chop","district":"scrapwick","lat":40.7402,"lon":-73.93,"radius":200,"tag":"Skullhand's seen three arms this season that don't exist. Current-gen. Serials and everything."},
    {"id":"burnbench","name":"The Burnbench","district":"scrapwick","lat":40.7238,"lon":-73.9198,"radius":200,"tag":"Gear that's been somewhere it shouldn't goes to Burnbay to die. Honestly, for once."},
    {"id":"race-nights","name":"Race nights","district":"scrapwick","lat":40.733,"lon":-73.908,"radius":325,"tag":"Closed highway, open throttle. Ask at the barrier which night."},
    {"id":"hollow-floors","name":"The Hollow Floors","district":"northwall","lat":40.8252,"lon":-73.9098,"radius":200,"tag":"The Hollow Floors got inspected Tuesday. Nothing found. Nothing's ever found."},
    {"id":"ferry-black","name":"Ferry Black","district":"harborline","lat":40.6622,"lon":-74.0128,"radius":225,"tag":"A ferry runs every night and nobody checks names."},
    {"id":"blackmarket-wharf","name":"BlackMarket Wharf","district":"verge","lat":40.635,"lon":-74.165,"radius":275,"tag":"Lot numbers, cold manifests. Don't go to the Black Piers to browse."},
    {"id":"drownlight","name":"Drownlight","district":"verge","lat":40.595,"lon":-73.79,"radius":275,"tag":"Dock lights set wrong on purpose. If the lantern says turn, turn."},
    {"id":"porcelain-fares","name":"Porcelain fares","district":"velvet","lat":40.7356,"lon":-74.00384,"radius":250,"tag":"Velvet club girls who tip exactly 15% and give the address like it's recorded."},
    {"id":"bowery-recovery","name":"Bowery recovery crews","district":"neonward","lat":40.72215,"lon":-73.99199,"radius":225,"tag":"Bowery tow crews carry Halcyon cards now. To the cops, a pickup is a tow job."},
    {"id":"low-water","name":"Low Water","district":"grid","lat":40.6735,"lon":-73.9885,"radius":300,"tag":"A flood tank with a sound system. If you hear bass under the street, find the ramp down."},
    {"id":"hyena-country","name":"Hyena country","district":"scrapwick","lat":40.7258,"lon":-73.9355,"radius":225,"tag":"Don't fall asleep near the Yards fence. Hyenas took a guy's arm. He was awake for it."},
    {"id":"chalk-doses","name":"Chalk doses","district":"grid","lat":40.653,"lon":-73.95,"radius":200,"tag":"Half-price STABILIS by the bus stop. Half of it is chalk. Guess which half you got."},
    {"id":"stall-money","name":"Stall money","district":"neonward","lat":40.7214,"lon":-73.9875,"radius":200,"tag":"Stalls pay three hundred a week now. The dumpling lady said no. Go look at her stall."}
  ],
  homes: [
    {"id":"home-medono","pc":"Medono","district":"neonward","lat":40.7284,"lon":-73.9838,"color":"#ff4fa3","note":"Frame_Drop. Above the old ramen shop."},
    {"id":"home-lucas","pc":"Lucas","district":"velvet","lat":40.7468,"lon":-74.0008,"color":"#9b6dff","note":"STARR. Chelsea, five minutes from the el."},
    {"id":"home-li","pc":"Li","district":"grid","lat":40.6656,"lon":-73.9094,"color":"#f2e85a","note":"Ch00mCh3n. The Complexes."},
    {"id":"home-quinn","pc":"Quinn","district":"northwall","lat":40.8232,"lon":-73.9152,"color":"#ff8a4c","note":"METER. The Pressure Blocks."}
  ],
  neighborhoods: [
    {"name":"Court Spine","district":"ledger","lat":40.7165,"lon":-74.0028},
    {"name":"The Canyon","district":"ledger","lat":40.7072,"lon":-74.0098},
    {"name":"Chinatown","district":"neonward","lat":40.717,"lon":-73.9972},
    {"name":"The Strip","district":"neonward","lat":40.7236,"lon":-73.9905},
    {"name":"Japantown","district":"neonward","lat":40.729,"lon":-73.9858},
    {"name":"Junction 8","district":"neonward","lat":40.7255,"lon":-73.9882},
    {"name":"Gallery Mile","district":"velvet","lat":40.7488,"lon":-74.0052},
    {"name":"Velvet Row","district":"velvet","lat":40.7405,"lon":-74.0075},
    {"name":"Mirror Clinic Strip","district":"velvet","lat":40.7425,"lon":-73.9958},
    {"name":"Blackstairs","district":"velvet","lat":40.7368,"lon":-73.999},
    {"name":"Chelsea","district":"velvet","lat":40.7445,"lon":-74.001},
    {"name":"The Spine Proper","district":"crownspine","lat":40.755,"lon":-73.9815},
    {"name":"Trauma Row","district":"crownspine","lat":40.7652,"lon":-73.9573},
    {"name":"The Enclaves","district":"crownspine","lat":40.776,"lon":-73.9615},
    {"name":"The Wall Line","district":"northwall","lat":40.8085,"lon":-73.9245},
    {"name":"Saint Avenue","district":"northwall","lat":40.8143,"lon":-73.9205},
    {"name":"The Commons","district":"northwall","lat":40.8192,"lon":-73.9128},
    {"name":"Pressure Blocks","district":"northwall","lat":40.8245,"lon":-73.9125},
    {"name":"Ironworks Row","district":"scrapwick","lat":40.74,"lon":-73.9338},
    {"name":"Warehouse Mile","district":"scrapwick","lat":40.7338,"lon":-73.9265},
    {"name":"Burnbay","district":"scrapwick","lat":40.7232,"lon":-73.9205},
    {"name":"The Yards","district":"scrapwick","lat":40.7278,"lon":-73.941},
    {"name":"Long Island City","district":"scrapwick","lat":40.748,"lon":-73.944},
    {"name":"Bonded Yard 9","district":"harborline","lat":40.696,"lon":-73.996},
    {"name":"The Line","district":"harborline","lat":40.681,"lon":-74.006},
    {"name":"Fish Exchange","district":"harborline","lat":40.6845,"lon":-74.003},
    {"name":"Clinic Row","district":"grid","lat":40.651,"lon":-73.953},
    {"name":"The Complexes","district":"grid","lat":40.6645,"lon":-73.911},
    {"name":"The Gridline","district":"grid","lat":40.6712,"lon":-73.9425},
    {"name":"Service Plaza","district":"grid","lat":40.6705,"lon":-73.9262},
    {"name":"Flushing edge","district":"grid","lat":40.759,"lon":-73.83},
    {"name":"The Breakers","district":"verge","lat":40.5845,"lon":-73.821},
    {"name":"Blackwater Reach","district":"verge","lat":40.6055,"lon":-73.8235},
    {"name":"Cold Harbor","district":"verge","lat":40.6395,"lon":-74.18},
    {"name":"The Black Piers","district":"verge","lat":40.6345,"lon":-74.1655}
  ],
  factions: {
    "BlackCrown": {
      "crownspine": 3,
      "ledger": 2,
      "neonward": 1,
      "grid": 1
    },
    "City Hall / Civicore": {
      "ledger": 3,
      "grid": 2,
      "crownspine": 1,
      "northwall": 1
    },
    "Velvet Syndicate": {
      "velvet": 3,
      "crownspine": 2,
      "neonward": 1
    },
    "Orchid Biolabs": {
      "scrapwick": 3,
      "grid": 2,
      "northwall": 1
    },
    "OmniFeed": {
      "neonward": 3,
      "ledger": 1,
      "crownspine": 1
    },
    "Trauma Team": {
      "crownspine": 3,
      "velvet": 1
    },
    "Halcyon Security": {
      "crownspine": 2,
      "ledger": 1,
      "velvet": 1
    },
    "Afterimage": {
      "harborline": 3,
      "neonward": 1,
      "grid": 1
    },
    "Local 88": {
      "harborline": 3
    },
    "Iron Dragons": {
      "harborline": 2,
      "neonward": 1
    },
    "Harbourlight": {
      "harborline": 3,
      "grid": 1
    },
    "Tidehounds": {
      "verge": 3,
      "scrapwick": 1
    },
    "Chrome Hyenas": {
      "scrapwick": 1,
      "verge": 1
    }
  },
  ferries: [{"name":"Staten Island Ferry","path":[[40.7013,-74.0132],[40.69,-74.03],[40.67,-74.05],[40.6437,-74.073]]},{"name":"East River","path":[[40.703,-74.006],[40.705,-73.99],[40.712,-73.973],[40.72,-73.964],[40.731,-73.962],[40.744,-73.959]]},{"name":"Astoria","path":[[40.744,-73.959],[40.752,-73.956],[40.762,-73.946],[40.77,-73.937]]},{"name":"Rockaway","path":[[40.7013,-74.0115],[40.68,-74.03],[40.63,-74.045],[40.58,-74.035],[40.565,-73.99],[40.565,-73.88],[40.578,-73.845],[40.587,-73.814]]},{"name":"South Brooklyn","path":[[40.7013,-74.0115],[40.695,-74.005],[40.68,-74.015],[40.656,-74.02]]}]
};
