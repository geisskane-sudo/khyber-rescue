# Controls and screen
Files: `src/main.ts` (controls, loop, menus), `src/ui/hud.ts` (sights, compass, text), `src/ui/map.ts` (paper map), `src/ui/settings.ts`, `index.html`, `src/styles.css`.

**Aim** (owner, 2026-12-30): play like ARMA or Squad, success earned, small numbers, single player. For this area that suggests: show little; the player finds things out by looking and listening, not from markers.

## Now
- `press(k)` does the work for keys and for touch buttons (`data-k` in `index.html`). A new key needs a touch button, and a line in **both** help lists (`K` keyboard, `P` touch) at the foot of `index.html`.
- Touch: class `touch` on the root element. `touches()` handles thumbs and pinches, `pad()` shows and labels the buttons each frame. Left thumb walks, right thumb looks; when aiming, the dials replace the stick.
- Mouse: pointer lock where the page allows it; if not, moving to the edge of the picture keeps turning.
- Escape and P pause the game; the map does not.
- The paper map never shows where you are. No markers or arrows in the picture (owner's decision).
- Text on the screen is plain British English, short, no jargon where a common word will do.

- Running starts just past the stick's ring (48 px) and holds until the thumb comes back; the ring follows a longer push. A thumb on a lower button can slide to look (`wait` in `touches()`).
- From the squad thread, 2026-12-30: Q chooses who gets orders (on touch, tap his name, or "Orders to" under More); "Follow me" is in the top row; the men's lines are `#other`, one to a man. Touch class `carbine` = not the sniper.
- E, or the touch button `#t-use`, ties a civilian's hands (`world.cuffable()`, `world.cuff()`). It is offered only when one is in reach. Meant to become the one "use" key: doors, freeing and lifting should go on it too. The end screen counts civilians killed and tied up.
- Full screen (owner asked, 2026-12-30): a tick in the briefing and in the pause options, remembered as `full`. Only a click may ask for it and Escape always leaves it, so leaving pauses, and Start and Carry on go back to it. If the page refuses, the tick clears and says so.

## Owner's decisions
- 2026-12-30: plays on a Pixel 7a, held sideways, and only now and then: do not spend much time on the phone; the computer comes first. Look speed is fine. Buttons were "a bit obtrusive", so they are now fainter. Running with Shift made the view veer: not meant, a fault. The swing of the sights turned the whole view, up to 9 degrees when tired; it now comes on in full only with the sights up (`up` in `steer()`, `sim/world.ts`). Running needed too long a push, so it was shortened.
- 2026-12-30: the screen must not say that the alarm has been raised, nor that more men are coming ("not realistic"). The shout and what the guards do are the only signs; the summary after the operation still gives the time.

## Known weak points
- Upright on a phone is cramped.
- Where the page cannot hold the mouse, a pointer resting at the edge of the picture still turns the view, by design; it could be mistaken for veering.
- Aiming and firing by touch not yet tried by the owner.
- `Object.assign(window, { __kr })` is for the tests; leave it.

## Next
- For the rescue (proposed, not yet approved; see `mission.md`): one "use" key and touch button (doors, freeing, lifting), shown only when something is in reach; orders to more than one man.

## Tests
`tests/keys.mjs`, `tests/full.mjs` and `tests/phone.mjs` after any change here. `phone.mjs` can be run in parts, side by side (three at once is enough).
