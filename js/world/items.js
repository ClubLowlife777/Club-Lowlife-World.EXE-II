/**
 * CLUB LOWLIFE // DECLARATIVE CHEST, LOOT & PICKUP REGISTRY
 * File: js/world/items.js
 * Expansion API: WorldItems.registerChestType(typeId, config)
 *                WorldItems.registerPickupType(typeId, config)
 */

const WorldItems = {
  CHEST_TYPES: {
    supply: {
      tokens: 35,
      tapes: 1,
      xp: 35,
      xpReason: 'SUPPLY CRATE',
      toast: () => 'SUPPLY CRATE: +35 TOKENS, +35 XP & +1 RARE CASSETTE! 📦'
    },
    biohazard: {
      tokens: 75,
      tapes: 2,
      vials: 1,
      fullHeal: true,
      xp: 50,
      xpReason: 'HAZMAT CACHE',
      toast: () => 'HAZMAT CACHE: +75 TOKENS, +50 XP, FULL HEAL & +1 AMBER VIAL! 🧪'
    },
    vault: {
      tokens: 150,
      tapes: 3,
      xp: 85,
      xpReason: 'VAULT BREACH',
      defaultSkin: 'drifter',
      toast: () => 'VAULT UNLOCKED: +150 TOKENS, +85 XP, +3 TAPES & EXCLUSIVE GEAR! 💎🎛️'
    },
    master_holding: {
      tokens: 300,
      tapes: 10,
      xp: 120,
      xpReason: 'MASTER VAULT BREACH',
      defaultRelic: 'relic_sub_woofer',
      defaultSkin: 'static_nightmare',
      toast: () => 'GOLDEN MASTER VAULT: +300 TOKENS, +120 XP, +10 TAPES & MYTHIC LOOT! 💿⚡'
    }
  },

  PICKUP_TYPES: {
    coin: {
      radius: 6,
      color: '#facc15',
      accentColor: '#fef08a',
      icon: '🪙',
      onCollect(item) {
        if (window.State) State.addTokens(item.value);
        if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('coin');
        if (window.State) State.showToast(`+${item.value} SOUND TOKENS! 🪙`);
      }
    },
    rare_tape: {
      radius: 9,
      color: '#ec4899',
      accentColor: '#f9a8d4',
      icon: '📼',
      onCollect() {
        if (window.State) {
          State.addRareTape();
          State.showToast(
            `RARE BATTLE CASSETTE ACQUIRED! (${State.userProfile.collectedRareTapes}/${State.RARE_TAPES_THRESHOLD}) 📼`
          );
        }
        if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
      }
    },
    amber_vial: {
      radius: 8,
      color: '#f59e0b',
      accentColor: '#fde68a',
      icon: '🧪',
      onCollect() {
        if (window.State) {
          State.userProfile.amberVials = (State.userProfile.amberVials || 0) + 1;
          State.save();
          State.showToast('AMBER DROPPER VIAL ACQUIRED! (+1 VIAL [Q]) 🧪');
        }
        if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
      }
    }
  },

  registerChestType(typeId, config) {
    if (!typeId || !config) return null;
    this.CHEST_TYPES[typeId] = config;
    return this.CHEST_TYPES[typeId];
  },

  registerPickupType(typeId, config) {
    if (!typeId || !config) return null;
    this.PICKUP_TYPES[typeId] = config;
    return this.PICKUP_TYPES[typeId];
  },

  openChest(chest, player) {
    if (!chest) return false;
    chest.opened = true;
    if (window.State && State.userProfile) {
      State.userProfile.chestsOpened = State.userProfile.chestsOpened || [];
      if (!State.userProfile.chestsOpened.includes(chest.id)) {
        State.userProfile.chestsOpened.push(chest.id);
      }
    }
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
    if (window.State && typeof State.triggerScreenShake === 'function') State.triggerScreenShake(6, 12);

    const def = this.CHEST_TYPES[chest.type];
    if (def && window.State) {
      if (typeof def.onOpen === 'function') {
        def.onOpen(chest, player);
      } else {
        if (def.tokens) State.addTokens(def.tokens);
        if (def.tapes) {
          for (let i = 0; i < def.tapes; i++) State.addRareTape();
        }
        if (def.vials) {
          State.userProfile.amberVials = (State.userProfile.amberVials || 0) + def.vials;
        }
        if (def.fullHeal && player) {
          player.hp = player.maxHp;
          if (window.Entities && typeof Entities.updatePlayerHealthUI === 'function') {
            Entities.updatePlayerHealthUI();
          }
        }
        const relicId = chest.relicReward || def.defaultRelic;
        if (relicId && typeof State.unlockRelic === 'function') {
          State.unlockRelic(relicId);
        }
        const skinId = chest.skinReward || def.defaultSkin;
        if (skinId && typeof State.unlockSkin === 'function') {
          State.unlockSkin(skinId);
        }
        if (def.xp && typeof State.addXp === 'function') {
          State.addXp(def.xp, def.xpReason || 'CHEST OPENED');
        }
        if (def.toast && typeof State.showToast === 'function') {
          State.showToast(typeof def.toast === 'function' ? def.toast(chest) : def.toast);
        }
      }
    }
    if (window.State && typeof State.save === 'function') State.save();
    return true;
  },

  collectPickup(item, player) {
    if (!item) return false;
    const def = this.PICKUP_TYPES[item.type];
    if (def && typeof def.onCollect === 'function') {
      def.onCollect(item, player);
      return true;
    }
    return false;
  }
};

window.WorldItems = WorldItems;
