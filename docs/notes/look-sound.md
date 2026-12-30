# Look and sound
Files: `src/render/` and `src/ui/sound.ts`.

**Aim** (owner, 2026-12-30): play like ARMA or Squad, success earned, small numbers, single player. For this area that suggests: sight and sound are how the player learns of danger, so they must be readable and honest.

## Now
- `renderer.ts` came from Khyber 1879, cut down: ground, trees, crops, shadows, sky. Added here: lamps, grass and stones round the player, night vision.
- `LOOKS` holds the light for day, dawn, night and `nv`. Night vision turns the light up before drawing, so the picture does not break into bands; the green, grain and halo are in `POST_FS`.
- At most six lamps (`LAMPS`, also fixed in the shader); the last slot is used for muzzle flashes.
- `shapes.ts` is a workshop for solid shapes (lathe, plank, box, bent bar, loft) that works out its own normals. `gear.ts` uses it to bake every part once: heads, hats, kit, boots, hands, each weapon and magazine. Each comes fine and plain; `bodies.ts` picks fine within 16 m as seen (a glass brings men closer). A whole weapon or kit is one piece to draw.
- `bodies.ts` hangs those parts on a computed skeleton each frame, for the men and for your own arms. A figure's first axis is its **left**. Hit shapes are in `sim/man.ts` (`parts`), so a changed pose must be changed in both.
- The walk (`stride`): a foot on the ground goes back exactly as fast as the man goes forward, using the step lengths in `World.move` (0.72 m, 1.25 m above 3 m/s); change both together. Feet follow the way he moves, not the way he looks. Standing, he turns his shoulders first and then his feet.
- A part's fourth colour number says what it is made of (`STUFF`): cloth, camouflage, glow, steel, skin, plastic, glass. Below 0 it takes the colour given when drawn.
- Grass and stones (`strew`) are worked out in 12 m squares and kept. The shader raises each tuft from nothing, over a distance, so none springs up: 95 m on high, 45 m on medium. Tree leaves come in at 17 px (high) and start in the tone of the plain crown.
- Three picture settings; phones start on `medium`. `adapt` lowers the resolution when the frame rate stays under 40.
- Every sound is made in code. Far sounds arrive late, at 340 m/s.

## Known weak points
- Fingers are fixed round the weapon, faces do not move, and cloth does not bend at the joints (each limb is its own piece).
- The reload is still one hand going to and fro.
- Seen through a glass, ground far off has no grass, because grass is laid round the eye.
- The ground is a 4 m mesh, so it is smooth underfoot.
- Smoothness has never been measured on a real graphics card or phone from here; ask the owner.
- `meshes.ts` still holds unused figure and gun builders from Khyber.

## The owner's decisions
- 2026-12-30: men and weapons to look better up close without slowing the game; neck was too long and the movement slightly off; less pop-in of grass and the like. Done the same day.
- 2026-12-30: he will find real sounds. The list: https://claude.ai/artifact/DkPqUtKvuZ58Vq5p1fJtUX

## Next
- Put in the sounds he finds, a group at a time, with the made ones as the fallback. Keep them small: the page is one download.
- Dogs, herds, farmers and vehicles will need figures here (`gear.ts`) once the missions want them.
- For the rescue (proposed, not yet approved; see `mission.md`): rooms seen from inside, doors and their sounds, a man being carried; later a helicopter.
- Nothing on the screen now tells of the alarm or of reinforcements, so they need to be noticed in the world: shouting in the fort, engines and headlights in the gorge.

## Tests
`tests/look.mjs [names]` takes pictures to /tmp/kr. Look at them; there is no automatic check. `tests/close.mjs [port] [folder] [names]` takes close-ups in still poses and counts the triangles. On 2026-12-30, on high, with nobody close: 312,000 before for all the men and your own weapon, 182,000 after; with three guards at arm's length 316,000 before, 370,000 after.
