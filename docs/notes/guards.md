# Guards
Files: `src/sim/guards.ts`; their posts and routes are in `src/map/compound.ts` (`posts`); the alarm and reinforcements are in `src/sim/world.ts` (`alarm`, `mission`).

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

## Known weak points
- One guard at 10 m is still very deadly by day (about 3 s, standing).
- They do not treat wounded or use torches. Nobody replaces a dead man at a kept post.
- Reinforcements come down the road in a bunch, so they are an easy target until they reach the search.
- `thinkT` is set to a huge number in some browser tests to blind them; keep that working.

## Owner's decisions
- 2026-12-30: fairer shooting first, then searching and teamwork (pairs sharing out the ground, one pair firing while another works round, gate, tower and prisoners always guarded, a shout gives only a rough direction, wary for the rest of the mission).
- 2026-12-30, after playing: guards "a little too accurate from a huge distance". The walk in should give a reason to be careful and go slowly. Play should feel like ARMA or Squad, with success earned, in small numbers.

## Next
- Torches for night searches (needs Look and sound).
- Civilians, animals and vehicles that can raise the alarm: propose first. The mission thread says where they belong, this one how they behave.
- For the rescue (proposed, not yet approved; see `mission.md`): being seen close up must be survivable; guards who use doors and rooms, and one who takes the pilot indoors at the alarm.

## Tests
`tests/sim.ts` sections 1, 5, 7, 9 and 11; `tests/play.ts` for the mission as a whole.
