/**
 * CLUB LOWLIFE // UNIVERSE RENDER & MAIN ENGINE LOOP
 * File: js/main.js
 * Engine: Vanilla HTML5 Canvas + Web Audio API (Rev 5.00)
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
let cachedHeaderHeight = 50;
let _frameNow = Date.now();
let _horizonSkyGrad = null;
let _horizonBridgeGrad = null;

// Pre-baked 64x64 radial glow sprite cache (zero per-frame createRadialGradient / lighter flushes)
const _glowSpriteCache = {};
function getGlowSprite(r, g, b) {
  const key = r + ',' + g + ',' + b;
  const cached = _glowSpriteCache[key];
  if (cached) return cached;
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  const off = document.createElement('canvas');
  off.width = 64;
  off.height = 64;
  const octx = off.getContext && off.getContext('2d');
  if (!octx || typeof octx.createRadialGradient !== 'function') {
    _glowSpriteCache[key] = null;
    return null;
  }
  const grad = octx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.42, `rgba(${r},${g},${b},0.35)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  octx.fillStyle = grad;
  octx.fillRect(0, 0, 64, 64);
  _glowSpriteCache[key] = off;
  return off;
}
const camera = {
  x: 0,
  y: 0,
  width: 800,
  height: 600,
  zoom: 1.0,
  zoomPreset: 'wide', // 'far' | 'wide' | 'normal' | 'close'
  customZoom: null,
  radarExpanded: false,
  radarBounds: null,
  zoomBtnBounds: null,
  mapBtnBounds: null,
  kickX: 0,
  kickY: 0,
  zoomPunch: 0,

  triggerPunch(dx = 0, dy = 0, kickMag = 6, zoomAdd = 0.035) {
    const mag = Math.hypot(dx, dy);
    if (mag > 0.01 && kickMag > 0) {
      this.kickX += (dx / mag) * kickMag;
      this.kickY += (dy / mag) * kickMag;
    } else if (kickMag > 0) {
      this.kickX += (Math.random() - 0.5) * kickMag;
      this.kickY += (Math.random() - 0.5) * kickMag;
    }
    if (zoomAdd > 0) {
      this.zoomPunch = Math.min(0.11, this.zoomPunch + zoomAdd);
    }
  },

  cycleZoomPreset() {
    this.customZoom = null;
    const order = ['wide', 'far', 'normal', 'close'];
    const idx = order.indexOf(this.zoomPreset);
    this.zoomPreset = order[(idx + 1) % order.length];
    const labels = {
      wide: 'WIDE FIELD OF VIEW (DEFAULT)',
      far: 'TACTICAL FAR VIEW (MAX VISIBILITY)',
      normal: 'BALANCED MID VIEW',
      close: 'CLASSIC CLOSE-UP (1:1)'
    };
    if (window.State && typeof State.showToast === 'function') {
      State.showToast(`CAMERA ZOOM: ${labels[this.zoomPreset]} 🔍`);
    }
  },

  toggleRadarExpanded() {
    this.radarExpanded = !this.radarExpanded;
    if (window.State && typeof State.showToast === 'function') {
      State.showToast(this.radarExpanded ? 'TACTICAL MAP: EXPANDED VIEW 🗺️' : 'TACTICAL MAP: COMPACT VIEW 🗺️');
    }
  }
};
window.camera = camera;

function getEffectiveCameraZoom() {
  if (camera.customZoom !== null) {
    return Math.max(0.40, Math.min(1.15, camera.customZoom));
  }
  const shortSide = Math.min(canvas.width || 800, canvas.height || 600);
  const isMobile = shortSide < 680 || canvas.width < 768;

  if (isMobile) {
    // Mobile zoom presets ensure wide visibility around the character so enemies never blindside from off-screen
    const mobilePresets = {
      far: 0.44,
      wide: 0.56,
      normal: 0.72,
      close: 0.90
    };
    return mobilePresets[camera.zoomPreset] || 0.56;
  } else {
    const desktopPresets = {
      far: 0.62,
      wide: 0.78,
      normal: 0.90,
      close: 1.00
    };
    return desktopPresets[camera.zoomPreset] || 0.78;
  }
}

// RAIN ENGINE STATE (lean pool for smooth 60fps mobile & desktop)
const rainDrops = [];
const MAX_RAIN = 50;
for (let i = 0; i < MAX_RAIN; i++) {
  rainDrops.push({
    x: Math.random() * 1280,
    y: Math.random() * 800,
    len: 12 + Math.random() * 14,
    speed: 14 + Math.random() * 8
  });
}

// Gross Beat & Rarity-Tiered Skin Trail Buffers
const playerEchoTrail = [];
const playerSkinParticles = [];

function resizeCanvas() {
  canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
  canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
  const hdr = document.querySelector && document.querySelector('header');
  cachedHeaderHeight = (hdr && hdr.offsetHeight) ? hdr.offsetHeight : 50;
  const z = getEffectiveCameraZoom();
  camera.zoom = z;
  camera.width = canvas.width / z;
  camera.height = canvas.height / z;
}
window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 120));
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', resizeCanvas);
}

window.addEventListener('beforeunload', () => {
  if (window.State && typeof State.save === 'function') State.save();
});

function handleCanvasHudTap(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const cx = clientX - rect.left;
  const cy = clientY - rect.top;

  if (camera.zoomBtnBounds) {
    const b = camera.zoomBtnBounds;
    if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
      camera.cycleZoomPreset();
      return true;
    }
  }
  if (camera.mapBtnBounds) {
    const b = camera.mapBtnBounds;
    if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
      camera.toggleRadarExpanded();
      return true;
    }
  }
  if (camera.radarBounds) {
    const b = camera.radarBounds;
    if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
      camera.toggleRadarExpanded();
      return true;
    }
  }
  if (camera.ultHudBounds) {
    const b = camera.ultHudBounds;
    if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
      if (window.Combat && typeof Combat.triggerUltimate === 'function') Combat.triggerUltimate();
      return true;
    }
  }
  return false;
}

// Two-finger Pinch-to-Zoom on mobile canvas + Tap on Radar/Zoom HUD pills
let pinchStartDist = null;
let pinchStartZoom = 1.0;

canvas.addEventListener('touchstart', (e) => {
  if (window.AudioEngine && typeof AudioEngine.init === 'function') AudioEngine.init();
  if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    pinchStartDist = Math.hypot(dx, dy);
    pinchStartZoom = getEffectiveCameraZoom();
    return;
  }
  if (e.touches.length === 1) {
    const t = e.touches[0];
    if (handleCanvasHudTap(t.clientX, t.clientY)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  if (e.touches.length === 2 && pinchStartDist && pinchStartDist > 20) {
    e.preventDefault();
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    const ratio = dist / pinchStartDist;
    camera.customZoom = Math.max(0.40, Math.min(1.15, pinchStartZoom * ratio));
  }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  if (e.touches.length < 2) {
    pinchStartDist = null;
  }
});

canvas.addEventListener('mousedown', (e) => {
  if (window.AudioEngine && typeof AudioEngine.init === 'function') AudioEngine.init();

  if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    document.activeElement.blur();
  }

  if (window.State && typeof State.isModalOpen === 'function' && State.isModalOpen()) {
    return;
  }

  if (e.button === 0 && handleCanvasHudTap(e.clientX, e.clientY)) {
    return;
  }

  if (e.button === 0 && window.Combat && typeof Combat.startSlashInput === 'function') {
    Combat.startSlashInput();
  } else if (e.button === 2 && window.Combat && typeof Combat.startShootInput === 'function') {
    e.preventDefault();
    Combat.startShootInput();
  }
});

canvas.addEventListener('mouseup', (e) => {
  if (e.button === 0 && window.Combat && typeof Combat.releaseSlashInput === 'function') {
    Combat.releaseSlashInput();
  } else if (e.button === 2 && window.Combat && typeof Combat.releaseShootInput === 'function') {
    e.preventDefault();
    Combat.releaseShootInput();
  }
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function isRectInView(x, y, w, h, pad = 90) {
  return (
    x + w >= camera.x - pad &&
    x <= camera.x + camera.width + pad &&
    y + h >= camera.y - pad &&
    y <= camera.y + camera.height + pad
  );
}

function draw() {
  _frameNow = Date.now();
  const dim = (window.State && State.currentDimension) ? State.currentDimension : 'underground';

  // Opaque viewport backdrop fill (replaces clearRect + 30M-px world background fills)
  ctx.fillStyle = dim === 'underground' ? '#23304c' : (dim === 'retrocade' ? '#351d54' : (dim === 'horizon' ? '#581c87' : '#283448'));
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();

  const zoom = getEffectiveCameraZoom() * (1 + (camera.zoomPunch || 0));
  camera.zoom = zoom;

  let shakeX = 0, shakeY = 0;
  if (window.State && State.screenShake && State.screenShake.duration > 0) {
    shakeX = (Math.random() - 0.5) * State.screenShake.intensity;
    shakeY = (Math.random() - 0.5) * State.screenShake.intensity;
    State.screenShake.duration--;
  }

  ctx.scale(zoom, zoom);
  ctx.translate(-camera.x + shakeX + (camera.kickX || 0), -camera.y + shakeY + (camera.kickY || 0));

  if (dim === 'underground') drawUnderground();
  else if (dim === 'retrocade') drawRetrocade();
  else if (dim === 'horizon') drawHorizon();
  else drawWasteland();

  drawDimensionLighting(dim);

  ctx.restore();

  if (typeof Combat !== 'undefined' && (Combat.ultStormTimer > 0 || (Combat.ultMeteors && Combat.ultMeteors.length > 0))) {
    ctx.fillStyle = 'rgba(88, 28, 135, 0.14)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (dim === 'wasteland') {
    drawRainOverlay();
  } else if (dim === 'horizon') {
    drawNirvanaSkyParticles();
  } else {
    drawAmbientDustOverlay(dim);
  }
  drawOffscreenThreatIndicators(dim);
  drawTacticalRadar(dim);
  drawCombatStyleHud();
  if (typeof Combat !== 'undefined' && Combat.ultCutsceneTimer > 0) {
    drawUltComicCutscene();
  }
}

const OBSTACLE_THEMES = {
  underground: {
    shadow: 'rgba(0, 0, 0, 0.44)',
    front: '#141f35',
    rib: 'rgba(8, 13, 24, 0.65)',
    baseboard: 'rgba(0, 240, 255, 0.26)',
    top: '#2f4063',
    bevel: 'rgba(125, 211, 252, 0.38)',
    stroke: '#60a5fa',
    bolt: '#93c5fd',
    showLabel: false,
    labelColor: '#e2e8f0'
  },
  retrocade: {
    shadow: 'rgba(9, 4, 20, 0.48)',
    front: '#271042',
    rib: 'rgba(15, 6, 28, 0.65)',
    baseboard: 'rgba(244, 114, 182, 0.32)',
    top: '#58298a',
    bevel: 'rgba(249, 168, 212, 0.42)',
    stroke: '#f472b6',
    bolt: '#facc15',
    showLabel: false,
    labelColor: '#fce7f3'
  },
  wasteland: {
    shadow: 'rgba(0, 0, 0, 0.42)',
    front: '#1b2538',
    rib: 'rgba(15, 23, 42, 0.60)',
    baseboard: null,
    top: '#3b4c66',
    bevel: 'rgba(148, 163, 184, 0.35)',
    stroke: '#64748b',
    bolt: '#94a3b8',
    showLabel: true,
    labelColor: '#e2e8f0'
  },
  horizon: {
    shadow: 'rgba(46, 16, 101, 0.42)',
    front: '#34115c',
    rib: 'rgba(250, 204, 21, 0.25)',
    baseboard: 'rgba(250, 204, 21, 0.34)',
    top: '#5a2391',
    bevel: 'rgba(254, 240, 138, 0.52)',
    stroke: '#f472b6',
    bolt: '#facc15',
    showLabel: true,
    labelColor: '#fce7f3'
  }
};

function drawExtrudedObstacle(o, theme) {
  if (!isRectInView(o.x, o.y, o.width, o.height, 40)) return;
  const pal = OBSTACLE_THEMES[theme] || OBSTACLE_THEMES.wasteland;
  const depth = Math.min(12, Math.max(5, Math.floor(o.height * 0.28)));
  const topH = Math.max(4, o.height - depth);

  // Ground drop shadow
  ctx.fillStyle = pal.shadow;
  ctx.fillRect(o.x + 7, o.y + 9, o.width, o.height);

  // 2.5D Front vertical wall face
  ctx.fillStyle = pal.front;
  ctx.fillRect(o.x, o.y + o.height - depth, o.width, depth);
  if (o.width > 40) {
    ctx.fillStyle = pal.rib;
    for (let rx = o.x + 18; rx < o.x + o.width - 10; rx += 64) {
      ctx.fillRect(rx, o.y + o.height - depth + 2, 3, Math.max(1, depth - 3));
    }
  }
  if (pal.baseboard) {
    ctx.fillStyle = pal.baseboard;
    ctx.fillRect(o.x, o.y + o.height - 2, o.width, 2);
  }

  // Roof top face
  ctx.fillStyle = pal.top;
  ctx.fillRect(o.x, o.y, o.width, topH);

  // Top-edge metallic/marble highlight bevel
  ctx.fillStyle = pal.bevel;
  ctx.fillRect(o.x + 1, o.y + 1, Math.max(0, o.width - 2), 2);

  // Outer border stroke
  ctx.strokeStyle = pal.stroke;
  ctx.lineWidth = 2;
  ctx.strokeRect(o.x, o.y, o.width, o.height);

  // Corner bolts / studs
  if (o.width >= 35 && topH >= 16) {
    ctx.fillStyle = pal.bolt;
    ctx.fillRect(o.x + 5, o.y + 5, 3, 3);
    ctx.fillRect(o.x + o.width - 8, o.y + 5, 3, 3);
  }

  if (pal.showLabel && o.label) {
    ctx.fillStyle = pal.labelColor;
    ctx.font = theme === 'horizon' ? 'bold 9px "Share Tech Mono"' : 'bold 10px "Share Tech Mono"';
    ctx.fillText(o.label, o.x + 10, o.y + (theme === 'horizon' ? 20 : 20));
  }
}

function drawExtrudedChest(c, dimTheme) {
  if (!isRectInView(c.x, c.y, c.width, c.height, 30)) return;
  const isHorizon = dimTheme === 'horizon';
  const isMaster = c.type === 'master_holding';
  const isVault = c.type === 'vault';

  const bodyCol = c.opened
    ? (isHorizon ? '#4c1d95' : '#334155')
    : (isHorizon
        ? (isMaster ? '#be185d' : (isVault ? '#7c3aed' : '#db2777'))
        : (isMaster ? '#701a75' : '#047857'));
  const baseCol = c.opened
    ? (isHorizon ? '#2e1065' : '#1e293b')
    : (isHorizon
        ? (isMaster ? '#831843' : (isVault ? '#4c1d95' : '#9d174d'))
        : (isMaster ? '#4a044e' : '#064e3b'));
  const borderCol = isHorizon
    ? (isMaster ? '#facc15' : '#fdf4ff')
    : (isMaster ? '#facc15' : '#00f0ff');
  const claspCol = isMaster ? '#facc15' : '#00f0ff';

  const baseH = 6;
  const lidH = Math.max(6, c.height - baseH);

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fillRect(c.x + 4, c.y + 5, c.width, c.height);

  // Lower base
  ctx.fillStyle = baseCol;
  ctx.fillRect(c.x, c.y + lidH, c.width, baseH);

  // Upper lid face
  ctx.fillStyle = bodyCol;
  ctx.fillRect(c.x, c.y, c.width, lidH);

  // Subtle top specular strip
  ctx.fillStyle = c.opened ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.22)';
  ctx.fillRect(c.x + 2, c.y + 2, Math.max(0, c.width - 4), 2);

  // Lid seam
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(c.x, c.y + lidH - 1, c.width, 2);

  // Border
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 2;
  ctx.strokeRect(c.x, c.y, c.width, c.height);

  // Center lock clasp
  if (!c.opened) {
    const cx = Math.floor(c.x + c.width / 2) - 2;
    const cy = Math.floor(c.y + lidH) - 2;
    ctx.fillStyle = claspCol;
    ctx.fillRect(cx, cy, 4, 5);
  }
}

// =========================================================================
// 1. UNDERGROUND NIGHT SHIFT (2400 x 1200)
// =========================================================================
function drawUnderground() {
  // Viewport-culled 60px concrete bay grid (single batched stroke)
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.12)';
  ctx.lineWidth = 1;
  const uStartX = Math.max(0, Math.floor(camera.x / 60) * 60);
  const uEndX = Math.min(2400, Math.ceil((camera.x + camera.width) / 60) * 60);
  const uStartY = Math.max(0, Math.floor(camera.y / 60) * 60);
  const uEndY = Math.min(1200, Math.ceil((camera.y + camera.height) / 60) * 60);
  ctx.beginPath();
  for (let x = uStartX; x <= uEndX; x += 60) {
    ctx.moveTo(x, uStartY); ctx.lineTo(x, uEndY);
  }
  for (let y = uStartY; y <= uEndY; y += 60) {
    ctx.moveTo(uStartX, y); ctx.lineTo(uEndX, y);
  }
  ctx.stroke();

  // Deterministic wet-concrete floor details (oil patches, seams, cyan sheen streaks)
  const ucStartX = Math.max(0, Math.floor(camera.x / 180));
  const ucEndX = Math.min(13, Math.ceil((camera.x + camera.width) / 180));
  const ucStartY = Math.max(0, Math.floor(camera.y / 180));
  const ucEndY = Math.min(6, Math.ceil((camera.y + camera.height) / 180));
  for (let cy = ucStartY; cy <= ucEndY; cy++) {
    for (let cx = ucStartX; cx <= ucEndX; cx++) {
      const h = ((cx * 73856093) ^ (cy * 19349663)) >>> 0;
      const ox = cx * 180 + (h % 110) + 20;
      const oy = cy * 180 + ((h >>> 7) % 110) + 20;
      if ((h & 1) === 0) {
        ctx.fillStyle = 'rgba(11, 17, 30, 0.34)';
        ctx.fillRect(ox, oy, 26 + (h % 36), 12 + ((h >>> 4) % 16));
      }
      if ((h % 3) === 0) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.fillRect(ox + 6, oy + 14, 34 + (h % 28), 3);
      }
      if ((h % 4) === 0) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ox - 6, oy + 4);
        ctx.lineTo(ox + 22, oy + 8);
        ctx.stroke();
      }
    }
  }

  // Room Zones with subtle recessed inner borders
  ctx.fillStyle = '#1e2b45'; ctx.fillRect(35, 35, 600, 415);
  ctx.fillStyle = '#252b4a'; ctx.fillRect(800, 35, 500, 320);
  ctx.fillStyle = '#2e2450'; ctx.fillRect(1450, 35, 915, 445);
  ctx.fillStyle = '#1f2b3f'; ctx.fillRect(1450, 505, 915, 660);

  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)'; ctx.strokeRect(43, 43, 584, 399);
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.26)'; ctx.strokeRect(808, 43, 484, 304);
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.28)'; ctx.strokeRect(1458, 43, 899, 429);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)'; ctx.strokeRect(1458, 513, 899, 644);
  ctx.restore();

  // Flush, walkable Sub-Floor Plasma Generator Grate inside Generator Annex
  if (isRectInView(1850, 600, 380, 230, 40)) {
    const genPulse = 0.55 + Math.sin(Date.now() * 0.005) * 0.25;
    ctx.save();
    ctx.fillStyle = '#090f1d';
    ctx.fillRect(1850, 600, 380, 230);
    // Glowing cyan plasma conduits beneath the steel grate
    ctx.fillStyle = `rgba(0, 240, 255, ${0.22 * genPulse})`;
    ctx.fillRect(1874, 628, 332, 28);
    ctx.fillRect(1874, 700, 332, 32);
    ctx.fillRect(1874, 774, 332, 28);
    ctx.fillStyle = `rgba(56, 189, 248, ${0.42 * genPulse})`;
    ctx.fillRect(1880, 638, 320, 8);
    ctx.fillRect(1880, 712, 320, 8);
    ctx.fillRect(1880, 784, 320, 8);
    // Rotating turbine ring under center bay
    ctx.strokeStyle = `rgba(0, 240, 255, ${0.45 * genPulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(2040, 715, 58, 0, Math.PI * 2);
    ctx.stroke();
    // Steel floor grate bars on top (walkable flush surface)
    ctx.fillStyle = '#24324d';
    for (let gx = 1850; gx < 2230; gx += 18) {
      ctx.fillRect(gx, 600, 5, 230);
    }
    for (let gy = 600; gy < 830; gy += 36) {
      ctx.fillRect(1850, gy, 380, 4);
    }
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(1850, 600, 380, 230);
    // Subtle corner hazard chevrons
    ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.fillRect(1850, 595, 42, 4);
    ctx.fillRect(2188, 595, 42, 4);
    ctx.fillRect(1850, 831, 42, 4);
    ctx.fillRect(2188, 831, 42, 4);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.font = 'bold 8px "Share Tech Mono"';
    ctx.fillText("SUB-FLOOR PLASMA TURBINE BAY", 1966, 592);
    ctx.restore();
  }

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 11px "Chakra Petch"';
  ctx.fillText("TUNING BAY 01 // MERCH & BLACK MARKET", 60, 65);
  ctx.fillText("MASTERING SUITE // DISCOGRAPHY VAULT", 830, 65);
  ctx.fillStyle = '#c084fc';
  ctx.fillText("NEO-ARCADE CONCOURSE // 3-CABINET ALLEY", 1480, 65);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText("SUBTERRANEAN GENERATOR ANNEX", 1780, 535);

  if (typeof Dimensions !== 'undefined' && Dimensions.undergroundObstacles) {
    Dimensions.undergroundObstacles.forEach(o => {
      drawExtrudedObstacle(o, 'underground');
    });
  }

  drawUndergroundDoorways();

  // West Bay: Trunk Pop Vehicle (2.5D chassis, drop shadow, windshield sheen & tail-light reflection)
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(188, 208, 152, 76);
  // Subtle red wet-floor tail-light reflection
  ctx.fillStyle = 'rgba(255, 0, 60, 0.14)';
  ctx.fillRect(182, 275, 28, 18);
  ctx.fillRect(302, 275, 28, 18);
  // Lower bumper skirt (2.5D face)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(180, 263, 150, 12);
  // Main roof/trunk body
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(180, 200, 150, 64);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.fillRect(182, 202, 146, 2);
  // Glowing red tail-lights
  ctx.fillStyle = '#ff003c';
  ctx.fillRect(185, 265, 22, 6);
  ctx.fillRect(303, 265, 22, 6);
  // Rear windshield & diagonal reflection streak
  ctx.fillStyle = '#334155';
  ctx.fillRect(210, 180, 90, 25);
  ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
  ctx.beginPath();
  ctx.moveTo(222, 182); ctx.lineTo(240, 182); ctx.lineTo(226, 203); ctx.lineTo(212, 203);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(180, 200, 150, 75);
  ctx.fillStyle = '#00f0ff'; ctx.font = 'bold 9px "Share Tech Mono"';
  ctx.fillText("TRUNK POP // MERCH", 195, 235);
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 8px "Share Tech Mono"';
  ctx.fillText("PROMO: LOWLIFEWORLD15", 200, 252);
  ctx.restore();

  if (typeof Entities !== 'undefined' && Entities.trainingDummies) {
    Entities.trainingDummies.forEach(td => {
      ctx.save();
      const isFlashing = td.hitFlash > 0;
      const cx = td.x + td.width / 2;
      const baseY = td.y + td.height;
      // Ground pedestal shadow ellipse
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 2, td.width * 0.65, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Volume-preserving squash-and-stretch on impact
      if (td.hitSquash > 0.02) {
        const sq = Math.min(1, td.hitSquash);
        ctx.translate(cx, baseY);
        ctx.scale(1 + sq * 0.30, 1 - sq * 0.22);
        ctx.translate(-cx, -baseY);
      }
      ctx.fillStyle = isFlashing ? 'rgba(255, 255, 255, 0.85)' : 'rgba(2, 132, 199, 0.28)';
      ctx.fillRect(td.x - 2, td.y - 2, td.width + 4, td.height + 4);
      // 2.5D base plinth
      ctx.fillStyle = isFlashing ? '#e0f2fe' : '#082f49';
      ctx.fillRect(td.x, td.y + td.height - 8, td.width, 8);
      // Segmented hologram chest plates
      ctx.fillStyle = isFlashing ? '#ffffff' : '#00f0ff';
      ctx.fillRect(td.x + 5, td.y + 7, td.width - 10, 6);
      ctx.fillStyle = isFlashing ? '#e2e8f0' : 'rgba(56, 189, 248, 0.72)';
      ctx.fillRect(td.x + 4, td.y + 16, td.width - 8, 7);
      ctx.fillRect(td.x + 6, td.y + 26, td.width - 12, 5);
      ctx.strokeStyle = isFlashing ? '#ffffff' : '#00f0ff';
      ctx.lineWidth = isFlashing ? 2.5 : 1.5;
      ctx.strokeRect(td.x, td.y, td.width, td.height);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 8px "Share Tech Mono"';
      ctx.fillText("TARGET DUMMY", td.x - 16, td.y - 6);
      ctx.restore();
    });
  }

  // Mastering Console (2.5D desk chassis, LEDs, reflection pool & Web Audio AnalyserNode FFT)
  const ugTelemetry = (window.AudioEngine && typeof AudioEngine.getAudioTelemetry === 'function')
    ? AudioEngine.getAudioTelemetry()
    : { active: false, subEnergy: 0, bins: [] };
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(886, 127, 160, 92);
  // Subtle south-facing wet-floor screen reflection
  ctx.fillStyle = ugTelemetry.isVip ? 'rgba(74, 222, 128, 0.10)' : 'rgba(0, 240, 255, 0.10)';
  ctx.fillRect(888, 211, 144, 22);
  ctx.fillStyle = '#0f172a'; ctx.fillRect(880, 120, 160, 80);
  // 2.5D front desk lip + rackmount indicator LEDs
  ctx.fillStyle = '#070b14'; ctx.fillRect(880, 200, 160, 10);
  for (let ld = 0; ld < 6; ld++) {
    ctx.fillStyle = (ld % 2 === 0) ? (ugTelemetry.onBeat ? '#4ade80' : '#00f0ff') : '#f59e0b';
    ctx.fillRect(892 + ld * 22, 204, 5, 2);
  }
  ctx.strokeStyle = ugTelemetry.active && ugTelemetry.onBeat ? '#4ade80' : '#00f0ff';
  ctx.lineWidth = 1.5 + (ugTelemetry.subEnergy || 0) * 2;
  ctx.strokeRect(880, 120, 160, 90);
  ctx.fillStyle = '#0284c7'; ctx.fillRect(895, 130, 55, 30); ctx.fillRect(965, 130, 55, 30);
  for (let m = 0; m < 5; m++) {
    const fftVal = ugTelemetry.active ? (ugTelemetry.bins[m * 2] || 0) * 22 : (Math.sin((Date.now() / 150) + m) * 6);
    const barH = Math.max(4, Math.min(26, 8 + fftVal));
    ctx.fillStyle = ugTelemetry.isVip ? '#4ade80' : '#38bdf8';
    ctx.fillRect(900 + m * 9, 158 - barH, 6, barH);
    ctx.fillRect(970 + m * 9, 158 - barH, 6, barH);
  }
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 9px "Share Tech Mono"';
  ctx.fillText("MASTERING CONSOLE", 912, 180);
  ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 8px "Share Tech Mono"';
  ctx.fillText("[AUDIT DISCOGRAPHY]", 908, 194);
  ctx.restore();

  // Lowlife Studio Mobile Beat DAW Workstation (2.5D chassis, LEDs & lime floor reflection)
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(1111, 127, 165, 92);
  ctx.fillStyle = 'rgba(163, 230, 53, 0.10)';
  ctx.fillRect(1113, 211, 149, 22);
  ctx.fillStyle = '#090e14'; ctx.fillRect(1105, 120, 165, 80);
  ctx.fillStyle = '#05080d'; ctx.fillRect(1105, 200, 165, 10);
  for (let ld = 0; ld < 6; ld++) {
    ctx.fillStyle = (ld % 3 === 0) ? '#a3e635' : ((ld % 3 === 1) ? '#00f0ff' : '#ec4899');
    ctx.fillRect(1117 + ld * 24, 204, 5, 2);
  }
  ctx.strokeStyle = ugTelemetry.active && ugTelemetry.onBeat ? '#00f0ff' : '#a3e635';
  ctx.lineWidth = 2;
  ctx.strokeRect(1105, 120, 165, 90);
  // Animated 8x2 step sequencer pads
  const dawTick = Math.floor(Date.now() / 180) % 8;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) {
      const lit = (col === dawTick) || ((row === 0 && col % 2 === 0) || (row === 1 && (col === 2 || col === 6)));
      ctx.fillStyle = col === dawTick ? '#a3e635' : (lit ? (row === 0 ? '#00f0ff' : '#ec4899') : '#1e293b');
      ctx.fillRect(1117 + col * 18, 130 + row * 12, 14, 8);
    }
  }
  // Mini keyboard strip
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(1117, 158, 140, 12);
  ctx.fillStyle = '#0f172a';
  [1127, 1141, 1169, 1183, 1197, 1225, 1239].forEach(kx => ctx.fillRect(kx, 158, 7, 7));
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 9px "Share Tech Mono"';
  ctx.fillText("LOWLIFE STUDIO", 1146, 183);
  ctx.fillStyle = '#a3e635'; ctx.font = 'bold 8px "Share Tech Mono"';
  ctx.fillText("[OPEN BEAT DAW]", 1148, 196);
  ctx.restore();

  // 3 Neo-Arcade Cabinets (2.5D coin doors, CRT scanline gloss & floor reflection pools)
  const arcadeTitles = ['VOID INVADERS', 'PAC-LOWLIFE', 'SUPER LOWLIFE'];
  const arcadeGlows = ['rgba(0, 240, 255, 0.14)', 'rgba(250, 204, 21, 0.14)', 'rgba(236, 72, 153, 0.14)'];
  arcadeTitles.forEach((title, idx) => {
    const ax = 1650 + idx * 150;
    ctx.save();
    // Floor reflection pool
    ctx.fillStyle = arcadeGlows[idx];
    ctx.fillRect(ax + 4, 192, 62, 22);
    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.fillRect(ax + 6, 127, 70, 70);
    // Cabinet upper body
    ctx.fillStyle = '#312e81'; ctx.fillRect(ax, 120, 70, 56);
    // 2.5D lower coin-door front panel
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(ax, 176, 70, 14);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(ax + 24, 179, 22, 9);
    ctx.fillStyle = '#ff003c'; ctx.fillRect(ax + 28, 181, 4, 4); ctx.fillRect(ax + 38, 181, 4, 4);
    // CRT screen & scanline gloss
    ctx.fillStyle = '#facc15'; ctx.fillRect(ax + 8, 128, 54, 30);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    for (let sy = 131; sy < 156; sy += 5) ctx.fillRect(ax + 8, sy, 54, 1);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(ax + 10, 130, 18, 3);
    ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 1.5; ctx.strokeRect(ax, 120, 70, 70);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 8px "Chakra Petch"';
    ctx.fillText(title, ax + 5, 171);
    ctx.fillStyle = '#a5f3fc'; ctx.font = 'bold 7px "Share Tech Mono"';
    ctx.fillText("INSERT 5🪙", ax + 14, 187);
    ctx.restore();
  });

  drawPortal(2200, 900, '#00f0ff', '#ec4899', "WARP: RETROCADE NIRVANA");
  drawPortalsAndEntities('underground');
}

function drawUndergroundDoorways() {
  const doorways = (typeof Dimensions !== 'undefined' && typeof Dimensions.getActiveDoorways === 'function')
    ? Dimensions.getActiveDoorways()
    : (typeof Dimensions !== 'undefined' && Dimensions.undergroundDoorways ? Dimensions.undergroundDoorways : []);

  doorways.forEach(door => {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
    ctx.fillRect(door.x - 3, door.y - 3, door.width + 6, door.height + 6);

    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(door.x, door.y, door.width, door.height);

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    if (door.width >= door.height) {
      ctx.moveTo(door.x, door.y + door.height / 2);
      ctx.lineTo(door.x + door.width, door.y + door.height / 2);
    } else {
      ctx.moveTo(door.x + door.width / 2, door.y);
      ctx.lineTo(door.x + door.width / 2, door.y + door.height);
    }
    ctx.stroke();

    if (door.label) {
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.75)';
      ctx.font = 'bold 7px "Share Tech Mono"';
      if (door.width >= door.height) {
        ctx.fillText(door.label, door.x + Math.max(6, (door.width - 90) / 2), door.y + door.height / 2 + 10);
      } else {
        ctx.save();
        ctx.translate(door.x - 4, door.y + door.height / 2 + 30);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(door.label, 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();
  });
}

// =========================================================================
// 2. RETROCADE / NIRVANA COMPLEX (2400 x 1200)
// =========================================================================
function drawRetrocade() {
  // Viewport-culled 60px club floor grid (single batched stroke)
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.16)'; ctx.lineWidth = 1;
  const rStartX = Math.max(0, Math.floor(camera.x / 60) * 60);
  const rEndX = Math.min(2400, Math.ceil((camera.x + camera.width) / 60) * 60);
  const rStartY = Math.max(0, Math.floor(camera.y / 60) * 60);
  const rEndY = Math.min(1200, Math.ceil((camera.y + camera.height) / 60) * 60);
  ctx.beginPath();
  for (let x = rStartX; x <= rEndX; x += 60) { ctx.moveTo(x, rStartY); ctx.lineTo(x, rEndY); }
  for (let y = rStartY; y <= rEndY; y += 60) { ctx.moveTo(rStartX, y); ctx.lineTo(rEndX, y); }
  ctx.stroke();

  // Deterministic polished-obsidian diagonal tile sheen highlights
  const rcStartX = Math.max(0, Math.floor(camera.x / 180));
  const rcEndX = Math.min(13, Math.ceil((camera.x + camera.width) / 180));
  const rcStartY = Math.max(0, Math.floor(camera.y / 180));
  const rcEndY = Math.min(6, Math.ceil((camera.y + camera.height) / 180));
  for (let cy = rcStartY; cy <= rcEndY; cy++) {
    for (let cx = rcStartX; cx <= rcEndX; cx++) {
      const h = ((cx * 73856093) ^ (cy * 19349663)) >>> 0;
      const ox = cx * 180 + (h % 90) + 12;
      const oy = cy * 180 + ((h >>> 6) % 90) + 12;
      ctx.fillStyle = (h & 1) ? 'rgba(255, 255, 255, 0.035)' : 'rgba(244, 114, 182, 0.05)';
      ctx.beginPath();
      ctx.moveTo(ox, oy + 26);
      ctx.lineTo(ox + 26, oy);
      ctx.lineTo(ox + 44, oy);
      ctx.lineTo(ox + 18, oy + 26);
      ctx.closePath();
      ctx.fill();
    }
  }

  // West Lounge & East Casino Wing with recessed double neon borders
  ctx.fillStyle = '#2c1c48'; ctx.fillRect(35, 35, 645, 1130);
  ctx.fillStyle = '#2c1c48'; ctx.fillRect(1750, 35, 615, 1130);
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.35)'; ctx.strokeRect(43, 43, 629, 1114);
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.16)'; ctx.strokeRect(51, 51, 613, 1098);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.30)'; ctx.strokeRect(1758, 43, 599, 1114);
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.22)'; ctx.strokeRect(1766, 51, 583, 1098);
  ctx.restore();

  if (typeof Dimensions !== 'undefined' && Dimensions.retrocadeObstacles) {
    Dimensions.retrocadeObstacles.forEach(o => {
      drawExtrudedObstacle(o, 'retrocade');
    });
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(236, 72, 153, 0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(680, 500, 30, 160);
  ctx.beginPath(); ctx.moveTo(695, 500); ctx.lineTo(695, 660); ctx.stroke();
  ctx.strokeRect(1720, 500, 30, 160);
  ctx.beginPath(); ctx.moveTo(1735, 500); ctx.lineTo(1735, 660); ctx.stroke();
  ctx.restore();

  // Directive 2: Web Audio AnalyserNode Reactive Stage, Lights & Dance Floor
  const audioTel = (window.AudioEngine && typeof AudioEngine.getAudioTelemetry === 'function')
    ? AudioEngine.getAudioTelemetry()
    : { active: false, subEnergy: 0, midHighEnergy: 0, bins: [], isVip: false, onBeat: false };

  // Reactive Ambient Stage & Laser Spotlights
  if (audioTel.active) {
    ctx.save();
    const beamAlpha = 0.08 + audioTel.subEnergy * 0.24;
    ctx.fillStyle = audioTel.isVip ? `rgba(74, 222, 128, ${beamAlpha})` : `rgba(0, 240, 255, ${beamAlpha})`;
    ctx.beginPath();
    ctx.moveTo(1100, 140); ctx.lineTo(920, 760); ctx.lineTo(1180, 760); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = audioTel.isVip ? `rgba(0, 240, 255, ${beamAlpha})` : `rgba(236, 72, 153, ${beamAlpha})`;
    ctx.beginPath();
    ctx.moveTo(1300, 140); ctx.lineTo(1220, 760); ctx.lineTo(1480, 760); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // DJ Barrier Wall (Pulses on Sub-Bass Kick)
  ctx.fillStyle = audioTel.isVip && audioTel.onBeat ? 'rgba(74, 222, 128, 0.45)' : 'rgba(168, 85, 247, 0.35)';
  ctx.fillRect(920, 240, 560, 25);
  ctx.strokeStyle = audioTel.isVip && audioTel.onBeat ? '#4ade80' : '#a855f7';
  ctx.lineWidth = 3 + audioTel.subEnergy * 3;
  ctx.strokeRect(920, 240, 560, 25);
  for (let s = 920; s < 1480; s += 20) {
    ctx.strokeStyle = audioTel.onBeat ? '#00f0ff' : '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s, 240); ctx.lineTo(s + 12, 265); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px "Share Tech Mono"';
  ctx.fillText("▲ ACOUSTIC SECURITY WALL ▲", 1100, 257);

  // Dance Floor (Dark-chrome outer frame + 10x8 FFT Matrix with glass specular glints)
  ctx.save();
  ctx.fillStyle = 'rgba(9, 4, 20, 0.55)';
  ctx.fillRect(976, 417, 436, 336);
  ctx.fillStyle = '#18102a';
  ctx.fillRect(972, 412, 436, 336);
  ctx.strokeStyle = audioTel.onBeat ? '#00f0ff' : '#a855f7';
  ctx.lineWidth = 2;
  ctx.strokeRect(972, 412, 436, 336);
  ctx.restore();

  const vipColors = ['#4ade80', '#00f0ff', '#facc15', '#ec4899'];
  const stdColors = ['#ec4899', '#00f0ff', '#a855f7', '#facc15'];
  const palette = audioTel.isVip ? vipColors : stdColors;
  const stepIdx = window.AudioEngine ? AudioEngine.bgmStepIndex : 0;

  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 8; j++) {
      const binEnergy = audioTel.active ? (audioTel.bins[(i + j) % 16] || 0) : 0;
      const distFromCenter = Math.hypot(i - 4.5, j - 3.5);
      const ripple = audioTel.active && audioTel.onBeat && distFromCenter < 3.8 ? 0.28 : 0;
      const tx = 980 + i * 42;
      const ty = 420 + j * 40;
      const alpha = Math.min(0.95, 0.46 + binEnergy * 0.44 + audioTel.subEnergy * 0.22 + ripple);
      ctx.fillStyle = palette[(i + j + stepIdx) % palette.length];
      ctx.globalAlpha = alpha;
      const inset = audioTel.active && audioTel.onBeat ? 0 : 2;
      ctx.fillRect(tx + inset, ty + inset, 38 - inset * 2, 36 - inset * 2);
      // Subtle glass-tile top-edge specular glint
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = Math.min(0.42, alpha * 0.32);
      ctx.fillRect(tx + inset + 2, ty + inset + 2, 34 - inset * 2, 2);
      if (audioTel.active && (binEnergy > 0.45 || (audioTel.isVip && audioTel.onBeat && (i + j) % 2 === 0))) {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(tx, ty, 38, 36);
      }
      ctx.globalAlpha = 1.0;
    }
  }
  ctx.fillStyle = 'rgba(8, 10, 16, 0.85)';
  ctx.fillRect(1085, 560, 210, 26);
  ctx.strokeStyle = '#00f0ff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1085, 560, 210, 26);
  ctx.fillStyle = '#00f0ff'; ctx.font = 'bold 10px "Share Tech Mono"';
  ctx.fillText("💃 PLAY 4-LANE RHYTHM [E]", 1098, 577);

  // Twin Pulsing 808 Subwoofer Stacks inside enclosed stage flanks
  const subPump = (audioTel.subEnergy || 0) * 5;
  [958, 1366].forEach(sx => {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(sx + 5, 151, 76, 74);
    ctx.fillStyle = '#1e1033';
    ctx.fillRect(sx, 146, 76, 74);
    ctx.fillStyle = '#110821';
    ctx.fillRect(sx, 210, 76, 10);
    ctx.strokeStyle = audioTel.isVip ? '#4ade80' : '#f472b6';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(sx, 146, 76, 74);
    const scx = sx + 38;
    const scy = 180;
    ctx.fillStyle = '#090414';
    ctx.beginPath(); ctx.arc(scx, scy, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = audioTel.onBeat ? '#00f0ff' : '#a855f7';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(scx, scy, 20 + subPump * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#271042';
    ctx.beginPath(); ctx.arc(scx, scy, 13 + subPump * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = audioTel.onBeat ? '#facc15' : '#ec4899';
    ctx.beginPath(); ctx.arc(scx, scy, 5 + subPump * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });

  // DJ Stage (2.5D riser bevel, shadow & 16-Band Real-Time FFT Visualizer)
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(1066, 147, 280, 82);
  ctx.fillStyle = '#2e1065'; ctx.fillRect(1060, 208, 280, 12);
  ctx.fillStyle = '#4c1d95'; ctx.fillRect(1060, 140, 280, 68);
  ctx.fillStyle = 'rgba(249, 168, 212, 0.25)'; ctx.fillRect(1062, 142, 276, 2);
  ctx.strokeStyle = audioTel.isVip ? '#4ade80' : '#f43f5e';
  ctx.lineWidth = 2 + audioTel.subEnergy * 2.5;
  ctx.strokeRect(1060, 140, 280, 80);
  for (let b = 0; b < 16; b++) {
    const fftAmp = audioTel.active ? (audioTel.bins[b] || 0) * 68 : (Math.sin((Date.now() / 120) + b) * 10);
    const barH = Math.max(6, 10 + fftAmp);
    ctx.fillStyle = audioTel.isVip
      ? (b % 2 === 0 ? '#4ade80' : '#00f0ff')
      : (b % 2 === 0 ? '#00f0ff' : '#ec4899');
    ctx.fillRect(1080 + b * 15, 140 - barH, 10, barH);
  }
  ctx.fillStyle = '#f472b6'; ctx.font = 'bold 9px "Share Tech Mono"';
  ctx.fillText("🎧 DJ LIVE STEM DECK [E]", 1126, 202);
  ctx.restore();

  // Music Stem Kiosk (2.5D pedestal, shadow & warm floor reflection)
  ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 12px "Chakra Petch"';
  ctx.fillText("NIRVANA // CLUB LOWLIFE MUSIC KIOSK", 160, 100);
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'; ctx.fillRect(266, 227, 160, 92);
  ctx.fillStyle = 'rgba(249, 115, 22, 0.14)'; ctx.fillRect(264, 312, 152, 22);
  ctx.fillStyle = '#431407'; ctx.fillRect(260, 220, 160, 78);
  ctx.fillStyle = '#290c04'; ctx.fillRect(260, 298, 160, 12);
  ctx.fillStyle = 'rgba(254, 215, 170, 0.25)'; ctx.fillRect(262, 222, 156, 2);
  ctx.fillStyle = '#f97316'; ctx.fillRect(272, 232, 136, 4);
  ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2; ctx.strokeRect(260, 220, 160, 90);
  ctx.fillStyle = '#fed7aa'; ctx.font = 'bold 10px "Share Tech Mono"';
  ctx.fillText("🎵 MUSIC STEM KIOSK", 280, 270);
  ctx.restore();

  // Casino Slot Machines (2.5D cabinet pedestals, reel accent strips & warm floor reflections)
  ctx.fillStyle = '#facc15'; ctx.font = 'bold 12px "Chakra Petch"';
  ctx.fillText("HIGH-STAKES CASINO // NIRVANA", 1900, 100);
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'; ctx.fillRect(1886, 187, 130, 72);
  ctx.fillStyle = 'rgba(192, 132, 252, 0.16)'; ctx.fillRect(1884, 252, 122, 20);
  ctx.fillStyle = '#581c87'; ctx.fillRect(1880, 180, 130, 58);
  ctx.fillStyle = '#3b0764'; ctx.fillRect(1880, 238, 130, 12);
  ctx.fillStyle = '#c084fc'; ctx.fillRect(1892, 188, 30, 6); ctx.fillRect(1930, 188, 30, 6); ctx.fillRect(1968, 188, 30, 6);
  ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2; ctx.strokeRect(1880, 180, 130, 70);
  ctx.fillStyle = '#facc15'; ctx.font = 'bold 9px "Share Tech Mono"';
  ctx.fillText("🎰 3-REEL CLASSIC (5🪙)", 1888, 220);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'; ctx.fillRect(2126, 187, 150, 72);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.16)'; ctx.fillRect(2124, 252, 142, 22);
  ctx.fillStyle = '#713f12'; ctx.fillRect(2120, 180, 150, 58);
  ctx.fillStyle = '#422006'; ctx.fillRect(2120, 238, 150, 12);
  for (let rl = 0; rl < 5; rl++) {
    ctx.fillStyle = rl % 2 === 0 ? '#facc15' : '#fef08a';
    ctx.fillRect(2130 + rl * 27, 188, 20, 6);
  }
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(2120, 180, 150, 70);
  ctx.fillStyle = '#fef08a'; ctx.font = 'bold 9px "Share Tech Mono"';
  ctx.fillText("💎 5-LANE HIGH ROLLER (25🪙)", 2125, 220);
  ctx.restore();

  drawPortal(800, 1050, '#00f0ff', '#3b82f6', "WARP: UNDERGROUND");
  drawPortal(1520, 1050, '#10b981', '#f43f5e', "WARP: ASHEN WASTELAND");

  drawPortalsAndEntities('retrocade');
}

// =========================================================================
// 3. THE ASHEN WASTELAND (6400 x 4800 - High-Density Corruption Battleground)
// =========================================================================
function drawWasteland() {
  // Single batched viewport-culled grid stroke (backdrop filled once in draw())
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)'; ctx.lineWidth = 1;
  const gStartX = Math.max(0, Math.floor(camera.x / 100) * 100);
  const gEndX = Math.min(6400, Math.ceil((camera.x + camera.width) / 100) * 100);
  const gStartY = Math.max(0, Math.floor(camera.y / 100) * 100);
  const gEndY = Math.min(4800, Math.ceil((camera.y + camera.height) / 100) * 100);
  ctx.beginPath();
  for (let x = gStartX; x <= gEndX; x += 100) { ctx.moveTo(x, gStartY); ctx.lineTo(x, gEndY); }
  for (let y = gStartY; y <= gEndY; y += 100) { ctx.moveTo(gStartX, y); ctx.lineTo(gEndX, y); }
  ctx.stroke();

  // Deterministic procedural cracked-asphalt / basalt surface grit (zero allocations)
  const cStartX = Math.max(0, Math.floor(camera.x / 200));
  const cEndX = Math.min(31, Math.ceil((camera.x + camera.width) / 200));
  const cStartY = Math.max(0, Math.floor(camera.y / 200));
  const cEndY = Math.min(23, Math.ceil((camera.y + camera.height) / 200));
  for (let cy = cStartY; cy <= cEndY; cy++) {
    for (let cx = cStartX; cx <= cEndX; cx++) {
      const h = ((cx * 73856093) ^ (cy * 19349663)) >>> 0;
      const ox = cx * 200 + (h % 130) + 18;
      const oy = cy * 200 + ((h >>> 8) % 130) + 18;
      ctx.fillStyle = (h & 1) ? 'rgba(15, 23, 42, 0.34)' : 'rgba(71, 85, 105, 0.16)';
      ctx.fillRect(ox, oy, 26 + (h % 34), 10 + ((h >>> 4) % 16));
      if ((h % 5) === 0) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ox, oy + 4);
        ctx.lineTo(ox + 18, oy + 12);
        ctx.lineTo(ox + 34, oy + 7);
        ctx.stroke();
      }
      if ((h % 9) === 0) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
        ctx.fillRect(ox + 4, oy + 18, 28, 3);
      }
    }
  }

  // Interior Floor Tints (Lightened for clear visibility across dungeons & safe zones)
  ctx.fillStyle = '#0f3b31'; ctx.fillRect(1685, 295, 830, 490); // Node 4: The Rust Sanctuary (Safe Zone)
  ctx.fillStyle = '#1c263b'; ctx.fillRect(2135, 1235, 530, 430); // Martian University
  ctx.fillStyle = '#152842'; ctx.fillRect(3040, 1240, 620, 670); // Node 5: Deep Void Data Vault
  ctx.fillStyle = '#2b2766'; ctx.fillRect(3835, 2335, 530, 480); // Sector 777 Overlook
  ctx.fillStyle = '#1e2c38'; ctx.fillRect(4815, 1615, 1170, 970); // Echo Cavern & Crystal Grotto
  ctx.fillStyle = '#3b1a10'; ctx.fillRect(390, 3140, 1220, 1170); // Node 3: The Furnace Foundry Dungeon
  ctx.fillStyle = '#142d3b'; ctx.fillRect(1885, 3485, 700, 930); // Node 1: Undercity Transit Core ("The Drain")
  ctx.fillStyle = '#1c2940'; ctx.fillRect(2835, 3835, 830, 530); // Holding Chamber
  ctx.fillStyle = '#0e4736'; ctx.fillRect(3700, 3935, 315, 330); // Industrial Washroom
  ctx.fillStyle = '#2d1736'; ctx.fillRect(4495, 3195, 1560, 1260); // Node 2: Apex Signal Array & Syndicate Citadel

  // Zone Header Titles & Architectural Landmarks
  ctx.font = 'bold 13px "Chakra Petch"';
  ctx.fillStyle = '#4ade80';
  ctx.fillText("THE RUST SANCTUARY // BIO-CLINIC [SAFE ZONE]", 1890, 340);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText("MARTIAN UNIVERSITY // FREQUENCY LAB", 2240, 1280);
  ctx.fillStyle = '#00f0ff';
  ctx.fillText("DEEP VOID DATA VAULT // SUBMERGED MAINFRAME", 3140, 1285);
  ctx.fillStyle = '#facc15';
  ctx.fillText("SECTOR 777 // LIVING ON THE HIGHS", 3940, 2380);
  ctx.fillStyle = '#2dd4bf';
  ctx.fillText("ECHO CAVERN & CRYSTAL GROTTO // ACOUSTIC DEPTHS", 5020, 1665);
  ctx.fillStyle = '#f97316';
  ctx.fillText("THE FURNACE // BLACK-MARKET TECH REFINERY [BOSS]", 560, 3190);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText("UNDERCITY TRANSIT CORE // 'THE DRAIN' [BOSS]", 1960, 3535);
  ctx.fillStyle = '#f43f5e';
  ctx.fillText("APEX SIGNAL CITADEL & BROADCAST SPIRE [EXTREME BOSS]", 4880, 3250);

  // Rust Sanctuary Bio-Pod Medical Rig (culled)
  if (isRectInView(2020, 410, 160, 100, 30)) {
    ctx.save();
    ctx.fillStyle = '#064e3b'; ctx.fillRect(2030, 420, 140, 80);
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2; ctx.strokeRect(2030, 420, 140, 80);
    ctx.fillStyle = '#4ade80'; ctx.font = 'bold 9px "Share Tech Mono"';
    ctx.fillText("✚ BIO-POD CLINIC [E]", 2045, 464);
    ctx.restore();
  }

  // Deep Void Mainframe Server Stack (culled)
  if (isRectInView(3110, 1310, 150, 95, 30)) {
    ctx.save();
    ctx.fillStyle = '#0f172a'; ctx.fillRect(3120, 1320, 130, 75);
    ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2; ctx.strokeRect(3120, 1320, 130, 75);
    ctx.fillStyle = '#00f0ff'; ctx.font = 'bold 9px "Share Tech Mono"';
    ctx.fillText("🖥️ VOID MAINFRAME [E]", 3130, 1362);
    ctx.restore();
  }

  // The Furnace Smelting Reactor Core (culled)
  if (isRectInView(820, 3890, 260, 260, 30)) {
    ctx.save();
    const furnacePulse = Math.sin(_frameNow / 160) * 6;
    ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
    ctx.beginPath(); ctx.arc(950, 4020, 110 + furnacePulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(950, 4020, 75, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Apex Signal Broadcast Spire (culled)
  if (isRectInView(5390, 3640, 320, 320, 30)) {
    ctx.save();
    const spirePulse = Math.sin(_frameNow / 140) * 12;
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(5550, 3800, 140 + spirePulse, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(5550, 3800, 90 - spirePulse * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Extraction Getaway Van (culled)
  if (isRectInView(450, 1030, 300, 170, 30)) {
    ctx.save();
    ctx.fillStyle = '#090b10'; ctx.fillRect(460, 1080, 125, 65);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.strokeRect(460, 1080, 125, 65);
    ctx.fillStyle = '#ff003c'; ctx.fillRect(462, 1088, 6, 14); ctx.fillRect(462, 1124, 6, 14);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
    ctx.beginPath(); ctx.moveTo(585, 1090); ctx.lineTo(740, 1040); ctx.lineTo(740, 1120); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(585, 1135); ctx.lineTo(740, 1105); ctx.lineTo(740, 1185); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#00f0ff'; ctx.font = 'bold 8px "Share Tech Mono"';
    ctx.fillText("EXTRACTION VAN [E]", 472, 1116);
    ctx.restore();
  }

  // Conner Cade's Creative Bonfire Safe Zone
  drawConnerCadeBonfire();

  if (typeof Dimensions !== 'undefined' && Dimensions.environmentalHazards) {
    Dimensions.environmentalHazards.forEach(h => {
      if (!isRectInView(h.x, h.y, h.width, h.height, 20)) return;
      ctx.fillStyle = '#166534'; ctx.fillRect(h.x, h.y, h.width, h.height);
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2; ctx.strokeRect(h.x, h.y, h.width, h.height);
    });
  }

  // 2.5D Extruded Obstacles with Drop Shadows, Bevelled Walls & Metallic Bolts
  if (typeof Dimensions !== 'undefined' && Dimensions.worldObstacles) {
    Dimensions.worldObstacles.forEach(o => {
      drawExtrudedObstacle(o, 'wasteland');
    });
  }

  // 2.5D Destructible Breach Doors
  if (typeof Dimensions !== 'undefined' && Dimensions.destructibleDoors) {
    Dimensions.destructibleDoors.forEach(d => {
      if (!d.shattered && isRectInView(d.x, d.y, d.width, d.height, 40)) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(d.x + 5, d.y + 6, d.width, d.height);
        ctx.fillStyle = '#2d0611';
        ctx.fillRect(d.x, d.y + d.height - 8, d.width, 8);
        ctx.fillStyle = '#5c0c24';
        ctx.fillRect(d.x, d.y, d.width, Math.max(4, d.height - 8));
        ctx.strokeStyle = '#ff003c'; ctx.lineWidth = 2.5; ctx.strokeRect(d.x, d.y, d.width, d.height);
        ctx.fillStyle = '#ff003c'; ctx.font = 'bold 9px "Share Tech Mono"';
        ctx.fillText(`BREACH [${d.hp} HP]`, d.x + 8, d.y + 18);
      }
    });
  }

  drawHoldingChamberInterior();

  if (typeof Dimensions !== 'undefined' && Dimensions.wastelandChests) {
    Dimensions.wastelandChests.forEach(c => {
      drawExtrudedChest(c, 'wasteland');
    });
  }

  drawPortal(650, 1020, '#a855f7', '#ec4899', "WARP: RETROCADE NIRVANA");
  drawPortal(3120, 150, '#ec4899', '#facc15', "NEURAL EXTRACTION GATE [100 TAPES]");

  drawPortalsAndEntities('wasteland');
}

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

// =========================================================================
// 4. THE END NIRVANA (5400 x 4000 - Euphoric 8-Bit Pink & Purple Heaven)
// =========================================================================
function drawHorizon() {
  const now = _frameNow;
  // Cached radiant gradient painted ONLY across the visible viewport rect
  if (!_horizonSkyGrad) {
    _horizonSkyGrad = ctx.createLinearGradient(0, 0, 5400, 4000);
    _horizonSkyGrad.addColorStop(0, '#4c1d95');
    _horizonSkyGrad.addColorStop(0.45, '#7e22ce');
    _horizonSkyGrad.addColorStop(0.75, '#9d174d');
    _horizonSkyGrad.addColorStop(1, '#581c87');
  }
  ctx.fillStyle = _horizonSkyGrad;
  ctx.fillRect(Math.max(0, camera.x - 10), Math.max(0, camera.y - 10), camera.width + 20, camera.height + 20);

  // Euphoric 8-Bit Pastel Clouds (viewport-culled with bright upper highlight strip)
  for (let cy = 180; cy < 3900; cy += 420) {
    for (let cx = 160; cx < 5200; cx += 520) {
      const shift = Math.sin(now * 0.0007 + cx * 0.01) * 18;
      const clx = cx + shift;
      if (!isRectInView(clx, cy - 52, 220, 96, 40)) continue;
      ctx.fillStyle = 'rgba(244, 114, 182, 0.14)';
      ctx.fillRect(clx, cy, 220, 44);
      ctx.fillRect(clx + 35, cy - 28, 150, 32);
      ctx.fillRect(clx + 75, cy - 48, 70, 24);
      // Bright upper cloud highlight strip for layered depth
      ctx.fillStyle = 'rgba(253, 244, 255, 0.16)';
      ctx.fillRect(clx + 78, cy - 48, 64, 5);
      ctx.fillRect(clx + 38, cy - 28, 144, 5);
    }
  }

  // Viewport-culled luminous 8-Bit Celestial Floor Grid (single batched stroke)
  ctx.strokeStyle = 'rgba(249, 168, 212, 0.16)';
  ctx.lineWidth = 1;
  const hStartX = Math.max(0, Math.floor(camera.x / 90) * 90);
  const hEndX = Math.min(5400, Math.ceil((camera.x + camera.width) / 90) * 90);
  const hStartY = Math.max(0, Math.floor(camera.y / 90) * 90);
  const hEndY = Math.min(4000, Math.ceil((camera.y + camera.height) / 90) * 90);
  ctx.beginPath();
  for (let x = hStartX; x <= hEndX; x += 90) { ctx.moveTo(x, hStartY); ctx.lineTo(x, hEndY); }
  for (let y = hStartY; y <= hEndY; y += 90) { ctx.moveTo(hStartX, y); ctx.lineTo(hEndX, y); }
  ctx.stroke();

  // Deterministic golden-rose marble mosaic inlays across visible 240x240 cells
  const hcStartX = Math.max(0, Math.floor(camera.x / 240));
  const hcEndX = Math.min(22, Math.ceil((camera.x + camera.width) / 240));
  const hcStartY = Math.max(0, Math.floor(camera.y / 240));
  const hcEndY = Math.min(16, Math.ceil((camera.y + camera.height) / 240));
  for (let cy = hcStartY; cy <= hcEndY; cy++) {
    for (let cx = hcStartX; cx <= hcEndX; cx++) {
      const h = ((cx * 73856093) ^ (cy * 19349663)) >>> 0;
      if ((h % 3) !== 0) continue;
      const mx = cx * 240 + 48 + (h % 80);
      const my = cy * 240 + 48 + ((h >>> 5) % 80);
      ctx.fillStyle = (h & 1) ? 'rgba(250, 204, 21, 0.08)' : 'rgba(253, 244, 255, 0.07)';
      ctx.beginPath();
      ctx.moveTo(mx, my - 12);
      ctx.lineTo(mx + 12, my);
      ctx.lineTo(mx, my + 12);
      ctx.lineTo(mx - 12, my);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Stronghold Floor Tiles with double-trimmed gold & rose temple courtyard borders + corner filigree medallions
  const strongholds = [
    { x: 375, y: 2185, w: 1170, h: 1030, fill: '#5b21b6' }, // Seraphim Cathedral
    { x: 375, y: 455,  w: 1170, h: 1030, fill: '#6b21a8' }, // Chorus Conservatory
    { x: 3855, y: 2185, w: 1170, h: 1030, fill: '#831843' }, // Euphoria Citadel
    { x: 3855, y: 455,  w: 1170, h: 1030, fill: '#581c87' }, // Stellar Archive Bastion
    { x: 1890, y: 260,  w: 1620, h: 1060, fill: '#701a75' }  // Throne of Eternity
  ];
  strongholds.forEach(sh => {
    if (!isRectInView(sh.x, sh.y, sh.w, sh.h, 40)) return;
    ctx.fillStyle = sh.fill;
    ctx.fillRect(sh.x, sh.y, sh.w, sh.h);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(sh.x + 12, sh.y + 12, sh.w - 24, sh.h - 24);
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.36)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sh.x + 22, sh.y + 22, sh.w - 44, sh.h - 44);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.58)';
    [[sh.x + 12, sh.y + 12], [sh.x + sh.w - 12, sh.y + 12], [sh.x + 12, sh.y + sh.h - 12], [sh.x + sh.w - 12, sh.y + sh.h - 12]].forEach(([fx, fy]) => {
      ctx.fillRect(fx - 5, fy - 5, 10, 10);
    });
  });

  // Glowing Prismatic Ascension Bridge with 2.5D violet marble flanks, gold balustrades & northward chevrons
  if (isRectInView(2380, 1360, 640, 2060, 40)) {
    // 2.5D drop-off side ledges
    ctx.fillStyle = '#2e1065';
    ctx.fillRect(2383, 1360, 12, 2060);
    ctx.fillRect(3005, 1360, 12, 2060);
    if (!_horizonBridgeGrad) {
      _horizonBridgeGrad = ctx.createLinearGradient(2395, 1360, 3005, 3420);
      _horizonBridgeGrad.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
      _horizonBridgeGrad.addColorStop(0.5, 'rgba(236, 72, 153, 0.36)');
      _horizonBridgeGrad.addColorStop(1, 'rgba(192, 132, 252, 0.34)');
    }
    ctx.fillStyle = _horizonBridgeGrad;
    ctx.fillRect(2395, 1360, 610, 2060);
    // Twin golden balustrade lines
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2405, 1360); ctx.lineTo(2405, 3420);
    ctx.moveTo(2995, 1360); ctx.lineTo(2995, 3420);
    ctx.stroke();
    ctx.strokeStyle = '#f9a8d4';
    ctx.lineWidth = 2;
    ctx.strokeRect(2395, 1360, 610, 2060);
    // Animated northward-scrolling golden light chevrons leading to CREATOR's Throne
    const scrollOff = (now * 0.08) % 140;
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.34)';
    ctx.lineWidth = 3;
    for (let cy = 3420 - scrollOff; cy > 1400; cy -= 140) {
      if (cy < camera.y - 60 || cy > camera.y + camera.height + 60) continue;
      ctx.beginPath();
      ctx.moveTo(2560, cy + 28);
      ctx.lineTo(2700, cy - 18);
      ctx.lineTo(2840, cy + 28);
      ctx.stroke();
    }
  }

  // South Celestial Gateway Safe Plaza
  ctx.fillStyle = 'rgba(236, 72, 153, 0.25)';
  ctx.fillRect(2360, 3420, 680, 460);
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(2360, 3420, 680, 460);
  ctx.setLineDash([]);

  // Euphoric Fountain Shrine (2.5D stepped marble plinth & concentric ripples)
  const fountainPulse = Math.sin(now / 160) * 6;
  ctx.save();
  ctx.fillStyle = 'rgba(46, 16, 101, 0.45)'; ctx.fillRect(2616, 3538, 182, 86);
  ctx.fillStyle = '#500724'; ctx.fillRect(2606, 3538, 188, 86);
  ctx.fillStyle = '#831843'; ctx.fillRect(2610, 3604, 180, 11);
  ctx.fillStyle = '#be185d'; ctx.fillRect(2610, 3530, 180, 74);
  ctx.fillStyle = 'rgba(253, 244, 255, 0.30)'; ctx.fillRect(2612, 3532, 176, 2);
  ctx.strokeStyle = '#fdf4ff'; ctx.lineWidth = 2.5; ctx.strokeRect(2610, 3530, 180, 85);
  // Concentric fountain ripple rings
  const ripA = ((now * 0.03) % 28);
  const ripB = ((now * 0.03 + 14) % 28);
  ctx.strokeStyle = `rgba(253, 244, 255, ${0.55 * (1 - ripA / 28)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(2700, 3572, 14 + ripA, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = `rgba(74, 222, 128, ${0.55 * (1 - ripB / 28)})`;
  ctx.beginPath(); ctx.arc(2700, 3572, 14 + ripB, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#4ade80';
  ctx.beginPath(); ctx.arc(2700, 3572, 18 + fountainPulse * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px "Share Tech Mono"';
  ctx.fillText("✨ FOUNTAIN SHRINE [E]", 2630, 3606);
  ctx.restore();

  // Cathedral & Citadel Lore Shrines (2.5D stepped plinths & drop shadows)
  ctx.save();
  ctx.fillStyle = 'rgba(46, 16, 101, 0.45)'; ctx.fillRect(866, 2247, 120, 72);
  ctx.fillStyle = '#3b0764'; ctx.fillRect(860, 2300, 120, 10);
  ctx.fillStyle = '#7e22ce'; ctx.fillRect(860, 2240, 120, 60);
  ctx.fillStyle = 'rgba(254, 240, 138, 0.35)'; ctx.fillRect(862, 2242, 116, 2);
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(860, 2240, 120, 70);
  ctx.fillStyle = '#fef08a'; ctx.font = 'bold 8px "Share Tech Mono"';
  ctx.fillText("🪽 CHOIR TABLET [E]", 868, 2280);

  ctx.fillStyle = 'rgba(46, 16, 101, 0.45)'; ctx.fillRect(4386, 2247, 120, 72);
  ctx.fillStyle = '#500724'; ctx.fillRect(4380, 2300, 120, 10);
  ctx.fillStyle = '#9d174d'; ctx.fillRect(4380, 2240, 120, 60);
  ctx.fillStyle = 'rgba(254, 240, 138, 0.35)'; ctx.fillRect(4382, 2242, 116, 2);
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(4380, 2240, 120, 70);
  ctx.fillStyle = '#fef08a';
  ctx.fillText("🌸 HEAVEN MONOLITH [E]", 4385, 2280);
  ctx.restore();

  // Throne of Eternity Radiant Halo Floor Emblem behind CREATOR
  ctx.save();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(2700, 790, 180 + fountainPulse, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(236, 72, 153, 0.65)';
  ctx.beginPath(); ctx.arc(2700, 790, 115 - fountainPulse * 0.5, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // Stronghold Header Labels
  ctx.font = 'bold 16px "Chakra Petch"';
  ctx.fillStyle = '#fde047';
  ctx.fillText("THRONE OF ETERNITY // CREATOR'S SANCTUM [3-PHASE FINAL BOSS]", 2380, 305);
  ctx.fillStyle = '#f9a8d4';
  ctx.fillText("SERAPHIM CATHEDRAL", 810, 2215);
  ctx.fillStyle = '#d8b4fe';
  ctx.fillText("CHORUS CONSERVATORY", 810, 495);
  ctx.fillStyle = '#f472b6';
  ctx.fillText("EUPHORIA CITADEL OF LIGHT", 4280, 2215);
  ctx.fillStyle = '#67e8f9';
  ctx.fillText("STELLAR ARCHIVE BASTION", 4290, 495);
  ctx.fillStyle = '#4ade80';
  ctx.fillText("CELESTIAL GATEWAY // SAFE SANCTUARY", 2525, 3455);

  // 8-Bit Heaven 2.5D Extruded Marble Architecture Walls with Gold Trim
  if (typeof Dimensions !== 'undefined' && Dimensions.horizonObstacles) {
    Dimensions.horizonObstacles.forEach(o => {
      drawExtrudedObstacle(o, 'horizon');
    });
  }

  // Euphoric 2.5D Chests (Golden / Pearl-Pink Vaults)
  if (typeof Dimensions !== 'undefined' && Dimensions.horizonChests) {
    Dimensions.horizonChests.forEach(c => {
      drawExtrudedChest(c, 'horizon');
    });
  }

  drawPortal(2930, 3760, '#f472b6', '#4ade80', "WARP: ASHEN WASTELAND");
  drawPortal(2390, 3760, '#00f0ff', '#facc15', "WARP: UNDERGROUND HUB");

  drawPortalsAndEntities('horizon');
}

function drawOffscreenThreatIndicators(dim) {
  if ((dim !== 'wasteland' && dim !== 'horizon') || !window.Entities || !Entities.player || !Entities.hostileNpcs) return;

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

  // Dynamic Destructible Doors in Wasteland (Orange)
  if (dim === 'wasteland' && window.Dimensions && Dimensions.destructibleDoors) {
    ctx.fillStyle = '#f97316';
    Dimensions.destructibleDoors.forEach(d => {
      if (!d.shattered) {
        ctx.fillRect(rx + d.x * sx - 1, ry + d.y * sy - 1, Math.max(2.5, d.width * sx), Math.max(2.5, d.height * sy));
      }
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
  if (Entities.hostileNpcs && (dim === 'wasteland' || dim === 'horizon')) {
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

function drawConnerCadeBonfire() {
  if (!isRectInView(2100, 2700, 400, 400, 40)) return;
  const bx = 2300, by = 2900;
  const time = _frameNow / 150;
  const pulse = Math.sin(time) * 10;

  ctx.save();

  ctx.strokeStyle = 'rgba(249, 115, 22, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(bx, by, 180 + Math.sin(time * 0.4) * 4, 0, Math.PI * 2);
  ctx.stroke();

  const bGlow = getGlowSprite(251, 146, 60);
  if (bGlow && typeof ctx.drawImage === 'function') {
    ctx.globalAlpha = 0.28;
    ctx.drawImage(bGlow, bx - 180, by - 180, 360, 360);
    ctx.globalAlpha = 1.0;
  }

  ctx.fillStyle = '#44403c';
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
    const sx = bx + Math.cos(a) * 26;
    const sy = by + Math.sin(a) * 20;
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(bx - 16, by - 8); ctx.lineTo(bx + 16, by + 8);
  ctx.moveTo(bx - 16, by + 8); ctx.lineTo(bx + 16, by - 8);
  ctx.stroke();

  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.arc(bx, by - 4, 16 + pulse * 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(bx, by - 8, 10 + pulse * 0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by - 10, 5 + pulse * 0.2, 0, Math.PI * 2);
  ctx.fill();

  for (let e = 0; e < 5; e++) {
    const emberOffset = (time * 8 + e * 35) % 60;
    const ex = bx + Math.sin(time + e) * 14;
    const ey = by - 12 - emberOffset;
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ex, ey, 2.5, 2.5);
  }

  ctx.setLineDash([]);
  ctx.fillStyle = '#fb923c';
  ctx.font = 'bold 10px "Chakra Petch"';
  ctx.textAlign = 'center';
  ctx.fillText("CONNER CADE'S CREATIVE BONFIRE [SAFE ZONE]", bx, by - 36);

  ctx.restore();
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

function drawPortalsAndEntities(dim) {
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
  if ((dim === 'wasteland' || dim === 'horizon') && typeof Entities !== 'undefined' && Entities.hostileNpcs) {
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

  // Wasteland & Horizon Enemies (Strictly Viewport-Culled)
  if ((dim === 'wasteland' || dim === 'horizon') && typeof Entities !== 'undefined' && Entities.hostileNpcs) {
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
      } else {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(p.x, floatY, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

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

function gameLoop() {
  // Decay camera directional kick & zoom-punch smoothly every render frame
  camera.kickX *= 0.78;
  camera.kickY *= 0.78;
  camera.zoomPunch *= 0.82;
  if (Math.abs(camera.kickX) < 0.05) camera.kickX = 0;
  if (Math.abs(camera.kickY) < 0.05) camera.kickY = 0;
  if (camera.zoomPunch < 0.001) camera.zoomPunch = 0;

  // Astral Eclipse Comic-Book Cutscene (freezes world sim while playing 48-frame close-up)
  if (typeof Combat !== 'undefined' && Combat.ultCutsceneTimer > 0) {
    if (typeof Combat.updateUltCutscene === 'function') Combat.updateUltCutscene();
    draw();
    requestAnimationFrame(gameLoop);
    return;
  }

  // Hit-Stop Micro-Freeze for Heavy Impacts & Parries
  if (typeof Combat !== 'undefined' && Combat.hitStopFrames > 0) {
    Combat.hitStopFrames--;
    draw();
    requestAnimationFrame(gameLoop);
    return;
  }

  // Slow-Motion Kill-Cam / Perfect Phase (runs sim at half-rate, renders at full 60fps)
  let skipSimForSlowMo = false;
  if (typeof Combat !== 'undefined' && Combat.slowMoFrames > 0) {
    Combat.slowMoFrames--;
    Combat._slowMoTick = (Combat._slowMoTick + 1) % 2;
    skipSimForSlowMo = (Combat._slowMoTick === 1);
  }

  const worldPaused = !!(window.State && ((typeof State.isModalOpen === 'function' && State.isModalOpen()) || State.activeMiniGame));
  if (!worldPaused && !skipSimForSlowMo) {
    if (typeof Entities !== 'undefined' && Entities.update) Entities.update();
    if (typeof Combat !== 'undefined' && Combat.update) Combat.update();
  }

  if (window.State && State.DIMENSIONS && State.currentDimension) {
    const cfg = State.DIMENSIONS[State.currentDimension];
    if (cfg && typeof Entities !== 'undefined' && Entities.player) {
      const zoom = getEffectiveCameraZoom();
      camera.zoom = zoom;
      camera.width = canvas.width / zoom;
      camera.height = canvas.height / zoom;

      const isMobilePortrait = canvas.width < 640 && canvas.height > canvas.width;
      const verticalBias = isMobilePortrait ? 0.43 : 0.50;

      const targetX = (Entities.player.x + (Entities.player.width || 26) / 2) - camera.width * 0.50;
      const targetY = (Entities.player.y + (Entities.player.height || 38) / 2) - camera.height * verticalBias;

      if (camera.width >= cfg.width) {
        camera.x = (cfg.width - camera.width) / 2;
      } else {
        camera.x += (targetX - camera.x) * 0.14;
        camera.x = Math.max(0, Math.min(cfg.width - camera.width, camera.x));
      }

      if (camera.height >= cfg.height) {
        camera.y = (cfg.height - camera.height) / 2;
      } else {
        camera.y += (targetY - camera.y) * 0.14;
        camera.y = Math.max(0, Math.min(cfg.height - camera.height, camera.y));
      }
    }
  }

  draw();
  requestAnimationFrame(gameLoop);
}

window.onload = function() {
  resizeCanvas();
  const hdr = document.querySelector && document.querySelector('header');
  cachedHeaderHeight = (hdr && hdr.offsetHeight) ? hdr.offsetHeight : 50;
  if (window.State && typeof State.init === 'function') State.init();
  if (window.Input && typeof Input.init === 'function') Input.init();
  if (window.Entities && typeof Entities.init === 'function') Entities.init();
  if (window.QuestSystem && typeof QuestSystem.syncWorldEntities === 'function') {
    QuestSystem.syncWorldEntities();
    QuestSystem.updateTrackerPill();
  }
  window.addEventListener('beforeunload', () => {
    if (window.State && typeof State.save === 'function') State.save();
  });
  if (window.DawEngine && typeof DawEngine.loadBeatFromUrl === 'function' && DawEngine.loadBeatFromUrl()) {
    if (window.LowlifeDaw && typeof LowlifeDaw.open === 'function') {
      setTimeout(() => {
        LowlifeDaw.open();
        if (window.State) State.showToast('LOADED SHARED BEAT LINK! 🎹🔗');
      }, 250);
    }
  }
  gameLoop();
};
