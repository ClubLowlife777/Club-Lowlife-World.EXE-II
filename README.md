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
  data/
    catalogs.js             # Static skins (120), relics, tracks, lore, bounties
    worldAreas.js           # Area geometry, safe zones, chests, hazards & zones
    worldEntitiesData.js    # Boss templates, enemy archetypes, hotspots & NPCs
    questsCatalog.js        # 60 declarative NPC questline definitions
  state.js                  # Persistence, leveling, economy & inventory logic
  audio.js                  # Hybrid audio engine, FFT telemetry & procedural SFX
  input.js                  # Keyboard, touch joystick & combat button bindings
  world/
    items.js                # Declarative chest & pickup registry (WorldItems)
    dimensions.js           # Area registry, safe-zone & hazard query engine
    combat.js               # Core combat, style/ULT meter & boss telegraphs
    combatVfx.js            # Hit-stop, slow-mo, decals, debris & damage text
    combatAbilities.js      # Dash aim-assist, zip-chaining & Astral Eclipse
    entities.js             # Player, NPC AI, poise, boss scaling & loot drops
    quests.js               # Quest engine, GPS tracker & log modal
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
    dimensionsRender.js     # 2.5D area renderers + generic custom area renderer
  ui/modals.js              # Guide, links, fast-travel, locker & leaderboard UI
  main.js                   # Core draw()/gameLoop()/onload coordinator
assets/                     # Audio tracks & SVG icon
```

## World Expansion Guide

All world subsystems are registry-driven so new content can be added with declarative objects or single API calls — without touching hardcoded conditionals in core loops or renderers.

- **New Area / Dimension** (renders automatically with `drawGenericCustomArea` or a custom renderer):
  ```js
  Dimensions.registerArea('neon_rooftops', {
    name: 'NEON ROOFTOPS',
    width: 3200, height: 2200,
    combatEnabled: true,
    backdropColor: '#1e1b4b',
    weatherType: 'rain',
    obstacles: [{ x: 400, y: 400, width: 120, height: 80 }],
    chests: [{ id: 'roof_c1', x: 600, y: 300, width: 32, height: 24, type: 'supply', opened: false }]
  });
  ```
- **New Boss, Enemy Archetype, or Friendly NPC:**
  ```js
  Entities.registerEnemyArchetype('neon_rooftops', 'mid', {
    type: 'roof_sniper', name: 'ROOFTOP SNIPER',
    coat: '#312e81', visor: '#00f0ff', pants: '#0f172a', hp: 280, speed: 3.1
  });
  Entities.registerBoss({
    id: 'boss_skyline', dim: 'neon_rooftops', baseName: 'SKYLINE WARDEN',
    x: 1600, y: 1100, width: 44, height: 54, baseHp: 1400, speed: 3.4,
    coat: '#1e1b4b', visor: '#c084fc', pants: '#090b10',
    specialPattern: 'orbital_strike', specialColor: '#c084fc'
  });
  Entities.registerFriendlyNpc('neon_rooftops', {
    id: 'nr_scout', x: 300, y: 300, width: 26, height: 38,
    name: 'SKYLINE SCOUT', role: 'LOOKOUT', icon: '🛰️',
    coat: '#0284c7', visor: '#38bdf8', pants: '#0f172a', dialogue: 'Watch the ledges.'
  });
  ```
- **New Chest or Pickup Type:**
  ```js
  WorldItems.registerChestType('cyber_crate', { tokens: 120, tapes: 2, xp: 80, toast: () => 'CYBER CRATE!' });
  WorldItems.registerPickupType('energy_cell', {
    radius: 8, color: '#22d3ee', accentColor: '#ffffff',
    onCollect(item, player) { player.hp = Math.min(player.maxHp, player.hp + 15); }
  });
  ```
- **New Combat Ability:**
  ```js
  Combat.registerAbility('shock_pulse', (radius = 120) => { /* custom effect */ });
  Combat.useAbility('shock_pulse', 150);
  ```
- **New Questline** (supports `rewardSkin`, `rewardRelic`, `rewardVials`, `minScore`, `minCombo`):
  ```js
  QuestSystem.registerQuest({
    id: 'q61_roof_drop', npcId: 'nr_scout', dim: 'neon_rooftops',
    title: 'ROOFTOP SIGNAL', desc: 'Defeat the Skyline Warden.',
    type: 'activity', eventKey: 'roof_signal', target: 1,
    rewardXp: 250, rewardTokens: 80, rewardTapes: 2, rewardVials: 1
  });
  ```

## Local Development & Hosting
No build step or bundler is required. Serve the repository root with any static HTTP server (or push directly to GitHub Pages):

```bash
python3 -m http.server 8000
```
