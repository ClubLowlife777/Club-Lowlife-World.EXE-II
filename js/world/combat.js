/**
 * CLUB LOWLIFE // CORE COMBAT 2.0, STYLE RANK, PARRY, PHASE DASH & VFX ENGINE
 * File: js/world/combat.js
 * Engine: Vanilla HTML5 Canvas / Decoupled Physics (Rev 6.00 - Combat 2.0 Overhaul)
 */

const Combat = {
  projectiles: [],
  enemyProjectiles: [],
  meleeSlashes: [],
  explosions: [],
  floatingNumbers: [],
  particles: [],
  impactFlashes: [],
  muzzleFlashes: [],
  dashGhosts: [],
  telegraphs: [],
  groundDecals: [],
  debrisShards: [],

  comboStep: 0,
  lastSlashTapTime: 0,
  COMBO_RESET_WINDOW_MS: 1200,
  isHoldingSlash: false,
  slashHoldStartTime: 0,
  isChargingShoot: false,
  shootChargeStartTime: 0,
  shootCooldown: 0,

  // Phase Dash State ([Space] / Touch Dash) & Zip-Chaining
  dashCooldown: 0,
  DASH_COOLDOWN_MS: 850,
  dashChainCount: 0,
  dashChainWindowUntil: 0,
  lastDashTargetId: null,
  lastWeaponSwingTime: 0,
  lastWeaponColor: '#00f0ff',

  // Ultimate Meter & Astral Eclipse Meteor Storm State
  ultCharge: 0,
  ULT_MAX: 100,
  unbrokenHits: 0,
  ultReadyNotified: false,
  _lastDomUltPct: -1,
  ultCutsceneTimer: 0,
  ultCutsceneMax: 48,
  ultSkinSnapshot: null,
  ultStormTimer: 0,
  ultMeteors: [],
  ultMeteorQueue: [],
  ultNextSpawnDelay: 0,
  ultHitCounts: {},

  // Hit-Stop Micro-Freeze & Slow-Motion Kill-Cam Counters (Frames)
  hitStopFrames: 0,
  slowMoFrames: 0,
  _slowMoTick: 0,

  cancelHeldInputs() {
    this.isHoldingSlash = false;
    this.isChargingShoot = false;
    const ring = document.getElementById('btnSlashChargeRing');
    if (ring) ring.style.opacity = '0';
    const chargeFill = document.getElementById('btnShootChargeFill');
    if (chargeFill) chargeFill.style.opacity = '0';
  },

  clearActiveEffects() {
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.meleeSlashes = [];
    this.explosions = [];
    this.floatingNumbers = [];
    this.particles = [];
    this.impactFlashes = [];
    this.muzzleFlashes = [];
    this.dashGhosts = [];
    this.telegraphs = [];
    this.groundDecals = [];
    this.debrisShards = [];
    this.ultMeteors = [];
    this.ultMeteorQueue = [];
    this.ultCutsceneTimer = 0;
    this.ultStormTimer = 0;
    this.ultNextSpawnDelay = 0;
    this.ultHitCounts = {};
    this.dashChainCount = 0;
    this.dashChainWindowUntil = 0;
    this.lastDashTargetId = null;
    this.hitStopFrames = 0;
    this.slowMoFrames = 0;
    this._slowMoTick = 0;
    this.cancelHeldInputs();
  },

  // Style Rank & Rhythm Combo System (D -> C -> B -> A -> S -> LOWLIFE 777)
  stylePoints: 0,
  comboHits: 0,
  styleDecayTimer: 0,
  lastBeatSyncTime: 0,

  // Dossier Section 2: Player Offense Scaling (+5.0% damage per level)
  getPlayerLevelDamageMult() {
    if (window.State && typeof State.getPlayerDamageMultiplier === 'function') {
      return State.getPlayerDamageMultiplier();
    }
    const lvl = (window.State && State.userProfile && State.userProfile.level) ? State.userProfile.level : 1;
    return 1 + Math.max(0, lvl - 1) * 0.05;
  },

  // Returns custom combat VFX colors derived from the player's equipped skin (120-Skin Catalog)
  getActiveSkinPalette() {
    const fallback = { primary: '#00f0ff', secondary: '#ff003c', accent: '#facc15', coat: '#090b10' };
    if (!window.State || !State.SKINS_DATA) return fallback;
    const skinId = (State.userProfile && State.userProfile.activeSkin) ? State.userProfile.activeSkin : 'enforcer';
    const skin = State.SKINS_DATA.find(s => s.id === skinId);
    if (!skin) return fallback;

    const primary = (skin.visor && skin.visor !== '#000000') ? skin.visor : '#00f0ff';
    const secondary = (skin.trim && skin.trim !== '#000000' && skin.trim !== primary) ? skin.trim : '#ec4899';
    return {
      primary,
      secondary,
      accent: '#ffffff',
      coat: skin.coat || '#090b10',
      name: skin.name || 'OPERATIVE'
    };
  },

  // Checks if the player's attack landed on the live Web Audio AnalyserNode beat
  checkBeatSync() {
    if (!window.AudioEngine || typeof AudioEngine.getAudioTelemetry !== 'function') return false;
    const tel = AudioEngine.getAudioTelemetry();
    if (!tel || !tel.active) return false;
    if (tel.onBeat || tel.subEnergy > 0.40) {
      this.lastBeatSyncTime = Date.now();
      return true;
    }
    return false;
  },

  addStylePoints(points, hits = 1) {
    this.stylePoints = Math.min(220, this.stylePoints + points);
    this.comboHits += hits;
    this.styleDecayTimer = 270; // 4.5 seconds before decay begins
  },

  syncUltDomButton() {
    const pct = Math.min(100, Math.max(0, Math.floor(this.ultCharge)));
    if (pct === this._lastDomUltPct) return;
    this._lastDomUltPct = pct;
    if (typeof document === 'undefined' || !document.getElementById) return;
    const pctEl = document.getElementById('touchUltPct');
    const btnEl = document.getElementById('btnUlt');
    if (pctEl) {
      pctEl.textContent = pct >= 100 ? '☄️MAX!' : `☄️${pct}%`;
    }
    if (btnEl && btnEl.classList) {
      if (pct >= 100) {
        btnEl.classList.add('border-amber-300', 'text-amber-200');
        btnEl.classList.remove('border-purple-500/70', 'text-purple-200');
      } else {
        btnEl.classList.remove('border-amber-300', 'text-amber-200');
        btnEl.classList.add('border-purple-500/70', 'text-purple-200');
      }
    }
  },

  addUltCharge(baseAmount, sourceType = 'melee', hitCount = 1) {
    if (this.ultCutsceneTimer > 0 || this.ultStormTimer > 0 || (this.ultMeteors && this.ultMeteors.length > 0)) {
      return 0;
    }
    const prev = this.ultCharge;
    const hits = Math.max(1, hitCount || 1);
    this.unbrokenHits += hits;

    const sourceMult = (sourceType === 'projectile') ? 1.0 : 1.35;
    const pts = this.stylePoints;
    const rankMult = pts >= 150 ? 1.60
      : (pts >= 100 ? 1.45
      : (pts >= 65 ? 1.32
      : (pts >= 35 ? 1.20
      : (pts >= 15 ? 1.10 : 1.00))));
    const streakMult = 1 + Math.min(0.50, Math.floor(this.unbrokenHits / 4) * 0.08);
    const gain = baseAmount * sourceMult * rankMult * streakMult;

    this.ultCharge = Math.min(this.ULT_MAX, this.ultCharge + gain);
    if (prev < this.ULT_MAX && this.ultCharge >= this.ULT_MAX && !this.ultReadyNotified) {
      this.ultReadyNotified = true;
      if (window.AudioEngine && typeof AudioEngine.playUltSfx === 'function') {
        AudioEngine.playUltSfx('ready');
      }
      if (window.State && typeof State.showToast === 'function') {
        State.showToast("☄️ ASTRAL ECLIPSE READY! [U]");
      }
    }
    this.syncUltDomButton();
    return gain;
  },

  onPlayerDamaged() {
    if (this.stylePoints > 0) {
      this.stylePoints = Math.max(0, Math.floor(this.stylePoints * 0.62));
      this.comboHits = Math.max(0, Math.floor(this.comboHits * 0.5));
    }
    this.unbrokenHits = 0;
    this.ultCharge = Math.max(0, this.ultCharge - 18);
    if (this.ultCharge < this.ULT_MAX) {
      this.ultReadyNotified = false;
    }
    this.syncUltDomButton();
  },

  getStyleRankInfo() {
    const pts = this.stylePoints;
    if (pts >= 150) return { rank: 'LOWLIFE // 777', short: '777', color: '#facc15', subColor: '#ff003c', mult: 1.50, nextPct: 100 };
    if (pts >= 100) return { rank: 'S // SOVEREIGN', short: 'S', color: '#ec4899', subColor: '#00f0ff', mult: 1.35, nextPct: Math.floor(((pts - 100) / 50) * 100) };
    if (pts >= 65)  return { rank: 'A // ASSASSIN', short: 'A', color: '#a855f7', subColor: '#c084fc', mult: 1.25, nextPct: Math.floor(((pts - 65) / 35) * 100) };
    if (pts >= 35)  return { rank: 'B // BREAKER', short: 'B', color: '#00f0ff', subColor: '#38bdf8', mult: 1.15, nextPct: Math.floor(((pts - 35) / 30) * 100) };
    if (pts >= 15)  return { rank: 'C // CUTTER', short: 'C', color: '#4ade80', subColor: '#22c55e', mult: 1.05, nextPct: Math.floor(((pts - 15) / 20) * 100) };
    return { rank: 'D // DRIFTER', short: 'D', color: '#94a3b8', subColor: '#64748b', mult: 1.00, nextPct: Math.floor((pts / 15) * 100) };
  },

  getStyleTokenMultiplier() {
    return this.getStyleRankInfo().mult;
  },

  triggerHitStop(frames = 2) {
    this.hitStopFrames = Math.max(this.hitStopFrames, frames);
  },

  triggerSlowMo(frames = 14) {
    this.slowMoFrames = Math.max(this.slowMoFrames, frames);
  },

  spawnGroundDecal(x, y, kind = 'scorch', color = '#00f0ff', radius = 22, angle = 0) {
    this.groundDecals.push({
      x, y, kind, color,
      radius: Math.max(10, radius),
      angle: angle || Math.random() * Math.PI * 2,
      life: 360,
      maxLife: 360
    });
    while (this.groundDecals.length > 24) this.groundDecals.shift();
  },

  spawnDebris(x, y, color = '#00f0ff', count = 8, baseAngle = null) {
    for (let i = 0; i < count; i++) {
      const ang = baseAngle !== null
        ? baseAngle + (Math.random() - 0.5) * 1.6
        : Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 5.2;
      this.debrisShards.push({
        x, y,
        z: 4 + Math.random() * 6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: 2.2 + Math.random() * 3.2,
        size: 2.2 + Math.random() * 2.6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.42,
        color: i % 3 === 0 ? '#ffffff' : color,
        bounces: 0,
        life: 42 + Math.floor(Math.random() * 18),
        maxLife: 60
      });
    }
    while (this.debrisShards.length > 36) this.debrisShards.shift();
  },

  lungePlayer(dir, distPx = 6) {
    if (!window.Entities || !Entities.player || !distPx) return;
    const p = Entities.player;
    let dx = 0, dy = 0;
    if (dir === 'up') dy = -1;
    else if (dir === 'down') dy = 1;
    else if (dir === 'left') dx = -1;
    else if (dir === 'right') dx = 1;
    else return;

    const obstacles = (window.Dimensions && typeof Dimensions.getActiveObstacles === 'function')
      ? Dimensions.getActiveObstacles()
      : [];
    const doors = (window.State && State.currentDimension === 'wasteland' && window.Dimensions && Dimensions.destructibleDoors)
      ? Dimensions.destructibleDoors.filter(d => !d.shattered)
      : [];
    const cfg = (window.State && State.DIMENSIONS) ? State.DIMENSIONS[State.currentDimension] : null;

    const stepX = dx * distPx;
    const stepY = dy * distPx;
    const boxX = { x: p.x + stepX, y: p.y, width: p.width, height: p.height };
    const boxY = { x: p.x, y: p.y + stepY, width: p.width, height: p.height };
    let blockedX = false, blockedY = false;
    for (let o of obstacles) {
      if (this.checkCollision(boxX, o)) blockedX = true;
      if (this.checkCollision(boxY, o)) blockedY = true;
    }
    for (let d of doors) {
      if (this.checkCollision(boxX, d)) blockedX = true;
      if (this.checkCollision(boxY, d)) blockedY = true;
    }
    if (!blockedX) p.x += stepX;
    if (!blockedY) p.y += stepY;
    if (cfg) {
      p.x = Math.max(10, Math.min(cfg.width - p.width - 10, p.x));
      p.y = Math.max(10, Math.min(cfg.height - p.height - 10, p.y));
    }
  },

  spawnHitSparks(x, y, color = '#00f0ff', count = 12, baseAngle = null) {
    for (let i = 0; i < count; i++) {
      const angle = baseAngle !== null
        ? baseAngle + (Math.random() - 0.5) * 1.4
        : Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 8.5;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 6 + Math.random() * 10,
        size: 1.8 + Math.random() * 2.2,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 12 + Math.floor(Math.random() * 10),
        maxLife: 22
      });
    }
    while (this.particles.length > 48) this.particles.shift();
    this.impactFlashes.push({
      x, y,
      color,
      radius: 18 + Math.random() * 10,
      angle: Math.random() * Math.PI,
      life: 7,
      maxLife: 7
    });
  },

  checkCollision(r1, r2) {
    return (
      r1 && r2 &&
      r1.x < r2.x + (r2.width || 0) &&
      r1.x + (r1.width || 0) > r2.x &&
      r1.y < r2.y + (r2.height || 0) &&
      r1.y + (r1.height || 0) > r2.y
    );
  },

  // =========================================================================
  // DASH AIM-ASSIST & MULTI-TARGET ZIP-CHAIN HELPERS
  // =========================================================================
  hasClearDashPath(x0, y0, x1, y1) {
    const activeObs = (window.Dimensions && typeof Dimensions.getActiveObstacles === 'function')
      ? Dimensions.getActiveObstacles()
      : [];
    const doors = (window.State && State.currentDimension === 'wasteland' && window.Dimensions && Dimensions.destructibleDoors)
      ? Dimensions.destructibleDoors.filter(d => !d.shattered)
      : [];
    const sampleTs = [0.25, 0.5, 0.75, 0.92];
    for (let i = 0; i < sampleTs.length; i++) {
      const t = sampleTs[i];
      const bx = x0 + (x1 - x0) * t - 9;
      const by = y0 + (y1 - y0) * t - 12;
      const box = { x: bx, y: by, width: 18, height: 24 };
      for (let j = 0; j < activeObs.length; j++) {
        if (this.checkCollision(box, activeObs[j])) return false;
      }
      for (let j = 0; j < doors.length; j++) {
        if (this.checkCollision(box, doors[j])) return false;
      }
    }
    return true;
  },

  findDashAssistTarget(aimDx, aimDy, hasMoveInput, isChainActive) {
    if (!window.Entities || !Entities.player) return null;
    const p = Entities.player;
    const px = p.x + (p.width || 26) / 2;
    const py = p.y + (p.height || 38) / 2;
    const activeDim = window.State ? State.currentDimension : 'underground';
    const hasPhaseBlade = (window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_phase_blade'));
    const maxRange = hasPhaseBlade ? 215 : 195;

    let aimLen = Math.hypot(aimDx, aimDy);
    let ux = aimDx, uy = aimDy;
    if (aimLen < 0.05) {
      if (p.direction === 'up') { ux = 0; uy = -1; }
      else if (p.direction === 'down') { ux = 0; uy = 1; }
      else if (p.direction === 'left') { ux = -1; uy = 0; }
      else if (p.direction === 'right') { ux = 1; uy = 0; }
      else { ux = 0; uy = 1; }
    } else {
      ux /= aimLen;
      uy /= aimLen;
    }

    const candidates = [];
    if ((activeDim === 'wasteland' || activeDim === 'horizon') && Entities.hostileNpcs) {
      for (let i = 0; i < Entities.hostileNpcs.length; i++) {
        const n = Entities.hostileNpcs[i];
        if (!n.alive || (n.dim || 'wasteland') !== activeDim) continue;
        candidates.push(n);
      }
    } else if (activeDim === 'underground' && Entities.trainingDummies) {
      for (let i = 0; i < Entities.trainingDummies.length; i++) {
        candidates.push(Entities.trainingDummies[i]);
      }
    }

    const minDot = hasMoveInput ? 0.38 : (isChainActive ? -0.85 : -0.25);
    let best = null;
    let bestScore = -Infinity;

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      const cx = cand.x + (cand.width || 28) / 2;
      const cy = cand.y + (cand.height || 34) / 2;
      const vx = cx - px;
      const vy = cy - py;
      const dist = Math.hypot(vx, vy);
      if (dist < 8 || dist > maxRange) continue;

      const nx = vx / dist;
      const ny = vy / dist;
      const dot = nx * ux + ny * uy;
      if (dot < minDot && (hasMoveInput || dist >= 125)) continue;
      if (!this.hasClearDashPath(px, py, cx, cy)) continue;

      const freshBonus = (cand.id !== this.lastDashTargetId) ? 0.55 : -0.25;
      const windupBonus = (cand.windupTimer > 0) ? 0.20 : 0;
      const score = ((dot + 1) * 0.85) + (1 - dist / maxRange) * 0.95 + freshBonus + windupBonus;
      if (score > bestScore) {
        bestScore = score;
        best = {
          target: cand,
          id: cand.id,
          x: cx,
          y: cy,
          dx: nx,
          dy: ny,
          dist,
          score,
          isChain: isChainActive
        };
      }
    }
    return best;
  },

  getPreviewDashTarget() {
    const now = Date.now();
    if (this.ultCutsceneTimer > 0) return null;
    if (this.dashCooldown - now > 220) return null;
    if (!window.Entities || !Entities.player) return null;

    let dx = 0, dy = 0, hasMoveInput = false;
    if (window.Input && typeof Input.getMovementVector === 'function') {
      const vec = Input.getMovementVector();
      dx = vec.x;
      dy = vec.y;
      hasMoveInput = Math.hypot(dx, dy) >= 0.1;
    }
    const isChainActive = this.dashChainCount > 0 && now <= this.dashChainWindowUntil;
    return this.findDashAssistTarget(dx, dy, hasMoveInput, isChainActive);
  },

  // =========================================================================
  // PHASE DASH ([Space] / Touch Button) WITH ZIP-THROUGH DAMAGE & PERFECT DODGE
  // =========================================================================
  triggerDash() {
    const now = Date.now();
    if (now < this.dashCooldown) return;
    if (this.ultCutsceneTimer > 0) return;
    if (!window.Entities || !Entities.player) return;

    if (now > this.dashChainWindowUntil) {
      this.dashChainCount = 0;
      this.lastDashTargetId = null;
    }

    const p = Entities.player;
    const palette = this.getActiveSkinPalette();
    const hasPhaseBlade = (window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_phase_blade'));
    const hasVampireLimiter = (window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_vampire_limiter'));
    const isHypercharged = (window.State && State.userProfile && State.userProfile.hyperchargeTimer > 0);

    const activeCooldownMs = hasVampireLimiter ? 560 : this.DASH_COOLDOWN_MS;
    this.dashCooldown = now + activeCooldownMs;

    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('dash');
    }

    let dx = 0, dy = 0;
    let hasMoveInput = false;
    if (window.Input && typeof Input.getMovementVector === 'function') {
      const vec = Input.getMovementVector();
      dx = vec.x;
      dy = vec.y;
      hasMoveInput = Math.hypot(dx, dy) >= 0.1;
    }
    if (!hasMoveInput) {
      if (p.direction === 'up') dy = -1;
      else if (p.direction === 'down') dy = 1;
      else if (p.direction === 'left') dx = -1;
      else if (p.direction === 'right') dx = 1;
      else dy = 1;
    } else {
      const mag = Math.hypot(dx, dy) || 1;
      dx /= mag;
      dy /= mag;
    }

    const isChainActive = this.dashChainCount > 0 && now <= this.dashChainWindowUntil;
    const assist = this.findDashAssistTarget(dx, dy, hasMoveInput, isChainActive);
    if (assist) {
      dx = assist.dx;
      dy = assist.dy;
      if (Math.abs(dx) >= Math.abs(dy)) p.direction = dx >= 0 ? 'right' : 'left';
      else p.direction = dy >= 0 ? 'down' : 'up';
    }

    // Check Perfect Phase (dashing right near an incoming enemy projectile, wind-up cone, or imminent telegraph)
    const activeDim = window.State ? State.currentDimension : 'underground';
    const isCombatDim = activeDim === 'wasteland' || activeDim === 'horizon';
    let perfectPhase = false;
    const pCxNow = p.x + p.width / 2;
    const pCyNow = p.y + p.height / 2;
    for (let ep of this.enemyProjectiles) {
      if (Math.hypot(pCxNow - ep.x, pCyNow - ep.y) < 62) {
        perfectPhase = true;
        break;
      }
    }
    if (!perfectPhase && window.Entities && Entities.hostileNpcs) {
      for (let n of Entities.hostileNpcs) {
        if (!n.alive || (n.dim || 'wasteland') !== activeDim || !(n.windupTimer > 0)) continue;
        if (n.windupType === 'melee' || n.windupType === 'boss_nova' || n.windupType === 'boss_fan') {
          if (Math.hypot((n.x + n.width / 2) - pCxNow, (n.y + n.height / 2) - pCyNow) <= (n.windupRadius || 50) + 22) {
            perfectPhase = true;
            break;
          }
        }
      }
    }
    if (!perfectPhase && this.telegraphs && this.telegraphs.length > 0) {
      for (let tg of this.telegraphs) {
        if (tg.dim !== activeDim || !(tg.timer > 0) || (tg.timer / (tg.maxTimer || 40)) > 0.55) continue;
        if (tg.type === 'molten_slam' || tg.type === 'orbital_strike') {
          if (Math.hypot(pCxNow - tg.x, pCyNow - tg.y) <= (tg.radius || 75) + 14) {
            perfectPhase = true;
            break;
          }
        } else if (tg.type === 'rail_beam') {
          const endX = tg.x + Math.cos(tg.angle) * tg.length;
          const endY = tg.y + Math.sin(tg.angle) * tg.length;
          const l2 = tg.length * tg.length || 1;
          let t = ((pCxNow - tg.x) * (endX - tg.x) + (pCyNow - tg.y) * (endY - tg.y)) / l2;
          t = Math.max(0, Math.min(1, t));
          const projX = tg.x + t * (endX - tg.x);
          const projY = tg.y + t * (endY - tg.y);
          if (Math.hypot(pCxNow - projX, pCyNow - projY) <= (tg.width || 38) + 14) {
            perfectPhase = true;
            break;
          }
        }
      }
    }

    p.iFrames = Math.max(p.iFrames, 22);

    const activeObs = (window.Dimensions && typeof Dimensions.getActiveObstacles === 'function')
      ? Dimensions.getActiveObstacles()
      : [];
    const doors = (window.State && State.currentDimension === 'wasteland' && window.Dimensions && Dimensions.destructibleDoors)
      ? Dimensions.destructibleDoors.filter(d => !d.shattered)
      : [];
    const cfg = (window.State && State.DIMENSIONS) ? State.DIMENSIONS[State.currentDimension] : null;

    const steps = 8;
    const totalDist = assist
      ? Math.min(hasPhaseBlade ? 195 : 178, Math.max(104, assist.dist + 34))
      : (hasPhaseBlade ? 156 : 138);
    const stepX = (dx * totalDist) / steps;
    const stepY = (dy * totalDist) / steps;

    const dashDmg = Math.round(
      48 * this.getPlayerLevelDamageMult() * (isHypercharged ? 1.4 : 1.0) * (hasPhaseBlade ? 1.8 : 1.0)
    );
    const dashHitRadius = assist ? (hasPhaseBlade ? 62 : 50) : (hasPhaseBlade ? 58 : 44);
    const dashTrailCol = (hasPhaseBlade || isChainActive) ? '#c084fc' : palette.primary;
    const dashedIds = new Set();
    let dashHits = 0;
    let lastHitId = null;

    for (let s = 1; s <= steps; s++) {
      this.dashGhosts.push({
        x: p.x,
        y: p.y,
        dir: p.direction,
        coat: dashTrailCol,
        visor: '#ffffff',
        pants: palette.secondary,
        life: 10 + s,
        maxLife: 18
      });

      const candX = p.x + stepX;
      const candY = p.y + stepY;
      const boxX = { x: candX, y: p.y, width: p.width, height: p.height };
      const boxY = { x: p.x, y: candY, width: p.width, height: p.height };

      let blockedX = false, blockedY = false;
      for (let o of activeObs) {
        if (this.checkCollision(boxX, o)) blockedX = true;
        if (this.checkCollision(boxY, o)) blockedY = true;
      }
      for (let d of doors) {
        if (this.checkCollision(boxX, d)) blockedX = true;
        if (this.checkCollision(boxY, d)) blockedY = true;
      }

      if (!blockedX) p.x = candX;
      if (!blockedY) p.y = candY;

      if (cfg) {
        p.x = Math.max(10, Math.min(cfg.width - p.width - 10, p.x));
        p.y = Math.max(10, Math.min(cfg.height - p.height - 10, p.y));
      }

      // Dash-Through Zip Strike along the movement path
      const pxMid = p.x + (p.width || 26) / 2;
      const pyMid = p.y + (p.height || 38) / 2;

      if (isCombatDim && Entities.hostileNpcs) {
        for (let npc of Entities.hostileNpcs) {
          if (!npc.alive || (npc.dim || 'wasteland') !== activeDim || dashedIds.has(npc.id)) continue;
          const dist = Math.hypot((npc.x + npc.width / 2) - pxMid, (npc.y + npc.height / 2) - pyMid);
          if (dist <= dashHitRadius) {
            dashedIds.add(npc.id);
            lastHitId = npc.id;
            dashHits++;
            npc.hitFlash = 5;
            const knockAngle = Math.atan2(dy, dx);
            this.spawnHitSparks(npc.x + npc.width / 2, npc.y + npc.height / 2, dashTrailCol, hasPhaseBlade ? 16 : 10, knockAngle);
            Entities.damageNpc(npc, dashDmg, knockAngle, hasPhaseBlade ? 1.85 : 1.5);
            this.spawnDamageNumber(npc.x + npc.width / 2, npc.y - 12, `⚡${dashDmg}`, dashTrailCol, hasPhaseBlade);
          }
        }
      } else if (activeDim === 'underground' && Entities.trainingDummies) {
        for (let dummy of Entities.trainingDummies) {
          if (dashedIds.has(dummy.id)) continue;
          const dist = Math.hypot((dummy.x + dummy.width / 2) - pxMid, (dummy.y + dummy.height / 2) - pyMid);
          if (dist <= dashHitRadius) {
            dashedIds.add(dummy.id);
            lastHitId = dummy.id;
            dashHits++;
            dummy.hitFlash = 5;
            dummy.hitSquash = 0.85;
            this.spawnHitSparks(dummy.x + dummy.width / 2, dummy.y + dummy.height / 2, dashTrailCol, 12, Math.atan2(dy, dx));
            this.spawnDebris(dummy.x + dummy.width / 2, dummy.y + dummy.height / 2, dashTrailCol, 5, Math.atan2(dy, dx));
            this.spawnDamageNumber(dummy.x + dummy.width / 2, dummy.y - 12, `⚡${dashDmg}`, dashTrailCol, hasPhaseBlade);
          }
        }
      }
    }

    if (lastHitId !== null) {
      this.lastDashTargetId = lastHitId;
    } else if (assist) {
      this.lastDashTargetId = assist.id;
    }

    if (dashHits > 0) {
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx(hasPhaseBlade ? 'beat_crit' : 'slash');
      this.triggerHitStop(3);
      if (window.camera && typeof window.camera.triggerPunch === 'function') {
        window.camera.triggerPunch(dx, dy, 6, 0.03);
      }
      this.addStylePoints(14 * dashHits, dashHits);
      this.addUltCharge(4.6 * Math.min(3, dashHits), 'dash', dashHits);
      this.meleeSlashes.push({
        x: p.x + p.width / 2, y: p.y + p.height / 2,
        originX: p.x + p.width / 2 - dx * 55, originY: p.y + p.height / 2 - dy * 55,
        dir: p.direction, type: 'stab_thrust', color: dashTrailCol, secondaryColor: '#ffffff',
        radius: 64, life: 11, maxLife: 11, damage: dashDmg, isBeatSync: true
      });
      if (hasPhaseBlade || hasVampireLimiter) {
        const healAmt = (hasPhaseBlade ? 4 * dashHits : 0) + (hasVampireLimiter ? Math.max(1, Math.round(dashDmg * 0.06 * dashHits)) : 0);
        if (healAmt > 0 && p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + healAmt);
          if (typeof Entities.updatePlayerHealthUI === 'function') Entities.updatePlayerHealthUI();
          this.spawnDamageNumber(p.x + p.width / 2, p.y - 26, `+${healAmt} HP`, '#4ade80', false);
        }
      }
    }

    // Multi-Target Zip-Chain Refund (up to 3 chained dashes on hit or Perfect Phase)
    if (dashHits > 0 || perfectPhase) {
      if (this.dashChainCount < 3) {
        this.dashChainCount++;
        this.dashChainWindowUntil = now + 1350;
        this.dashCooldown = now + 190;
        if (this.dashChainCount >= 2) {
          this.spawnDamageNumber(p.x + p.width / 2, p.y - 34, `⚡ ZIP CHAIN x${this.dashChainCount}!`, '#c084fc', true);
        }
      } else {
        this.dashChainCount = 0;
        this.dashChainWindowUntil = 0;
        this.lastDashTargetId = null;
      }
    } else {
      this.dashChainCount = 0;
      this.dashChainWindowUntil = 0;
      this.lastDashTargetId = null;
    }

    this.spawnHitSparks(p.x + p.width / 2, p.y + p.height / 2, palette.primary, 10, Math.atan2(-dy, -dx));

    if (perfectPhase) {
      p.hp = Math.min(p.maxHp, p.hp + 8);
      if (typeof Entities.updatePlayerHealthUI === 'function') Entities.updatePlayerHealthUI();
      this.addStylePoints(18, 1);
      this.addUltCharge(6.5, 'dash', 1);
      this.triggerHitStop(4);
      this.triggerSlowMo(12);
      if (window.camera && typeof window.camera.triggerPunch === 'function') {
        window.camera.triggerPunch(0, 0, 5, 0.04);
      }
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('beat_crit');
      this.spawnDamageNumber(p.x + p.width / 2, p.y - 18, "⚡ PERFECT PHASE +8 HP", '#00f0ff', true);
    }
  },

  // =========================================================================
  // ULTIMATE MOVE: ASTRAL ECLIPSE (COMIC CUTSCENE + PURPLE METEOR SHOWER)
  // =========================================================================
  triggerUltimate() {
    if (!window.Entities || !Entities.player) return false;
    if (this.ultCutsceneTimer > 0 || this.ultStormTimer > 0 || (this.ultMeteors && this.ultMeteors.length > 0)) {
      return false;
    }
    if (this.ultCharge < this.ULT_MAX) {
      if (window.State && typeof State.showToast === 'function') {
        State.showToast(`☄️ ULT CHARGING: ${Math.floor(this.ultCharge)}%`);
      }
      return false;
    }

    const p = Entities.player;
    this.ultCharge = 0;
    this.ultReadyNotified = false;
    this.syncUltDomButton();
    this.cancelHeldInputs();

    const skinId = (window.State && State.userProfile && State.userProfile.activeSkin) ? State.userProfile.activeSkin : 'enforcer';
    const skin = (window.State && State.SKINS_DATA)
      ? (State.SKINS_DATA.find(s => s.id === skinId) || State.SKINS_DATA[0])
      : null;
    this.ultSkinSnapshot = skin
      ? {
          id: skin.id || 'enforcer',
          name: skin.name || 'OPERATIVE',
          rarity: skin.rarity || 'common',
          coat: skin.coat || '#090b10',
          trim: skin.trim || '#a855f7',
          visor: skin.visor || '#c084fc',
          pants: skin.pants || '#06080c'
        }
      : {
          id: 'enforcer',
          name: 'OPERATIVE',
          rarity: 'common',
          coat: '#090b10',
          trim: '#a855f7',
          visor: '#c084fc',
          pants: '#06080c'
        };

    p.iFrames = Math.max(p.iFrames || 0, 95);
    this.ultCutsceneTimer = this.ultCutsceneMax;
    this.ultStormTimer = 0;
    this.ultMeteors = [];
    this.ultMeteorQueue = [];
    this.ultHitCounts = {};
    this.ultNextSpawnDelay = 0;

    // Queue 14 meteors prioritizing visible boss/mid enemies + arena scatter
    const activeDim = window.State ? State.currentDimension : 'underground';
    const px = p.x + (p.width || 26) / 2;
    const py = p.y + (p.height || 38) / 2;
    const priorityTargets = [];

    if ((activeDim === 'wasteland' || activeDim === 'horizon') && Entities.hostileNpcs) {
      const alive = [];
      for (let i = 0; i < Entities.hostileNpcs.length; i++) {
        const n = Entities.hostileNpcs[i];
        if (!n.alive || (n.dim || 'wasteland') !== activeDim) continue;
        const dist = Math.hypot((n.x + n.width / 2) - px, (n.y + n.height / 2) - py);
        if (dist <= 560) {
          alive.push({
            id: n.id,
            x: n.x + n.width / 2,
            y: n.y + n.height / 2,
            prio: n.tier === 'boss' ? 3 : (n.tier === 'mid' ? 2 : 1),
            dist
          });
        }
      }
      alive.sort((a, b) => (b.prio - a.prio) || (a.dist - b.dist));
      for (let i = 0; i < alive.length; i++) priorityTargets.push(alive[i]);
    } else if (activeDim === 'underground' && Entities.trainingDummies) {
      for (let i = 0; i < Entities.trainingDummies.length; i++) {
        const d = Entities.trainingDummies[i];
        if (Math.hypot((d.x + d.width / 2) - px, (d.y + d.height / 2) - py) <= 560) {
          priorityTargets.push({ id: d.id, x: d.x + d.width / 2, y: d.y + d.height / 2, isDummy: true });
        }
      }
    }

    const totalMeteors = 14;
    for (let i = 0; i < totalMeteors; i++) {
      if (priorityTargets.length > 0 && i < 10) {
        const t = priorityTargets[i % priorityTargets.length];
        this.ultMeteorQueue.push({
          targetId: t.id,
          isDummy: !!t.isDummy,
          x: t.x + (Math.random() - 0.5) * 36,
          y: t.y + (Math.random() - 0.5) * 36
        });
      } else {
        const ang = (i / totalMeteors) * Math.PI * 2 + Math.random() * 0.6;
        const rad = 70 + Math.random() * 210;
        this.ultMeteorQueue.push({
          targetId: null,
          isDummy: false,
          x: px + Math.cos(ang) * rad,
          y: py + Math.sin(ang) * rad * 0.72
        });
      }
    }

    if (window.AudioEngine && typeof AudioEngine.playUltSfx === 'function') {
      AudioEngine.playUltSfx('activate');
    }
    this.addStylePoints(35, 1);
    return true;
  },

  updateUltCutscene() {
    if (this.ultCutsceneTimer <= 0) return;
    this.ultCutsceneTimer--;
    if (this.ultCutsceneTimer <= 0) {
      this.ultStormTimer = 105;
      this.ultNextSpawnDelay = 1;
      if (window.State && typeof State.triggerScreenShake === 'function') {
        State.triggerScreenShake(14, 24);
      }
      if (window.camera && typeof window.camera.triggerPunch === 'function') {
        window.camera.triggerPunch(0, -1, 9, 0.055);
      }
    }
  },

  // =========================================================================
  // PLASMA BLASTER [J] (COMET BOLTS & ORBITING HOMING SUN)
  // =========================================================================
  startShootInput() {
    if (window.AudioEngine && typeof AudioEngine.init === 'function') AudioEngine.init();
    if (Date.now() < this.shootCooldown) return;
    this.isChargingShoot = true;
    this.shootChargeStartTime = Date.now();
    const chargeFill = document.getElementById('btnShootChargeFill');
    if (chargeFill) chargeFill.style.opacity = '1';
  },

  releaseShootInput() {
    if (!this.isChargingShoot) return;
    this.isChargingShoot = false;
    const chargeFill = document.getElementById('btnShootChargeFill');
    if (chargeFill) chargeFill.style.opacity = '0';

    if (!window.Entities || !Entities.player) return;
    const p = Entities.player;
    const palette = this.getActiveSkinPalette();

    const isHypercharged = (window.State && State.userProfile && State.userProfile.hyperchargeTimer > 0);
    const hasTapeSaturator = (window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_tape_saturator'));
    const lvlMult = this.getPlayerLevelDamageMult();
    const isBeatSync = this.checkBeatSync();
    const beatMult = isBeatSync ? 1.25 : 1.0;

    const holdSeconds = (Date.now() - this.shootChargeStartTime) / 1000;
    const requiredHold = isHypercharged ? 0.5 : 1.0;

    let vx = 0, vy = 0;
    const dir = p.direction || 'down';

    if (dir === 'up') vy = -1;
    else if (dir === 'down') vy = 1;
    else if (dir === 'left') vx = -1;
    else if (dir === 'right') vx = 1;
    else vy = 1;

    const damageMultiplier = (hasTapeSaturator ? 1.35 : 1.0) * (isHypercharged ? 1.5 : 1.0) * lvlMult * beatMult;
    const primaryBoltColor = hasTapeSaturator ? '#f97316' : palette.primary;
    const secondaryBoltColor = hasTapeSaturator ? '#fbbf24' : palette.secondary;

    const originX = p.x + (p.width || 26) / 2 + vx * 14;
    const originY = p.y + (p.height || 38) / 2 + vy * 14;

    this.muzzleFlashes.push({
      x: originX, y: originY,
      angle: Math.atan2(vy, vx),
      color: primaryBoltColor,
      radius: holdSeconds >= requiredHold ? 22 : 13,
      life: 6, maxLife: 6
    });

    const hasArpeggiator = (window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_arpeggiator'));
    const baseAngle = Math.atan2(vy, vx);

    if (holdSeconds >= requiredHold) {
      this.shootCooldown = Date.now() + (isHypercharged ? 400 : 850);
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
        AudioEngine.playSfx(isBeatSync ? 'beat_crit' : 'laser');
      }
      const dmg = Math.round(120 * damageMultiplier);
      this.projectiles.push({
        x: originX,
        y: originY,
        vx: vx * 9.8, vy: vy * 9.8, speed: 9.8, radius: 14,
        isCharged: true, isBeatSync, damage: dmg, aoeRadius: 155, life: 90,
        color: primaryBoltColor, trailColor: secondaryBoltColor,
        history: []
      });
      if (hasArpeggiator) {
        const subDmg = Math.round(dmg * 0.55);
        [-0.36, 0.36].forEach(angOff => {
          const sa = baseAngle + angOff;
          this.projectiles.push({
            x: originX, y: originY,
            vx: Math.cos(sa) * 12.2, vy: Math.sin(sa) * 12.2, speed: 12.2, radius: 7,
            isCharged: false, isBeatSync, damage: subDmg, aoeRadius: 0, life: 72,
            color: '#e879f9', trailColor: primaryBoltColor, history: []
          });
        });
      }
      if (window.State && typeof State.showToast === 'function') {
        State.showToast(isBeatSync ? "🎵 BEAT-SYNCED PLASMA SUPERNOVA! ☄️" : "RELEASED CHARGED PLASMA ORB! ☄️");
      }
    } else {
      this.shootCooldown = Date.now() + 170;
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
        AudioEngine.playSfx(isBeatSync ? 'beat_crit' : 'laser');
      }
      const angles = hasArpeggiator ? [baseAngle - 0.20, baseAngle, baseAngle + 0.20] : [baseAngle];
      const perBoltMult = hasArpeggiator ? 0.85 : 1.0;
      const dmg = Math.round(30 * damageMultiplier * perBoltMult);
      angles.forEach((ang, idx) => {
        this.projectiles.push({
          x: originX,
          y: originY,
          vx: Math.cos(ang) * 13.5, vy: Math.sin(ang) * 13.5, speed: 13.5, radius: 5.5,
          isCharged: false, isBeatSync, damage: dmg, aoeRadius: 0, life: 60,
          color: (hasArpeggiator && idx !== 1) ? '#e879f9' : primaryBoltColor,
          trailColor: secondaryBoltColor,
          history: []
        });
      });
    }
  },

  // =========================================================================
  // MELEE BLADE ARSENAL [K] (CRESCENT RIBBONS, GLAIVE VORTEX & DEFLECTION)
  // =========================================================================
  startSlashInput() {
    if (window.AudioEngine && typeof AudioEngine.init === 'function') AudioEngine.init();
    const now = Date.now();
    this.isHoldingSlash = true;
    this.slashHoldStartTime = now;
    if (now - this.lastSlashTapTime > this.COMBO_RESET_WINDOW_MS) {
      this.comboStep = 0;
    }
    const ring = document.getElementById('btnSlashChargeRing');
    if (ring) ring.style.opacity = '1';
  },

  releaseSlashInput() {
    if (!this.isHoldingSlash) return;
    this.isHoldingSlash = false;
    const ring = document.getElementById('btnSlashChargeRing');
    if (ring) ring.style.opacity = '0';

    const now = Date.now();
    const holdSeconds = (now - this.slashHoldStartTime) / 1000;
    const isHypercharged = (window.State && State.userProfile && State.userProfile.hyperchargeTimer > 0);

    const devastatingThreshold = isHypercharged ? 0.75 : 1.5;
    const midThreshold = isHypercharged ? 0.35 : 0.7;

    if (holdSeconds >= devastatingThreshold) {
      this.executeDevastatingChargeSlash();
      this.comboStep = 0;
      this.lastSlashTapTime = now;
    } else if (holdSeconds >= midThreshold) {
      this.executeMidChargeSlash();
      this.comboStep = 0;
      this.lastSlashTapTime = now;
    } else {
      this.executeComboSlash(this.comboStep);
      this.comboStep = (this.comboStep + 1) % 4;
      this.lastSlashTapTime = now;
    }
  },

  // Slices or deflects incoming enemy projectiles back at the attacker for 2.5x damage!
  deflectEnemyProjectiles(hitX, hitY, hitRadius) {
    if (!this.enemyProjectiles || this.enemyProjectiles.length === 0) return;
    const palette = this.getActiveSkinPalette();
    let deflectedCount = 0;

    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      const dist = Math.hypot(ep.x - hitX, ep.y - hitY);
      if (dist <= hitRadius + 22) {
        deflectedCount++;
        const speed = 14.5;
        const revAngle = Math.atan2(-ep.vy, -ep.vx);
        this.projectiles.push({
          x: ep.x, y: ep.y,
          vx: Math.cos(revAngle) * speed,
          vy: Math.sin(revAngle) * speed,
          speed,
          radius: 7,
          isCharged: false,
          isDeflected: true,
          damage: Math.round((ep.damage || 20) * 2.5),
          aoeRadius: 0,
          life: 65,
          color: '#ffffff',
          trailColor: palette.primary,
          history: []
        });
        this.spawnHitSparks(ep.x, ep.y, '#00f0ff', 10, revAngle);
        this.enemyProjectiles.splice(i, 1);
      }
    }

    if (deflectedCount > 0) {
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
        AudioEngine.playSfx('deflect');
      }
      this.triggerHitStop(5);
      if (window.camera && typeof window.camera.triggerPunch === 'function') {
        window.camera.triggerPunch(0, 0, 6, 0.035);
      }
      this.addStylePoints(14 * deflectedCount, deflectedCount);
      this.addUltCharge(5.5 * deflectedCount, 'parry', deflectedCount);
      if (window.Entities && Entities.player) {
        this.spawnDamageNumber(Entities.player.x + 13, Entities.player.y - 18, `⚔️ PARRY x${deflectedCount}!`, '#00f0ff', true);
      }
    }
  },

  // Clash-Parry: striking an enemy during their melee wind-up cancels their attack & deals bonus poise break
  tryClashParry(npc) {
    if (!npc || !npc.alive || npc.windupType !== 'melee' || !(npc.windupTimer > 0)) return false;
    npc.windupTimer = 0;
    npc.windupType = null;
    npc.attackCooldown = 48;
    if (typeof npc.maxPoise !== 'number' || npc.maxPoise <= 0) {
      npc.maxPoise = npc.tier === 'boss' ? 340 : (npc.tier === 'mid' ? 125 : 55);
    }
    npc.poise = (npc.poise === undefined ? npc.maxPoise : npc.poise) - 42;
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('deflect');
    }
    this.triggerHitStop(4);
    this.addStylePoints(16, 1);
    this.addUltCharge(6.5, 'parry', 1);
    this.spawnHitSparks(npc.x + npc.width / 2, npc.y + npc.height / 2, '#00f0ff', 14);
    this.spawnDamageNumber(npc.x + npc.width / 2, npc.y - 22, '⚔️ CLASH PARRY!', '#00f0ff', true);
    return true;
  },

  executeComboSlash(step) {
    if (!window.Entities || !Entities.player) return;
    const p = Entities.player;
    const palette = this.getActiveSkinPalette();
    let slashX = p.x + p.width / 2;
    let slashY = p.y + p.height / 2;
    const offset = 34;

    const isHypercharged = (window.State && State.userProfile && State.userProfile.hyperchargeTimer > 0);
    const isBeatSync = this.checkBeatSync();
    const beatMult = isBeatSync ? 1.25 : 1.0;
    const dmgMult = (isHypercharged ? 1.6 : 1.0) * this.getPlayerLevelDamageMult() * beatMult;

    if (p.direction === 'up') slashY -= offset;
    else if (p.direction === 'down') slashY += offset;
    else if (p.direction === 'left') slashX -= offset;
    else if (p.direction === 'right') slashX += offset;

    this.lastWeaponSwingTime = Date.now();
    const sfxToPlay = isBeatSync ? 'beat_crit' : 'slash';

    if (step === 0) {
      this.lungePlayer(p.direction, 5);
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx(sfxToPlay);
      const dmg = Math.round(35 * dmgMult);
      const col = isBeatSync ? '#facc15' : palette.secondary;
      this.lastWeaponColor = col;
      this.meleeSlashes.push({
        x: slashX, y: slashY, originX: p.x + p.width / 2, originY: p.y + p.height / 2,
        dir: p.direction, type: 'stab_thrust', color: col, secondaryColor: palette.primary,
        radius: 42, life: 11, maxLife: 11, damage: dmg, isBeatSync
      });
      this.deflectEnemyProjectiles(slashX, slashY, 52);
      this.checkMeleeHits(slashX, slashY, 52, dmg, isBeatSync, 'radial', false, 0.9, 2, 3, 0);
    } else if (step === 1) {
      this.lungePlayer(p.direction, 6);
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx(sfxToPlay);
      const dmg = Math.round(50 * dmgMult);
      const col = isBeatSync ? '#facc15' : palette.primary;
      this.lastWeaponColor = col;
      this.meleeSlashes.push({
        x: slashX, y: slashY, originX: p.x + p.width / 2, originY: p.y + p.height / 2,
        dir: p.direction, type: 'crescent_sweep', color: col, secondaryColor: palette.secondary,
        radius: 54, life: 13, maxLife: 13, damage: dmg, isBeatSync
      });
      this.deflectEnemyProjectiles(slashX, slashY, 60);
      this.checkMeleeHits(slashX, slashY, 60, dmg, isBeatSync, 'radial', false, 1.1, 2, 4, 0);
    } else if (step === 2) {
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx(sfxToPlay);
      const dmg = Math.round(75 * dmgMult);
      const col = isBeatSync ? '#facc15' : '#ff7700';
      this.lastWeaponColor = col;
      this.meleeSlashes.push({
        x: p.x + p.width / 2, y: p.y + p.height / 2, originX: p.x + p.width / 2, originY: p.y + p.height / 2,
        dir: p.direction, type: 'spinning_vortex', color: col, secondaryColor: palette.primary,
        radius: 68, life: 15, maxLife: 15, damage: dmg, isBeatSync
      });
      this.deflectEnemyProjectiles(p.x + p.width / 2, p.y + p.height / 2, 76);
      this.checkMeleeHits(p.x + p.width / 2, p.y + p.height / 2, 76, dmg, isBeatSync, 'radial', true, 1.45, 4, 5, 0.025);
    } else if (step === 3) {
      this.lungePlayer(p.direction, 8);
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx(sfxToPlay);
      if (window.State && typeof State.triggerScreenShake === 'function') State.triggerScreenShake(9, 16);
      const dmg = Math.round(100 * dmgMult);
      const col = '#facc15';
      this.lastWeaponColor = col;
      this.meleeSlashes.push({
        x: slashX, y: slashY, originX: p.x + p.width / 2, originY: p.y + p.height / 2,
        dir: p.direction, type: 'ground_slam', color: col, secondaryColor: palette.primary,
        radius: 82, life: 18, maxLife: 18, damage: dmg, isBeatSync
      });
      this.spawnHitSparks(slashX, slashY, col, 14);
      this.spawnGroundDecal(slashX, slashY, 'crater', col, 32);
      this.spawnDebris(slashX, slashY, col, 10);
      this.deflectEnemyProjectiles(slashX, slashY, 86);
      this.checkMeleeHits(slashX, slashY, 86, dmg, true, 'radial', true, 2.1, 6, 8, 0.045);
    }
  },

  executeMidChargeSlash() {
    if (!window.Entities || !Entities.player) return;
    const p = Entities.player;
    const palette = this.getActiveSkinPalette();
    let slashX = p.x + p.width / 2;
    let slashY = p.y + p.height / 2;
    const offset = 38;

    const isHypercharged = (window.State && State.userProfile && State.userProfile.hyperchargeTimer > 0);
    const isBeatSync = this.checkBeatSync();
    const dmg = Math.round(115 * (isHypercharged ? 1.6 : 1.0) * this.getPlayerLevelDamageMult() * (isBeatSync ? 1.25 : 1.0));

    if (p.direction === 'up') slashY -= offset;
    else if (p.direction === 'down') slashY += offset;
    else if (p.direction === 'left') slashX -= offset;
    else if (p.direction === 'right') slashX += offset;

    this.lastWeaponSwingTime = Date.now();
    this.lastWeaponColor = palette.primary;

    this.lungePlayer(p.direction, 8);
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('slash');
    this.meleeSlashes.push({
      x: slashX, y: slashY, originX: p.x + p.width / 2, originY: p.y + p.height / 2,
      dir: p.direction, type: 'crescent_sweep', color: '#ff7700', secondaryColor: palette.primary,
      radius: 70, life: 16, maxLife: 16, damage: dmg, isBeatSync
    });
    const burnAng = p.direction === 'up' || p.direction === 'down' ? Math.PI * 0.5 : 0;
    this.spawnGroundDecal(slashX, slashY, 'slash_burn', '#ff7700', 26, burnAng);
    this.deflectEnemyProjectiles(slashX, slashY, 78);
    this.checkMeleeHits(slashX, slashY, 78, dmg, true, 'radial', true, 1.85, 5, 7, 0.035);
  },

  executeDevastatingChargeSlash() {
    if (!window.Entities || !Entities.player) return;
    const p = Entities.player;
    const palette = this.getActiveSkinPalette();
    const slashX = p.x + p.width / 2;
    const slashY = p.y + p.height / 2;

    const hasSubWoofer = (window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_sub_woofer'));
    const isHypercharged = (window.State && State.userProfile && State.userProfile.hyperchargeTimer > 0);
    const isBeatSync = this.checkBeatSync();

    const aoeRadius = hasSubWoofer ? 310 : 220;
    const baseDmg = hasSubWoofer ? 225 : 185;
    const dmg = Math.round(baseDmg * (isHypercharged ? 1.5 : 1.0) * this.getPlayerLevelDamageMult() * (isBeatSync ? 1.25 : 1.0));
    const waveColor = hasSubWoofer ? '#00f0ff' : palette.primary;

    this.lastWeaponSwingTime = Date.now();
    this.lastWeaponColor = waveColor;

    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
    if (window.State && typeof State.triggerScreenShake === 'function') State.triggerScreenShake(18, 30);

    this.meleeSlashes.push({
      x: slashX, y: slashY, originX: slashX, originY: slashY,
      dir: p.direction, type: 'devastating_breaker', color: waveColor, secondaryColor: palette.secondary,
      radius: 105, life: 26, maxLife: 26, damage: dmg, isBeatSync
    });
    this.explosions.push({
      x: slashX, y: slashY, radius: 12, maxRadius: aoeRadius,
      color: waveColor, secondaryColor: palette.secondary,
      isSubWaveform: true, life: 32, maxLife: 32
    });
    this.spawnHitSparks(slashX, slashY, waveColor, 22);
    this.spawnGroundDecal(slashX, slashY, 'crater', waveColor, 54);
    this.spawnDebris(slashX, slashY, waveColor, 18);
    this.deflectEnemyProjectiles(slashX, slashY, aoeRadius);

    let hitAny = false;
    if (window.State && (State.currentDimension === 'wasteland' || State.currentDimension === 'horizon') && Entities.hostileNpcs) {
      Entities.hostileNpcs.forEach(n => {
        if (n.alive && (n.dim || 'wasteland') === State.currentDimension) {
          const dist = Math.hypot((n.x + n.width / 2) - slashX, (n.y + n.height / 2) - slashY);
          if (dist <= aoeRadius) {
            hitAny = true;
            const angle = Math.atan2((n.y + n.height / 2) - slashY, (n.x + n.width / 2) - slashX);
            n.hitFlash = 5;
            this.spawnHitSparks(n.x + n.width / 2, n.y + n.height / 2, waveColor, 10, angle);
            this.tryClashParry(n);
            Entities.damageNpc(n, dmg, angle, 2.8);
            this.spawnDamageNumber(n.x + n.width / 2, n.y - 12, dmg, waveColor, true, isBeatSync);
          }
        }
      });
    }

    if (hitAny) {
      this.triggerHitStop(8);
      this.triggerSlowMo(14);
      if (window.camera && typeof window.camera.triggerPunch === 'function') {
        window.camera.triggerPunch(0, 0, 10, 0.065);
      }
      this.addStylePoints(22, 2);
      this.addUltCharge(8.0, 'melee', 2);
    }

    if (window.State && State.currentDimension === 'underground' && Entities.trainingDummies) {
      Entities.trainingDummies.forEach(d => {
        if (Math.hypot((d.x + d.width / 2) - slashX, (d.y + d.height / 2) - slashY) <= aoeRadius) {
          d.hitFlash = 5;
          d.hitSquash = 1.0;
          this.spawnHitSparks(d.x + d.width / 2, d.y + d.height / 2, waveColor, 12);
          this.spawnDebris(d.x + d.width / 2, d.y + d.height / 2, waveColor, 8);
          this.addStylePoints(12, 1);
          this.spawnDamageNumber(d.x + d.width / 2, d.y - 12, dmg, waveColor, true, isBeatSync);
        }
      });
    }

    this.checkDestructibleDoors(slashX, slashY, 135, dmg, true);
    if (window.State && typeof State.showToast === 'function') {
      State.showToast(hasSubWoofer ? "PURE MONO SUB-BASS SHOCKWAVE DISCHARGED! 🔊⚡" : "DEVASTATING COSMIC SHOCKWAVE DISCHARGED! ⚡💥");
    }
  },

  checkMeleeHits(hitX, hitY, hitRadius, damage, isCharged, knockDirMode, isHeavy = false, hitWeight = 1.0, hitStopOverride = 0, kickMag = 0, zoomAdd = 0) {
    const palette = this.getActiveSkinPalette();
    let hitCount = 0;
    let avgDx = 0, avgDy = 0;

    let realEnemyHits = 0;
    if (window.State && (State.currentDimension === 'wasteland' || State.currentDimension === 'horizon') && Entities.hostileNpcs) {
      Entities.hostileNpcs.forEach(npc => {
        if (npc.alive && (npc.dim || 'wasteland') === State.currentDimension) {
          const dist = Math.hypot((npc.x + npc.width / 2) - hitX, (npc.y + npc.height / 2) - hitY);
          if (dist <= hitRadius) {
            hitCount++;
            realEnemyHits++;
            const angle = Math.atan2((npc.y + npc.height / 2) - hitY, (npc.x + npc.width / 2) - hitX);
            avgDx += Math.cos(angle);
            avgDy += Math.sin(angle);
            const knockArg = (knockDirMode === 'radial' || !knockDirMode) ? angle : knockDirMode;
            npc.hitFlash = 4;
            this.spawnHitSparks(npc.x + npc.width / 2, npc.y + npc.height / 2, palette.primary, isHeavy ? 14 : 8, angle);
            if (isHeavy) this.spawnDebris(npc.x + npc.width / 2, npc.y + npc.height / 2, palette.primary, 5, angle);
            this.tryClashParry(npc);
            Entities.damageNpc(npc, damage, knockArg, hitWeight);
            this.spawnDamageNumber(npc.x + npc.width / 2, npc.y - 8, damage, isCharged ? '#facc15' : '#ffffff', isCharged);
          }
        }
      });
      this.checkDestructibleDoors(hitX, hitY, hitRadius, damage, isCharged);
    }

    if (realEnemyHits > 0 && window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_vampire_limiter') && window.Entities && Entities.player) {
      const siphon = Math.max(2, Math.round(damage * 0.06 * realEnemyHits));
      if (Entities.player.hp < Entities.player.maxHp) {
        Entities.player.hp = Math.min(Entities.player.maxHp, Entities.player.hp + siphon);
        if (typeof Entities.updatePlayerHealthUI === 'function') Entities.updatePlayerHealthUI();
        this.spawnDamageNumber(Entities.player.x + Entities.player.width / 2, Entities.player.y - 16, `+${siphon} HP`, '#4ade80', false);
      }
    }

    if (window.State && State.currentDimension === 'underground' && Entities.trainingDummies) {
      Entities.trainingDummies.forEach(dummy => {
        if (Math.hypot((dummy.x + dummy.width / 2) - hitX, (dummy.y + dummy.height / 2) - hitY) <= hitRadius) {
          hitCount++;
          dummy.hitFlash = 4;
          dummy.hitSquash = Math.min(1.0, 0.45 + hitWeight * 0.35);
          this.spawnHitSparks(dummy.x + dummy.width / 2, dummy.y + dummy.height / 2, palette.primary, isHeavy ? 14 : 10);
          this.spawnDebris(dummy.x + dummy.width / 2, dummy.y + dummy.height / 2, palette.primary, isHeavy ? 6 : 3);
          if (window.AudioEngine && typeof AudioEngine.playImpactSfx === 'function') {
            AudioEngine.playImpactSfx(hitWeight >= 1.4 ? 'heavy' : 'light');
          }
          this.spawnDamageNumber(dummy.x + dummy.width / 2, dummy.y - 8, damage, isCharged ? '#facc15' : '#00f0ff', isCharged);
        }
      });
    }

    if (hitCount > 0) {
      this.addStylePoints((isCharged ? 12 : 8) * hitCount, hitCount);
      this.addUltCharge((isHeavy ? 4.8 : 3.4) * Math.min(3, hitCount), 'melee', hitCount);
      if (hitStopOverride > 0) this.triggerHitStop(hitStopOverride);
      else if (isHeavy) this.triggerHitStop(3);
      if (window.camera && typeof window.camera.triggerPunch === 'function' && (kickMag > 0 || zoomAdd > 0)) {
        window.camera.triggerPunch(avgDx, avgDy, kickMag, zoomAdd);
      }
    }
  },

  checkDestructibleDoors(hitX, hitY, hitRadius, damage, isCharged) {
    if (!window.State || State.currentDimension !== 'wasteland' || !window.Dimensions || !Dimensions.destructibleDoors) return;
    Dimensions.destructibleDoors.forEach(d => {
      if (!d.shattered) {
        if (Math.hypot((d.x + d.width / 2) - hitX, (d.y + d.height / 2) - hitY) <= hitRadius + 30) {
          if (isCharged) {
            d.hp -= damage;
            this.spawnHitSparks(d.x + d.width / 2, d.y + d.height / 2, '#ff003c', 14);
            if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('stomp');
            this.spawnDamageNumber(d.x + d.width / 2, d.y - 14, damage, '#ff003c', true);
            if (d.hp <= 0) {
              d.shattered = true;
              if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
              if (window.State) {
                State.triggerScreenShake(14, 24);
                State.showToast("BREACH DESTROYED // SECRET PATH OPENED! 🔓💥");
                State.save();
              }
            } else {
              if (window.State) State.showToast(`DOOR INTEGRITY: ${d.hp}/${d.maxHp} HP`);
            }
          } else {
            if (window.State) State.showToast("ARMORED: REQUIRES CHARGED ATTACK OR 50🪙 BYPASS!");
          }
        }
      }
    });
  },

  // =========================================================================
  // TELEGRAPHED WORLD BOSS SIGNATURE ATTACKS
  // =========================================================================
  spawnBossTelegraph(boss, targetX, targetY, damage) {
    if (!boss || !window.State) return;
    const dim = boss.dim || State.currentDimension;
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx('boss_warn');
    }

    if (boss.id === 'boss_furnace_warden') {
      // Vulcan-808: Molten 808 Sub-Slam around boss
      this.telegraphs.push({
        dim, type: 'molten_slam',
        x: boss.x + boss.width / 2, y: boss.y + boss.height / 2,
        radius: 175, color: '#f97316',
        timer: 42, maxTimer: 42, damage: Math.round(damage * 1.25)
      });
    } else if (boss.id === 'boss_drain_leviathan' || boss.id === 'boss_seraphim_echo') {
      // Sub-Zero & Seraphim Echo: High-Velocity Railgun Beam
      const angle = Math.atan2(targetY - (boss.y + boss.height / 2), targetX - (boss.x + boss.width / 2));
      this.telegraphs.push({
        dim, type: 'rail_beam',
        x: boss.x + boss.width / 2, y: boss.y + boss.height / 2,
        angle, length: 540, width: 38, color: boss.id === 'boss_seraphim_echo' ? '#f472b6' : '#00f0ff',
        timer: 38, maxTimer: 38, damage: Math.round(damage * 1.2)
      });
    } else if (boss.id === 'boss_signal_archon' || boss.id === 'boss_aether_oracle' || boss.id === 'boss_creator') {
      // Orbital Signal / Celestial Halo Strikes (CREATOR stacks extra reticles per phase!)
      const ph = boss.id === 'boss_creator' ? (boss.phase || 1) : 1;
      const strikeCount = boss.id === 'boss_creator' ? (2 + ph) : 3;
      const strikeCol = boss.id === 'boss_creator'
        ? (ph === 3 ? '#facc15' : (ph === 2 ? '#00f0ff' : '#ec4899'))
        : (boss.id === 'boss_aether_oracle' ? '#c084fc' : '#f43f5e');
      for (let k = 0; k < strikeCount; k++) {
        const ox = targetX + (k === 0 ? 0 : (Math.random() - 0.5) * 240);
        const oy = targetY + (k === 0 ? 0 : (Math.random() - 0.5) * 240);
        this.telegraphs.push({
          dim, type: 'orbital_strike',
          x: ox, y: oy,
          radius: boss.id === 'boss_creator' ? 84 : 75,
          color: strikeCol,
          timer: 44 + k * 7, maxTimer: 44 + k * 7, damage: Math.round(damage * 1.2)
        });
      }
    } else if (boss.id === 'boss_chem_enforcer') {
      // Chem-Enforcer: Dual Caustic Bio-Mortar Blast Zones
      for (let k = 0; k < 2; k++) {
        this.telegraphs.push({
          dim, type: 'orbital_strike',
          x: targetX + (k * 90 - 45), y: targetY + (Math.random() * 60 - 30),
          radius: 80, color: '#84cc16',
          timer: 44, maxTimer: 44, damage
        });
      }
    }
  },

  spawnDamageNumber(x, y, amountOrText, color = '#ffffff', isCrit = false, isBeatSync = false) {
    const label = typeof amountOrText === 'string'
      ? amountOrText
      : (isBeatSync ? `🎵 BEAT ${amountOrText}!` : (isCrit ? `CRIT ${amountOrText}` : `-${amountOrText}`));
    this.floatingNumbers.push({
      x: x + (Math.random() * 16 - 8), y: y, text: label,
      color: isBeatSync ? '#facc15' : color,
      scale: isBeatSync ? 1.45 : (isCrit ? 1.3 : 1.0),
      life: 38, maxLife: 38
    });
  },

  update() {
    // Decay Style Meter over time if out of combat
    if (this.styleDecayTimer > 0) {
      this.styleDecayTimer--;
    } else if (this.stylePoints > 0) {
      this.stylePoints = Math.max(0, this.stylePoints - 0.35);
      if (this.stylePoints === 0) this.comboHits = 0;
    }

    const isCombatDim = window.State && (State.currentDimension === 'wasteland' || State.currentDimension === 'horizon');

    // Update Player Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];

      p.history = p.history || [];
      p.history.push({ x: p.x, y: p.y });
      if (p.history.length > (p.isCharged ? 10 : 6)) p.history.shift();

      if (isCombatDim && window.Entities && Entities.hostileNpcs) {
        let bestTarget = null, bestScore = -Infinity;
        for (let n of Entities.hostileNpcs) {
          if (n.alive && (n.dim || 'wasteland') === State.currentDimension) {
            const dx = (n.x + n.width / 2) - p.x;
            const dy = (n.y + n.height / 2) - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 650) {
              const currentAngle = Math.atan2(p.vy, p.vx);
              const targetAngle = Math.atan2(dy, dx);
              let angleDiff = Math.abs(targetAngle - currentAngle);
              while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
              angleDiff = Math.abs(angleDiff);
              const totalScore = ((Math.PI - angleDiff) / Math.PI) * 1.5 + ((650 - dist) / 650);
              if (totalScore > bestScore) { bestScore = totalScore; bestTarget = n; }
            }
          }
        }
        if (bestTarget) {
          const targetAngle = Math.atan2((bestTarget.y + bestTarget.height / 2) - p.y, (bestTarget.x + bestTarget.width / 2) - p.x);
          const currentAngle = Math.atan2(p.vy, p.vx);
          let angleDiff = targetAngle - currentAngle;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
          const turnRate = p.isCharged ? 0.13 : 0.22;
          const newAngle = currentAngle + Math.max(-turnRate, Math.min(turnRate, angleDiff));
          p.vx = Math.cos(newAngle) * p.speed; 
          p.vy = Math.sin(newAngle) * p.speed;
        }
      }

      p.x += p.vx; 
      p.y += p.vy; 
      p.life--;

      if (p.isCharged && p.life % 2 === 0) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 10,
          y: p.y + (Math.random() - 0.5) * 10,
          vx: -p.vx * 0.15 + (Math.random() - 0.5) * 1.5,
          vy: -p.vy * 0.15 + (Math.random() - 0.5) * 1.5,
          len: 5, size: 2.5,
          color: p.color || '#00f0ff',
          life: 12, maxLife: 12
        });
      }

      let hit = false;
      const pBox = { x: p.x - p.radius, y: p.y - p.radius, width: p.radius * 2, height: p.radius * 2 };

      if (isCombatDim && window.Dimensions) {
        if (State.currentDimension === 'wasteland' && Dimensions.destructibleDoors) {
          Dimensions.destructibleDoors.forEach(d => {
            if (!d.shattered && this.checkCollision(pBox, d)) {
              hit = true;
              this.spawnHitSparks(p.x, p.y, p.color || '#00f0ff', 10);
              if (p.isCharged) {
                d.hp -= p.damage;
                this.spawnDamageNumber(d.x + d.width / 2, d.y - 10, p.damage, '#00f0ff', true);
                if (d.hp <= 0) { d.shattered = true; if (window.State) State.save(); }
              }
            }
          });
        }
        if (!hit && window.Entities && Entities.hostileNpcs) {
          for (let npc of Entities.hostileNpcs) {
            if (npc.alive && (npc.dim || 'wasteland') === State.currentDimension && this.checkCollision(pBox, npc)) {
              const boltAng = Math.atan2(p.vy, p.vx);
              npc.hitFlash = 4;
              this.spawnHitSparks(p.x, p.y, p.color || '#00f0ff', p.isCharged ? 16 : 9, boltAng);
              this.addStylePoints(p.isCharged ? 14 : (p.isDeflected ? 18 : 6), 1);
              this.addUltCharge(p.isCharged ? 5.0 : (p.isDeflected ? 5.5 : 2.2), p.isDeflected ? 'parry' : 'projectile', 1);
              Entities.damageNpc(npc, p.damage, boltAng, p.isCharged ? 1.9 : (p.isDeflected ? 1.6 : 0.75));
              this.spawnDamageNumber(npc.x + npc.width / 2, npc.y - 10, p.damage, p.isCharged ? '#00f0ff' : '#facc15', p.isCharged || p.isDeflected, p.isBeatSync);
              hit = true; break;
            }
          }
        }
      }

      if (!hit && window.State && State.currentDimension === 'underground' && window.Entities && Entities.trainingDummies) {
        for (let dummy of Entities.trainingDummies) {
          if (this.checkCollision(pBox, dummy)) {
            dummy.hitFlash = 4;
            dummy.hitSquash = p.isCharged ? 0.95 : 0.6;
            this.spawnHitSparks(p.x, p.y, p.color || '#00f0ff', 10, Math.atan2(p.vy, p.vx));
            this.spawnDebris(p.x, p.y, p.color || '#00f0ff', p.isCharged ? 7 : 3, Math.atan2(p.vy, p.vx));
            this.addStylePoints(6, 1);
            this.addUltCharge((p.isCharged ? 5.0 : (p.isDeflected ? 5.5 : 2.2)) * 0.6, p.isDeflected ? 'parry' : 'projectile', 1);
            if (window.AudioEngine && typeof AudioEngine.playImpactSfx === 'function') AudioEngine.playImpactSfx(p.isCharged ? 'heavy' : 'light');
            this.spawnDamageNumber(dummy.x + dummy.width / 2, dummy.y - 10, p.damage, p.isCharged ? '#00f0ff' : '#facc15', p.isCharged, p.isBeatSync);
            hit = true; break;
          }
        }
      }

      if (!hit && window.Dimensions) {
        const obs = typeof Dimensions.getActiveObstacles === 'function' ? Dimensions.getActiveObstacles() : (Dimensions.undergroundObstacles || []);
        for (let o of obs) {
          if (this.checkCollision(pBox, o)) {
            this.spawnHitSparks(p.x, p.y, p.color || '#00f0ff', 6);
            hit = true; break;
          }
        }
      }

      if (hit) {
        if (p.isCharged) {
          if (window.AudioEngine && typeof AudioEngine.playImpactSfx === 'function') AudioEngine.playImpactSfx('heavy');
          if (window.State && typeof State.triggerScreenShake === 'function') State.triggerScreenShake(11, 18);
          this.triggerHitStop(4);
          if (window.camera && typeof window.camera.triggerPunch === 'function') {
            window.camera.triggerPunch(p.vx, p.vy, 7, 0.035);
          }
          this.spawnGroundDecal(p.x, p.y, 'crater', p.color || '#00f0ff', 36);
          this.spawnDebris(p.x, p.y, p.color || '#00f0ff', 10);
          this.explosions.push({
            x: p.x, y: p.y, radius: 10, maxRadius: p.aoeRadius,
            color: p.color || '#00f0ff', secondaryColor: p.trailColor || '#ec4899',
            isSubWaveform: false, life: 26, maxLife: 26
          });
          if (isCombatDim && window.Entities && Entities.hostileNpcs) {
            Entities.hostileNpcs.forEach(n => {
              if (n.alive && (n.dim || 'wasteland') === State.currentDimension && Math.hypot((n.x + n.width / 2) - p.x, (n.y + n.height / 2) - p.y) <= p.aoeRadius) {
                const expAng = Math.atan2((n.y + n.height / 2) - p.y, (n.x + n.width / 2) - p.x);
                n.hitFlash = 4;
                Entities.damageNpc(n, Math.round(p.damage * 0.7), expAng, 1.9);
                this.spawnDamageNumber(n.x + n.width / 2, n.y - 8, Math.round(p.damage * 0.7), p.color || '#00f0ff', true);
              }
            });
          }
        }
        this.projectiles.splice(i, 1);
      } else if (p.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }

    // Update Enemy Projectiles (Blocked by Walls & Intact Security Doors)
    const activeEnemyObs = (window.Dimensions && typeof Dimensions.getActiveObstacles === 'function')
      ? Dimensions.getActiveObstacles()
      : [];
    const activeEnemyDoors = (window.State && State.currentDimension === 'wasteland' && window.Dimensions && Dimensions.destructibleDoors)
      ? Dimensions.destructibleDoors.filter(d => !d.shattered)
      : [];

    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.x += ep.vx; 
      ep.y += ep.vy; 
      ep.life--;

      const epRad = ep.radius || 5;
      const epBox = { x: ep.x - epRad, y: ep.y - epRad, width: epRad * 2, height: epRad * 2 };
      let hitWall = false;
      for (let o of activeEnemyObs) {
        if (this.checkCollision(epBox, o)) { hitWall = true; break; }
      }
      if (!hitWall) {
        for (let d of activeEnemyDoors) {
          if (this.checkCollision(epBox, d)) { hitWall = true; break; }
        }
      }
      if (hitWall) {
        this.spawnHitSparks(ep.x, ep.y, ep.color || '#ff003c', 6);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (window.Entities && Entities.player) {
        const p = Entities.player;
        if (Math.hypot((p.x + p.width / 2) - ep.x, (p.y + p.height / 2) - ep.y) < p.width * 0.7) {
          this.spawnHitSparks(ep.x, ep.y, '#ff003c', 10);
          Entities.damagePlayer(ep.damage, ep.vx > 0 ? 'right' : 'left');
          this.spawnDamageNumber(p.x + p.width / 2, p.y - 14, ep.damage, '#ff003c', false);
          this.enemyProjectiles.splice(i, 1);
          continue;
        }
      }
      if (ep.life <= 0) {
        this.enemyProjectiles.splice(i, 1);
      }
    }

    // Update Boss Telegraphed Signature Zones
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.timer--;
      if (tg.timer <= 0) {
        if (window.State && State.currentDimension === tg.dim && window.Entities && Entities.player) {
          const p = Entities.player;
          const px = p.x + p.width / 2;
          const py = p.y + p.height / 2;

          if (tg.type === 'molten_slam' || tg.type === 'orbital_strike') {
            this.explosions.push({
              x: tg.x, y: tg.y, radius: 12, maxRadius: tg.radius,
              color: tg.color, secondaryColor: '#ffffff', isSubWaveform: true, life: 22, maxLife: 22
            });
            this.spawnHitSparks(tg.x, tg.y, tg.color, 16);
            if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('stomp');
            if (Math.hypot(px - tg.x, py - tg.y) <= tg.radius) {
              Entities.damagePlayer(tg.damage, px > tg.x ? 'right' : 'left');
              this.spawnDamageNumber(px, p.y - 14, tg.damage, tg.color, true);
            }
          } else if (tg.type === 'rail_beam') {
            const endX = tg.x + Math.cos(tg.angle) * tg.length;
            const endY = tg.y + Math.sin(tg.angle) * tg.length;
            this.spawnHitSparks(endX, endY, tg.color, 14);
            if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('laser');
            // Point-to-segment distance check for rail beam
            const l2 = tg.length * tg.length;
            let t = ((px - tg.x) * (endX - tg.x) + (py - tg.y) * (endY - tg.y)) / l2;
            t = Math.max(0, Math.min(1, t));
            const projX = tg.x + t * (endX - tg.x);
            const projY = tg.y + t * (endY - tg.y);
            if (Math.hypot(px - projX, py - projY) <= tg.width) {
              Entities.damagePlayer(tg.damage, 'down');
              this.spawnDamageNumber(px, p.y - 14, tg.damage, tg.color, true);
            }
          }
        }
        this.telegraphs.splice(i, 1);
      }
    }

    for (let i = this.meleeSlashes.length - 1; i >= 0; i--) {
      this.meleeSlashes[i].life--;
      if (this.meleeSlashes[i].life <= 0) this.meleeSlashes.splice(i, 1);
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const exp = this.explosions[i];
      exp.radius += (exp.maxRadius - exp.radius) * 0.26;
      exp.life--;
      if (exp.life <= 0) this.explosions.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vx *= 0.88;
      pt.vy *= 0.88;
      pt.life--;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.impactFlashes.length - 1; i >= 0; i--) {
      this.impactFlashes[i].life--;
      if (this.impactFlashes[i].life <= 0) this.impactFlashes.splice(i, 1);
    }

    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      this.muzzleFlashes[i].life--;
      if (this.muzzleFlashes[i].life <= 0) this.muzzleFlashes.splice(i, 1);
    }

    for (let i = this.dashGhosts.length - 1; i >= 0; i--) {
      this.dashGhosts[i].life--;
      if (this.dashGhosts[i].life <= 0) this.dashGhosts.splice(i, 1);
    }

    for (let i = this.floatingNumbers.length - 1; i >= 0; i--) {
      const fn = this.floatingNumbers[i];
      fn.y -= 0.9; 
      fn.life--;
      if (fn.life <= 0) this.floatingNumbers.splice(i, 1);
    }

    // Bouncing 3D-height debris shards
    for (let i = this.debrisShards.length - 1; i >= 0; i--) {
      const d = this.debrisShards[i];
      d.x += d.vx;
      d.y += d.vy;
      d.z += d.vz;
      d.vz -= 0.34;
      d.rot += d.vrot;
      if (d.z <= 0) {
        d.z = 0;
        if (d.bounces < 2 && Math.abs(d.vz) > 0.8) {
          d.vz = -d.vz * 0.48;
          d.vx *= 0.72;
          d.vy *= 0.72;
          d.bounces++;
        } else {
          d.vx *= 0.80;
          d.vy *= 0.80;
          d.vz = 0;
          d.vrot *= 0.75;
        }
      }
      d.life--;
      if (d.life <= 0) this.debrisShards.splice(i, 1);
    }

    // Persistent fading ground decals (scorch marks, craters, slash burns)
    for (let i = this.groundDecals.length - 1; i >= 0; i--) {
      this.groundDecals[i].life--;
      if (this.groundDecals[i].life <= 0) this.groundDecals.splice(i, 1);
    }

    // Astral Eclipse Meteor Storm Spawning & Impacts
    if (this.ultStormTimer > 0) {
      this.ultStormTimer--;
      if (this.ultNextSpawnDelay > 0) {
        this.ultNextSpawnDelay--;
      } else if (this.ultMeteorQueue.length > 0 && this.ultMeteors.length < 6) {
        const spec = this.ultMeteorQueue.shift();
        let tx = spec.x;
        let ty = spec.y;
        const activeDim = window.State ? State.currentDimension : 'underground';
        if (spec.targetId !== null && window.Entities) {
          if (spec.isDummy && Entities.trainingDummies) {
            const d = Entities.trainingDummies.find(dm => dm.id === spec.targetId);
            if (d) { tx = d.x + d.width / 2 + (Math.random() - 0.5) * 36; ty = d.y + d.height / 2 + (Math.random() - 0.5) * 36; }
          } else if (Entities.hostileNpcs) {
            const n = Entities.hostileNpcs.find(npc => npc.id === spec.targetId && npc.alive && (npc.dim || 'wasteland') === activeDim);
            if (n) { tx = n.x + n.width / 2 + (Math.random() - 0.5) * 36; ty = n.y + n.height / 2 + (Math.random() - 0.5) * 36; }
          }
        }
        this.ultMeteors.push({
          x: tx + 210,
          y: ty - 420,
          tx, ty,
          vx: -10.5,
          vy: 21.0,
          life: 20,
          maxLife: 20,
          radius: 18 + Math.random() * 6
        });
        this.ultNextSpawnDelay = 5;
      }
    }

    if (this.ultMeteors && this.ultMeteors.length > 0) {
      const lvlMult = this.getPlayerLevelDamageMult();
      const isHyper = !!(window.State && State.userProfile && State.userProfile.hyperchargeTimer > 0);
      const baseDmg = 165 * lvlMult * (isHyper ? 1.35 : 1.0);
      const impactDim = window.State ? State.currentDimension : 'underground';

      for (let i = this.ultMeteors.length - 1; i >= 0; i--) {
        const m = this.ultMeteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life--;

        if (m.life <= 0) {
          if (window.AudioEngine && typeof AudioEngine.playUltSfx === 'function') {
            AudioEngine.playUltSfx('meteor_hit');
          }
          if (window.camera && typeof window.camera.triggerPunch === 'function') {
            window.camera.triggerPunch(-0.5, 1, 5.5, 0.025);
          }
          if (window.State && typeof State.triggerScreenShake === 'function') {
            State.triggerScreenShake(9, 14);
          }
          this.spawnGroundDecal(m.tx, m.ty, 'crater', '#a855f7', 42);
          this.spawnDebris(m.tx, m.ty, '#c084fc', 4);
          this.spawnHitSparks(m.tx, m.ty, '#e879f9', 6);
          this.explosions.push({
            x: m.tx, y: m.ty, radius: 14, maxRadius: 135,
            color: '#a855f7', secondaryColor: '#e879f9',
            isSubWaveform: true, life: 22, maxLife: 22
          });

          if (isCombatDim && window.Entities && Entities.hostileNpcs) {
            for (let j = 0; j < Entities.hostileNpcs.length; j++) {
              const n = Entities.hostileNpcs[j];
              if (!n.alive || (n.dim || 'wasteland') !== impactDim) continue;
              const cx = n.x + n.width / 2;
              const cy = n.y + n.height / 2;
              if (Math.hypot(cx - m.tx, cy - m.ty) <= 135) {
                const hitsSoFar = this.ultHitCounts[n.id] || 0;
                const scale = (n.tier === 'boss') ? Math.pow(0.62, hitsSoFar) : 1.0;
                this.ultHitCounts[n.id] = hitsSoFar + 1;
                const dmg = Math.max(1, Math.round(baseDmg * scale));
                if (typeof n.maxPoise !== 'number' || n.maxPoise <= 0) {
                  n.maxPoise = n.tier === 'boss' ? 340 : (n.tier === 'mid' ? 125 : 55);
                }
                n.poise = (n.poise === undefined ? n.maxPoise : n.poise) - 35;
                n.hitFlash = 5;
                const blastAng = Math.atan2(cy - m.ty, cx - m.tx);
                Entities.damageNpc(n, dmg, blastAng, 2.35);
                this.spawnDamageNumber(cx, n.y - 14, `☄️${dmg}`, '#e879f9', true);
              }
            }
          } else if (impactDim === 'underground' && window.Entities && Entities.trainingDummies) {
            for (let j = 0; j < Entities.trainingDummies.length; j++) {
              const d = Entities.trainingDummies[j];
              const cx = d.x + d.width / 2;
              const cy = d.y + d.height / 2;
              if (Math.hypot(cx - m.tx, cy - m.ty) <= 135) {
                const dmg = Math.round(baseDmg);
                d.hitFlash = 5;
                d.hitSquash = 1.0;
                this.spawnDamageNumber(cx, d.y - 14, `☄️${dmg}`, '#e879f9', true);
              }
            }
          }

          this.checkDestructibleDoors(m.tx, m.ty, 135, Math.round(baseDmg), true);
          this.ultMeteors.splice(i, 1);
        }
      }
    }
  },

  renderDamageNumbers(ctx) {
    if (!this.floatingNumbers || this.floatingNumbers.length === 0) return;
    ctx.save();
    ctx.textAlign = 'center';
    for (let i = 0; i < this.floatingNumbers.length; i++) {
      const fn = this.floatingNumbers[i];
      ctx.globalAlpha = Math.max(0, fn.life / fn.maxLife);
      ctx.font = `bold ${Math.floor(10 * fn.scale)}px "Share Tech Mono"`;
      ctx.fillStyle = '#000000';
      ctx.fillText(fn.text, fn.x + 1, fn.y + 1);
      ctx.fillStyle = fn.color;
      ctx.fillText(fn.text, fn.x, fn.y);
    }
    ctx.restore();
  }
};

window.Combat = Combat;
