# doodle duty: slice 0 plan

1. loop: squat, kick turf on the bullseye for 20 s, earn rolls, fire and unspool rolls at two gold handles, topple both towers, dog walks off, gift card.
2. scenes (transition table): title > yard > cutscene > bathroom > walkoff > giftcard > results > (yard | arcade); arcade > (title | results); pause is a modal layer over any moving scene.
3. TUNING keys: round1.{duration, markerX0, span, traverse, bullX, ring, cooldown, score, bands}, round2.{launch, near, far, speed, gravity, catchR, aim, guide, floorY}, pile.{w, h, cell, gravity, soft, das, arr, lock, lockResets, goal, greenPieces, greenP, points}, feel.{shake, trauma, hitstop, pitchVar}, secret.{taps, window}.
4. one file: Doodle-Duty-gift.html, vanilla canvas, 320x180 offscreen, integer device-pixel scale, DOM controls and text, mobile first (portrait bar under the canvas, landscape corner overlays).
5. sim is fixed 60 Hz with an accumulator; round 2 flight runs 2 substeps per tick (120 Hz) to match arc.py.
6. poo pile core is a pure apply(state, move) -> {state, events} with its own seeded rng inside the state.
7. test hooks behind ?test=1 (and &manual=1 so only step() advances time); playwright suite drives real keys, mouse and touch.
8. cut: no music, no settings menu, no extra levels, no erase-all, no hold slot, no ghost piece.
9. riskiest assumption: round 1 feel on touch. 80 px/s marker, +-50 ms center window, 0.7 s cooldown with no buffer. pointerdown (not click) drives kick for the earliest response. only a human on a real phone can judge it.
10. second risk: hand-drawn 28x22 dog reads as a doodle at 1x on a 320 css px phone canvas; model sheet before integration.
