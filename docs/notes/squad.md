# Squad and orders
Files: `src/sim/mate.ts` (the man you are not), `src/sim/man.ts` (stance, hit shapes, wounds data), and in `src/sim/world.ts`: `steer`, `swap`, `command`, `move`, `go`, `hop`, `live`, `bandage`.

**Aim** (owner, 2026-12-30): play like ARMA or Squad, success earned, small numbers, single player. For this area that suggests: losing a man should hurt, and your orders should decide whether it happens.

## Now
- Two men: Reyes (sniper, `squad[0]`) and Hale (spotter, `squad[1]`). `world.who` is the one you are; `other` is a getter for the second.
- Orders: follow, hold, move (where you look, up to 260 m), and fire at will (`free`). Switching while the other man follows leaves the man you left on hold.
- The other man copies your stance when following, lies down on arrival after a move, bandages himself, and shoots only if let loose, hit or suppressed, or (sniper) told to by the spotter.
- Health 100; wounds bleed until bandaged; two bandages each, 4 s to apply. A dead man stays dead; both dead loses.

## Known weak points
- He never looks for cover and does not move under fire.
- **"Two men" is assumed in many places**: `1 - who`, `other`, `squad[0]` as sniper and `squad[1]` as spotter (spotter's calls, `send`, `splash`), the `other` panel in the HUD, and one "Switch man" button. Clear these before adding a third man.

## Next (stage 2)
1. Let the squad be any size; choose which man to become and which to order.
2. Cover: pick a spot behind a wall or rock from the known threat; fall back; cover each other's moves.
3. Rifleman, medic, breacher, one at a time, each with one thing only he can do.
- For the rescue (proposed, not yet approved; see `mission.md`): a "cover me" order, by which the man on the hill shoots guards about to find you and warns you by radio; airmen who can be told to follow or stay.
