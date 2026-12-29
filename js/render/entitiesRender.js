/**
 * CLUB LOWLIFE // WORLD ENTITIES, TELEGRAPHS, COMBAT VFX & PLAYER RENDERER
 * File: js/render/entitiesRender.js
 */

function drawHoldingChamberInterior() {
  if (!isRectInView(3180, 3830, 820, 230, 40)) return;
  const tvX = 3200, tvY = 3850;
  ctx.fillStyle = '#292524'; ctx.fillRect(tvX, tvY, 52, 40);
  ctx.fillStyle = Math.random() < 0.5 ? '#e0f2fe' : '#ffffff';
  ctx.fillRect(tvX + 4, tvY + 4, 44, 32);

  const chairX = 3212, chairY = 3915;
  ctx.fillStyle = '#64748b'; ctx.fillRect(chairX + 4, chairY + 12, 16, 20);
  ctx.fillStyle = '#ec4899'; ctx.fillRect(chairX + 2, chairY + 4, 20, 16);
  ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(chairX + 12, chairY - 2, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 8px "Share Tech Mono"';
  ctx.fillText("CAPTIVE OLD SELF", chairX - 16, chairY + 38);

  ctx.save();
  ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
  ctx.fillRect(3840, 3940, 140, 90);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(3890, 3936, 55, 10);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(3890, 3936, 55, 10);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 8px "Share Tech Mono"';
  ctx.fillText("CRACKED MIRROR [E]", 3875, 3965);
  ctx.restore();
}

function drawWorldPropsAndNpcs(dim) {
  // Friendly NPCs (+ Quest ! / ? Indicators, viewport-culled)
  if (typeof Entities !== 'undefined' && Entities.friendlyNpcs) {
    (Entities.friendlyNpcs[dim] || []).forEach(n => {
      if (!isRectInView(n.x - 20, n.y - 30, 70, 80, 40)) return;
      const bob = n.dancePhase !== undefined ? Math.sin((_frameNow / 150) + n.dancePhase) * 3.5 : 0;
      drawPixelCharacter(n.x, n.y + bob, n.coat, n.visor, n.pants, 'down', false, 0);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px "Share Tech Mono"';
      ctx.fillText(n.name, n.x - 12, n.y - 8);
      if (window.QuestSystem && typeof QuestSystem.getNpcBadge === 'function') {
        const badge = QuestSystem.getNpcBadge(n.id);
        if (badge) {
          const qBob = Math.sin(_frameNow / 160) * 3;
          ctx.save();
          ctx.fillStyle = badge === '?' ? '#facc15' : '#a3e635';
          ctx.font = 'bold 14px "Chakra Petch"';
          ctx.textAlign = 'center';
          ctx.fillText(badge, n.x + (n.width || 26) / 2, n.y - 20 + qBob);
          ctx.restore();
        }
      }
    });
  }

  // Quest-Gated Secret Items (viewport-culled)
  if (window.QuestSystem && Array.isArray(QuestSystem.activeSecretItems)) {
    QuestSystem.activeSecretItems.forEach(si => {
      if (si.dim !== dim || !isRectInView(si.x - 30, si.y - 30, 60, 60, 40)) return;
      const pulse = 14 + Math.sin(_frameNow / 150) * 3;
      const floatY = si.y + Math.sin(_frameNow / 190 + si.x) * 4;
      ctx.save();
      ctx.strokeStyle = si.color || '#00f0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(si.x, floatY, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = si.color || '#00f0ff';
      ctx.font = 'bold 14px "Share Tech Mono"';
      ctx.textAlign = 'center';
      ctx.fillText(si.icon || '✨', si.x, floatY + 5);
      ctx.font = 'bold 8px "Share Tech Mono"';
      ctx.fillText(`[QUEST] ${si.name}`, si.x, floatY - 18);
      ctx.restore();
    });
  }

  // Interactive Lore Cassettes Rendering (viewport-culled)
  if (window.State && Array.isArray(State.loreTapes)) {
    State.loreTapes.forEach(t => {
      if (t.dim === dim && isRectInView(t.x - 30, t.y - 30, 60, 60, 40)) {
        const isFound = State.userProfile && State.userProfile.discoveredLoreTapes && State.userProfile.discoveredLoreTapes.includes(t.id);
        const floatBob = Math.sin(_frameNow / 200 + t.x) * 4;

        ctx.save();
        ctx.fillStyle = isFound ? 'rgba(156, 163, 175, 0.35)' : 'rgba(245, 158, 11, 0.45)';
        ctx.beginPath();
        ctx.arc(t.x, t.y + floatBob, 14 + Math.sin(_frameNow / 150) * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isFound ? '#374151' : '#b45309';
        ctx.fillRect(t.x - 12, t.y - 8 + floatBob, 24, 16);
        ctx.strokeStyle = isFound ? '#9ca3af' : '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(t.x - 12, t.y - 8 + floatBob, 24, 16);

        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(t.x - 5, t.y + floatBob, 3, 0, Math.PI * 2);
        ctx.arc(t.x + 5, t.y + floatBob, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isFound ? '#9ca3af' : '#facc15';
        ctx.font = 'bold 7px "Share Tech Mono"';
        ctx.textAlign = 'center';
        ctx.fillText("TAPE [E]", t.x, t.y - 12 + floatBob);
        ctx.restore();
      }
    });
  }

  // Boss Telegraphed Ground Warning Zones (Upgraded with Lock Brackets, Chevrons & Imminent Flash)
  if (typeof Combat !== 'undefined' && Combat.telegraphs) {
    const nowTg = Date.now();
    Combat.telegraphs.forEach(tg => {
      if (tg.dim !== dim) return;
      const pct = Math.max(0, Math.min(1, 1 - (tg.timer / (tg.maxTimer || 40))));
      const imminent = tg.timer <= 6;
      const strokeCol = imminent ? '#ffffff' : tg.color;
      ctx.save();
      if (tg.type === 'molten_slam' || tg.type === 'orbital_strike') {
        ctx.fillStyle = tg.color;
        ctx.globalAlpha = 0.14 + pct * 0.24;
        ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.radius * pct, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = imminent ? 0.98 : 0.85;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = imminent ? 3 : 2.2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(tg.x - 12, tg.y); ctx.lineTo(tg.x + 12, tg.y);
        ctx.moveTo(tg.x, tg.y - 12); ctx.lineTo(tg.x, tg.y + 12);
        ctx.stroke();
        // 4 rotating target lock brackets
        const lockR = Math.max(18, tg.radius * (1.06 - pct * 0.22));
        const rot = nowTg * 0.005;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2;
        for (let b = 0; b < 4; b++) {
          const a = rot + (b * Math.PI) / 2;
          ctx.beginPath();
          ctx.arc(tg.x, tg.y, lockR, a - 0.22, a + 0.22);
          ctx.stroke();
        }
      } else if (tg.type === 'rail_beam') {
        const endX = tg.x + Math.cos(tg.angle) * tg.length;
        const endY = tg.y + Math.sin(tg.angle) * tg.length;
        ctx.strokeStyle = tg.color;
        ctx.globalAlpha = 0.25 + pct * 0.45;
        ctx.lineWidth = tg.width * pct;
        ctx.beginPath(); ctx.moveTo(tg.x, tg.y); ctx.lineTo(endX, endY); ctx.stroke();
        ctx.globalAlpha = imminent ? 1.0 : 0.95;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = imminent ? 3 : 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(tg.x, tg.y); ctx.lineTo(endX, endY); ctx.stroke();
        ctx.setLineDash([]);
        // Directional chevron ticks along beam path
        const cosA = Math.cos(tg.angle);
        const sinA = Math.sin(tg.angle);
        const perpX = -sinA;
        const perpY = cosA;
        const chevOff = (nowTg * 0.14) % 70;
        ctx.lineWidth = 1.8;
        for (let d = 40 + chevOff; d < tg.length - 20; d += 70) {
          const cx = tg.x + cosA * d;
          const cy = tg.y + sinA * d;
          ctx.beginPath();
          ctx.moveTo(cx - cosA * 8 + perpX * 8, cy - sinA * 8 + perpY * 8);
          ctx.lineTo(cx + cosA * 5, cy + sinA * 5);
          ctx.lineTo(cx - cosA * 8 - perpX * 8, cy - sinA * 8 - perpY * 8);
          ctx.stroke();
        }
      }
      ctx.restore();
    });
  }

  // Live Enemy Wind-Up Ground Telegraphs (Underneath Characters)
  const isCombatDim = window.Dimensions && typeof Dimensions.isCombatDimension === 'function'
    ? Dimensions.isCombatDimension(dim)
    : false;
  if (isCombatDim && typeof Entities !== 'undefined' && Entities.hostileNpcs) {
    Entities.hostileNpcs.forEach(n => {
      if (!n.alive || (n.dim || 'wasteland') !== dim || !(n.windupTimer > 0) || !(n.windupMax > 0)) return;
      if (!isRectInView(n.x - 180, n.y - 180, 360, 360, 40)) return;
      const pct = Math.max(0, Math.min(1, 1 - (n.windupTimer / n.windupMax)));
      const imminent = n.windupTimer <= 5;
      const ncx = n.x + n.width / 2;
      const ncy = n.y + n.height / 2;
      const wAng = typeof n.windupAngle === 'number' ? n.windupAngle : 0;

      ctx.save();
      if (n.windupType === 'melee') {
        const rad = n.windupRadius || 48;
        // Expanding crimson fill sector
        ctx.fillStyle = imminent ? '#facc15' : '#ff003c';
        ctx.globalAlpha = 0.16 + pct * 0.24;
        ctx.beginPath();
        ctx.moveTo(ncx, ncy);
        ctx.arc(ncx, ncy, Math.max(4, rad * pct), wAng - 0.72, wAng + 0.72);
        ctx.closePath();
        ctx.fill();
        // Outer dashed (or solid imminent) boundary wedge
        ctx.globalAlpha = imminent ? 0.96 : 0.85;
        ctx.strokeStyle = imminent ? '#ffffff' : '#ff003c';
        ctx.lineWidth = imminent ? 2.5 : 1.8;
        ctx.setLineDash(imminent ? [] : [5, 4]);
        ctx.beginPath();
        ctx.moveTo(ncx, ncy);
        ctx.arc(ncx, ncy, rad, wAng - 0.72, wAng + 0.72);
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (n.windupType === 'ranged' || n.windupType === 'boss_spread') {
        const sightLen = n.windupRadius || 170;
        const spreads = n.windupType === 'boss_spread'
          ? ((n.id === 'boss_creator' && n.phase === 3) ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.25, 0, 0.25])
          : [0];
        ctx.strokeStyle = imminent ? '#ffffff' : (n.visor || '#ff003c');
        ctx.lineWidth = imminent ? 2.2 : 1.4;
        ctx.globalAlpha = 0.35 + pct * 0.55;
        ctx.setLineDash(imminent ? [] : [6, 5]);
        spreads.forEach(sp => {
          const sa = wAng + sp;
          ctx.beginPath();
          ctx.moveTo(ncx, ncy);
          ctx.lineTo(ncx + Math.cos(sa) * sightLen, ncy + Math.sin(sa) * sightLen);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        // Growing charging plasma orb
        const orbX = ncx + Math.cos(wAng) * 14;
        const orbY = ncy + Math.sin(wAng) * 14;
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = imminent ? '#ffffff' : (n.visor || '#ff003c');
        ctx.beginPath();
        ctx.arc(orbX, orbY, 3 + pct * 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (n.windupType === 'boss_nova') {
        const novaR = n.windupRadius || 85;
        const novaCol = n.id === 'boss_chorus_valkyrie' ? '#facc15' : '#00f0ff';
        ctx.strokeStyle = imminent ? '#ffffff' : novaCol;
        ctx.globalAlpha = 0.45 + pct * 0.45;
        ctx.lineWidth = imminent ? 3 : 2;
        ctx.beginPath();
        ctx.arc(ncx, ncy, Math.max(6, novaR * pct), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(ncx, ncy, novaR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        for (let k = 0; k < 10; k++) {
          const ra = (Math.PI * 2 * k) / 10;
          ctx.beginPath();
          ctx.moveTo(ncx + Math.cos(ra) * 14, ncy + Math.sin(ra) * 14);
          ctx.lineTo(ncx + Math.cos(ra) * novaR, ncy + Math.sin(ra) * novaR);
          ctx.stroke();
        }
      } else if (n.windupType === 'boss_fan') {
        const fanR = 125;
        const fanCol = n.id === 'boss_velvet_cherub' ? '#ec4899' : '#ff003c';
        ctx.fillStyle = imminent ? '#facc15' : fanCol;
        ctx.globalAlpha = 0.14 + pct * 0.20;
        ctx.beginPath();
        ctx.moveTo(ncx, ncy);
        ctx.arc(ncx, ncy, fanR, wAng - 0.55, wAng + 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = imminent ? '#ffffff' : fanCol;
        ctx.lineWidth = imminent ? 2.4 : 1.5;
        for (let s = -0.5; s <= 0.5; s += 0.25) {
          ctx.beginPath();
          ctx.moveTo(ncx, ncy);
          ctx.lineTo(ncx + Math.cos(wAng + s) * fanR, ncy + Math.sin(wAng + s) * fanR);
          ctx.stroke();
        }
      }
      ctx.restore();
    });
  }

  // Persistent Combat Ground Decals (Scorch Marks, Craters, Slash Burns)
  if (typeof Combat !== 'undefined' && Combat.groundDecals && Combat.groundDecals.length > 0) {
    Combat.groundDecals.forEach(dc => {
      if (!isRectInView(dc.x - dc.radius, dc.y - dc.radius, dc.radius * 2, dc.radius * 2, 20)) return;
      const alpha = Math.min(0.62, (dc.life / (dc.maxLife || 360)) * 0.72);
      ctx.save();
      ctx.translate(dc.x, dc.y);
      ctx.globalAlpha = alpha;
      if (dc.kind === 'slash_burn') {
        ctx.rotate(dc.angle);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(-dc.radius, -4, dc.radius * 2, 8);
        ctx.strokeStyle = dc.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-dc.radius * 0.9, 0);
        ctx.lineTo(dc.radius * 0.9, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(8, 10, 16, 0.72)';
        ctx.beginPath();
        ctx.ellipse(0, 0, dc.radius, dc.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = dc.color;
        ctx.lineWidth = 1.2;
        if (dc.kind === 'crater') {
          for (let k = 0; k < 5; k++) {
            const ca = dc.angle + k * 1.25;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ca) * 4, Math.sin(ca) * 3);
            ctx.lineTo(Math.cos(ca) * dc.radius * 1.05, Math.sin(ca) * dc.radius * 0.7);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    });
  }

  // Active Enemies (Strictly Viewport-Culled)
  if (isCombatDim && typeof Entities !== 'undefined' && Entities.hostileNpcs) {
    Entities.hostileNpcs.forEach(n => {
      if (!n.alive || (n.dim || 'wasteland') !== dim) return;
      if (!isRectInView(n.x - 60, n.y - 60, (n.width || 30) + 120, (n.height || 40) + 120, 40)) return;
      const isHit = n.hitFlash > 0;
      const coatCol = isHit ? '#ffffff' : n.coat;
      const visorCol = isHit ? '#00f0ff' : n.visor;
      const pantsCol = isHit ? '#e2e8f0' : n.pants;
      const isStaggered = (n.staggerTimer || 0) > 0;
      const enemyFacing = n.facing || 'down';
      const enemyMoving = !!n.isMovingNow && !isStaggered;
      const windupPct = (n.windupTimer > 0 && n.windupMax > 0) ? Math.max(0, Math.min(1, 1 - (n.windupTimer / n.windupMax))) : 0;
      const cState = {
        hitSquash: n.hitSquash || 0,
        staggered: isStaggered,
        kbVx: n.knockbackVx || 0,
        windupPct,
        windupAngle: n.windupAngle || 0,
        windupType: n.windupType || null
      };

      if (n.tier === 'boss') {
        const isCreator = n.id === 'boss_creator';
        if (isCreator) {
          const ph = n.phase || 1;
          const haloCol = ph === 3 ? '#facc15' : (ph === 2 ? '#00f0ff' : '#ec4899');
          const cMidX = n.x + n.width / 2;
          const cMidY = n.y + n.height / 2;
          ctx.save();
          ctx.strokeStyle = haloCol;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cMidX, cMidY, 44 + Math.sin(Date.now() * 0.008) * 6, 0, Math.PI * 2);
          ctx.stroke();
          if (ph >= 2) {
            ctx.strokeStyle = '#ffffff';
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.arc(cMidX, cMidY, 58, Date.now() * 0.003, Date.now() * 0.003 + Math.PI * 1.5);
            ctx.stroke();
          }
          ctx.restore();
        }
        drawPixelCharacter(n.x, n.y, coatCol, visorCol, pantsCol, enemyFacing, enemyMoving, Date.now() * 0.02, isCreator ? 1.55 : 1.4, false, null, cState);
        const barW = n.width + (isCreator ? 74 : 50);
        const barX = n.x - (isCreator ? 37 : 25);
        ctx.fillStyle = '#000'; ctx.fillRect(barX, n.y - 20, barW, 8);
        ctx.fillStyle = isHit ? '#ffffff' : (isCreator ? (n.phase === 3 ? '#facc15' : (n.phase === 2 ? '#00f0ff' : '#ec4899')) : '#ff003c');
        ctx.fillRect(barX, n.y - 20, barW * Math.max(0, n.hp / n.maxHp), 8);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(barX, n.y - 20, barW, 8);
        // Boss Poise Bar
        if (typeof n.maxPoise === 'number' && n.maxPoise > 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(barX, n.y - 11, barW, 3);
          ctx.fillStyle = isStaggered ? '#facc15' : '#00f0ff';
          ctx.fillRect(barX, n.y - 11, barW * (isStaggered ? 1 : Math.max(0, (n.poise || 0) / n.maxPoise)), 3);
        }
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px "Share Tech Mono"';
        ctx.fillText(n.name, barX - 4, n.y - 25);
      } else if (n.tier === 'mid') {
        drawPixelCharacter(n.x, n.y, coatCol, visorCol, pantsCol, enemyFacing, enemyMoving, Date.now() * 0.02, 1.15, false, null, cState);
        ctx.fillStyle = visorCol;
        ctx.fillRect(n.x - 3, n.y + 12, 4, 8);
        ctx.fillRect(n.x + n.width - 1, n.y + 12, 4, 8);
        ctx.fillStyle = n.questId ? '#facc15' : '#ffffff'; ctx.font = '8px "Share Tech Mono"';
        ctx.fillText(n.questId ? `[QUEST] ${n.name}` : n.name, n.x - 10, n.y - 10);
      } else {
        drawPixelCharacter(n.x, n.y, coatCol, visorCol, pantsCol, enemyFacing, enemyMoving, Date.now() * 0.02, 1.0, false, null, cState);
        if (n.questId) {
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 8px "Share Tech Mono"';
          ctx.fillText(`[QUEST] ${n.name}`, n.x - 10, n.y - 10);
        }
      }

      // Pulsing Attack Wind-Up '!' Warning Indicator
      if (windupPct > 0) {
        const wImminent = n.windupTimer <= 5;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = `bold ${wImminent ? 16 : 13}px "Chakra Petch"`;
        ctx.fillStyle = wImminent ? '#facc15' : '#ff003c';
        const wyOff = n.tier === 'boss' ? 38 : 22;
        ctx.fillText('!', n.x + n.width / 2, n.y - wyOff - Math.abs(Math.sin(Date.now() * 0.025)) * 3);
        ctx.restore();
      }

      // Mini HP + Poise bars on damaged non-boss enemies
      if (n.tier !== 'boss' && (n.hp < n.maxHp || isStaggered)) {
        const bw = 34;
        const bx = n.x + n.width / 2 - bw / 2;
        ctx.fillStyle = '#000'; ctx.fillRect(bx, n.y - 7, bw, 4);
        ctx.fillStyle = isHit ? '#fff' : '#ff003c';
        ctx.fillRect(bx, n.y - 7, bw * Math.max(0, n.hp / n.maxHp), 4);
        if (typeof n.maxPoise === 'number' && n.maxPoise > 0) {
          ctx.fillStyle = isStaggered ? '#facc15' : '#00f0ff';
          ctx.fillRect(bx, n.y - 3, bw * (isStaggered ? 1 : Math.max(0, (n.poise || 0) / n.maxPoise)), 2);
        }
      }

      // Spinning Guard-Break Stagger Stars
      if (isStaggered) {
        const sAng = Date.now() * 0.012;
        ctx.save();
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 10px "Share Tech Mono"';
        ctx.textAlign = 'center';
        for (let k = 0; k < 3; k++) {
          const a = sAng + (k * Math.PI * 2) / 3;
          ctx.fillText('✦', n.x + n.width / 2 + Math.cos(a) * 14, n.y - 14 + Math.sin(a) * 4);
        }
        ctx.restore();
      }
    });
  }

  // Bouncing 3D-Height Debris Shards (culled & batched)
  if (typeof Combat !== 'undefined' && Combat.debrisShards && Combat.debrisShards.length > 0) {
    ctx.save();
    for (let i = 0; i < Combat.debrisShards.length; i++) {
      const d = Combat.debrisShards[i];
      if (!isRectInView(d.x - 12, d.y - d.z - 12, 24, 24 + d.z, 20)) continue;
      const ratio = Math.max(0, d.life / (d.maxLife || 60));
      ctx.globalAlpha = ratio * 0.38;
      ctx.fillStyle = '#000000';
      ctx.fillRect(d.x - d.size * 0.6, d.y - 1.5, d.size * 1.2, 3);
      ctx.globalAlpha = ratio;
      ctx.fillStyle = d.color;
      ctx.fillRect(d.x - d.size / 2, d.y - d.z - d.size / 2, d.size, d.size * 0.8);
    }
    ctx.restore();
  }

  // Loot Pickups (viewport-culled)
  if (typeof Entities !== 'undefined' && Entities.lootPickups) {
    for (let i = 0; i < Entities.lootPickups.length; i++) {
      const p = Entities.lootPickups[i];
      if ((p.dim || 'wasteland') !== dim || !isRectInView(p.x - 16, p.y - 16, 32, 32, 30)) continue;
      const floatY = p.y + Math.sin(_frameNow / 180 + p.floatOffset) * 3;
      if (p.type === 'amber_vial') {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(p.x - 4, floatY - 6, 8, 12);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x - 4, floatY - 6, 8, 12);
      } else if (p.type === 'rare_tape') {
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(p.x - 7, floatY - 5, 14, 10);
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x - 7, floatY - 5, 14, 10);
      } else if (p.type === 'coin') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(p.x, floatY, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const pDef = (window.WorldItems && WorldItems.PICKUP_TYPES && WorldItems.PICKUP_TYPES[p.type]) || null;
        const outerCol = (pDef && pDef.color) || p.color || '#00f0ff';
        const innerCol = (pDef && pDef.accentColor) || '#ffffff';
        const rad = p.radius || (pDef && pDef.radius) || 7;
        ctx.fillStyle = outerCol;
        ctx.beginPath();
        ctx.arc(p.x, floatY, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = innerCol;
        ctx.beginPath();
        ctx.arc(p.x, floatY, Math.max(2.5, rad * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawCombatVfxAndProjectiles(dim) {
  // Muzzle Flashes (layered halo, zero shadowBlur)
  if (typeof Combat !== 'undefined' && Combat.muzzleFlashes && Combat.muzzleFlashes.length > 0) {
    Combat.muzzleFlashes.forEach(mf => {
      if (!isRectInView(mf.x - 40, mf.y - 40, 80, 80, 20)) return;
      ctx.save();
      ctx.translate(mf.x, mf.y);
      ctx.rotate(mf.angle);
      const a = mf.life / mf.maxLife;
      ctx.globalAlpha = a * 0.45;
      ctx.fillStyle = mf.color;
      ctx.beginPath();
      ctx.moveTo(mf.radius * 1.75, 0);
      ctx.lineTo(-5, -mf.radius * 0.8);
      ctx.lineTo(0, 0);
      ctx.lineTo(-5, mf.radius * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(mf.radius * 1.3, 0);
      ctx.lineTo(-4, -mf.radius * 0.5);
      ctx.lineTo(0, 0);
      ctx.lineTo(-4, mf.radius * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  // Combat 2.0 Projectiles (layered halo, zero shadowBlur, culled)
  if (typeof Combat !== 'undefined' && Combat.projectiles && Combat.projectiles.length > 0) {
    Combat.projectiles.forEach(p => {
      if (!isRectInView(p.x - 50, p.y - 50, 100, 100, 30)) return;
      ctx.save();
      const mainCol = p.color || '#00f0ff';
      const trailCol = p.trailColor || '#ec4899';

      if (p.history && p.history.length > 1) {
        ctx.lineCap = 'round';
        for (let h = 0; h < p.history.length - 1; h++) {
          const frac = (h + 1) / p.history.length;
          ctx.strokeStyle = h % 2 === 0 ? mainCol : trailCol;
          ctx.globalAlpha = frac * 0.72;
          ctx.lineWidth = Math.max(1.5, p.radius * 1.4 * frac);
          ctx.beginPath();
          ctx.moveTo(p.history[h].x, p.history[h].y);
          ctx.lineTo(p.history[h + 1].x, p.history[h + 1].y);
          ctx.stroke();
        }
      }

      if (p.isCharged) {
        const rot = _frameNow * 0.014;
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = trailCol;
        ctx.lineWidth = 2;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(rot);
        ctx.beginPath(); ctx.ellipse(0, 0, p.radius * 1.65, p.radius * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.rotate(Math.PI / 2);
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(0, 0, p.radius * 1.45, p.radius * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      ctx.globalAlpha = 0.35;
      ctx.fillStyle = mainCol;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 1.85, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1.0;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 1.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  // Enemy Projectiles (layered halo, zero shadowBlur, culled)
  if (typeof Combat !== 'undefined' && Combat.enemyProjectiles && Combat.enemyProjectiles.length > 0) {
    ctx.save();
    for (let i = 0; i < Combat.enemyProjectiles.length; i++) {
      const ep = Combat.enemyProjectiles[i];
      if (!isRectInView(ep.x - 30, ep.y - 30, 60, 60, 20)) continue;
      const epCol = ep.color || '#ff003c';
      ctx.strokeStyle = epCol;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(ep.x, ep.y);
      ctx.lineTo(ep.x - ep.vx * 1.8, ep.y - ep.vy * 1.8);
      ctx.stroke();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = epCol;
      ctx.beginPath(); ctx.arc(ep.x, ep.y, ep.radius * 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1.0;
      ctx.beginPath(); ctx.arc(ep.x, ep.y, ep.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ep.x, ep.y, ep.radius * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Combat 2.0 Stylized Melee Slashes (zero shadowBlur)
  if (typeof Combat !== 'undefined' && Combat.meleeSlashes && Combat.meleeSlashes.length > 0) {
    Combat.meleeSlashes.forEach(s => {
      const progress = 1 - (s.life / (s.maxLife || 12));
      const alpha = Math.min(1, (s.life / (s.maxLife || 12)) * 1.25);
      ctx.save();
      ctx.globalAlpha = alpha;

      let baseAngle = Math.PI * 0.5;
      if (s.dir === 'up') baseAngle = -Math.PI * 0.5;
      else if (s.dir === 'down') baseAngle = Math.PI * 0.5;
      else if (s.dir === 'left') baseAngle = Math.PI;
      else if (s.dir === 'right') baseAngle = 0;
      if (typeof s.angle === 'number' && Number.isFinite(s.angle)) baseAngle = s.angle;

      if (s.type === 'stab_thrust') {
        ctx.translate(s.originX, s.originY);
        ctx.rotate(baseAngle);
        const reach = s.radius * (0.65 + progress * 0.65);

        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(reach * 0.45, -11 * (1 - progress * 0.4));
        ctx.lineTo(reach + 16, 0);
        ctx.lineTo(reach * 0.45, 11 * (1 - progress * 0.4));
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(reach * 0.5, -4.5);
        ctx.lineTo(reach + 10, 0);
        ctx.lineTo(reach * 0.5, 4.5);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = s.secondaryColor || '#00f0ff';
        ctx.lineWidth = 2.5;
        for (let c = 0; c < 2; c++) {
          const cx = reach * (0.45 + c * 0.32);
          ctx.beginPath();
          ctx.moveTo(cx - 10, -16 + c * 3);
          ctx.lineTo(cx + 6, 0);
          ctx.lineTo(cx - 10, 16 - c * 3);
          ctx.stroke();
        }
      } else if (s.type === 'crescent_sweep') {
        drawTaperedCrescent(ctx, s.originX, s.originY, s.radius, baseAngle - 1.25 + progress * 0.35, baseAngle + 1.25 + progress * 0.35, 18 * (1 - progress * 0.35), s.color, '#ffffff');
        ctx.globalAlpha = alpha * 0.45;
        drawTaperedCrescent(ctx, s.originX, s.originY, s.radius * 0.78, baseAngle - 1.4, baseAngle + 1.1, 10, s.secondaryColor || '#00f0ff', s.color);
      } else if (s.type === 'spinning_vortex') {
        const spinRot = _frameNow * 0.024;
        for (let b = 0; b < 3; b++) {
          const aStart = spinRot + (b * Math.PI * 2) / 3;
          drawTaperedCrescent(ctx, s.x, s.y, s.radius, aStart, aStart + 1.35, 15, s.color, '#ffffff');
        }
        ctx.strokeStyle = s.secondaryColor || '#00f0ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.radius * 0.52, 0, Math.PI * 2); ctx.stroke();
      } else if (s.type === 'ground_slam') {
        drawTaperedCrescent(ctx, s.originX, s.originY, s.radius, baseAngle - 1.45, baseAngle + 1.45, 24 * (1 - progress * 0.3), s.color, '#ffffff');
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        for (let f = -2; f <= 2; f++) {
          const fa = baseAngle + f * 0.35;
          ctx.beginPath();
          ctx.moveTo(s.originX, s.originY);
          ctx.lineTo(s.originX + Math.cos(fa) * (s.radius * 0.55), s.originY + Math.sin(fa) * (s.radius * 0.55) + 5);
          ctx.lineTo(s.originX + Math.cos(fa) * (s.radius * 1.05), s.originY + Math.sin(fa) * (s.radius * 1.05));
          ctx.stroke();
        }
      } else if (s.type === 'devastating_breaker') {
        const rot = _frameNow * 0.02;
        for (let b = 0; b < 4; b++) {
          const a0 = rot + (b * Math.PI) / 2;
          drawTaperedCrescent(ctx, s.x, s.y, s.radius * (0.7 + progress * 0.45), a0, a0 + 1.15, 18, s.color, '#ffffff');
        }
      }
      ctx.restore();
    });
  }

  // Explosions & 808 Sub-Bass Waveform Shockwaves (layered halo, zero shadowBlur)
  if (typeof Combat !== 'undefined' && Combat.explosions && Combat.explosions.length > 0) {
    Combat.explosions.forEach(exp => {
      if (!isRectInView(exp.x - exp.radius - 20, exp.y - exp.radius - 20, (exp.radius + 20) * 2, (exp.radius + 20) * 2, 20)) return;
      const lifeRatio = exp.life / (exp.maxLife || 28);
      ctx.save();
      ctx.globalAlpha = Math.min(1, lifeRatio * 1.2);

      if (exp.isSubWaveform) {
        ctx.strokeStyle = exp.color;
        ctx.lineWidth = 4.5 * lifeRatio;
        ctx.beginPath();
        const segments = 32;
        for (let i = 0; i <= segments; i++) {
          const theta = (i / segments) * Math.PI * 2;
          const wave = Math.sin(theta * 12 + _frameNow * 0.04) * (9 * lifeRatio);
          const r = exp.radius + wave;
          const wx = exp.x + Math.cos(theta) * r;
          const wy = exp.y + Math.sin(theta) * r;
          if (i === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 * lifeRatio;
        ctx.beginPath(); ctx.arc(exp.x, exp.y, exp.radius * 0.82, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.strokeStyle = exp.color;
        ctx.globalAlpha = Math.min(1, lifeRatio * 0.45);
        ctx.lineWidth = 10 * lifeRatio;
        ctx.beginPath(); ctx.arc(exp.x, exp.y, exp.radius, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = Math.min(1, lifeRatio * 1.15);
        ctx.lineWidth = 4.5 * lifeRatio;
        ctx.beginPath(); ctx.arc(exp.x, exp.y, exp.radius, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    });
  }

  // Directional Hit-Sparks & Particle Streaks (batched single save/restore, zero shadowBlur)
  if (typeof Combat !== 'undefined' && Combat.particles && Combat.particles.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < Combat.particles.length; i++) {
      const pt = Combat.particles[i];
      if (!isRectInView(pt.x - 16, pt.y - 16, 32, 32, 20)) continue;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = pt.size;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - pt.vx * 1.8, pt.y - pt.vy * 1.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Anime X-Cross Impact Flashes (zero shadowBlur)
  if (typeof Combat !== 'undefined' && Combat.impactFlashes && Combat.impactFlashes.length > 0) {
    Combat.impactFlashes.forEach(fl => {
      if (!isRectInView(fl.x - 36, fl.y - 36, 72, 72, 20)) return;
      const ratio = fl.life / fl.maxLife;
      ctx.save();
      ctx.translate(fl.x, fl.y);
      ctx.rotate(fl.angle);
      const r = fl.radius * (1.2 - ratio * 0.3);
      ctx.globalAlpha = ratio * 0.55;
      ctx.strokeStyle = fl.color;
      ctx.lineWidth = 5 * ratio;
      ctx.beginPath();
      ctx.moveTo(-r, 0); ctx.lineTo(r, 0);
      ctx.moveTo(0, -r); ctx.lineTo(0, r);
      ctx.stroke();
      ctx.globalAlpha = ratio;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2 * ratio;
      ctx.beginPath();
      ctx.moveTo(-r, 0); ctx.lineTo(r, 0);
      ctx.moveTo(0, -r); ctx.lineTo(0, r);
      ctx.stroke();
      ctx.restore();
    });
  }

  // Phase Dash Ghost Silhouettes (ultra-fast silhouette helper)
  if (typeof Combat !== 'undefined' && Combat.dashGhosts && Combat.dashGhosts.length > 0) {
    ctx.save();
    for (let i = 0; i < Combat.dashGhosts.length; i++) {
      const dg = Combat.dashGhosts[i];
      ctx.globalAlpha = (dg.life / dg.maxLife) * 0.48;
      drawCharacterSilhouette(dg.x, dg.y, dg.coat, dg.visor, dg.pants, dg.dir || 'down');
    }
    ctx.restore();
  }

  // Dash Aim-Assist Lock-On Reticle (zero shadowBlur, 4 rotating corner brackets)
  if (typeof Combat !== 'undefined' && typeof Combat.getPreviewDashTarget === 'function') {
    const assist = Combat.getPreviewDashTarget();
    if (assist && isRectInView(assist.x - 36, assist.y - 36, 72, 72, 16)) {
      const retCol = assist.isChain ? '#c084fc' : '#00f0ff';
      const pulse = 1 + Math.sin(_frameNow * 0.014) * 0.08;
      const r = 20 * pulse;
      const br = 7;
      ctx.save();
      ctx.translate(assist.x, assist.y);
      ctx.rotate(_frameNow * 0.004);
      ctx.strokeStyle = retCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r, -r + br); ctx.lineTo(-r, -r); ctx.lineTo(-r + br, -r);
      ctx.moveTo(r - br, -r); ctx.lineTo(r, -r); ctx.lineTo(r, -r + br);
      ctx.moveTo(r, r - br); ctx.lineTo(r, r); ctx.lineTo(r - br, r);
      ctx.moveTo(-r + br, r); ctx.lineTo(-r, r); ctx.lineTo(-r, r - br);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Active Astral Eclipse Purple Meteors (ground sigil + plasma tail + glow sprite + core)
  if (typeof Combat !== 'undefined' && Combat.ultMeteors && Combat.ultMeteors.length > 0) {
    const mGlow = getGlowSprite(168, 85, 247);
    for (let i = 0; i < Combat.ultMeteors.length; i++) {
      const m = Combat.ultMeteors[i];
      const progress = 1 - Math.max(0, m.life / (m.maxLife || 20));
      // Ground arcane target sigil
      if (isRectInView(m.tx - 48, m.ty - 48, 96, 96, 16)) {
        const sigR = 14 + progress * 28;
        ctx.save();
        ctx.translate(m.tx, m.ty);
        ctx.globalAlpha = 0.35 + progress * 0.45;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, sigR, sigR * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#f5d0fe';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-sigR * 0.65, 0); ctx.lineTo(sigR * 0.65, 0);
        ctx.moveTo(0, -sigR * 0.38); ctx.lineTo(0, sigR * 0.38);
        ctx.stroke();
        ctx.restore();
      }
      // Meteor diagonal tail + core
      if (isRectInView(m.x - 90, m.y - 170, 220, 220, 20)) {
        const tailX = m.x - m.vx * 8.5;
        const tailY = m.y - m.vy * 8.5;
        ctx.save();
        ctx.fillStyle = 'rgba(168, 85, 247, 0.45)';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(m.x - m.radius * 0.72, m.y - m.radius * 0.35);
        ctx.lineTo(m.x + m.radius * 0.72, m.y + m.radius * 0.35);
        ctx.closePath();
        ctx.fill();

        if (mGlow && typeof ctx.drawImage === 'function') {
          const gRad = m.radius * 2.4;
          ctx.globalAlpha = 0.65;
          ctx.drawImage(mGlow, m.x - gRad, m.y - gRad, gRad * 2, gRad * 2);
        }

        ctx.globalAlpha = 1.0;
        ctx.fillStyle = '#581c87';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(m.x - m.radius * 0.14, m.y + m.radius * 0.14, m.radius * 0.68, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(m.x - m.radius * 0.22, m.y + m.radius * 0.22, m.radius * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  if (typeof Combat !== 'undefined' && Combat.renderDamageNumbers) {
    Combat.renderDamageNumbers(ctx);
  }
}

function drawPlayerAndWaypoints(dim) {
  // Player, Rarity-Tiered Expressive Trails, Walk Animations & Relics
  if (typeof Entities !== 'undefined' && Entities.player) {
    const p = Entities.player;
    const skinId = State.userProfile && State.userProfile.activeSkin ? State.userProfile.activeSkin : 'enforcer';
    const currentSkin = (State.SKINS_DATA || []).find(s => s.id === skinId) || (State.SKINS_DATA ? State.SKINS_DATA[0] : { id: 'enforcer', rarity: 'common', coat: '#090b10', trim: '#161d2a', visor: '#00f0ff', pants: '#06080c' });
    const rarity = currentSkin.rarity || 'common';
    const hasGrossBeat = window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_gross_beat');
    const hasHaloRelic = window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_master_bus_halo');

    // Emit Rarity-Scaled Skin Trail Particles & After-Image Silhouettes
    updateAndDrawPlayerSkinTrail(p, currentSkin, rarity, hasGrossBeat);

    // Orbiting 808 Master Bus Halo Relic Orb (layered halo, zero shadowBlur)
    if (hasHaloRelic) {
      const orbAngle = _frameNow * 0.0045;
      const orbX = p.x + p.width / 2 + Math.cos(orbAngle) * 58;
      const orbY = p.y + p.height / 2 + Math.sin(orbAngle) * 58;
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x + p.width / 2, p.y + p.height / 2, 58, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.beginPath(); ctx.arc(orbX, orbY, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(orbX, orbY, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(orbX, orbY, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    if ((p.iFrames || 0) % 4 < 2) {
      drawPixelCharacter(p.x, p.y, currentSkin.coat, currentSkin.visor, currentSkin.pants, p.direction || 'down', p.isMoving || false, p.animTimer || 0, 1.0, true, currentSkin);
      const lvl = (State.userProfile && State.userProfile.level) ? State.userProfile.level : 1;
      const handleStr = (State.userProfile && State.userProfile.handle) ? State.userProfile.handle : "GUEST";
      renderPlayerCallsign(ctx, p.x, p.y, handleStr, lvl);
    }

    // Quest GPS Waypoint Compass Arrow around Player (zero shadowBlur)
    if (window.QuestSystem && typeof QuestSystem.getTrackedTarget === 'function') {
      const tgt = QuestSystem.getTrackedTarget();
      if (tgt && !tgt.crossDim && tgt.x !== null && tgt.y !== null) {
        const pcx = p.x + (p.width || 26) / 2;
        const pcy = p.y + (p.height || 38) / 2;
        const dist = Math.hypot(tgt.x - pcx, tgt.y - pcy);
        if (dist > 64) {
          const ang = Math.atan2(tgt.y - pcy, tgt.x - pcx);
          const ax = pcx + Math.cos(ang) * 44;
          const ay = pcy + Math.sin(ang) * 44;
          const gpsCol = tgt.isReady ? '#facc15' : '#a3e635';
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(ang);
          ctx.fillStyle = gpsCol;
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.moveTo(12, 0); ctx.lineTo(-8, -7.5); ctx.lineTo(-3, 0); ctx.lineTo(-8, 7.5);
          ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 1.0;
          ctx.beginPath();
          ctx.moveTo(9, 0); ctx.lineTo(-6, -5.5); ctx.lineTo(-3, 0); ctx.lineTo(-6, 5.5);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
    }
  }
}

function drawPortalsAndEntities(dim) {
  drawWorldPropsAndNpcs(dim);
  drawCombatVfxAndProjectiles(dim);
  drawPlayerAndWaypoints(dim);
}
