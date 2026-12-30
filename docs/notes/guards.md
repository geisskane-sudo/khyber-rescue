# Guards
Files: `src/sim/guards.ts`; the road patrol in `src/sim/trucks.ts` (shape in `src/render/trucks.ts`, road in `trucks` in `compound.ts`); the people of the place in `src/sim/folk.ts` (places in `folk` in `compound.ts`); dogs and goats in `src/sim/beasts.ts` (shapes in `src/render/beasts.ts`, places in `beasts` in `compound.ts`); their posts and routes are in `src/map/compound.ts` (`posts`); the alarm and reinforcements are in `src/sim/world.ts` (`alarm`, `mission`).

**Aim** (owner, 2026-12-30): play like ARMA or Squad, success earned, small numbers, single player. For this area that suggests: they must be dangerous but fair: when the player dies he should see what he did wrong.

## Now
- 14 guards: commander, radio operator, four sentries (tower, gate, east, north), one man with the prisoners, one by the fire, a picquet on the neck, a wall walker, and two pairs on patrol (the path up from the gorge, and the col to the west).
- Moods: routine → suspicious → alert → search → routine. Each man acts on what he saw, heard or was told.
- Sight in the open, standing still: 75 m at night, 190 m at first light, 420 m by day (`SIGHT`); more if you move or stand in lamplight, less if you crouch or lie. Lamps make a man visible to about 260 m.
- Hearing: reports, the snap of a passing bullet, strikes nearby, footsteps (38 m running, 14 m walking, 6 m crouched, 3 m crawling).
- A body found raises the alarm. A shout carries 130 m. If the man who shouts is within 130 m of the yard, the alarm goes up and the radio starts calling; men out of earshot stay on their rounds.
- After the alarm the commander takes shelter and the operator goes to the set. Ninety seconds on the radio brings six men from the north.
- All shooting is by real bullets with an aiming error (`shoot`). They hold fire beyond 420 m.
- The error starts large and settles over a few seconds with a man in view (`track`, `HURRY`). It grows beyond 100 m, when he runs across the front, and when bullets come back (`suppressed`); a man who throws himself down has to be found afresh.
- Guards fire by turns (`myTurn`): two at once at a near enemy, three at a far one. The rest go behind cover within 10 m or crouch (`shelter`).

- `keep` on a post (gate, tower, prisoners): he never leaves it, and goes back if driven off (`stand`).
- The rest hunt two by two (`pair`), each pair with its own `sector`. In a fight every second pair works round to the side (`around`) while the others fire or close to about 40 m. In a search (`hunt`) each pair works outwards over its ground, 20 m further each time, for up to 4 minutes after arriving; the second man keeps a few steps off the first.
- A shout gives a rough place only, worse the further off the enemy is; a man who sees you again calls out again.
- After a fight a man is `wary` for good: no sitting, shorter halts, his points visited in no fixed order, slightly sharper eyes.

- Dogs (`sense`): nose up to 55 m when the wind blows from you to him, 9 m otherwise; ears 5 m crawling to 55 m running; eyes 20 m at night. Half roused he growls (heard only near by); roused he barks, and after four barks up to three guards within 130 m go to look (`drawn`). Never an alarm by itself. Now and then a dog barks at nothing.
- Goats run from a man within 3.5 m (crawling) to 18 m (running); up to two guards within 70 m may look. Shots within 70 m stir both. Both can be shot.

- People (`Civ`, by `temper`): 3 in 10 freeze, 3 run, 2 kick up a fuss (up to three guards within 120 m come to look), 2 let you be. They notice you to 20 m by night, 80 m by day. Once indoors, or left alone out of your sight, one may call the band (`CALLS`); then `tip` sends four men to search about there, 30 m out, and leaves all of them wary. Never the alarm, no reinforcements, and the player is not told. By night all but the goatherds are indoors, but a barking dog may bring one to his door.
- `world.cuffable()` gives the man whose hands you could tie now (or null); `world.cuff()` starts it: three seconds, standing still. Pointing a weapon at a man within 14 m holds him still. A tied man found by a guard is freed and tells. `stats.civilians` and `stats.cuffed` count for the end.

- Road patrol (`Truck`): a pickup with three men goes the length of the valley road, halting 1 to 3½ minutes at each end. Whoever its headlamps fall on is seen to about 110 m. At anything seen, or firing heard within 250 m, it stops, the men get down and search, then climb in again. `send` brings it to the nearest place on the road (within 350 m) when a civilian has told; not for the alarm, which already brings help (with four men, called by the alarm, it was too deadly). Drawn missions, ten at each of four places: the bot won 19 of 40 without the truck and 20 with it, now that `tests/play.ts` leaves the road and lies down when it hears the engine. The bodywork stops bullets, the windows and open back do not; one rifle bullet in the engine wrecks it.
- A guard holds his fire while a comrade stands in the way (`shoot`).
- A man who rides has `ride` set; `think` is not run for him, only `glance`.
- A search leg that takes over 50 s is given up, so nobody searches for ever.

## Known weak points
- One guard at 10 m is still very deadly by day (about 3 s, standing).
- They do not treat wounded or use torches. Nobody replaces a dead man at a kept post.
- Reinforcements come down the road in a bunch, so they are an easy target until they reach the search.
- `thinkT` is set to a huge number in some browser tests to blind them; keep that working.

## Owner's decisions
- 2026-12-30: fairer shooting first, then searching and teamwork (pairs sharing out the ground, one pair firing while another works round, gate, tower and prisoners always guarded, a shout gives only a rough direction, wary for the rest of the mission).
- 2026-12-30, after playing: guards "a little too accurate from a huge distance". The walk in should give a reason to be careful and go slowly. Play should feel like ARMA or Squad, with success earned, in small numbers.
- 2026-12-30: animals first, then civilians, then vehicles. Animals make a noise and may draw attention within a reasonable distance. Not every civilian raises the alarm, and none runs across the map: some freeze, some run, some kick up a fuss, some are fine; one may slip indoors and call the enemy off screen, or may not. You can cuff one you cannot avoid. Killing one is no defeat but may count against you; avoiding them should always pay best. The player is **never told** that an alarm has been raised.

## Next
- Torches for night searches (needs Look and sound).
- Wait for the owner's verdict on animals, people and the road patrol before adding more.
- The truck does not hide a man from sight, only from bullets.
- The mission thread: random places for the people, and how a killing counts at the end.
- Nobody notices a dead civilian yet; squadmates cannot tie hands.
- Nobody notices a dead dog yet.
- For the rescue (proposed, not yet approved; see `mission.md`): being seen close up must be survivable; guards who use doors and rooms, and one who takes the pilot indoors at the alarm.

## Tests
`tests/sim.ts` sections 1, 5, 7, 9, 11 and 13 to 15; `tests/play.ts` for the mission as a whole.
