/**
 * CLUB LOWLIFE // PROCEDURAL SPRITES, TRAILS, CRESCENTS, CALLSIGNS & PORTALS
 * File: js/render/sprites.js
 */

function getSkinAnimationTheme(skin) {
  const id = (skin && skin.id) ? skin.id : '';
  if (/dancing|spotify|apple|bassline|dj_|music|retrowave|synth|vinyl/.test(id)) return 'music';
  if (/bonfire|overdrive|highs|carbon|furnace/.test(id)) return 'ember';
  if (/static|crt|zero_frame|phase|glitch/.test(id)) return 'glitch';
  if (/creator|grandmaster|tape_winner|horizon|nirvana|blade|casshern|prime|legend/.test(id)) return 'celestial';
  return 'standard';
}

// Ultra-fast 4-rect ghost silhouette (used for dash ghosts & rarity echo trails)
function drawCharacterSilhouette(px, py, coatColor, visorColor, pantsColor, direction) {
  ctx.fillStyle = pantsColor || '#0f172a';
  ctx.fillRect(px + 5, py + 26, 6, 11);
  ctx.fillRect(px + 15, py + 26, 6, 11);
  ctx.fillStyle = coatColor || '#00f0ff';
  ctx.fillRect(px + 3, py + 12, 20, 18);
  ctx.fillRect(px + 5, py, 16, 14);
  ctx.fillStyle = visorColor || '#ffffff';
  if (direction === 'left') ctx.fillRect(px + 5, py + 6, 6, 3);
  else if (direction === 'right') ctx.fillRect(px + 15, py + 6, 6, 3);
  else if (direction === 'up') ctx.fillRect(px + 10, py + 3, 6, 2);
  else ctx.fillRect(px + 8, py + 6, 10, 3);
}

function updateAndDrawPlayerSkinTrail(p, skin, rarity, hasGrossBeat) {
  const pxMid = p.x + (p.width || 26) / 2;
  const pyBase = p.y + (p.height || 38) - 4;
  const primaryCol = skin.visor || '#00f0ff';
  const secondaryCol = skin.trim || '#ec4899';
  const theme = getSkinAnimationTheme(skin);

  // 1. After-image echoes using fast silhouette helper (capped lean: 3 mythic / 2 legendary / 2 epic)
  const echoChance = hasGrossBeat ? 0.55 : (rarity === 'mythic' ? 0.42 : (rarity === 'legendary' ? 0.28 : (rarity === 'epic' && window.Input && Input.keys && Input.keys.shift ? 0.25 : 0)));
  if (p.isMoving && Math.random() < echoChance) {
    const echoLife = rarity === 'mythic' ? 12 : 9;
    const maxEchoes = rarity === 'mythic' ? 3 : 2;
    playerEchoTrail.push({
      x: p.x, y: p.y, dir: p.direction, life: echoLife, maxLife: echoLife,
      coat: hasGrossBeat ? '#00f0ff' : secondaryCol,
      visor: primaryCol,
      pants: skin.pants || '#0f172a',
      isPrismatic: rarity === 'mythic'
    });
    while (playerEchoTrail.length > maxEchoes) playerEchoTrail.shift();
  }

  if (playerEchoTrail.length > 0) {
    ctx.save();
    for (let i = playerEchoTrail.length - 1; i >= 0; i--) {
      const echo = playerEchoTrail[i];
      echo.life--;
      if (echo.life <= 0) {
        playerEchoTrail.splice(i, 1);
      } else {
        const frac = echo.life / (echo.maxLife || 10);
        ctx.globalAlpha = frac * (echo.isPrismatic ? 0.42 : 0.30);
        const hueShiftCol = echo.isPrismatic ? ['#ec4899', '#00f0ff', '#facc15', '#a855f7'][i & 3] : echo.coat;
        drawCharacterSilhouette(echo.x, echo.y, hueShiftCol, echo.visor, echo.pants, echo.dir || 'down');
      }
    }
    ctx.restore();
  }

  // 2. Lean Rarity-Scaled Particle Trails (capped at 24, batched single save/restore, zero shadowBlur)
  const rateByRarity = { common: 0, uncommon: 0.18, rare: 0.32, epic: 0.45, legendary: 0.65, mythic: 0.78 };
  const spawnProb = rateByRarity[rarity] || 0;
  const shouldEmit = p.isMoving ? Math.random() < spawnProb : ((rarity === 'mythic' || rarity === 'legendary') && Math.random() < (rarity === 'mythic' ? 0.25 : 0.12));

  if (shouldEmit) {
    const colPool = rarity === 'mythic'
      ? [primaryCol, secondaryCol, '#facc15', '#ec4899', '#00f0ff']
      : (rarity === 'legendary' ? [primaryCol, secondaryCol, '#ffffff'] : [primaryCol, secondaryCol]);
    const pCol = colPool[Math.floor(Math.random() * colPool.length)];
    playerSkinParticles.push({
      x: pxMid + (Math.random() - 0.5) * 18,
      y: (theme === 'celestial' || rarity === 'mythic') ? p.y + 18 + (Math.random() - 0.5) * 18 : pyBase + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 1.4,
      vy: theme === 'ember' || theme === 'music' ? -0.9 - Math.random() * 1.1 : (Math.random() - 0.5) * 0.9,
      size: rarity === 'mythic' ? 3.5 : (rarity === 'legendary' ? 2.8 : 2.1),
      color: pCol,
      glyph: theme === 'music' && Math.random() < 0.3 ? '♪' : (rarity === 'mythic' && Math.random() < 0.25 ? '✦' : null),
      life: rarity === 'mythic' ? 24 : 18,
      maxLife: rarity === 'mythic' ? 24 : 18
    });
    while (playerSkinParticles.length > 24) playerSkinParticles.shift();
  }

  if (playerSkinParticles.length > 0) {
    ctx.save();
    for (let i = playerSkinParticles.length - 1; i >= 0; i--) {
      const pt = playerSkinParticles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life--;
      if (pt.life <= 0) {
        playerSkinParticles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      if (pt.glyph) {
        ctx.font = `bold ${Math.round(pt.size * 3.5)}px "Share Tech Mono"`;
        ctx.fillText(pt.glyph, pt.x, pt.y);
      } else {
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
    }
    ctx.restore();
  }
}

function drawTaperedCrescent(ctx, cx, cy, radius, startAngle, endAngle, thickness, outerColor, coreColor) {
  const steps = 18;
  const outerPts = [];
  const innerPts = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = startAngle + (endAngle - startAngle) * t;
    const profile = Math.sin(t * Math.PI);
    const rOuter = radius + (thickness * 0.45) * profile;
    const rInner = radius - (thickness * 0.55) * profile;
    outerPts.push({ x: cx + Math.cos(angle) * rOuter, y: cy + Math.sin(angle) * rOuter });
    innerPts.push({ x: cx + Math.cos(angle) * rInner, y: cy + Math.sin(angle) * rInner });
  }

  ctx.fillStyle = outerColor;
  ctx.beginPath();
  ctx.moveTo(outerPts[0].x, outerPts[0].y);
  for (let i = 1; i <= steps; i++) ctx.lineTo(outerPts[i].x, outerPts[i].y);
  for (let i = steps; i >= 0; i--) ctx.lineTo(innerPts[i].x, innerPts[i].y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = coreColor || '#ffffff';
  ctx.lineWidth = Math.max(1.8, thickness * 0.24);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle + 0.12, endAngle - 0.12);
  ctx.stroke();
}

// Dossier Section 7 Step 4: Render Level Tag in Overhead Player Callsign
function renderPlayerCallsign(ctx, px, py, handle, level = 1) {
  ctx.save();

  const headCenterX = px + 13;
  const tagY = py - 10;

  ctx.font = 'bold 9px "Share Tech Mono"';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';

  const cleanHandle = (handle || "UNREGISTERED").toUpperCase();
  const text = `[LVL ${level}] ${cleanHandle}`;
  const textWidth = ctx.measureText(text).width;
  const paddingX = 6;
  const pillHeight = 14;
  const pillY = tagY - pillHeight - 2;

  const isHypercharged = window.State && State.userProfile && State.userProfile.hyperchargeTimer > 0;
  const isOverdrive = window.State && State.userProfile && State.userProfile.djOverdriveTimer > 0;
  const borderColor = isHypercharged ? '#f59e0b' : (isOverdrive ? '#ec4899' : '#00f0ff');

  ctx.fillStyle = 'rgba(7, 8, 11, 0.88)';
  ctx.fillRect(headCenterX - (textWidth / 2) - paddingX, pillY, textWidth + (paddingX * 2), pillHeight);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(headCenterX - (textWidth / 2) - paddingX, pillY, textWidth + (paddingX * 2), pillHeight);

  ctx.fillStyle = borderColor;
  ctx.beginPath();
  ctx.moveTo(headCenterX - 3, pillY + pillHeight);
  ctx.lineTo(headCenterX + 3, pillY + pillHeight);
  ctx.lineTo(headCenterX, pillY + pillHeight + 3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, headCenterX, tagY - 2);

  ctx.restore();
}

// Memoized zero-allocation hex color shading helper (supports #rgb and #rrggbb)
const _hexShadeCache = {};
let _hexShadeCacheCount = 0;
function shadeHexColor(hex, delta) {
  if (typeof hex !== 'string' || hex.charCodeAt(0) !== 35) return hex;
  const key = hex + '|' + delta;
  if (_hexShadeCache[key]) return _hexShadeCache[key];
  let raw = hex.slice(1);
  if (raw.length === 3) raw = raw[0] + raw[0] + raw[1] + raw[1] + raw[2] + raw[2];
  if (raw.length !== 6) return hex;
  const num = parseInt(raw, 16);
  if (!Number.isFinite(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (num & 255) + delta));
  const out = '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  if (_hexShadeCacheCount < 600) {
    _hexShadeCache[key] = out;
    _hexShadeCacheCount++;
  }
  return out;
}

function drawPixelCharacter(px, py, coatColor, visorColor, pantsColor, direction, isMoving, animTimer, scale = 1.0, isPlayer = false, skinMeta = null, combatState = null) {
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(scale, scale);

  const coatHi = shadeHexColor(coatColor, 34);
  const coatLo = shadeHexColor(coatColor, -28);
  const pantsHi = shadeHexColor(pantsColor, 22);
  const pantsLo = shadeHexColor(pantsColor, -24);

  // Volume-preserving squash-and-stretch on hit recoil + knockback tilt
  if (combatState && combatState.hitSquash > 0.02) {
    const sq = Math.min(1, combatState.hitSquash);
    ctx.translate(13, 36);
    ctx.scale(1 + sq * 0.28, 1 - sq * 0.20);
    if (combatState.kbVx) {
      ctx.rotate(Math.max(-0.22, Math.min(0.22, combatState.kbVx * 0.022)));
    }
    ctx.translate(-13, -36);
  }
  // Enemy wind-up physical coil pose
  const isWindingUp = !!(combatState && combatState.windupPct > 0);
  if (isWindingUp) {
    const wp = Math.min(1, combatState.windupPct);
    const wa = combatState.windupAngle || 0;
    ctx.translate(-Math.cos(wa) * wp * 3.5, -Math.sin(wa) * wp * 2.5);
    ctx.translate(13, 34);
    ctx.rotate(-Math.cos(wa) * wp * 0.14);
    ctx.translate(-13, -34);
  }
  // Attack lunge lean on player melee swings
  const nowMs = Date.now();
  const isSwinging = isPlayer && typeof Combat !== 'undefined' && (nowMs - (Combat.lastWeaponSwingTime || 0)) < 220;
  if (isPlayer && typeof Combat !== 'undefined' && (nowMs - (Combat.lastWeaponSwingTime || 0)) < 180) {
    const swingLean = direction === 'right' ? 0.14 : (direction === 'left' ? -0.14 : 0);
    if (swingLean !== 0) {
      ctx.translate(13, 34);
      ctx.rotate(swingLean);
      ctx.translate(-13, -34);
    }
  }

  const rarity = skinMeta && skinMeta.rarity ? skinMeta.rarity : 'common';
  const theme = skinMeta ? getSkinAnimationTheme(skinMeta) : 'standard';
  const trimColor = (skinMeta && skinMeta.trim) ? skinMeta.trim : visorColor;

  // Rarity-scaled Expressive Walk Patterns (Glide/Float, Beat Groove, Agile Lean, Standard)
  let walkBob = isMoving ? Math.sin(animTimer * 0.35) * 3 : 0;
  let legOffset = isMoving ? Math.sin(animTimer * 0.35) * 4 : 0;
  let leanTilt = 0;

  if (skinMeta && (rarity === 'mythic' || rarity === 'legendary')) {
    const floatWave = Math.sin(nowMs * 0.0065) * (rarity === 'mythic' ? 3.2 : 2.0);
    walkBob = (isMoving ? Math.sin(animTimer * 0.32) * 2.5 : 0) + floatWave - (rarity === 'mythic' ? 2.5 : 1.0);
    legOffset = isMoving ? Math.sin(animTimer * 0.42) * 5.2 : Math.sin(nowMs * 0.004) * 1.2;
    if (isMoving) {
      leanTilt = direction === 'right' ? 0.09 : (direction === 'left' ? -0.09 : Math.sin(animTimer * 0.3) * 0.05);
    }
  } else if (skinMeta && (rarity === 'epic' || rarity === 'rare')) {
    walkBob = isMoving ? Math.sin(animTimer * 0.42) * 3.8 : Math.sin(nowMs * 0.004) * 0.8;
    legOffset = isMoving ? Math.sin(animTimer * 0.42) * 4.8 : 0;
    if (isMoving && rarity === 'epic') {
      leanTilt = direction === 'right' ? 0.06 : (direction === 'left' ? -0.06 : 0);
    }
  }

  // Single Ground Contact Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  ctx.beginPath(); ctx.ellipse(13, 37, 12.5, 4.2, 0, 0, Math.PI * 2); ctx.fill();

  // Mythic / Legendary Base Ring Aura under feet (no nested save/restore)
  if (isPlayer && (rarity === 'mythic' || rarity === 'legendary')) {
    ctx.strokeStyle = rarity === 'mythic' ? '#facc15' : visorColor;
    ctx.globalAlpha = rarity === 'mythic' ? 0.65 : 0.40;
    ctx.lineWidth = rarity === 'mythic' ? 2 : 1.3;
    ctx.beginPath();
    ctx.ellipse(13, 37, 17 + Math.sin(nowMs * 0.008) * 2, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1.0;
  }

  if (leanTilt !== 0) {
    ctx.translate(13, 24);
    ctx.rotate(leanTilt);
    ctx.translate(-13, -24);
  }

  // Glitch CRT slice shimmer on Glitch-theme skins
  if (theme === 'glitch' && Math.random() < 0.22) {
    ctx.translate((Math.random() - 0.5) * 3, 0);
  }

  // Player Charge Aura Vortex & Spiraling Particles
  if (isPlayer && typeof Combat !== 'undefined' && (Combat.isHoldingSlash || Combat.isChargingShoot)) {
    const startT = Combat.isHoldingSlash ? Combat.slashHoldStartTime : Combat.shootChargeStartTime;
    const holdSec = (nowMs - startT) / 1000;
    if (holdSec >= 0.15) {
      const auraCol = holdSec >= 1.4 ? '#a855f7' : (holdSec >= 0.7 ? '#facc15' : visorColor);
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = holdSec >= 1.4 ? 3 : 2;
      ctx.beginPath();
      ctx.arc(13, 18, 22 + Math.sin(nowMs / 45) * 4, 0, Math.PI * 2);
      ctx.stroke();

      for (let m = 0; m < 4; m++) {
        const angle = (nowMs * 0.008) + (m * Math.PI) / 2;
        const dist = 16 + ((nowMs * 0.05 + m * 8) % 14);
        ctx.fillStyle = m % 2 === 0 ? '#ffffff' : auraCol;
        ctx.fillRect(13 + Math.cos(angle) * dist - 1.5, 18 + Math.sin(angle) * dist - 1.5, 3, 3);
      }
    }
  }

  // Sheathed Cyber-Katana Scabbard behind Player torso (when not mid-swing)
  if (isPlayer && !isSwinging) {
    ctx.save();
    ctx.translate(13, 20 + walkBob);
    ctx.rotate(-0.62);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-13, -1.5, 22, 3);
    ctx.fillStyle = visorColor;
    ctx.fillRect(9, -2, 3, 4);
    ctx.restore();
  }

  // Expressive billowing cape / duster tails for Rare+ Skins
  if (skinMeta && (rarity === 'mythic' || rarity === 'legendary' || rarity === 'epic')) {
    const tailSway = isMoving ? Math.sin(animTimer * 0.45) * 4 : Math.sin(nowMs * 0.006) * 2;
    ctx.fillStyle = trimColor;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(1 + tailSway * 0.4, 24 + walkBob, 4, 9);
    ctx.fillRect(21 - tailSway * 0.4, 24 + walkBob, 4, 9);
    ctx.globalAlpha = 1.0;
  }

  // 2-Tone Shaded Legs & Techwear Boots
  const lLegH = Math.max(4, 11 - legOffset);
  const rLegH = Math.max(4, 11 + legOffset);
  ctx.fillStyle = pantsColor;
  ctx.fillRect(5, 26 + legOffset, 6, lLegH);
  ctx.fillRect(15, 26 - legOffset, 6, rLegH);
  // Outer highlight & inner shadow strips
  ctx.fillStyle = pantsHi;
  ctx.fillRect(5, 26 + legOffset, 1.5, lLegH);
  ctx.fillStyle = pantsLo;
  ctx.fillRect(9.5, 26 + legOffset, 1.5, lLegH);
  ctx.fillRect(19.5, 26 - legOffset, 1.5, rLegH);
  // Knee seams
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(5, 30 + legOffset * 0.6, 6, 1);
  ctx.fillRect(15, 30 - legOffset * 0.6, 6, 1);
  // Contoured dark boots with toe cap glint & trim sole
  ctx.fillStyle = '#090d16';
  ctx.fillRect(4, 34 + legOffset, 7, 4);
  ctx.fillRect(15, 34 - legOffset, 7, 4);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(4.5, 34.5 + legOffset, 4, 1.5);
  ctx.fillRect(15.5, 34.5 - legOffset, 4, 1.5);
  ctx.fillStyle = trimColor;
  ctx.fillRect(4, 37 + legOffset, 7, 1);
  ctx.fillRect(15, 37 - legOffset, 7, 1);

  // Articulated Swinging Arms (behind torso edge, raised on enemy wind-up)
  const armSwing = isMoving ? -legOffset * 0.65 : 0;
  const windupLift = isWindingUp ? -combatState.windupPct * 4.5 : 0;
  ctx.fillStyle = coatLo;
  ctx.fillRect(0, 14 + walkBob + armSwing + windupLift, 4, 10);
  ctx.fillStyle = coatColor;
  ctx.fillRect(0, 14 + walkBob + armSwing + windupLift, 2, 10);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 23 + walkBob + armSwing + windupLift, 4, 3);

  ctx.fillStyle = coatLo;
  ctx.fillRect(22, 14 + walkBob - armSwing + windupLift, 4, 10);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(22, 23 + walkBob - armSwing + windupLift, 4, 3);

  // 2-Tone Shaded Cyber-Coat Torso
  ctx.fillStyle = coatColor;
  ctx.fillRect(3, 12 + walkBob, 20, 18);
  // Right & bottom core shadow
  ctx.fillStyle = coatLo;
  ctx.fillRect(19, 12 + walkBob, 4, 18);
  ctx.fillRect(3, 27 + walkBob, 20, 3);
  // Upper-left shoulder key-light
  ctx.fillStyle = coatHi;
  ctx.fillRect(3, 12 + walkBob, 12, 3);
  ctx.fillRect(3, 12 + walkBob, 2, 9);
  // Center vest seam & chest core pip when facing down
  if (direction === 'down') {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(12, 13 + walkBob, 2, 15);
    ctx.fillStyle = visorColor;
    ctx.fillRect(12, 18 + walkBob, 2, 2);
  }
  if (skinMeta && (rarity !== 'common')) {
    ctx.fillStyle = trimColor;
    ctx.fillRect(3, 13 + walkBob, 2, 15);
    ctx.fillRect(21, 13 + walkBob, 2, 15);
  }
  ctx.fillStyle = coatColor;
  if (direction === 'up') ctx.fillRect(4, 28 + walkBob, 18, 6);
  else if (direction === 'left') ctx.fillRect(16, 24 + walkBob, 8, 8);
  else if (direction === 'right') ctx.fillRect(2, 24 + walkBob, 8, 8);

  // Popped jacket collar
  ctx.fillStyle = coatLo;
  ctx.fillRect(5, 10.5 + walkBob, 16, 3.5);
  ctx.fillStyle = coatHi;
  ctx.fillRect(5, 10.5 + walkBob, 16, 1.2);

  // Directional neon rim-light along lit shoulder edge (zero nested save/restore)
  ctx.globalAlpha = 0.50;
  ctx.fillStyle = visorColor;
  ctx.fillRect(3, 12 + walkBob, 1.5, 11);
  ctx.fillRect(3, 12 + walkBob, 7, 1.2);
  ctx.globalAlpha = 1.0;

  // Helmet Dome with crisp specular glint & neon rim accent (replaces 2 extra arc strokes)
  ctx.fillStyle = '#090b10';
  ctx.beginPath(); ctx.arc(13, 7 + walkBob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#263248';
  ctx.fillRect(7, 1 + walkBob, 6, 2);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = visorColor;
  ctx.fillRect(6, 0 + walkBob, 5, 1.5);
  ctx.globalAlpha = 1.0;

  // Mythic Golden Halo Crown Crest
  if (isPlayer && rarity === 'mythic') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(13, -3 + walkBob, 8, 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Multi-Layer Glowing Visor (outer colored bar + bright white hot-core slit)
  ctx.fillStyle = visorColor;
  if (direction === 'down') {
    ctx.fillRect(8, 5.5 + walkBob, 10, 3.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(9.5, 6.7 + walkBob, 7, 1.1);
  } else if (direction === 'left') {
    ctx.fillRect(5, 5.5 + walkBob, 6, 3.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(5.5, 6.7 + walkBob, 4.2, 1.1);
  } else if (direction === 'right') {
    ctx.fillRect(15, 5.5 + walkBob, 6, 3.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(16.2, 6.7 + walkBob, 4.2, 1.1);
  } else if (direction === 'up') {
    ctx.fillRect(10, 3 + walkBob, 6, 2);
  }

  // Visible Cyber-Katana with 2-Slice Afterimage Smear Trail (zero shadowBlur)
  if (isSwinging) {
    ctx.save();
    ctx.translate(13, 18 + walkBob);
    const swingAngle = ((nowMs - Combat.lastWeaponSwingTime) / 220) * Math.PI * 0.85;
    let dirBase = 0;
    if (direction === 'down') dirBase = Math.PI * 0.5;
    else if (direction === 'up') dirBase = -Math.PI * 0.5;
    else if (direction === 'left') dirBase = Math.PI;
    const bladeCol = Combat.lastWeaponColor || visorColor;
    ctx.rotate(dirBase - 0.4 + swingAngle - 0.44);
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = bladeCol;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(27, 0); ctx.stroke();
    ctx.rotate(0.22);
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(27, 0); ctx.stroke();
    ctx.rotate(0.22);
    ctx.globalAlpha = 1.0;
    ctx.strokeStyle = bladeCol;
    ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(28, 0); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(26, 0); ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawPortal(px, py, color1, color2, label) {
  if (!isRectInView(px - 40, py - 20, 160, 140, 30)) return;
  const time = _frameNow / 250;
  const cx = px + 40;
  const cy = py + 40;
  ctx.save();
  ctx.translate(cx, cy);

  // Dark void core disc
  ctx.fillStyle = 'rgba(4, 6, 14, 0.78)';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();

  // 3 rotating vortex arcs
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const aStart = time * 0.85 + (k * Math.PI * 2) / 3;
    ctx.strokeStyle = k % 2 === 0 ? color1 : color2;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 14 + k * 4.5, aStart, aStart + 1.35);
    ctx.stroke();
  }

  // Pulsing outer & inner rings
  ctx.strokeStyle = color1; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(0, 0, 30 + Math.sin(time) * 4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = color2; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 20 + Math.cos(time) * 4, 0, Math.PI * 2); ctx.stroke();

  // High-contrast label pill backdrop
  if (label) {
    ctx.font = 'bold 9px "Share Tech Mono"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(label).width;
    const pillW = tw + 12;
    ctx.fillStyle = 'rgba(7, 10, 18, 0.86)';
    ctx.fillRect(-pillW / 2, 46, pillW, 16);
    ctx.strokeStyle = color1;
    ctx.lineWidth = 1;
    ctx.strokeRect(-pillW / 2, 46, pillW, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, 0, 54);
  }
  ctx.restore();
}
