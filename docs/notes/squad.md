# Squad and orders
Files: `src/sim/mate.ts` (the man you are not), `src/sim/man.ts` (stance, hit shapes, wounds data), and in `src/sim/world.ts`: `steer`, `swap`, `command`, `move`, `go`, `hop`, `live`, `bandage`.

**Aim** (owner, 2026-12-30): play like ARMA or Squad, success earned, small numbers, single player. For this area that suggests: losing a man should hurt, and your orders should decide whether it happens.

## Now
- Three men: Reyes (sniper), Hale (spotter), Marsh (rifleman, carbine, no special skill yet). The squad may be any size: use `man(role)`, `others`, `ordered`, never a place in the list.
- `world.who` is the one you are. `swap` goes to the next living man; the one you leave holds.
- Orders: follow, hold, move (where you look, up to 260 m), and fire at will (`loose`). They go to everyone, or to one man (`to`; Q, `pick`, or a tap on his name).
- A man follows the man who gave the order (`order.lead`), even after you become somebody else. If that man dies he holds. Each follower has his own place behind the leader, by the way the leader last walked. Men sent to one spot stand side by side.
- A squadmate copies the stance of the man he follows, lies down on arrival after a move, bandages himself, and shoots only if let loose, hit or suppressed, or (sniper) told to by the spotter.
- The rifleman may ask the spotter for a range; he gets metres only, and the sniper's last call is left alone.
- Health 100; wounds bleed until bandaged; two bandages each, 4 s to apply. A dead man stays dead; all dead loses.

## Owner's decisions
- 2026-12-30: squad of any size, then cover, as planned in two batches; a rifleman as third man from the first batch.
- 2026-12-30: wanted an order for the others to follow. It was already there (1, or under More) but hard to find: now "Follow me" is on the main touch screen and the keys are listed under the men's names.

## Known weak points
- They never look for cover and do not move under fire.

## Next (stage 2)
1. Done 2026-12-30: squad of any size.
2. Cover: pick a spot behind a wall or rock from the known threat; fall back; cover each other's moves.
3. Rifleman, medic, breacher, one at a time, each with one thing only he can do.
- For the rescue (proposed, not yet approved; see `mission.md`): a "cover me" order, by which the man on the hill shoots guards about to find you and warns you by radio; airmen who can be told to follow or stay.
