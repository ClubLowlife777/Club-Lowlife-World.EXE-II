/**
 * CLUB LOWLIFE // 2.5D DIMENSION ARCHITECTURE RENDERERS
 * File: js/render/dimensionsRender.js
 * Renders Underground, Retrocade, Ashen Wasteland & The End Nirvana.
 */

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
      if ((td.dim || 'underground') !== 'underground') return;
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

// Generic renderer for custom areas registered via Dimensions.registerArea()
function drawGenericCustomArea(dim) {
  const cfg = (window.State && State.DIMENSIONS && State.DIMENSIONS[dim]) ? State.DIMENSIONS[dim] : { width: 2400, height: 1600 };
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.12)';
  ctx.lineWidth = 1;
  const gStartX = Math.max(0, Math.floor(camera.x / 80) * 80);
  const gEndX = Math.min(cfg.width, Math.ceil((camera.x + camera.width) / 80) * 80);
  const gStartY = Math.max(0, Math.floor(camera.y / 80) * 80);
  const gEndY = Math.min(cfg.height, Math.ceil((camera.y + camera.height) / 80) * 80);
  ctx.beginPath();
  for (let x = gStartX; x <= gEndX; x += 80) { ctx.moveTo(x, gStartY); ctx.lineTo(x, gEndY); }
  for (let y = gStartY; y <= gEndY; y += 80) { ctx.moveTo(gStartX, y); ctx.lineTo(gEndX, y); }
  ctx.stroke();

  if (typeof Dimensions !== 'undefined') {
    const hazards = typeof Dimensions.getActiveHazards === 'function' ? Dimensions.getActiveHazards(dim) : [];
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (!isRectInView(h.x, h.y, h.width, h.height, 20)) continue;
      ctx.fillStyle = h.color || 'rgba(132, 204, 22, 0.35)';
      ctx.fillRect(h.x, h.y, h.width, h.height);
    }
    const obs = typeof Dimensions.getActiveObstacles === 'function' ? Dimensions.getActiveObstacles(dim) : [];
    for (let i = 0; i < obs.length; i++) {
      drawExtrudedObstacle(obs[i], dim);
    }
    const doors = typeof Dimensions.getActiveDestructibleDoors === 'function' ? Dimensions.getActiveDestructibleDoors(dim) : [];
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      if (!d.shattered && isRectInView(d.x, d.y, d.width, d.height, 20)) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(d.x, d.y, d.width, d.height);
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        ctx.strokeRect(d.x, d.y, d.width, d.height);
      }
    }
    const chests = typeof Dimensions.getActiveChests === 'function' ? Dimensions.getActiveChests(dim) : [];
    for (let i = 0; i < chests.length; i++) {
      drawExtrudedChest(chests[i], dim);
    }
  }

  if (typeof Entities !== 'undefined' && Entities.trainingDummies) {
    for (let i = 0; i < Entities.trainingDummies.length; i++) {
      const td = Entities.trainingDummies[i];
      if ((td.dim || 'underground') !== dim || !isRectInView(td.x - 16, td.y - 16, 60, 80, 20)) continue;
      drawPixelCharacter(td.x, td.y, td.coat, td.visor, td.pants, 'down', false, 0, 1.0, false, null);
    }
  }

  drawPortalsAndEntities(dim);
}

window.DIMENSION_RENDERERS = Object.assign({
  underground: drawUnderground,
  retrocade: drawRetrocade,
  wasteland: drawWasteland,
  horizon: drawHorizon
}, window.DIMENSION_RENDERERS || {});
