# Gobble Dash — The Great Turkey Escape

An original turkey escape game for make.fun's `turkey-run-game-01` bounty.
Tom the turkey wakes up on Thanksgiving morning with the oven on and the
carving knife out. Run 1,500 metres — through the farmyard, the barn and
the kitchen — and reach the forest gate before the farmer catches him.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/index.html` and its ES modules, with every
sound synthesized by WebAudio in the browser.

## Controls

| Key | What Tom does |
| --- | --- |
| Space / ↑ / W / click | Jump |
| ↓ / S | Slide (under lanterns and flying knives) |
| Shift / D | Dash (costs stamina; golden corn refills it) |
| H | Hide in a haystack (the farmer loses the trail) |
| P / Esc | Pause |
| M | Mute |
| R / Enter | Run again / start |

## The rules

- **The farmer chases from behind.** Every stumble lets him close 30 m.
  Corn lures him back; hiding in hay loses him for a while. If he reaches
  Tom, it is Thanksgiving dinner — game over.
- **Three hearts.** A stumble costs one. A rare white feather wins one back.
- **Three stages.** The farmyard (fences, hay bales, pumpkins, mud), the
  barn (pitchforks, hanging lanterns) and the kitchen (ovens, flying carving
  knives, gravy). Faster and denser as the run goes on.
- **Reach the forest gate at 1,500 m** to escape. Score comes from corn,
  golden corn, and every obstacle cleared.

## Source layout

```
game/
  index.html        the page: a canvas and a status line
  src/
    config.js       tuning, stages, obstacle and pickup tables
    random.js       seeded RNG (mulberry32) for repeatable runs
    world.js        the run: physics, spawning, the farmer, collisions
    render.js       all the art: turkey, farmer, scenery, HUD, screens
    input.js        keyboard, mouse and touch
    audio.js        synthesized sounds and the barnyard music loop
    main.js         the fixed-step loop, screens, buttons, sounds
    shots.js        ?shot= scenes and the autopilot that plays them
main.ts             hands game/ and screenshots/ to /output with a dossier
serve.ts            tiny static server for local play
shots.json          the four screenshots and the ?shot= URL staging each
```

Screenshots are real renders of the game in headless Chromium, staged by
`?shot=title|play|kitchen|escaped` with a fixed seed — the autopilot plays
the real rules forward, so each frame is a moment of a genuine run.

## Handing it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/game, out/screenshots and out/dossier.json
```
