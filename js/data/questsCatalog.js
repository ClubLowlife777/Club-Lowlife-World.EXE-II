/**
 * CLUB LOWLIFE // 60-QUESTLINE DECLARATIVE CATALOG
 * File: js/data/questsCatalog.js
 * Consumed by QuestSystem (js/world/quests.js).
 */

const QuestsCatalog = [
  // --- UNDERGROUND NIGHT SHIFT (Q01 - Q18) ---
  {
    id: 'q01_daw_first_beat', npcId: 'u_eng', dim: 'underground',
    title: 'FIRST MASTERING SESSION',
    desc: 'Open Lowlife Studio and save a custom beat locally.',
    type: 'activity', eventKey: 'daw_save', target: 1,
    rewardXp: 120, rewardTokens: 25, rewardTapes: 1,
    hint: 'Tap 🎹 DAW in the top bar or use the studio workstation.'
  },
  {
    id: 'q02_daw_wav_bounce', npcId: 'u_eng', dim: 'underground',
    title: 'BOUNCE THE STEM',
    desc: 'Export a real .WAV audio file from Lowlife Studio.',
    type: 'activity', eventKey: 'daw_export', target: 1,
    rewardXp: 160, rewardTokens: 35, rewardTapes: 2,
    hint: 'Click ⬇️ WAV inside Lowlife Studio.'
  },
  {
    id: 'q03_daw_share_link', npcId: 'u_eng', dim: 'underground',
    title: 'SEND THE DEMO',
    desc: 'Generate a shareable Beat Link from Lowlife Studio.',
    type: 'activity', eventKey: 'daw_share', target: 1,
    rewardXp: 130, rewardTokens: 30, rewardTapes: 1,
    hint: 'Click 🔗 inside Lowlife Studio.'
  },
  {
    id: 'q04_secret_tr808_chip', npcId: 'u_eng', dim: 'underground',
    title: 'GOLD TR-808 CHIP',
    desc: 'A hidden analog TR-808 oscillator chip materialized in the Generator Annex. Recover it!',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_tr808_chip', name: 'GOLD TR-808 CHIP', dim: 'underground', x: 2120, y: 640, color: '#facc15', icon: '🎛️' },
    rewardXp: 140, rewardTokens: 30, rewardTapes: 1
  },
  {
    id: 'q05_secret_gold_needle', npcId: 'u_eng', dim: 'underground',
    title: 'LATHE CUTTING STYLUS',
    desc: 'Find the hidden diamond lathe stylus in the southwest Underground corner.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_lathe_stylus', name: 'LATHE STYLUS', dim: 'underground', x: 180, y: 1020, color: '#00f0ff', icon: '💎' },
    rewardXp: 135, rewardTokens: 25, rewardTapes: 1
  },
  {
    id: 'q06_secret_chrome_wrench', npcId: 'u_mech', dim: 'underground',
    title: 'CHROME TORQUE WRENCH',
    desc: 'Locate the missing Chrome Torque Wrench dropped near the Arcade South entrance.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_chrome_wrench', name: 'CHROME WRENCH', dim: 'underground', x: 1710, y: 540, color: '#4ade80', icon: '🔧' },
    rewardXp: 120, rewardTokens: 25, rewardTapes: 1
  },
  {
    id: 'q07_secret_nitromodule', npcId: 'u_mech', dim: 'underground',
    title: 'VAN NITRO MODULE',
    desc: 'Recover the secret Black Van Nitro Module hidden behind the Generator Divider.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_nitro_mod', name: 'NITRO MODULE', dim: 'underground', x: 1540, y: 1040, color: '#f97316', icon: '⚡' },
    rewardXp: 145, rewardTokens: 30, rewardTapes: 1
  },
  {
    id: 'q08_arcade_galaga_run', npcId: 'u_tech', dim: 'underground',
    title: 'RAIDEN III CALIBRATION',
    desc: 'Score at least 1,200 PTS in a single run of Lowlife Galaga.',
    type: 'activity', eventKey: 'galaga_score_1200', target: 1,
    rewardXp: 180, rewardTokens: 40, rewardTapes: 2,
    hint: 'Play Lowlife Galaga in the Neo-Arcade Concourse.'
  },
  {
    id: 'q09_secret_crt_cathode', npcId: 'u_tech', dim: 'underground',
    title: 'CRT CATHODE CORE',
    desc: 'A rare CRT Cathode Core just spawned near the Rift Sentry. Bring it back!',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_crt_core', name: 'CRT CATHODE CORE', dim: 'underground', x: 2040, y: 1020, color: '#c084fc', icon: '📺' },
    rewardXp: 140, rewardTokens: 30, rewardTapes: 1
  },
  {
    id: 'q10_secret_neon_fuse', npcId: 'u_tech', dim: 'underground',
    title: 'NEO-GEO FUSE ARRAY',
    desc: 'Grab the hidden Neo-Geo Fuse Array inside the Tuning Bay corner.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_neogeo_fuse', name: 'NEO-GEO FUSE', dim: 'underground', x: 95, y: 95, color: '#38bdf8', icon: '🔌' },
    rewardXp: 130, rewardTokens: 25, rewardTapes: 1
  },
  {
    id: 'q11_enemy_tunnel_rat', npcId: 'u_drifter1', dim: 'underground',
    title: 'TUNNEL WIRE-TAPPER',
    desc: 'A Syndicate Wire-Tapper just breached the Wasteland North Highway! Hunt it down.',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_wiretapper', name: 'SYNDICATE WIRE-TAPPER', dim: 'wasteland', x: 920, y: 740, hp: 160, speed: 3.1, tier: 'mid', coat: '#334155', visor: '#00f0ff', pants: '#0f172a', count: 1 },
    rewardXp: 210, rewardTokens: 45, rewardTapes: 2
  },
  {
    id: 'q12_secret_cipher_key', npcId: 'u_drifter1', dim: 'underground',
    title: 'UNDERGROUND CIPHER KEY',
    desc: 'Retrieve the Syndicate Cipher Key now glowing in the Wasteland NW ruins.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_ug_cipher', name: 'CIPHER KEY', dim: 'wasteland', x: 480, y: 520, color: '#ec4899', icon: '🗝️' },
    rewardXp: 180, rewardTokens: 35, rewardTapes: 2
  },
  {
    id: 'q13_enemy_courier_ambush', npcId: 'u_drifter2', dim: 'underground',
    title: 'INTERCEPT THE HIJACKER',
    desc: 'Two Cassette Hijackers just spawned near Silo 07 in the Wasteland. Eliminate them!',
    type: 'spawn_enemy', target: 2,
    enemyTemplate: { id: 'qfoe_hijacker', name: 'CASSETTE HIJACKER', dim: 'wasteland', x: 1420, y: 1520, hp: 130, speed: 3.2, tier: 'regular', coat: '#7c2d12', visor: '#facc15', pants: '#431407', count: 2 },
    rewardXp: 220, rewardTokens: 45, rewardTapes: 2
  },
  {
    id: 'q14_secret_lost_parcel', npcId: 'u_drifter2', dim: 'underground',
    title: 'LOST CASSETTE PARCEL',
    desc: 'Collect the dropped Cassette Parcel in the Wasteland central badlands.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_lost_parcel', name: 'CASSETTE PARCEL', dim: 'wasteland', x: 2680, y: 1320, color: '#a855f7', icon: '📦' },
    rewardXp: 175, rewardTokens: 35, rewardTapes: 2
  },
  {
    id: 'q15_enemy_rift_prowler', npcId: 'u_sentry', dim: 'underground',
    title: 'RIFT PROWLER PURGE',
    desc: 'A Rift Prowler slipped into the Wasteland entry sector. Neutralize it!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_rift_prowler', name: 'RIFT PROWLER', dim: 'wasteland', x: 850, y: 1180, hp: 185, speed: 3.3, tier: 'mid', coat: '#991b1b', visor: '#ff003c', pants: '#450a0a', count: 1 },
    rewardXp: 220, rewardTokens: 50, rewardTapes: 2
  },
  {
    id: 'q16_visit_retrocade', npcId: 'u_sentry', dim: 'underground',
    title: 'CROSS THE NEON RIFT',
    desc: 'Warp into Retrocade Nirvana to establish signal contact.',
    type: 'activity', eventKey: 'visit_retrocade', target: 1,
    rewardXp: 100, rewardTokens: 20, rewardTapes: 1,
    hint: 'Use the Retrocade Warp portal at the SE corner of the Underground.'
  },
  {
    id: 'q17_visit_wasteland', npcId: 'u_sentry', dim: 'underground',
    title: 'INTO THE ASHES',
    desc: 'Deploy into The Ashen Wasteland.',
    type: 'activity', eventKey: 'visit_wasteland', target: 1,
    rewardXp: 130, rewardTokens: 25, rewardTapes: 1
  },
  {
    id: 'q18_secret_sentry_seal', npcId: 'u_sentry', dim: 'underground',
    title: 'SENTRY SIGNAL SEAL',
    desc: 'Recover the hidden Sentry Signal Seal near the Wasteland portal.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_sentry_seal', name: 'SENTRY SEAL', dim: 'underground', x: 2220, y: 1060, color: '#f43f5e', icon: '🛡️' },
    rewardXp: 125, rewardTokens: 25, rewardTapes: 1
  },

  // --- RETROCADE NIRVANA (Q19 - Q30) ---
  {
    id: 'q19_dj_slowed_mix', npcId: 'r_dj', dim: 'retrocade',
    title: 'SLOWED + SUB ALCHEMY',
    desc: 'Step onto DJ Lowlife’s Stem Deck and shift the tempo or pitch.',
    type: 'activity', eventKey: 'dj_mix', target: 1,
    rewardXp: 130, rewardTokens: 30, rewardTapes: 1,
    hint: 'Walk up to DJ Lowlife’s booth and open the Live Stem Deck.'
  },
  {
    id: 'q20_dj_fx_drop', npcId: 'r_dj', dim: 'retrocade',
    title: 'DROP THE 808 HORN',
    desc: 'Trigger 3 live DJ FX pads (Airhorn, 808 Drop, Laser, Spinback) on the Stem Deck.',
    type: 'activity', eventKey: 'dj_fx', target: 3,
    rewardXp: 150, rewardTokens: 35, rewardTapes: 1
  },
  {
    id: 'q21_rhythm_debut', npcId: 'r_dj', dim: 'retrocade',
    title: 'OWN THE DANCE FLOOR',
    desc: 'Finish a round on the Retrocade 4-Lane Rhythm Floor with 1,000+ PTS.',
    type: 'activity', eventKey: 'rhythm_1000', target: 1,
    rewardXp: 180, rewardTokens: 45, rewardTapes: 2,
    hint: 'Step onto the center Dance Floor in Retrocade!'
  },
  {
    id: 'q22_rhythm_combo', npcId: 'r_dj', dim: 'retrocade',
    title: 'NO-MISS GROOVE',
    desc: 'Reach a 15x Combo in a single Retrocade Rhythm Floor run.',
    type: 'activity', eventKey: 'rhythm_combo_15', target: 1,
    rewardXp: 210, rewardTokens: 50, rewardTapes: 2
  },
  {
    id: 'q23_secret_vip_wristband', npcId: 'r_bartender', dim: 'retrocade',
    title: 'PLATINUM VIP PASS',
    desc: 'Find the Platinum VIP Pass hidden in the Retrocade Lounge.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_vip_pass', name: 'PLATINUM VIP PASS', dim: 'retrocade', x: 110, y: 1020, color: '#2dd4bf', icon: '🎫' },
    rewardXp: 130, rewardTokens: 30, rewardTapes: 1
  },
  {
    id: 'q24_secret_neon_shaker', npcId: 'r_bartender', dim: 'retrocade',
    title: 'SYNTH COCKTAIL SHAKER',
    desc: 'Retrieve the Synth Shaker that spawned behind the Casino partition.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_synth_shaker', name: 'SYNTH SHAKER', dim: 'retrocade', x: 1840, y: 1040, color: '#ec4899', icon: '🍸' },
    rewardXp: 140, rewardTokens: 30, rewardTapes: 1
  },
  {
    id: 'q25_curator_switch', npcId: 'r_curator', dim: 'retrocade',
    title: 'CATALOG ARCHIVIST',
    desc: 'Switch tracks 3 times in the top Broadcast Music Player.',
    type: 'activity', eventKey: 'music_switch', target: 3,
    rewardXp: 120, rewardTokens: 25, rewardTapes: 1
  },
  {
    id: 'q26_secret_master_tape', npcId: 'r_curator', dim: 'retrocade',
    title: 'UNRELEASED DUBPLATE',
    desc: 'Collect the Unreleased Dubplate hidden in the Retrocade NE corner.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_dubplate', name: 'RARE DUBPLATE', dim: 'retrocade', x: 2240, y: 1050, color: '#f97316', icon: '💿' },
    rewardXp: 145, rewardTokens: 35, rewardTapes: 2
  },
  {
    id: 'q27_croupier_spins', npcId: 'r_croupier', dim: 'retrocade',
    title: 'HIGH ROLLER RITUAL',
    desc: 'Spin the Retrocade Cyber Slots 3 times.',
    type: 'activity', eventKey: 'casino_spin', target: 3,
    rewardXp: 140, rewardTokens: 40, rewardTapes: 1
  },
  {
    id: 'q28_secret_loaded_die', npcId: 'r_croupier', dim: 'retrocade',
    title: 'QUANTUM LUCKY DIE',
    desc: 'Recover the Quantum Lucky Die hidden in the Retrocade SW alcove.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_lucky_die', name: 'QUANTUM DIE', dim: 'retrocade', x: 140, y: 110, color: '#facc15', icon: '🎲' },
    rewardXp: 140, rewardTokens: 45, rewardTapes: 1
  },
  {
    id: 'q29_dancer_crasher', npcId: 'd1', dim: 'retrocade',
    title: 'PARTY CRASHER',
    desc: 'A Cyber Crasher spawned outside the Wasteland Safe Zone! Clear him out.',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_crasher', name: 'CYBER CRASHER', dim: 'wasteland', x: 2740, y: 2680, hp: 190, speed: 3.4, tier: 'mid', coat: '#db2777', visor: '#00f0ff', pants: '#500724', count: 1 },
    rewardXp: 230, rewardTokens: 50, rewardTapes: 2
  },
  {
    id: 'q30_dancer_glowstick', npcId: 'd2', dim: 'retrocade',
    title: 'HYPER GLOW RELAY',
    desc: 'Grab the Hyper Glowstick now beaming near the DJ Booth flank.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_glowstick', name: 'HYPER GLOWSTICK', dim: 'retrocade', x: 860, y: 120, color: '#a855f7', icon: '✨' },
    rewardXp: 130, rewardTokens: 30, rewardTapes: 1
  },

  // --- THE ASHEN WASTELAND (Q31 - Q48) ---
  {
    id: 'q31_conner_ember_stalker', npcId: 'w_conner', dim: 'wasteland',
    title: 'ASHEN EMBER STALKERS',
    desc: 'Two Ember Stalkers materialized east of the Bonfire. Eliminate them!',
    type: 'spawn_enemy', target: 2,
    enemyTemplate: { id: 'qfoe_ember_stalker', name: 'EMBER STALKER', dim: 'wasteland', x: 2850, y: 2950, hp: 175, speed: 3.3, tier: 'regular', coat: '#9a3412', visor: '#fb923c', pants: '#431407', count: 2 },
    rewardXp: 250, rewardTokens: 50, rewardTapes: 2
  },
  {
    id: 'q32_conner_raw_reel', npcId: 'w_conner', dim: 'wasteland',
    title: 'BONFIRE DEMO REEL',
    desc: 'Recover the hidden Bonfire Demo Reel in the southern washroom ruins.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_bonfire_reel', name: 'BONFIRE DEMO REEL', dim: 'wasteland', x: 3860, y: 4180, color: '#fb923c', icon: '🎞️' },
    rewardXp: 210, rewardTokens: 45, rewardTapes: 2
  },
  {
    id: 'q33_conner_ember_hound', npcId: 'w_conner', dim: 'wasteland',
    title: 'SMELTING ASH HOUND',
    desc: 'An Ash Hound Elite spawned outside The Furnace gate. Slay it!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_ash_hound', name: 'SMELTING ASH HOUND', dim: 'wasteland', x: 1050, y: 3180, hp: 240, speed: 3.5, tier: 'mid', coat: '#dc2626', visor: '#fef08a', pants: '#450a0a', count: 1 },
    rewardXp: 270, rewardTokens: 55, rewardTapes: 2
  },
  {
    id: 'q34_director_drone_cam', npcId: 'w_visualist', dim: 'wasteland',
    title: 'STOLEN ANAMORPHIC LENS',
    desc: 'Find the Anamorphic Lens hidden near Substance Silo 07.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_anamorphic_lens', name: 'ANAMORPHIC LENS', dim: 'wasteland', x: 1750, y: 1850, color: '#38bdf8', icon: '📷' },
    rewardXp: 200, rewardTokens: 40, rewardTapes: 2
  },
  {
    id: 'q35_director_paparazzi', npcId: 'w_visualist', dim: 'wasteland',
    title: 'SYNDICATE CAMERA DRONE',
    desc: 'A Syndicate Spy Unit spawned near Martian University. Take it offline!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_spy_unit', name: 'SYNDICATE SPY UNIT', dim: 'wasteland', x: 2560, y: 1450, hp: 210, speed: 3.4, tier: 'mid', coat: '#0284c7', visor: '#00f0ff', pants: '#0c4a6e', count: 1 },
    rewardXp: 240, rewardTokens: 50, rewardTapes: 2
  },
  {
    id: 'q36_director_smoke_canister', npcId: 'w_visualist', dim: 'wasteland',
    title: 'RAIN SCENE GEL',
    desc: 'Collect the Neon Rain Gel hidden along the Highway Overpass.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_rain_gel', name: 'NEON RAIN GEL', dim: 'wasteland', x: 760, y: 1450, color: '#06b6d4', icon: '🎥' },
    rewardXp: 195, rewardTokens: 40, rewardTapes: 1
  },
  {
    id: 'q37_producer_sub_wraith', npcId: 'w_producer', dim: 'wasteland',
    title: 'SUB-BASS WRAITH',
    desc: 'A resonant Sub-Bass Wraith spawned in Echo Cavern. Silence it!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_sub_wraith', name: 'SUB-BASS WRAITH', dim: 'wasteland', x: 5150, y: 1950, hp: 250, speed: 3.4, tier: 'mid', coat: '#4c1d95', visor: '#a3e635', pants: '#2e1065', count: 1 },
    rewardXp: 275, rewardTokens: 55, rewardTapes: 2
  },
  {
    id: 'q38_producer_crystal_cap', npcId: 'w_producer', dim: 'wasteland',
    title: 'CRYSTAL CAPACITOR',
    desc: 'Recover the Crystal Capacitor shimmering inside the Echo Cavern grotto.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_crystal_cap', name: 'CRYSTAL CAPACITOR', dim: 'wasteland', x: 5720, y: 2050, color: '#a3e635', icon: '💠' },
    rewardXp: 220, rewardTokens: 45, rewardTapes: 2
  },
  {
    id: 'q39_producer_analog_ghost', npcId: 'w_producer', dim: 'wasteland',
    title: 'ANALOG SPECTERS',
    desc: 'Two Analog Specters spawned near the Refinery Annex. Purge both!',
    type: 'spawn_enemy', target: 2,
    enemyTemplate: { id: 'qfoe_analog_specter', name: 'ANALOG SPECTER', dim: 'wasteland', x: 2280, y: 2150, hp: 170, speed: 3.3, tier: 'regular', coat: '#15803d', visor: '#86efac', pants: '#052e16', count: 2 },
    rewardXp: 250, rewardTokens: 50, rewardTapes: 2
  },
  {
    id: 'q40_medic_bio_sample', npcId: 'w_medic', dim: 'wasteland',
    title: 'TOXIC SLUDGE CULTURE',
    desc: 'Collect the Bio-Sample that spawned near the Toxic Discharge Runoff.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_bio_sample', name: 'BIO-SLUDGE SAMPLE', dim: 'wasteland', x: 4320, y: 960, color: '#4ade80', icon: '🧪' },
    rewardXp: 210, rewardTokens: 45, rewardTapes: 2
  },
  {
    id: 'q41_medic_plague_bot', npcId: 'w_medic', dim: 'wasteland',
    title: 'QUARANTINE BREACHER',
    desc: 'A Bio-Hazard Breacher spawned outside the Rust Sanctuary. Neutralize it!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_bio_breacher', name: 'BIO-HAZARD BREACHER', dim: 'wasteland', x: 2780, y: 620, hp: 230, speed: 3.2, tier: 'mid', coat: '#0f766e', visor: '#4ade80', pants: '#042f2e', count: 1 },
    rewardXp: 260, rewardTokens: 55, rewardTapes: 2
  },
  {
    id: 'q42_medic_wasteland_sweep', npcId: 'w_medic', dim: 'wasteland',
    title: 'SANCTUARY PERIMETER',
    desc: 'Eliminate any 5 hostile units in The Ashen Wasteland.',
    type: 'activity', eventKey: 'wasteland_kill', target: 5,
    rewardXp: 220, rewardTokens: 45, rewardTapes: 2
  },
  {
    id: 'q43_qm_vault_key', npcId: 'w_quartermaster', dim: 'wasteland',
    title: 'DEEP VOID OVERRIDE',
    desc: 'Recover the Deep Void Override Key near the submerged vault entrance.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_void_override', name: 'VOID OVERRIDE KEY', dim: 'wasteland', x: 3180, y: 1920, color: '#facc15', icon: '🔑' },
    rewardXp: 225, rewardTokens: 50, rewardTapes: 2
  },
  {
    id: 'q44_qm_iron_juggernaut', npcId: 'w_quartermaster', dim: 'wasteland',
    title: 'CITADEL IRON WARDEN',
    desc: 'An Iron Warden spawned at the Apex Signal Citadel gates. Crush it!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_iron_warden', name: 'CITADEL IRON WARDEN', dim: 'wasteland', x: 4880, y: 3420, hp: 290, speed: 3.1, tier: 'mid', coat: '#78350f', visor: '#facc15', pants: '#292524', count: 1 },
    rewardXp: 300, rewardTokens: 65, rewardTapes: 3
  },
  {
    id: 'q45_qm_drain_lurker', npcId: 'w_quartermaster', dim: 'wasteland',
    title: 'UNDERCITY LURKERS',
    desc: 'Two Drain Lurkers spawned inside The Drain transit core. Wipe them out!',
    type: 'spawn_enemy', target: 2,
    enemyTemplate: { id: 'qfoe_drain_lurker', name: 'DRAIN LURKER', dim: 'wasteland', x: 2200, y: 3820, hp: 195, speed: 3.4, tier: 'regular', coat: '#1e293b', visor: '#38bdf8', pants: '#0f172a', count: 2 },
    rewardXp: 265, rewardTokens: 55, rewardTapes: 2
  },
  {
    id: 'q46_qm_canyon_predator', npcId: 'w_quartermaster', dim: 'wasteland',
    title: 'OBSIDIAN PREDATOR',
    desc: 'An Obsidian Predator spawned in the NE Canyon. Hunt it down!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_obsidian_pred', name: 'OBSIDIAN PREDATOR', dim: 'wasteland', x: 5150, y: 780, hp: 265, speed: 3.5, tier: 'mid', coat: '#312e81', visor: '#ec4899', pants: '#1e1b4b', count: 1 },
    rewardXp: 280, rewardTokens: 60, rewardTapes: 2
  },
  {
    id: 'q47_producer_ar_exec', npcId: 'w_producer', dim: 'wasteland',
    title: 'CORRUPTED A&R EXEC',
    desc: 'A Corrupted A&R Exec spawned near the Holding Chamber. Cancel his contract!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_corrupt_ar', name: 'CORRUPTED A&R EXEC', dim: 'wasteland', x: 3420, y: 4320, hp: 255, speed: 3.4, tier: 'mid', coat: '#be185d', visor: '#ffffff', pants: '#500724', count: 1 },
    rewardXp: 275, rewardTokens: 60, rewardTapes: 2
  },
  {
    id: 'q48_conner_galaga_wave', npcId: 'w_producer', dim: 'wasteland',
    title: 'ARCADE PRODUCER FLEX',
    desc: 'Score 2,500+ PTS in Lowlife Galaga to flex on the Syndicate.',
    type: 'activity', eventKey: 'galaga_score_2500', target: 1,
    rewardXp: 260, rewardTokens: 60, rewardTapes: 3
  },

  // --- THE END NIRVANA / HORIZON (Q49 - Q60) ---
  {
    id: 'q49_archivist_static_seraph', npcId: 'h_archivist', dim: 'horizon',
    title: 'STATIC SERAPH INTERCEPT',
    desc: 'A Rogue Static Seraph spawned on the Ascension Bridge. Purify it!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_static_seraph', name: 'ROGUE STATIC SERAPH', dim: 'horizon', x: 2680, y: 2450, hp: 320, speed: 3.5, tier: 'mid', coat: '#6d28d9', visor: '#00f0ff', pants: '#4c1d95', count: 1 },
    rewardXp: 340, rewardTokens: 70, rewardTapes: 3
  },
  {
    id: 'q50_archivist_astral_fork', npcId: 'h_archivist', dim: 'horizon',
    title: 'ASTRAL TUNING FORK',
    desc: 'Recover the Astral Tuning Fork now beaming inside Stellar Archive Bastion.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_astral_fork', name: 'ASTRAL TUNING FORK', dim: 'horizon', x: 4460, y: 980, color: '#00f0ff', icon: '🔱' },
    rewardXp: 280, rewardTokens: 60, rewardTapes: 2
  },
  {
    id: 'q51_archivist_void_harbinger', npcId: 'h_archivist', dim: 'horizon',
    title: 'VOID HARBINGER',
    desc: 'Two Void Harbingers spawned outside Euphoria Citadel. Vanquish them!',
    type: 'spawn_enemy', target: 2,
    enemyTemplate: { id: 'qfoe_void_harbinger', name: 'VOID HARBINGER', dim: 'horizon', x: 4380, y: 2680, hp: 240, speed: 3.4, tier: 'regular', coat: '#3b0764', visor: '#f472b6', pants: '#1e1b4b', count: 2 },
    rewardXp: 350, rewardTokens: 70, rewardTapes: 3
  },
  {
    id: 'q52_engineer_euphoric_prism', npcId: 'h_engineer', dim: 'horizon',
    title: 'EUPHORIC PRISM CORE',
    desc: 'Find the Euphoric Prism Core hidden in the Chorus Conservatory.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_euphoric_prism', name: 'EUPHORIC PRISM', dim: 'horizon', x: 960, y: 980, color: '#f472b6', icon: '💠' },
    rewardXp: 290, rewardTokens: 60, rewardTapes: 2
  },
  {
    id: 'q53_engineer_fountain_drone', npcId: 'h_engineer', dim: 'horizon',
    title: 'OVERDRIVE SIPHON',
    desc: 'An Overdrive Siphon spawned east of the Safe Zone. Destroy it!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_overdrive_siphon', name: 'OVERDRIVE SIPHON', dim: 'horizon', x: 3360, y: 3180, hp: 310, speed: 3.5, tier: 'mid', coat: '#be185d', visor: '#facc15', pants: '#701a75', count: 1 },
    rewardXp: 330, rewardTokens: 65, rewardTapes: 3
  },
  {
    id: 'q54_engineer_daw_master', npcId: 'h_engineer', dim: 'horizon',
    title: 'NIRVANA SOUND DESIGN',
    desc: 'Save or export a beat in Lowlife Studio while ascended.',
    type: 'activity', eventKey: 'daw_save', target: 1,
    rewardXp: 250, rewardTokens: 55, rewardTapes: 2
  },
  {
    id: 'q55_chorister_seraph_hymn', npcId: 'h_chorister', dim: 'horizon',
    title: 'CELESTIAL HYMN SHEET',
    desc: 'Collect the Celestial Hymn Sheet inside Seraphim Cathedral.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_hymn_sheet', name: 'CELESTIAL HYMN', dim: 'horizon', x: 860, y: 2680, color: '#facc15', icon: '🎼' },
    rewardXp: 280, rewardTokens: 60, rewardTapes: 2
  },
  {
    id: 'q56_chorister_dissonant_choir', npcId: 'h_chorister', dim: 'horizon',
    title: 'DISSONANT CANTOR',
    desc: 'A Dissonant Cantor spawned north of Seraphim Cathedral. Silence its screech!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_dissonant_cantor', name: 'DISSONANT CANTOR', dim: 'horizon', x: 1020, y: 1850, hp: 300, speed: 3.4, tier: 'mid', coat: '#7e22ce', visor: '#00f0ff', pants: '#3b0764', count: 1 },
    rewardXp: 325, rewardTokens: 65, rewardTapes: 3
  },
  {
    id: 'q57_chorister_rhythm_master', npcId: 'h_chorister', dim: 'horizon',
    title: 'HEAVENLY RHYTHM',
    desc: 'Score 2,000+ PTS on the Retrocade Rhythm Floor.',
    type: 'activity', eventKey: 'rhythm_2000', target: 1,
    rewardXp: 320, rewardTokens: 70, rewardTapes: 3
  },
  {
    id: 'q58_valkyrie_throne_guard', npcId: 'h_heaven_knight', dim: 'horizon',
    title: 'THRONE ECLIPSE KNIGHT',
    desc: 'An Eclipse Knight materialized on the Throne Courtyard flank. Defeat it!',
    type: 'spawn_enemy', target: 1,
    enemyTemplate: { id: 'qfoe_eclipse_knight', name: 'ECLIPSE KNIGHT', dim: 'horizon', x: 2280, y: 1020, hp: 360, speed: 3.6, tier: 'mid', coat: '#f8fafc', visor: '#ff003c', pants: '#312e81', count: 1 },
    rewardXp: 380, rewardTokens: 80, rewardTapes: 3
  },
  {
    id: 'q59_valkyrie_crown_shard', npcId: 'h_heaven_knight', dim: 'horizon',
    title: 'ETERNITY CROWN SHARD',
    desc: 'Recover the Eternity Crown Shard hidden on the eastern Throne Courtyard.',
    type: 'collect_secret', target: 1,
    secretItem: { id: 'sec_crown_shard', name: 'CROWN SHARD', dim: 'horizon', x: 3120, y: 1020, color: '#ec4899', icon: '👑' },
    rewardXp: 310, rewardTokens: 70, rewardTapes: 3
  },
  {
    id: 'q60_valkyrie_nirvana_sweep', npcId: 'h_heaven_knight', dim: 'horizon',
    title: 'ASCENSION CRUSADE',
    desc: 'Eliminate any 6 hostile guardians in The End Nirvana.',
    type: 'activity', eventKey: 'horizon_kill', target: 6,
    rewardXp: 400, rewardTokens: 100, rewardTapes: 5
  }
];

window.QuestsCatalog = QuestsCatalog;
