# Compound, map and mission
Files: `src/map/compound.ts` (what was added to the fort), `src/map/khyberMap.ts` and `src/terrain/` (the ground, from Khyber 1879), `src/sim/world.ts` (`tasks`, `mission`, `end`), `src/terrain/pathfind.ts`.

## Now
- The map is 1,600 × 1,200 m on a 4 m grid. The Old Fort is at (−222, −318), level inside a radius of 27 m.
- Two ways in: West (set down by the side valley's mouth) and East (the valley south of the long ridge), each with its own meeting place. You land up to about 35 m from the marked cross.
- Tasks: confirm the airmen (a look at 4× or more held on them for 2 s), kill the commander, kill the radio operator, bring everyone alive to within 35 m of the meeting place. Killing an airman loses.
- Positions tested to see the airmen, commander and radio operator: about (−344, 84) from the west and (412, −24) from the east, 400–700 m from the fort.
- Bot results on 2026-12-30: 5 of 6 night missions won, 8–11 minutes each.

## Known weak points
- Houses are solid boxes: no rooms, doors or roofs to stand on.
- The map is small enough that finding your way is not very hard.
- The airmen only sit there.

## Next (stage 4)
1. The rescue: rooms and doors in the fort, freeing the airmen, one who must be carried or helped, getting them out under fire.
2. A map of about 4 × 4 km. The 4 m grid would grow about eightfold, so test loading time and memory on a phone before building on it.
3. More ways in, other weather, a different layout of guards each time.

### The rescue: proposed 2026-12-30; building on hold
Owner, 2026-12-30: the airmen get away by helicopter. He also wants randomised missions and locations, so **do not build yet**: wait for the main (planning) thread to say how. The rooms, doors and pick-ups below are worked out for the Old Fort only and may have to become general.
Full proposal: https://claude.ai/artifact/TPQhkBJnWUnXRScSDURQVQ
- A second mission beside the present one. One man goes in, the other covers from the hill. Pilot outside under the lamp and able to walk; navigator wounded, in one of three rooms, and carried at about 1.2 m/s.
- The house (9 × 8 m) becomes two rooms; a new low building against the west wall holds the radio room and a store. Doors at offsets from the fort: (5.6, −2), (10.2, −10), (−13, 2), radio (−13, −4). Checked with `space.sight`: all but the second are seen from both tested firing positions.
- Path from the house to the present meeting places is about 900 m: 14–16 minutes carrying. Level, hidden pick-ups found by calculation, not walked: (−444, −200), 335 m; (−76, −104), 410 m.
- Rooms need a finer walking grid inside the fort: `PathFinder` works on 4 m cells and a house blocks them. Boxes stand on the ground, so lintels and roofs need a raised box in `space.ray`.
