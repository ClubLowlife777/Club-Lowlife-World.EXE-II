# Club Lowlife // World.EXE II

Playable cyberpunk music universe, 1-click Link-in-Bio, retro arcade, mobile beat DAW, and action RPG built in zero-dependency Vanilla HTML5 Canvas + Web Audio API for direct GitHub Pages hosting.

## Features
- **4 Connected Dimensions:** *Underground Night Shift* (Hub), *Nirvana // Retrocade*, *The Ashen Wasteland*, and *The End Nirvana* (100-cassette extraction gate & 3-phase *CREATOR* boss).
- **Combat 2.0:** 4-hit melee combo & charge slash, beat-synced crits, projectile deflection & clash-parries, poise/guard-break physics, **Aim-Assist Dash & 3-Chain Zip-Dash**, dedicated **ULT Charge Meter** (+35% bonus for melee/dash/parry over projectiles), and **Astral Eclipse** purple meteor shower with a procedural comic-book close-up cutscene of your equipped skin.
- **60 NPC Questlines & World Bosses:** Quest-gated foes and secret items alongside 10 world bosses, 8 Studio Hardware Relics, 120 collectible procedural skins, daily bounties, and fast travel.
- **Playable Retro Arcade & Casino:** *Void Invaders* (300 procedural waves + Raiden-style power-ups), *Grid Runner*, *Lowlife Leap*, *Rhythm Floor*, and *Cyber Casino* slots.
- **Lowlife Studio DAW:** Mobile-first step sequencer, scale-locked piano roll, MPC pads, pattern cloning, song arranger, mixer, shareable beat URLs, and `.WAV` export.
- **Audio-Reactive Soundtrack:** Custom 8-bit Club Masters & NES Chiptune tracks driving world lighting, dance floors, and beat-synced combat.

## Controls

| Action | Desktop | Mobile |
| :--- | :--- | :--- |
| Move / Sprint | `WASD` / `Arrows` (+ `Shift`) | Left Joystick (full tilt sprints) |
| Blade Slash / Charge | `K` or Left-Click (hold to charge) | `SLASH` button |
| Plasma Blaster / Charge | `J` or Right-Click (hold to charge) | `FIRE` button |
| Aim-Assist Zip-Dash | `Space` (chain up to 3× on hit) | `DASH` button |
| Ultimate (*Astral Eclipse*) | `U` / `L` or click ULT bar | `ULT` button or tap ULT bar |
| Amber Vial Heal | `Q` | `VIAL` button |
| Interact | `E` | `ACT` button / banner tap |
| Camera Zoom / Radar | `Z` / `M` | Pinch-to-zoom / tap radar |

## Project Structure

```text
index.html                  # App shell, modals, touch controls & script manifest
manifest.json               # PWA metadata
css/
  _variables.css            # Design tokens, base layout & touch containment
  _crt.css                  # Scanlines & vignette overlay
  _hud.css                  # Tactical HUD & action button states
  _modals.css               # Modal scrollbars & touch scroll rules
  daw.css                   # Mobile-optimized Lowlife Studio DAW styles
js/
  data/catalogs.js          # Static skins (120), relics, tracks, lore, bounties
  state.js                  # Persistence, leveling, economy & inventory logic
  audio.js                  # Hybrid audio engine, FFT telemetry & procedural SFX
  input.js                  # Keyboard, touch joystick & combat button bindings
  world/
    dimensions.js           # World geometry, portals, chests & obstacles
    combat.js               # Physics combat, dash aim-assist, ULT & meteor storm
    entities.js             # Player, peaceful/hostile NPC AI, poise & boss phases
    quests.js               # 60 questlines, GPS waypoint tracker & log modal
  arcade/
    voidInvaders.js         # 300-wave arcade shooter
    gridRunner.js           # Pac-style maze arcade
    lowlifeLeap.js          # Vertical platformer arcade
    rhythmFloor.js          # Audio-reactive dance floor mini-game
    casino.js               # Classic & High-Roller slots
  studio/
    dawEngine.js            # Web Audio DAW engine, synth voices & WAV export
    lowlifeDaw.js           # Mobile DAW UI tabs & sequencing controls
    djDeck.js               # Interactive DJ booth deck
  render/
    viewport.js             # Canvas setup, camera, glow sprite cache & pinch zoom
    sprites.js              # Procedural 2-tone characters, trails & portals
    lighting.js             # Pre-baked glow lighting & rain/dust overlays
    hud.js                  # Radar, threat arrows, style/ULT HUD & ULT cutscene
    entitiesRender.js       # Props, telegraphs, VFX, meteors & player drawing
    dimensionsRender.js     # 2.5D architecture for all 4 dimensions
  ui/modals.js              # Guide, links, fast-travel, locker & leaderboard UI
  main.js                   # Core draw()/gameLoop()/onload coordinator
assets/                     # Audio tracks & SVG icon
```

## Local Development & Hosting
No build step or bundler is required. Serve the repository root with any static HTTP server (or push directly to GitHub Pages):

```bash
python3 -m http.server 8000
```
