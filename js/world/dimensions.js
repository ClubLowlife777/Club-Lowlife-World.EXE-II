/**
 * CLUB LOWLIFE // WORLD AREA REGISTRY, SAFE ZONES & HAZARD ENGINE
 * File: js/world/dimensions.js
 * Expansion API: Dimensions.registerArea(dimId, areaConfig, renderFn)
 *                Dimensions.registerHazardType(typeId, def)
 */

const _worldAreas = (typeof window !== 'undefined' && window.WorldAreas) ? window.WorldAreas : {};

const Dimensions = {
  areas: _worldAreas,

  // Backwards-compatible array references pointing straight into WorldAreas
  undergroundObstacles: (_worldAreas.underground && _worldAreas.underground.obstacles) || [],
  undergroundDoorways: (_worldAreas.underground && _worldAreas.underground.doorways) || [],
  undergroundZones: (_worldAreas.underground && _worldAreas.underground.zones) || [],

  retrocadeObstacles: (_worldAreas.retrocade && _worldAreas.retrocade.obstacles) || [],
  retrocadeZones: (_worldAreas.retrocade && _worldAreas.retrocade.zones) || [],

  worldObstacles: (_worldAreas.wasteland && _worldAreas.wasteland.obstacles) || [],
  destructibleDoors: (_worldAreas.wasteland && _worldAreas.wasteland.destructibleDoors) || [],
  environmentalHazards: (_worldAreas.wasteland && _worldAreas.wasteland.hazards) || [],
  wastelandChests: (_worldAreas.wasteland && _worldAreas.wasteland.chests) || [],
  wastelandZones: (_worldAreas.wasteland && _worldAreas.wasteland.zones) || [],

  horizonObstacles: (_worldAreas.horizon && _worldAreas.horizon.obstacles) || [],
  horizonChests: (_worldAreas.horizon && _worldAreas.horizon.chests) || [],
  horizonZones: (_worldAreas.horizon && _worldAreas.horizon.zones) || [],

  // Data-driven environmental hazard behaviors
  HAZARD_TYPES: {
    sludge: { speedMult: 0.55, damageChance: 0.04, damage: 1, knockDir: 'down' }
  },

  registerHazardType(typeId, def) {
    if (!typeId || !def) return null;
    this.HAZARD_TYPES[typeId] = Object.assign({ speedMult: 1.0, damageChance: 0, damage: 0, knockDir: 'down' }, def);
    return this.HAZARD_TYPES[typeId];
  },

  registerArea(dimId, areaConfig = {}, renderFn = null) {
    if (!dimId) return null;
    const width = areaConfig.width || 2400;
    const height = areaConfig.height || 1600;
    const defaultSpawn = areaConfig.defaultSpawn || { x: Math.round(width / 2), y: Math.round(height / 2) };

    const normalized = {
      id: dimId,
      name: areaConfig.name || String(dimId).toUpperCase(),
      width,
      height,
      defaultSpawn,
      requiresTapes: areaConfig.requiresTapes || 0,
      combatEnabled: !!areaConfig.combatEnabled,
      backdropColor: areaConfig.backdropColor || '#1e293b',
      weatherType: areaConfig.weatherType || 'dust',
      initialAmbientEnemies: areaConfig.initialAmbientEnemies || 0,
      maxAmbientEnemies: areaConfig.maxAmbientEnemies || 0,
      safeZones: Array.isArray(areaConfig.safeZones) ? areaConfig.safeZones : [],
      obstacles: Array.isArray(areaConfig.obstacles) ? areaConfig.obstacles : [],
      doorways: Array.isArray(areaConfig.doorways) ? areaConfig.doorways : [],
      destructibleDoors: Array.isArray(areaConfig.destructibleDoors) ? areaConfig.destructibleDoors : [],
      hazards: Array.isArray(areaConfig.hazards) ? areaConfig.hazards : [],
      chests: Array.isArray(areaConfig.chests) ? areaConfig.chests : [],
      zones: Array.isArray(areaConfig.zones) ? areaConfig.zones : []
    };

    this.areas[dimId] = normalized;
    if (window.WorldAreas) window.WorldAreas[dimId] = normalized;

    if (window.State && State.DIMENSIONS) {
      State.DIMENSIONS[dimId] = {
        name: normalized.name,
        width: normalized.width,
        height: normalized.height,
        defaultSpawn: normalized.defaultSpawn,
        requiresTapes: normalized.requiresTapes
      };
    }

    if (window.Entities && Entities.friendlyNpcs && !Array.isArray(Entities.friendlyNpcs[dimId])) {
      Entities.friendlyNpcs[dimId] = [];
    }

    if (typeof renderFn === 'function') {
      window.DIMENSION_RENDERERS = window.DIMENSION_RENDERERS || {};
      window.DIMENSION_RENDERERS[dimId] = renderFn;
    }

    return normalized;
  },

  getArea(dim) {
    const key = dim || (window.State && State.currentDimension) || 'underground';
    return this.areas[key] || this.areas.underground || null;
  },

  isCombatDimension(dim) {
    const area = this.getArea(dim);
    return !!(area && area.combatEnabled);
  },

  getCombatAreaIds() {
    return Object.keys(this.areas).filter(k => this.areas[k] && this.areas[k].combatEnabled);
  },

  isPointInSafeZone(x, y, dim) {
    const area = this.getArea(dim);
    if (!area || !Array.isArray(area.safeZones) || area.safeZones.length === 0) return false;
    for (let i = 0; i < area.safeZones.length; i++) {
      const sz = area.safeZones[i];
      if (sz.shape === 'circle') {
        if (Math.hypot(x - sz.x, y - sz.y) < sz.r) return true;
      } else if (sz.shape === 'rect') {
        if (x >= sz.x && x <= sz.x + sz.width && y >= sz.y && y <= sz.y + sz.height) return true;
      }
    }
    return false;
  },

  openNpcDialog(name, role, icon, text) {
    if (window.State && typeof State.closeModals === 'function') State.closeModals();
    const m = document.getElementById('npcModal');
    if (!m) return;
    const nEl = document.getElementById('npcName');
    const rEl = document.getElementById('npcRole');
    const iEl = document.getElementById('npcAvatarIcon');
    const tEl = document.getElementById('npcDialogueText');
    if (nEl) nEl.innerText = name || 'TERMINAL';
    if (rEl) rEl.innerText = role || 'DISPATCH';
    if (iEl) iEl.innerText = icon || '👤';
    if (tEl) tEl.innerText = text || '';
    m.classList.remove('hidden');
  },

  getActiveObstacles(dim) {
    const area = this.getArea(dim);
    return (area && Array.isArray(area.obstacles)) ? area.obstacles : [];
  },

  getActiveDoorways(dim) {
    const area = this.getArea(dim);
    return (area && Array.isArray(area.doorways)) ? area.doorways : [];
  },

  getActiveDestructibleDoors(dim, onlyIntact = false) {
    const area = this.getArea(dim);
    const doors = (area && Array.isArray(area.destructibleDoors)) ? area.destructibleDoors : [];
    return onlyIntact ? doors.filter(d => !d.shattered) : doors;
  },

  getActiveHazards(dim) {
    const area = this.getArea(dim);
    return (area && Array.isArray(area.hazards)) ? area.hazards : [];
  },

  getActiveChests(dim) {
    const area = this.getArea(dim);
    return (area && Array.isArray(area.chests)) ? area.chests : [];
  },

  getAllChests() {
    const out = [];
    Object.keys(this.areas).forEach(k => {
      const a = this.areas[k];
      if (a && Array.isArray(a.chests)) {
        for (let i = 0; i < a.chests.length; i++) out.push(a.chests[i]);
      }
    });
    return out;
  },

  getActiveZones(dim) {
    const activeDim = dim || (window.State && State.currentDimension) || 'underground';
    const area = this.getArea(activeDim);
    const zones = (area && Array.isArray(area.zones)) ? [...area.zones] : [];

    if (window.State && Array.isArray(State.loreTapes)) {
      State.loreTapes.forEach(t => {
        if (t.dim === activeDim) {
          zones.push({
            id: t.id,
            x: t.x - 25,
            y: t.y - 25,
            width: 50,
            height: 50,
            label: `LISTEN TO ${t.title}`,
            action: () => State.inspectLoreTape(t)
          });
        }
      });
    }

    return zones;
  }
};

window.Dimensions = Dimensions;
