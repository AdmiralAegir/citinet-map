# CitiNet // NYC Zone Map

The player-facing city map for Cyberpunk NYC, built to be embedded in the CitiNet public node in Notion.

**This repository is public. Never put GM secrets in it.**

## Files

| File | What it is | Edit it? |
|---|---|---|
| `index.html` | The map app | Rarely |
| `data.js` | Everything players see: zones, places, street tags, homes, neighbourhood names, factions, ferries, the update stamp | Updated for you by session files |
| `sessions/` | One small file per session (`S11.json`, …) with that session's map changes | **Yes, after every session** |
| `tools/apply-session.mjs` | Applies session files to `data.js` | No |
| `tools/publish-workflow.yml` | Copy of the publishing file, for `.github/workflows/publish.yml` | No |
| `geo.js` | Coastline, zone shapes, subway, city lights (generated from NYC Open Data and MTA data) | No |
| `streets.js` | Every street in the city (NYC street centerline data), packed small by `tools/pack-streets.mjs`; also used to find street corners | No |
| `guide.js` | The zone sign at the top, directions in words, and the markers people place | No |
| `buildings.js` | Where the invented 2076 buildings stand and how tall they are | No (recipe per zone in `tools/build-buildings.mjs`) |
| `city3d.js` | What they look like: wall and light colours per zone (`ZONE` at the top), building styles and landmarks | Rarely |
| `ground3d.js` | Everything between the buildings: streets, raised expressways, crossings, squares, markets, rail yards, parks, the waterfront, and the street life of each zone (`LIFE`) | Rarely |
| `pictures.js` | Which places have a picture in their panel (`img/place-<id>.webp`) | When a picture is added |
| `render3d.js` | Draws them on the graphics card: windows, neon, haze | No |
| `structures.js` | The hand-made big buildings (the ones marked `own` under `landmarks` in `data.js`) | Rarely |
| `night.js` | The night light: how walls, roofs, windows and wet streets catch the light. Without it the 3D city still works, plainer | Rarely |
| `boxes.js` | Reads `buildings.js` once for everything else: where a building stands and which one you tapped | No |
| `atlas.js` | The city from above: the whole-city view, the flat map on a phone, the yards between the buildings | Rarely |
| `focus.js` | The frame round what you pick, the light on a route, the camera angles, the STEEP button and the 3D quality | Rarely |
| `register.js` | The name and address you get when you tap an ordinary building. Lines per zone at the top | Yes, add lines when you like |
| `roads.js`, `routes.js` | The route network, and the route planner (speeds and waits at the top of `routes.js`) | Rarely |
| `img/` | Zone logos: `logo-<zone>.webp` on the map, `logo-<zone>-detail.webp` in the side panel | Replace a file to change a logo |
| `live.js` | The line to a page that holds the map in a frame (`?cn=window`). Not used when the map is opened on its own | No |
| `share.js`, `share.css` | Pointing, markers and one route shared through the page that holds the map. Opened on its own, the map keeps markers on your device as before | No |
| `quick.js`, `quick.css` | The same map as a low strip inside a page (`?cn=quick`) | No |
| `fonts.js` | Map label fonts (Rajdhani, Share Tech Mono) | No |
| `lib/` | MapLibre, the open-source map engine (BSD licence) | No |
| `preview.png` | The picture Discord shows when you post a link | Optional |

## Put it online (GitHub Pages, one time)

1. Create a **public** repository named `citinet-map`.
2. Click **uploading an existing file**, drag in everything from the zip (keep `lib`, `tools` and `sessions` as folders), then **Commit changes**.
3. **Add file → Create new file**, name it `.github/workflows/publish.yml`, paste the contents of `tools/publish-workflow.yml`, commit.
4. **Settings → Pages**: set Source to **GitHub Actions**.
5. **Actions → Publish CitiNet map → Run workflow**. After a minute or two the map is live at `https://<your-username>.github.io/citinet-map/`.
6. Optional: **Settings → Secrets and variables → Actions → New repository secret**, name `SECRET_WORDS`, value a comma-separated list of names players must not see yet. The update stops if a session file contains one.
7. For a preview card in Discord: open `index.html`, click the pencil, replace `YOUR-GITHUB-NAME` with your GitHub username, commit.

## Put it in Notion

1. Open the CitiNet public node page in Notion.
2. Type `/embed`, paste the GitHub Pages URL, and press **Embed link**.
3. Drag the embed to full width and about 800 px tall.

## Update it after a session

Add one file to `sessions/` named after the session (`S11.json`): **Add file → Upload files**, or **Create new file** and paste.
GitHub checks it, updates `data.js`, and republishes within about two minutes. A problem stops the run and leaves the live map as it was;
the **Actions** tab shows what to fix. Format and examples: `sessions/README.md` and `sessions/_example.json`.

Test a file on your own computer first (needs Node.js): `node tools/apply-session.mjs --check sessions/S11.json`.

## Links for Discord

Every place and zone has its own link:

- `…/citinet-map/#loc=kess` opens Kess's shop
- `…/citinet-map/#district=neonward` opens the Neon Ward

The **COPY LINK** button in the side panel gives you the link for whatever is open.

## Effects

The ✺ button switches the moving trains, ferries, traffic and city glow on or off. If a computer can't keep up, the map switches them off by itself once and says so; the ✺ button turns them back on.

## 3D and routes

The **3D** button (under LAYERS) switches the buildings on or off. A phone starts with the flat map and only loads 3D when you press that button: buildings first, streets and small details when it keeps up. A computer starts in 3D at medium quality and takes a step down by itself when it can't keep up; under LAYERS you can pick LOW, MEDIUM or HIGH. **STEEP** looks down more, so the streets stay in sight; a route switches it on by itself. After a crash the next start draws less, buildings last; every hour it gets one step back. On a phone you can turn the city with two fingers; the compass turns it back.
The yellow route button plans a trip between two places or points by car, transit, on foot or by AV, by day or at night. Known checkpoints and the minutes they add are in `data.js` under `checkpoints`.
**Landmarks** are the `landmarks` list in `data.js`: a name, a spot, a tag and a short text. Each one has a 3D model in `tools/landmark-models.mjs`, except the ones with `own`, which `structures.js` and `city3d.js` draw; one without a model gets a plain tower. Run `node tools/build-buildings.mjs` after adding or moving one.

**Markers** (crew tokens and pins) are saved in the browser of the person who places them, never in this repository. COPY LINK WITH MARKERS puts them in the link itself.

**Ordinary buildings** can be tapped too. Their names and addresses are filler from `register.js`: the same building always gives the same answer, until its spot or its lines change. **TIME FOR THE CREW** shows how long each crew member needs to get there by car, from home or from their marker.

After changing the street, zone or place data by hand, rebuild with `node tools/build-buildings.mjs` and `node tools/build-roads.mjs`. A place added by a session file works right away; it only gets its own building after a rebuild.

## Inside Notion

When the map is embedded, scrolling moves the Notion page as usual. Hold **Ctrl** (⌘ on Mac) while scrolling to zoom the map, or use the + and − buttons.

## If the map shows "RECORD CORRUPTED"

Your last edit to `data.js` has a typo (usually a missing comma or quote). On GitHub, open `data.js`, click **History**, open the last commit and fix or revert it. The map comes back as soon as the file is valid again.
