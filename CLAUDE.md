# CitiNet city map

The players' map of a Cyberpunk NYC campaign: a static site on GitHub Pages, no build step and no dependencies to install.

**This repository and everything in it is public, and players read it.** That includes commit messages, pull requests, comments in code and this file. Never write GM secrets, plans or hidden links between people and places. If you're not sure players know something, leave it out and ask.

`README.md` lists every file and whether to edit it by hand. `sessions/README.md` has the session file format.

## Shipping
- Every push to `main` publishes the site within minutes, and players use it. Work on a branch, open a pull request, and merge only on the GM's yes.
- The publish run commits to `main` itself after a session file ("Map: apply session update"). Fetch before you start.

## After a session
- Add one file, `sessions/S<number>.json`. Don't edit `data.js` for this: the publish run does it.
- Check it first: `node tools/apply-session.mjs --check sessions/S<number>.json`. Without `--check` the tool rewrites `data.js`.
- Each session number is applied once. A correction to a session that is already live needs the next file or a direct edit of `data.js`.

## Changing the map
- Look at it locally: `python3 -m http.server 8000`, then open http://localhost:8000.
- Don't hand-edit generated files (the README table says which). Change the tool that makes them and run it again.
- Keep the ids of places and zones. Links such as `#loc=kess` and `#district=neonward` depend on them.
- `apply-session.mjs` rewrites `data.js`. After adding a new section there, check that it survives a session update.
- Check a phone-sized screen as well as desktop. Extras load after the flat map and must be able to fail without breaking it.

## Look
- One shared dark palette for all buildings. A zone shows in its light and building styles, not by painting whole buildings in its colour. Markers match the place pins and stay quiet.
- For a new look, show the GM one finished sample and get a yes before doing the rest.
