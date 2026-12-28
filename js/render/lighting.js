/**
 * CLUB LOWLIFE // PRE-BAKED GLOW LIGHTING & ATMOSPHERIC OVERLAYS
 * File: js/render/lighting.js
 */

// Pre-baked Glow Sprite Lighting (zero per-frame createRadialGradient, zero 'lighter' flushes, strict cap)
function drawDimensionLighting(dim) {
  const now = _frameNow;
  const MAX_LIGHTS = 7;
  let drawn = 0;

  const addLight = (lx, ly, rad, r, g, b, alpha) => {
    if (drawn >= MAX_LIGHTS) return;
    if (!Number.isFinite(lx) || !Number.isFinite(ly) || !Number.isFinite(rad) || rad <= 4 || alpha <= 0) return;
    const drawRad = rad * 0.78;
    if (!isRectInView(lx - drawRad, ly - drawRad, drawRad * 2, drawRad * 2, 20)) return;
    const spr = getGlowSprite(r, g, b);
    if (!spr || typeof ctx.drawImage !== 'function') return;
    ctx.globalAlpha = Math.min(0.45, alpha * 1.15);
    ctx.drawImage(spr, lx - drawRad, ly - drawRad, drawRad * 2, drawRad * 2);
    drawn++;
  };

  const flicker = 0.92 + Math.sin(now * 0.011) * 0.08;
  const audioTel = (window.AudioEngine && typeof AudioEngine.getAudioTelemetry === 'function')
    ? AudioEngine.getAudioTelemetry()
    : { active: false, subEnergy: 0, onBeat: false, isVip: false };

  ctx.save();

  // Priority 1: Active Astral Eclipse meteors, live combat explosions & slashes
  if (typeof Combat !== 'undefined') {
    if (Combat.ultMeteors && Combat.ultMeteors.length > 0) {
      for (let i = 0; i < Combat.ultMeteors.length && drawn < MAX_LIGHTS; i++) {
        const m = Combat.ultMeteors[i];
        addLight(m.x, m.y, Math.max(95, m.radius * 5.2), 168, 85, 247, 0.34);
      }
    }
    if (Combat.explosions && Combat.explosions.length > 0) {
      for (let i = 0; i < Combat.explosions.length && drawn < MAX_LIGHTS; i++) {
        const exp = Combat.explosions[i];
        const a = Math.max(0, exp.life / (exp.maxLife || 24)) * 0.30;
        addLight(exp.x, exp.y, Math.max(30, exp.radius * 1.4), 0, 240, 255, a);
      }
    }
    if (Combat.meleeSlashes && Combat.meleeSlashes.length > 0) {
      for (let i = 0; i < Combat.meleeSlashes.length && drawn < MAX_LIGHTS; i++) {
        const s = Combat.meleeSlashes[i];
        const sx = (typeof s.originX === 'number') ? s.originX : s.x;
        const sy = (typeof s.originY === 'number') ? s.originY : s.y;
        if (s.isEnemySlash) addLight(sx, sy, 110, 255, 0, 60, 0.18);
        else addLight(sx, sy, 115, 250, 204, 21, 0.16);
      }
    }
    if (Combat.telegraphs && Combat.telegraphs.length > 0) {
      for (let i = 0; i < Combat.telegraphs.length && drawn < MAX_LIGHTS; i++) {
        const tg = Combat.telegraphs[i];
        if (tg.dim !== dim) continue;
        if (tg.type === 'molten_slam' || tg.type === 'orbital_strike') {
          addLight(tg.x, tg.y, (tg.radius || 75) * 1.1, 255, 64, 64, 0.14);
        }
      }
    }
  }

  // Priority 2: Active World Boss Auras (with CREATOR phase shift)
  if (drawn < MAX_LIGHTS && window.Entities && Entities.hostileNpcs) {
    for (let i = 0; i < Entities.hostileNpcs.length && drawn < MAX_LIGHTS; i++) {
      const n = Entities.hostileNpcs[i];
      if (!n.alive || (n.dim || 'wasteland') !== dim || n.tier !== 'boss') continue;
      const cx = n.x + n.width / 2;
      const cy = n.y + n.height / 2;
      if (n.id === 'boss_creator') {
        const ph = n.phase || 1;
        if (ph === 3) addLight(cx, cy, 195 * flicker, 250, 204, 21, 0.26);
        else if (ph === 2) addLight(cx, cy, 175 * flicker, 0, 240, 255, 0.23);
        else addLight(cx, cy, 155 * flicker, 236, 72, 153, 0.22);
      } else {
        addLight(cx, cy, 115, 255, 0, 60, 0.16);
      }
    }
  }

  // Priority 3: Core Dimension Landmarks & Portals
  if (drawn < MAX_LIGHTS) {
    if (dim === 'underground') {
      const masterBoost = audioTel.active ? (audioTel.subEnergy || 0) * 0.10 : 0;
      addLight(960, 165, 165 + masterBoost * 240, audioTel.isVip ? 74 : 0, audioTel.isVip ? 222 : 240, audioTel.isVip ? 128 : 255, 0.18 + masterBoost);
      addLight(1188, 165, 165, 163, 230, 53, 0.18);
      addLight(1685, 155, 120, 0, 240, 255, 0.17);
      addLight(1835, 155, 120, 250, 204, 21, 0.17);
      addLight(1985, 155, 120, 236, 72, 153, 0.17);
      addLight(2040, 715, 240 * flicker, 0, 240, 255, 0.16);
      addLight(2240, 940, 150, 236, 72, 153, 0.20);
      addLight(320, 235, 210, 125, 211, 252, 0.14);
      addLight(255, 272, 110 * flicker, 255, 0, 60, 0.16);
    } else if (dim === 'retrocade') {
      const beatBoost = audioTel.active ? (audioTel.subEnergy || 0) * 0.12 + (audioTel.onBeat ? 0.06 : 0) : 0;
      addLight(1200, 180, 230 + beatBoost * 260, audioTel.isVip ? 74 : 236, audioTel.isVip ? 222 : 72, audioTel.isVip ? 128 : 153, 0.20 + beatBoost);
      addLight(1190, 580, 310 + beatBoost * 220, audioTel.isVip ? 0 : 168, audioTel.isVip ? 240 : 85, audioTel.isVip ? 255 : 247, 0.14 + beatBoost * 0.65);
      addLight(340, 265, 165, 249, 115, 22, 0.18);
      addLight(1945, 215, 145, 192, 132, 252, 0.18);
      addLight(2195, 215, 160, 250, 204, 21, 0.20);
      addLight(840, 1090, 140, 0, 240, 255, 0.19);
      addLight(1560, 1090, 140, 244, 63, 94, 0.19);
    } else if (dim === 'wasteland') {
      addLight(2300, 2900, 250 * flicker, 251, 146, 60, 0.24);
      addLight(950, 4020, 230 * flicker, 249, 115, 22, 0.24);
      addLight(2100, 460, 170, 74, 222, 128, 0.18);
      addLight(3185, 1358, 160, 0, 240, 255, 0.18);
      addLight(5550, 3800, 220, 244, 63, 94, 0.20);
      addLight(690, 1060, 130, 168, 85, 247, 0.18);
      addLight(3210, 200, 160, 236, 72, 153, 0.20);
    } else if (dim === 'horizon') {
      const hPulse = 0.94 + Math.sin(now * 0.004) * 0.06;
      addLight(2700, 790, 330 * hPulse, 250, 204, 21, 0.22);
      addLight(2700, 3572, 200 * hPulse, 74, 222, 128, 0.22);
      addLight(920, 2275, 150, 250, 204, 21, 0.19);
      addLight(4440, 2275, 150, 244, 114, 182, 0.19);
      addLight(2970, 3800, 145, 74, 222, 128, 0.20);
      addLight(2430, 3800, 145, 0, 240, 255, 0.20);
    }
  }

  // Priority 4: Player Aura (only if light budget allows)
  if (drawn < MAX_LIGHTS && window.Entities && Entities.player) {
    const p = Entities.player;
    const isHyper = window.State && State.userProfile && State.userProfile.hyperchargeTimer > 0;
    const isOver = window.State && State.userProfile && State.userProfile.djOverdriveTimer > 0;
    if (isHyper) addLight(p.x + 13, p.y + 19, 130, 250, 204, 21, 0.18);
    else if (isOver) addLight(p.x + 13, p.y + 19, 120, 236, 72, 153, 0.16);
  }

  ctx.restore();
}

function drawWastelandLighting() {
  drawDimensionLighting('wasteland');
}

function drawAmbientDustOverlay(dim) {
  ctx.save();
  const t = _frameNow * 0.001;
  if (dim === 'underground') {
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#00f0ff';
    for (let i = 0; i < 14; i += 2) {
      const x = ((i * 173 + t * (12 + (i % 4) * 4)) % (canvas.width + 40)) - 20;
      const y = ((i * 109 + Math.sin(t * 0.9 + i) * 14 + t * 7) % (canvas.height + 40)) - 20;
      ctx.fillRect(x, y, 2.5, 2.5);
    }
    ctx.fillStyle = '#cbd5e1';
    for (let i = 1; i < 14; i += 2) {
      const x = ((i * 173 + t * (10 + (i % 3) * 4)) % (canvas.width + 40)) - 20;
      const y = ((i * 109 + Math.sin(t * 0.8 + i) * 14 + t * 6) % (canvas.height + 40)) - 20;
      ctx.fillRect(x, y, 1.8, 1.8);
    }
  } else if (dim === 'retrocade') {
    const audioTel = (window.AudioEngine && typeof AudioEngine.getAudioTelemetry === 'function')
      ? AudioEngine.getAudioTelemetry()
      : { active: false, subEnergy: 0, onBeat: false };
    const sz = audioTel.active ? (3 + (audioTel.subEnergy || 0) * 2.2) : 3;
    const cols = ['#ec4899', '#00f0ff', '#a855f7', '#facc15'];
    ctx.globalAlpha = audioTel.onBeat ? 0.34 : 0.22;
    for (let i = 0; i < 14; i++) {
      const x = ((i * 167 + t * (10 + (i % 5) * 4)) % (canvas.width + 40)) - 20;
      const y = canvas.height - (((i * 113 + t * (15 + (i % 4) * 5)) % (canvas.height + 40)) - 20);
      ctx.fillStyle = cols[i & 3];
      ctx.fillRect(x, y, sz, sz);
    }
  }
  ctx.restore();
}

function drawNirvanaSkyParticles() {
  ctx.save();
  const cols = ['#f9a8d4', '#facc15', '#c084fc', '#fdf4ff'];
  const nowS = _frameNow * 0.0008;
  ctx.globalAlpha = 0.32;
  for (let i = 0; i < 18; i++) {
    const t = nowS + i * 2.1;
    const x = ((i * 131 + t * 28) % (canvas.width + 40)) - 20;
    const y = canvas.height - (((i * 89 + t * 22) % (canvas.height + 40)) - 20);
    ctx.fillStyle = cols[i & 3];
    const sz = i % 3 === 0 ? 4 : 2.5;
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.restore();
}

function drawRainOverlay() {
  ctx.save();
  // Single batched stroke for all raindrops
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.30)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < rainDrops.length; i++) {
    const r = rainDrops[i];
    r.x += 2;
    r.y += r.speed;
    if (r.y > canvas.height) {
      r.y = -20;
      r.x = Math.random() * canvas.width;
    }
    ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x + 3, r.y + r.len);
  }
  ctx.stroke();

  // Lean 2-color ember motes (16 total)
  const emberT = _frameNow * 0.001;
  ctx.fillStyle = 'rgba(251, 146, 60, 0.50)';
  for (let e = 0; e < 16; e++) {
    if ((e % 3) === 0) continue;
    const ex = ((e * 179 + emberT * (18 + (e % 5) * 6)) % (canvas.width + 40)) - 20;
    const ey = canvas.height - (((e * 113 + emberT * (24 + (e % 4) * 7)) % (canvas.height + 40)) - 20);
    ctx.fillRect(ex, ey, 2, 2);
  }
  ctx.fillStyle = 'rgba(0, 240, 255, 0.42)';
  for (let e = 0; e < 16; e += 3) {
    const ex = ((e * 179 + emberT * (18 + (e % 5) * 6)) % (canvas.width + 40)) - 20;
    const ey = canvas.height - (((e * 113 + emberT * (24 + (e % 4) * 7)) % (canvas.height + 40)) - 20);
    ctx.fillRect(ex, ey, 2.5, 2.5);
  }

  ctx.restore();
}
