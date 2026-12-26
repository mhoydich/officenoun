# a little walk

Static gallery at `/wall/walk/`. No build, external assets, or analytics. The live
`../pieces.json` is fetched on each visit with revalidation; six entries become a
room, with a corridor between rooms. The full plain list remains available when
WebGL fails. Existing artwork and its attribution are preserved. New gallery code
is CC0.

`layout.mjs` owns fitting, layout, collision, movement and tour poses. Appending
pieces preserves the existing hangings. Pictures and label textures load within
22 metres and dispose outside that range. Room geometry is shared, distant rooms
are hidden, and pixel ratio is capped at 1.5. Benches and visitors leave the central
tour aisle clear. Failed images leave their frame and accessible list link intact.

## controls

Focus the canvas. Arrows or WASD walk and turn; drag looks up/down and around.
Tap a visible floor spot to walk there; tap a picture or label to open its own page
in a new tab through the wall's `link()` helper. The four buttons support touch and
keyboard. Escape or any manual movement stops the tour. All picture links also
appear in the keyboard-accessible list.

Reduced motion starts in still view: movement is in discrete steps, floor taps
move instantly along a collision-checked path, and the tour button advances one
picture at a time. The still button also allows this mode manually. Sound starts
only with the sound button and has mute: synthesized room hum, noise footsteps,
and an occasional cough from the guard in the first room. Hidden tabs pause sound
and movement.

## X desk

After textures load, `window.draw(seconds)` selects a deterministic tour camera
pose and freezes automatic movement for filming. Call again to advance. It returns
the same inspection data as `window.walkState()`: position, yaw, pitch, still,
tour, room/picture counts, loaded texture count and mute state. Manual controls
resume normal interaction. Texture loading remains asynchronous; wait for `loaded`
to settle before capturing a newly visited room.

Node checks: `node --test test/wall-walk.test.mjs`; `npm test` runs the repo suite.
The six gallery tests pass, including real artwork files/aspect ratios, growing
layouts, continuous corridors, obstacle collision and every tour stop. Full suite:
see PR validation for the existing missing `public/desk/index.html` failure.
No browser was opened: visual composition, actual WebGL rendering, phone frame
rate, touch gestures, audio balance, and real reduced-motion behavior need X desk
review at 390px and desktop widths. Check missing WebGL and context loss as well.
