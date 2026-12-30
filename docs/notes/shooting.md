# Shooting, wind and the spotter's calls
Files: `src/sim/ballistics.ts`, `src/sim/wind.ts`, `src/sim/space.ts` (what a bullet meets), and in `src/sim/world.ts`: `fire`, `flight`, `whip`, `wound`, `splash`, `ask`, `adjust`, `send`.

**Aim** (owner, 2026-12-30): play like ARMA or Squad, success earned, small numbers, single player. For this area that suggests: a hit is earned by range, wind and patience; help from the spotter must not remove the skill.

## Now
- Every bullet is flown step by step: G7 drag, gravity, wind at each point of the path. Nothing is a dice roll. Air is for about 1,100 m above the sea.
- Weapons (`WEAPONS`): .338 rifle 890 m/s, BC 0.31, 5 rounds, 5–25×; 5.56 mm carbine 870 m/s, 30 rounds, 1.5–4×; guards' 7.62 mm rifle 715 m/s. `heard` is how far the report warns a listener, `placed` how near he must be to know where from.
- Sights are zeroed at 100 m. `solve` finds the true hold; `dope` makes the range card.
- Wind: one general wind per mission, 2–7 m/s, that gusts and veers, stronger on crests and higher up. Shown by grass, dust, smoke and the flag.
- The sniper's spotter needs to be within 20 m and to see the target. His range is exact; his wind has an error of about 14% (one standard deviation). As the spotter, you judge the wind yourself and the sniper holds exactly what you give him.
- Sway depends on stance, breath, tiredness, wounds and being shot at. Holding the breath lasts 6 s.

## Known weak points
- Bullets do not go through anything or ricochet. No body armour.
- The spotter's call is a full solution, so **Set to call** (V) takes much of the reckoning out of a shot.

## Next (stage 3): the mortar, proposed 2026-12-30; building on hold
Owner, 2026-12-30: the mortar is **a team off the map, called by radio**, not one Hale carries. **Do not build yet**: wait for the planning thread's plan for randomised missions, then check this against it.
Full proposal: https://claude.ai/artifact/5SrEx6DMUVYcuztbq9AxPQ
- Hale marks the target on the paper map, calls it, and corrects as seen from where he is ("right 50, add 100"); then three together. About 20 s to the first bomb, 30 s in the air. The first round is only as good as your map reading, and wind moves it about 35 m.
- Not for use on the fort: nearly every guard inside is within 30 m of the airmen. For the reinforcements (arrive about 200 m from the fort, out of sight of both tested positions), men outside the walls, and smoke.
- Needs bombs, blast and fragments beside `flight` (which ends a bullet after 5 s), and guards who drop flat, later take cover. Smoke must block `space.sight`.
- Still to decide: number of bombs (six explosive, three smoke suggested); whether it is a choice at the briefing (suggested).

## Tests
`tests/sim.ts` sections 2, 3 and 4.
