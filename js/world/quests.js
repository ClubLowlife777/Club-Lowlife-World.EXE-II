/**
 * CLUB LOWLIFE // 60-QUESTLINE DYNAMIC WORLD SEQUENCE ENGINE
 * File: js/world/quests.js
 * Mechanics: 60 NPC Questlines across Underground, Retrocade, Wasteland & End Nirvana.
 *            - Quest-gated Secret Items (do not spawn until quest is accepted)
 *            - Quest-gated Special Foes (do not spawn until quest is accepted; World Bosses untouched)
 *            - Studio DAW, DJ Deck, Rhythm Floor, Arcade & Exploration Questlines
 */

const QuestSystem = {
  activeSecretItems: [],
  trackedQuestId: null,
  activeDimFilter: 'all',

  // =========================================================================
  // 60 QUESTLINES CATALOG (20 Quest-Gated Enemies, 20 Secret Items, 20 World/Studio)
  // =========================================================================
  QUEST_CATALOG: [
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
  ],

  ensureStore() {
    if (!window.State || !State.userProfile) return { active: {}, completed: [] };
    if (!State.userProfile.quests || typeof State.userProfile.quests !== 'object') {
      State.userProfile.quests = { active: {}, completed: [] };
    }
    if (!State.userProfile.quests.active || typeof State.userProfile.quests.active !== 'object') {
      State.userProfile.quests.active = {};
    }
    if (!Array.isArray(State.userProfile.quests.completed)) {
      State.userProfile.quests.completed = [];
    }
    return State.userProfile.quests;
  },

  getQuestById(qId) {
    return this.QUEST_CATALOG.find(q => q.id === qId) || null;
  },

  getStatus(qId) {
    const store = this.ensureStore();
    if (store.completed.includes(qId)) return 'completed';
    if (store.active[qId]) {
      const q = this.getQuestById(qId);
      const prog = store.active[qId].progress || 0;
      if (q && prog >= q.target) return 'ready';
      return 'active';
    }
    return 'available';
  },

  getQuestsForNpc(npcId) {
    return this.QUEST_CATALOG.filter(q => q.npcId === npcId);
  },

  getNpcBadge(npcId) {
    const list = this.getQuestsForNpc(npcId);
    let hasAvailable = false;
    for (let i = 0; i < list.length; i++) {
      const st = this.getStatus(list[i].id);
      if (st === 'ready') return '?';
      if (st === 'available') hasAvailable = true;
    }
    return hasAvailable ? '!' : null;
  },

  acceptQuest(qId) {
    const q = this.getQuestById(qId);
    if (!q) return false;
    const store = this.ensureStore();
    if (store.completed.includes(qId) || store.active[qId]) return false;

    store.active[qId] = { progress: 0, acceptedAt: Date.now() };
    this.trackedQuestId = qId;
    this.syncWorldEntities();
    this.updateTrackerPill();

    if (window.State) {
      State.save();
      if (q.type === 'spawn_enemy' && q.enemyTemplate) {
        State.showToast(`QUEST ACCEPTED: ${q.title} — ${q.enemyTemplate.name} SPAWNED IN ${q.enemyTemplate.dim.toUpperCase()}! ⚔️`);
      } else if (q.type === 'collect_secret' && q.secretItem) {
        State.showToast(`QUEST ACCEPTED: ${q.title} — ${q.secretItem.name} MATERIALIZED IN ${q.secretItem.dim.toUpperCase()}! ✨`);
      } else {
        State.showToast(`QUEST ACCEPTED: ${q.title}! 📜`);
      }
    }
    return true;
  },

  claimQuest(qId) {
    const q = this.getQuestById(qId);
    if (!q || this.getStatus(qId) !== 'ready') return false;
    const store = this.ensureStore();
    delete store.active[qId];
    store.completed.push(qId);
    if (this.trackedQuestId === qId) {
      const remaining = Object.keys(store.active);
      this.trackedQuestId = remaining.length > 0 ? remaining[0] : null;
    }
    this.syncWorldEntities();
    this.updateTrackerPill();

    if (window.State) {
      if (q.rewardTokens > 0) State.addTokens(q.rewardTokens);
      if (q.rewardTapes > 0 && typeof State.addRareTape === 'function') {
        for (let i = 0; i < q.rewardTapes; i++) State.addRareTape();
      }
      if (q.rewardXp > 0 && typeof State.addXp === 'function') {
        State.addXp(q.rewardXp, `QUEST: ${q.title}`);
      }
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
      State.showToast(`QUEST COMPLETE: ${q.title} (+${q.rewardXp} XP, +${q.rewardTokens}🪙, +${q.rewardTapes}📼)! 🏆`);
      State.save();
    }
    return true;
  },

  setTrackedQuest(qId) {
    this.trackedQuestId = qId;
    this.updateTrackerPill();
    const q = this.getQuestById(qId);
    if (q && window.State) State.showToast(`GPS TRACKING: ${q.title} 🎯`);
  },

  claimAllReady() {
    const store = this.ensureStore();
    const readyIds = Object.keys(store.active).filter(id => this.getStatus(id) === 'ready');
    if (!readyIds.length) return 0;
    readyIds.forEach(id => this.claimQuest(id));
    return readyIds.length;
  },

  warpToQuest(qId) {
    const q = this.getQuestById(qId);
    if (!q || !window.State) return;
    const targetDim = (this.getStatus(qId) === 'active' && q.type === 'spawn_enemy' && q.enemyTemplate)
      ? q.enemyTemplate.dim
      : ((this.getStatus(qId) === 'active' && q.type === 'collect_secret' && q.secretItem) ? q.secretItem.dim : q.dim);
    if (targetDim === 'horizon') {
      const tapes = (State.userProfile && State.userProfile.collectedRareTapes) || 0;
      const req = State.RARE_TAPES_THRESHOLD || 100;
      if (tapes < req) {
        State.showToast(`THE END NIRVANA REQUIRES ${req} CASSETTES (${tapes}/${req}📼)!`);
        return;
      }
    }
    const spawns = {
      underground: [350, 750],
      retrocade: [1200, 750],
      wasteland: [2280, 2920],
      horizon: [2700, 3680]
    };
    const [sx, sy] = spawns[targetDim] || [350, 750];
    State.closeModals();
    State.switchDimension(targetDim, sx, sy);
    this.setTrackedQuest(qId);
  },

  getTrackedTarget() {
    const store = this.ensureStore();
    const activeIds = Object.keys(store.active);
    if (!activeIds.length) return null;
    if (!this.trackedQuestId || !store.active[this.trackedQuestId]) {
      this.trackedQuestId = activeIds[0];
    }
    const q = this.getQuestById(this.trackedQuestId);
    if (!q) return null;
    const st = this.getStatus(q.id);
    const curDim = window.State ? State.currentDimension : 'underground';

    // If ready to turn in, point to quest-giver NPC
    if (st === 'ready') {
      const npcList = (window.Entities && Entities.friendlyNpcs && Entities.friendlyNpcs[q.dim]) || [];
      const npc = npcList.find(n => n.id === q.npcId);
      if (npc) {
        return { quest: q, label: `CLAIM @ ${npc.name}`, dim: q.dim, x: npc.x + 13, y: npc.y + 19, isReady: true, crossDim: q.dim !== curDim };
      }
    }

    if (q.type === 'collect_secret' && q.secretItem) {
      return { quest: q, label: q.secretItem.name, dim: q.secretItem.dim, x: q.secretItem.x, y: q.secretItem.y, isReady: false, crossDim: q.secretItem.dim !== curDim };
    }

    if (q.type === 'spawn_enemy' && q.enemyTemplate) {
      const aliveFoe = (window.Entities && Entities.hostileNpcs)
        ? Entities.hostileNpcs.find(n => n.alive && n.questId === q.id)
        : null;
      const fx = aliveFoe ? (aliveFoe.x + aliveFoe.width / 2) : q.enemyTemplate.x;
      const fy = aliveFoe ? (aliveFoe.y + aliveFoe.height / 2) : q.enemyTemplate.y;
      return { quest: q, label: q.enemyTemplate.name, dim: q.enemyTemplate.dim, x: fx, y: fy, isReady: false, crossDim: q.enemyTemplate.dim !== curDim };
    }

    return { quest: q, label: q.title, dim: q.dim, x: null, y: null, isReady: st === 'ready', crossDim: q.dim !== curDim };
  },

  updateTrackerPill() {
    const pill = document.getElementById('questTrackerPill');
    if (!pill) return;
    const tgt = this.getTrackedTarget();
    if (!tgt) {
      pill.classList.add('hidden');
      return;
    }
    const store = this.ensureStore();
    const prog = store.active[tgt.quest.id] ? (store.active[tgt.quest.id].progress || 0) : 0;
    pill.classList.remove('hidden');
    if (tgt.isReady) {
      pill.className = 'pointer-events-auto absolute top-[118px] sm:top-[84px] left-2.5 z-20 px-2.5 py-1 rounded-full bg-amber-500 text-black border border-white font-cyber font-bold text-[9.5px] shadow-[0_0_14px_rgba(250,204,21,0.65)] animate-pulse cursor-pointer max-w-[230px] truncate';
      pill.innerText = `🏆 CLAIM: ${tgt.quest.title}`;
      pill.onclick = () => { this.claimQuest(tgt.quest.id); };
    } else {
      const dimTag = tgt.crossDim ? ` [${tgt.dim.toUpperCase()}]` : '';
      pill.className = 'pointer-events-auto absolute top-[118px] sm:top-[84px] left-2.5 z-20 px-2.5 py-1 rounded-full bg-black/85 text-[#00f0ff] border border-[#00f0ff]/60 font-mono font-bold text-[9.5px] shadow-[0_0_10px_rgba(0,240,255,0.25)] cursor-pointer max-w-[240px] truncate';
      pill.innerText = `🎯 ${tgt.quest.title} (${prog}/${tgt.quest.target})${dimTag}`;
      pill.onclick = () => { this.openQuestLog('active'); };
    }
  },

  // Spawns ONLY quest-gated foes & secret items for active (incomplete) quests!
  syncWorldEntities() {
    const store = this.ensureStore();
    this.activeSecretItems = [];

    if (!window.Entities || !Array.isArray(Entities.hostileNpcs)) return;

    // Remove stale/completed quest enemies first
    for (let i = Entities.hostileNpcs.length - 1; i >= 0; i--) {
      const n = Entities.hostileNpcs[i];
      if (n && n.questId) {
        const st = this.getStatus(n.questId);
        if (st !== 'active') {
          Entities.hostileNpcs.splice(i, 1);
        }
      }
    }

    Object.keys(store.active).forEach(qId => {
      const q = this.getQuestById(qId);
      if (!q) return;
      const entry = store.active[qId];
      if (entry.progress >= q.target) return;

      if (q.type === 'collect_secret' && q.secretItem) {
        this.activeSecretItems.push({
          ...q.secretItem,
          questId: q.id,
          width: 34,
          height: 34
        });
      } else if (q.type === 'spawn_enemy' && q.enemyTemplate) {
        const tpl = q.enemyTemplate;
        const needed = Math.max(1, q.target - entry.progress);
        const existing = Entities.hostileNpcs.filter(n => n.alive && n.questId === q.id).length;
        for (let k = existing; k < needed; k++) {
          const offsetX = k === 0 ? 0 : (k % 2 === 0 ? -55 : 55);
          const offsetY = k === 0 ? 0 : 45;
          Entities.hostileNpcs.push({
            id: `${tpl.id}_${k}`,
            questId: q.id,
            dim: tpl.dim,
            x: tpl.x + offsetX,
            y: tpl.y + offsetY,
            width: tpl.tier === 'mid' ? 30 : 26,
            height: tpl.tier === 'mid' ? 42 : 38,
            name: tpl.name,
            tier: tpl.tier || 'mid',
            hp: tpl.hp,
            maxHp: tpl.hp,
            speed: tpl.speed || 3.3,
            coat: tpl.coat || '#0284c7',
            visor: tpl.visor || '#00f0ff',
            pants: tpl.pants || '#0f172a',
            alive: true,
            state: 'peaceful',
            aggroTimer: 0,
            attackCooldown: 0,
            specialCooldown: 90,
            hitFlash: 0,
            knockbackVx: 0,
            knockbackVy: 0
          });
        }
      }
    });
  },

  collectSecretItem(item) {
    if (!item || !item.questId) return false;
    const store = this.ensureStore();
    const q = this.getQuestById(item.questId);
    if (!q || !store.active[q.id]) return false;

    store.active[q.id].progress = q.target;
    this.syncWorldEntities();
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
    if (window.State) {
      State.showToast(`FOUND ${item.name}! RETURN TO NPC OR CLAIM IN QUEST LOG! ✨`);
      State.save();
    }
    this.updateTrackerPill();
    return true;
  },

  recordEvent(eventKey, payload = {}) {
    const store = this.ensureStore();
    let changed = false;

    const matchesEvent = (q, key, data) => {
      if (q.type === 'spawn_enemy' && key === 'quest_enemy_kill') {
        return data && data.questId === q.id;
      }
      if (q.type !== 'activity') return false;
      if (q.eventKey === key) return true;
      if (key === 'rhythm_score' && data) {
        if (q.eventKey === 'rhythm_1000' && data.score >= 1000) return true;
        if (q.eventKey === 'rhythm_2000' && data.score >= 2000) return true;
        if (q.eventKey === 'rhythm_combo_15' && data.maxCombo >= 15) return true;
      }
      if (key === 'galaga_score' && data) {
        if (q.eventKey === 'galaga_score_1200' && data.score >= 1200) return true;
        if (q.eventKey === 'galaga_score_2500' && data.score >= 2500) return true;
      }
      return false;
    };

    Object.keys(store.active).forEach(qId => {
      const q = this.getQuestById(qId);
      if (!q) return;
      const entry = store.active[qId];
      if (entry.progress >= q.target) return;

      if (matchesEvent(q, eventKey, payload)) {
        entry.progress = Math.min(q.target, (entry.progress || 0) + 1);
        changed = true;
        if (entry.progress >= q.target && window.State) {
          State.showToast(`QUEST READY TO CLAIM: ${q.title}! 📜✨`);
        }
      }
    });

    if (changed) {
      this.syncWorldEntities();
      this.updateTrackerPill();
      if (window.State) State.save();
    }
  },

  // =========================================================================
  // NPC DIALOGUE QUESTS & FULL 60-QUEST LOG UI
  // =========================================================================
  renderNpcQuestsHtml(npcId) {
    const list = this.getQuestsForNpc(npcId);
    if (!list.length) return '';

    const cards = list.map(q => {
      const st = this.getStatus(q.id);
      const store = this.ensureStore();
      const prog = store.active[q.id] ? (store.active[q.id].progress || 0) : 0;

      if (st === 'completed') {
        return `<div class="p-1.5 rounded border border-emerald-500/30 bg-emerald-950/20 flex items-center justify-between text-[10px]"><span class="text-emerald-300 font-cyber font-bold">✓ ${q.title}</span><span class="text-emerald-400 font-mono text-[9px]">DONE</span></div>`;
      }
      if (st === 'ready') {
        return `
          <div class="p-2 rounded border border-amber-400 bg-amber-950/35 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="font-cyber font-bold text-amber-300 text-[11px]">? ${q.title}</span>
              <button onclick="QuestSystem.claimQuest('${q.id}');document.getElementById('npcQuestContainer').innerHTML=QuestSystem.renderNpcQuestsHtml('${npcId}');" class="px-2.5 py-1 rounded bg-amber-400 text-black font-cyber font-bold text-[10px] animate-pulse">CLAIM REWARD</button>
            </div>
            <div class="text-[9.5px] text-amber-200">+${q.rewardXp} XP • +${q.rewardTokens}🪙 • +${q.rewardTapes}📼</div>
          </div>`;
      }
      if (st === 'active') {
        return `
          <div class="p-2 rounded border border-[#00f0ff]/50 bg-cyan-950/20 space-y-1">
            <div class="flex items-center justify-between">
              <span class="font-cyber font-bold text-[#00f0ff] text-[10.5px]">⏳ ${q.title}</span>
              <span class="font-mono text-[10px] text-cyan-300 font-bold">${prog}/${q.target}</span>
            </div>
            <div class="text-[9.5px] text-neutral-300">${q.desc}</div>
            ${q.hint ? `<div class="text-[8.5px] text-cyan-400 font-mono">TIP: ${q.hint}</div>` : ''}
          </div>`;
      }
      return `
        <div class="p-2 rounded border border-purple-500/40 bg-neutral-900/90 space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="font-cyber font-bold text-white text-[10.5px]">! ${q.title}</span>
            <button onclick="QuestSystem.acceptQuest('${q.id}');document.getElementById('npcQuestContainer').innerHTML=QuestSystem.renderNpcQuestsHtml('${npcId}');" class="px-2.5 py-1 rounded bg-purple-600 text-white font-cyber font-bold text-[9.5px] active:scale-95">ACCEPT</button>
          </div>
          <div class="text-[9.5px] text-neutral-300">${q.desc}</div>
          <div class="text-[8.5px] text-amber-300 font-mono">REWARD: +${q.rewardXp} XP • +${q.rewardTokens}🪙 • +${q.rewardTapes}📼</div>
        </div>`;
    }).join('');

    return `
      <div class="mt-2 pt-2 border-t border-neutral-800 space-y-1.5 text-left">
        <div class="text-[9px] font-cyber font-bold text-purple-300 uppercase tracking-wider">📜 NPC QUESTLINES (${list.length})</div>
        <div class="space-y-1.5 max-h-[34vh] overflow-y-auto pr-1">${cards}</div>
      </div>`;
  },

  openQuestLog(filter = 'active') {
    if (window.State && typeof State.closeModals === 'function') State.closeModals();
    const m = document.getElementById('questModal');
    if (m) m.classList.remove('hidden');
    this.renderQuestLog(filter);
  },

  setDimFilter(dim, curTab = 'available') {
    this.activeDimFilter = dim || 'all';
    this.renderQuestLog(curTab);
  },

  renderQuestLog(filter = 'active') {
    const body = document.getElementById('questLogBody');
    const countEl = document.getElementById('questLogSummary');
    const claimAllBtn = document.getElementById('questClaimAllBtn');
    const dimBar = document.getElementById('questDimFilterBar');
    if (!body) return;
    const store = this.ensureStore();
    const total = this.QUEST_CATALOG.length;
    const done = store.completed.length;
    const activeCount = Object.keys(store.active).length;
    const readyCount = Object.keys(store.active).filter(id => this.getStatus(id) === 'ready').length;

    if (countEl) countEl.innerText = `${done}/${total} COMPLETED • ${activeCount} ACTIVE`;
    if (claimAllBtn) {
      claimAllBtn.classList.toggle('hidden', readyCount === 0);
      claimAllBtn.innerText = `📦 CLAIM ALL (${readyCount})`;
    }

    ['active', 'available', 'completed'].forEach(f => {
      const btn = document.getElementById(`qTab_${f}`);
      if (btn) {
        btn.className = f === filter
          ? 'flex-1 py-1.5 rounded font-cyber font-bold text-[10px] bg-[#00f0ff] text-black'
          : 'flex-1 py-1.5 rounded font-cyber font-bold text-[10px] bg-neutral-900 text-neutral-300';
      }
    });

    if (dimBar) {
      const dims = [
        { k: 'all', l: 'ALL' },
        { k: 'underground', l: 'UNDERGROUND' },
        { k: 'retrocade', l: 'RETROCADE' },
        { k: 'wasteland', l: 'WASTELAND' },
        { k: 'horizon', l: 'NIRVANA' }
      ];
      dimBar.innerHTML = dims.map(d => `<button onclick="QuestSystem.setDimFilter('${d.k}', '${filter}')" class="px-2 py-0.5 rounded font-mono text-[8.5px] font-bold ${this.activeDimFilter === d.k ? 'bg-purple-500 text-white' : 'bg-neutral-900 text-neutral-400 border border-neutral-800'}">${d.l}</button>`).join('');
    }

    const filtered = this.QUEST_CATALOG.filter(q => {
      if (this.activeDimFilter !== 'all' && q.dim !== this.activeDimFilter) return false;
      const st = this.getStatus(q.id);
      if (filter === 'active') return st === 'active' || st === 'ready';
      if (filter === 'available') return st === 'available';
      return st === 'completed';
    });

    if (!filtered.length) {
      body.innerHTML = `<div class="p-4 text-center text-neutral-400 font-mono text-xs">No quests match this filter yet. Talk to NPCs marked with <b class="text-[#00f0ff]">!</b> across all 4 dimensions!</div>`;
      return;
    }

    body.innerHTML = filtered.map(q => {
      const st = this.getStatus(q.id);
      const prog = store.active[q.id] ? (store.active[q.id].progress || 0) : 0;
      const isTracked = this.trackedQuestId === q.id;
      const dimBadge = q.dim === 'horizon' ? 'NIRVANA' : q.dim.toUpperCase();
      let btnHtml = '';
      if (st === 'ready') {
        btnHtml = `
          <div class="flex gap-1 shrink-0">
            <button onclick="QuestSystem.claimQuest('${q.id}');QuestSystem.renderQuestLog('${filter}');"
              class="px-2.5 py-1 rounded bg-amber-400 text-black font-cyber font-bold text-[9.5px] animate-pulse">
              CLAIM!
            </button>
          </div>`;
      } else if (st === 'active') {
        const trackCls = isTracked ? 'bg-lime-400 text-black' : 'bg-neutral-800 text-lime-300';
        btnHtml = `
          <div class="flex items-center gap-1 shrink-0">
            <button onclick="QuestSystem.setTrackedQuest('${q.id}');QuestSystem.renderQuestLog('${filter}');"
              class="px-1.5 py-1 rounded font-cyber font-bold text-[8.5px] ${trackCls}">
              ${isTracked ? 'GPS ON' : '🎯'}
            </button>
            <button onclick="QuestSystem.warpToQuest('${q.id}')"
              class="px-1.5 py-1 rounded bg-purple-600/80 text-white font-cyber font-bold text-[8.5px]">
              🚐 GO
            </button>
            <span class="px-1.5 py-1 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300 font-mono text-[9px]">
              ${prog}/${q.target}
            </span>
          </div>`;
      } else if (st === 'available') {
        btnHtml = `
          <div class="flex items-center gap-1 shrink-0">
            <button onclick="QuestSystem.warpToQuest('${q.id}')"
              class="px-1.5 py-1 rounded bg-neutral-800 text-purple-300 font-cyber font-bold text-[8.5px]">
              🚐
            </button>
            <button onclick="QuestSystem.acceptQuest('${q.id}');QuestSystem.renderQuestLog('${filter}');"
              class="px-2 py-1 rounded bg-purple-600 text-white font-cyber font-bold text-[9.5px]">
              ACCEPT
            </button>
          </div>`;
      } else {
        btnHtml = `<span class="text-emerald-400 font-cyber font-bold text-[9.5px] shrink-0">DONE ✓</span>`;
      }

      return `
        <div class="p-2 rounded-lg border ${st === 'ready' ? 'border-amber-400 bg-amber-950/25' : (isTracked ? 'border-lime-400/70 bg-lime-950/15' : 'border-neutral-800 bg-neutral-900/75')} flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[8px] px-1 py-0.2 rounded bg-black border border-neutral-700 text-purple-300 font-mono">${dimBadge}</span>
              <span class="font-cyber font-bold text-white text-[10.5px]">${q.title}</span>
            </div>
            <div class="text-[9.5px] text-neutral-400 mt-0.5">${q.desc}</div>
            <div class="text-[8.5px] text-amber-300 font-mono mt-0.5">+${q.rewardXp} XP • +${q.rewardTokens}🪙 • +${q.rewardTapes}📼</div>
          </div>
          ${btnHtml}
        </div>`;
    }).join('');
  }
};

window.QuestSystem = QuestSystem;
