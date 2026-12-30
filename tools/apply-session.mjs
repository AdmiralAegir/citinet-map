#!/usr/bin/env node
/* CITINET // apply-session
   Applies after-session update files (sessions/S11.json, S12.json, ...) to data.js.

   node tools/apply-session.mjs --all            apply every session file not applied yet (what GitHub runs)
   node tools/apply-session.mjs sessions/S11.json  apply one file
   node tools/apply-session.mjs --check sessions/S11.json   check only, change nothing

   A bad file stops everything: data.js is only written when every check passes.
   Format: see sessions/README.md and sessions/_example.json. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = ['civic','media','corp','market','club','bar','food','landmark','garden','school','arena','hotel','clinic','street','retail','industrial',
  'business','workshop','ripperdoc','courier','harbor','transit','residential','shop','water'];

/* ---------- load the map files ---------- */
function loadWindow(file) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
  return ctx.window;
}
const DATA_SRC = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8');
const HEADER = DATA_SRC.slice(0, DATA_SRC.indexOf('window.CITINET'));
const D = loadWindow('data.js').CITINET;
let GEO = null, STREETS = null;
const geo = () => GEO || (GEO = loadWindow('geo.js').CITINET_GEO);
const streets = () => STREETS || (STREETS = loadWindow('streets.js').CITINET_STREETS);
D.applied = D.applied || [];

/* ---------- geometry helpers ---------- */
const R = 6371000, LAT0 = 40.73, KX = Math.cos(LAT0 * Math.PI / 180) * Math.PI / 180 * R, KY = Math.PI / 180 * R;
const toM = ([lon, lat]) => [lon * KX, lat * KY];
const toLL = ([x, y]) => [x / KX, y / KY];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const round = v => Math.round(v * 1e5) / 1e5;

function inRing(pt, ring) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function zoneAt(lon, lat) {
  for (const f of geo().districts.features) {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys) {
      let inside = false; for (const ring of poly) if (inRing([lon, lat], ring)) inside = !inside;
      if (inside) return f.properties.id;
    }
  }
  return null;
}

/* ---------- street names ---------- */
const ORD = s => s.replace(/\b(\d+)(ST|ND|RD|TH)\b/g, '$1');
function normStreet(raw) {
  let s = ' ' + raw.toUpperCase().replace(/[.,']/g, ' ').replace(/\s+/g, ' ') + ' ';
  const subs = [[' STREET ', ' ST '], [' AVENUE ', ' AV '], [' AVE ', ' AV '], [' PLACE ', ' PL '], [' ROAD ', ' RD '], [' BOULEVARD ', ' BLVD '],
    [' DRIVE ', ' DR '], [' PARKWAY ', ' PKWY '], [' EXPRESSWAY ', ' EXPY '], [' LANE ', ' LN '], [' SQUARE ', ' SQ '], [' TERRACE ', ' TER '],
    [' HIGHWAY ', ' HWY '], [' SAINT ', ' ST '], [' EAST ', ' E '], [' WEST ', ' W '], [' NORTH ', ' N '], [' SOUTH ', ' S ']];
  for (const [a, b] of subs) while (s.includes(a)) s = s.replace(a, b);
  s = ORD(s).trim();
  const words = { FIRST: 1, SECOND: 2, THIRD: 3, FOURTH: 4, FIFTH: 5, SIXTH: 6, SEVENTH: 7, EIGHTH: 8, NINTH: 9, TENTH: 10, ELEVENTH: 11, TWELFTH: 12 };
  s = s.replace(/\b(FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|ELEVENTH|TWELFTH)\b/g, w => words[w]);
  return s;
}
let NAME_INDEX = null;
function nameIndex() {
  if (NAME_INDEX) return NAME_INDEX;
  NAME_INDEX = new Map();
  for (const f of streets().features) {
    const n = f.properties.n; if (!n) continue;
    if (!NAME_INDEX.has(n)) NAME_INDEX.set(n, []);
    NAME_INDEX.get(n).push(f);
  }
  return NAME_INDEX;
}
function streetSegs(raw) {
  const n = normStreet(raw), idx = nameIndex();
  const names = [...new Set([n, 'E ' + n, 'W ' + n, n.replace(/ AV$/, ' AVE'), n.replace(/^AV /, 'AVE '), n.replace(/^AV /, 'AVENUE ')])].filter(x => idx.has(x));
  const segs = [];
  for (const nm of names) for (const f of idx.get(nm)) {
    const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const l of lines) for (let i = 1; i < l.length; i++) segs.push([toM(l[i - 1]), toM(l[i])]);
  }
  return { segs, names, norm: n };
}
function suggest(norm) {
  const words = norm.split(' ').filter(w => w.length > 1);
  return [...nameIndex().keys()].filter(k => words.some(w => k.split(' ').includes(w))).slice(0, 8);
}
function segX(a, b) {
  const [p, p2] = a, [q, q2] = b;
  const r = [p2[0] - p[0], p2[1] - p[1]], s = [q2[0] - q[0], q2[1] - q[1]];
  const den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null;
  const t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / den, u = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / den;
  return t >= -0.02 && t <= 1.02 && u >= -0.02 && u <= 1.02 ? [p[0] + t * r[0], p[1] + t * r[1]] : null;
}
function nearPts(a, b) { // closest approach of two segments, by endpoints
  let best = [Infinity, null];
  const proj = (pt, [s, e]) => { const dx = e[0] - s[0], dy = e[1] - s[1], L = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((pt[0] - s[0]) * dx + (pt[1] - s[1]) * dy) / L)); return [s[0] + t * dx, s[1] + t * dy]; };
  for (const pt of a) { const q = proj(pt, b), d = dist(pt, q); if (d < best[0]) best = [d, [(pt[0] + q[0]) / 2, (pt[1] + q[1]) / 2]]; }
  for (const pt of b) { const q = proj(pt, a), d = dist(pt, q); if (d < best[0]) best = [d, [(pt[0] + q[0]) / 2, (pt[1] + q[1]) / 2]]; }
  return best;
}
function intersection(spec, zoneHint, where) {
  const parts = spec.split(/\s*(?:&|\/| and | x |@)\s*/i).filter(Boolean);
  if (parts.length !== 2) throw new Error(`${where}: "at" needs two streets, like "Canal St & Mott St" (got "${spec}")`);
  const A = streetSegs(parts[0]), B = streetSegs(parts[1]);
  for (const [S, p] of [[A, parts[0]], [B, parts[1]]])
    if (!S.segs.length) throw new Error(`${where}: no street called "${p}" (read as "${S.norm}"). Close matches: ${suggest(S.norm).join(', ') || 'none'}`);
  let hits = [];
  for (const a of A.segs) for (const b of B.segs) {
    if (Math.max(a[0][0], a[1][0]) + 40 < Math.min(b[0][0], b[1][0]) || Math.max(b[0][0], b[1][0]) + 40 < Math.min(a[0][0], a[1][0])) continue;
    if (Math.max(a[0][1], a[1][1]) + 40 < Math.min(b[0][1], b[1][1]) || Math.max(b[0][1], b[1][1]) + 40 < Math.min(a[0][1], a[1][1])) continue;
    const x = segX(a, b); if (x) { hits.push(x); continue; }
    const [d, m] = nearPts(a, b); if (d < 35) hits.push(m);
  }
  const groups = []; // one point per real crossing
  for (const h of hits) { const g = groups.find(g => dist(g[0], h) < 250); if (g) g.push(h); else groups.push([h]); }
  let cands = groups.map(g => { const c = toLL([g.reduce((s, p) => s + p[0], 0) / g.length, g.reduce((s, p) => s + p[1], 0) / g.length]); return { lon: c[0], lat: c[1], zone: zoneAt(c[0], c[1]) }; });
  if (zoneHint) cands = cands.filter(c => c.zone === zoneHint);
  if (!cands.length) throw new Error(`${where}: "${parts[0]}" and "${parts[1]}" don't cross${zoneHint ? ' in ' + zoneHint : ''}. Use "coords" instead (right-click the spot in Google Maps and copy the numbers).`);
  if (cands.length > 1) throw new Error(`${where}: "${spec}" crosses in ${cands.length} places (${cands.map(c => c.zone || 'outside the zones').join(', ')}). Add "zone": "<zone id>" to pick one.`);
  return cands[0];
}

/* ---------- where does a record go ---------- */
function locate(r, where, current) {
  let lon, lat;
  if (r.coords != null) {
    const m = String(r.coords).match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/);
    if (!m) throw new Error(`${where}: "coords" should look like "40.7172, -73.9970"`);
    lat = +m[1]; lon = +m[2];
  } else if (r.lat != null && r.lon != null) { lat = +r.lat; lon = +r.lon; }
  else if (r.at) ({ lon, lat } = intersection(r.at, r.zone, where));
  else if (r.near) {
    const ref = D.places.find(p => p.id === r.near) || D.rumors.find(p => p.id === r.near);
    if (!ref) throw new Error(`${where}: "near" points to "${r.near}", which isn't on the map`);
    lat = ref.lat; lon = ref.lon; if (r.north == null && r.east == null) { r.north = 45; r.east = 30; }
  } else if (current) return null; // update without moving
  else throw new Error(`${where}: say where it is with "at", "coords" or "near"`);
  if (r.north || r.east) { const m = toM([lon, lat]); [lon, lat] = toLL([m[0] + (+r.east || 0), m[1] + (+r.north || 0)]); }
  if (lat < 40.48 || lat > 40.93 || lon < -74.27 || lon > -73.68) throw new Error(`${where}: ${lat}, ${lon} is outside New York City. Lat comes first in "coords" (40.7…, -73.9…).`);
  const zone = zoneAt(lon, lat);
  if (!zone) throw new Error(`${where}: ${lat.toFixed(5)}, ${lon.toFixed(5)} is outside every zone (in the water, or in New Jersey)`);
  if (r.zone && r.zone !== zone) throw new Error(`${where}: that spot is in ${zone}, not ${r.zone}`);
  return { lat: round(lat), lon: round(lon), district: zone };
}
function areaFor(lat, lon, district) {
  let best = null, bd = Infinity;
  for (const n of D.neighborhoods || []) {
    if (n.district !== district) continue;
    const d = dist(toM([lon, lat]), toM([n.lon, n.lat])); if (d < bd) { bd = d; best = n.name; }
  }
  return bd < 1400 ? best : undefined;
}

/* ---------- checks ---------- */
function secretWords() {
  const raw = [process.env.CITINET_SECRET_WORDS || ''];
  const local = path.join(ROOT, 'tools', 'secret-words.local.txt');
  if (fs.existsSync(local)) raw.push(fs.readFileSync(local, 'utf8'));
  return raw.join('\n').split(/[\n,]/).map(w => w.replace(/#.*/, '').trim()).filter(Boolean);
}
const SECRETS = secretWords();
function scan(obj, where) {
  const text = JSON.stringify(obj).toLowerCase();
  for (const w of SECRETS) {
    const re = new RegExp('(^|[^a-z0-9])' + w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)');
    if (re.test(text)) throw new Error(`${where}: contains a word from your secret list, so the map was not updated. Remove the word from the session file.`);
  }
}
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ALLOWED = { add: ['id','name','type','at','coords','lat','lon','near','north','east','zone','area','tag','text','visited','new'],
  update: ['id','name','type','at','coords','lat','lon','near','north','east','zone','area','tag','text','visited','new'],
  rumor: ['id','name','at','coords','lat','lon','near','north','east','zone','radius','tag'], home: ['id','at','coords','lat','lon','near','north','east','zone','note'] };
function onlyKeys(r, kind, where) {
  for (const k of Object.keys(r)) if (!ALLOWED[kind].includes(k) && !k.startsWith('_'))
    throw new Error(`${where}: unknown field "${k}". Allowed: ${ALLOWED[kind].join(', ')}`);
}
function checkText(p, where) {
  if (!p.name || typeof p.name !== 'string') throw new Error(`${where}: needs a "name"`);
  if (p.type && !TYPES.includes(p.type)) throw new Error(`${where}: type "${p.type}" isn't one of: ${TYPES.join(', ')}`);
  if (p.tag && p.tag.length > 90) throw new Error(`${where}: "tag" is ${p.tag.length} characters; keep it under 90 (one line)`);
  if (p.text && p.text.length > 600) throw new Error(`${where}: "text" is ${p.text.length} characters; keep it under 600`);
}

/* ---------- apply one session ---------- */
function apply(file, S, log) {
  const n = S.session; const W = `${path.basename(file)}`;
  if (!Number.isInteger(n) || n < 1) throw new Error(`${W}: "session" must be the session number, e.g. 11`);
  const known = k => k in S;
  for (const k of Object.keys(S)) if (!['session','stamp','add','update','remove','keepNew','now','rumors','homes'].includes(k) && !k.startsWith('_'))
    throw new Error(`${W}: unknown section "${k}"`);
  for (const sec of ['add', 'update']) (S[sec] || []).forEach((r, i) => scan(r, `${W} ${sec} #${i + 1}`));
  ((S.rumors || {}).add || []).forEach((r, i) => scan(r, `${W} rumors.add #${i + 1}`));
  scan(S, W);
  const ids = new Set([...D.places.map(p => p.id), ...D.rumors.map(r => r.id), ...(D.landmarks || []).map(l => l.id)]);

  // NEW tags: last session's go off, this session's go on
  const keep = new Set(S.keepNew || []);
  for (const p of D.places) if (p.isNew && !keep.has(p.id)) { p.isNew = false; log.push(`- NEW tag cleared: ${p.name}`); }

  for (const id of S.remove || []) {
    const i = D.places.findIndex(p => p.id === id);
    if (i < 0) throw new Error(`${W} remove: no place with id "${id}"`);
    log.push(`- Removed: ${D.places[i].name}`); D.places.splice(i, 1); ids.delete(id);
  }
  (S.add || []).forEach((r, i) => {
    const where = `${W} add #${i + 1}${r.name ? ' (' + r.name + ')' : ''}`;
    onlyKeys(r, 'add', where); checkText(r, where);
    if (!r.type) throw new Error(`${where}: needs a "type" (${TYPES.join(', ')})`);
    const id = r.id || slug(r.name);
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`${where}: id "${id}" may only use a-z, 0-9 and -`);
    if (ids.has(id)) throw new Error(`${where}: id "${id}" is already on the map. Use "update" to change it, or give a different id.`);
    const loc = locate(r, where);
    const p = { id, name: r.name.trim(), district: loc.district, area: r.area || areaFor(loc.lat, loc.lon, loc.district), type: r.type,
      lat: loc.lat, lon: loc.lon, tag: r.tag || '', text: r.text || '', known: r.visited !== false, isNew: r.new !== false };
    if (!p.area) delete p.area;
    D.places.push(p); ids.add(id);
    log.push(`- Added: **${p.name}** (${p.type}) in ${D.districts[p.district].name}${p.area ? ', ' + p.area : ''} at ${p.lat}, ${p.lon}, id: ${id}`);
  });
  (S.update || []).forEach((r, i) => {
    const where = `${W} update #${i + 1} (${r.id || '?'})`;
    onlyKeys(r, 'update', where);
    const p = D.places.find(x => x.id === r.id);
    if (!p) throw new Error(`${where}: no place with id "${r.id}". Ids are in data.js, or at the end of the place's COPY LINK.`);
    const ch = [];
    for (const k of ['name','type','tag','text','area']) if (k in r) { p[k] = r[k]; ch.push(k); }
    if ('visited' in r) { p.known = !!r.visited; ch.push(r.visited ? 'visited' : 'not visited'); }
    if ('new' in r) { p.isNew = !!r.new; ch.push(r.new ? 'NEW' : 'not new'); }
    checkText(p, where);
    const loc = locate(r, where, p);
    if (loc) { Object.assign(p, loc); if (!('area' in r)) { const a = areaFor(loc.lat, loc.lon, loc.district); if (a) p.area = a; } ch.push('moved'); }
    log.push(`- Updated: **${p.name}** (${ch.join(', ') || 'no changes'})`);
  });
  const RZ = S.rumors || {};
  for (const id of RZ.remove || []) {
    const i = D.rumors.findIndex(r => r.id === id); if (i < 0) throw new Error(`${W} rumors.remove: no tag "${id}"`);
    log.push(`- Street tag removed: ${D.rumors[i].name}`); D.rumors.splice(i, 1); ids.delete(id);
  }
  (RZ.add || []).forEach((r, i) => {
    const where = `${W} rumors.add #${i + 1}${r.name ? ' (' + r.name + ')' : ''}`;
    onlyKeys(r, 'rumor', where); checkText(r, where);
    const id = r.id || slug(r.name); if (ids.has(id)) throw new Error(`${where}: id "${id}" is already on the map`);
    const loc = locate(r, where), radius = Math.max(60, Math.min(900, +r.radius || 175));
    D.rumors.push({ id, name: r.name.trim(), district: loc.district, lat: loc.lat, lon: loc.lon, radius, tag: r.tag || '' }); ids.add(id);
    log.push(`- Street tag added: **${r.name}** (${radius} m) in ${D.districts[loc.district].name}`);
  });
  (S.homes || []).forEach((r, i) => {
    const where = `${W} homes #${i + 1} (${r.id || '?'})`; onlyKeys(r, 'home', where);
    const h = D.homes.find(x => x.id === r.id); if (!h) throw new Error(`${where}: no home "${r.id}" (${D.homes.map(h => h.id).join(', ')})`);
    if ('note' in r) h.note = r.note;
    const loc = locate(r, where, h); if (loc) Object.assign(h, loc);
    log.push(`- Home updated: ${h.pc}`);
  });
  if (S.now) {
    const bad = S.now.find(id => !D.places.some(p => p.id === id)); if (bad) throw new Error(`${W} now: no place with id "${bad}"`);
    D.now = S.now; log.push(`- Matters now: ${S.now.map(id => D.places.find(p => p.id === id).name).join(', ') || 'nothing'}`);
  }
  D.stamp = S.stamp || `UPDATED AFTER SESSION ${n}`;
  if (!D.applied.includes(n)) D.applied.push(n);
}

/* ---------- write data.js back ---------- */
function serialize() {
  const out = [];
  const line = v => JSON.stringify(v);
  out.push(`  stamp: ${line(D.stamp)},`);
  out.push(`  applied: ${line(D.applied)},`);
  out.push(`  districts: ${JSON.stringify(D.districts, null, 2).replace(/\n/g, '\n  ')},`);
  if (D.checkpoints) out.push(`  // route planner: known checkpoints and the time they add. enter = one zone, between = the line between two zones\n  checkpoints: ${JSON.stringify(D.checkpoints, null, 2).replace(/\n/g, '\n  ')},`);
  if (D.now) out.push(`  // places the GM keeps in sight for everyone: they get the amber pin. Only what the players know about\n  now: ${line(D.now)},`);
  if (D.logosFar) out.push(`  // where a zone's logo stands in the whole-city view, when its own spot is too crowded\n  logosFar: ${line(D.logosFar)},`);
  if (D.landmarks) out.push(`  // landmarks: buildings to find your way by. built: "old" is from old New York, "new" was built in the decades before 2076. size: 1 is visible from far away, 3 only up close.\n  // Each one has a 3D model in tools/landmark-models.mjs, except the ones with "own": structures.js and city3d.js draw those\n  landmarks: [\n${D.landmarks.map(x => '    ' + line(x)).join(',\n')}\n  ],`);
  for (const k of ['places', 'rumors', 'homes', 'neighborhoods'])
    out.push(`  ${k}: [\n${D[k].map(x => '    ' + line(x)).join(',\n')}\n  ],`);
  out.push(`  factions: ${JSON.stringify(D.factions, null, 2).replace(/\n/g, '\n  ')},`);
  out.push(`  ferries: ${line(D.ferries)}`);
  return HEADER + 'window.CITINET = {\n' + out.join('\n') + '\n};\n';
}

/* ---------- main ---------- */
const args = process.argv.slice(2);
const check = args.includes('--check');
let files = args.filter(a => !a.startsWith('--'));
if (args.includes('--all') || !files.length) {
  const dir = path.join(ROOT, 'sessions');
  files = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(f => /^S\d+\.json$/i.test(f))
    .sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1))).map(f => path.join('sessions', f));
}
const log = [], report = [];
let changed = false;
try {
  for (const f of files) {
    const full = path.resolve(ROOT, f);
    let S; try { S = JSON.parse(fs.readFileSync(full, 'utf8')); }
    catch (e) { throw new Error(`${path.basename(f)} isn't valid JSON: ${e.message}. Usually a missing comma or quote.`); }
    if (D.applied.includes(S.session) && !check) { report.push(`${path.basename(f)}: session ${S.session} already on the map, skipped`); continue; }
    const before = log.length; apply(f, S, log); changed = true;
    report.push(`### Session ${S.session} (${path.basename(f)})`, ...log.slice(before));
  }
  // whole-map sanity
  const seen = new Set();
  for (const p of [...D.places, ...D.rumors]) { if (seen.has(p.id)) throw new Error(`Duplicate id on the map: ${p.id}`); seen.add(p.id); }
  scan({ p: D.places, r: D.rumors, h: D.homes }, 'data.js');
} catch (e) {
  console.error('\nSTOPPED, nothing changed: ' + e.message + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Map update stopped\n\n${e.message}\n\nThe live map was not changed. Fix the session file and commit again.\n`);
  process.exit(1);
}
const summary = (report.length ? report.join('\n') : 'No new session files.') + (SECRETS.length ? `\n\nSecret-word check: ${SECRETS.length} words, all clear.` : '\n\nSecret-word check: no list set (add the SECRET_WORDS repository secret).');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Map update\n\n${summary}\n`);
if (check) console.log('\nCheck only: data.js not changed.');
else if (changed) { fs.writeFileSync(path.join(ROOT, 'data.js'), serialize()); console.log('\ndata.js updated.'); }
