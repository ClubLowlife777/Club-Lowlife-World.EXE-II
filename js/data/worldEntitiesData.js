/**
 * CLUB LOWLIFE // DECLARATIVE BOSS, ENEMY, GARRISON & FRIENDLY NPC CATALOG
 * File: js/data/worldEntitiesData.js
 * Consumed by Entities (js/world/entities.js) and Combat boss telegraphs.
 */

const WorldEntitiesData = {
  BOSS_TEMPLATES: {
    boss_blade_zero: {
      id: 'boss_blade_zero',
      dim: 'wasteland',
      baseName: 'HIGH EXECUTIONER "BLADE-ZERO"',
      x: 3200, y: 4100, width: 42, height: 52,
      baseHp: 1600, speed: 3.8,
      coat: '#050507', visor: '#ff003c', pants: '#000000',
      rewardSkin: 'blade_zero',
      baseTokens: 25, firstKillTapes: 6, repeatKillTapes: 2,
      specialPattern: 'boss_fan', specialColor: '#ff003c', specialRadius: 135, specialWindup: 20
    },
    boss_chem_enforcer: {
      id: 'boss_chem_enforcer',
      dim: 'wasteland',
      baseName: 'CHEM-ENFORCER UNIT 09',
      x: 1400, y: 2200, width: 40, height: 50,
      baseHp: 750, speed: 2.7,
      coat: '#365314', visor: '#84cc16', pants: '#1a2e05',
      rewardSkin: 'chem_enforcer',
      baseTokens: 25, firstKillTapes: 6, repeatKillTapes: 2,
      specialPattern: 'dual_mortar', specialColor: '#84cc16', specialRadius: 80, specialCount: 2, specialDmgMult: 1.0
    },
    boss_drone_queen: {
      id: 'boss_drone_queen',
      dim: 'wasteland',
      baseName: 'THE HOLLOW DRONE QUEEN',
      x: 4800, y: 800, width: 44, height: 48,
      baseHp: 850, speed: 3.2,
      coat: '#0c4a6e', visor: '#00f0ff', pants: '#082f49',
      rewardSkin: 'drone_whisperer',
      baseTokens: 25, firstKillTapes: 6, repeatKillTapes: 2,
      specialPattern: 'boss_nova', specialColor: '#00f0ff', specialRadius: 85, specialWindup: 22
    },
    boss_furnace_warden: {
      id: 'boss_furnace_warden',
      dim: 'wasteland',
      baseName: 'VULCAN-808 // FURNACE OVERLORD',
      x: 950, y: 4020, width: 44, height: 52,
      baseHp: 1150, speed: 3.1,
      coat: '#431407', visor: '#f97316', pants: '#1c1917',
      rewardSkin: 'reese_bass_juggernaut',
      baseTokens: 25, firstKillTapes: 6, repeatKillTapes: 2,
      specialPattern: 'molten_slam', specialColor: '#f97316', specialRadius: 175, specialDmgMult: 1.25
    },
    boss_drain_leviathan: {
      id: 'boss_drain_leviathan',
      dim: 'wasteland',
      baseName: 'SUB-ZERO // THE DRAIN EXECUTIONER',
      x: 2220, y: 4240, width: 42, height: 50,
      baseHp: 1050, speed: 3.6,
      coat: '#134e4a', visor: '#00f0ff', pants: '#042f2e',
      rewardSkin: 'trenchcoat_executioner',
      baseTokens: 25, firstKillTapes: 6, repeatKillTapes: 2,
      specialPattern: 'rail_beam', specialColor: '#00f0ff', specialLength: 540, specialWidth: 38, specialDmgMult: 1.2
    },
    boss_signal_archon: {
      id: 'boss_signal_archon',
      dim: 'wasteland',
      baseName: 'ARCHON VEX // APEX SIGNAL SOVEREIGN',
      x: 5550, y: 3800, width: 44, height: 54,
      baseHp: 1450, speed: 3.5,
      coat: '#090b10', visor: '#f43f5e', pants: '#1e1b4b',
      rewardSkin: 'omega_enforcer',
      baseTokens: 25, firstKillTapes: 6, repeatKillTapes: 2,
      specialPattern: 'orbital_strike', specialColor: '#f43f5e', specialRadius: 75, specialCount: 3, specialDmgMult: 1.2
    },
    boss_seraphim_echo: {
      id: 'boss_seraphim_echo',
      dim: 'horizon',
      baseName: 'SERAPHIM ECHO // CATHEDRAL',
      x: 920, y: 2720, width: 44, height: 54,
      baseHp: 1350, speed: 3.3,
      coat: '#db2777', visor: '#00f0ff', pants: '#701a75',
      rewardSkin: 'casshern_android',
      baseTokens: 25, firstKillTapes: 6, repeatKillTapes: 2,
      specialPattern: 'rail_beam', specialColor: '#f472b6', specialLength: 540, specialWidth: 38, specialDmgMult: 1.2
    },
    boss_chorus_valkyrie: {
      id: 'boss_chorus_valkyrie',
      dim: 'horizon',
      baseName: 'CHORUS VALKYRIE // CONSERVATORY',
      x: 950, y: 960, width: 44, height: 54,
      baseHp: 1500, speed: 3.5,
      coat: '#7c3aed', visor: '#facc15', pants: '#4c1d95',
      rewardSkin: 'lowlife_legend',
      baseTokens: 25, firstKillTapes: 6, repeatKillTapes: 2,
      specialPattern: 'boss_nova', specialColor: '#facc15', specialRadius: 85, specialWindup: 22
    },
    boss_velvet_cherub: {
      id: 'boss_velvet_cherub',
      dim: 'horizon',
      baseName: 'VELVET CHERUB // EUPHORIA',
      x: 4440, y: 2720, width: 44, height: 54,
      baseHp: 1650, speed: 3.6,
      coat: '#ec4899', visor: '#fdf4ff', pants: '#831843',
      rewardSkin: 'grandmaster_producer',
      baseTokens: 25, firstKillTapes: 6, repeatKillTapes: 2,
      specialPattern: 'boss_fan', specialColor: '#ec4899', specialRadius: 135, specialWindup: 20
    },
    boss_aether_oracle: {
      id: 'boss_aether_oracle',
      dim: 'horizon',
      baseName: 'AETHER ORACLE // BASTION',
      x: 4400, y: 960, width: 44, height: 54,
      baseHp: 1850, speed: 3.4,
      coat: '#6d28d9', visor: '#38bdf8', pants: '#2e1065',
      rewardSkin: 'sound_designer',
      baseTokens: 25, firstKillTapes: 6, repeatKillTapes: 2,
      specialPattern: 'orbital_strike', specialColor: '#c084fc', specialRadius: 75, specialCount: 3, specialDmgMult: 1.2
    },
    boss_creator: {
      id: 'boss_creator',
      dim: 'horizon',
      baseName: 'CREATOR',
      x: 2675, y: 760, width: 52, height: 64,
      baseHp: 1800, speed: 3.4,
      coat: '#f8fafc', visor: '#ec4899', pants: '#4c1d95',
      isMultiPhase: true,
      maxPhases: 3,
      rewardSkin: 'the_creator',
      baseTokens: 40, firstKillTapes: 12, repeatKillTapes: 5,
      specialPattern: 'creator_multiphase', specialRadius: 84, specialDmgMult: 1.2
    }
  },

  ENEMY_ARCHETYPES: {
    wasteland: {
      mid: [
        { type: 'chem_brute', name: 'CHEM BRUTE', coat: '#4d7c0f', visor: '#a3e635', pants: '#14532d', hp: 260, speed: 2.6 },
        { type: 'heavy_enforcer', name: 'SYNDICATE HEAVY', coat: '#1e293b', visor: '#f97316', pants: '#0f172a', hp: 320, speed: 2.4 },
        { type: 'phase_stalker', name: 'PHASE STALKER', coat: '#4c1d95', visor: '#c084fc', pants: '#2e1065', hp: 220, speed: 3.4 },
        { type: 'furnace_hellion', name: 'FURNACE PYRO-GUARD', coat: '#7c2d12', visor: '#facc15', pants: '#431407', hp: 290, speed: 2.8 },
        { type: 'citadel_templar', name: 'CITADEL SENTINEL', coat: '#31102f', visor: '#ff003c', pants: '#090b10', hp: 340, speed: 2.7 }
      ],
      regular: [
        { type: 'scout_drone', name: 'SCOUT DRONE', coat: '#0284c7', visor: '#38bdf8', pants: '#0369a1', hp: 60, speed: 2.5 },
        { type: 'scavenger', name: 'SCAVENGER', coat: '#78350f', visor: '#fbbf24', pants: '#451a03', hp: 90, speed: 3.0 },
        { type: 'patrol', name: 'OUTPOST PATROL', coat: '#334155', visor: '#ff003c', pants: '#1e293b', hp: 80, speed: 2.8 },
        { type: 'cave_crawler', name: 'CAVERN STALKER', coat: '#134e4a', visor: '#2dd4bf', pants: '#042f2e', hp: 95, speed: 3.1 },
        { type: 'drain_runner', name: 'DRAIN CONTRABANDIST', coat: '#3b0764', visor: '#e879f9', pants: '#1e1b4b', hp: 85, speed: 3.2 }
      ]
    },
    horizon: {
      mid: [
        { type: 'halo_templar', name: 'HALO VALKYRIE', coat: '#be185d', visor: '#facc15', pants: '#701a75', hp: 360, speed: 3.0 },
        { type: 'seraph_warden', name: 'SERAPH PALADIN', coat: '#7e22ce', visor: '#00f0ff', pants: '#4c1d95', hp: 390, speed: 2.9 },
        { type: 'euphoria_knight', name: 'EUPHORIA TEMPLAR', coat: '#ec4899', visor: '#ffffff', pants: '#831843', hp: 340, speed: 3.3 }
      ],
      regular: [
        { type: 'cherub_scout', name: 'ASTRAL CHERUB', coat: '#f472b6', visor: '#fef08a', pants: '#9d174d', hp: 115, speed: 3.2 },
        { type: 'choir_sentinel', name: 'CHOIR SENTINEL', coat: '#a855f7', visor: '#00f0ff', pants: '#581c87', hp: 130, speed: 3.0 },
        { type: 'cloud_runner', name: 'NIRVANA SERAPH', coat: '#c084fc', visor: '#ffffff', pants: '#6b21a8', hp: 120, speed: 3.4 }
      ]
    }
  },

  GARRISON_HOTSPOTS: {
    wasteland: [
      // The Furnace Foundry (SW Dungeon)
      { x: 650, y: 3320, tier: 'mid' }, { x: 1220, y: 3420, tier: 'regular' },
      { x: 720, y: 4050, tier: 'mid' }, { x: 1320, y: 3980, tier: 'regular' },
      // Undercity Transit Core "The Drain" (S-Central Subway Dungeon)
      { x: 2050, y: 3620, tier: 'regular' }, { x: 2380, y: 3900, tier: 'mid' }, { x: 2020, y: 4180, tier: 'mid' },
      // Deep Void Data Vault & Martian University (Central)
      { x: 3340, y: 1750, tier: 'mid' }, { x: 2880, y: 1550, tier: 'regular' }, { x: 2400, y: 1850, tier: 'regular' },
      // Echo Cavern & Crystal Grotto (East Cave Network)
      { x: 4950, y: 1850, tier: 'regular' }, { x: 5400, y: 1780, tier: 'mid' },
      { x: 5420, y: 2420, tier: 'regular' }, { x: 5820, y: 2280, tier: 'mid' },
      // Apex Signal Array & Syndicate Citadel (SE Castle Fortress)
      { x: 4750, y: 3550, tier: 'mid' }, { x: 4950, y: 3950, tier: 'regular' },
      { x: 5420, y: 3340, tier: 'mid' }, { x: 5780, y: 4240, tier: 'mid' },
      // Obsidian Canyon & Northern Badlands (NE)
      { x: 4550, y: 720, tier: 'regular' }, { x: 5250, y: 880, tier: 'mid' }, { x: 3550, y: 580, tier: 'regular' },
      // Substance Silo 07 & Highway Overpass (West)
      { x: 1450, y: 1650, tier: 'regular' }, { x: 680, y: 2050, tier: 'mid' }, { x: 1350, y: 2680, tier: 'regular' },
      // Holding Chamber & Southern Badlands
      { x: 3050, y: 3580, tier: 'regular' }, { x: 3520, y: 4560, tier: 'mid' }, { x: 4220, y: 3650, tier: 'regular' }
    ],
    horizon: [
      // Seraphim Cathedral (West-South)
      { x: 560, y: 2400, tier: 'regular' }, { x: 1280, y: 2420, tier: 'mid' }, { x: 860, y: 3050, tier: 'regular' },
      // Chorus Conservatory (West-North)
      { x: 540, y: 680, tier: 'mid' }, { x: 1280, y: 740, tier: 'regular' }, { x: 880, y: 1320, tier: 'mid' },
      // Euphoria Citadel (East-South)
      { x: 4100, y: 2420, tier: 'regular' }, { x: 4820, y: 2400, tier: 'mid' }, { x: 4520, y: 3050, tier: 'regular' },
      // Stellar Archive Bastion (East-North)
      { x: 4120, y: 720, tier: 'mid' }, { x: 4800, y: 680, tier: 'regular' }, { x: 4460, y: 1320, tier: 'mid' },
      // Ascension Bridge & Cloud Courtyards
      { x: 2560, y: 2220, tier: 'mid' }, { x: 2840, y: 2780, tier: 'regular' },
      { x: 1980, y: 1850, tier: 'regular' }, { x: 3420, y: 1850, tier: 'regular' },
      // Throne of Eternity Courtyard Guards
      { x: 2150, y: 620, tier: 'mid' }, { x: 3250, y: 620, tier: 'mid' },
      { x: 2450, y: 1120, tier: 'regular' }, { x: 2950, y: 1120, tier: 'regular' }
    ]
  },

  FRIENDLY_NPCS: {
    underground: [
      {
        id: 'u_mech', x: 360, y: 260, width: 26, height: 38,
        name: 'HYPE MECHANIC', role: 'STREET CREW', icon: '🔧',
        coat: '#10b981', visor: '#facc15', pants: '#064e3b',
        dialogue: 'The trunk pop truck is unlocked in Bay 1. Grab code LOWLIFEWORLD15 for 15% off official merch.'
      },
      {
        id: 'u_tech', x: 1600, y: 150, width: 26, height: 38,
        name: 'ARCADE TECH', role: 'NEO-GEO REPAIR', icon: '🕹️',
        coat: '#0284c7', visor: '#00f0ff', pants: '#0c4a6e',
        dialogue: "We keep these cabinets calibrated. Grid Runner's purple drone predicts your turns—steer early!"
      },
      {
        id: 'u_eng', x: 1058, y: 248, width: 26, height: 38,
        name: 'AUDIO ENGINEER', role: 'STUDIO MASTER', icon: '🎛️',
        coat: '#ca8a04', visor: '#fef08a', pants: '#713f12',
        dialogue: "The low-end sub on 'DANCING' is summed to pure mono below 100 Hz. Hop on the Lowlife Studio workstation on the right to cook your own beats & export .WAVs!"
      },
      {
        id: 'u_drifter1', x: 250, y: 650, width: 26, height: 38,
        name: 'GARAGE DRIFTER', role: 'OUTLAW', icon: '🕶️',
        coat: '#475569', visor: '#38bdf8', pants: '#1e293b',
        dialogue: 'The night shift underground is the only place immune to the syndicate signal.'
      },
      {
        id: 'u_drifter2', x: 1900, y: 750, width: 26, height: 38,
        name: 'SUBWAY RUNNER', role: 'COURIER', icon: '👟',
        coat: '#7c3aed', visor: '#e879f9', pants: '#4c1d95',
        dialogue: 'I deliver cassettes across dimensions. Check The Furnace, The Drain, Echo Cavern, and the Apex Citadel in the Wasteland for new boss bounties!'
      },
      {
        id: 'u_sentry', x: 2150, y: 840, width: 26, height: 38,
        name: 'RIFT SENTRY', role: 'GATE WATCHER', icon: '🛡️',
        coat: '#dc2626', visor: '#ff003c', pants: '#7f1d1d',
        dialogue: 'Beyond this warp lies Retrocade Nirvana. Keep your tokens ready.'
      }
    ],
    retrocade: [
      {
        id: 'r_dj', x: 1180, y: 180, width: 30, height: 40,
        name: 'DJ LOWLIFE', role: 'RESIDENT RECORD CUTTER', icon: '🎧',
        coat: '#701a75', visor: '#f472b6', pants: '#4a044e',
        dialogue: 'Broadcast live! Groove on beat on the dance floor to extract sound tokens, or tip 25 tokens in the Store for 3 minutes of Overdrive!'
      },
      {
        id: 'r_bartender', x: 480, y: 180, width: 26, height: 38,
        name: 'BAR MASTER', role: 'LOUNGE HOST', icon: '🍸',
        coat: '#0f766e', visor: '#2dd4bf', pants: '#134e4a',
        dialogue: 'Welcome to RETROCADE. Play your life away.'
      },
      {
        id: 'r_curator', x: 230, y: 220, width: 26, height: 38,
        name: 'KIOSK CURATOR', role: 'CATALOG ARCHIVIST', icon: '💿',
        coat: '#c2410c', visor: '#fed7aa', pants: '#7c2d12',
        dialogue: 'Here you can audition original, sped-up, and slowed cuts of the single.'
      },
      {
        id: 'r_croupier', x: 2020, y: 180, width: 26, height: 38,
        name: 'HIGH-ROLLER CROUPIER', role: 'VIP DEALER', icon: '🎰',
        coat: '#a16207', visor: '#fef08a', pants: '#713f12',
        dialogue: 'The 5-lane slots on the right are for serious players: 25 tokens per roll with massive multiplier yields.'
      },
      {
        id: 'd1', x: 1040, y: 460, width: 26, height: 38, dancePhase: 0,
        name: 'NEON GROOVER', role: 'CLUBBER', icon: '💃',
        coat: '#06b6d4', visor: '#ec4899', pants: '#0891b2',
        dialogue: "Life's always fun when you're living on the highs. But where do you land when you come down?"
      },
      {
        id: 'd2', x: 1120, y: 520, width: 26, height: 38, dancePhase: 1,
        name: 'CYBER VIP', role: 'CLUBBER', icon: '🕺',
        coat: '#8b5cf6', visor: '#a855f7', pants: '#5b21b6',
        dialogue: 'Temptation is the perfect way to escape.'
      },
      {
        id: 'd3', x: 1200, y: 470, width: 26, height: 38, dancePhase: 2,
        name: 'GLOW RUNNER', role: 'CLUBBER', icon: '💃',
        coat: '#f43f5e', visor: '#00f0ff', pants: '#be123c',
        dialogue: 'Watch your step around the DJ booth.'
      },
      {
        id: 'd4', x: 1280, y: 530, width: 26, height: 38, dancePhase: 3,
        name: 'SYNTH KID', role: 'CLUBBER', icon: '🕺',
        coat: '#eab308', visor: '#ffffff', pants: '#854d0e',
        dialogue: 'Just keep on dancing, just keep on dancing.'
      },
      {
        id: 'd5', x: 1080, y: 620, width: 26, height: 38, dancePhase: 4,
        name: 'ACID RAIDER', role: 'CLUBBER', icon: '💃',
        coat: '#10b981', visor: '#facc15', pants: '#047857',
        dialogue: "Life's like a party."
      },
      {
        id: 'd6', x: 1240, y: 620, width: 26, height: 38, dancePhase: 5,
        name: 'CHIP DRIFTER', role: 'CLUBBER', icon: '🕺',
        coat: '#ec4899', visor: '#00f0ff', pants: '#9d174d',
        dialogue: 'I FEEL...ALIVE!'
      },
      {
        id: 'd7', x: 1160, y: 680, width: 26, height: 38, dancePhase: 6,
        name: 'SHADOW VIP', role: 'CLUBBER', icon: '💃',
        coat: '#64748b', visor: '#38bdf8', pants: '#334155',
        dialogue: 'Lowlife forever.'
      },
      {
        id: 'd8', x: 1320, y: 670, width: 26, height: 38, dancePhase: 7,
        name: 'VAPOR ENFORCER', role: 'CLUBBER', icon: '🕺',
        coat: '#d946ef', visor: '#fdf4ff', pants: '#86198f',
        dialogue: 'OMG IS THAT LOWLIFE!'
      }
    ],
    wasteland: [
      {
        id: 'w_conner', x: 2260, y: 2890, width: 28, height: 40,
        name: 'CONNER CADE', role: 'BONFIRE HOST & PRODUCER', icon: '🔥',
        coat: '#9a3412', visor: '#fb923c', pants: '#431407',
        dialogue: "Welcome to the bonfire. Pull up a seat. Out here in the Corruption, you need a safe circle to test raw mixes and build real ideas. The enforcers won't cross this perimeter."
      },
      {
        id: 'w_visualist', x: 2340, y: 2880, width: 26, height: 38,
        name: 'MKE DIRECTOR', role: 'CINEMATOGRAPHER', icon: '🎥',
        coat: '#1e293b', visor: '#38bdf8', pants: '#0f172a',
        dialogue: 'The lighting on this short film had to be grim—tube lights, handheld smoke, and rain. Check the mirror in the washroom down south if you want to see the mask come off.'
      },
      {
        id: 'w_producer', x: 2310, y: 2950, width: 26, height: 38,
        name: 'CREATIVE HOMIE', role: 'BEATSMITH', icon: '🎹',
        coat: '#15803d', visor: '#86efac', pants: '#14532d',
        dialogue: 'Six World Bosses now rule the Wasteland: Blade-Zero in the Holding Chamber, Chem-Enforcer at Silo 07, Drone Queen in Obsidian Canyon, Vulcan-808 in The Furnace, Sub-Zero in The Drain, and Archon Vex in the Apex Signal Citadel!'
      },
      {
        id: 'w_medic', x: 1920, y: 520, width: 26, height: 38,
        name: 'BIO-MEDIC VERA', role: 'RUST SANCTUARY CLINIC', icon: '🩺',
        coat: '#0f766e', visor: '#4ade80', pants: '#042f2e',
        dialogue: 'The Rust Sanctuary is neutral ground. Step up to the Bio-Pod terminal to patch up your neural frame, or rest inside these walls where syndicate patrols cannot aggro.'
      },
      {
        id: 'w_quartermaster', x: 2240, y: 520, width: 26, height: 38,
        name: 'QUARTERMASTER KNOX', role: 'SANCTUARY ARMORER', icon: '🛡️',
        coat: '#78350f', visor: '#facc15', pants: '#292524',
        dialogue: "South of Martian University lies the submerged Deep Void Data Vault. You'll need a charged [K] Devastating Breaker or Charged Plasma shot to crack its 220-HP airlock seal."
      }
    ],
    horizon: [
      {
        id: 'h_archivist', x: 2560, y: 3600, width: 28, height: 40,
        name: 'SERAPH-01', role: 'END NIRVANA GATEKEEPER', icon: '🌌',
        coat: '#6d28d9', visor: '#00f0ff', pants: '#4c1d95',
        dialogue: 'You collected all 100 Battle Cassettes and ascended to THE END NIRVANA. Conquer the 4 Wing Guardians in the surrounding strongholds before ascending the Prismatic Bridge to challenge CREATOR across 3 phases!'
      },
      {
        id: 'h_engineer', x: 2840, y: 3580, width: 26, height: 38,
        name: 'ASTRAL ENGINEER', role: 'FOUNTAIN ALCHEMIST', icon: '🎛️',
        coat: '#be185d', visor: '#f472b6', pants: '#701a75',
        dialogue: 'The Euphoric Fountain Shrine restores your HP and unleashes 3 minutes of Overdrive. Step up to the fountain anytime inside this Safe Zone!'
      },
      {
        id: 'h_chorister', x: 1160, y: 2940, width: 26, height: 38,
        name: 'CHOIR CHRONICLER', role: 'SERAPHIM CANTOR', icon: '🎶',
        coat: '#a855f7', visor: '#facc15', pants: '#581c87',
        dialogue: 'Seraphim Cathedral and Chorus Conservatory hold rare relics & studio lore. Dash right through guardians to cleave them and build style rank!'
      },
      {
        id: 'h_heaven_knight', x: 2580, y: 1520, width: 28, height: 40,
        name: 'VALKYRIE WARDEN', role: 'THRONE SENTINEL', icon: '👑',
        coat: '#f8fafc', visor: '#ec4899', pants: '#4c1d95',
        dialogue: 'Warning, operative: Beyond this gate rules CREATOR. Each time CREATOR reaches zero HP, they ascend into a stronger phase with MORE health and stacked heaven attacks!'
      }
    ]
  },

  TRAINING_DUMMIES: [
    {
      id: 'u_dummy',
      dim: 'underground',
      x: 480, y: 220, width: 28, height: 42,
      name: 'HOLOGRAM TARGET DUMMY',
      hp: 99999, maxHp: 99999,
      alive: true,
      coat: '#38bdf8', visor: '#00f0ff', pants: '#0369a1'
    }
  ]
};

window.WorldEntitiesData = WorldEntitiesData;
