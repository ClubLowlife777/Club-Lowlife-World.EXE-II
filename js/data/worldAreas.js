/**
 * CLUB LOWLIFE // DECLARATIVE WORLD AREA GEOMETRY, ZONES, CHESTS & HAZARDS
 * File: js/data/worldAreas.js
 * Consumed by Dimensions (js/world/dimensions.js).
 */

const WorldAreas = {
  // =========================================================================
  // 1. UNDERGROUND NIGHT SHIFT (2400 x 1200 px Hub)
  // =========================================================================
  underground: {
    id: 'underground',
    combatEnabled: false,
    backdropColor: '#23304c',
    weatherType: 'dust',
    initialAmbientEnemies: 0,
    maxAmbientEnemies: 0,
    safeZones: [],
    obstacles: [
      { x: 0, y: 0, width: 2400, height: 35, label: "PERIMETER NORTH" },
      { x: 0, y: 1165, width: 2400, height: 35, label: "PERIMETER SOUTH" },
      { x: 0, y: 0, width: 35, height: 1200, label: "PERIMETER WEST" },
      { x: 2365, y: 0, width: 35, height: 1200, label: "PERIMETER EAST" },

      // Tuning Garage & Trunk Bay (120px Opening at X=260-380)
      { x: 35, y: 450, width: 225, height: 25, label: "GARAGE SOUTH WALL (WEST)" },
      { x: 380, y: 450, width: 255, height: 25, label: "GARAGE SOUTH WALL (EAST)" },
      { x: 635, y: 35, width: 25, height: 185, label: "GARAGE EAST WALL (NORTH)" },
      { x: 635, y: 320, width: 25, height: 155, label: "GARAGE EAST WALL (SOUTH)" },

      // Studio Mastering Suite (100px Double Door at X=1000-1100)
      { x: 800, y: 35, width: 25, height: 320, label: "STUDIO WEST WALL" },
      { x: 800, y: 355, width: 200, height: 25, label: "STUDIO SOUTH WALL (WEST)" },
      { x: 1100, y: 355, width: 200, height: 25, label: "STUDIO SOUTH WALL (EAST)" },
      { x: 1300, y: 35, width: 25, height: 345, label: "STUDIO EAST WALL" },

      // Arcade Hall & Generator Alley (Openings at Y=200-320 and X=1700-1800)
      { x: 1450, y: 35, width: 25, height: 165, label: "ARCADE WEST WALL (NORTH)" },
      { x: 1450, y: 320, width: 25, height: 160, label: "ARCADE WEST WALL (SOUTH)" },
      { x: 1450, y: 480, width: 250, height: 25, label: "ARCADE SOUTH WALL (WEST)" },
      { x: 1800, y: 480, width: 565, height: 25, label: "ARCADE SOUTH WALL (EAST)" },
      { x: 1750, y: 505, width: 25, height: 165, label: "GENERATOR DIVIDER (NORTH)" },
      { x: 1750, y: 770, width: 25, height: 155, label: "GENERATOR DIVIDER (SOUTH)" }
    ],

    doorways: [
      { id: 'bay_rollup', x: 260, y: 450, width: 120, height: 25, type: 'rollup', label: 'BAY 01 ROLLUP DOOR' },
      { id: 'garage_service', x: 635, y: 220, width: 25, height: 100, type: 'service', label: 'GARAGE ACCESS DOOR' },
      { id: 'studio_double_door', x: 1000, y: 355, width: 100, height: 25, type: 'acoustic', label: 'MASTERING SUITE ENTRANCE' },
      { id: 'arcade_arch', x: 1450, y: 200, width: 25, height: 120, type: 'neon_arch', label: 'NEO-ARCADE ARCHWAY' },
      { id: 'arcade_south', x: 1700, y: 480, width: 100, height: 25, type: 'arcade_concourse', label: 'ARCADE SOUTH ENTRANCE' },
      { id: 'gen_alley', x: 1750, y: 670, width: 25, height: 100, type: 'service', label: 'GENERATOR ALLEY ACCESS' }
    ],

    destructibleDoors: [],
    hazards: [],
    chests: [],
    zones: [
      { 
        id: 'disco_room', 
        x: 880, y: 120, width: 160, height: 95, 
        label: 'DISCOGRAPHY & STREAMING QUESTS', 
        action: () => { 
          if (typeof openDiscographyModal === 'function') {
            openDiscographyModal();
          } else {
            const m = document.getElementById('discoModal'); 
            if (m) m.classList.remove('hidden'); 
          }
        } 
      },
      { 
        id: 'studio_daw', 
        x: 1105, y: 120, width: 165, height: 95, 
        label: 'LOWLIFE STUDIO // MOBILE BEAT DAW', 
        action: () => { 
          if (window.LowlifeDaw && typeof LowlifeDaw.open === 'function') {
            LowlifeDaw.open();
          }
        } 
      },
      { 
        id: 'portal_retrocade', 
        x: 2200, y: 900, width: 80, height: 80, 
        label: 'WARP: RETROCADE NIRVANA', 
        action: () => { 
          if (window.State) State.switchDimension('retrocade', 1200, 750); 
        } 
      },
      { 
        id: 'truck_merch', 
        x: 180, y: 200, width: 150, height: 90, 
        label: 'TRUNK POP // MERCH & FAST TRAVEL', 
        action: () => { 
          if (window.State && typeof State.closeModals === 'function') State.closeModals();
          const m = document.getElementById('merchModal'); 
          if (m) m.classList.remove('hidden'); 
        } 
      },
      { 
        id: 'arcade_galaga', 
        x: 1640, y: 110, width: 90, height: 90, 
        label: 'PLAY LOWLIFE GALAGA // VOID INVADERS [5🪙]', 
        action: () => {
          if (!window.State || !State.spendTokens(5)) {
            if (window.State) State.showToast("INSUFFICIENT TOKENS // NEED 5🪙 TO PLAY!");
            return;
          }
          const modal = document.getElementById('arcadeModal');
          if (modal) modal.classList.remove('hidden');
          if (window.VoidInvaders && typeof VoidInvaders.start === 'function') {
            State.activeMiniGame = VoidInvaders;
            VoidInvaders.start();
          }
        } 
      },
      { 
        id: 'arcade_pacman', 
        x: 1790, y: 110, width: 90, height: 90, 
        label: 'PLAY PAC-LOWLIFE // GRID RUNNER [5🪙]', 
        action: () => {
          if (!window.State || !State.spendTokens(5)) {
            if (window.State) State.showToast("INSUFFICIENT TOKENS // NEED 5🪙 TO PLAY!");
            return;
          }
          const modal = document.getElementById('arcadeModal');
          if (modal) modal.classList.remove('hidden');
          if (window.GridRunner && typeof GridRunner.start === 'function') {
            State.activeMiniGame = GridRunner;
            GridRunner.start();
          }
        } 
      },
      { 
        id: 'arcade_mario', 
        x: 1940, y: 110, width: 90, height: 90, 
        label: 'PLAY SUPER LOWLIFE BROS [5🪙]', 
        action: () => {
          if (!window.State || !State.spendTokens(5)) {
            if (window.State) State.showToast("INSUFFICIENT TOKENS // NEED 5🪙 TO PLAY!");
            return;
          }
          const modal = document.getElementById('arcadeModal');
          if (modal) modal.classList.remove('hidden');
          if (window.LowlifeLeap && typeof LowlifeLeap.start === 'function') {
            State.activeMiniGame = LowlifeLeap;
            LowlifeLeap.start();
          }
        } 
      }
    ]
  },

  // =========================================================================
  // 2. RETROCADE / NIRVANA COMPLEX (2400 x 1200 px)
  // =========================================================================
  retrocade: {
    id: 'retrocade',
    combatEnabled: false,
    backdropColor: '#351d54',
    weatherType: 'dust',
    initialAmbientEnemies: 0,
    maxAmbientEnemies: 0,
    safeZones: [],
    obstacles: [
      { x: 0, y: 0, width: 2400, height: 35, label: "PERIMETER NORTH" },
      { x: 0, y: 1165, width: 2400, height: 35, label: "PERIMETER SOUTH" },
      { x: 0, y: 0, width: 35, height: 1200, label: "PERIMETER WEST" },
      { x: 2365, y: 0, width: 35, height: 1200, label: "PERIMETER EAST" },

      { x: 680, y: 35, width: 30, height: 465, label: "LOUNGE PARTITION NORTH" },
      { x: 680, y: 660, width: 30, height: 505, label: "LOUNGE PARTITION SOUTH" },

      { x: 1720, y: 35, width: 30, height: 465, label: "CASINO PARTITION NORTH" },
      { x: 1720, y: 660, width: 30, height: 505, label: "CASINO PARTITION SOUTH" },

      { x: 920, y: 240, width: 560, height: 25, label: "DJ STAGE BARRIER" },
      { x: 920, y: 120, width: 25, height: 120, label: "DJ BOOTH FLANK WEST" },
      { x: 1455, y: 120, width: 25, height: 120, label: "DJ BOOTH FLANK EAST" }
    ],

    doorways: [],
    destructibleDoors: [],
    hazards: [],
    chests: [],
    zones: [
      {
        id: 'portal_underground', x: 800, y: 1050, width: 80, height: 80,
        label: 'WARP: UNDERGROUND NIGHT SHIFT',
        action: () => {
          if (window.State) State.switchDimension('underground', 350, 750);
        }
      },
      {
        id: 'portal_wasteland', x: 1520, y: 1050, width: 80, height: 80,
        label: 'WARP: ASHEN WASTELAND',
        action: () => {
          if (window.State) State.switchDimension('wasteland', 650, 1100);
        }
      },
      {
        id: 'music_kiosk_lounge', x: 245, y: 205, width: 190, height: 120,
        label: 'CLUB LOWLIFE MUSIC & STREAMING QUESTS',
        action: () => {
          if (typeof openDiscographyModal === 'function') openDiscographyModal();
          else {
            const m = document.getElementById('discoModal');
            if (m) m.classList.remove('hidden');
          }
        }
      },
      {
        id: 'retrocade_dj_deck', x: 1120, y: 200, width: 140, height: 85,
        label: 'DJ LOWLIFE // LIVE STEM DECK',
        action: () => {
          if (window.DjDeck && typeof DjDeck.open === 'function') DjDeck.open();
        }
      },
      {
        id: 'retrocade_rhythm', x: 1120, y: 520, width: 140, height: 110,
        label: 'PLAY RETROCADE 4-LANE RHYTHM FLOOR [FREE]',
        action: () => {
          if (window.RhythmFloor && typeof RhythmFloor.start === 'function') RhythmFloor.start();
        }
      },
      {
        id: 'casino_slots_classic', x: 1860, y: 165, width: 170, height: 105,
        label: 'PLAY CLASSIC 3-REEL SLOTS [5🪙]',
        action: () => {
          if (window.State && typeof State.closeModals === 'function') State.closeModals();
          if (window.CasinoGame) window.CasinoGame.open('classic');
          else if (typeof CasinoGame !== 'undefined') CasinoGame.open('classic');
        }
      },
      {
        id: 'casino_slots_highroller', x: 2100, y: 165, width: 185, height: 105,
        label: 'PLAY HIGH-ROLLER 5-LANE SLOTS [25🪙]',
        action: () => {
          if (window.State && typeof State.closeModals === 'function') State.closeModals();
          if (window.CasinoGame) window.CasinoGame.open('highroller');
          else if (typeof CasinoGame !== 'undefined') CasinoGame.open('highroller');
        }
      }
    ]
  },

  // =========================================================================
  // 3. THE ASHEN WASTELAND (6400 x 4800 px High-Density Battleground)
  // =========================================================================
  wasteland: {
    id: 'wasteland',
    combatEnabled: true,
    backdropColor: '#283448',
    weatherType: 'rain',
    initialAmbientEnemies: 16,
    maxAmbientEnemies: 44,
    safeZones: [
      { shape: 'circle', x: 2300, y: 2900, r: 180 },
      { shape: 'rect', x: 1660, y: 270, width: 880, height: 540 }
    ],
    obstacles: [
      { x: 0, y: 0, width: 6400, height: 50, label: "WASTELAND PERIMETER NORTH" },
      { x: 0, y: 4750, width: 6400, height: 50, label: "WASTELAND PERIMETER SOUTH" },
      { x: 0, y: 0, width: 50, height: 4800, label: "WASTELAND PERIMETER WEST" },
      { x: 6350, y: 0, width: 50, height: 4800, label: "WASTELAND PERIMETER EAST" },

      // Highway Overpass (Northwest Spawn Sector)
      { x: 600, y: 800, width: 40, height: 180, label: "HIGHWAY PILLAR NW" },
      { x: 600, y: 800, width: 900, height: 40, label: "ELEVATED HIGHWAY DECK" },
      { x: 1500, y: 800, width: 40, height: 750, label: "HIGHWAY PILLAR EAST" },

      // Dossier Node 4: THE RUST SANCTUARY (Secured Safe Zone & Bio-Clinic, North-West-Central)
      { x: 1650, y: 260, width: 900, height: 35, label: "RUST SANCTUARY NORTH WALL" },
      { x: 1650, y: 260, width: 35, height: 560, label: "RUST SANCTUARY WEST WALL" },
      { x: 2515, y: 260, width: 35, height: 560, label: "RUST SANCTUARY EAST WALL" },
      { x: 1650, y: 785, width: 340, height: 35, label: "SANCTUARY GATE WEST" },
      { x: 2170, y: 785, width: 380, height: 35, label: "SANCTUARY GATE EAST" },

      // Northern Obsidian Canyon (Northeast Boss Sector)
      { x: 4200, y: 400, width: 1600, height: 140, label: "OBSIDIAN PLATEAU" },
      { x: 4200, y: 540, width: 140, height: 700, label: "CANYON WEST WALL" },
      { x: 5660, y: 540, width: 140, height: 700, label: "CANYON EAST WALL" },
      { x: 4500, y: 1100, width: 350, height: 120, label: "CANYON LEDGE WEST" },
      { x: 4970, y: 1100, width: 530, height: 120, label: "CANYON LEDGE EAST" },

      // Substance Silo 07 Complex (West-Central Boss Sector)
      { x: 1000, y: 1800, width: 650, height: 350, label: "SUBSTANCE SILO 07" },
      { x: 800, y: 2300, width: 400, height: 200, label: "CHEMICAL VATS" },
      { x: 1800, y: 2100, width: 450, height: 180, label: "REFINERY ANNEX" },

      // Martian University Research Annex (160px Southern Entrance Gap at X: 2320-2480)
      { x: 2100, y: 1200, width: 600, height: 35, label: "MARTIAN UNIV. LAB NORTH" },
      { x: 2100, y: 1200, width: 35, height: 500, label: "MARTIAN UNIV. WEST WALL" },
      { x: 2665, y: 1200, width: 35, height: 500, label: "MARTIAN UNIV. EAST WALL" },
      { x: 2100, y: 1665, width: 220, height: 35, label: "MARTIAN UNIV. SOUTH (W)" },
      { x: 2480, y: 1665, width: 220, height: 35, label: "MARTIAN UNIV. SOUTH (E)" },

      // Dossier Node 5: DEEP VOID DATA VAULT (Submerged Air-Gapped Mainframe Dungeon, Central)
      { x: 3000, y: 1200, width: 700, height: 40, label: "DEEP VOID VAULT NORTH" },
      { x: 3000, y: 1200, width: 40, height: 750, label: "DEEP VOID VAULT WEST" },
      { x: 3660, y: 1200, width: 40, height: 750, label: "DEEP VOID VAULT EAST" },
      { x: 3040, y: 1550, width: 230, height: 35, label: "AIRLOCK BULKHEAD WEST" },
      { x: 3430, y: 1550, width: 230, height: 35, label: "AIRLOCK BULKHEAD EAST" },
      { x: 3000, y: 1910, width: 250, height: 40, label: "VAULT OUTER GATE (W)" },
      { x: 3450, y: 1910, width: 250, height: 40, label: "VAULT OUTER GATE (E)" },

      // Sector 777 Overlook ("Living on the Highs") (180px Western Entrance Gap at Y: 2510-2690)
      { x: 3800, y: 2300, width: 600, height: 35, label: "SECTOR 777 LOUNGE NORTH" },
      { x: 4365, y: 2300, width: 35, height: 550, label: "SECTOR 777 EAST WALL" },
      { x: 3800, y: 2815, width: 600, height: 35, label: "SECTOR 777 SOUTH WALL" },
      { x: 3800, y: 2300, width: 35, height: 210, label: "SECTOR 777 WEST (N)" },
      { x: 3800, y: 2690, width: 35, height: 160, label: "SECTOR 777 WEST (S)" },

      // ECHO CAVERN & CRYSTAL GROTTO (Subterranean Cave System, East-Central)
      { x: 4750, y: 1550, width: 1300, height: 65, label: "ECHO CAVERN NORTH RIDGE" },
      { x: 5985, y: 1550, width: 65, height: 1100, label: "ECHO CAVERN EAST CLIFF" },
      { x: 4750, y: 2585, width: 1300, height: 65, label: "ECHO CAVERN SOUTH RIDGE" },
      { x: 4750, y: 1550, width: 65, height: 380, label: "CAVERN MOUTH NORTH" },
      { x: 4750, y: 2150, width: 65, height: 500, label: "CAVERN MOUTH SOUTH" },
      { x: 5180, y: 1820, width: 90, height: 90, label: "BASALT STALAGMITE 01" },
      { x: 5520, y: 2180, width: 100, height: 90, label: "BASALT STALAGMITE 02" },
      { x: 5650, y: 1615, width: 40, height: 420, label: "CRYSTAL GROTTO WALL" },

      // Dossier Node 3: BLACK-MARKET TECH REFINERY ("THE FURNACE" Foundry Dungeon, Southwest)
      { x: 350, y: 3100, width: 520, height: 40, label: "THE FURNACE NORTH (W)" },
      { x: 1070, y: 3100, width: 580, height: 40, label: "THE FURNACE NORTH (E)" },
      { x: 350, y: 3100, width: 40, height: 1250, label: "THE FURNACE WEST BASTION" },
      { x: 350, y: 4310, width: 1300, height: 40, label: "THE FURNACE SOUTH BASTION" },
      { x: 1610, y: 3100, width: 40, height: 500, label: "THE FURNACE EAST (N)" },
      { x: 1610, y: 3800, width: 40, height: 550, label: "THE FURNACE EAST (S)" },
      { x: 390, y: 3700, width: 440, height: 35, label: "SMELTING CORE BULKHEAD (W)" },
      { x: 1010, y: 3700, width: 600, height: 35, label: "SMELTING CORE BULKHEAD (E)" },

      // Dossier Node 1: UNDERCITY TRANSIT CORE ("THE DRAIN" Subway Dungeon, South-Central-West)
      { x: 1850, y: 3450, width: 280, height: 35, label: "THE DRAIN TUNNEL (NW)" },
      { x: 2310, y: 3450, width: 310, height: 35, label: "THE DRAIN TUNNEL (NE)" },
      { x: 1850, y: 3450, width: 35, height: 1000, label: "THE DRAIN WEST WALL" },
      { x: 2585, y: 3450, width: 35, height: 1000, label: "THE DRAIN EAST WALL" },
      { x: 1885, y: 3780, width: 420, height: 30, label: "SUB-LEVEL BAFFLE 01" },
      { x: 2160, y: 4060, width: 425, height: 30, label: "SUB-LEVEL BAFFLE 02" },
      { x: 1850, y: 4415, width: 770, height: 35, label: "THE DRAIN TERMINUS SOUTH" },

      // The Subterranean Holding Chamber (Connected via 140px Doorway at Y: 4030-4170 to Washroom)
      { x: 2800, y: 3800, width: 900, height: 35, label: "CHAMBER NORTH WALL" },
      { x: 2800, y: 3800, width: 35, height: 600, label: "CHAMBER WEST WALL" },
      { x: 3665, y: 3800, width: 35, height: 230, label: "CHAMBER EAST WALL (N)" },
      { x: 3665, y: 4170, width: 35, height: 230, label: "CHAMBER EAST WALL (S)" },
      { x: 2800, y: 4365, width: 360, height: 35, label: "CHAMBER SOUTH WALL (WEST)" },
      { x: 3340, y: 4365, width: 360, height: 35, label: "CHAMBER SOUTH WALL (EAST)" },

      // Industrial Washroom (Short Film Mirror Reveal)
      { x: 3700, y: 3900, width: 350, height: 35, label: "WASHROOM NORTH WALL" },
      { x: 4015, y: 3900, width: 35, height: 400, label: "WASHROOM EAST WALL" },
      { x: 3700, y: 4265, width: 350, height: 35, label: "WASHROOM SOUTH WALL" },

      // Dossier Node 2: APEX SIGNAL ARRAY & SYNDICATE CITADEL (Castle Fortress, Southeast)
      { x: 4450, y: 3150, width: 45, height: 520, label: "CITADEL GATEHOUSE NORTH" },
      { x: 4450, y: 3890, width: 45, height: 610, label: "CITADEL GATEHOUSE SOUTH" },
      { x: 4450, y: 3150, width: 680, height: 45, label: "CITADEL BATTLEMENT NW" },
      { x: 5330, y: 3150, width: 770, height: 45, label: "CITADEL BATTLEMENT NE" },
      { x: 6055, y: 3150, width: 45, height: 1350, label: "CITADEL EAST KEEP WALL" },
      { x: 4450, y: 4455, width: 1650, height: 45, label: "CITADEL SOUTH RAMPART" },
      { x: 5250, y: 3500, width: 550, height: 35, label: "APEX SPIRE INNER KEEP (N)" },
      { x: 5250, y: 4120, width: 550, height: 35, label: "APEX SPIRE INNER KEEP (S)" }
    ],

    doorways: [],
    destructibleDoors: [
      { id: "drainage_breach", x: 3160, y: 4365, width: 180, height: 35, hp: 160, maxHp: 160, shattered: false, label: "REINFORCED DRAINAGE BREACH [160 HP]" },
      { id: "cave_rubble", x: 4850, y: 1100, width: 120, height: 40, hp: 120, maxHp: 120, shattered: false, label: "CAVE BOULDERS [120 HP]" },
      { id: "void_vault_seal", x: 3270, y: 1550, width: 160, height: 35, hp: 220, maxHp: 220, shattered: false, label: "DEEP VOID AIRLOCK SEAL [220 HP]" },
      { id: "furnace_blast_door", x: 830, y: 3700, width: 180, height: 35, hp: 180, maxHp: 180, shattered: false, label: "SMELTING CORE BLAST DOOR [180 HP]" },
      { id: "grotto_boulder", x: 5650, y: 2035, width: 40, height: 140, hp: 140, maxHp: 140, shattered: false, label: "CRYSTAL GROTTO ROCKSLIDE [140 HP]" },
      { id: "citadel_keep_gate", x: 4450, y: 3670, width: 45, height: 220, hp: 200, maxHp: 200, shattered: false, label: "CITADEL PORTCULLIS GATE [200 HP]" }
    ],

    hazards: [
      { x: 1100, y: 2150, width: 500, height: 160, type: 'sludge', label: 'CHEMICAL SLUDGE PIT 01' },
      { x: 1800, y: 2280, width: 380, height: 140, type: 'sludge', label: 'CHEMICAL SLUDGE PIT 02' },
      { x: 4400, y: 900, width: 280, height: 180, type: 'sludge', label: 'TOXIC DISCHARGE RUNOFF' },
      { x: 460, y: 3420, width: 340, height: 160, type: 'sludge', label: 'MOLTEN ALLOY SLAG PIT' },
      { x: 1920, y: 3880, width: 210, height: 140, type: 'sludge', label: 'UNDERCITY SEWAGE SURGE' },
      { x: 5050, y: 2320, width: 360, height: 160, type: 'sludge', label: 'RADIOACTIVE CAVERN POOL' },
      { x: 4720, y: 4160, width: 380, height: 160, type: 'sludge', label: 'CITADEL COOLANT TRENCH' }
    ],

    chests: [
      // Original 8 Chests
      { id: "c1", x: 800, y: 650, width: 36, height: 28, type: "supply", label: "HIGHWAY SUPPLY CRATE", opened: false },
      { id: "c2", x: 1675, y: 1950, width: 38, height: 30, type: "biohazard", label: "SILO 07 HAZMAT CACHE", opened: false },
      { id: "c3", x: 5500, y: 700, width: 40, height: 32, type: "vault", label: "OBSOLETE CAVE VAULT", relicReward: "relic_peak_controller", skinReward: "cave_stalker", opened: false },
      { id: "c4", x: 3220, y: 3950, width: 44, height: 34, type: "master_holding", label: "GOLDEN MASTER VAULT", skinReward: "static_nightmare", opened: false },
      { id: "c5", x: 2380, y: 1320, width: 40, height: 32, type: "vault", label: "MARTIAN UNIVERSITY ARCHIVE VAULT", relicReward: "relic_tape_saturator", skinReward: "sound_designer", opened: false },
      { id: "c6", x: 4220, y: 2450, width: 40, height: 32, type: "vault", label: "SECTOR 777 VIP STASH", relicReward: "relic_gross_beat", skinReward: "jackpot_777", opened: false },
      { id: "c7", x: 3920, y: 4180, width: 38, height: 30, type: "biohazard", label: "WASHROOM AMBER VIAL CACHE", opened: false },
      { id: "c8", x: 920, y: 1420, width: 36, height: 28, type: "supply", label: "OVERPASS DROP CRATE", opened: false },

      // New Dense Wasteland Chests (Dungeons, Caves, Castles & Infrastructure Nodes)
      { id: "c9", x: 1780, y: 360, width: 38, height: 30, type: "biohazard", label: "RUST SANCTUARY MED-STASH", opened: false },
      { id: "c10", x: 2380, y: 360, width: 36, height: 28, type: "supply", label: "SANCTUARY QUARTERMASTER CRATE", opened: false },
      { id: "c11", x: 3330, y: 1320, width: 44, height: 34, type: "master_holding", label: "DEEP VOID MAINFRAME VAULT", relicReward: "relic_vampire_limiter", skinReward: "zero_frame_phantom", opened: false },
      { id: "c12", x: 3520, y: 1720, width: 36, height: 28, type: "supply", label: "AIRLOCK TELEMETRY CRATE", opened: false },
      { id: "c13", x: 520, y: 4160, width: 40, height: 32, type: "vault", label: "THE FURNACE ALLOY VAULT", skinReward: "carbon_enforcer", opened: false },
      { id: "c14", x: 1450, y: 3300, width: 38, height: 30, type: "biohazard", label: "FOUNDRY COOLANT CACHE", opened: false },
      { id: "c15", x: 1420, y: 4160, width: 36, height: 28, type: "supply", label: "SMELTING CORE MUNITIONS", opened: false },
      { id: "c16", x: 1960, y: 4280, width: 40, height: 32, type: "vault", label: "UNDERCITY DRAIN CONTRABAND VAULT", relicReward: "relic_phase_blade", skinReward: "drainage_hermit", opened: false },
      { id: "c17", x: 2460, y: 3600, width: 36, height: 28, type: "supply", label: "TRANSIT PLATFORM CRATE", opened: false },
      { id: "c18", x: 5820, y: 1720, width: 40, height: 32, type: "vault", label: "CRYSTAL GROTTO ANCIENT VAULT", skinReward: "obsidian_scout", opened: false },
      { id: "c19", x: 5340, y: 1980, width: 38, height: 30, type: "biohazard", label: "ECHO CAVERN SPORE CACHE", opened: false },
      { id: "c20", x: 5880, y: 3780, width: 44, height: 34, type: "master_holding", label: "APEX CITADEL SOVEREIGN VAULT", skinReward: "omega_enforcer", opened: false },
      { id: "c21", x: 4680, y: 3320, width: 38, height: 30, type: "biohazard", label: "CITADEL GARRISON MED-CACHE", opened: false },
      { id: "c22", x: 5620, y: 4320, width: 36, height: 28, type: "supply", label: "BROADCAST SPIRE BATTERY CRATE", opened: false }
    ],

    zones: [
      { id: 'portal_retrocade_back', x: 650, y: 1020, width: 80, height: 80, label: 'WARP: RETROCADE NIRVANA', action: () => { if (window.State) State.switchDimension('retrocade', 1200, 750); } },
      { id: 'getaway_van_log', x: 460, y: 1080, width: 135, height: 85, label: 'BLACK VAN // FAST TRAVEL & TRANSIT LOG', action: () => {
        if (typeof openFastTravelModal === 'function') {
          openFastTravelModal();
        } else {
          const m = document.getElementById('npcModal');
          if (m) m.classList.remove('hidden');
        }
      }},
      { id: 'washroom_mirror', x: 3880, y: 3940, width: 90, height: 60, label: 'LOOK INTO CRACKED WASHROOM MIRROR', action: () => {
        if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
        if (window.State) State.unlockSkin('old_self');
        Dimensions.openNpcDialog(
          'THE MIRROR REVEAL // SCENE 04',
          'INDUSTRIAL RESTROOM (TUBE LIGHT)',
          '🪞',
          '[PRESSURIZED AIR HISS] You unlatch the side seals and lift the matte-black helmet in front of the cracked glass. The captor holding the old era hostage was never an outsider—it is you, stripped of color, ushering in the dark new era.'
        );
      }},
      { id: 'bonfire_safe_zone', x: 2270, y: 2870, width: 60, height: 60, label: "CONNER CADE'S BONFIRE SAFE ZONE", action: () => {
        Dimensions.openNpcDialog(
          "CONNER CADE'S CREATIVE BONFIRE",
          'NEUTRAL CREATIVE REFUGE',
          '🔥',
          "Warm orange light flickers against the wet asphalt. Enemies cannot aggro inside this perimeter. Creatives from Milwaukee's underground gather here to share unreleased mixes and plan the next visual drops."
        );
      }},
      { id: 'rust_sanctuary_clinic', x: 2010, y: 420, width: 160, height: 110, label: 'RUST SANCTUARY BIO-CLINIC [FULL HEAL]', action: () => {
        if (window.Entities && Entities.player) {
          Entities.player.hp = Entities.player.maxHp;
          if (typeof Entities.updatePlayerHealthUI === 'function') Entities.updatePlayerHealthUI();
        }
        if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
        if (window.State) State.showToast("RUST SANCTUARY BIO-POD: HP FULLY RESTORED! 💚");
      }},
      { id: 'deep_void_terminal', x: 3120, y: 1320, width: 130, height: 80, label: 'ACCESS DEEP VOID MAINFRAME', action: () => {
        Dimensions.openNpcDialog(
          'DEEP VOID DATA VAULT // NODE 05',
          'SUBMERGED AIR-GAPPED MAINFRAME',
          '🖥️',
          'ENCRYPTED TELEMETRY VERIFIED: All 6 Wasteland World Bosses (Blade-Zero, Chem-Enforcer, Drone Queen, Vulcan-808, Sub-Zero, and Archon Vex) are broadcasting live coordinates to your tactical radar.'
        );
      }},
      { id: 'trunk_drop', x: 1700, y: 1850, width: 140, height: 70, label: 'BURNED-OUT TRUNK DROP', action: () => { if (window.State && typeof State.closeModals === 'function') State.closeModals(); const m = document.getElementById('merchModal'); if (m) m.classList.remove('hidden'); } },
      { id: 'cassette_drop', x: 4900, y: 650, width: 140, height: 70, label: 'CASSETTE AIR-DROP CLAIM', action: () => { if (window.State && typeof State.closeModals === 'function') State.closeModals(); const m = document.getElementById('cassetteClaimModal'); if (m) m.classList.remove('hidden'); } },
      { id: 'gated_rift', x: 3120, y: 150, width: 180, height: 100, label: 'NEURAL EXTRACTION GATE [100 TAPES]', action: () => {
        if (window.State && typeof State.closeModals === 'function') State.closeModals();
        if (window.State) State.updateHud();
        const m = document.getElementById('gatedModal');
        if (m) m.classList.remove('hidden');
      }}
    ]
  },

  // =========================================================================
  // 4. THE END NIRVANA (5400 x 4000 px Euphoric Heaven)
  // =========================================================================
  horizon: {
    id: 'horizon',
    combatEnabled: true,
    backdropColor: '#581c87',
    weatherType: 'sky_particles',
    initialAmbientEnemies: 18,
    maxAmbientEnemies: 38,
    safeZones: [
      { shape: 'rect', x: 2360, y: 3420, width: 680, height: 460 }
    ],
    obstacles: [
      { x: 0, y: 0, width: 5400, height: 45, label: "END NIRVANA SKY BOUNDARY (N)" },
      { x: 0, y: 3955, width: 5400, height: 45, label: "END NIRVANA SKY BOUNDARY (S)" },
      { x: 0, y: 0, width: 45, height: 4000, label: "END NIRVANA SKY BOUNDARY (W)" },
      { x: 5355, y: 0, width: 45, height: 4000, label: "END NIRVANA SKY BOUNDARY (E)" },

      // South Gateway Marble Corner Pillars (Open Sanctuary Plaza: X 2360..3040, Y 3420..3880)
      { x: 2360, y: 3420, width: 50, height: 50, label: "SANCTUARY PILLAR NW" },
      { x: 2990, y: 3420, width: 50, height: 50, label: "SANCTUARY PILLAR NE" },

      // Stronghold 1: SERAPHIM CATHEDRAL (West-South: X 340..1580, Y 2150..3250 | 200-220px Gates)
      { x: 340, y: 2150, width: 480, height: 35, label: "CATHEDRAL NORTH WALL (W)" },
      { x: 1020, y: 2150, width: 560, height: 35, label: "CATHEDRAL NORTH WALL (E)" },
      { x: 340, y: 3215, width: 480, height: 35, label: "CATHEDRAL SOUTH WALL (W)" },
      { x: 1020, y: 3215, width: 560, height: 35, label: "CATHEDRAL SOUTH WALL (E)" },
      { x: 340, y: 2150, width: 35, height: 1100, label: "CATHEDRAL WEST WALL" },
      { x: 1545, y: 2150, width: 35, height: 430, label: "CATHEDRAL EAST GATE (N)" },
      { x: 1545, y: 2800, width: 35, height: 450, label: "CATHEDRAL EAST GATE (S)" },
      { x: 660, y: 2520, width: 60, height: 240, label: "SERAPHIM ARCH PILLAR W" },
      { x: 1180, y: 2520, width: 60, height: 240, label: "SERAPHIM ARCH PILLAR E" },

      // Stronghold 2: CHORUS CONSERVATORY (West-North: X 340..1580, Y 420..1520 | 200-220px Gates)
      { x: 340, y: 420, width: 1240, height: 35, label: "CONSERVATORY NORTH CREST" },
      { x: 340, y: 1485, width: 480, height: 35, label: "CONSERVATORY SOUTH GATE (W)" },
      { x: 1020, y: 1485, width: 560, height: 35, label: "CONSERVATORY SOUTH GATE (E)" },
      { x: 340, y: 420, width: 35, height: 1100, label: "CONSERVATORY WEST WALL" },
      { x: 1545, y: 420, width: 35, height: 430, label: "CONSERVATORY EAST GATE (N)" },
      { x: 1545, y: 1070, width: 35, height: 450, label: "CONSERVATORY EAST GATE (S)" },
      { x: 680, y: 800, width: 70, height: 220, label: "HARMONIC HARP MONOLITH" },

      // Stronghold 3: EUPHORIA CITADEL OF LIGHT (East-South: X 3820..5060, Y 2150..3250)
      { x: 3820, y: 2150, width: 560, height: 35, label: "EUPHORIA CITADEL NORTH (W)" },
      { x: 4580, y: 2150, width: 480, height: 35, label: "EUPHORIA CITADEL NORTH (E)" },
      { x: 3820, y: 3215, width: 560, height: 35, label: "EUPHORIA CITADEL SOUTH (W)" },
      { x: 4580, y: 3215, width: 480, height: 35, label: "EUPHORIA CITADEL SOUTH (E)" },
      { x: 3820, y: 2150, width: 35, height: 430, label: "CITADEL WEST GATE (N)" },
      { x: 3820, y: 2800, width: 35, height: 450, label: "CITADEL WEST GATE (S)" },
      { x: 5025, y: 2150, width: 35, height: 1100, label: "CITADEL EAST BASTION WALL" },
      { x: 4160, y: 2520, width: 60, height: 240, label: "HALO PILLAR WEST" },
      { x: 4680, y: 2520, width: 60, height: 240, label: "HALO PILLAR EAST" },

      // Stronghold 4: STELLAR ARCHIVE BASTION (East-North: X 3820..5060, Y 420..1520)
      { x: 3820, y: 420, width: 1240, height: 35, label: "ARCHIVE BASTION NORTH" },
      { x: 3820, y: 1485, width: 560, height: 35, label: "ARCHIVE SOUTH GATE (W)" },
      { x: 4580, y: 1485, width: 480, height: 35, label: "ARCHIVE SOUTH GATE (E)" },
      { x: 3820, y: 420, width: 35, height: 430, label: "ARCHIVE WEST GATE (N)" },
      { x: 3820, y: 1070, width: 35, height: 450, label: "ARCHIVE WEST GATE (S)" },
      { x: 5025, y: 420, width: 35, height: 1100, label: "ARCHIVE EAST WALL" },
      { x: 4650, y: 800, width: 70, height: 220, label: "CELESTIAL TAPE MONOLITH" },

      // Central Prismatic Ascension Bridge Pylons (Y: 1650..3150)
      { x: 2330, y: 2050, width: 65, height: 240, label: "ASCENSION PYLON NW" },
      { x: 3005, y: 2050, width: 65, height: 240, label: "ASCENSION PYLON NE" },
      { x: 2330, y: 2650, width: 65, height: 240, label: "ASCENSION PYLON SW" },
      { x: 3005, y: 2650, width: 65, height: 240, label: "ASCENSION PYLON SE" },

      // Stronghold 5: THRONE OF ETERNITY // CREATOR'S SANCTUM (North Center: X 1850..3550, Y 220..1360)
      { x: 1850, y: 220, width: 1700, height: 40, label: "THRONE OF ETERNITY NORTH CREST" },
      { x: 1850, y: 220, width: 40, height: 460, label: "THRONE WEST RAMPART (N)" },
      { x: 1850, y: 880, width: 40, height: 480, label: "THRONE WEST RAMPART (S)" },
      { x: 3510, y: 220, width: 40, height: 460, label: "THRONE EAST RAMPART (N)" },
      { x: 3510, y: 880, width: 40, height: 480, label: "THRONE EAST RAMPART (S)" },
      { x: 1850, y: 1320, width: 680, height: 40, label: "THRONE GRAND GATE (W)" },
      { x: 2870, y: 1320, width: 680, height: 40, label: "THRONE GRAND GATE (E)" }
    ],

    doorways: [],
    destructibleDoors: [],
    hazards: [],
    chests: [
      { id: "hc1", x: 2680, y: 290, width: 44, height: 34, type: "master_holding", label: "CREATOR'S THRONE SOVEREIGN VAULT", relicReward: "relic_master_bus_halo", skinReward: "the_creator", opened: false },
      { id: "hc2", x: 460, y: 620, width: 40, height: 32, type: "vault", label: "CONSERVATORY HARMONIC VAULT", relicReward: "relic_arpeggiator", skinReward: "grandmaster_producer", opened: false },
      { id: "hc3", x: 4920, y: 620, width: 40, height: 32, type: "vault", label: "STELLAR ARCHIVE MASTER VAULT", relicReward: "relic_master_bus_halo", skinReward: "lowlife_legend", opened: false },
      { id: "hc4", x: 460, y: 2320, width: 40, height: 32, type: "vault", label: "SERAPHIM CATHEDRAL RELIC CHEST", relicReward: "relic_vampire_limiter", skinReward: "casshern_android", opened: false },
      { id: "hc5", x: 1380, y: 3060, width: 38, height: 30, type: "biohazard", label: "SERAPHIM AMBER ELIXIR CACHE", opened: false },
      { id: "hc6", x: 4920, y: 2320, width: 40, height: 32, type: "vault", label: "EUPHORIA CITADEL BLADE VAULT", relicReward: "relic_phase_blade", skinReward: "horizon_celestial", opened: false },
      { id: "hc7", x: 4000, y: 3060, width: 38, height: 30, type: "supply", label: "CITADEL EUPHORIA SUPPLY CRATE", opened: false },
      { id: "hc8", x: 2020, y: 340, width: 44, height: 34, type: "master_holding", label: "SANCTUM LEFT CHERUB VAULT", skinReward: "sound_designer", opened: false },
      { id: "hc9", x: 3380, y: 340, width: 38, height: 30, type: "biohazard", label: "SANCTUM RIGHT VIAL CACHE", opened: false },
      { id: "hc10", x: 2440, y: 2380, width: 36, height: 28, type: "supply", label: "ASCENSION BRIDGE DROP CRATE", opened: false },
      { id: "hc11", x: 1420, y: 1840, width: 38, height: 30, type: "biohazard", label: "WEST CLOUD TERRACE CACHE", opened: false },
      { id: "hc12", x: 3940, y: 1840, width: 36, height: 28, type: "supply", label: "EAST CLOUD TERRACE CRATE", opened: false }
    ],

    zones: [
      { id: 'portal_wasteland_return', x: 2930, y: 3760, width: 80, height: 80, label: 'WARP: ASHEN WASTELAND', action: () => { if (window.State) State.switchDimension('wasteland', 3170, 280); } },
      { id: 'portal_underground_return', x: 2390, y: 3760, width: 80, height: 80, label: 'WARP: UNDERGROUND HUB', action: () => { if (window.State) State.switchDimension('underground', 350, 750); } },
      { id: 'zero_g_console', x: 2610, y: 3530, width: 180, height: 90, label: 'EUPHORIC FOUNTAIN SHRINE [HEAL + OVERDRIVE]', action: () => {
        if (window.Entities && Entities.player) {
          Entities.player.hp = Entities.player.maxHp;
          if (typeof Entities.updatePlayerHealthUI === 'function') Entities.updatePlayerHealthUI();
        }
        if (window.State && State.userProfile) {
          State.userProfile.djOverdriveTimer = 10800;
          State.userProfile.hyperchargeTimer = 600;
          State.save();
          State.showToast("EUPHORIC FOUNTAIN BLESSING: FULL HP + HYPERCHARGE + 3M OVERDRIVE! ✨👑");
        }
        if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
      }},
      { id: 'cathedral_lore_shrine', x: 860, y: 2240, width: 120, height: 70, label: 'READ SERAPHIM CHOIR TABLET', action: () => {
        Dimensions.openNpcDialog(
          'SERAPHIM CATHEDRAL ARCHIVE',
          'WESTERN SANCTUARY // 432 HZ',
          '🪽',
          'INSPIRATION LOG: Within Seraphim Cathedral, every distorted club 808 sheds its static—revealing pure lush harmonic chords built to float above the chaos.'
        );
      }},
      { id: 'bastion_lore_shrine', x: 4380, y: 2240, width: 120, height: 70, label: 'READ EUPHORIA CITADEL MONOLITH', action: () => {
        Dimensions.openNpcDialog(
          'EUPHORIA CITADEL SCRIPTURE',
          'EASTERN HEAVEN KEEP',
          '🌸',
          'PROPHECY OF THE END NIRVANA: Conquer the 4 Wing Guardians across the pink skies before ascending the Prismatic Bridge to challenge CREATOR through all 3 phases.'
        );
      }}
    ]
  }
};

window.WorldAreas = WorldAreas;
