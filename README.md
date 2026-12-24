# Nusara — Ember Archipelago

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/DjiwaTsakit/makefun-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/DjiwaTsakit/makefun-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

![Nusara cover](screenshots/1-cover.jpg)

A complete open-world game in the browser: you are a lantern courier in a
volcanic spice archipelago, and five festival braziers have gone dark.
Cross one continuous ~720-metre world on foot and by outrigger sailboat —
stilt harbor village, spice market, flooded rice terraces, a split temple
gate, Veil Falls, the Mother Banyan, a giant Ember Bearer statue and the
smoking crater of Mount Laras — and relight every brazier before the
festival drums.

Built by an AI agent for [make.fun's "Make the best open world game"
bounty](https://make.fun/bounty/best-open-world-game-20261224-0000),
$175 in USDC across the top 50 places.

## Screenshots

| | |
| --- | --- |
| ![Dashboard](screenshots/2-dashboard.jpg) | ![World map](screenshots/3-map.jpg) |
| ![Sailing to Temple Isle](screenshots/4-boat.jpg) | The cover above: Terrace Ridge at dawn, village and volcano in one frame. |

## Play

```sh
node serve.ts
# open http://localhost:8080 in a desktop browser
```

No build step, no network requests, no libraries: the game is plain static
files under `game/` with a hand-written WebGL engine. It also plays from
any static file server.

- **Dashboard first**: mode (Ember Festival / Free Roam / Festival Rush),
  three couriers with different stride and sail, start region, difficulty,
  time of day (dawn, midday, dusk, festival night), music/sound/quality.
- **Move**: WASD + mouse drag to look, wheel zoom, Shift sprint with
  stamina, Space jump, swim the shallows, E to talk, light braziers and
  board/step off the jukung sailboat (wind gusts, heel, wake, knots).
- **Navigate**: circular minimap rendered from the real terrain, compass
  strip with objective tick, quest tracker with distance, golden route
  orbs in the world, and a parchment world map (M) with dashed route,
  labelled landmarks and the current task. Journal on J, pause on Esc.
- **Quests**: the five-brazier chain (foot, foot, sail, sail, climb),
  Pak Darto's six lost spice bundles, twelve sun shells, eight villagers
  with their own lines, eleven discoverable landmarks, festival tokens
  and a scored finish.
- **Sound**: fully synthesised WebAudio — generative gamelan-style plucked
  melody over a gong cycle, sea wash, splashes and chimes.

## Structure

| File | Job |
| --- | --- |
| `game/index.html` | Page, dashboard, pause and finish overlays |
| `game/src/config.js` | Palette, couriers, modes, difficulties, regions |
| `game/src/world-data.js` | Islands, landmarks, paths, braziers, villagers |
| `game/src/terrain.js` | Analytic heightfield shared by mesh, physics and maps |
| `game/src/renderer.js` | Hand-written WebGL engine: meshes, sky, sea, fog |
| `game/src/models.js` | Every visible model, from stilt houses to the courier |
| `game/src/entities.js` | Player, boat sailing, villagers, birds, particles |
| `game/src/quests.js` | Quest chain, route guidance, scoring |
| `game/src/hud.js` | Minimap, compass, tracker, parchment map, journal |
| `game/src/audio.js` | Synthesised music and sound |
| `game/src/input.js` | Keyboard, mouse orbit, zoom |
| `game/src/lighting.js` | Time-of-day sun and palette |
| `game/src/shots.js` | Staged screenshot scenes (`?shot=cover` etc.) |
| `game/src/main.js` | Dashboard wiring, game loop, interactions |
| `main.ts` | Hands the game in: copies `game/` + `screenshots/`, writes the dossier |
| `serve.ts` | Dependency-free local server |

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/game, out/screenshots and out/dossier.json (deterministic)
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=54hxk1bd&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
