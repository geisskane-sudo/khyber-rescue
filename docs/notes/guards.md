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

## Known weak points
- Being seen close up is very deadly: standing at the gate at night killed both men in about 2 s in the test.
- They do not flank, cover each other, treat wounded, or use torches.
- `thinkT` is set to a huge number in some browser tests to blind them; keep that working.

## Next
- For the rescue (proposed, not yet approved; see `mission.md`): being seen close up must be survivable; guards who use doors and rooms, and one who takes the pilot indoors at the alarm.

## Tests
`tests/sim.ts` sections 1, 5 and 7; `tests/play.ts` for the mission as a whole.
