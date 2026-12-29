/**
 * CLUB LOWLIFE // GLOBAL STATE, 120-SKIN CATALOG & PROGRESSION ENGINE
 * File: js/state.js
 * Engine: Vanilla HTML5 Canvas / Decoupled Physics (Rev 5.10)
 */

const State = {
  RARE_TAPES_THRESHOLD: 100,
  MAX_EQUIPPED_RELICS: 3,
  currentDimension: 'underground',
  activeMiniGame: null,
  activeWardrobeFilter: 'all', // 'all' | 'unlocked' | 'store'

  DIMENSIONS: GameCatalogs.DIMENSIONS,

  // Level Milestone Skin Map (Dossier Section 6)
  LEVEL_MILESTONE_SKINS: GameCatalogs.LEVEL_MILESTONE_SKINS,

  // Studio Hardware Relic Catalog (8 Total Relics / Abilities)
  STUDIO_GEAR_DATA: GameCatalogs.STUDIO_GEAR_DATA,

  loreTapes: GameCatalogs.LORE_TAPES,

  releases: GameCatalogs.RELEASES,

  screenShake: { intensity: 0, duration: 0 },

  triggerScreenShake(intensity = 8, duration = 16) {
    this.screenShake.intensity = intensity;
    this.screenShake.duration = duration;
  },

  SKINS_DATA: GameCatalogs.SKINS_DATA,

  userProfile: {
    handle: "",
    level: 1,
    xp: 0,
    activeSkin: "enforcer",
    unlockedSkins: ["enforcer"],
    collectedRareTapes: 0,
    discoveredLoreTapes: [],
    // RPG Relic & Consumable Inventory (Phase 3 + Rev 5.10)
    unlockedRelics: [],
    equippedRelics: [],
    amberVials: 1,
    unlockedVipStem: false,
    hyperchargeTimer: 0,
    djOverdriveTimer: 0, // 3-min buff from DJ booth (10,800 frames @ 60fps)
    casinoTokens: 100,
    bossesDefeated: [],
    bossKillCounts: {}, // Tracks how many times each World Boss has been defeated
    chestsOpened: [],
    completedStreamingQuests: [],
    arcadeHighScores: { voidInvaders: 0, gridRunner: 0, lowlifeLeap: 0, rhythmFloor: 0 },
    quests: { active: {}, completed: [] },
    dailyDate: "",
    dailyLoginClaimed: false,
    dailyProgress: { arcade_play: 0, casino_spin: 0, music_switch: 0, combat_kill: 0 },
    dailyClaimed: [],
    hasSeenGuide: false,
    crtEnabled: true, // Persists CRT Scanlines On/Off preference
    sfxMuted: false,
    touchScale: 'std', // 'std' | 'compact'
    lastDimension: "underground",
    lastPosition: { x: 350, y: 750 }
  },

  init() {
    try {
      const saved = localStorage.getItem('club_lowlife_save');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.userProfile = { ...this.userProfile, ...parsed };
        if (typeof this.userProfile.level !== 'number' || this.userProfile.level < 1) this.userProfile.level = 1;
        if (typeof this.userProfile.xp !== 'number' || this.userProfile.xp < 0) this.userProfile.xp = 0;
        if (!Array.isArray(this.userProfile.discoveredLoreTapes)) this.userProfile.discoveredLoreTapes = [];
        if (!Array.isArray(this.userProfile.unlockedRelics)) this.userProfile.unlockedRelics = [];
        if (!Array.isArray(this.userProfile.equippedRelics)) this.userProfile.equippedRelics = [];
        if (!Array.isArray(this.userProfile.bossesDefeated)) this.userProfile.bossesDefeated = [];
        if (!Array.isArray(this.userProfile.completedStreamingQuests)) this.userProfile.completedStreamingQuests = [];
        if (Array.isArray(this.userProfile.unlockedSkins)) {
          this.userProfile.unlockedSkins = [...new Set(
            this.userProfile.unlockedSkins.map(id => id === 'district_84_veteran' ? 'nirvana_veteran' : id)
          )];
        }
        if (this.userProfile.activeSkin === 'district_84_veteran') {
          this.userProfile.activeSkin = 'nirvana_veteran';
        }
        if (!this.userProfile.arcadeHighScores || typeof this.userProfile.arcadeHighScores !== 'object') {
          this.userProfile.arcadeHighScores = { voidInvaders: 0, gridRunner: 0, lowlifeLeap: 0, rhythmFloor: 0 };
        }
        if (typeof this.userProfile.arcadeHighScores.rhythmFloor !== 'number') {
          this.userProfile.arcadeHighScores.rhythmFloor = 0;
        }
        if (!this.userProfile.quests || typeof this.userProfile.quests !== 'object') {
          this.userProfile.quests = { active: {}, completed: [] };
        }
        if (!this.userProfile.dailyProgress || typeof this.userProfile.dailyProgress !== 'object') {
          this.userProfile.dailyProgress = { arcade_play: 0, casino_spin: 0, music_switch: 0, combat_kill: 0 };
        }
        if (!Array.isArray(this.userProfile.dailyClaimed)) this.userProfile.dailyClaimed = [];
        if (!this.userProfile.bossKillCounts || typeof this.userProfile.bossKillCounts !== 'object') {
          this.userProfile.bossKillCounts = {};
        }
        // Backfill kill counts for any bosses defeated in older save states
        this.userProfile.bossesDefeated.forEach(bossId => {
          if (typeof this.userProfile.bossKillCounts[bossId] !== 'number' || this.userProfile.bossKillCounts[bossId] < 1) {
            this.userProfile.bossKillCounts[bossId] = 1;
          }
        });
        const validRelicIds = new Set(this.STUDIO_GEAR_DATA.map(g => g.id));
        this.userProfile.unlockedRelics = [...new Set(this.userProfile.unlockedRelics)].filter(id => validRelicIds.has(id));
        this.userProfile.equippedRelics = [...new Set(this.userProfile.equippedRelics)]
          .filter(id => validRelicIds.has(id) && this.userProfile.unlockedRelics.includes(id))
          .slice(0, this.MAX_EQUIPPED_RELICS || 3);

        if (typeof this.userProfile.casinoTokens !== 'number' || !Number.isFinite(this.userProfile.casinoTokens) || this.userProfile.casinoTokens < 0) {
          this.userProfile.casinoTokens = 100;
        }
        if (typeof this.userProfile.collectedRareTapes !== 'number' || !Number.isFinite(this.userProfile.collectedRareTapes) || this.userProfile.collectedRareTapes < 0) {
          this.userProfile.collectedRareTapes = 0;
        }
        if (typeof this.userProfile.amberVials !== 'number' || !Number.isFinite(this.userProfile.amberVials) || this.userProfile.amberVials < 0) {
          this.userProfile.amberVials = 1;
        }
        if (typeof this.userProfile.hyperchargeTimer !== 'number' || !Number.isFinite(this.userProfile.hyperchargeTimer) || this.userProfile.hyperchargeTimer < 0) {
          this.userProfile.hyperchargeTimer = 0;
        }
        if (typeof this.userProfile.djOverdriveTimer !== 'number' || !Number.isFinite(this.userProfile.djOverdriveTimer) || this.userProfile.djOverdriveTimer < 0) {
          this.userProfile.djOverdriveTimer = 0;
        }
        if (typeof this.userProfile.handle === 'string' && this.userProfile.handle.length > 0) {
          this.userProfile.handle = this.userProfile.handle.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16);
        } else {
          this.userProfile.handle = "";
        }
        if (typeof this.userProfile.crtEnabled !== 'boolean') this.userProfile.crtEnabled = true;
        if (this.userProfile.lastDimension && this.DIMENSIONS[this.userProfile.lastDimension]) {
          this.currentDimension = this.userProfile.lastDimension;
        } else {
          this.currentDimension = 'underground';
        }

        // Wasteland Pillar Rescue Subroutine (Dossier Section 1)
        if (
          this.currentDimension === 'wasteland' &&
          this.userProfile.lastPosition &&
          this.userProfile.lastPosition.x >= 580 &&
          this.userProfile.lastPosition.x <= 1550 &&
          this.userProfile.lastPosition.y >= 760 &&
          this.userProfile.lastPosition.y <= 860
        ) {
          this.userProfile.lastPosition = { x: 650, y: 1100 };
        }
      }
    } catch (e) {
      console.warn("Storage access restricted. Progress will be session-only.", e);
    }

    this.checkDailyReset();
    this.checkLevelSkinUnlocks(false);
    this.syncPlayerLevelStats(false);
    this.syncCrtState();
    if (typeof this.userProfile.sfxMuted === 'boolean' && window.AudioEngine) {
      AudioEngine.sfxMuted = this.userProfile.sfxMuted;
      const sfxBtn = document.getElementById('sfxMuteBtn');
      if (sfxBtn) sfxBtn.innerText = AudioEngine.sfxMuted ? '🔇' : '🔊';
    }
    this.applyTouchScale(this.userProfile.touchScale || 'std');
    this.updateHud();
    this.renderSkins();

    if (this.userProfile.unlockedVipStem) {
      this.syncVipStemOption();
    }

    if (!this.userProfile.hasSeenGuide) {
      this.userProfile.hasSeenGuide = true;
      this.save();
      setTimeout(() => {
        if (typeof openGuideModal === 'function') openGuideModal('links');
      }, 450);
    }
  },

  save() {
    if (typeof Entities !== 'undefined' && Entities && Entities.player) {
      this.userProfile.lastDimension = this.currentDimension;
      this.userProfile.lastPosition = {
        x: Math.round(Entities.player.x),
        y: Math.round(Entities.player.y)
      };
    }

    try {
      localStorage.setItem('club_lowlife_save', JSON.stringify(this.userProfile));
    } catch (e) {
      console.error("Save write failed:", e);
    }

    this.updateHud();
  },

  // =========================================================================
  // CRT SCANLINES ON / OFF TOGGLE (Direct DOM & Class Control)
  // =========================================================================
  toggleTouchScale() {
    const next = (this.userProfile.touchScale === 'compact') ? 'std' : 'compact';
    this.userProfile.touchScale = next;
    this.applyTouchScale(next);
    this.save();
    this.showToast(next === 'compact' ? 'MOBILE PAD: COMPACT MODE 📱' : 'MOBILE PAD: STANDARD MODE 🎮');
  },

  applyTouchScale(mode) {
    const tc = document.getElementById('touchControls');
    if (tc) {
      tc.style.transform = mode === 'compact' ? 'scale(0.86)' : 'scale(1)';
      tc.style.transformOrigin = 'bottom center';
    }
    const btn = document.getElementById('guideTouchScaleBtn');
    if (btn) btn.innerText = mode === 'compact' ? '🎮 PAD: COMPACT' : '🎮 PAD: STD';
  },

  async exportSaveBackup() {
    try {
      this.save();
      const raw = JSON.stringify(this.userProfile);
      const bytes = new TextEncoder().encode(raw);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const code = btoa(bin);
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(code);
        this.showToast('SAVE BACKUP CODE COPIED TO CLIPBOARD! 📋');
      } else if (window.prompt) {
        window.prompt('Copy your Save Backup Code:', code);
      }
    } catch (e) {
      this.showToast('BACKUP EXPORT FAILED');
    }
  },

  importSaveBackup(rawCode) {
    try {
      const code = (rawCode !== undefined ? rawCode : (window.prompt ? window.prompt('Paste your Club Lowlife Save Backup Code:') : '') || '').trim();
      if (!code) return false;
      const bin = atob(code);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid save');
      localStorage.setItem('club_lowlife_save', JSON.stringify(parsed));
      this.init();
      if (window.QuestSystem && typeof QuestSystem.syncWorldEntities === 'function') QuestSystem.syncWorldEntities();
      this.updateHud();
      this.showToast('SAVE BACKUP RESTORED! 🔄✨');
      return true;
    } catch (e) {
      this.showToast('INVALID SAVE BACKUP CODE ❌');
      return false;
    }
  },

  toggleCrt() {
    this.userProfile.crtEnabled = !this.userProfile.crtEnabled;
    this.syncCrtState();
    this.save();
    this.showToast(this.userProfile.crtEnabled ? "CRT SCANLINES: ONLINE 📺" : "CLEAN SCREEN MODE: CRT OFF ✨");
  },

  syncCrtState() {
    const enabled = this.userProfile.crtEnabled !== false;
    if (document.body) {
      document.body.classList.toggle('crt-disabled', !enabled);
    }

    const overlay = document.getElementById('crtOverlay') || document.querySelector('.crt-overlay');
    const vignette = document.getElementById('crtVignette') || document.querySelector('.crt-vignette');
    if (overlay) {
      overlay.style.display = enabled ? 'block' : 'none';
      overlay.style.opacity = enabled ? '1' : '0';
    }
    if (vignette) {
      vignette.style.display = enabled ? 'block' : 'none';
      vignette.style.opacity = enabled ? '1' : '0';
    }

    const btn = document.getElementById('crtToggleBtn');
    if (btn) {
      btn.innerText = enabled ? 'CRT: ON' : 'CRT: OFF';
      btn.className = enabled
        ? 'hidden md:inline-block px-1.5 py-0.5 bg-[#0e1117] border border-[#00f0ff]/60 rounded text-[10px] sm:text-xs text-[#00f0ff] font-mono active:scale-95 transition'
        : 'hidden md:inline-block px-1.5 py-0.5 bg-[#0e1117] border border-neutral-700 rounded text-[10px] sm:text-xs text-neutral-400 font-mono active:scale-95 transition';
    }
    const gBtn = document.getElementById('guideCrtToggleBtn');
    if (gBtn) {
      gBtn.innerText = enabled ? '📺 CRT: ON' : '📺 CRT: OFF';
    }
  },

  // =========================================================================
  // ASYMMETRIC PROGRESSION & LEVELING ENGINE (Dossier Section 5.1 & 5.2)
  // =========================================================================
  getXpForNextLevel(lvl = this.userProfile.level) {
    // Progressive XP curve: Lvl 1->2 = 150 XP, Lvl 2->3 = 225 XP, etc.
    return Math.floor(150 * Math.pow(1.35, Math.max(0, (lvl || 1) - 1)));
  },

  getPlayerDamageMultiplier() {
    // +5.0% offense scaling per level: 1 + (Level - 1) * 0.05
    const lvl = Math.max(1, this.userProfile.level || 1);
    return 1 + (lvl - 1) * 0.05;
  },

  getEnemyScaleMultiplier() {
    // +3.75% enemy HP & attack scaling per level: 1 + (Level - 1) * 0.0375
    const lvl = Math.max(1, this.userProfile.level || 1);
    return 1 + (lvl - 1) * 0.0375;
  },

  getPlayerMaxHp() {
    // +10 flat Max HP per level (Level 1: 100 HP -> Level 10: 190 HP)
    const lvl = Math.max(1, this.userProfile.level || 1);
    return 100 + (lvl - 1) * 10;
  },

  syncPlayerLevelStats(fullHeal = false) {
    if (typeof Entities !== 'undefined' && Entities && Entities.player) {
      const targetMaxHp = this.getPlayerMaxHp();
      Entities.player.maxHp = targetMaxHp;
      if (fullHeal || Entities.player.hp > targetMaxHp) {
        Entities.player.hp = targetMaxHp;
      }
      if (typeof Entities.updatePlayerHealthUI === 'function') {
        Entities.updatePlayerHealthUI();
      }
    }
  },

  checkLevelSkinUnlocks(notify = true) {
    const lvl = this.userProfile.level || 1;
    Object.keys(this.LEVEL_MILESTONE_SKINS).forEach(reqLvlStr => {
      const reqLvl = parseInt(reqLvlStr, 10);
      const skinId = this.LEVEL_MILESTONE_SKINS[reqLvl];
      if (lvl >= reqLvl && !this.userProfile.unlockedSkins.includes(skinId)) {
        this.userProfile.unlockedSkins.push(skinId);
        if (notify) {
          const skinObj = this.SKINS_DATA.find(s => s.id === skinId);
          this.showToast(`LEVEL ${reqLvl} MILESTONE SKIN: ${skinObj ? skinObj.name : skinId}! 🧥⚡`);
        }
      }
    });
  },

  addXp(amount, reason = "") {
    if (!amount || amount <= 0) return;
    this.userProfile.xp = (this.userProfile.xp || 0) + Math.round(amount);

    let leveledUp = false;
    while (this.userProfile.xp >= this.getXpForNextLevel(this.userProfile.level)) {
      this.userProfile.xp -= this.getXpForNextLevel(this.userProfile.level);
      this.userProfile.level = (this.userProfile.level || 1) + 1;
      leveledUp = true;
    }

    if (leveledUp) {
      this.syncPlayerLevelStats(true); // Full HP restore on level up
      this.checkLevelSkinUnlocks(true);
      this.renderSkins();
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
        AudioEngine.playSfx('win');
      }
      this.triggerScreenShake(14, 24);
      const dmgBonus = Math.round((this.getPlayerDamageMultiplier() - 1) * 100);
      this.showToast(`LEVEL UP! LVL ${this.userProfile.level} // MAX HP ${this.getPlayerMaxHp()} & +${dmgBonus}% DMG! ⚡🔼`);
    } else if (reason) {
      this.showToast(`+${amount} XP // ${reason}`);
    }

    this.save();
  },

  // =========================================================================
  // BLACK MARKET ECONOMY & TOKEN SINKS (Dossier Section 5.3 & 6)
  // =========================================================================
  buySkin(skinId) {
    const skin = this.SKINS_DATA.find(s => s.id === skinId);
    if (!skin) return false;

    if (this.userProfile.unlockedSkins.includes(skinId)) {
      this.userProfile.activeSkin = skinId;
      this.save();
      this.renderSkins();
      this.showToast(`EQUIPPED ${skin.name}`);
      return true;
    }

    const price = skin.price || 150;
    if (this.userProfile.casinoTokens < price) {
      this.showToast(`INSUFFICIENT TOKENS: NEED ${price - this.userProfile.casinoTokens} MORE 🪙!`);
      return false;
    }

    this.userProfile.casinoTokens -= price;
    this.userProfile.unlockedSkins.push(skinId);
    this.userProfile.activeSkin = skinId;

    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('win');
    }

    this.save();
    this.renderSkins();
    this.renderBlackMarketStore();
    this.showToast(`PURCHASED & EQUIPPED: ${skin.name}! 🧥🪙`);
    return true;
  },

  buyAmberVial() {
    const cost = 250; // Emergency Amber Vial restock cost
    if (!this.spendTokens(cost)) {
      this.showToast(`NEED ${cost} SOUND TOKENS FOR AMBER VIAL RESTOCK! 🧪`);
      return false;
    }
    this.userProfile.amberVials = (this.userProfile.amberVials || 0) + 1;
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('coin');
    }
    this.save();
    this.renderGearRack();
    this.renderBlackMarketStore();
    this.showToast("BLACK MARKET RESTOCK: +1 AMBER DROPPER VIAL! 🧪");
    return true;
  },

  activateDjOverdrive() {
    const cost = 25; // Dossier Section 5.3: 25 tokens for 3 min (+15% speed & 2x floor yield)
    if (!this.spendTokens(cost)) {
      this.showToast(`NEED ${cost} TOKENS FOR DJ BOOTH OVERDRIVE! 🎧`);
      return false;
    }
    this.userProfile.djOverdriveTimer = 10800; // 3 minutes @ 60fps
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('win');
    }
    this.triggerScreenShake(10, 18);
    this.save();
    this.renderBlackMarketStore();
    this.showToast("DJ OVERDRIVE ENGAGED (3 MIN): +15% SPEED & 2X FLOOR TOKENS! 🎧⚡");
    return true;
  },

  bypassSecurityDoor(doorObj) {
    const cost = 50; // Dossier Section 5.3: 50 tokens electronic door security bypass
    if (!doorObj || doorObj.shattered) return false;
    if (!this.spendTokens(cost)) {
      this.showToast(`SECURITY BYPASS REQUIRES ${cost} SOUND TOKENS! 🔐`);
      return false;
    }
    doorObj.shattered = true;
    doorObj.hp = 0;
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('win');
    }
    this.triggerScreenShake(8, 14);
    this.addXp(35, "SECURITY OVERRIDE");
    this.showToast("SECURITY BARRIER BYPASSED (-50 TOKENS)! 🔓⚡");
    this.save();
    return true;
  },

  setHandle(rawHandle) {
    const clean = (rawHandle || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16);
    if (!clean) return false;
    this.userProfile.handle = clean;
    this.save();
    this.showToast(`IDENTITY CONFIRMED: ${clean.toUpperCase()} 🪪`);
    return true;
  },

  spendTokens(amount) {
    if (this.userProfile.casinoTokens >= amount) {
      this.userProfile.casinoTokens -= amount;
      this.save();
      return true;
    }
    return false;
  },

  addTokens(amount) {
    this.userProfile.casinoTokens += amount;
    this.save();
  },

  addRareTape() {
    this.userProfile.collectedRareTapes++;
    this.save();
  },

  // Use Amber Dropper Vial Consumable (Phase 3 [Q] Action)
  useAmberVial() {
    if (this.userProfile.amberVials <= 0) {
      this.showToast("NO AMBER VIALS! BUY RESTOCK IN STORE (250🪙) OR LOOT CHESTS 🧪");
      return;
    }
    this.userProfile.amberVials--;
    this.userProfile.hyperchargeTimer = 600; // 10 seconds @ 60fps

    if (typeof Entities !== 'undefined' && Entities.player) {
      Entities.player.hp = Math.min(Entities.player.maxHp, Entities.player.hp + 50);
      if (typeof Entities.updatePlayerHealthUI === 'function') Entities.updatePlayerHealthUI();
    }

    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('win');
    }

    this.triggerScreenShake(12, 18);
    this.showToast("AMBER SUBSTANCE ADMINISTERED: +50 HP & 10S HYPERCHARGE! 🧪⚡");
    this.save();
  },

  // Studio Hardware Relic Management (Phase 3 + Expanded 8-Relic Rack)
  unlockRelic(relicId) {
    if (!this.userProfile.unlockedRelics.includes(relicId)) {
      this.userProfile.unlockedRelics.push(relicId);
      const r = this.STUDIO_GEAR_DATA.find(item => item.id === relicId);
      this.showToast(`HARDWARE ACQUIRED: ${r ? r.name : relicId}! 🎛️`);
      if (this.userProfile.equippedRelics.length < (this.MAX_EQUIPPED_RELICS || 3)) {
        this.userProfile.equippedRelics.push(relicId);
      }
      this.save();
    }
  },

  toggleEquipRelic(relicId) {
    const maxSlots = this.MAX_EQUIPPED_RELICS || 3;
    const idx = this.userProfile.equippedRelics.indexOf(relicId);
    if (idx >= 0) {
      this.userProfile.equippedRelics.splice(idx, 1);
      this.showToast("HARDWARE UNMOUNTED FROM RACK");
    } else {
      if (this.userProfile.equippedRelics.length >= maxSlots) {
        this.showToast(`RACK SLOTS FULL (MAX ${maxSlots} RELICS EQUIPPED)!`);
        return;
      }
      this.userProfile.equippedRelics.push(relicId);
      const r = this.STUDIO_GEAR_DATA.find(item => item.id === relicId);
      this.showToast(`RACK MOUNTED: ${r ? r.name : relicId}! ⚡`);
    }
    this.save();
    this.renderGearRack();
  },

  hasRelicEquipped(relicId) {
    return Array.isArray(this.userProfile.equippedRelics) && this.userProfile.equippedRelics.includes(relicId);
  },

  unlockVipStem() {
    this.userProfile.unlockedVipStem = true;
    this.syncVipStemOption();
    this.showToast("MASTER STEM UNLOCKED: 'DYSTOPIAN VIP TECHNO' AVAILABLE IN BROADCAST HUD! 💿🔊");
    this.save();
  },

  syncVipStemOption() {
    const sel = document.getElementById('trackVersionSelect');
    if (sel && !sel.querySelector('option[value="vip_techno"]')) {
      const opt = document.createElement('option');
      opt.value = 'vip_techno';
      opt.innerText = 'VIP TECHNO (138)';
      opt.className = 'text-amber-400 font-bold';
      sel.appendChild(opt);
    }
  },

  renderGearRack() {
    const container = document.getElementById('gearListContainer');
    const vialBadge = document.getElementById('gearModalVialCount');
    if (vialBadge) vialBadge.innerText = this.userProfile.amberVials;
    if (!container) return;

    const maxSlots = this.MAX_EQUIPPED_RELICS || 3;
    const eqCount = Array.isArray(this.userProfile.equippedRelics) ? this.userProfile.equippedRelics.length : 0;
    const slotCountEl = document.getElementById('gearModalSlotCount');
    if (slotCountEl) slotCountEl.innerText = `${eqCount}/${maxSlots} EQUIPPED`;

    container.innerHTML = this.STUDIO_GEAR_DATA.map(g => {
      const isUnlocked = this.userProfile.unlockedRelics.includes(g.id);
      const isEquipped = this.hasRelicEquipped(g.id);
      const borderClass = isEquipped 
        ? "border-purple-400 bg-purple-950/40 shadow-[0_0_15px_rgba(168,85,247,0.3)]"
        : (isUnlocked ? "border-neutral-700 bg-black/60" : "border-neutral-900 bg-neutral-950 opacity-60");

      return `
        <div class="p-3 border rounded-lg ${borderClass} flex items-center justify-between gap-2 transition font-mono">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded bg-black border border-purple-500/40 flex items-center justify-center text-lg shrink-0">
              ${g.icon}
            </div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-cyber font-bold text-white text-xs">${g.name}</span>
                <span class="text-[8px] font-mono uppercase px-1 py-0.2 border border-purple-400 text-purple-300 rounded">${g.buffText}</span>
              </div>
              <p class="text-[10px] text-neutral-300 leading-tight mt-0.5">${g.desc}</p>
              ${!isUnlocked && g.unlockHint ? `<p class="text-[9px] text-amber-400/90 mt-0.5">${g.unlockHint}</p>` : ''}
            </div>
          </div>
          <div class="shrink-0">
            ${isUnlocked 
              ? `<button onclick="State.toggleEquipRelic('${g.id}')" class="px-2.5 py-1 text-xs rounded font-cyber transition ${isEquipped ? 'bg-purple-600 text-white font-bold' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}">
                   ${isEquipped ? 'MOUNTED' : 'MOUNT'}
                 </button>`
              : '<span class="text-[10px] text-neutral-500 font-mono">[LOCKED]</span>'}
          </div>
        </div>
      `;
    }).join("");
  },

  inspectLoreTape(tape) {
    if (!Array.isArray(this.userProfile.discoveredLoreTapes)) {
      this.userProfile.discoveredLoreTapes = [];
    }
    let newlyDecoded = false;
    if (!this.userProfile.discoveredLoreTapes.includes(tape.id)) {
      this.userProfile.discoveredLoreTapes.push(tape.id);
      this.userProfile.collectedRareTapes++;
      newlyDecoded = true;
    }
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('win');
    }

    const modal = document.getElementById('loreModal');
    const title = document.getElementById('loreModalTitle');
    const text = document.getElementById('loreModalText');
    const count = document.getElementById('loreModalTapeCount');

    if (title) title.innerText = tape.title;
    if (text) text.innerText = tape.text;
    if (count) count.innerText = `${this.userProfile.collectedRareTapes}/${this.RARE_TAPES_THRESHOLD}`;
    if (modal) modal.classList.remove('hidden');

    if (newlyDecoded) {
      // Dossier Section 5.2: Catalog Lore Cassette Decoded = +75 XP
      this.addXp(75, "LORE CASSETTE DECODED");
    } else {
      this.save();
    }
  },

  unlockSkin(skinId) {
    if (!this.userProfile.unlockedSkins.includes(skinId)) {
      this.userProfile.unlockedSkins.push(skinId);
      const skin = this.SKINS_DATA.find(s => s.id === skinId);
      this.save();
      this.renderSkins();
      this.showToast(`NEW SKIN UNLOCKED: ${skin ? skin.name : skinId}! 🧥⚡`);
    }
  },

  updateHud() {
    const dimCfg = this.DIMENSIONS && this.DIMENSIONS[this.currentDimension];
    const badge = document.getElementById('dimensionBadge');
    if (badge && dimCfg) badge.innerText = `${dimCfg.name}`;
    const cEl = document.getElementById('casinoTokensCount');
    if (cEl) cEl.innerText = this.userProfile.casinoTokens;
    const tEl = document.getElementById('rareBattleTapeCount');
    if (tEl) tEl.innerText = `${this.userProfile.collectedRareTapes}/${this.RARE_TAPES_THRESHOLD}`;
    const vEl = document.getElementById('hudVialCount');
    if (vEl) vEl.innerText = this.userProfile.amberVials;
    const tvEl = document.getElementById('touchVialCount');
    if (tvEl) tvEl.innerText = this.userProfile.amberVials;

    const handleBadge = document.getElementById('hudCallsign');
    if (handleBadge) {
      const nameStr = this.userProfile.handle ? this.userProfile.handle.toUpperCase() : "GUEST";
      handleBadge.innerText = `${nameStr}`;
    }

    // Level & XP HUD Elements (Step 4 Hookups)
    const lvlBadge = document.getElementById('hudPlayerLevel');
    if (lvlBadge) lvlBadge.innerText = `LVL ${this.userProfile.level || 1}`;
    const xpText = document.getElementById('hudPlayerXpText');
    const nextXp = this.getXpForNextLevel(this.userProfile.level);
    if (xpText) xpText.innerText = `${this.userProfile.xp || 0}/${nextXp} XP`;
    const xpBar = document.getElementById('hudPlayerXpBar');
    if (xpBar) {
      const xpPct = Math.min(100, Math.floor(((this.userProfile.xp || 0) / nextXp) * 100));
      xpBar.style.width = `${xpPct}%`;
    }

    const storeTokenEl = document.getElementById('storeModalTokenBalance');
    if (storeTokenEl) storeTokenEl.innerText = this.userProfile.casinoTokens;

    const gatedProgressText = document.getElementById('gatedTapeProgress');
    if (gatedProgressText) gatedProgressText.innerText = `${this.userProfile.collectedRareTapes} / ${this.RARE_TAPES_THRESHOLD} TAPES`;
    const gatedBar = document.getElementById('gatedProgressBar');
    if (gatedBar) {
      const pct = Math.min(100, Math.floor((this.userProfile.collectedRareTapes / this.RARE_TAPES_THRESHOLD) * 100));
      gatedBar.style.width = `${pct}%`;
    }
    const gatedStatus = document.getElementById('gatedStatusMessage');
    const gatedBtn = document.getElementById('gatedProceedBtn');
    const isUnlocked = this.userProfile.collectedRareTapes >= this.RARE_TAPES_THRESHOLD;
    if (gatedStatus) {
      gatedStatus.innerText = isUnlocked
        ? "SIGNAL LOCK CONFIRMED // THE END NIRVANA GATEWAY READY"
        : `ACCESS RESTRICTED // COLLECT ${this.RARE_TAPES_THRESHOLD - this.userProfile.collectedRareTapes} MORE TAPES TO ENTER THE END NIRVANA`;
      gatedStatus.className = isUnlocked
        ? "text-[10px] font-mono text-emerald-400 font-bold mb-3 animate-pulse"
        : "text-[10px] font-mono text-red-400 mb-3";
    }
    if (gatedBtn) {
      gatedBtn.className = isUnlocked
        ? "flex-1 py-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white font-cyber font-bold text-xs rounded cursor-pointer shadow-[0_0_15px_rgba(236,72,153,0.5)] active:scale-95 transition"
        : "flex-1 py-2 bg-neutral-800 text-neutral-500 font-cyber font-bold text-xs rounded cursor-not-allowed";
    }
  },

  switchDimension(dimKey, spawnX, spawnY) {
    if (!this.DIMENSIONS[dimKey]) dimKey = 'underground';
    this.currentDimension = dimKey;
    const cfg = this.DIMENSIONS[dimKey];
    const targetX = spawnX !== undefined ? spawnX : (cfg && cfg.defaultSpawn ? cfg.defaultSpawn.x : 350);
    const targetY = spawnY !== undefined ? spawnY : (cfg && cfg.defaultSpawn ? cfg.defaultSpawn.y : 750);

    if (typeof Combat !== 'undefined' && typeof Combat.clearActiveEffects === 'function') {
      Combat.clearActiveEffects();
    }
    if (typeof Entities !== 'undefined' && Entities && Entities.player) {
      Entities.player.x = targetX;
      Entities.player.y = targetY;
      Entities.player.knockbackVx = 0;
      Entities.player.knockbackVy = 0;
    }
    const badge = document.getElementById('dimensionBadge');
    if (badge && cfg) badge.innerText = `${cfg.name}`;
    if (window.QuestSystem && typeof QuestSystem.recordEvent === 'function') {
      QuestSystem.recordEvent(`visit_${dimKey}`, {});
    }
    this.save();
    if (cfg) this.showToast(`WARPED TO ${cfg.name}! 🌀`);
  },

  warpToNextWorld() {
    this.closeModals();
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('dash');
    }
    const tapes = (this.userProfile && this.userProfile.collectedRareTapes) || 0;
    const keys = Object.keys(this.DIMENSIONS || {});
    const unlocked = keys.filter(k => {
      const cfg = this.DIMENSIONS[k];
      return cfg && (!cfg.requiresTapes || tapes >= cfg.requiresTapes);
    });
    if (unlocked.length === 0) return;
    const curIdx = unlocked.indexOf(this.currentDimension);
    const nextKey = unlocked[(curIdx + 1) % unlocked.length];
    const nextCfg = this.DIMENSIONS[nextKey];
    const spawn = (nextCfg && nextCfg.defaultSpawn) ? nextCfg.defaultSpawn : { x: 350, y: 750 };
    this.switchDimension(nextKey, spawn.x, spawn.y);
  },

  _toastTimer: null,

  showToast(msg) {
    const t = document.getElementById('toastMessage');
    if (!t) return;
    if (this._toastTimer) clearTimeout(this._toastTimer);
    t.innerText = msg;
    t.style.opacity = '1';
    t.style.transform = 'translateY(0)';
    this._toastTimer = setTimeout(() => { 
      t.style.opacity = '0'; 
      t.style.transform = 'translateY(12px)'; 
      this._toastTimer = null;
    }, 2400);
  },

  isModalOpen() {
    const modals = document.querySelectorAll('[id$="Modal"]');
    for (let m of modals) {
      if (m && m.classList && !m.classList.contains('hidden')) return true;
    }
    return false;
  },

  closeModals() {
    document.querySelectorAll('[id$="Modal"]').forEach(m => m.classList.add('hidden'));
    if (this.activeMiniGame && typeof this.activeMiniGame.stop === 'function') {
      this.activeMiniGame.stop();
    }
    this.activeMiniGame = null;
    if (typeof CasinoGame !== 'undefined' && typeof CasinoGame.stop === 'function') {
      CasinoGame.stop();
    }
    if (window.LowlifeDaw && typeof LowlifeDaw.onModalClosed === 'function') {
      LowlifeDaw.onModalClosed();
    }
    if (window.DjDeck && typeof DjDeck.onModalClosed === 'function') {
      DjDeck.onModalClosed();
    }
    if (typeof Input !== 'undefined' && typeof Input.resetKeys === 'function') {
      Input.resetKeys();
    }
    if (typeof Combat !== 'undefined' && typeof Combat.cancelHeldInputs === 'function') {
      Combat.cancelHeldInputs();
    }
  },

  setWardrobeFilter(filterKey) {
    this.activeWardrobeFilter = filterKey || 'all';
    this.renderSkins();
  },

  renderSkins() {
    const list = document.getElementById('skinsList');
    if (!list) return;
    list.innerHTML = '';

    const filteredSkins = this.SKINS_DATA.filter(s => {
      const isUnlocked = this.userProfile.unlockedSkins.includes(s.id);
      if (this.activeWardrobeFilter === 'unlocked') return isUnlocked;
      if (this.activeWardrobeFilter === 'store') return !isUnlocked && typeof s.price === 'number';
      return true;
    });

    filteredSkins.forEach(s => {
      const isUnlocked = this.userProfile.unlockedSkins.includes(s.id);
      const isEquipped = this.userProfile.activeSkin === s.id;
      const item = document.createElement('div');
      item.className = `p-2.5 rounded border flex justify-between items-center gap-2 ${isEquipped ? 'border-[#00f0ff] bg-[#00f0ff]/10' : (isUnlocked ? 'border-neutral-700 bg-black/60' : 'border-neutral-800 bg-neutral-950/90')}`;
      
      const badgeColor = s.rarity === 'mythic' ? 'text-amber-400 border-amber-400' : s.rarity === 'legendary' ? 'text-purple-400 border-purple-400' : s.rarity === 'epic' ? 'text-cyan-400 border-cyan-400' : 'text-neutral-400 border-neutral-700';

      let actionHtml = '';
      if (isUnlocked) {
        actionHtml = isEquipped
          ? '<span class="text-[10px] text-[#00f0ff] font-cyber font-bold px-2">EQUIPPED</span>'
          : `<button onclick="State.userProfile.activeSkin='${s.id}';State.save();State.renderSkins();State.showToast('EQUIPPED ${s.name.replace(/'/g, "\\'")}');" class="px-2.5 py-1 bg-neutral-800 text-white rounded text-xs hover:bg-[#00f0ff] hover:text-black font-cyber transition">EQUIP</button>`;
      } else if (typeof s.price === 'number') {
        const canAfford = this.userProfile.casinoTokens >= s.price;
        actionHtml = `<button onclick="State.buySkin('${s.id}')" class="px-2.5 py-1 rounded text-xs font-cyber font-bold transition ${canAfford ? 'bg-amber-500 text-black hover:bg-amber-400' : 'bg-neutral-900 text-amber-500/60 border border-amber-500/30'}">BUY ${s.price}🪙</button>`;
      } else if (s.reqLevel) {
        actionHtml = `<span class="text-[10px] text-purple-400 font-mono">[LVL ${s.reqLevel}]</span>`;
      } else {
        actionHtml = '<span class="text-[10px] text-neutral-600 font-mono">[VAULT/BOSS]</span>';
      }

      item.innerHTML = `
        <div class="flex items-center gap-2.5">
          <div class="w-6 h-6 rounded flex items-center justify-center border shrink-0" style="background-color: ${s.coat}; border-color: ${s.visor}">
            <div class="w-2.5 h-1 rounded" style="background-color: ${s.visor}"></div>
          </div>
          <div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="font-cyber font-bold text-white text-xs">${s.name}</span>
              <span class="text-[8px] font-mono uppercase px-1 py-0.2 border rounded ${badgeColor}">${s.rarity}</span>
            </div>
            <div class="text-[10px] text-neutral-400 leading-tight">${s.desc}</div>
          </div>
        </div>
        <div class="shrink-0">
          ${actionHtml}
        </div>
      `;
      list.appendChild(item);
    });
  },

  renderBlackMarketStore() {
    const container = document.getElementById('blackMarketStoreList');
    const tokenEl = document.getElementById('storeModalTokenBalance');
    if (tokenEl) tokenEl.innerText = this.userProfile.casinoTokens;
    if (!container) return;

    const storeSkins = this.SKINS_DATA.filter(s => typeof s.price === 'number');
    container.innerHTML = storeSkins.map(s => {
      const isUnlocked = this.userProfile.unlockedSkins.includes(s.id);
      const isEquipped = this.userProfile.activeSkin === s.id;
      const canAfford = this.userProfile.casinoTokens >= s.price;
      const badgeColor = s.rarity === 'mythic' ? 'text-amber-400 border-amber-400' : s.rarity === 'legendary' ? 'text-purple-400 border-purple-400' : s.rarity === 'epic' ? 'text-cyan-400 border-cyan-400' : 'text-neutral-400 border-neutral-700';

      return `
        <div class="p-2.5 rounded border flex justify-between items-center gap-2 ${isUnlocked ? 'border-emerald-500/40 bg-emerald-950/10' : 'border-neutral-800 bg-black/70'}">
          <div class="flex items-center gap-2.5">
            <div class="w-7 h-7 rounded flex items-center justify-center border shrink-0" style="background-color: ${s.coat}; border-color: ${s.visor}">
              <div class="w-3 h-1 rounded" style="background-color: ${s.visor}"></div>
            </div>
            <div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-cyber font-bold text-white text-xs">${s.name}</span>
                <span class="text-[8px] font-mono uppercase px-1 py-0.2 border rounded ${badgeColor}">${s.rarity}</span>
              </div>
              <div class="text-[10px] text-neutral-400 leading-tight">${s.desc}</div>
            </div>
          </div>
          <div class="shrink-0">
            ${isUnlocked
              ? (isEquipped
                  ? '<span class="text-[10px] text-[#00f0ff] font-cyber font-bold">EQUIPPED</span>'
                  : `<button onclick="State.buySkin('${s.id}')" class="px-2.5 py-1 bg-neutral-800 text-white rounded text-xs hover:bg-[#00f0ff] hover:text-black font-cyber transition">EQUIP</button>`)
              : `<button onclick="State.buySkin('${s.id}')" class="px-2.5 py-1 rounded text-xs font-cyber font-bold transition ${canAfford ? 'bg-amber-500 text-black hover:bg-amber-400' : 'bg-neutral-900 text-amber-500/60 border border-amber-500/30'}">${s.price} 🪙</button>`
            }
          </div>
        </div>
      `;
    }).join('');
  },

  // =========================================================================
  // BALANCED ARCADE SCORE -> XP & TOKEN PROGRESSION ENGINE
  // Ratio: 25 Score = 1 XP (+35 XP Stage/Wave Clear Bonus)
  //   - Lowlife Galaga: Uncapped XP directly scaling with score across 300 waves
  //     (e.g., 5,000 pts = 200 XP; 25,000 pts = 1,000 XP; 100,000 pts = 4,000 XP)
  //   - Classic Retro Single-Stage Cabinets: Capped at 180 XP/run
  // =========================================================================
  calculateArcadeRewards(score = 0, stageCleared = false, game = "") {
    const cleanScore = Math.max(0, Math.floor(score || 0));
    const label = (game || (this.activeMiniGame && this.activeMiniGame === window.VoidInvaders ? "LOWLIFE GALAGA" : "")).toString().toLowerCase();
    const isGalaga = label.includes('galaga') || label.includes('void');

    const baseXp = Math.floor(cleanScore / 25);
    const clearXp = stageCleared ? 35 : 0;
    // Galaga XP is uncapped, directly connected to score at a 25:1 ratio
    const xp = cleanScore > 0
      ? (isGalaga ? Math.max(2, baseXp + clearXp) : Math.min(180, Math.max(2, baseXp + clearXp)))
      : 0;

    const baseTokens = Math.floor(cleanScore / 80);
    const clearTokens = stageCleared ? 15 : 0;
    const tokens = isGalaga
      ? Math.min(100, baseTokens + clearTokens)
      : Math.min(45, baseTokens + clearTokens);

    return { score: cleanScore, xp, tokens };
  },

  awardArcadeRewards(gameLabel, score = 0, stageCleared = false) {
    const rewards = this.calculateArcadeRewards(score, stageCleared, gameLabel);
    if (rewards.tokens > 0) {
      this.addTokens(rewards.tokens);
    }
    if (rewards.xp > 0) {
      this.addXp(rewards.xp, `${gameLabel} [${rewards.score} PTS]`);
    }
    if (rewards.xp > 0 || rewards.tokens > 0) {
      this.showToast(`${gameLabel}: ${rewards.score} PTS → +${rewards.xp} XP${rewards.tokens > 0 ? ` & +${rewards.tokens}🪙` : ''}! 🕹️⚡`);
    }
    this.save();
    return rewards;
  },

  attemptGateWarp(forceOverride = false) {
    if (this.userProfile.collectedRareTapes >= this.RARE_TAPES_THRESHOLD || forceOverride) {
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
      this.closeModals();
      this.switchDimension('horizon', 2700, 3680);
      this.triggerScreenShake(16, 28);
      this.unlockSkin('horizon_celestial');
      this.showToast("ASCENSION COMPLETE // WELCOME TO THE END NIRVANA! ✨👑");
    } else {
      this.showToast(`ACCESS DENIED: NEED ${this.RARE_TAPES_THRESHOLD - this.userProfile.collectedRareTapes} MORE TAPES!`);
    }
  },

  // =========================================================================
  // SPOTIFY, APPLE MUSIC & SUPPORTER STREAMING QUESTS ENGINE
  // =========================================================================
  STREAMING_QUESTS: GameCatalogs.STREAMING_QUESTS,

  claimStreamingQuest(questId) {
    const q = this.STREAMING_QUESTS.find(item => item.id === questId);
    if (!q) return;

    if (q.url) {
      window.open(q.url, '_blank', 'noopener,noreferrer');
    }

    this.userProfile.completedStreamingQuests = this.userProfile.completedStreamingQuests || [];
    if (this.userProfile.completedStreamingQuests.includes(questId)) {
      this.showToast(`OPENED ${q.platform} // QUEST ALREADY CLAIMED ✓`);
      return;
    }

    this.userProfile.completedStreamingQuests.push(questId);
    if (q.tokens > 0) this.addTokens(q.tokens);
    if (q.tapes > 0) {
      for (let i = 0; i < q.tapes; i++) this.addRareTape();
    }
    if (q.skinReward) {
      this.unlockSkin(q.skinReward);
      this.userProfile.activeSkin = q.skinReward;
    }
    if (q.xp > 0) {
      this.addXp(q.xp, `${q.platform} QUEST COMPLETE`);
    }

    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('win');
    }
    this.showToast(`QUEST COMPLETE: +${q.xp} XP, +${q.tokens}🪙 & +${q.tapes}📼! 🎧⚡`);
    this.save();

    if (typeof renderStreamingQuestsUI === 'function') renderStreamingQuestsUI();
    if (typeof openDiscographyModal === 'function' && !document.getElementById('discoModal')?.classList.contains('hidden')) {
      openDiscographyModal();
    }
  },

  // =========================================================================
  // DAILY LOGIN REWARDS & DAILY SYNDICATE BOUNTIES
  // =========================================================================
  DAILY_BOUNTIES: GameCatalogs.DAILY_BOUNTIES,

  getTodayDateString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  checkDailyReset() {
    const today = this.getTodayDateString();
    if (this.userProfile.dailyDate !== today) {
      this.userProfile.dailyDate = today;
      this.userProfile.dailyLoginClaimed = false;
      this.userProfile.dailyProgress = { arcade_play: 0, casino_spin: 0, music_switch: 0, combat_kill: 0 };
      this.userProfile.dailyClaimed = [];
      this.save();
    }
  },

  claimDailyLoginBonus() {
    this.checkDailyReset();
    if (this.userProfile.dailyLoginClaimed) {
      this.showToast("DAILY LOGIN DROP ALREADY CLAIMED TODAY ✓");
      return;
    }
    this.userProfile.dailyLoginClaimed = true;
    this.addTokens(50);
    this.addRareTape();
    this.addXp(40, "DAILY LOGIN SUPPLY DROP");
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
    this.showToast("DAILY LOGIN DROP CLAIMED: +50🪙, +40 XP & +1📼! 🎁");
    this.save();
    if (typeof renderDailyBountiesUI === 'function') renderDailyBountiesUI();
  },

  recordDailyAction(actionKey, amount = 1) {
    this.checkDailyReset();
    this.userProfile.dailyProgress = this.userProfile.dailyProgress || {};
    this.userProfile.dailyProgress[actionKey] = (this.userProfile.dailyProgress[actionKey] || 0) + amount;
    this.save();
    if (typeof renderDailyBountiesUI === 'function') renderDailyBountiesUI();
  },

  claimDailyBounty(bountyId) {
    this.checkDailyReset();
    const b = this.DAILY_BOUNTIES.find(item => item.id === bountyId);
    if (!b) return;
    if (this.userProfile.dailyClaimed.includes(bountyId)) return;

    const prog = (this.userProfile.dailyProgress && this.userProfile.dailyProgress[b.actionKey]) || 0;
    if (prog < b.target) {
      this.showToast(`BOUNTY INCOMPLETE (${prog}/${b.target})!`);
      return;
    }

    this.userProfile.dailyClaimed.push(bountyId);
    this.addTokens(b.tokens);
    for (let i = 0; i < b.tapes; i++) this.addRareTape();
    this.addXp(b.xp, `BOUNTY: ${b.title}`);
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
    this.showToast(`BOUNTY CLAIMED: +${b.xp} XP, +${b.tokens}🪙 & +${b.tapes}📼! 🏆`);
    this.save();
    if (typeof renderDailyBountiesUI === 'function') renderDailyBountiesUI();
  },

  // =========================================================================
  // BLACK VAN & PAYPHONE FAST-TRAVEL NETWORK
  // =========================================================================
  FAST_TRAVEL_NODES: GameCatalogs.FAST_TRAVEL_NODES,

  fastTravelTo(nodeId) {
    const node = this.FAST_TRAVEL_NODES.find(n => n.id === nodeId);
    if (!node) return;
    if (node.requiresTapes && this.userProfile.collectedRareTapes < node.requiresTapes) {
      this.showToast(`LOCKED: REQUIRES ${node.requiresTapes} BATTLE CASSETTES (${this.userProfile.collectedRareTapes}/${node.requiresTapes})! 📼`);
      return;
    }
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('dash');
    }
    this.closeModals();
    this.switchDimension(node.dim, node.x, node.y);
    this.triggerScreenShake(8, 14);
  },

  // =========================================================================
  // GLOBAL & SYNDICATE ARCADE + BOSS BOUNTY LEADERBOARDS
  // =========================================================================
  LEADERBOARD_RIVALS: GameCatalogs.LEADERBOARD_RIVALS,

  recordArcadeScore(gameKey, score) {
    const clean = Math.max(0, Math.floor(score || 0));
    this.userProfile.arcadeHighScores = this.userProfile.arcadeHighScores || { voidInvaders: 0, gridRunner: 0, lowlifeLeap: 0 };
    if (clean > (this.userProfile.arcadeHighScores[gameKey] || 0)) {
      this.userProfile.arcadeHighScores[gameKey] = clean;
      this.save();
    }
  },

  getTotalBossKills() {
    const counts = this.userProfile.bossKillCounts || {};
    return Object.values(counts).reduce((sum, v) => sum + (Number(v) || 0), 0);
  },

  getLeaderboardEntries(category = 'voidInvaders') {
    const rivals = (this.LEADERBOARD_RIVALS[category] || []).map(r => ({ ...r, isPlayer: false }));
    let playerScore = 0;
    if (category === 'bossBounties') {
      playerScore = this.getTotalBossKills();
    } else {
      playerScore = (this.userProfile.arcadeHighScores && this.userProfile.arcadeHighScores[category]) || 0;
    }

    const playerEntry = {
      handle: (this.userProfile.handle || 'YOU (OPERATIVE)').toUpperCase(),
      level: this.userProfile.level || 1,
      score: playerScore,
      badge: '⚡ YOU',
      isPlayer: true
    };

    const combined = [...rivals, playerEntry].sort((a, b) => b.score - a.score);
    return combined.map((item, idx) => ({ ...item, rank: idx + 1 }));
  },

  // =========================================================================
  // CUSTOM CYBERPUNK "PLAYER ID PASS" GENERATOR (600x800 HOLOGRAPHIC PNG)
  // =========================================================================
  renderPlayerIdCardCanvas(canvasEl) {
    const c = canvasEl || document.getElementById('idPassCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    c.width = 600;
    c.height = 780;

    const skinId = this.userProfile.activeSkin || 'enforcer';
    const skin = this.SKINS_DATA.find(s => s.id === skinId) || this.SKINS_DATA[0];
    const handle = (this.userProfile.handle || 'OPERATIVE_777').toUpperCase();
    const lvl = this.userProfile.level || 1;
    const tapes = this.userProfile.collectedRareTapes || 0;
    const tokens = this.userProfile.casinoTokens || 0;
    const bossKills = this.getTotalBossKills();
    const hs = this.userProfile.arcadeHighScores || { voidInvaders: 0, gridRunner: 0, lowlifeLeap: 0 };
    const topArcade = Math.max(hs.voidInvaders || 0, hs.gridRunner || 0, hs.lowlifeLeap || 0);
    const activeTrackCfg = (window.AudioEngine && AudioEngine.TRACK_CATALOG && AudioEngine.TRACK_CATALOG[AudioEngine.bgmVersion])
      ? AudioEngine.TRACK_CATALOG[AudioEngine.bgmVersion]
      : { title: '"DANCING" (8-BIT MASTER)' };

    // 1. Deep Obsidian & Neon Gradient Background
    const bgGrad = ctx.createLinearGradient(0, 0, 600, 780);
    bgGrad.addColorStop(0, '#07090f');
    bgGrad.addColorStop(0.5, '#111626');
    bgGrad.addColorStop(1, '#090b12');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 600, 780);

    // Subtle Cyber Grid
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 600; x += 30) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 780); ctx.stroke();
    }
    for (let y = 0; y < 780; y += 30) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(600, y); ctx.stroke();
    }

    // Outer Holographic Frame
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, 568, 748);
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 24, 552, 732);

    // Header Banner
    ctx.fillStyle = '#0c1220';
    ctx.fillRect(28, 28, 544, 82);
    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 13px "Share Tech Mono", monospace';
    ctx.fillText('CLUB LOWLIFE // WORLD.EXE II // OFFICIAL SYNDICATE PASS', 46, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Chakra Petch", sans-serif';
    ctx.fillText('OPERATIVE CREDENTIAL // 777', 46, 92);

    // 2. Left Column: Pixel Character Portrait Box
    ctx.fillStyle = '#06080e';
    ctx.fillRect(44, 132, 180, 210);
    ctx.strokeStyle = skin.visor || '#00f0ff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(44, 132, 180, 210);

    // Glow Halo behind character
    const radGrad = ctx.createRadialGradient(134, 235, 10, 134, 235, 75);
    radGrad.addColorStop(0, (skin.visor || '#00f0ff') + '44');
    radGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = radGrad;
    ctx.fillRect(46, 134, 176, 206);

    // Draw Scaled Pixel Avatar
    ctx.save();
    ctx.translate(92, 168);
    ctx.scale(3.2, 3.2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.ellipse(13, 37, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = skin.pants || '#0f172a';
    ctx.fillRect(5, 26, 6, 11); ctx.fillRect(15, 26, 6, 11);
    ctx.fillStyle = '#000';
    ctx.fillRect(4, 34, 7, 4); ctx.fillRect(15, 34, 7, 4);
    ctx.fillStyle = skin.coat || '#090b10';
    ctx.fillRect(3, 12, 20, 18);
    ctx.fillStyle = skin.trim || '#00f0ff';
    ctx.fillRect(3, 12, 3, 18); ctx.fillRect(20, 12, 3, 18);
    ctx.fillStyle = '#090b10';
    ctx.beginPath(); ctx.arc(13, 7, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = skin.visor || '#00f0ff';
    ctx.fillRect(8, 6, 10, 3);
    ctx.restore();

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px "Share Tech Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`RARITY: ${(skin.rarity || 'COMMON').toUpperCase()}`, 134, 330);
    ctx.textAlign = 'left';

    // 3. Right Column: Identity & Level Telemetry
    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 12px "Share Tech Mono", monospace';
    ctx.fillText('CALLSIGN // HANDLE', 246, 152);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Chakra Petch", sans-serif';
    ctx.fillText(handle, 246, 184);

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 15px "Share Tech Mono", monospace';
    ctx.fillText(`SECURITY CLEARANCE: LEVEL ${lvl}`, 246, 214);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px "Share Tech Mono", monospace';
    ctx.fillText('EQUIPPED CHASSIS:', 246, 246);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px "Chakra Petch", sans-serif';
    ctx.fillText(skin.name || 'THE NEW ERA ENFORCER', 246, 266);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px "Share Tech Mono", monospace';
    ctx.fillText('ACTIVE SOUNDTRACK:', 246, 298);
    ctx.fillStyle = '#ec4899';
    ctx.font = 'bold 13px "Share Tech Mono", monospace';
    ctx.fillText(activeTrackCfg.title, 246, 318);

    // 4. Stats Matrix (4 Cards)
    const stats = [
      { label: 'BATTLE CASSETTES', val: `${tapes} / ${this.RARE_TAPES_THRESHOLD} 📼`, col: '#facc15' },
      { label: 'SOUND TOKENS', val: `${tokens} 🪙`, col: '#4ade80' },
      { label: 'BOSSES VANQUISHED', val: `${bossKills} 💀`, col: '#ff003c' },
      { label: 'TOP ARCADE SCORE', val: `${topArcade} PTS 🕹️`, col: '#00f0ff' }
    ];

    stats.forEach((st, idx) => {
      const colIdx = idx % 2;
      const rowIdx = Math.floor(idx / 2);
      const bx = 44 + colIdx * 262;
      const by = 366 + rowIdx * 96;

      ctx.fillStyle = '#0c111d';
      ctx.fillRect(bx, by, 248, 82);
      ctx.strokeStyle = st.col;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, 248, 82);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px "Share Tech Mono", monospace';
      ctx.fillText(st.label, bx + 16, by + 28);

      ctx.fillStyle = st.col;
      ctx.font = 'bold 22px "Chakra Petch", sans-serif';
      ctx.fillText(st.val, bx + 16, by + 62);
    });

    // 5. Studio Hardware Relics & Streaming Badges
    ctx.fillStyle = '#0c111d';
    ctx.fillRect(44, 566, 512, 86);
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(44, 566, 512, 86);

    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 12px "Share Tech Mono", monospace';
    ctx.fillText('UNLOCKED RELICS & STREAMING VERIFICATION', 60, 592);

    const relicNames = (this.userProfile.unlockedRelics || []).map(rId => {
      const rObj = this.STUDIO_GEAR_DATA.find(g => g.id === rId);
      return rObj ? `${rObj.icon} ${rObj.name}` : rId;
    });
    const questCount = (this.userProfile.completedStreamingQuests || []).length;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px "Share Tech Mono", monospace';
    ctx.fillText(
      relicNames.length > 0 ? relicNames.slice(0, 2).join('  •  ') : 'NO HARDWARE RELICS MOUNTED YET',
      60,
      618
    );
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`VERIFIED STREAMING QUESTS: ${questCount} / ${this.STREAMING_QUESTS.length} COMPLETED`, 60, 640);

    // 6. Footer Barcode & Share Link
    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 14px "Chakra Petch", sans-serif';
    ctx.fillText('PLAY & STREAM AT: CLUBLOWLIFE777.GITHUB.IO/CLUB-LOWLIFE-WORLD.EXE-II', 44, 695);
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 11px "Share Tech Mono", monospace';
    ctx.fillText(`ISSUED: ${this.getTodayDateString()}  //  @OMGLOWLIFE  //  MILWAUKEE UNDERGROUND`, 44, 720);

    // Barcode stripes
    ctx.fillStyle = '#00f0ff';
    for (let b = 0; b < 36; b++) {
      const w = (b % 3 === 0) ? 4 : 2;
      ctx.fillRect(410 + b * 4, 705, w, 24);
    }
  },

  downloadPlayerIdCard() {
    const c = document.getElementById('idPassCanvas');
    if (!c) return;
    this.renderPlayerIdCardCanvas(c);
    try {
      const link = document.createElement('a');
      const handle = (this.userProfile.handle || 'OPERATIVE').toUpperCase();
      link.download = `CLUB_LOWLIFE_ID_${handle}.png`;
      link.href = c.toDataURL('image/png');
      link.click();
      this.showToast("DOWNLOADED HOLOGRAPHIC SYNDICATE ID PASS (.PNG)! 🪪✨");
    } catch (e) {
      this.showToast("RIGHT-CLICK OR LONG-PRESS CARD IMAGE TO SAVE! 🪪");
    }
  },

  copyPlayerStatsFlex() {
    const handle = (this.userProfile.handle || 'OPERATIVE_777').toUpperCase();
    const lvl = this.userProfile.level || 1;
    const tapes = this.userProfile.collectedRareTapes || 0;
    const bossKills = this.getTotalBossKills();
    const hs = this.userProfile.arcadeHighScores || {};
    const topArcade = Math.max(hs.voidInvaders || 0, hs.gridRunner || 0, hs.lowlifeLeap || 0);
    const text = `🪪 CLUB LOWLIFE // WORLD.EXE II\nOperative: ${handle} [LVL ${lvl}]\n📼 ${tapes}/${this.RARE_TAPES_THRESHOLD} Cassettes | 💀 ${bossKills} Bosses | 🕹️ ${topArcade} Arcade High Score\nEnter the world: https://clublowlife777.github.io/Club-Lowlife-World.EXE-II/`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        this.showToast("COPIED SYNDICATE FLEX TO CLIPBOARD! 📋⚡");
      }).catch(() => {
        this.showToast("STATS READY TO SHARE! ⚡");
      });
    } else {
      this.showToast("STATS READY TO SHARE! ⚡");
    }
  }
};

window.State = State;
