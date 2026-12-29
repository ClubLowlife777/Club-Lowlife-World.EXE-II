/**
 * CLUB LOWLIFE // UNIVERSE RENDER & MAIN ENGINE LOOP
 * File: js/main.js
 * Core coordinator linking js/render/* modules, Entities, Combat & State.
 */

function draw() {
  _frameNow = Date.now();
  const dim = (window.State && State.currentDimension) ? State.currentDimension : 'underground';
  const area = (typeof Dimensions !== 'undefined' && typeof Dimensions.getArea === 'function')
    ? Dimensions.getArea(dim)
    : null;

  // Opaque viewport backdrop fill (data-driven per area)
  ctx.fillStyle = (area && area.backdropColor) ? area.backdropColor : '#23304c';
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

  const renderFn = (window.DIMENSION_RENDERERS && typeof window.DIMENSION_RENDERERS[dim] === 'function')
    ? window.DIMENSION_RENDERERS[dim]
    : (typeof drawGenericCustomArea === 'function' ? drawGenericCustomArea : drawUnderground);
  renderFn(dim);

  drawDimensionLighting(dim);

  ctx.restore();

  if (typeof Combat !== 'undefined' && (Combat.ultStormTimer > 0 || (Combat.ultMeteors && Combat.ultMeteors.length > 0))) {
    ctx.fillStyle = 'rgba(88, 28, 135, 0.14)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const weather = (area && area.weatherType) ? area.weatherType : 'dust';
  if (weather === 'rain') {
    drawRainOverlay();
  } else if (weather === 'sky_particles') {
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
