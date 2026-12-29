/**
 * CLUB LOWLIFE // TACTICAL RADAR, STYLE/ULT HUD, THREAT ARROWS & COMIC CUTSCENE
 * File: js/render/hud.js
 */

function drawOffscreenThreatIndicators(dim) {
  const isCombat = window.Dimensions && typeof Dimensions.isCombatDimension === 'function'
    ? Dimensions.isCombatDimension(dim)
    : false;
  if (!isCombat || !window.Entities || !Entities.player || !Entities.hostileNpcs) return;

  const headerBottom = cachedHeaderHeight + 14;
  const padX = 22;
  const padTop = headerBottom + 10;
  const padBottom = canvas.width < 640 ? 150 : 28;
  const centerScreenX = canvas.width / 2;
  const centerScreenY = canvas.height / 2;
  const zoom = camera.zoom || 1.0;

  ctx.save();
  Entities.hostileNpcs.forEach(n => {
    if (!n.alive || (n.dim || 'wasteland') !== dim) return;
    const cx = n.x + (n.width || 24) / 2;
    const cy = n.y + (n.height || 36) / 2;
    const dist = Math.hypot(cx - Entities.player.x, cy - Entities.player.y);

    // Show indicator if enemy is aggroed, quest target, or a boss within 850px, and currently outside the visible camera box
    const isRelevant = n.state === 'aggro' || !!n.questId || (n.tier === 'boss' && dist < 850);
    if (!isRelevant) return;

    const screenX = (cx - camera.x) * zoom;
    const screenY = (cy - camera.y) * zoom;

    const isOffscreen = (
      screenX < 12 ||
      screenX > canvas.width - 12 ||
      screenY < headerBottom ||
      screenY > canvas.height - 12
    );
    if (!isOffscreen) return;

    const angle = Math.atan2(screenY - centerScreenY, screenX - centerScreenX);
    const ix = Math.max(padX, Math.min(canvas.width - padX, screenX));
    const iy = Math.max(padTop, Math.min(canvas.height - padBottom, screenY));

    const col = n.questId ? '#facc15' : (n.tier === 'boss' ? '#ff003c' : (n.tier === 'mid' ? '#f97316' : '#f43f5e'));
    const pulse = 0.75 + Math.sin(_frameNow * 0.012) * 0.25;

    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(angle);
    const sz = n.tier === 'boss' ? 9 : 6.5;
    // Layered outer halo (replaces expensive shadowBlur)
    ctx.globalAlpha = pulse * 0.35;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sz + 3, 0);
    ctx.lineTo(-sz - 2, -sz * 0.95);
    ctx.lineTo(-sz * 0.45, 0);
    ctx.lineTo(-sz - 2, sz * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.moveTo(sz, 0);
    ctx.lineTo(-sz, -sz * 0.75);
    ctx.lineTo(-sz * 0.45, 0);
    ctx.lineTo(-sz, sz * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

// Cached offscreen static minimap layer (rebuilt only on dim/size/expand change)
const _radarCache = { key: null, canvas: null };

function getStaticRadarCanvas(dim, radarW, radarH, mapW, mapH, borderCol) {
  const key = `${dim}|${radarW}|${radarH}|${camera.radarExpanded ? 1 : 0}`;
  if (_radarCache.key === key && _radarCache.canvas) return _radarCache.canvas;
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  const off = document.createElement('canvas');
  off.width = radarW;
  off.height = radarH;
  const octx = off.getContext && off.getContext('2d');
  if (!octx || typeof octx.fillRect !== 'function') return null;

  const sx = radarW / mapW;
  const sy = radarH / mapH;

  octx.fillStyle = 'rgba(7, 10, 18, 0.90)';
  octx.fillRect(0, 0, radarW, radarH);
  octx.strokeStyle = borderCol;
  octx.lineWidth = 1.5;
  octx.strokeRect(0, 0, radarW, radarH);

  // Subtle Grid Inside Radar (single batched stroke)
  octx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  octx.lineWidth = 0.5;
  octx.beginPath();
  for (let gx = 1; gx < 4; gx++) {
    octx.moveTo((radarW * gx) / 4, 0);
    octx.lineTo((radarW * gx) / 4, radarH);
  }
  for (let gy = 1; gy < 3; gy++) {
    octx.moveTo(0, (radarH * gy) / 3);
    octx.lineTo(radarW, (radarH * gy) / 3);
  }
  octx.stroke();

  if (dim === 'underground') {
    octx.fillStyle = 'rgba(56, 189, 248, 0.16)'; octx.fillRect(35 * sx, 35 * sy, 600 * sx, 415 * sy);
    octx.fillStyle = 'rgba(14, 165, 233, 0.20)'; octx.fillRect(800 * sx, 35 * sy, 500 * sx, 320 * sy);
    octx.fillStyle = 'rgba(192, 132, 252, 0.18)'; octx.fillRect(1450 * sx, 35 * sy, 915 * sx, 445 * sy);
    octx.fillStyle = 'rgba(100, 116, 139, 0.14)'; octx.fillRect(1450 * sx, 505 * sy, 915 * sx, 660 * sy);
    octx.fillStyle = '#facc15';
    [1650, 1800, 1950].forEach(ax => {
      octx.fillRect(ax * sx, 120 * sy, Math.max(2.5, 70 * sx), Math.max(2.5, 70 * sy));
    });
    octx.fillStyle = '#ff003c'; octx.fillRect(180 * sx, 200 * sy, Math.max(3, 150 * sx), Math.max(2.5, 75 * sy));
    octx.fillStyle = '#4ade80'; octx.fillRect(880 * sx, 120 * sy, Math.max(3, 160 * sx), Math.max(2.5, 90 * sy));
    octx.fillStyle = '#a3e635'; octx.fillRect(1105 * sx, 120 * sy, Math.max(3, 165 * sx), Math.max(2.5, 90 * sy));
    octx.strokeStyle = '#ec4899'; octx.lineWidth = 1.5;
    octx.beginPath(); octx.arc(2240 * sx, 940 * sy, 3.5, 0, Math.PI * 2); octx.stroke();
    if (camera.radarExpanded) {
      octx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      octx.font = 'bold 7px "Share Tech Mono"';
      octx.fillText('MERCH', 80 * sx, 160 * sy);
      octx.fillText('STUDIO', 880 * sx, 105 * sy);
      octx.fillText('ARCADE', 1660 * sx, 105 * sy);
      octx.fillStyle = '#ec4899';
      octx.fillText('WARP', 2060 * sx, 945 * sy);
    }
  } else if (dim === 'retrocade') {
    octx.fillStyle = 'rgba(168, 85, 247, 0.16)'; octx.fillRect(35 * sx, 35 * sy, 645 * sx, 1130 * sy);
    octx.fillStyle = 'rgba(236, 72, 153, 0.28)'; octx.fillRect(980 * sx, 420 * sy, 420 * sx, 320 * sy);
    octx.fillStyle = 'rgba(0, 240, 255, 0.26)'; octx.fillRect(920 * sx, 120 * sy, 560 * sx, 145 * sy);
    octx.fillStyle = 'rgba(250, 204, 21, 0.16)'; octx.fillRect(1750 * sx, 35 * sy, 615 * sx, 1130 * sy);
    octx.fillStyle = '#facc15';
    octx.fillRect(1880 * sx, 180 * sy, Math.max(3, 130 * sx), Math.max(2.5, 70 * sy));
    octx.fillRect(2120 * sx, 180 * sy, Math.max(3, 150 * sx), Math.max(2.5, 70 * sy));
    octx.fillStyle = '#00f0ff';
    octx.fillRect(260 * sx, 220 * sy, Math.max(3, 160 * sx), Math.max(2.5, 100 * sy));
    octx.strokeStyle = '#00f0ff'; octx.lineWidth = 1.5;
    octx.beginPath(); octx.arc(840 * sx, 1090 * sy, 3.5, 0, Math.PI * 2); octx.stroke();
    octx.strokeStyle = '#ff003c';
    octx.beginPath(); octx.arc(1560 * sx, 1090 * sy, 3.5, 0, Math.PI * 2); octx.stroke();
    if (camera.radarExpanded) {
      octx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      octx.font = 'bold 7px "Share Tech Mono"';
      octx.fillText('LOUNGE', 180 * sx, 560 * sy);
      octx.fillText('DANCE', 1060 * sx, 600 * sy);
      octx.fillText('CASINO', 1880 * sx, 560 * sy);
    }
  } else if (dim === 'wasteland') {
    octx.fillStyle = 'rgba(74, 222, 128, 0.35)';
    octx.fillRect(1650 * sx, 260 * sy, 900 * sx, 560 * sy);
    octx.beginPath(); octx.arc(2300 * sx, 2900 * sy, 180 * sx, 0, Math.PI * 2); octx.fill();
    octx.strokeStyle = '#ec4899'; octx.lineWidth = 1.5;
    octx.beginPath(); octx.arc(690 * sx, 1060 * sy, 3.5, 0, Math.PI * 2); octx.stroke();
    octx.strokeStyle = '#a855f7';
    octx.beginPath(); octx.arc(3210 * sx, 200 * sy, 4, 0, Math.PI * 2); octx.stroke();
    if (camera.radarExpanded) {
      octx.fillStyle = '#4ade80'; octx.font = 'bold 7px "Share Tech Mono"';
      octx.fillText('SANCTUARY', 1720 * sx, 580 * sy);
      octx.fillText('BONFIRE', 2050 * sx, 2700 * sy);
      octx.fillStyle = '#c084fc'; octx.fillText('RIFT', 3320 * sx, 260 * sy);
    }
  } else if (dim === 'horizon') {
    octx.fillStyle = 'rgba(250, 204, 21, 0.25)'; octx.fillRect(1850 * sx, 220 * sy, 1700 * sx, 1140 * sy);
    octx.fillStyle = 'rgba(244, 114, 182, 0.22)';
    octx.fillRect(340 * sx, 2150 * sy, 1240 * sx, 1100 * sy);
    octx.fillRect(3820 * sx, 2150 * sy, 1240 * sx, 1100 * sy);
    octx.fillStyle = 'rgba(168, 85, 247, 0.22)';
    octx.fillRect(340 * sx, 420 * sy, 1240 * sx, 1100 * sy);
    octx.fillRect(3820 * sx, 420 * sy, 1240 * sx, 1100 * sy);
    octx.fillStyle = 'rgba(74, 222, 128, 0.35)'; octx.fillRect(2360 * sx, 3420 * sy, 680 * sx, 460 * sy);
    octx.strokeStyle = '#f472b6'; octx.lineWidth = 1.5;
    octx.beginPath(); octx.arc(2970 * sx, 3800 * sy, 3.5, 0, Math.PI * 2); octx.stroke();
    octx.strokeStyle = '#00f0ff';
    octx.beginPath(); octx.arc(2430 * sx, 3800 * sy, 3.5, 0, Math.PI * 2); octx.stroke();
    if (camera.radarExpanded) {
      octx.fillStyle = '#fde047'; octx.font = 'bold 7px "Share Tech Mono"';
      octx.fillText('CREATOR', 2420 * sx, 780 * sy);
      octx.fillStyle = '#f9a8d4';
      octx.fillText('CATHEDRAL', 500 * sx, 2700 * sy);
      octx.fillText('EUPHORIA', 4020 * sx, 2700 * sy);
      octx.fillStyle = '#4ade80'; octx.fillText('SAFE', 2520 * sx, 3650 * sy);
    }
  }

  // Static Obstacles / Walls baked once
  const obs = (window.Dimensions && typeof Dimensions.getActiveObstacles === 'function') ? Dimensions.getActiveObstacles() : [];
  octx.fillStyle = 'rgba(148, 163, 184, 0.42)';
  for (let i = 0; i < obs.length; i++) {
    const o = obs[i];
    octx.fillRect(o.x * sx, o.y * sy, Math.max(1, o.width * sx), Math.max(1, o.height * sy));
  }

  // Map Title Overlay
  const mapLabels = {
    underground: 'MAP // UNDERGROUND',
    retrocade: 'MAP // NIRVANA',
    wasteland: 'MAP // WASTELAND',
    horizon: 'MAP // END NIRVANA'
  };
  octx.fillStyle = 'rgba(7, 10, 18, 0.75)';
  octx.fillRect(2, radarH - 12, radarW - 4, 10);
  octx.fillStyle = borderCol;
  octx.font = 'bold 7.5px "Share Tech Mono"';
  octx.fillText(mapLabels[dim] || 'TACTICAL MAP', 5, radarH - 4);

  _radarCache.key = key;
  _radarCache.canvas = off;
  return off;
}

function drawTacticalRadar(dim) {
  if (!window.Entities || !Entities.player) return;

  const isMobile = canvas.width < 640;
  const headerBottom = cachedHeaderHeight + 6;
  const dimCfg = (window.State && State.DIMENSIONS && State.DIMENSIONS[dim])
    ? State.DIMENSIONS[dim]
    : { width: 2400, height: 1200, name: dim.toUpperCase() };

  const mapW = dimCfg.width || 2400;
  const mapH = dimCfg.height || 1200;

  const baseW = isMobile ? 118 : 156;
  const expandedW = isMobile ? Math.min(236, canvas.width - 20) : 276;
  const radarW = camera.radarExpanded ? expandedW : baseW;
  const radarH = Math.max(camera.radarExpanded ? 110 : 64, Math.round(radarW * (mapH / mapW)));
  const rx = canvas.width - radarW - 8;
  const ry = headerBottom;

  camera.radarBounds = { x: rx, y: ry, w: radarW, h: radarH };

  const themeColors = {
    underground: '#00f0ff',
    retrocade: '#ec4899',
    wasteland: '#00f0ff',
    horizon: '#a855f7'
  };
  const borderCol = themeColors[dim] || '#00f0ff';

  const sx = radarW / mapW;
  const sy = radarH / mapH;

  ctx.save();
  const staticRadar = getStaticRadarCanvas(dim, radarW, radarH, mapW, mapH, borderCol);
  if (staticRadar && typeof ctx.drawImage === 'function') {
    ctx.drawImage(staticRadar, rx, ry);
  } else {
    ctx.fillStyle = 'rgba(7, 10, 18, 0.90)';
    ctx.fillRect(rx, ry, radarW, radarH);
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx, ry, radarW, radarH);
  }

  // Dynamic Destructible Doors (Orange)
  const radarDoors = (window.Dimensions && typeof Dimensions.getActiveDestructibleDoors === 'function')
    ? Dimensions.getActiveDestructibleDoors(dim, true)
    : [];
  if (radarDoors.length > 0) {
    ctx.fillStyle = '#f97316';
    radarDoors.forEach(d => {
      ctx.fillRect(rx + d.x * sx - 1, ry + d.y * sy - 1, Math.max(2.5, d.width * sx), Math.max(2.5, d.height * sy));
    });
  }

  // 3. Undiscovered Lore Tapes (Amber dots)
  if (window.State && Array.isArray(State.loreTapes)) {
    const found = (State.userProfile && State.userProfile.discoveredLoreTapes) || [];
    ctx.fillStyle = '#f59e0b';
    for (let i = 0; i < State.loreTapes.length; i++) {
      const t = State.loreTapes[i];
      if (t.dim === dim && !found.includes(t.id)) {
        ctx.fillRect(rx + t.x * sx - 1.5, ry + t.y * sy - 1.5, 3, 3);
      }
    }
  }

  // 4. Unopened Chests (Gold dots)
  const chests = (window.Dimensions && typeof Dimensions.getActiveChests === 'function') ? Dimensions.getActiveChests() : [];
  if (chests.length > 0) {
    ctx.fillStyle = '#facc15';
    for (let i = 0; i < chests.length; i++) {
      const c = chests[i];
      if (!c.opened) ctx.fillRect(rx + c.x * sx - 1.5, ry + c.y * sy - 1.5, 3, 3);
    }
  }

  // 5. Friendly NPCs (Emerald dots)
  if (Entities.friendlyNpcs && Entities.friendlyNpcs[dim]) {
    ctx.fillStyle = '#4ade80';
    const fns = Entities.friendlyNpcs[dim];
    for (let i = 0; i < fns.length; i++) {
      ctx.fillRect(rx + fns[i].x * sx - 1.5, ry + fns[i].y * sy - 1.5, 3, 3);
    }
  }

  // 6. Hostiles, Quest Targets & World Bosses (fast fillRect dots)
  const radarIsCombat = window.Dimensions && typeof Dimensions.isCombatDimension === 'function'
    ? Dimensions.isCombatDimension(dim)
    : false;
  if (Entities.hostileNpcs && radarIsCombat) {
    const hns = Entities.hostileNpcs;
    for (let i = 0; i < hns.length; i++) {
      const n = hns[i];
      if (!n.alive || (n.dim || 'wasteland') !== dim) continue;
      if (n.questId) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(rx + n.x * sx - 2.5, ry + n.y * sy - 2.5, 5, 5);
      } else if (n.tier === 'boss') {
        ctx.fillStyle = '#ff003c';
        ctx.fillRect(rx + n.x * sx - 3, ry + n.y * sy - 3, 6, 6);
      } else {
        ctx.fillStyle = n.tier === 'mid' ? '#f97316' : 'rgba(244, 63, 94, 0.72)';
        ctx.fillRect(rx + n.x * sx - 1, ry + n.y * sy - 1, 2, 2);
      }
    }
  }

  // 6b. Active Quest Secret Items on Minimap (Lime beacons)
  if (window.QuestSystem && Array.isArray(QuestSystem.activeSecretItems)) {
    ctx.fillStyle = '#a3e635';
    QuestSystem.activeSecretItems.forEach(si => {
      if (si.dim === dim) ctx.fillRect(rx + si.x * sx - 2.5, ry + si.y * sy - 2.5, 5, 5);
    });
  }

  // 7. Current Camera Viewport Box on Minimap
  const vx = Math.max(rx, rx + camera.x * sx);
  const vy = Math.max(ry, ry + camera.y * sy);
  const vw = Math.min(radarW - (vx - rx), camera.width * sx);
  const vh = Math.min(radarH - (vy - ry), camera.height * sy);
  if (vw > 2 && vh > 2) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 1;
    ctx.strokeRect(vx, vy, vw, vh);
  }

  // 8. Player Position Dot
  const px = rx + Entities.player.x * sx;
  const py = ry + Entities.player.y * sy;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(px - 3.5, py - 3.5, 7, 7);
  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(px - 2.5, py - 2.5, 5, 5);

  // 9. Interactive Zoom & Map Expand Control Pills Below Radar
  const btnY = ry + radarH + 4;
  const btnH = isMobile ? 20 : 18;
  const halfW = Math.floor((radarW - 4) / 2);

  camera.zoomBtnBounds = { x: rx, y: btnY, w: halfW, h: btnH };
  camera.mapBtnBounds = { x: rx + halfW + 4, y: btnY, w: radarW - halfW - 4, h: btnH };

  ctx.fillStyle = 'rgba(11, 15, 25, 0.92)';
  ctx.fillRect(camera.zoomBtnBounds.x, camera.zoomBtnBounds.y, camera.zoomBtnBounds.w, camera.zoomBtnBounds.h);
  ctx.strokeStyle = '#00f0ff';
  ctx.lineWidth = 1;
  ctx.strokeRect(camera.zoomBtnBounds.x, camera.zoomBtnBounds.y, camera.zoomBtnBounds.w, camera.zoomBtnBounds.h);

  const zoomTag = camera.customZoom !== null
    ? `${Math.round(camera.zoom * 100)}%`
    : camera.zoomPreset.toUpperCase();
  ctx.fillStyle = '#00f0ff';
  ctx.font = 'bold 7.5px "Share Tech Mono"';
  ctx.textAlign = 'center';
  ctx.fillText(`🔍 ${zoomTag}`, camera.zoomBtnBounds.x + camera.zoomBtnBounds.w / 2, btnY + btnH - 5);

  ctx.fillStyle = 'rgba(11, 15, 25, 0.92)';
  ctx.fillRect(camera.mapBtnBounds.x, camera.mapBtnBounds.y, camera.mapBtnBounds.w, camera.mapBtnBounds.h);
  ctx.strokeStyle = borderCol;
  ctx.strokeRect(camera.mapBtnBounds.x, camera.mapBtnBounds.y, camera.mapBtnBounds.w, camera.mapBtnBounds.h);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(camera.radarExpanded ? '🗺️ MIN [-]' : '🗺️ MAP [+]', camera.mapBtnBounds.x + camera.mapBtnBounds.w / 2, btnY + btnH - 5);

  ctx.textAlign = 'left';
  ctx.restore();
}

function drawCombatStyleHud() {
  if (!window.Combat || typeof Combat.getStyleRankInfo !== 'function') return;
  const info = Combat.getStyleRankInfo();
  const now = _frameNow;
  const hasVamp = window.State && typeof State.hasRelicEquipped === 'function' && State.hasRelicEquipped('relic_vampire_limiter');
  const activeCooldownMs = hasVamp ? 560 : (Combat.DASH_COOLDOWN_MS || 850);
  const dashRem = Math.max(0, Combat.dashCooldown - now);
  const dashPct = 1 - Math.min(1, dashRem / activeCooldownMs);
  const beatActive = (now - (Combat.lastBeatSyncTime || 0)) < 450;
  const chainActive = (Combat.dashChainCount || 0) > 0 && now <= (Combat.dashChainWindowUntil || 0);

  const ultMax = Combat.ULT_MAX || 100;
  const ultPctVal = Math.max(0, Math.min(1, (Combat.ultCharge || 0) / ultMax));
  const ultReady = ultPctVal >= 1;
  const ultPulse = ultReady ? (0.65 + Math.sin(now * 0.012) * 0.35) : 1.0;
  const streak = Combat.unbrokenHits || 0;

  const isMobile = canvas.width < 640;
  const headerBottom = cachedHeaderHeight + 6;
  const wx = 8;
  const wy = headerBottom;
  const boxW = isMobile ? 144 : 168;
  const boxH = Combat.stylePoints > 0 ? 74 : 46;
  const barW = boxW - 14;

  camera.ultHudBounds = { x: wx, y: wy + 22, w: boxW, h: 22 };

  ctx.save();
  ctx.fillStyle = 'rgba(7, 10, 18, 0.88)';
  ctx.fillRect(wx, wy, boxW, boxH);
  ctx.strokeStyle = ultReady ? '#facc15' : (Combat.stylePoints > 0 ? info.color : 'rgba(0, 240, 255, 0.45)');
  ctx.lineWidth = ultReady ? 2 : 1.5;
  ctx.strokeRect(wx, wy, boxW, boxH);

  // Row 1: DASH / ZIP-CHAIN
  ctx.fillStyle = chainActive ? '#c084fc' : '#94a3b8';
  ctx.font = 'bold 8px "Share Tech Mono"';
  ctx.fillText(
    chainActive ? `⚡ CHAIN x${Combat.dashChainCount}!` : (dashPct >= 1 ? "DASH [SPC]: READY" : "DASH: RECHARGING"),
    wx + 7, wy + 11
  );
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(wx + 7, wy + 14, barW, 4);
  ctx.fillStyle = chainActive ? '#c084fc' : (dashPct >= 1 ? '#00f0ff' : '#a855f7');
  ctx.fillRect(wx + 7, wy + 14, barW * dashPct, 4);

  // Row 2: Dedicated Purple ULT [U] Meter
  ctx.fillStyle = ultReady ? '#facc15' : '#d8b4fe';
  ctx.font = 'bold 8px "Share Tech Mono"';
  ctx.fillText(
    ultReady ? "☄️ ULT [U]: READY!" : `☄️ ULT [U]: ${Math.floor(ultPctVal * 100)}%`,
    wx + 7, wy + 31
  );
  if (streak >= 3) {
    ctx.fillStyle = '#fb923c';
    ctx.fillText(`🔥x${streak}`, wx + boxW - (streak >= 10 ? 30 : 25), wy + 31);
  }
  ctx.fillStyle = '#1e1b2e';
  ctx.fillRect(wx + 7, wy + 35, barW, 5);
  ctx.globalAlpha = ultPulse;
  ctx.fillStyle = ultReady ? '#facc15' : '#a855f7';
  ctx.fillRect(wx + 7, wy + 35, barW * ultPctVal, 5);
  if (!ultReady && ultPctVal > 0.04) {
    ctx.fillStyle = '#e879f9';
    ctx.fillRect(wx + 7, wy + 35, barW * ultPctVal, 1.8);
  }
  ctx.globalAlpha = 1.0;

  // Row 3: Style Rank + Combo Multiplier + Beat Sync
  if (Combat.stylePoints > 0) {
    ctx.fillStyle = info.color;
    ctx.font = isMobile ? 'bold 10px "Chakra Petch"' : 'bold 11px "Chakra Petch"';
    ctx.fillText(`RANK: ${info.rank}`, wx + 7, wy + 57);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px "Share Tech Mono"';
    ctx.fillText(`${Combat.comboHits} HIT // ${info.mult.toFixed(2)}x🪙`, wx + 7, wy + 68);

    if (beatActive) {
      ctx.fillStyle = '#facc15';
      ctx.fillText("🎵 BEAT!", wx + boxW - 44, wy + 68);
    }
  }
  ctx.restore();
}

function drawCloseUpSkinPortrait(skin, cx, cy, scale, prog) {
  const coat = skin.coat || '#090b10';
  const trim = skin.trim || '#a855f7';
  const visor = skin.visor || '#c084fc';
  const rarity = skin.rarity || 'common';
  const theme = getSkinAnimationTheme(skin);
  const coatHi = shadeHexColor(coat, 38);
  const coatLo = shadeHexColor(coat, -32);
  const trimHi = shadeHexColor(trim, 32);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Sacred-geometry astral halo behind mythic/legendary/celestial skins
  if (rarity === 'mythic' || rarity === 'legendary' || theme === 'celestial') {
    ctx.save();
    ctx.strokeStyle = rarity === 'mythic' ? '#facc15' : '#e879f9';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, -34, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-60, -34); ctx.lineTo(-42, -34);
    ctx.moveTo(42, -34); ctx.lineTo(60, -34);
    ctx.moveTo(0, -90); ctx.lineTo(0, -76);
    ctx.stroke();
    ctx.restore();
  }

  // Shoulders & Jacket Silhouette
  ctx.fillStyle = coatLo;
  ctx.beginPath();
  ctx.moveTo(-78, 92);
  ctx.lineTo(-68, 22);
  ctx.lineTo(-26, 2);
  ctx.lineTo(26, 2);
  ctx.lineTo(68, 22);
  ctx.lineTo(78, 92);
  ctx.closePath();
  ctx.fill();

  // Jacket Core & Lit Left Facet
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-66, 92);
  ctx.lineTo(-56, 28);
  ctx.lineTo(0, 12);
  ctx.lineTo(56, 28);
  ctx.lineTo(66, 92);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = coatHi;
  ctx.beginPath();
  ctx.moveTo(-58, 92);
  ctx.lineTo(-50, 30);
  ctx.lineTo(-10, 16);
  ctx.lineTo(-14, 92);
  ctx.closePath();
  ctx.fill();

  // High Collar & Trim Lapels
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(-36, 10); ctx.lineTo(-10, 44); ctx.lineTo(-22, 92); ctx.lineTo(-44, 42);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(36, 10); ctx.lineTo(10, 44); ctx.lineTo(22, 92); ctx.lineTo(44, 42);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = trimHi;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-34, 14); ctx.lineTo(-12, 46);
  ctx.moveTo(34, 14); ctx.lineTo(12, 46);
  ctx.stroke();

  // Neck
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-16, -8, 32, 24);

  // Helmet / Hood Head
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-34, -56);
  ctx.lineTo(0, -72);
  ctx.lineTo(34, -56);
  ctx.lineTo(38, -18);
  ctx.lineTo(22, 2);
  ctx.lineTo(-22, 2);
  ctx.lineTo(-38, -18);
  ctx.closePath();
  ctx.fill();

  // Head Specular Rim & Bold Comic Ink Outline
  ctx.fillStyle = coatHi;
  ctx.beginPath();
  ctx.moveTo(-32, -52);
  ctx.lineTo(-2, -68);
  ctx.lineTo(-6, -24);
  ctx.lineTo(-34, -22);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-34, -56); ctx.lineTo(0, -72); ctx.lineTo(34, -56);
  ctx.lineTo(38, -18); ctx.lineTo(22, 2); ctx.lineTo(-22, 2); ctx.lineTo(-38, -18);
  ctx.closePath();
  ctx.stroke();

  // Accent Stripe / Emblem by Theme
  if (theme === 'music') {
    // Glowing DJ headphones cups
    ctx.fillStyle = trim;
    ctx.fillRect(-46, -42, 10, 26);
    ctx.fillRect(36, -42, 10, 26);
    ctx.fillStyle = visor;
    ctx.fillRect(-44, -36, 4, 14);
    ctx.fillRect(40, -36, 4, 14);
  } else if (theme === 'ember') {
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-26, -60); ctx.lineTo(-8, -46); ctx.lineTo(0, -64); ctx.lineTo(10, -46); ctx.lineTo(26, -60);
    ctx.stroke();
  } else if (theme === 'glitch') {
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(-42, -32, 14, 4);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(28, -22, 16, 4);
  } else {
    ctx.fillStyle = trimHi;
    ctx.fillRect(-3, -64, 6, 18);
  }

  // Visor Band
  ctx.fillStyle = '#05070c';
  ctx.beginPath();
  ctx.moveTo(-31, -35); ctx.lineTo(31, -35); ctx.lineTo(27, -18); ctx.lineTo(-27, -18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = visor;
  ctx.beginPath();
  ctx.moveTo(-28, -32); ctx.lineTo(28, -32); ctx.lineTo(24, -22); ctx.lineTo(-24, -22);
  ctx.closePath();
  ctx.fill();

  // Sharp Anime Visor Specular Glint + Star Flare
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-22, -30); ctx.lineTo(-4, -30); ctx.lineTo(-10, -24); ctx.lineTo(-24, -24);
  ctx.closePath();
  ctx.fill();

  const flareScale = 0.8 + Math.sin(prog * Math.PI * 3) * 0.45;
  ctx.translate(16, -27);
  ctx.scale(flareScale, flareScale);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -18); ctx.lineTo(3, -3); ctx.lineTo(22, 0); ctx.lineTo(3, 3);
  ctx.lineTo(0, 18); ctx.lineTo(-3, 3); ctx.lineTo(-22, 0); ctx.lineTo(-3, -3);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawUltComicCutscene() {
  if (typeof Combat === 'undefined' || Combat.ultCutsceneTimer <= 0) return;
  const maxT = Combat.ultCutsceneMax || 48;
  const t = Combat.ultCutsceneTimer;
  const prog = 1 - (t / maxT);
  const w = canvas.width;
  const h = canvas.height;
  const isMobile = w < 640;

  // Slide-in / hold / snap-out easing
  let slide = 0;
  if (prog < 0.16) {
    const p = prog / 0.16;
    slide = -(1 - p * p) * 1.1;
  } else if (prog > 0.84) {
    const p = (prog - 0.84) / 0.16;
    slide = p * p * 1.15;
  }

  const bandH = Math.min(h * 0.48, isMobile ? 250 : 300);
  const cy = h * 0.50;
  const slant = Math.min(48, h * 0.08);
  const skin = Combat.ultSkinSnapshot || { id: 'enforcer', name: 'OPERATIVE', rarity: 'common', coat: '#090b10', trim: '#a855f7', visor: '#c084fc' };

  ctx.save();
  // Darkened comic backdrop dimmer
  ctx.fillStyle = 'rgba(10, 4, 22, 0.72)';
  ctx.fillRect(0, 0, w, h);

  // Slanted clipped comic strip panel
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, cy - bandH * 0.5 + slant * 0.5);
  ctx.lineTo(w, cy - bandH * 0.5 - slant * 0.5);
  ctx.lineTo(w, cy + bandH * 0.5 - slant * 0.5);
  ctx.lineTo(0, cy + bandH * 0.5 + slant * 0.5);
  ctx.closePath();
  ctx.clip();

  // Deep mystical purple panel background
  ctx.fillStyle = '#1b0b34';
  ctx.fillRect(0, cy - bandH, w, bandH * 2);

  // Pre-baked purple glow sprite behind portrait
  const pGlow = getGlowSprite(168, 85, 247);
  if (pGlow && typeof ctx.drawImage === 'function') {
    const gSz = bandH * 2.1;
    ctx.globalAlpha = 0.65;
    ctx.drawImage(pGlow, w * 0.34 - gSz * 0.5, cy - gSz * 0.5, gSz, gSz);
    ctx.globalAlpha = 1.0;
  }

  // 20 radial comic speed-line triangles
  const originX = w * 0.34;
  ctx.fillStyle = '#4c1d95';
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + prog * 0.35;
    const spread = 0.045 + (i % 3) * 0.015;
    const rLen = w * 1.1;
    ctx.globalAlpha = i % 2 === 0 ? 0.55 : 0.30;
    ctx.beginPath();
    ctx.moveTo(originX + Math.cos(ang) * 44, cy + Math.sin(ang) * 44);
    ctx.lineTo(originX + Math.cos(ang - spread) * rLen, cy + Math.sin(ang - spread) * rLen);
    ctx.lineTo(originX + Math.cos(ang + spread) * rLen, cy + Math.sin(ang + spread) * rLen);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;

  // Halftone corner dots
  ctx.fillStyle = 'rgba(232, 121, 249, 0.28)';
  for (let gx = 0; gx < 6; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const r = Math.max(1.2, 4.2 - (gx + gy) * 0.45);
      ctx.beginPath();
      ctx.arc(w - 22 - gx * 16, cy - bandH * 0.42 + gy * 16, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rotating sacred-geometry rune circle
  ctx.save();
  ctx.translate(originX, cy);
  ctx.rotate(prog * 1.8);
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, bandH * 0.46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -bandH * 0.44);
  ctx.lineTo(bandH * 0.38, bandH * 0.22);
  ctx.lineTo(-bandH * 0.38, bandH * 0.22);
  ctx.closePath();
  ctx.stroke();
  ctx.rotate(Math.PI);
  ctx.beginPath();
  ctx.moveTo(0, -bandH * 0.44);
  ctx.lineTo(bandH * 0.38, bandH * 0.22);
  ctx.lineTo(-bandH * 0.38, bandH * 0.22);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Up-Close Equipped Hero Portrait
  const portraitScale = isMobile ? 1.15 : 1.48;
  drawCloseUpSkinPortrait(skin, w * 0.34 + slide * w * 0.45, cy + bandH * 0.14, portraitScale, prog);

  // Comic Headline & Skin Name Callout
  const textX = w * 0.62 - slide * w * 0.25;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#000000';
  ctx.font = isMobile ? 'italic bold 24px "Chakra Petch"' : 'italic bold 40px "Chakra Petch"';
  ctx.fillText('ASTRAL ECLIPSE!!', textX + 4, cy + 2);
  ctx.fillStyle = '#facc15';
  ctx.fillText('ASTRAL ECLIPSE!!', textX, cy - 2);

  ctx.fillStyle = '#e879f9';
  ctx.font = isMobile ? 'bold 10px "Share Tech Mono"' : 'bold 13px "Share Tech Mono"';
  ctx.fillText(`// ${String(skin.name || 'OPERATIVE').toUpperCase()}`, textX, cy + (isMobile ? 22 : 28));

  ctx.fillStyle = '#f5d0fe';
  ctx.font = isMobile ? 'bold 9px "Share Tech Mono"' : 'bold 11px "Share Tech Mono"';
  ctx.fillText('ULTIMATE OVERDRIVE', textX, cy - (isMobile ? 28 : 40));

  ctx.restore();

  // Bold triple comic border along top & bottom edges of slanted panel
  const drawEdge = (yOff, color, lw) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, cy - bandH * 0.5 + slant * 0.5 + yOff);
    ctx.lineTo(w, cy - bandH * 0.5 - slant * 0.5 + yOff);
    ctx.moveTo(0, cy + bandH * 0.5 + slant * 0.5 + yOff);
    ctx.lineTo(w, cy + bandH * 0.5 - slant * 0.5 + yOff);
    ctx.stroke();
  };
  drawEdge(0, '#000000', 8);
  drawEdge(0, '#c084fc', 4);
  drawEdge(0, '#ffffff', 1.5);

  // Brief impact flash on opening frames (48->45) and closing frames (4->1)
  if (t >= maxT - 3 || t <= 4) {
    ctx.fillStyle = t >= maxT - 3 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(232, 121, 249, 0.48)';
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}
