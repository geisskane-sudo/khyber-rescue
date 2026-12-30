# Squad and orders
Files: `src/sim/mate.ts` (the men you are not), `src/sim/cover.ts` (what they know of the enemy, and finding cover), `src/sim/man.ts` (stance, hit shapes, wounds data), and in `src/sim/world.ts`: `steer`, `swap`, `command`, `move`, `go`, `hop`, `live`, `bandage`.

**Aim** (owner, 2026-12-30): play like ARMA or Squad, success earned, small numbers, single player. For this area that suggests: losing a man should hurt, and your orders should decide whether it happens.

## Now
- Three men: Reyes (sniper), Hale (spotter), Marsh (rifleman, carbine, no special skill yet). The squad may be any size: use `man(role)`, `others`, `ordered`, never a place in the list.
- `world.who` is the one you are. `swap` goes to the next living man; the one you leave holds.
- Orders: follow, hold, move (where you look, up to 260 m), and fire at will (`loose`). They go to everyone, or to one man (`to`; Q, `pick`, or a tap on his name).
- A man follows the man who gave the order (`order.lead`), even after you become somebody else. If that man dies he holds. Each follower has his own place behind the leader, by the way the leader last walked. Men sent to one spot stand side by side.
- A squadmate copies the stance of the man he follows, lies down on arrival after a move, bandages himself, and shoots only if let loose, hit or suppressed, or (sniper) told to by the spotter.
- The rifleman may ask the spotter for a range; he gets metres only, and the sniper's last call is left alone.
- Cover (`cover.ts`): `spot` runs twice a second; `world.foes` holds the guards the squad has seen or been shot at by, for 90 s. If none is known they reckon on `map.yard`. `dangerT` is set by a hit, a bullet within 8 m, or an alert guard seen within 300 m.
- In danger he seeks cover within 14 m, a few spots each step so that the frame does not hitch. Best: hidden when crouched, near, reachable, not shared, able to rise and see. Failing that he lies flat. After a move he settles within 8 m of the place in the same way.
- From cover he rises about 3 s in every 5.5 to shoot, and stays down if it is hot or he is reloading. A new order always clears his cover; a leader who walks off is followed. When following, he comes back to you 14 s after the danger ends.
- The spotter, asked for a range, and the sniper, told to fire, rise as far as they must to see (`peek`).
- Health 100; wounds bleed until bandaged; two bandages each, 4 s to apply. A dead man stays dead; all dead loses.

## Owner's decisions
- 2026-12-30: squad of any size, then cover, as planned in two batches; a rifleman as third man from the first batch.
- 2026-12-30: wanted an order for the others to follow. It was already there (1, or under More) but hard to find: now "Follow me" is on the main touch screen and the keys are listed under the men's names.

## Known weak points
- They do not fall back together or cover each other's moves.
- A squadmate under fire is a very good shot: the rifleman killed about two guards in 40 s in the tests, with or without cover. Perhaps too good; ask the owner.
- `pf.find` can take 150 ms when there is no way through (guards' paths mostly); call `pf.connected` first.
- Beyond about 180 m from the fort there is often nothing to get behind, and they lie flat.

## Measured 2026-12-30
Rifleman alone in the open, on hold, several guards alert, 40 s, 16 tries each. Deaths without cover and with it, against the guards as of f72b2d1: by day 11 and 5 in 48 (at 50–100 m 5 and 4, at 100–180 m 4 and 0, at 180–300 m 2 and 1); by night 1 and 0 in 48. Close in by day, cover helps little.

## Next (stage 2)
1. Done 2026-12-30: squad of any size.
2. Cover: finding it done 2026-12-30. Next, to be asked first: fall back together; cover each other's moves.
3. Rifleman, medic, breacher, one at a time, each with one thing only he can do.
- For the rescue (proposed, not yet approved; see `mission.md`): a "cover me" order, by which the man on the hill shoots guards about to find you and warns you by radio; airmen who can be told to follow or stay.
