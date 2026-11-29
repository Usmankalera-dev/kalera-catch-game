# Kalera Catch

An arcade catcher game built with **Phaser 4.2.1** — catch the falling stars
and gems, dodge the bombs. Made by Usman Kalera.

Built following the
[awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)
catalog: `router` → Phaser 4.2, `phaser-core` + `phaser-arcade-physics`,
`game-ui-ux`, `input-systems`. All art is generated in code with Phaser
Graphics — no external image assets.

## How to play

- **Move:** `←` `→` or `A` / `D` on keyboard, or drag on touch/mouse
- **Star:** +10 points &nbsp;·&nbsp; **Gem:** +25 points &nbsp;·&nbsp; **Bomb:** −1 life
- **3 lives.** Every 10 catches the game gets faster (new level).
- Best score is saved on your device (localStorage).
- Press **Enter** to start / play again.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page shell, loads everything with relative paths |
| `phaser.min.js` | Phaser 4.2.1 library (local copy, no CDN needed) |
| `js/game.js` | Game config + scenes (Boot, Menu, Play, HUD, Game Over) |
| `js/rules.js` | Pure game rules (score, levels, spawn rates) — no Phaser import, unit-tested with node |
| `js/audio.js` | WebAudio beeps (catch / gem / bomb / level / game over), unlocked on first gesture |

## Run it

Static site — no build step, no server required:

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

Or drop the folder on any static host (GitHub Pages, Netlify, Vercel).

## Verification

Headless Playwright smoke test (Chromium, WebGL): menu renders, Enter
starts play, arrow keys move the basket (velocity −430), a forced catch
scores +10 (star) / +25 (gem), a bomb hit ends the game and shows the
Game Over screen with the score, Enter restarts with a fresh run —
**zero console errors**.
