# Compound, map and mission
Files: `src/map/places.ts` and `src/sim/plan.ts` (drawn missions), `src/map/compound.ts` (what was added to the fort), `src/map/khyberMap.ts` and `src/terrain/` (the ground, from Khyber 1879), `src/sim/world.ts` (`tasks`, `mission`, `end`), `src/terrain/pathfind.ts`.

**Aim** (owner, 2026-12-30): play like ARMA or Squad, success earned, small numbers, single player. For this area that suggests: the way in and the way out matter as much as the shot, and going carefully must pay.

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

### Randomised missions: step 1 built 2026-12-30
Full proposal: https://claude.ai/artifact/V75cYMFzqcqDVRhVQ99auZ
- Owner, 2026-12-30: the objective and the place should differ each time; civilians and animals that can raise the alarm, and some vehicles; a reason to go slowly on the walk in; like ARMA or Squad, without large numbers, single player. Random places first, then the walk in, then the rescue.
- Owner, 2026-12-30: killing a civilian does **not** lose the mission but may count against you. Civilians may slip indoors and call the enemy, so each needs a home with a door near. **The player is never told that the alarm is up** or that help has come; he hears the shout if he is near enough. The debriefing at the end still says when it was raised.
- `map/places.ts`: the five places (fort, hamlet, farm, block, camp), with the rounds, sets, posts, lamps and stores each may use. `pitch` puts up and takes down the tents and barriers special to a mission; **one world at a time to a map**.
- `sim/plan.ts`: `drawPlan` picks from these by seed. 11 to 14 men (and 3 more at the other place, when you are told only that it is one of two); start 450–800 m off and way out both hidden from the place. `World` takes it as `setup.plan`; without one it is the first mission, unchanged.
- To change a place, edit `places.ts`, then run `tests/places.ts`: it checks that everyone has room to stand, that every post can be reached and that the commander and the set can be shot at from two sides or more.
- Animals and people in a drawn mission: they stay where Guards put them, but none within 150 m of the start; the fort's dog goes to wherever the band is (6 times in 10).
- Bot, 2026-12-30, with guards that hunt and a squad that takes cover, before the animals: first mission 4 of 4; fort 2, block 2, camp 2, farm 1, hamlet 1 of 3. It nearly always kills both men; the losses come on the way out, where it walks straight past men who are looking for it, and sometimes it finds no clear shot at the hamlet or the roadblock. This shows each can be won, not how hard it is for a person.
- Agreed with Guards: this area says where people, animals and vehicles belong, as data shaped like `posts` with a `kind` and the place they go to raise the alarm (`beasts` for animals); Guards decides behaviour.
- For the mortar: help gets down on the valley road 200–300 m short of the place; in a rescue nearly all guards are within 25–35 m of the airmen; the choice belongs in `#orders`.

Next: 1. the walk in: lookout pairs, and random places for the animals and people Guards has put in (`beasts`, `folk`), and later the pickup (`trucks`). A drawn mission at the hamlet or the farmstead leaves the people living among the band: decide whether they should be turned out. How killing civilians counts at the end (`stats.civilians`). 2. The rescue. 3. Destroying the arms and stealing the papers.
