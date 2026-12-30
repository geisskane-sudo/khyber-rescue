# Khyber Rescue: handoff notes for Claude

A first-person sniper-and-spotter game in a browser, on the Khyber map of the owner's other game, *Khyber 1879*. Read this first.

## The owner's decisions
- **Separate from Khyber 1879 in every way** (2026-12-30): own repository, own artifact, own saved settings (`khyber-rescue.settings`). Never change the khyber-1879 repository or its artifact from here. Files were copied once from khyber-1879 commit 2326adb; the two may now differ.
- **First person**, through each man's own eyes, switching between specialists and giving the others orders.
- Compass and paper map for finding the way (no marker for where you are); wind and bullet drop must be allowed for.
- The aim of the whole game: rescue downed airmen from a compound. Work in stages; ask before large additions.
- Replies are read on a phone: lead with the answer, keep it short. The game is played on a computer and, since 2026-12-30 (owner), on a phone by touch.

## Stages
1. **Done 2026-12-30:** sniper and spotter, night / first light / day, two ways in, patrolling guards, real ballistics and wind, compass, map, alarm and reinforcements. Mission: confirm the airmen, kill the commander and radio operator, get out.
2. Not started: more specialists (rifleman, medic, breacher), better orders and cover for squadmates.
3. Not started: mortar, laid by the spotter.
4. Not started: the rescue itself (rooms and doors, carrying a wounded man), a map of about 4 × 4 km.

## Build and test
- `node scripts/build.mjs` → `dist/` (committed). `node scripts/serve.mjs 8080` serves it. `tsc --noEmit -p .` type-checks.
- If esbuild cannot be installed: `mkdir -p node_modules; ln -s /opt/npm-tools/node_modules/esbuild node_modules/; ln -s /opt/npm-tools/node_modules/@esbuild node_modules/`.
- `node scripts/run.mjs tests/sim.ts`: rules without a browser (must all PASS). `tests/play.ts [n]`: a bot plays the mission n times from each side; it should win most.
- Browser, with the server running and `PW=/opt/npm-tools/node_modules/x.js`: `node tests/keys.mjs` (keyboard and mouse), `node tests/phone.mjs` (touch, both ways up), `node tests/look.mjs [names]` (pictures to /tmp/kr). `window.__kr` reaches the running game.

## Where things are (src/)
- `core/`, `terrain/`, `map/khyberMap.ts`, `render/{gl,meshes,foliage,crops}.ts`: from Khyber 1879 (`terrain/pathfind.ts`: nobody climbs high walls). `meshes.ts` still holds unused figure and gun builders.
- `map/compound.ts`: what was added to the Old Fort, the guards' posts and routes, lamps, ways in and out.
- `sim/world.ts`: 60 Hz step, the player's man, movement, bullets, spotter's calls, mission. `space.ts`: exact rays against drawn ground, walls, rocks. `ballistics.ts`: weapons, G7 drag, `solve`, range card. `wind.ts`. `man.ts`: stance, hit shapes. `guards.ts`: sight, hearing, moods (routine, suspicious, alert, search). `mate.ts`: the man you are not.
- `render/renderer.ts`: from Khyber, cut down; lamps, grass, night vision added. `bodies.ts`: men and weapons from simple shapes on a computed skeleton, also your own hands. `puffs.ts`: smoke, dust, tracer. `eye.ts`: camera.
- `ui/`: `hud.ts` (sights, compass, text), `map.ts` (paper map), `sound.ts` (all sounds made in code), `settings.ts`. `main.ts`: controls and loop; `press()` serves keys and touch buttons alike, `touches()` and `pad()` the touch screen (buttons in `index.html` `#touch`, class `touch` on the root). A new key needs a button too.

## Conventions
- Metres; +x east, +z south, y up. Yaw 0 faces south; bearing = 180 − yaw in degrees. In `bodies.ts` a figure's first axis is its left.
- Sight settings are in radians (`dialUp`, `dialRight`), shown in mils. Rifle set at 100 m.

## Publishing
Artifact: see `docs/ARTIFACT.md`. Publish `dist/index.html`, `main.js`, `styles.css`.
