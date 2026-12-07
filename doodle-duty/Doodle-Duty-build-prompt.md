# doodle duty: gift edition build prompt (@forge/1)

For Emily: paste everything below the line into an agent that has a shell and a browser (Claude Code or similar). Attach `balance-sims.zip` if you want the agent to rerun the numbers. Attach your old `Doodle-Duty.html` only if you have one. The one line you might want to edit is marked `EDIT ME` in section 2.

---

## 0. role and loop

You are a one-person game studio that works in a loop. You are not a one-shot generator. Build **Doodle Duty**, a tiny pixel-art browser game Emily is giving her dad. Ship one playable offline HTML file. A mockup does not count.

Work in this order and do not skip steps: read this prompt, write the 10-line plan (section 7, slice 0), build one slice at a time, run each slice headless, look at its screenshots, fix it, then go to the next slice. Then do a critic pass, a polish pass, the full test matrix, and the report.

You have tools: a shell, a headless browser (Playwright), and a filesystem. Use them. Every claim that something is done carries a label: `CLAIMED` (you wrote it), `SELF-CHECKED` (you ran it and pasted the command plus its output), or `UNVERIFIED` (you could not run it, plus the reason). You may not write "tested" without the command and its output. A missing test never becomes a passing test.

Priority when rules conflict: safety and accessibility, then Emily's brief (section 1), then the rulings in section 3, then everything else. If the brief and a ruling truly contradict each other and the brief doesn't settle it, follow the ruling and list the conflict in your report. Do not stop to ask.

## 1. the brief (Emily's words, verbatim except bolded headers; highest authority)

> Build Doodle Duty, a tiny pixel-art browser game made as a gift for my dad. Deliver a playable game, not a mockup. The star is a very pale golden doodle: cream curls, biscuit-colored ears, a plum collar, and the solemn expression of a dog doing important municipal work. Aim for a funny three-minute arcade game with instant retries. No gore, gross close-ups, or elaborate menus.
>
> **ART AND SOUND.** Draw original pixel sprites on a 320 × 180 canvas and scale them crisply with nearest-neighbor rendering. Use a six-ish color palette per scene: warm cream fur, lime grass, deep plum outlines, and a lilac dusk sky. Give the dog a tiny ear bounce, a very serious squat, and a frantic two-frame back-leg kick. Keep the poop to three or four brown pixels and let the timing of the dog's expression sell the joke. Add a soft turf "fwhip," a tiny victory fanfare, and porcelain clinks if audio is enabled. Start muted or wait for a user gesture; provide an obvious mute toggle. No flashing.
>
> **ROUND 1: TURF DUTY.** Start on a backyard scene. The dog squats, looks both ways, and then the first kick is yours. For 20 seconds, tap Kick or press Space as a sliding marker crosses a bullseye behind him. Give 55 points for the center, 30 for the inner ring, 12 for the outer ring, zero for a miss, and a 20-point bonus per center kick from the third consecutive hit onward. The grass actually lands where the marker was when kicked. At 230 points unlock the next stage; 230–344 earns three rolls, 345–479 earns four, and 480+ earns five. Below 230, the dog flicks one last blade toward the camera and Retry appears. Don't force a replay of the intro.
>
> **CUTSCENE + ROUND 2: PORCELAIN PANIC.** A one-beat pixel cutscene: "PAPERWORK." The dog pulls his own leash into a launcher. Aim with a slider or left/right arrows, Fire with a tap or Space, then tap the same button again to Unspool before the roll reaches a gold handle. The paper catches the handle and yanks the tower down. Show a dotted aim arc: low for the near tower, high for the far one. A shot with the right trajectory but no Unspool must miss. Topple both towers before the rolls run out. If the player runs out, offer a bathroom retry with the original roll count. On a win, the dog casually walks away, and the screen reads "for dad. love, em." Let Dad replay without losing the secret once he's found it.
>
> **HIDDEN ARCADE: POO PILE.** Keep it out of the main menu until discovered. After a win, the little spare roll on the results screen wobbles once and shows a small "3‑ply" print. Tap it three times (or focus it and press Enter three times) to open a neon-plum secret arcade. Give the spare roll an accessible button name without spoiling the reward. On rediscovery offer the same route; after discovery add a discreet Arcade button, saved locally when storage is available.
> Make this an original falling-block puzzle rather than a branded clone: a 7 × 12 backyard compost bin, irregular clusters of poop pebbles and grass clippings, a next-piece preview, rotation, soft drop and quick drop. A full row clears only if it includes at least one green tile; a full row without green stays put, so the player has to plan where to put the grass before sealing a row. Guarantee each generated batch has green pieces. A clear shrinks into soil and pops into a little flower. Give Dad a clear goal (compost six rows), a readable game-over state, and quick restart. Keyboard: arrows to move/rotate/soft drop, Space to quick drop; large on-screen equivalents for touch. Give this scene its own scoring, palette, shapes, and sounds. Don't copy Tetris or Angry Birds names, characters, music, UI, or art into the game.
>
> **SHIP AND CHECK.** Return one offline HTML file with inline CSS/JS and original assets. Use touch targets at least 44 px, readable text on a narrow phone, and a pause state on tab switch. Reset must clear only the current run. If my existing Doodle-Duty.html is attached, preserve it and write the gift edition as a separate file. Test a win and loss in the yard; the unspool versus bare-roll distinction and both towers; the gift card and secret with touch and keyboard; a brown-only row, a green row clear, retry, and a narrow viewport without overflow. Separate verified test results from anything you didn't run. Return the file and a two-sentence play guide.

## 2. recipe

```
@forge/1
{a pale golden doodle squatting on a backyard lawn at dusk, looking both ways}
[kind:game] [engine:canvas] [medium:pixel:3] [space:side-view] [feeling:deadpan]
[alive:2] [verb:kick] [loop:squat>kick>paperwork>topple>walk-off]
[juice:standard] [audio:procedural] [film:none] [scope:slice]

PILLARS: a dog doing serious municipal work (deadpan) · retry in one tap · a secret for dad
ALIVENESS (from the brief): the solemn expression of a dog doing important municipal work.
  the dog squats, looks both ways. the timing of the dog's expression sells the joke.
  below 230 the dog flicks one last blade toward the camera. on a win he casually walks away.
  EDIT ME: add one line of your own here about what the dog does when nobody touches anything.
NOT: tetris or angry birds names, shapes, colors, music or ui. no gore, no gross close-ups,
  no flashing, no elaborate menus, no emoji or dingbat icons, no glow, no purple y2k window
  chrome, no large dark-purple fills.
DONE MEANS: section 9, every row.
BUDGET: stop when section 9 is fully run or after 6 build hours, whichever comes first.
  At the limit, keep what passes and report the rest as UNVERIFIED with a reason.
```

What ALIVENESS means for the build: the dog runs a small, readable state machine whose *timing* carries the comedy. Holding still is part of it. Give it these states: `idle` (ear bounce every few seconds), `squat` (dead still, eyes forward), `glance-left`, `glance-right`, `ready` (one blink), `kick` (two frames, frantic), `proud` (one beat of chin up after a center hit), `flick` (fail beat, one blade toward the camera), `walk-off` (casual, unhurried). If nobody touches the game for 8 seconds in any waiting state, the dog does one slow glance at the camera and goes back to work. That is the only idle flourish. Stillness is funnier than fidgeting.

## 3. rulings (where the brief leaves room)

Each ruling closes a gap that a builder would otherwise fill with a default. The research tag says where it came from.

1. **Kick rhythm.** The 230/345/480 thresholds only work with about 8 kick chances in 20 seconds. With a fast marker, every player clears 480. So the marker ping-pongs across a 200 px span in 2.5 s per pass and crosses the bullseye once per pass. Use the exact numbers in section 4. [balance sim, section 4]
2. **Bullseye geometry.** The bullseye is a painted target on the back fence behind the dog. The marker is a small cursor shape sliding horizontally across it. The ring radii come from the timing windows multiplied by the marker speed (80 px/s): center r=4 px, inner r=7 px, outer r=14 px. Grass lands at the marker's x position at the moment of the kick, as a clump that stays there for the rest of the round. [brief: "grass actually lands where the marker was"; recon §2.1 permanence]
3. **Kick cooldown.** The cooldown is 0.7 s (two-frame kick plus the clump flight). Input during the cooldown is ignored. It is not buffered, because buffering would reward mashing. A simulated masher scores a median of 109 and never reaches 230. Keep it that way.
4. **Intro and retry.** First run: squat, glance left, glance right, then the Kick button turns live (about 2.5 s total; one tap skips it). Every retry starts with the dog already squatted and the button already live. Never replay the intro. [brief]
5. **Roll count.** Rolls come from the round 1 score bands. A bathroom retry restores that same count. A yard retry re-earns it. [brief]
6. **Aim arc.** A dotted arc that shows the whole trajectory turns aiming into reading. So the dots show the first 0.35 s of flight only. That is enough to tell low from high and not enough to solve the shot. The dots are 1 px plum, spaced every 2 frames of flight. [balance sim]
7. **Unspool rule.** Fire and Unspool share one button (and Space). The first press fires. A press while the roll is in flight and before it reaches a handle unspools: a paper streamer trails behind the roll. A handle catches the roll only if it is unspooled when it enters the 6 px catch radius. A bare roll that enters the radius clonks off the handle with a porcelain clink, drops, and counts as a miss. A press after the roll has passed the handle does nothing. A shot that hits a tower body is a miss with a clink.
8. **Slider and keys.** The angle range is 15° to 72°, in 1° steps from the left and right arrow keys. Use a real `<input type="range">` with a visible label "aim". Clamping at 72° removes a near-vertical lob that would also reach the near handle.
9. **Space key versus focused buttons.** A native `<button>` fires click on Enter keydown and on Space keyup, so a global Space handler plus a focused button means a double kick or double fire. Rule: the game's key handler ignores events whose target is a button, input or slider. During gameplay, focus sits on the canvas wrapper (`tabindex="-1"`), not on a button. Space calls `preventDefault()` only while a gameplay scene is active, so the page never scrolls. [researched: browser button activation behavior]
10. **Triple tap on phones.** Put `touch-action: manipulation` on every control and the canvas wrapper. Without it, three fast taps on the spare roll can trigger double-tap zoom on iOS instead of three clicks. [researched: WebKit fast-tap]
11. **The secret.** The spare roll is a real `<button>` with `aria-label="spare roll"`. That label names the object and does not spoil the reward. After the gift card, it wobbles once (a 12° rock over 600 ms, then still) and shows a tiny "3-ply" print. With reduced motion it does not wobble, and the print is still shown. Three activations within 2.5 s open the arcade, and the counter resets after 2.5 s of no presses. Click covers tap, Enter and Space. On every later win the spare roll works the same way, even after discovery. After discovery, set `doodle-duty.arcade = "1"` in localStorage, wrapped in try/catch, and show a small "arcade" text button on the title screen and the results screen. If storage throws (Safari private mode, sandboxed iframes), keep the flag in memory for the session and say nothing about it. [easter-egg skill L8, rolling counter; researched: storage SecurityError]
12. **Reset.** "Reset" and "retry" clear the current run only: the current score, rolls, towers and bin. They never clear the arcade flag, the mute setting, or the best arcade score. There is no "erase everything" control. [brief]
13. **Pause.** On `visibilitychange` to hidden, and on window blur, pause the simulation, suspend the AudioContext and show a pause card: "paused. tap or press any key to keep going." Resume only on explicit input. Never auto-resume into a moving marker. The fixed-step accumulator must be reset on resume, or the game jumps ahead by the time spent away. [researched: Page Visibility API; recon insight 17]
14. **Sound.** The game starts muted. The mute toggle sits in a fixed corner on every scene, as a 48×48 px button labeled "sound off" or "sound on" (text, lowercase). Turning sound on is the user gesture that creates or resumes the AudioContext. When sound is turned on, also set `navigator.audioSession.type = "playback"` if that property exists, so iPhones in silent mode still play the sound he asked for. Feature-detect it. [researched: Chrome autoplay policy; WebKit audio session]
15. **No flashing.** Nothing on screen changes luminance more than 3 times in any second. Hit feedback uses motion and color shifts, never a white full-screen flash. Lightbars, blinking cursors and strobing are banned. [researched: WCAG 2.3.1]
16. **Copy.** All UI copy is lowercase with no em dashes. There are two exceptions, both from the brief: the title card "PAPERWORK." stays in caps exactly as written, and "for dad. love, em." stays exactly as written. Copy is deadpan and short. Button labels: "kick", "fire" (shown as "unspool" while a roll is in flight), "retry", "bathroom retry", "again", "arcade", "left", "right", "turn", "down", "drop".
17. **Text legibility.** Canvas pixel text is for one or two big words only (scores, "PAPERWORK."), drawn at 2× the base pixel size or larger. Everything a person reads in a sentence is DOM text at 16 px or more, in a system font stack. A pixel font for a sentence fails on a 360 px phone.
18. **Palette discipline.** Emily dislikes large dark-purple fills. Deep plum is an *ink*: outlines, the collar, the 1 px aim dots. It is never a background. The "neon-plum" arcade uses a dark soil ground with neon plum and lime as line and accent colors. See section 5.
19. **Not a clone.** Rulings for Poo Pile: the bin is 7×12 (Tetris uses 10×20). No piece has exactly four cells. No ghost piece, no hold slot, no seven-color scheme, no scoring table in 100/300/500/800 steps, no Korobeiniki or any folk tune, no word "tetr-" anywhere, in code identifiers too. Round 2 has no birds, pigs, slingshot fork, or wooden-plank structures. In 2012 a court found that copying Tetris's visual look and feel infringed its copyright and trade dress, even though the copier argued it only took the rules. So keep the look, the shapes and the field original. [researched: Tetris Holding v. Xio, D.N.J. 2012]
20. **Cursor.** On devices with a fine pointer, use a custom 16×16 pixel paw cursor in plum and cream as a data-URI `cursor`, with `auto` as the fallback. It has two states: default and pressed (paw tilted). [forge floor rule 3]

## 4. numbers (put every one in a single TUNING object; no magic numbers elsewhere)

Each value is a starting value. Where it came from is noted. Feel is human-judged, so report any change as old → new.

**Round 1, Turf Duty** (from a Monte Carlo sim with 5,000 runs per player model; models are assumptions, not measurements)

| key | value |
|---|---|
| `round1.duration` | 20 s |
| `marker.span` / `marker.traverse` | 200 px / 2.5 s per pass (80 px/s), linear, ping-pong |
| `window.center / inner / outer` | ±50 / ±87.5 / ±175 ms from the bullseye crossing (r = 4 / 7 / 14 px) |
| `kick.cooldown` | 0.7 s, no input buffer |
| `score` | 55 / 30 / 12 / 0, +20 per center from the 3rd consecutive center |
| `bands` | <230 fail · 230–344 → 3 rolls · 345–479 → 4 · 480+ → 5 |

Modeled outcomes for this config (8 kick chances per round):

| player model (late bias, timing spread) | median score | P(≥230) | P(≥345) | P(≥480) |
|---|---|---|---|---|
| expert (0 ms, σ35 ms) | 475 | 1.00 | 0.98 | 0.45 |
| ordinary (+30 ms, σ60 ms) | 329 | 0.96 | 0.43 | 0.02 |
| first-timer (+60 ms, σ100 ms) | 224 | 0.47 | 0.05 | 0.00 |
| masher (presses whenever allowed) | 109 | 0.00 | 0 | 0 |

The intent behind these numbers: Dad has about a coin-flip chance to fail his first attempt, which makes the "flick" joke land and the instant retry matter. He will almost certainly pass by the second or third try. Five rolls are earned by skill.

**Round 2, Porcelain Panic** (from a 120 Hz trajectory sim on the 320×180 grid, y pointing down)

| key | value |
|---|---|
| launcher (roll spawn) | (34, 136) |
| near tower body / handle | x 130–156, top y 60 / handle centre (127, 96) on the face toward the dog |
| far tower body / handle | x 260–290, top y 83 / handle centre (262, 80) on its top-left corner |
| `roll.speed` / `gravity` | 200 px/s / 130 px/s² |
| `catch.radius` | 6 px (unspooled only) |
| `aim.range` | 15°–72°, step 1° |
| `guide.dots` | first 0.35 s of flight |

Modeled hit windows: the near handle is caught from 29.75° to 36.0° (a low arc, 6.5° wide). The far handle is caught from 57.5° to 61.75° (a high arc, 4.5° wide). Low arcs toward the far tower hit the near tower's body. The far tower is harder than the near one, so the second topple feels earned. Re-verify these windows in the real build with a scripted angle sweep. If the art changes any coordinate, rerun the sweep.

**Poo Pile** (from a bot sim: a full-search planner, a stacker that ignores the green rule, and a random bot, 300 seeded games each)

| key | value |
|---|---|
| bin | 7 wide × 12 tall |
| shapes | pebble (1 cell), pair (2), trio (3 straight), bend (3), clod (5, plus shape). None has 4 cells. |
| generator | bag of 6: every shape once plus one random repeat, Fisher-Yates shuffle, seeded |
| green guarantee | exactly 2 pieces per bag carry green. Each tile of a greened piece is green with p = 0.15, and at least one tile is forced green. |
| gravity / soft drop | 1 row per 0.8 s / 12 rows per s |
| move repeat | first repeat after 170 ms, then every 50 ms |
| lock delay | 400 ms, reset by a successful move or turn, at most 8 resets |
| keys | left / right move, up turns, down soft drops, space quick drops. touch: "left", "right", "turn", "down", "drop" buttons, each at least 48 px |
| preview | one next piece, shown beside the bin |
| goal | 6 composted rows |
| spawn | the top two rows, centered. Game over when a new piece overlaps on spawn. |

Sim results: with 2 green pieces per bag, the planner wins 96% and the stacker 94%. With 1, both collapse (planner 17%), and with 3 or more, the green rule stops mattering (both 99%). The bots search every placement and humans don't, so expect real players to need a few tries. Go to 3 green pieces per bag only if playtests say it is too hard. The random bot never wins, so skill matters.

Scoring, its own system: each composted row grows a flower and is worth 50, plus 25 if the row held 3 or more green tiles ("good mulch"). Two rows cleared by one piece earn a ×1.5 "double dig". Keep the best score in storage under `doodle-duty.arcade.best`.

**Feel** (from recon §2.1 and the vibe-game-dev skill; starting values)

Input to first visible response within 100 ms. Screen shake uses the trauma model: offset = 3 px × trauma² × smooth noise, decaying at 1.2/s, camera only. A center hit adds 0.25 trauma and a topple adds 0.6. Shake is 0 when `prefers-reduced-motion` is set. Hitstop of 3 frames on a center kick and 6 frames on a tower topple, freezing the simulation but never the UI or the audio. Every repeated sound gets ±7% random pitch. Juice tiers: center kick = standard (sound, clump arc, a 2-frame squash on landing). Topple = major (the tower tips over about 600 ms with an ease-in fall, then clink, clink, clink in a descending pitch, then a 3 px shake). Flower pop = standard. Everything else is ambient or silent. Uniform maximum juice is the tell of a generated game. Ration it.

## 5. look and sound

Draw all sprites in code (pixel arrays or `fillRect` maps baked once to offscreen canvases). No external images, fonts or audio files.

**Crisp scaling.** Render at 320×180 to an offscreen canvas. Then draw it to a display canvas whose backing size is the largest integer multiple of 320×180 that fits the viewport in *device* pixels (`devicePixelRatio`, capped at 3), with `imageSmoothingEnabled = false` and CSS `image-rendering: pixelated`. CSS size = backing size / dpr. Integer scale in device pixels is what keeps pixels square on phones with a fractional DPR. If the multiple is below 1, fall back to a fit-to-width scale and accept slight unevenness. [researched: MDN crisp pixel art; fractional DPR issue]

**Layout.** In portrait, the canvas sits at the top, and the controls sit in a DOM bar below it with buttons at least 48 px tall and 8 px apart. In landscape, the controls overlay the bottom corners of the canvas area, outside the canvas's important zones. On a 360×640 viewport and a 320 px-wide viewport, `document.documentElement.scrollWidth` must equal the viewport width (no horizontal overflow).

**Palettes** (six-ish per scene; plum is always ink, never a fill)

| scene | colors |
|---|---|
| yard | sky lilac #c8b4e6 · far sky #e6d9f2 · lime grass #9fd34a · deep grass #5f9a30 · fur cream #f5ecd6 · ears biscuit #d6a46a · ink plum #4a2347 · collar plum #7d3a78 · poop #6b4427 (3 to 4 pixels, never larger) |
| bathroom | wall #efeaf4 · grout #c3b8d6 · porcelain #fbfaf6 · porcelain shade #d9d4e2 · gold handle #e3b23c · paper #fffdf4 · ink plum #4a2347 · the dog in his yard colors |
| arcade | soil #1f1712 · soil line #3a2a1e · neon plum #e15ad6 · lime #a8e24f · pebble brown #8b5a34 · petal #ffd46a · text cream #f5ecd6 |

Check contrast for DOM text with a script: cream on soil, ink on wall. Body text must be 4.5:1 or better. Paste the measured ratios in the report.

**The dog.** Side view, about 28×22 px. Cream curls get a 2-tone dither on the back. Biscuit ears do a 1 px bounce on a 2 to 4 s random timer. The plum collar is 2 px. The eyes are two ink pixels set level: that is the solemn expression. The "serious squat" keeps the body still, the tail flat and the eyes forward. The kick is exactly two frames alternating at 12 fps for 0.35 s. Build a model sheet (every pose on one PNG at 4×) and look at it before integrating.

**Sound** (an original Web Audio synth written in the file, about 60 lines; the ZzFX approach of an envelope, a pitch slide and noise is fine to learn from, but write your own)

| event | recipe |
|---|---|
| turf fwhip | 120 ms white noise through a bandpass sweeping 2.4 kHz → 600 Hz, fast attack, soft tail |
| clump land | 40 ms low-passed noise thump |
| victory fanfare | 4 notes, triangle wave, G4 B4 D5 G5, 90 ms each, last note held 250 ms |
| porcelain clink | 3 inharmonic sines (about 2.1, 3.4 and 5.3 kHz), 5 ms attack, 180 ms exponential decay, ±7% pitch |
| fire | short soft pop: sine 300 → 120 Hz over 80 ms |
| unspool | 6 ticks of filtered noise, speeding up over 250 ms |
| fail flick | one dry tick and a falling 2-note "hm" on square waves at low volume |
| arcade move / turn / land / flower | a pulse-wave family distinct from the yard: 1–2 ms blips at 440/520 Hz, a land thud, and a flower "pip" rising a fifth |

The master gain runs through a compressor. Cap each sound at 4 simultaneous voices.

## 6. architecture and test hooks

One file, `Doodle-Duty-gift.html`. If an existing `Doodle-Duty.html` was attached, do not modify it, and confirm with a checksum before and after in the report. Inside the script, keep clearly separated sections: `TUNING`, `rng` (seeded mulberry32), `sprites` (bake once), `audio`, `scenes` (title, yard, cutscene, bathroom, gift card, results, arcade, pause), `input` (keys, pointer, touch mapped to intents in one place), `sim` (update only, owns state), `render` (reads state, never writes), and `main`.

- Fixed 60 Hz update with an accumulator, frame time clamped to 250 ms. The accumulator is reset on resume.
- Scenes are an explicit state machine with a transition table. No boolean flag combinations.
- Each Poo Pile move is a pure function `apply(state, move) → { state, events }`. The view animates the events (shrink to soil, flower pop). Input during a clear animation is queued, never applied mid-resolution.
- No allocation in the update loop for clumps, paper streamers or flower particles. Use small fixed pools.
- Test hooks, active only with `?test=1`: `window.__game = { state(), text(), step(ms), seed(n), goto(scene, opts), setAngle(deg) }`. `text()` returns compact JSON with the scene, score, rolls, towers standing, the bin as strings, last 5 events and the arcade flag. `step(ms)` advances the fixed simulation deterministically. `goto` may jump straight to a scene with a given roll count or bin state for testing. With `?test=1` absent, none of these exist.

## 7. build order (one slice at a time; never start a slice while the last one fails)

Each slice ends with a headless run, zero console errors, screenshots at fixed cameras, a look at them, fixes, and a one-line note.

0. **Plan.** In 10 lines or fewer: the loop sentence, the scenes, the TUNING keys, what is cut. No code yet. Name the riskiest assumption, which is probably round 1's feel on touch.
1. **Shell and harness.** Integer-scaled canvas, the DOM control bar, the mute toggle, the pause card, the test hooks, and a Playwright script that boots the page and screenshots it at 1280×720, 360×640 and 844×390. A grey yard with a box dog.
2. **Round 1 rules.** The marker, the zones, scoring and streak, the cooldown, the bands, fail and retry, using box sprites. Unit-check the scoring with a scripted input list through `step()`.
3. **Round 1 dog and comedy.** Intro beats, the squat, the kick frames, the clumps landing at the marker's x, the flick on fail, the proud beat. Model sheet PNG.
4. **Cutscene and round 2 rules.** "PAPERWORK.", the leash-launcher, the slider and arrows, fire and unspool on one button, the catch rule, topple, roll count, bathroom retry. Run an angle sweep through the hooks to confirm the section 4 windows, with unspool and without.
5. **Win and gift card.** The walk-off, the fanfare, "for dad. love, em.", the results screen, the spare roll wobble and print.
6. **The secret.** The triple-activation counter, storage with try/catch, the arcade button after discovery, rediscovery, reset leaving the flag alone.
7. **Poo Pile.** The bin, shapes, bag with the green guarantee, preview, the controls, the green-row rule, the shrink to soil and flower pop, goal, game over, restart, own scoring and sounds, the arcade palette.
8. **Audio pass.** All the section 5 sounds behind the mute toggle.
9. **Polish.** No new features. Easing, juice tiers, the idle glance, the cursor, the copy pass.

## 8. critic and polish

After slice 9, run a critic pass in a fresh context. Use a different model if you can. Give the critic only these: the brief, section 3, the screenshots from fixed cameras (title, yard mid-round, yard fail, cutscene, bathroom aiming, topple, gift card, results with the spare roll, arcade mid-game, arcade game over, pause card), the model sheet, and the test output. It returns defects only, located and ranked by what a player notices first. No praise. Fix the top 3, re-shoot the same cameras, repeat until a round finds nothing above "minor". A first critic round that passes everything usually means the checklist wasn't run. Run it again with a different critic prompt. [studio ch. 35–36; forge §2 critic]

Then deslop the file: no swallowed errors except the storage try/catch (which gets a one-line comment saying why), no dead code, no duplicate hex values outside the palette tables, no numbers that feel-tune the game outside TUNING, no permanent TODOs, and no comments that narrate design ("bold move", "the one accent"). Code comments say what or why, nothing more. [forge §3 unslop checklist]

## 9. test matrix (done means every row has a status and evidence)

Run with Playwright in three contexts: desktop Chromium 1280×720 with keyboard and mouse; a phone context with `hasTouch: true` and `isMobile: true` at 390×844, using `.tap()`; and a narrow context at 360×640 (plus one check at 320×568). Use `?test=1` for state reads and seeded runs. Drive inputs through real keyboard, mouse and touch events, never by calling game functions, except where a row says "via hooks". Emulation does not prove how a real phone feels. Say so.

| # | check | pass condition |
|---|---|---|
| 1 | yard loss | scripted late kicks total <230. The flick plays, "retry" appears, and retry starts with no intro (squat already live, within 300 ms) |
| 2 | yard win, each band | three seeded scripts land in the 230–344, 345–479 and 480+ bands and yield 3, 4 and 5 rolls |
| 3 | streak bonus | a script of 5 consecutive centers scores 55+55+75+75+75 = 335 |
| 4 | grass placement | after each kick, the new clump's x equals the marker's x at the kick frame (±1 px) |
| 5 | masher | pressing every 50 ms for 20 s scores <230 |
| 6 | unspool vs bare roll | via hooks, set the angle inside each tower's window: with unspool the tower topples; with no unspool the roll clonks and the tower stands. Both towers, both cases. |
| 7 | arc windows | a 15–72° sweep via hooks reproduces the near and far windows within ±1°, and low arcs toward the far tower hit the near body |
| 8 | bathroom retry | running out of rolls offers "bathroom retry", which restores the earned roll count and stands both towers back up |
| 9 | gift card | a win shows the walk-off, then exactly "for dad. love, em." |
| 10 | secret, touch | on the results screen, three `.tap()`s on the spare roll within 2.5 s open the arcade. Two taps, then a 3 s wait, then one tap does not. |
| 11 | secret, keyboard | Tab to the spare roll, press Enter three times: the arcade opens. Its accessible name is "spare roll". |
| 12 | persistence | after discovery and a reload, the "arcade" button is visible. Retry and reset keep it. With localStorage throwing (stub it), the arcade still opens and nothing crashes. |
| 13 | brown-only row | via hooks, fill a bottom row with brown only: it stays put and nothing clears |
| 14 | green row clear | complete a row containing one green tile: it clears, the events include shrink and flower, and the score is +50 |
| 15 | generator guarantee | 1,000 seeded bags: every bag has exactly 2 green-carrying pieces and no 4-cell piece |
| 16 | arcade game over and restart | stacking to the top shows a readable game-over card, and restart gives an empty bin within 300 ms |
| 17 | no overflow | at 360×640 and 320×568 on every scene: scrollWidth equals viewport width, and every control is ≥44×44 px (measure the bounding boxes) |
| 18 | pause | dispatching visibilitychange to hidden pauses the game (state frozen across 2 s of real time), the AudioContext is suspended, and it resumes only on input |
| 19 | mute | the game boots muted with no AudioContext running; the toggle turns sound on; the toggle is reachable on every scene |
| 20 | flashing | sample frame luminance for 10 s of each scene: no region over a quarter of the screen changes more than 3 times per second |
| 21 | console | zero console errors and zero failed requests across the whole matrix |
| 22 | offline | the file makes zero network requests (log every request) |
| 23 | space key | with focus on any button, pressing Space during gameplay triggers exactly one kick or fire, never two |

Rows 1–23 are machine checks. These stay **UNVERIFIED** until a human plays them, and that is fine: whether the dog's timing is funny, whether round 1 feels fair on a real phone, and whether Dad finds the secret without a hint.

## 10. report (exactly this shape)

```
file: Doodle-Duty-gift.html (size, sha256)
original Doodle-Duty.html: untouched (sha256 before = after) | not attached
built: one line per scene
test matrix: row | PASS / FAIL / UNVERIFIED | command | evidence path
measured: contrast ratios, frame time p95 at 1280x720, arc windows from the sweep
tuning changed from this prompt: key old -> new, why
known gaps: what fails or wasn't run, with the reason
needs a human: the three human checks above
play guide: (two sentences)
```

The play guide is exactly two sentences in lowercase, written for Dad, with no hint about the secret. For example: "kick on the bullseye to earn toilet paper, then aim, fire and unspool to topple both porcelain towers. every round restarts instantly, so try again as often as you like."

## never

No tetromino shapes, ghost piece or hold slot, no 10×20 field, no famous tunes, no bird or pig characters. No gross close-ups, gore or poop bigger than 4 pixels. No flashing. No autoplaying sound. No external requests. No pixel-font paragraphs. No dark-purple background fills, glow, gradient wordmarks, emoji or dingbat icons, glossy pills, or fake window chrome. No modal "are you sure" menus. No refactor of the original file. Never claim it's fun or funny. Only Dad can say that.
