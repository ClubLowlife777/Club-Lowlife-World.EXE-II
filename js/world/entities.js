/**
 * CLUB LOWLIFE // ENTITY MANAGEMENT, ESCALATING WORLD BOSSES & COMBAT AI
 * File: js/world/entities.js
 * Expansion API: Entities.registerBoss(tpl), registerEnemyArchetype(dim, tier, tpl),
 *                registerFriendlyNpc(dim, npcDef), registerGarrisonSpot(dim, spot)
 */

const _entData = (typeof window !== 'undefined' && window.WorldEntitiesData) ? window.WorldEntitiesData : {};

const Entities = {
  player: {
    x: 350, y: 750, width: 26, height: 38,
    direction: 'down',
    baseSpeed: 5.6,
    sprintSpeed: 8.8,
    hp: 100, maxHp: 100,
    iFrames: 0,
    knockbackVx: 0, knockbackVy: 0,
    isMoving: false, animTimer: 0,
    danceTimer: 0, safeZoneRegenTimer: 0
  },

  // Data-driven catalogs loaded from js/data/worldEntitiesData.js
  BOSS_TEMPLATES: _entData.BOSS_TEMPLATES || {},
  ENEMY_ARCHETYPES: _entData.ENEMY_ARCHETYPES || {},
  GARRISON_HOTSPOTS: _entData.GARRISON_HOTSPOTS || {},
  WASTELAND_GARRISON_HOTSPOTS: (_entData.GARRISON_HOTSPOTS && _entData.GARRISON_HOTSPOTS.wasteland) || [],
  NIRVANA_GARRISON_HOTSPOTS: (_entData.GARRISON_HOTSPOTS && _entData.GARRISON_HOTSPOTS.horizon) || [],
  friendlyNpcs: _entData.FRIENDLY_NPCS || {},

  bossRespawnTimers: {},
  _spawnIntervalId: null,

  registerBoss(tpl) {
    if (!tpl || !tpl.id) return null;
    this.BOSS_TEMPLATES[tpl.id] = tpl;
    return this.spawnSingleBoss(tpl.id, false);
  },

  registerEnemyArchetype(dim, tier, tpl) {
    if (!dim || !tier || !tpl) return null;
    this.ENEMY_ARCHETYPES[dim] = this.ENEMY_ARCHETYPES[dim] || { regular: [], mid: [] };
    this.ENEMY_ARCHETYPES[dim][tier] = this.ENEMY_ARCHETYPES[dim][tier] || [];
    this.ENEMY_ARCHETYPES[dim][tier].push(tpl);
    return tpl;
  },

  registerFriendlyNpc(dim, npcDef) {
    if (!dim || !npcDef || !npcDef.id) return null;
    this.friendlyNpcs[dim] = this.friendlyNpcs[dim] || [];
    this.friendlyNpcs[dim].push(npcDef);
    return npcDef;
  },

  registerGarrisonSpot(dim, spot) {
    if (!dim || !spot) return null;
    this.GARRISON_HOTSPOTS[dim] = this.GARRISON_HOTSPOTS[dim] || [];
    this.GARRISON_HOTSPOTS[dim].push(spot);
    const enemy = this.createCombatantObject(spot.x, spot.y, spot.tier === 'mid', dim);
    this.hostileNpcs.push(enemy);
    return enemy;
  },

  // Dossier Section 2: Enemy NPC Scaling (+3.75% HP & damage per level, 0% speed scaling)
  getEnemyLevelScaleMult() {
    if (window.State && typeof State.getEnemyScaleMultiplier === 'function') {
      return State.getEnemyScaleMultiplier();
    }
    const lvl = (window.State && State.userProfile && State.userProfile.level) ? State.userProfile.level : 1;
    return 1 + Math.max(0, lvl - 1) * 0.0375;
  },

  // Returns how many times a specific World Boss has been defeated
  getBossKillCount(bossId) {
    if (!window.State || !State.userProfile) return 0;
    if (!State.userProfile.bossKillCounts || typeof State.userProfile.bossKillCounts !== 'object') {
      State.userProfile.bossKillCounts = {};
    }
    if (typeof State.userProfile.bossKillCounts[bossId] === 'number') {
      return State.userProfile.bossKillCounts[bossId];
    }
    if (Array.isArray(State.userProfile.bossesDefeated) && State.userProfile.bossesDefeated.includes(bossId)) {
      State.userProfile.bossKillCounts[bossId] = 1;
      return 1;
    }
    return 0;
  },

  hostileNpcs: [],
  trainingDummies: [],
  lootPickups: [],

  init() {
    if (window.State && State.userProfile) {
      if (!State.userProfile.bossKillCounts || typeof State.userProfile.bossKillCounts !== 'object') {
        State.userProfile.bossKillCounts = {};
      }
      if (State.userProfile.lastPosition) {
        this.player.x = State.userProfile.lastPosition.x || 350;
        this.player.y = State.userProfile.lastPosition.y || 750;
      }
      if (State.userProfile.lastDimension && State.DIMENSIONS && State.DIMENSIONS[State.userProfile.lastDimension]) {
        State.currentDimension = State.userProfile.lastDimension;
        const cfg = State.DIMENSIONS[State.currentDimension];
        const badge = document.getElementById('dimensionBadge');
        if (badge && cfg) badge.innerText = `${cfg.name}`;
      } else {
        State.currentDimension = 'underground';
      }

      // Rescue spawned position if out-of-bounds or overlapping walls (e.g. across map redesigns)
      const activeCfg = State.DIMENSIONS ? State.DIMENSIONS[State.currentDimension] : null;
      if (activeCfg && window.Dimensions) {
        const activeObs = typeof Dimensions.getActiveObstacles === 'function' ? Dimensions.getActiveObstacles() : [];
        const activeDoors = typeof Dimensions.getActiveDestructibleDoors === 'function'
          ? Dimensions.getActiveDestructibleDoors(State.currentDimension, true)
          : [];
        const px = Number(this.player.x);
        const py = Number(this.player.y);
        const outOfBounds = !Number.isFinite(px) || !Number.isFinite(py) ||
          px < 40 || py < 40 || px + this.player.width > activeCfg.width - 40 || py + this.player.height > activeCfg.height - 40;
        const pBox = { x: px, y: py, width: this.player.width || 26, height: this.player.height || 38 };
        const overlapsRect = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
        const blockedByWall = activeObs.some(o => overlapsRect(pBox, o)) || activeDoors.some(d => overlapsRect(pBox, d));
        if (outOfBounds || blockedByWall) {
          this.player.x = activeCfg.defaultSpawn ? activeCfg.defaultSpawn.x : 350;
          this.player.y = activeCfg.defaultSpawn ? activeCfg.defaultSpawn.y : 750;
          State.userProfile.lastPosition = { x: this.player.x, y: this.player.y };
        }
      }
      if (typeof State.getPlayerMaxHp === 'function') {
        this.player.maxHp = State.getPlayerMaxHp();
        this.player.hp = this.player.maxHp;
      }
    }

    if (window.Dimensions && window.State && State.userProfile && Array.isArray(State.userProfile.chestsOpened)) {
      const allChests = typeof Dimensions.getAllChests === 'function' ? Dimensions.getAllChests() : [];
      allChests.forEach(c => {
        if (State.userProfile.chestsOpened.includes(c.id)) c.opened = true;
      });
    }

    const dummySeeds = Array.isArray(_entData.TRAINING_DUMMIES) ? _entData.TRAINING_DUMMIES : [];
    this.trainingDummies = dummySeeds.map(d => ({ ...d }));

    this.updatePlayerHealthUI();
    this.spawnWastelandBosses();
    this.spawnGarrisonHotspots();

    const combatAreaIds = (window.Dimensions && typeof Dimensions.getCombatAreaIds === 'function')
      ? Dimensions.getCombatAreaIds()
      : ['wasteland', 'horizon'];

    combatAreaIds.forEach(dimId => {
      const area = (window.Dimensions && typeof Dimensions.getArea === 'function') ? Dimensions.getArea(dimId) : null;
      const count = (area && typeof area.initialAmbientEnemies === 'number') ? area.initialAmbientEnemies : 12;
      for (let i = 0; i < count; i++) {
        this.spawnWastelandCombatant(true, dimId);
      }
    });

    if (this._spawnIntervalId) clearInterval(this._spawnIntervalId);
    this._spawnIntervalId = setInterval(() => {
      const ids = (window.Dimensions && typeof Dimensions.getCombatAreaIds === 'function')
        ? Dimensions.getCombatAreaIds()
        : ['wasteland', 'horizon'];
      ids.forEach(dimId => this.spawnWastelandCombatant(false, dimId));
    }, 8000);
  },

  // Spawns or Respawns a single World Boss scaled by Player Level AND Prior Defeat Count
  spawnSingleBoss(bossId, isRespawn = false) {
    const t = this.BOSS_TEMPLATES[bossId];
    if (!t) return;

    this.hostileNpcs = this.hostileNpcs.filter(n => n.id !== bossId);

    const kills = this.getBossKillCount(bossId);
    const playerLevelScale = this.getEnemyLevelScaleMult();

    // Bosses gain +45% compounding Max HP and +25% attack damage per prior defeat
    const bossKillHpMult = Math.pow(1.45, kills);
    const bossKillDmgMult = 1 + (kills * 0.25);

    const scaledHp = Math.round(t.baseHp * playerLevelScale * bossKillHpMult);
    const markSuffix = kills > 0 ? ` [MK ${kills + 1}]` : '';
    const displayName = t.isMultiPhase ? `${t.baseName} // PHASE I${markSuffix}` : `${t.baseName}${markSuffix}`;

    const bossObj = {
      id: t.id,
      dim: t.dim || 'wasteland',
      tier: 'boss',
      baseName: t.baseName,
      name: displayName,
      phase: 1,
      maxPhases: t.maxPhases || 1,
      phaseBaseHp: scaledHp,
      isMultiPhase: !!t.isMultiPhase,
      x: t.x, y: t.y, width: t.width, height: t.height,
      hp: scaledHp, maxHp: scaledHp, speed: t.speed,
      dmgMult: bossKillDmgMult,
      killTier: kills,
      alive: true, state: 'peaceful', aggroTimer: 0, attackCooldown: 0,
      knockbackVx: 0, knockbackVy: 0,
      coat: t.coat, visor: t.visor, pants: t.pants
    };
    this.hostileNpcs.push(bossObj);

    if (isRespawn && window.State && State.currentDimension === (t.dim || 'wasteland')) {
      State.showToast(`⚠️ REINFORCEMENT ARRIVED: ${displayName}!`);
    }
    return bossObj;
  },

  spawnWastelandBosses() {
    this.hostileNpcs = this.hostileNpcs.filter(n => n.tier !== 'boss');
    Object.keys(this.BOSS_TEMPLATES).forEach(bossId => {
      this.spawnSingleBoss(bossId, false);
    });
  },

  scheduleBossRespawn(bossId) {
    if (this.bossRespawnTimers[bossId]) {
      clearTimeout(this.bossRespawnTimers[bossId]);
    }
    this.bossRespawnTimers[bossId] = setTimeout(() => {
      delete this.bossRespawnTimers[bossId];
      this.spawnSingleBoss(bossId, true);
    }, 45000);
  },

  createCombatantObject(spawnX, spawnY, isMidTier, dim = 'wasteland') {
    const scale = this.getEnemyLevelScaleMult();
    const tier = isMidTier ? 'mid' : 'regular';
    const dimArch = this.ENEMY_ARCHETYPES[dim] || this.ENEMY_ARCHETYPES.wasteland || {};
    const fallbackPool = this.ENEMY_ARCHETYPES.wasteland && this.ENEMY_ARCHETYPES.wasteland[tier];
    const pool = (Array.isArray(dimArch[tier]) && dimArch[tier].length > 0) ? dimArch[tier] : (fallbackPool || []);
    const tpl = pool.length > 0
      ? pool[Math.floor(Math.random() * pool.length)]
      : { type: 'patrol', name: 'DRIFTER', coat: '#334155', visor: '#ff003c', pants: '#1e293b', hp: 90, speed: 2.8 };
    const scaledHp = Math.round(tpl.hp * scale);
    return {
      id: Math.random().toString(36).substr(2, 9),
      dim, tier, name: tpl.name, type: tpl.type,
      x: spawnX, y: spawnY,
      width: isMidTier ? 32 : 24,
      height: isMidTier ? 44 : 36,
      hp: scaledHp, maxHp: scaledHp, speed: tpl.speed,
      coat: tpl.coat, visor: tpl.visor, pants: tpl.pants,
      alive: true, state: 'peaceful', aggroTimer: 0, attackCooldown: 0,
      knockbackVx: 0, knockbackVy: 0,
      dir: ['up', 'down', 'left', 'right'][Math.floor(Math.random() * 4)],
      moveTimer: (isMidTier ? 30 : 25) + Math.floor(Math.random() * (isMidTier ? 40 : 45))
    };
  },

  spawnGarrisonHotspots() {
    Object.keys(this.GARRISON_HOTSPOTS).forEach(dimId => {
      const spots = this.GARRISON_HOTSPOTS[dimId];
      if (!Array.isArray(spots)) return;
      spots.forEach(spot => {
        this.hostileNpcs.push(this.createCombatantObject(spot.x, spot.y, spot.tier === 'mid', dimId));
      });
    });
  },

  isPointInSafeZone(x, y, dim = 'wasteland') {
    if (window.Dimensions && typeof Dimensions.isPointInSafeZone === 'function') {
      return Dimensions.isPointInSafeZone(x, y, dim);
    }
    return false;
  },

  isNpcOnScreen(n, margin = 20) {
    if (!window.camera) return true;
    const cx = n.x + (n.width || 24) / 2;
    const cy = n.y + (n.height || 36) / 2;
    return (
      cx >= window.camera.x + margin &&
      cx <= window.camera.x + window.camera.width - margin &&
      cy >= window.camera.y + margin &&
      cy <= window.camera.y + window.camera.height - margin
    );
  },

  spawnWastelandCombatant(force = false, targetDim = 'wasteland') {
    if (!force && (!window.State || State.currentDimension !== targetDim)) return;

    const area = (window.Dimensions && typeof Dimensions.getArea === 'function') ? Dimensions.getArea(targetDim) : null;
    const maxCap = (area && typeof area.maxAmbientEnemies === 'number') ? area.maxAmbientEnemies : 38;
    if (maxCap <= 0) return;

    const livingRegularAndMid = this.hostileNpcs.filter(n => n.alive && n.tier !== 'boss' && (n.dim || 'wasteland') === targetDim);
    if (livingRegularAndMid.length >= maxCap) return;

    const p = this.player;
    const obstacles = (window.Dimensions && typeof Dimensions.getActiveObstacles === 'function')
      ? Dimensions.getActiveObstacles(targetDim)
      : [];
    const dimCfg = (window.State && State.DIMENSIONS && State.DIMENSIONS[targetDim]) ? State.DIMENSIONS[targetDim] : null;
    const mapW = dimCfg ? dimCfg.width : 5400;
    const mapH = dimCfg ? dimCfg.height : 4000;

    let spawnX = 0, spawnY = 0;
    let validSpawn = false;
    let attempts = 0;

    while (!validSpawn && attempts < 25) {
      spawnX = 250 + Math.random() * (mapW - 500);
      spawnY = 250 + Math.random() * (mapH - 500);

      const distToPlayer = (window.State && State.currentDimension === targetDim) ? Math.hypot(spawnX - p.x, spawnY - p.y) : 9999;
      const inSafeZone = this.isPointInSafeZone(spawnX, spawnY, targetDim);
      const testBox = { x: spawnX - 10, y: spawnY - 10, width: 52, height: 64 };

      let insideWall = false;
      for (let o of obstacles) {
        if (
          testBox.x < o.x + o.width &&
          testBox.x + testBox.width > o.x &&
          testBox.y < o.y + o.height &&
          testBox.y + testBox.height > o.y
        ) {
          insideWall = true;
          break;
        }
      }

      if (distToPlayer > 520 && !inSafeZone && !insideWall) {
        validSpawn = true;
      }
      attempts++;
    }

    if (!validSpawn) return;

    const isMidTier = Math.random() < 0.42;
    this.hostileNpcs.push(this.createCombatantObject(spawnX, spawnY, isMidTier, targetDim));
  },

  damageNpc(npc, amount, knockDirOrAngle, hitWeight = 1.0, isSecondaryPhysics = false) {
    if (!npc || !npc.alive) return;

    // Lazy-init poise & combat feel state
    if (typeof npc.maxPoise !== 'number' || npc.maxPoise <= 0) {
      npc.maxPoise = npc.tier === 'boss' ? 340 : (npc.tier === 'mid' ? 125 : 55);
      npc.poise = npc.maxPoise;
    }

    // +35% Stagger Vulnerability Bonus on primary follow-up hits
    let finalDmg = Math.max(1, Math.round(amount || 0));
    if (!isSecondaryPhysics && npc.staggerTimer > 0) {
      finalDmg = Math.round(finalDmg * 1.35);
    }

    npc.hp -= finalDmg;
    npc.lastHitTime = Date.now();
    npc.hitSquash = Math.max(npc.hitSquash || 0, Math.min(1.0, 0.45 + (hitWeight || 0.6) * 0.35));
    npc.state = 'aggro';
    npc.aggroTimer = 350;

    // Poise & Guard-Break Check
    if (!isSecondaryPhysics && (!npc.staggerTimer || npc.staggerTimer <= 0) && npc.hp > 0) {
      const poiseDmg = finalDmg * (0.55 + Math.max(0.2, hitWeight || 1.0) * 0.45);
      npc.poise = (npc.poise === undefined ? npc.maxPoise : npc.poise) - poiseDmg;
      if (npc.poise <= 0) {
        npc.staggerTimer = npc.tier === 'boss' ? 75 : 105;
        npc.poise = npc.maxPoise;
        npc.windupTimer = 0;
        npc.windupType = null;
        if (window.AudioEngine && typeof AudioEngine.playImpactSfx === 'function') {
          AudioEngine.playImpactSfx('guard_break');
        }
        if (window.Combat) {
          Combat.triggerHitStop(5);
          Combat.addStylePoints(20, 1);
          Combat.spawnHitSparks(npc.x + npc.width / 2, npc.y + npc.height / 2, '#facc15', 16);
          Combat.spawnDamageNumber(npc.x + npc.width / 2, npc.y - 22, '💥 GUARD BREAK!', '#facc15', true);
        }
        if (window.camera && typeof window.camera.triggerPunch === 'function') {
          window.camera.triggerPunch(0, 0, 6, 0.045);
        }
      }
    }

    // Layered impact audio (skip on secondary physics to avoid double-stacking with wall_slam SFX)
    if (!isSecondaryPhysics && window.AudioEngine && typeof AudioEngine.playImpactSfx === 'function') {
      AudioEngine.playImpactSfx(npc.hp <= 0 ? 'kill' : (hitWeight >= 1.4 ? 'heavy' : 'light'));
    }

    // Weighted vector knockback (supports legacy cardinal strings OR radian angle)
    if (hitWeight > 0 && knockDirOrAngle !== null && knockDirOrAngle !== undefined) {
      const baseForce = (npc.tier === 'boss' ? 2.8 : (npc.tier === 'mid' ? 6.2 : 9.8));
      const weightMult = isSecondaryPhysics ? Math.min(1.15, Math.max(0.45, hitWeight)) : Math.max(0.35, hitWeight);
      const force = baseForce * weightMult;
      let kx = 0, ky = 0;
      if (typeof knockDirOrAngle === 'number' && Number.isFinite(knockDirOrAngle)) {
        kx = Math.cos(knockDirOrAngle);
        ky = Math.sin(knockDirOrAngle);
      } else if (knockDirOrAngle === 'up') ky = -1;
      else if (knockDirOrAngle === 'down') ky = 1;
      else if (knockDirOrAngle === 'left') kx = -1;
      else if (knockDirOrAngle === 'right') kx = 1;
      if (kx !== 0 || ky !== 0) {
        npc.knockbackVx = kx * force;
        npc.knockbackVy = ky * force;
      }
    }

    if (npc.hp <= 0 && npc.hp !== 99999) {
      // Multi-Phase Escalation for CREATOR (3 Cinematic Phases with MORE HP per phase)
      if (npc.isMultiPhase && npc.maxPhases && (npc.phase || 1) < npc.maxPhases) {
        npc.phase = (npc.phase || 1) + 1;
        const phaseHpMult = npc.phase === 2 ? 1.60 : 2.40;
        const nextMaxHp = Math.round((npc.phaseBaseHp || npc.maxHp) * phaseHpMult);
        npc.maxHp = nextMaxHp;
        npc.hp = nextMaxHp;
        npc.speed = npc.phase === 2 ? 3.85 : 4.30;
        npc.specialCooldown = 45;
        npc.attackCooldown = 25;
        npc.hitFlash = 10;
        npc.staggerTimer = 0;
        npc.poise = npc.maxPoise;
        npc.windupTimer = 0;
        npc.windupType = null;
        npc.coat = npc.phase === 2 ? '#e879f9' : '#facc15';
        npc.visor = npc.phase === 2 ? '#00f0ff' : '#ff003c';
        const roman = npc.phase === 2 ? 'II' : 'III';
        const mkTag = npc.killTier > 0 ? ` [MK ${npc.killTier + 1}]` : '';
        npc.name = `${npc.baseName || 'CREATOR'} // PHASE ${roman}${mkTag}`;

        if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
        if (window.Combat) {
          Combat.triggerHitStop(8);
          Combat.triggerSlowMo(20);
          Combat.explosions.push({
            x: npc.x + npc.width / 2, y: npc.y + npc.height / 2,
            radius: 22, maxRadius: 260,
            color: npc.phase === 2 ? '#ec4899' : '#facc15',
            secondaryColor: '#00f0ff', isSubWaveform: true, life: 34, maxLife: 34
          });
          Combat.spawnHitSparks(npc.x + npc.width / 2, npc.y + npc.height / 2, npc.visor, 26);
          Combat.spawnDebris(npc.x + npc.width / 2, npc.y + npc.height / 2, npc.visor, 18);
          Combat.spawnGroundDecal(npc.x + npc.width / 2, npc.y + npc.height - 4, 'crater', npc.visor, 44);
        }
        if (window.camera && typeof window.camera.triggerPunch === 'function') {
          window.camera.triggerPunch(0, 0, 10, 0.06);
        }
        if (window.State) {
          State.triggerScreenShake(20, 34);
          State.showToast(
            npc.phase === 2
              ? `✨ CREATOR ASCENDS — PHASE II (${nextMaxHp} HP) // NOVA & BLITZ UNLOCKED!`
              : `👑 CREATOR FINAL FORM — PHASE III (${nextMaxHp} HP) // HEAVENLY APOCALYPSE!`
          );
        }
        return;
      }

      npc.alive = false;
      npc.windupTimer = 0;
      npc.windupType = null;
      if (window.Combat) {
        const deathCx = npc.x + npc.width / 2;
        const deathCy = npc.y + npc.height / 2;
        if (typeof Combat.spawnDebris === 'function') {
          Combat.spawnDebris(deathCx, deathCy, npc.visor || '#00f0ff', npc.tier === 'boss' ? 22 : 10);
        }
        if (typeof Combat.spawnGroundDecal === 'function') {
          Combat.spawnGroundDecal(deathCx, npc.y + npc.height - 4, npc.tier === 'boss' ? 'crater' : 'scorch', npc.visor || '#00f0ff', npc.tier === 'boss' ? 48 : 24);
        }
        if (npc.tier === 'boss') {
          Combat.triggerHitStop(10);
          Combat.triggerSlowMo(28);
          if (window.camera && typeof window.camera.triggerPunch === 'function') {
            window.camera.triggerPunch(0, 0, 12, 0.07);
          }
        } else if (hitWeight >= 1.35) {
          Combat.triggerHitStop(4);
          Combat.triggerSlowMo(10);
        }
      }
      const hasHalo = window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_master_bus_halo');
      const haloMult = hasHalo ? 1.25 : 1.0;

      if (window.State && typeof State.recordDailyAction === 'function') {
        State.recordDailyAction('combat_kill', npc.tier === 'boss' ? 3 : 1);
      }

      if (npc.tier === 'boss' && window.State) {
        State.userProfile.bossesDefeated = State.userProfile.bossesDefeated || [];
        State.userProfile.bossKillCounts = State.userProfile.bossKillCounts || {};

        const prevKills = this.getBossKillCount(npc.id);
        const isFirstKill = prevKills === 0 && !State.userProfile.bossesDefeated.includes(npc.id);

        if (!State.userProfile.bossesDefeated.includes(npc.id)) {
          State.userProfile.bossesDefeated.push(npc.id);
        }
        State.userProfile.bossKillCounts[npc.id] = prevKills + 1;

        this.spawnLoot(npc.x + npc.width / 2, npc.y + npc.height / 2, 'boss', npc.id, isFirstKill, prevKills, npc.dim || 'wasteland');

        const baseBossXp = npc.id === 'boss_creator' ? 1200 : 500;
        const bossXpReward = Math.round((baseBossXp + (prevKills * 250)) * haloMult);
        if (typeof State.addXp === 'function') {
          State.addXp(bossXpReward, `${npc.name} DEFEATED`);
        }

        if (isFirstKill) {
          if (npc.id === 'boss_blade_zero') {
            State.unlockVipStem();
          } else if (npc.id === 'boss_chem_enforcer') {
            State.unlockRelic('relic_tape_saturator');
          } else if (npc.id === 'boss_drone_queen') {
            State.unlockRelic('relic_gross_beat');
          } else if (npc.id === 'boss_furnace_warden') {
            State.unlockRelic('relic_sub_woofer');
          } else if (npc.id === 'boss_drain_leviathan') {
            State.unlockRelic('relic_phase_blade');
          } else if (npc.id === 'boss_signal_archon') {
            State.unlockRelic('relic_peak_controller');
          } else if (npc.id === 'boss_seraphim_echo') {
            State.unlockRelic('relic_vampire_limiter');
          } else if (npc.id === 'boss_chorus_valkyrie') {
            State.unlockRelic('relic_arpeggiator');
          } else if (npc.id === 'boss_velvet_cherub') {
            State.unlockRelic('relic_phase_blade');
          } else if (npc.id === 'boss_aether_oracle') {
            State.unlockRelic('relic_master_bus_halo');
          } else if (npc.id === 'boss_creator') {
            State.unlockRelic('relic_master_bus_halo');
            State.unlockSkin('the_creator');
            State.unlockSkin('horizon_celestial');
          }
          State.showToast(`BOSS VANQUISHED: ${npc.name} (+${bossXpReward} XP & FIRST-KILL LOOT)! 🏆`);
        } else {
          State.showToast(`${npc.name} VANQUISHED (+${bossXpReward} XP & BONUS BOUNTY)! REINFORCING IN 45S... 🔥`);
        }

        State.triggerScreenShake(22, 38);
        State.save();

        this.scheduleBossRespawn(npc.id);
      } else {
        this.spawnLoot(npc.x + npc.width / 2, npc.y + npc.height / 2, npc.tier, npc.id, false, 0, npc.dim || 'wasteland');
        if (window.State && typeof State.addXp === 'function') {
          const baseXp = npc.tier === 'mid' ? 65 : 20;
          const xpReward = Math.round(baseXp * haloMult);
          State.addXp(xpReward, `${npc.name} ELIMINATED`);
        }
        if (window.QuestSystem && typeof QuestSystem.recordEvent === 'function') {
          if (npc.questId) QuestSystem.recordEvent('quest_enemy_kill', { questId: npc.questId });
          const enemyDim = npc.dim || 'wasteland';
          if (enemyDim === 'wasteland') QuestSystem.recordEvent('wasteland_kill', {});
          else if (enemyDim === 'horizon') QuestSystem.recordEvent('horizon_kill', {});
        }
      }
    }
  },

  spawnLoot(lx, ly, tier, bossId, isFirstKill = true, prevKills = 0, dim = null) {
    const lootDim = dim || (window.State ? State.currentDimension : 'wasteland');
    const styleMult = (window.Combat && typeof Combat.getStyleTokenMultiplier === 'function')
      ? Combat.getStyleTokenMultiplier()
      : 1.0;
    const hasHalo = window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_master_bus_halo');
    const haloMult = hasHalo ? 1.25 : 1.0;
    const bossTpl = (bossId && this.BOSS_TEMPLATES) ? this.BOSS_TEMPLATES[bossId] : null;
    const baseTokenCount = tier === 'boss'
      ? (((bossTpl && bossTpl.baseTokens) || 25) + prevKills * 10)
      : (tier === 'mid' ? 8 : 3);
    const tokenCount = Math.round(baseTokenCount * styleMult * haloMult);
    for (let i = 0; i < tokenCount; i++) {
      this.lootPickups.push({
        dim: lootDim,
        x: lx + (Math.random() * 44 - 22),
        y: ly + (Math.random() * 44 - 22),
        type: 'coin',
        value: 5,
        radius: 6,
        floatOffset: Math.random() * Math.PI * 2
      });
    }

    if (tier === 'mid' && Math.random() < 0.40) {
      this.lootPickups.push({ dim: lootDim, x: lx, y: ly, type: 'amber_vial', radius: 8, floatOffset: Math.random() * Math.PI * 2 });
    }

    if (tier === 'boss') {
      if (isFirstKill) {
        const tapeCount = (bossTpl && bossTpl.firstKillTapes) || 6;
        for (let t = 0; t < tapeCount; t++) {
          this.lootPickups.push({ dim: lootDim, x: lx + (Math.random() * 56 - 28), y: ly + (Math.random() * 56 - 28), type: 'rare_tape', radius: 9, floatOffset: Math.random() * Math.PI * 2 });
        }
        this.lootPickups.push({ dim: lootDim, x: lx + 15, y: ly, type: 'amber_vial', radius: 8, floatOffset: Math.random() * Math.PI * 2 });
        this.lootPickups.push({ dim: lootDim, x: lx - 15, y: ly, type: 'amber_vial', radius: 8, floatOffset: Math.random() * Math.PI * 2 });

        if (window.State && bossTpl && bossTpl.rewardSkin && typeof State.unlockSkin === 'function') {
          State.unlockSkin(bossTpl.rewardSkin);
        }
      } else {
        const repeatTapes = (bossTpl && bossTpl.repeatKillTapes) || 2;
        for (let t = 0; t < repeatTapes; t++) {
          this.lootPickups.push({ dim: lootDim, x: lx + (Math.random() * 30 - 15), y: ly + (Math.random() * 30 - 15), type: 'rare_tape', radius: 9, floatOffset: Math.random() * Math.PI * 2 });
        }
      }
    } else if (tier === 'mid') {
      if (Math.random() < 0.65) this.lootPickups.push({ dim: lootDim, x: lx, y: ly, type: 'rare_tape', radius: 9, floatOffset: Math.random() * Math.PI * 2 });
    } else if (Math.random() < 0.25) {
      this.lootPickups.push({ dim: lootDim, x: lx, y: ly, type: 'rare_tape', radius: 9, floatOffset: Math.random() * Math.PI * 2 });
    }
  },

  openChest(c) {
    if (window.WorldItems && typeof WorldItems.openChest === 'function') {
      return WorldItems.openChest(c, this.player);
    }
    return false;
  },

  damagePlayer(amount, knockDir) {
    const p = this.player;
    if (p.iFrames > 0) return;

    const hasPeakController = (window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_peak_controller'));
    const finalDamage = hasPeakController ? Math.max(1, Math.round(amount * 0.80)) : amount;

    p.hp = Math.max(0, p.hp - finalDamage);
    p.iFrames = 30;
    if (window.Combat && typeof Combat.onPlayerDamaged === 'function') Combat.onPlayerDamaged();
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('stomp');
    if (window.State) State.triggerScreenShake(8, 14);

    const force = hasPeakController ? 8 : 11;
    if (knockDir === 'up') p.knockbackVy = -force;
    else if (knockDir === 'down') p.knockbackVy = force;
    else if (knockDir === 'left') p.knockbackVx = -force;
    else if (knockDir === 'right') p.knockbackVx = force;

    this.updatePlayerHealthUI();

    if (p.hp <= 0 && window.State) {
      State.showToast("NEURAL LINK CRITICAL // RESPAWNING...");
      setTimeout(() => {
        const cfg = State.DIMENSIONS && State.DIMENSIONS[State.currentDimension];
        p.x = (cfg && cfg.defaultSpawn) ? cfg.defaultSpawn.x : 350;
        p.y = (cfg && cfg.defaultSpawn) ? cfg.defaultSpawn.y : 750;
        p.hp = p.maxHp;
        this.updatePlayerHealthUI();
        State.save();
      }, 1000);
    }
  },

  updatePlayerHealthUI() {
    const bar = document.getElementById('playerHpBar');
    const text = document.getElementById('playerHpText');
    if (bar && text) {
      const pct = Math.max(0, (this.player.hp / this.player.maxHp) * 100);
      bar.style.width = `${pct}%`;
      text.innerText = `${this.player.hp}/${this.player.maxHp}`;
    }
  },

  update() {
    if (window.State && ((typeof State.isModalOpen === 'function' && State.isModalOpen()) || State.activeMiniGame)) {
      return;
    }
    const p = this.player;
    if (p.iFrames > 0) p.iFrames--;
    if (this.trainingDummies) {
      this.trainingDummies.forEach(td => {
        if (td.hitFlash > 0) td.hitFlash--;
        if (td.hitSquash > 0.01) td.hitSquash *= 0.78;
        else td.hitSquash = 0;
      });
    }

    if (window.State && State.userProfile) {
      if (State.userProfile.hyperchargeTimer > 0) State.userProfile.hyperchargeTimer--;
      if (State.userProfile.djOverdriveTimer > 0) State.userProfile.djOverdriveTimer--;
    }

    // Passive Bio-Regen inside Safe Zones (Conner Cade Bonfire & The Rust Sanctuary)
    if (window.State && this.isPointInSafeZone(p.x, p.y, State.currentDimension)) {
      p.safeZoneRegenTimer = (p.safeZoneRegenTimer || 0) + 1;
      if (p.safeZoneRegenTimer % 45 === 0 && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + 2);
        this.updatePlayerHealthUI();
      }
    }

    const activeObs = (window.Dimensions && typeof Dimensions.getActiveObstacles === 'function') 
      ? Dimensions.getActiveObstacles() 
      : [];

    if (Math.abs(p.knockbackVx) > 0.05 || Math.abs(p.knockbackVy) > 0.05) {
      const testBoxX = { x: p.x + p.knockbackVx, y: p.y, width: p.width, height: p.height };
      let hitWallX = false;
      for (let o of activeObs) {
        if (window.Combat && Combat.checkCollision(testBoxX, o)) { hitWallX = true; break; }
      }
      if (hitWallX) {
        p.knockbackVx = -p.knockbackVx * 0.45;
        if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('stomp');
      } else {
        p.x += p.knockbackVx;
      }

      const testBoxY = { x: p.x, y: p.y + p.knockbackVy, width: p.width, height: p.height };
      let hitWallY = false;
      for (let o of activeObs) {
        if (window.Combat && Combat.checkCollision(testBoxY, o)) { hitWallY = true; break; }
      }
      if (hitWallY) {
        p.knockbackVy = -p.knockbackVy * 0.45;
        if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('stomp');
      } else {
        p.y += p.knockbackVy;
      }

      p.knockbackVx *= 0.84;
      p.knockbackVy *= 0.84;
    } else {
      const hasGrossBeat = (window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_gross_beat'));
      const hasDjOverdrive = (window.State && State.userProfile && State.userProfile.djOverdriveTimer > 0);
      const sprintRelicMult = hasGrossBeat ? 1.20 : 1.0;
      const overdriveMult = hasDjOverdrive ? 1.15 : 1.0;

      let currentSpeed = ((window.Input && Input.keys && Input.keys.shift) ? (p.sprintSpeed * sprintRelicMult) : p.baseSpeed) * overdriveMult;
      
      const activeDim = window.State ? State.currentDimension : 'underground';
      if (window.Dimensions && typeof Dimensions.getActiveHazards === 'function') {
        const hazards = Dimensions.getActiveHazards(activeDim);
        const hTypes = Dimensions.HAZARD_TYPES || {};
        hazards.forEach(h => {
          const def = hTypes[h.type];
          if (def && p.x > h.x && p.x < h.x + h.width && p.y > h.y && p.y < h.y + h.height) {
            currentSpeed *= (def.speedMult !== undefined ? def.speedMult : 1.0);
            if (def.damage > 0 && Math.random() < (def.damageChance || 0)) {
              this.damagePlayer(def.damage, def.knockDir || 'down');
            }
          }
        });
      }

      let dx = 0, dy = 0;
      if (window.Input && typeof Input.getMovementVector === 'function') {
        const vec = Input.getMovementVector();
        dx = vec.x;
        dy = vec.y;
      } else if (window.Input && Input.analogVector && Input.analogVector.active) {
        dx = Input.analogVector.x; 
        dy = Input.analogVector.y;
      } else if (window.Input && Input.keys) {
        if (Input.keys.up) dy -= 1;
        if (Input.keys.down) dy += 1;
        if (Input.keys.left) dx -= 1;
        if (Input.keys.right) dx += 1;
        if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
      }

      if (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02) {
        p.isMoving = true;
        p.animTimer++;
        if (Math.abs(dx) > Math.abs(dy)) p.direction = dx > 0 ? 'right' : 'left';
        else p.direction = dy > 0 ? 'down' : 'up';

        const moveSpeed = currentSpeed * ((window.Input && Input.analogVector && Input.analogVector.active) ? Math.min(1, Math.hypot(dx, dy)) : 1);
        const newX = p.x + dx * moveSpeed;
        const newY = p.y + dy * moveSpeed;

        const boxX = { x: newX, y: p.y, width: p.width, height: p.height };
        const boxY = { x: p.x, y: newY, width: p.width, height: p.height };

        let colX = false, colY = false;
        for (let o of activeObs) {
          if (window.Combat && Combat.checkCollision(boxX, o)) colX = true;
          if (window.Combat && Combat.checkCollision(boxY, o)) colY = true;
        }

        if (window.State && window.Dimensions && typeof Dimensions.getActiveDestructibleDoors === 'function') {
          Dimensions.getActiveDestructibleDoors(State.currentDimension, true).forEach(d => {
            if (window.Combat && Combat.checkCollision(boxX, d)) colX = true;
            if (window.Combat && Combat.checkCollision(boxY, d)) colY = true;
          });
        }

        if (!colX) p.x = newX;
        if (!colY) p.y = newY;
      } else {
        p.isMoving = false;
      }
    }

    const cfg = (window.State && State.DIMENSIONS) ? State.DIMENSIONS[State.currentDimension] : null;
    if (cfg) {
      p.x = Math.max(10, Math.min(cfg.width - p.width - 10, p.x));
      p.y = Math.max(10, Math.min(cfg.height - p.height - 10, p.y));
    }

    if (window.State && State.currentDimension === 'retrocade' && p.x > 980 && p.x < 1400 && p.y > 420 && p.y < 740) {
      p.danceTimer++;
      if (p.danceTimer % 150 === 0) {
        const yieldTokens = (State.userProfile && State.userProfile.djOverdriveTimer > 0) ? 2 : 1;
        State.addTokens(yieldTokens);
        if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('coin');
        State.showToast(`DANCE FLOOR GROOVE: +${yieldTokens} TOKEN${yieldTokens > 1 ? 'S (2X OVERDRIVE)' : ''}! 💃`);
      }
    }

    // Active Relic Ability: 808 Master Bus Halo Orbiting Strike
    const inCombatDim = window.State && window.Dimensions && typeof Dimensions.isCombatDimension === 'function'
      ? Dimensions.isCombatDimension(State.currentDimension)
      : false;
    if (window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_master_bus_halo') && inCombatDim) {
      p.haloHitTimer = (p.haloHitTimer || 0) + 1;
      if (p.haloHitTimer >= 20) {
        p.haloHitTimer = 0;
        const orbAngle = Date.now() * 0.0045;
        const orbX = p.x + p.width / 2 + Math.cos(orbAngle) * 58;
        const orbY = p.y + p.height / 2 + Math.sin(orbAngle) * 58;
        const orbDmg = Math.round(28 * (typeof State.getPlayerDamageMultiplier === 'function' ? State.getPlayerDamageMultiplier() : 1));
        for (let hn of this.hostileNpcs) {
          if (hn.alive && (hn.dim || 'wasteland') === State.currentDimension && Math.hypot((hn.x + hn.width / 2) - orbX, (hn.y + hn.height / 2) - orbY) < 62) {
            hn.hitFlash = 4;
            if (window.Combat) {
              Combat.spawnHitSparks(hn.x + hn.width / 2, hn.y + hn.height / 2, '#facc15', 8);
              Combat.spawnDamageNumber(hn.x + hn.width / 2, hn.y - 10, orbDmg, '#facc15', false);
            }
            this.damageNpc(hn, orbDmg, orbX < hn.x ? 'right' : 'left');
            break;
          }
        }
      }
    }

    this.updateHostileAI();
    this.updateLootPickups();

    // Auto-collect quest-gated secret items when player steps onto them
    if (window.QuestSystem && Array.isArray(QuestSystem.activeSecretItems) && window.State) {
      const dimNow = State.currentDimension;
      for (let i = QuestSystem.activeSecretItems.length - 1; i >= 0; i--) {
        const si = QuestSystem.activeSecretItems[i];
        if (si.dim === dimNow && Math.hypot((p.x + p.width / 2) - si.x, (p.y + p.height / 2) - si.y) < 34) {
          QuestSystem.collectSecretItem(si);
        }
      }
    }
  },

  updateHostileAI() {
    if (!window.State || !window.Dimensions || typeof Dimensions.isCombatDimension !== 'function' || !Dimensions.isCombatDimension(State.currentDimension)) return;
    const activeDim = State.currentDimension;
    const p = this.player;
    const enemyDmgScale = this.getEnemyLevelScaleMult();

    const obstacles = (typeof Dimensions.getActiveObstacles === 'function')
      ? Dimensions.getActiveObstacles(activeDim)
      : [];
    const doors = (typeof Dimensions.getActiveDestructibleDoors === 'function')
      ? Dimensions.getActiveDestructibleDoors(activeDim, true)
      : [];

    const playerInSafeZone = this.isPointInSafeZone(p.x, p.y, activeDim);
    const dimCfg = (window.State && State.DIMENSIONS && State.DIMENSIONS[activeDim]) ? State.DIMENSIONS[activeDim] : null;
    const maxBoundX = (dimCfg ? dimCfg.width : 5400) - 60;
    const maxBoundY = (dimCfg ? dimCfg.height : 4000) - 60;

    this.hostileNpcs.forEach(n => {
      if (!n.alive || (n.dim || 'wasteland') !== activeDim) return;
      if (n.hitFlash > 0) n.hitFlash--;
      if (n.hitSquash > 0) n.hitSquash = Math.max(0, n.hitSquash - 0.12);
      if (n.wallSlamCooldown > 0) n.wallSlamCooldown--;
      if (n.chainHitCooldown > 0) n.chainHitCooldown--;
      if ((!n.staggerTimer || n.staggerTimer <= 0) && typeof n.maxPoise === 'number' && n.poise < n.maxPoise) {
        if (Date.now() - (n.lastHitTime || 0) > 2500) {
          n.poise = Math.min(n.maxPoise, n.poise + 0.6);
        }
      }

      const dist = Math.hypot(p.x - n.x, p.y - n.y);
      const onScreen = this.isNpcOnScreen(n, 22);
      const aggroRange = n.tier === 'boss' ? 480 : n.tier === 'mid' ? 330 : 250;

      if (dist < aggroRange && onScreen && n.state === 'peaceful' && !playerInSafeZone) {
        n.state = 'aggro';
        n.aggroTimer = 350;
      }

      if (playerInSafeZone && n.state === 'aggro') {
        n.state = 'peaceful';
        n.windupTimer = 0;
        n.windupType = null;
      }

      const kbSpeed = Math.hypot(n.knockbackVx || 0, n.knockbackVy || 0);
      if (n.state !== 'aggro' && kbSpeed <= 0.18 && dist > 1200 && !(n.staggerTimer > 0) && !(n.hitFlash > 0)) {
        n.isMovingNow = false;
        return;
      }
      if (kbSpeed > 0.18) {
        if (kbSpeed >= 4.5 && n.tier !== 'boss' && n.windupTimer > 0) {
          n.windupTimer = 0;
          n.windupType = null;
          n.attackCooldown = Math.max(n.attackCooldown || 0, 20);
        }
        n.isMovingNow = false;
        const testX = { x: n.x + n.knockbackVx, y: n.y, width: n.width, height: n.height };
        let hitX = false;
        for (let o of obstacles) {
          if (window.Combat && Combat.checkCollision(testX, o)) { hitX = true; break; }
        }
        for (let d of doors) {
          if (window.Combat && Combat.checkCollision(testX, d)) { hitX = true; break; }
        }
        if (!hitX) n.x += n.knockbackVx;

        const testY = { x: n.x, y: n.y + n.knockbackVy, width: n.width, height: n.height };
        let hitY = false;
        for (let o of obstacles) {
          if (window.Combat && Combat.checkCollision(testY, o)) { hitY = true; break; }
        }
        for (let d of doors) {
          if (window.Combat && Combat.checkCollision(testY, d)) { hitY = true; break; }
        }
        if (!hitY) n.y += n.knockbackVy;

        // WALL-SLAM BONUS DAMAGE & BOUNCE
        if ((hitX || hitY) && kbSpeed >= 5.2 && !(n.wallSlamCooldown > 0)) {
          n.wallSlamCooldown = 24;
          if (hitX) n.knockbackVx *= -0.35;
          if (hitY) n.knockbackVy *= -0.35;
          const slamDmg = Math.round((kbSpeed >= 9 ? 42 : 26) * (window.Combat ? Combat.getPlayerLevelDamageMult() : 1));
          const sx = n.x + n.width / 2;
          const sy = n.y + n.height / 2;
          if (window.AudioEngine && typeof AudioEngine.playImpactSfx === 'function') {
            AudioEngine.playImpactSfx('wall_slam');
          }
          if (window.Combat) {
            Combat.triggerHitStop(3);
            Combat.spawnHitSparks(sx, sy, '#f97316', 14);
            if (typeof Combat.spawnGroundDecal === 'function') Combat.spawnGroundDecal(sx, sy, 'crater', '#f97316', 22);
            if (typeof Combat.spawnDebris === 'function') Combat.spawnDebris(sx, sy, '#f97316', 6);
            Combat.addStylePoints(15, 1);
            Combat.spawnDamageNumber(sx, n.y - 16, `💥 WALL SLAM -${slamDmg}`, '#f97316', true);
          }
          if (window.State && typeof State.triggerScreenShake === 'function') State.triggerScreenShake(7, 10);
          if (window.camera && typeof window.camera.triggerPunch === 'function') window.camera.triggerPunch(0, 0, 5, 0.03);
          this.damageNpc(n, slamDmg, null, 0, true);
        } else {
          if (hitX) n.knockbackVx = 0;
          if (hitY) n.knockbackVy = 0;
        }

        // BOWLING-PIN ENEMY-TO-ENEMY CHAIN COLLISION
        if (n.alive && kbSpeed >= 5.5 && !(n.chainHitCooldown > 0)) {
          const ncx = n.x + n.width / 2;
          const ncy = n.y + n.height / 2;
          for (let j = 0; j < this.hostileNpcs.length; j++) {
            const other = this.hostileNpcs[j];
            if (!other || other === n || !other.alive || (other.dim || 'wasteland') !== activeDim || other.chainHitCooldown > 0) continue;
            const ocx = other.x + other.width / 2;
            const ocy = other.y + other.height / 2;
            if (Math.hypot(ocx - ncx, ocy - ncy) < (n.width + other.width) * 0.62) {
              n.chainHitCooldown = 22;
              other.chainHitCooldown = 22;
              const impactAng = Math.atan2(ocy - ncy, ocx - ncx);
              const chainDmg = Math.round(22 * (window.Combat ? Combat.getPlayerLevelDamageMult() : 1));
              n.knockbackVx *= 0.45;
              n.knockbackVy *= 0.45;
              other.hitFlash = 5;
              if (window.Combat) {
                Combat.spawnHitSparks((ncx + ocx) / 2, (ncy + ocy) / 2, '#00f0ff', 10, impactAng);
                Combat.spawnDamageNumber(ocx, other.y - 14, `⚡ CHAIN -${chainDmg}`, '#38bdf8', true);
              }
              this.damageNpc(other, chainDmg, impactAng, 0.85, true);
              break;
            }
          }
        }

        n.x = Math.max(10, Math.min(maxBoundX, n.x));
        n.y = Math.max(10, Math.min(maxBoundY, n.y));
        n.knockbackVx *= 0.84;
        n.knockbackVy *= 0.84;
        return;
      }

      // Guard-Break Stagger Pause (enemy is dazed & cannot act)
      if (n.staggerTimer > 0) {
        n.staggerTimer--;
        n.windupTimer = 0;
        n.windupType = null;
        n.isMovingNow = false;
        return;
      }

      if (n.attackCooldown > 0) n.attackCooldown--;
      if (n.specialCooldown === undefined) n.specialCooldown = 140;
      if (n.specialCooldown > 0) n.specialCooldown--;

      if (n.state === 'aggro' && !playerInSafeZone) {
        n.aggroTimer--;
        if (n.aggroTimer <= 0 && dist > 620) n.state = 'peaceful';

        const ncx = n.x + n.width / 2;
        const ncy = n.y + n.height / 2;
        const pcx = p.x + p.width / 2;
        const pcy = p.y + p.height / 2;
        const angle = Math.atan2(pcy - ncy, pcx - ncx);
        let vx = Math.cos(angle) * n.speed;
        let vy = Math.sin(angle) * n.speed;
        const bossMarkDmgMult = n.dmgMult || 1.0;
        const scaledBossProjDmg = Math.round(24 * enemyDmgScale * bossMarkDmgMult);

        const aimAng = (n.windupTimer > 0 && typeof n.windupAngle === 'number') ? n.windupAngle : angle;
        n.facing = Math.abs(Math.cos(aimAng)) >= Math.abs(Math.sin(aimAng))
          ? (Math.cos(aimAng) >= 0 ? 'right' : 'left')
          : (Math.sin(aimAng) >= 0 ? 'down' : 'up');
        n.isMovingNow = !(n.windupTimer > 0);

        // Active Attack Wind-Up Tick & Execution
        if (n.windupTimer > 0) {
          vx *= 0.25;
          vy *= 0.25;
          const wPct = 1 - (n.windupTimer / (n.windupMax || 16));
          if (wPct < 0.5) n.windupAngle = angle;
          n.windupTimer--;

          if (n.windupTimer <= 0) {
            const wType = n.windupType;
            const wAng = typeof n.windupAngle === 'number' ? n.windupAngle : angle;
            const wDmg = n.windupDamage || 14;
            const wRad = n.windupRadius || 48;
            n.windupType = null;
            n.windupTimer = 0;

            if (wType === 'melee') {
              n.attackCooldown = 44;
              vx = Math.cos(wAng) * n.speed * 2.4;
              vy = Math.sin(wAng) * n.speed * 2.4;
              if (onScreen && window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('slash');
              if (window.Combat && Combat.meleeSlashes) {
                Combat.meleeSlashes.push({
                  x: ncx + Math.cos(wAng) * 16,
                  y: ncy + Math.sin(wAng) * 16,
                  originX: ncx,
                  originY: ncy,
                  dir: n.facing || 'down',
                  angle: wAng,
                  type: 'crescent_sweep',
                  color: '#ff003c',
                  secondaryColor: '#f97316',
                  radius: wRad,
                  life: 10,
                  maxLife: 10,
                  damage: wDmg,
                  isEnemySlash: true
                });
              }
              if (Math.hypot(pcx - (ncx + Math.cos(wAng) * 10), pcy - (ncy + Math.sin(wAng) * 10)) <= wRad) {
                this.damagePlayer(wDmg, n.facing || 'down');
              }
            } else if (wType === 'ranged') {
              n.attackCooldown = 62;
              if (onScreen && window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('laser');
              if (window.Combat) {
                if (Combat.muzzleFlashes) {
                  Combat.muzzleFlashes.push({
                    x: ncx + Math.cos(wAng) * 16, y: ncy + Math.sin(wAng) * 16,
                    angle: wAng, color: n.visor || '#ff003c', radius: 11, life: 5, maxLife: 5
                  });
                }
                if (Combat.enemyProjectiles) {
                  Combat.enemyProjectiles.push({
                    x: ncx, y: ncy,
                    vx: Math.cos(wAng) * 7.2, vy: Math.sin(wAng) * 7.2,
                    radius: 5, color: n.visor || '#ff003c', damage: wDmg, life: 55
                  });
                }
              }
            } else if (wType === 'boss_spread') {
              const creatorPh = n.id === 'boss_creator' ? (n.phase || 1) : 1;
              n.attackCooldown = creatorPh === 3 ? 36 : (creatorPh === 2 ? 42 : 50);
              if (onScreen && window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('laser');
              const spreadList = creatorPh === 3 ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.25, 0, 0.25];
              if (window.Combat && Combat.muzzleFlashes) {
                Combat.muzzleFlashes.push({
                  x: ncx + Math.cos(wAng) * 20, y: ncy + Math.sin(wAng) * 20,
                  angle: wAng, color: n.visor || '#ff003c', radius: 16, life: 6, maxLife: 6
                });
              }
              spreadList.forEach(spread => {
                if (window.Combat && Combat.enemyProjectiles) {
                  Combat.enemyProjectiles.push({
                    x: ncx, y: ncy,
                    vx: Math.cos(wAng + spread) * 7.8, vy: Math.sin(wAng + spread) * 7.8,
                    radius: 6, color: n.visor || '#ff003c', damage: wDmg, life: 65
                  });
                }
              });
            } else if (wType === 'boss_nova') {
              if (window.Combat && Combat.enemyProjectiles) {
                const bTpl = this.BOSS_TEMPLATES[n.id];
                const novaCol = (bTpl && bTpl.specialColor) || (n.id === 'boss_chorus_valkyrie' ? '#facc15' : '#00f0ff');
                for (let k = 0; k < 10; k++) {
                  const a = (Math.PI * 2 * k) / 10 + (Date.now() * 0.002);
                  Combat.enemyProjectiles.push({
                    x: ncx, y: ncy,
                    vx: Math.cos(a) * 6.8, vy: Math.sin(a) * 6.8,
                    radius: 6, color: novaCol, damage: wDmg, life: 75
                  });
                }
              }
            } else if (wType === 'boss_fan') {
              if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('dash');
              vx = Math.cos(wAng) * n.speed * 3.0;
              vy = Math.sin(wAng) * n.speed * 3.0;
              if (window.Combat && Combat.enemyProjectiles) {
                const bTpl = this.BOSS_TEMPLATES[n.id];
                const fanCol = (bTpl && bTpl.specialColor) || (n.id === 'boss_velvet_cherub' ? '#ec4899' : '#ff003c');
                for (let s = -0.5; s <= 0.5; s += 0.25) {
                  Combat.enemyProjectiles.push({
                    x: ncx, y: ncy,
                    vx: Math.cos(wAng + s) * 9.0, vy: Math.sin(wAng + s) * 9.0,
                    radius: 7, color: fanCol, damage: wDmg, life: 60
                  });
                }
              }
            }
          }
        } else {
          // Starting New Attack Wind-Ups & Boss Signature Attacks
          if (n.tier === 'boss') {
            if (onScreen && dist < 500 && n.specialCooldown <= 0) {
              const tpl = this.BOSS_TEMPLATES[n.id];
              if (tpl && tpl.specialPattern === 'creator_multiphase') {
                const ph = n.phase || 1;
                n.specialCooldown = ph === 3 ? 115 : (ph === 2 ? 145 : 175);
                // PHASE 1 PATTERN: Celestial Orbital Halo Strikes
                if (window.Combat && typeof Combat.spawnBossTelegraph === 'function') {
                  Combat.spawnBossTelegraph(n, pcx, pcy, scaledBossProjDmg);
                }
                // PHASE 2+ STACKED PATTERN: 10-Way Euphoric Spiral Nova + Astral Blitz Lunge
                if (ph >= 2 && window.Combat && Combat.enemyProjectiles) {
                  vx *= 2.4;
                  vy *= 2.4;
                  for (let k = 0; k < 10; k++) {
                    const a = (Math.PI * 2 * k) / 10 + (Date.now() * 0.003);
                    Combat.enemyProjectiles.push({
                      x: ncx, y: ncy,
                      vx: Math.cos(a) * 7.2, vy: Math.sin(a) * 7.2,
                      radius: 7, color: '#ec4899', damage: scaledBossProjDmg, life: 78
                    });
                  }
                }
                // PHASE 3 STACKED PATTERN: Twin Crossing Railgun Choir Beams + Ring Nova
                if (ph >= 3 && window.Combat && Combat.telegraphs) {
                  if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('boss_warn');
                  [-0.35, 0.35].forEach(offsetAngle => {
                    Combat.telegraphs.push({
                      dim: n.dim || activeDim, type: 'rail_beam',
                      x: ncx, y: ncy,
                      angle: angle + offsetAngle, length: 620, width: 38,
                      color: '#facc15', timer: 40, maxTimer: 40, damage: Math.round(scaledBossProjDmg * 1.35)
                    });
                  });
                }
              } else if (tpl && (tpl.specialPattern === 'boss_nova' || tpl.specialPattern === 'boss_fan')) {
                n.specialCooldown = tpl.specialCooldown || 190;
                if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('boss_warn');
                n.windupType = tpl.specialPattern;
                n.windupTimer = tpl.specialWindup || (tpl.specialPattern === 'boss_nova' ? 22 : 20);
                n.windupMax = n.windupTimer;
                n.windupAngle = angle;
                n.windupDamage = scaledBossProjDmg;
                n.windupRadius = tpl.specialRadius || (tpl.specialPattern === 'boss_nova' ? 85 : 135);
              } else if (window.Combat && typeof Combat.spawnBossTelegraph === 'function') {
                n.specialCooldown = (tpl && tpl.specialCooldown) || 190;
                Combat.spawnBossTelegraph(n, pcx, pcy, scaledBossProjDmg);
              }
            }
          }

          // Melee Wind-Up (All Tiers, replaces instant frame-0 contact hit)
          if (!(n.windupTimer > 0) && dist < 46 && n.attackCooldown <= 0) {
            const baseMeleeDmg = n.tier === 'boss' ? 28 : n.tier === 'mid' ? 19 : 12;
            const scaledMeleeDmg = Math.round(baseMeleeDmg * enemyDmgScale * bossMarkDmgMult);
            const dur = n.tier === 'boss' ? 20 : (n.tier === 'mid' ? 18 : 16);
            n.windupType = 'melee';
            n.windupTimer = dur;
            n.windupMax = dur;
            n.windupAngle = angle;
            n.windupDamage = scaledMeleeDmg;
            n.windupRadius = n.tier === 'boss' ? 60 : (n.tier === 'mid' ? 52 : 46);
          }

          // Boss Ranged Spread Wind-Up
          if (!(n.windupTimer > 0) && n.tier === 'boss' && onScreen && dist >= 46 && dist < 380 && n.attackCooldown <= 0) {
            n.windupType = 'boss_spread';
            n.windupTimer = 14;
            n.windupMax = 14;
            n.windupAngle = angle;
            n.windupDamage = scaledBossProjDmg;
            n.windupRadius = 160;
          }

          // Mid-Tier Ranged Shot Wind-Up
          if (!(n.windupTimer > 0) && n.tier === 'mid' && onScreen && dist >= 46 && dist < 260 && n.attackCooldown <= 0) {
            n.windupType = 'ranged';
            n.windupTimer = 15;
            n.windupMax = 15;
            n.windupAngle = angle;
            n.windupDamage = Math.round(18 * enemyDmgScale);
            n.windupRadius = 180;
          }
        }

        const nextBoxX = { x: n.x + vx, y: n.y, width: n.width, height: n.height };
        let colX = false;
        for (let o of obstacles) {
          if (window.Combat && Combat.checkCollision(nextBoxX, o)) { colX = true; break; }
        }
        for (let d of doors) {
          if (window.Combat && Combat.checkCollision(nextBoxX, d)) { colX = true; break; }
        }
        if (!colX && !this.isPointInSafeZone(n.x + vx, n.y, activeDim)) n.x += vx;

        const nextBoxY = { x: n.x, y: n.y + vy, width: n.width, height: n.height };
        let colY = false;
        for (let o of obstacles) {
          if (window.Combat && Combat.checkCollision(nextBoxY, o)) { colY = true; break; }
        }
        for (let d of doors) {
          if (window.Combat && Combat.checkCollision(nextBoxY, d)) { colY = true; break; }
        }
        if (!colY && !this.isPointInSafeZone(n.x, n.y + vy, activeDim)) n.y += vy;

      } else {
        n.windupTimer = 0;
        n.windupType = null;
        n.moveTimer--;
        if (n.moveTimer <= 0) {
          n.moveTimer = 40 + Math.floor(Math.random() * 60);
          n.dir = ['up', 'down', 'left', 'right', 'idle'][Math.floor(Math.random() * 5)];
        }
        if (n.dir && n.dir !== 'idle') {
          n.facing = n.dir;
          n.isMovingNow = true;
          const wanderSpeed = n.speed * 0.45;
          let wvx = 0, wvy = 0;
          if (n.dir === 'up') wvy = -wanderSpeed;
          else if (n.dir === 'down') wvy = wanderSpeed;
          else if (n.dir === 'left') wvx = -wanderSpeed;
          else if (n.dir === 'right') wvx = wanderSpeed;

          const wanderBoxX = { x: n.x + wvx, y: n.y, width: n.width, height: n.height };
          let wColX = false;
          for (let o of obstacles) {
            if (window.Combat && Combat.checkCollision(wanderBoxX, o)) { wColX = true; break; }
          }
          for (let d of doors) {
            if (window.Combat && Combat.checkCollision(wanderBoxX, d)) { wColX = true; break; }
          }
          if (!wColX && !this.isPointInSafeZone(n.x + wvx, n.y, activeDim)) n.x = Math.max(60, Math.min(maxBoundX, n.x + wvx));
          else n.dir = 'idle';

          const wanderBoxY = { x: n.x, y: n.y + wvy, width: n.width, height: n.height };
          let wColY = false;
          for (let o of obstacles) {
            if (window.Combat && Combat.checkCollision(wanderBoxY, o)) { wColY = true; break; }
          }
          for (let d of doors) {
            if (window.Combat && Combat.checkCollision(wanderBoxY, d)) { wColY = true; break; }
          }
          if (!wColY && !this.isPointInSafeZone(n.x, n.y + wvy, activeDim)) n.y = Math.max(60, Math.min(maxBoundY, n.y + wvy));
          else n.dir = 'idle';
        }
      }
    });
  },

  updateLootPickups() {
    const p = this.player;
    const activeDim = (window.State && State.currentDimension) ? State.currentDimension : 'wasteland';
    for (let i = this.lootPickups.length - 1; i >= 0; i--) {
      const item = this.lootPickups[i];
      if ((item.dim || 'wasteland') !== activeDim) continue;
      const dist = Math.hypot((p.x + p.width / 2) - item.x, (p.y + p.height / 2) - item.y);
      if (dist < 160) {
        item.x += ((p.x + p.width / 2) - item.x) * 0.18;
        item.y += ((p.y + p.height / 2) - item.y) * 0.18;
      }
      if (dist < 24) {
        if (window.WorldItems && typeof WorldItems.collectPickup === 'function') {
          WorldItems.collectPickup(item, p);
        }
        this.lootPickups.splice(i, 1);
      }
    }
  }
};

window.Entities = Entities;
