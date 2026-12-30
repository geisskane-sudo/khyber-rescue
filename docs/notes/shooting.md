# Shooting, wind and the spotter's calls
Files: `src/sim/ballistics.ts`, `src/sim/wind.ts`, `src/sim/space.ts` (what a bullet meets), and in `src/sim/world.ts`: `fire`, `flight`, `whip`, `wound`, `splash`, `ask`, `adjust`, `send`.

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

## Next (stage 3): the mortar
Indirect fire on a high arc, laid by the spotter from range and bearing, with a flight of 15–25 s, corrections ("left 50, add 100"), few rounds, and danger to the airmen. Needs shells, blast and fragments in `flight`, and guards who take cover from it.

## Tests
`tests/sim.ts` sections 2, 3 and 4.
