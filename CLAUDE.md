# Khyber Rescue: handoff notes for Claude

A first-person sniper-and-spotter game in a browser, on the Khyber map of the owner's other game, *Khyber 1879*. Read this first.

## The owner's decisions
- **Separate from Khyber 1879 in every way** (2026-12-30): own repository, own artifact, own saved settings (`khyber-rescue.settings`). Never change the khyber-1879 repository or its artifact from here. Files were copied once from khyber-1879 commit 2326adb; the two may now differ.
- **First person**, through each man's own eyes, switching between specialists and giving the others orders.
- Compass and paper map for finding the way (no marker for where you are); wind and bullet drop must be allowed for.
- The aim of the whole game: rescue downed airmen from a compound. Work in stages; ask before large additions.
- Replies are read on a phone: lead with the answer, keep it short. The game is played on a computer and, since 2026-12-30 (owner), on a phone by touch.

- **Aim for the whole game** (2026-12-30): it should play like ARMA or Squad, so that success feels earned, but without large numbers of men. Single player only.
- Also decided 2026-12-30: the objective and the place change each time; civilians, animals and some vehicles on the map, who can raise the alarm; the airmen leave by helicopter; the mortar is a team off the map, called by radio, and waits for the plan for randomised missions.
- First verdict (2026-12-30): "Great fun." Work now goes on in a Claude project, one thread to each area.

### Playtests (owner's words, shortened)
- 2026-12-30, computer: smooth, but grass and the like pop in. Lost, but it was fair. Shooting felt good. Guards a little too accurate from a huge distance. The walk in was a little dull; did not get lost; wants a reason to be careful and go slowly.
- 2026-12-30, second time, with random places, animals, people and the truck in: "a little bit boring". Too much walking, and one easy solution (shooting from far off). Likes how the game conveys the scale of the landscape: cutting the walking must not lose that.
  - Measured with the bot, 25 drawn missions by night, firing from over 300 m: 15 minutes in all (middle value), 6 of them walking in, 27 seconds of shooting at the two leaders. Both killed in 21 of 25, the squad hurt before the last of those shots in 2. The danger comes afterwards, on the way out (11 of 25 won). By day the bot, which walks upright, was usually caught.

## Threads and areas
Each thread keeps to one area. At the start read this file and that area's notes, and no others unless the task needs them.

| Thread | Notes | Mostly works in |
|---|---|---|
| Planning and playtests | this file | the notes; small fixes only |
| Squad and orders | `docs/notes/squad.md` | `sim/mate.ts`, `sim/man.ts` |
| Shooting and wind | `docs/notes/shooting.md` | `sim/ballistics.ts`, `sim/wind.ts` |
| Guards | `docs/notes/guards.md` | `sim/guards.ts` |
| Compound, map and mission | `docs/notes/mission.md` | `map/`, `terrain/` |
| Look and sound | `docs/notes/look-sound.md` | `render/`, `ui/sound.ts` |
| Controls and screen | `docs/notes/controls.md` | `main.ts`, `ui/`, `index.html`, `styles.css` |

`sim/world.ts` is shared by all: keep changes there small and to the point. If a task needs real work in another area, say so and leave a line under "Next" in that area's notes.

### Working alongside other threads
1. Start: get the newest `main` from GitHub. Do not rely on an old copy in the workspace.
2. Finish a batch: commit, `git pull --rebase origin main`, then rebuild `dist/` and run the tests for the area plus `tests/sim.ts`. If `dist/` conflicts, take either side and rebuild; never merge it by hand.
3. Push to `main`, then update the artifact from that same build. If `main` moved again before the push, repeat step 2.
4. Update the area's notes in the same commit: what changed, new weak points, what is next, and the owner's decisions with their date.

## Stages
1. **Done 2026-12-30:** sniper and spotter, night / first light / day, two ways in, patrolling guards, real ballistics and wind, compass, map, alarm and reinforcements. Mission: confirm the airmen, kill the commander and radio operator, get out.

Working order from here. The owner chose random places first, then the walk in, then the rescue (2026-12-30); the rest is not yet confirmed by him:

2. Under way: fairer guards, a squad of three who use cover, less pop-in, better figures, fixes to the controls. Then the owner plays it before more is built.
3. Randomised missions on the present map, with the dogs, herds, farmers and road patrols that make the walk in dangerous. Everything after this stands on it.
4. The rescue: rooms and doors, carrying a wounded man, the helicopter.
5. More specialists, one at a time (breacher, medic), each with one thing only he can do.
6. The mortar team, by radio.
7. A map of about 4 × 4 km, after a loading test on a phone.

## Build and test
- `node scripts/build.mjs` → `dist/` (committed). `node scripts/serve.mjs 8080` serves it. `tsc --noEmit -p .` type-checks.
- If esbuild cannot be installed: `mkdir -p node_modules; ln -s /opt/npm-tools/node_modules/esbuild node_modules/; ln -s /opt/npm-tools/node_modules/@esbuild node_modules/`.
- `node scripts/run.mjs tests/sim.ts`: rules without a browser (must all PASS). `tests/play.ts [n]`: a bot plays the mission n times from each side; it should win most. `tests/play.ts n place`: drawn missions there. `tests/places.ts`: every place is fair and can be drawn.
- Browser, with the server running and `PW=/opt/npm-tools/node_modules/x.js`: `node tests/keys.mjs` (keyboard and mouse), `node tests/full.mjs` (full screen), `node tests/phone.mjs` (touch, both ways up), `node tests/look.mjs [names]` (pictures to /tmp/kr). `window.__kr` reaches the running game.

## Where things are (src/)
(More in each area's notes.)
- `core/`, `terrain/`, `map/khyberMap.ts`, `render/{gl,meshes,foliage,crops}.ts`: from Khyber 1879 (`terrain/pathfind.ts`: nobody climbs high walls). `meshes.ts` still holds unused figure and gun builders.
- `map/places.ts`, `sim/plan.ts`: the five places and how a mission is drawn from them. `map/compound.ts`: what was added to the Old Fort, the guards' posts and routes, lamps, ways in and out.
- `sim/world.ts`: 60 Hz step, the player's man, movement, bullets, spotter's calls, mission. `space.ts`: exact rays against drawn ground, walls, rocks. `ballistics.ts`: weapons, G7 drag, `solve`, range card. `wind.ts`. `man.ts`: stance, hit shapes. `guards.ts`: sight, hearing, moods (routine, suspicious, alert, search). `mate.ts`: the man you are not.
- `render/renderer.ts`: from Khyber, cut down; lamps, grass, night vision added. `shapes.ts` and `gear.ts`: the parts men and weapons are made of. `bodies.ts`: those parts on a computed skeleton, also your own hands. `puffs.ts`: smoke, dust, tracer. `eye.ts`: camera.
- `ui/`: `hud.ts` (sights, compass, text), `map.ts` (paper map), `sound.ts` (all sounds made in code), `settings.ts`. `main.ts`: controls and loop; `press()` serves keys and touch buttons alike, `touches()` and `pad()` the touch screen (buttons in `index.html` `#touch`, class `touch` on the root). A new key needs a button too.

## Conventions
- Metres; +x east, +z south, y up. Yaw 0 faces south; bearing = 180 − yaw in degrees. In `bodies.ts` a figure's first axis is its left.
- Sight settings are in radians (`dialUp`, `dialRight`), shown in mils. Rifle set at 100 m.

## Publishing
Artifact: see `docs/ARTIFACT.md`. Publish `dist/index.html`, `main.js`, `styles.css`.
