# Look and sound
Files: `src/render/` and `src/ui/sound.ts`.

**Aim** (owner, 2026-12-30): play like ARMA or Squad, success earned, small numbers, single player. For this area that suggests: sight and sound are how the player learns of danger, so they must be readable and honest.

## Now
- `renderer.ts` came from Khyber 1879, cut down: ground, trees, crops, shadows, sky. Added here: lamps, grass and stones round the player, night vision.
- `LOOKS` holds the light for day, dawn, night and `nv`. Night vision turns the light up before drawing, so the picture does not break into bands; the green, grain and halo are in `POST_FS`.
- At most six lamps (`LAMPS`, also fixed in the shader); the last slot is used for muzzle flashes.
- `bodies.ts` builds men, weapons and your own hands each frame from four shapes (tube, ball, box, taper) on a computed skeleton. A figure's first axis is its **left**. Hit shapes are in `sim/man.ts` (`parts`), so a changed pose must be changed in both.
- Three picture settings; phones start on `medium`. `adapt` lowers the resolution when the frame rate stays under 40.
- Every sound is made in code. Far sounds arrive late, at 340 m/s.

## Known weak points
- Figures and weapons are plain up close; no faces, no moving fingers.
- The ground is a 4 m mesh, so it is smooth underfoot.
- Smoothness has never been measured on a real graphics card or phone from here; ask the owner.
- `meshes.ts` still holds unused figure and gun builders from Khyber.

## Next
- For the rescue (proposed, not yet approved; see `mission.md`): rooms seen from inside, doors and their sounds, a man being carried; later a helicopter.

## Tests
`tests/look.mjs [names]` takes pictures to /tmp/kr. Look at them; there is no automatic check.
