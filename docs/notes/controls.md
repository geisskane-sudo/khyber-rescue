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

- From the squad thread, 2026-12-30: Q chooses who gets orders (on touch, tap his name, or "Orders to" under More); "Follow me" is in the top row; the men's lines are `#other`, one to a man. Touch class `carbine` = not the sniper.

## Known weak points
- Upright on a phone is cramped.
- Look speed by touch was set by guess (`turn` in `main.ts`).
- `Object.assign(window, { __kr })` is for the tests; leave it.

## Next
- For the rescue (proposed, not yet approved; see `mission.md`): one "use" key and touch button (doors, freeing, lifting), shown only when something is in reach; orders to more than one man.

## Tests
`tests/keys.mjs` and `tests/phone.mjs`, both after any change here.
