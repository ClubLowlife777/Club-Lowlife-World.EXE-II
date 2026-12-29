/**
 * CLUB LOWLIFE // COMBAT VFX, HIT-STOP, DEBRIS, LUNGES & DAMAGE NUMBERS
 * File: js/world/combatVfx.js
 * Extends window.Combat (loaded after js/world/combat.js).
 */

Object.assign(Combat, {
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
    const doors = (window.Dimensions && typeof Dimensions.getActiveDestructibleDoors === 'function')
      ? Dimensions.getActiveDestructibleDoors(window.State ? State.currentDimension : 'underground', true)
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
});
