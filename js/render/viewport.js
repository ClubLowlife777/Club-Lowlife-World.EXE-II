/**
 * CLUB LOWLIFE // CANVAS VIEWPORT, CAMERA, GLOW CACHE & TOUCH ZOOM
 * File: js/render/viewport.js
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
