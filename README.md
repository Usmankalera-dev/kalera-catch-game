# Kalera Catch — 3D

An arcade catcher game in **real 3D with three.js r187** — catch the
falling stars and gems, dodge the bombs. Made by Usman Kalera.

Built following the
[awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)
catalog: `router` → three.js r187, `threejs-scene-setup` +
`threejs-materials-lighting`, `camera-systems`, `game-feel`,
`game-ui-ux`, `input-systems`. All art is generated in code with
three.js primitives — no external image assets, no downloaded models.

## How to play

- **Move:** `←` `→` or `A` / `D` on keyboard, or drag on touch/mouse
- **Star:** +10 points &nbsp;·&nbsp; **Gem:** +25 points &nbsp;·&nbsp; **Bomb:** −1 life
- **3 lives.** Every 10 catches the game gets faster (new level).
- Best score is saved on your device (localStorage).
- Press **Enter** to start / play again.

## The 3D scene

Perspective camera that follows the basket slightly, a grass ground
(canvas texture, in code) with a lighter play lane, night sky with
stars, moon and distant hills, fog for depth. The basket is a woven
3D basket (tapered cylinder + torus rim + weave rings + handle).
Stars are extruded gold 3D stars, gems are cyan octahedrons, bombs
are dark spheres with a fuse and a pulsing spark. One directional
key light casts real shadows, plus a hemisphere fill light.
Catches burst into 3D particles with floating +points text; a bomb
hit flashes the screen red and shakes the camera.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page shell + local import map, HTML HUD / menu / game-over overlays |
| `js/three.module.js` | three.js r187 module entry (local copy, no CDN needed) |
| `js/three.core.js` | three.js r187 core, imported by the entry (local copy) |
| `js/main.js` | The 3D game: scene, lights, basket, items, particles, loop |
| `js/rules.js` | Pure game rules (score, levels, spawn rates) — no engine import, unit-tested with node |
| `js/audio.js` | WebAudio beeps (catch / gem / bomb / level / game over), unlocked on first gesture |

## Run it

Static site — no build step, no server required:

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

Or drop the folder on any static host (GitHub Pages, Netlify, Vercel).

## Verification

Headless Playwright smoke test (Chromium, WebGL via SwiftShader):
menu renders, PLAY starts the game, items spawn and fall, arrow keys
move the basket, a forced star catch scores +10 and a gem +25, a
bomb hit with 1 life left shows the Game Over screen with the score,
Enter restarts with a fresh run, and the scene still renders after a
forced WebGL context loss + restore — **zero console errors**.
Lighting probe: hemisphere + shadow-casting directional key + fill,
10 shadow casters, ACESFilmic tone mapping.
