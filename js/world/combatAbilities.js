/**
 * CLUB LOWLIFE // COMBAT ABILITIES: DASH AIM-ASSIST, ZIP-CHAIN & ASTRAL ECLIPSE
 * File: js/world/combatAbilities.js
 * Extends window.Combat and registers built-in abilities via Combat.registerAbility.
 */

Object.assign(Combat, {
  // =========================================================================
  // DASH AIM-ASSIST & MULTI-TARGET ZIP-CHAIN HELPERS
  // =========================================================================
  hasClearDashPath(x0, y0, x1, y1) {
    const activeObs = (window.Dimensions && typeof Dimensions.getActiveObstacles === 'function')
      ? Dimensions.getActiveObstacles()
      : [];
    const doors = (window.Dimensions && typeof Dimensions.getActiveDestructibleDoors === 'function')
      ? Dimensions.getActiveDestructibleDoors(window.State ? State.currentDimension : 'underground', true)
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
    if (window.Dimensions && typeof Dimensions.isCombatDimension === 'function' && Dimensions.isCombatDimension(activeDim) && Entities.hostileNpcs) {
      for (let i = 0; i < Entities.hostileNpcs.length; i++) {
        const n = Entities.hostileNpcs[i];
        if (!n.alive || (n.dim || 'wasteland') !== activeDim) continue;
        candidates.push(n);
      }
    } else if (Entities.trainingDummies && Entities.trainingDummies.some(d => (d.dim || 'underground') === activeDim)) {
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
    const isCombatDim = !!(window.Dimensions && typeof Dimensions.isCombatDimension === 'function' && Dimensions.isCombatDimension(activeDim));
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
    const doors = (window.Dimensions && typeof Dimensions.getActiveDestructibleDoors === 'function')
      ? Dimensions.getActiveDestructibleDoors(window.State ? State.currentDimension : 'underground', true)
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
      } else if (Entities.trainingDummies && Entities.trainingDummies.some(d => (d.dim || 'underground') === activeDim)) {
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

    if (window.Dimensions && typeof Dimensions.isCombatDimension === 'function' && Dimensions.isCombatDimension(activeDim) && Entities.hostileNpcs) {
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
    } else if (Entities.trainingDummies && Entities.trainingDummies.some(d => (d.dim || 'underground') === activeDim)) {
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

  updateUltimateStorm(isCombatDim) {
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
          } else if (window.Entities && Entities.trainingDummies && Entities.trainingDummies.some(d => (d.dim || 'underground') === impactDim)) {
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
  }
});

if (typeof Combat.registerAbility === 'function') {
  Combat.registerAbility('dash', () => Combat.triggerDash());
  Combat.registerAbility('astral_eclipse', () => Combat.triggerUltimate());
}
