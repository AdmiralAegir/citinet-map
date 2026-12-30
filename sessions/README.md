# Session files

After a session, add one file here named after the session: `S11.json`, `S12.json`, and so on.
When it lands on GitHub, the map updates itself within about two minutes.
Files starting with `_` (like `_example.json`) are ignored. Copy `_example.json` to start.

**This folder is public. Never write GM secrets here.** The file is visible the moment it's uploaded.

## What goes in a file

| Section | What it does |
| --- | --- |
| `session` | The session number. Required. Each number is applied once. |
| `add` | New places. Get the NEW tag automatically. |
| `update` | Change a place by its `id`: `visited`, `name`, `tag`, `text`, `type`, or move it. |
| `remove` | Ids of places to take off the map. |
| `keepNew` | Ids that keep their NEW tag one more session. All other NEW tags are cleared. |
| `now` | Ids of the places that matter now, for everyone: they get the amber pin. Replaces the last list; `[]` empties it. Only what the players know about. |
| `rumors` | `add` / `remove` street tags (fuzzy circles; `radius` in meters, default 175). |
| `homes` | Move a crew home: `id` plus a location, optional `note`. |
| `stamp` | Optional. Defaults to `UPDATED AFTER SESSION <n>`. |

## Saying where a place is (pick one)

- `"at": "Canal St & Mott St"`: a street corner. Add `"zone": "neonward"` if the two streets cross in more than one zone.
- `"coords": "40.7172, -73.9970"`: right-click the spot in Google Maps and click the numbers to copy them.
- `"near": "kess"`: next to a place already on the map. Nudge with `"north": 40, "east": -20` (meters).

The zone is worked out from the spot. `visited` defaults to true; set `"visited": false` for places the crew has only heard of.

## Place types

civic, media, corp, market, club, bar, food, landmark, garden, school, arena, hotel, clinic, street, retail, industrial,
business, workshop, ripperdoc, courier, harbor, transit, residential, shop, water

## If the update stops

Open the **Actions** tab, click the red run, and read the message under **Apply session files**.
It names the file, the entry and what to fix. Edit the file on GitHub, commit, and it runs again.
