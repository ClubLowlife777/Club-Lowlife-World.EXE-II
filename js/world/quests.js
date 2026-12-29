/**
 * CLUB LOWLIFE // 60-QUESTLINE DYNAMIC WORLD SEQUENCE ENGINE
 * File: js/world/quests.js
 * Mechanics: 60 NPC Questlines across Underground, Retrocade, Wasteland & End Nirvana.
 *            - Quest-gated Secret Items (do not spawn until quest is accepted)
 *            - Quest-gated Special Foes (do not spawn until quest is accepted; World Bosses untouched)
 *            - Studio DAW, DJ Deck, Rhythm Floor, Arcade & Exploration Questlines
 */

const QuestSystem = {
  activeSecretItems: [],
  trackedQuestId: null,
  activeDimFilter: 'all',

  // =========================================================================
  // 60 QUESTLINES CATALOG (20 Quest-Gated Enemies, 20 Secret Items, 20 World/Studio)
  // =========================================================================
  QUEST_CATALOG: (typeof window !== 'undefined' && Array.isArray(window.QuestsCatalog)) ? window.QuestsCatalog : [],

  registerQuest(questDef) {
    if (!questDef || !questDef.id) return null;
    if (!this.getQuestById(questDef.id)) {
      this.QUEST_CATALOG.push(questDef);
    }
    return questDef;
  },

  registerQuests(list) {
    if (!Array.isArray(list)) return 0;
    let added = 0;
    for (let i = 0; i < list.length; i++) {
      if (this.registerQuest(list[i])) added++;
    }
    return added;
  },

  ensureStore() {
    if (!window.State || !State.userProfile) return { active: {}, completed: [] };
    if (!State.userProfile.quests || typeof State.userProfile.quests !== 'object') {
      State.userProfile.quests = { active: {}, completed: [] };
    }
    if (!State.userProfile.quests.active || typeof State.userProfile.quests.active !== 'object') {
      State.userProfile.quests.active = {};
    }
    if (!Array.isArray(State.userProfile.quests.completed)) {
      State.userProfile.quests.completed = [];
    }
    return State.userProfile.quests;
  },

  getQuestById(qId) {
    return this.QUEST_CATALOG.find(q => q.id === qId) || null;
  },

  getStatus(qId) {
    const store = this.ensureStore();
    if (store.completed.includes(qId)) return 'completed';
    if (store.active[qId]) {
      const q = this.getQuestById(qId);
      const prog = store.active[qId].progress || 0;
      if (q && prog >= q.target) return 'ready';
      return 'active';
    }
    return 'available';
  },

  getQuestsForNpc(npcId) {
    return this.QUEST_CATALOG.filter(q => q.npcId === npcId);
  },

  getNpcBadge(npcId) {
    const list = this.getQuestsForNpc(npcId);
    let hasAvailable = false;
    for (let i = 0; i < list.length; i++) {
      const st = this.getStatus(list[i].id);
      if (st === 'ready') return '?';
      if (st === 'available') hasAvailable = true;
    }
    return hasAvailable ? '!' : null;
  },

  acceptQuest(qId) {
    const q = this.getQuestById(qId);
    if (!q) return false;
    const store = this.ensureStore();
    if (store.completed.includes(qId) || store.active[qId]) return false;

    store.active[qId] = { progress: 0, acceptedAt: Date.now() };
    this.trackedQuestId = qId;
    this.syncWorldEntities();
    this.updateTrackerPill();

    if (window.State) {
      State.save();
      if (q.type === 'spawn_enemy' && q.enemyTemplate) {
        State.showToast(`QUEST ACCEPTED: ${q.title} — ${q.enemyTemplate.name} SPAWNED IN ${q.enemyTemplate.dim.toUpperCase()}! ⚔️`);
      } else if (q.type === 'collect_secret' && q.secretItem) {
        State.showToast(`QUEST ACCEPTED: ${q.title} — ${q.secretItem.name} MATERIALIZED IN ${q.secretItem.dim.toUpperCase()}! ✨`);
      } else {
        State.showToast(`QUEST ACCEPTED: ${q.title}! 📜`);
      }
    }
    return true;
  },

  claimQuest(qId) {
    const q = this.getQuestById(qId);
    if (!q || this.getStatus(qId) !== 'ready') return false;
    const store = this.ensureStore();
    delete store.active[qId];
    store.completed.push(qId);
    if (this.trackedQuestId === qId) {
      const remaining = Object.keys(store.active);
      this.trackedQuestId = remaining.length > 0 ? remaining[0] : null;
    }
    this.syncWorldEntities();
    this.updateTrackerPill();

    if (window.State) {
      if (q.rewardTokens > 0) State.addTokens(q.rewardTokens);
      if (q.rewardTapes > 0 && typeof State.addRareTape === 'function') {
        for (let i = 0; i < q.rewardTapes; i++) State.addRareTape();
      }
      if (q.rewardXp > 0 && typeof State.addXp === 'function') {
        State.addXp(q.rewardXp, `QUEST: ${q.title}`);
      }
      if (q.rewardVials > 0 && State.userProfile) {
        State.userProfile.amberVials = (State.userProfile.amberVials || 0) + q.rewardVials;
      }
      if (q.rewardSkin && typeof State.unlockSkin === 'function') {
        State.unlockSkin(q.rewardSkin);
      }
      if (q.rewardRelic && typeof State.unlockRelic === 'function') {
        State.unlockRelic(q.rewardRelic);
      }
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
      State.showToast(`QUEST COMPLETE: ${q.title} (+${q.rewardXp} XP, +${q.rewardTokens}🪙, +${q.rewardTapes}📼)! 🏆`);
      State.save();
    }
    return true;
  },

  setTrackedQuest(qId) {
    this.trackedQuestId = qId;
    this.updateTrackerPill();
    const q = this.getQuestById(qId);
    if (q && window.State) State.showToast(`GPS TRACKING: ${q.title} 🎯`);
  },

  claimAllReady() {
    const store = this.ensureStore();
    const readyIds = Object.keys(store.active).filter(id => this.getStatus(id) === 'ready');
    if (!readyIds.length) return 0;
    readyIds.forEach(id => this.claimQuest(id));
    return readyIds.length;
  },

  warpToQuest(qId) {
    const q = this.getQuestById(qId);
    if (!q || !window.State) return;
    const targetDim = (this.getStatus(qId) === 'active' && q.type === 'spawn_enemy' && q.enemyTemplate)
      ? q.enemyTemplate.dim
      : ((this.getStatus(qId) === 'active' && q.type === 'collect_secret' && q.secretItem) ? q.secretItem.dim : q.dim);
    if (targetDim === 'horizon') {
      const tapes = (State.userProfile && State.userProfile.collectedRareTapes) || 0;
      const req = State.RARE_TAPES_THRESHOLD || 100;
      if (tapes < req) {
        State.showToast(`THE END NIRVANA REQUIRES ${req} CASSETTES (${tapes}/${req}📼)!`);
        return;
      }
    }
    const spawns = {
      underground: [350, 750],
      retrocade: [1200, 750],
      wasteland: [2280, 2920],
      horizon: [2700, 3680]
    };
    const [sx, sy] = spawns[targetDim] || [350, 750];
    State.closeModals();
    State.switchDimension(targetDim, sx, sy);
    this.setTrackedQuest(qId);
  },

  getTrackedTarget() {
    const store = this.ensureStore();
    const activeIds = Object.keys(store.active);
    if (!activeIds.length) return null;
    if (!this.trackedQuestId || !store.active[this.trackedQuestId]) {
      this.trackedQuestId = activeIds[0];
    }
    const q = this.getQuestById(this.trackedQuestId);
    if (!q) return null;
    const st = this.getStatus(q.id);
    const curDim = window.State ? State.currentDimension : 'underground';

    // If ready to turn in, point to quest-giver NPC
    if (st === 'ready') {
      const npcList = (window.Entities && Entities.friendlyNpcs && Entities.friendlyNpcs[q.dim]) || [];
      const npc = npcList.find(n => n.id === q.npcId);
      if (npc) {
        return { quest: q, label: `CLAIM @ ${npc.name}`, dim: q.dim, x: npc.x + 13, y: npc.y + 19, isReady: true, crossDim: q.dim !== curDim };
      }
    }

    if (q.type === 'collect_secret' && q.secretItem) {
      return { quest: q, label: q.secretItem.name, dim: q.secretItem.dim, x: q.secretItem.x, y: q.secretItem.y, isReady: false, crossDim: q.secretItem.dim !== curDim };
    }

    if (q.type === 'spawn_enemy' && q.enemyTemplate) {
      const aliveFoe = (window.Entities && Entities.hostileNpcs)
        ? Entities.hostileNpcs.find(n => n.alive && n.questId === q.id)
        : null;
      const fx = aliveFoe ? (aliveFoe.x + aliveFoe.width / 2) : q.enemyTemplate.x;
      const fy = aliveFoe ? (aliveFoe.y + aliveFoe.height / 2) : q.enemyTemplate.y;
      return { quest: q, label: q.enemyTemplate.name, dim: q.enemyTemplate.dim, x: fx, y: fy, isReady: false, crossDim: q.enemyTemplate.dim !== curDim };
    }

    return { quest: q, label: q.title, dim: q.dim, x: null, y: null, isReady: st === 'ready', crossDim: q.dim !== curDim };
  },

  updateTrackerPill() {
    const pill = document.getElementById('questTrackerPill');
    if (!pill) return;
    const tgt = this.getTrackedTarget();
    if (!tgt) {
      pill.classList.add('hidden');
      return;
    }
    const store = this.ensureStore();
    const prog = store.active[tgt.quest.id] ? (store.active[tgt.quest.id].progress || 0) : 0;
    pill.classList.remove('hidden');
    if (tgt.isReady) {
      pill.className = 'pointer-events-auto absolute top-[118px] sm:top-[84px] left-2.5 z-20 px-2.5 py-1 rounded-full bg-amber-500 text-black border border-white font-cyber font-bold text-[9.5px] shadow-[0_0_14px_rgba(250,204,21,0.65)] animate-pulse cursor-pointer max-w-[230px] truncate';
      pill.innerText = `🏆 CLAIM: ${tgt.quest.title}`;
      pill.onclick = () => { this.claimQuest(tgt.quest.id); };
    } else {
      const dimTag = tgt.crossDim ? ` [${tgt.dim.toUpperCase()}]` : '';
      pill.className = 'pointer-events-auto absolute top-[118px] sm:top-[84px] left-2.5 z-20 px-2.5 py-1 rounded-full bg-black/85 text-[#00f0ff] border border-[#00f0ff]/60 font-mono font-bold text-[9.5px] shadow-[0_0_10px_rgba(0,240,255,0.25)] cursor-pointer max-w-[240px] truncate';
      pill.innerText = `🎯 ${tgt.quest.title} (${prog}/${tgt.quest.target})${dimTag}`;
      pill.onclick = () => { this.openQuestLog('active'); };
    }
  },

  // Spawns ONLY quest-gated foes & secret items for active (incomplete) quests!
  syncWorldEntities() {
    const store = this.ensureStore();
    this.activeSecretItems = [];

    if (!window.Entities || !Array.isArray(Entities.hostileNpcs)) return;

    // Remove stale/completed quest enemies first
    for (let i = Entities.hostileNpcs.length - 1; i >= 0; i--) {
      const n = Entities.hostileNpcs[i];
      if (n && n.questId) {
        const st = this.getStatus(n.questId);
        if (st !== 'active') {
          Entities.hostileNpcs.splice(i, 1);
        }
      }
    }

    Object.keys(store.active).forEach(qId => {
      const q = this.getQuestById(qId);
      if (!q) return;
      const entry = store.active[qId];
      if (entry.progress >= q.target) return;

      if (q.type === 'collect_secret' && q.secretItem) {
        this.activeSecretItems.push({
          ...q.secretItem,
          questId: q.id,
          width: 34,
          height: 34
        });
      } else if (q.type === 'spawn_enemy' && q.enemyTemplate) {
        const tpl = q.enemyTemplate;
        const needed = Math.max(1, q.target - entry.progress);
        const existing = Entities.hostileNpcs.filter(n => n.alive && n.questId === q.id).length;
        for (let k = existing; k < needed; k++) {
          const offsetX = k === 0 ? 0 : (k % 2 === 0 ? -55 : 55);
          const offsetY = k === 0 ? 0 : 45;
          Entities.hostileNpcs.push({
            id: `${tpl.id}_${k}`,
            questId: q.id,
            dim: tpl.dim,
            x: tpl.x + offsetX,
            y: tpl.y + offsetY,
            width: tpl.tier === 'mid' ? 30 : 26,
            height: tpl.tier === 'mid' ? 42 : 38,
            name: tpl.name,
            tier: tpl.tier || 'mid',
            hp: tpl.hp,
            maxHp: tpl.hp,
            speed: tpl.speed || 3.3,
            coat: tpl.coat || '#0284c7',
            visor: tpl.visor || '#00f0ff',
            pants: tpl.pants || '#0f172a',
            alive: true,
            state: 'peaceful',
            aggroTimer: 0,
            attackCooldown: 0,
            specialCooldown: 90,
            hitFlash: 0,
            knockbackVx: 0,
            knockbackVy: 0
          });
        }
      }
    });
  },

  collectSecretItem(item) {
    if (!item || !item.questId) return false;
    const store = this.ensureStore();
    const q = this.getQuestById(item.questId);
    if (!q || !store.active[q.id]) return false;

    store.active[q.id].progress = q.target;
    this.syncWorldEntities();
    if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') AudioEngine.playSfx('win');
    if (window.State) {
      State.showToast(`FOUND ${item.name}! RETURN TO NPC OR CLAIM IN QUEST LOG! ✨`);
      State.save();
    }
    this.updateTrackerPill();
    return true;
  },

  recordEvent(eventKey, payload = {}) {
    const store = this.ensureStore();
    let changed = false;

    const matchesEvent = (q, key, data) => {
      if (q.type === 'spawn_enemy' && key === 'quest_enemy_kill') {
        return data && data.questId === q.id;
      }
      if (q.type !== 'activity') return false;
      if (q.eventKey === key) {
        if (typeof q.minScore === 'number' && (!data || (data.score || 0) < q.minScore)) return false;
        if (typeof q.minCombo === 'number' && (!data || (data.maxCombo || 0) < q.minCombo)) return false;
        return true;
      }
      if (key === 'rhythm_score' && data) {
        if (q.eventKey === 'rhythm_1000' && data.score >= 1000) return true;
        if (q.eventKey === 'rhythm_2000' && data.score >= 2000) return true;
        if (q.eventKey === 'rhythm_combo_15' && data.maxCombo >= 15) return true;
      }
      if (key === 'galaga_score' && data) {
        if (q.eventKey === 'galaga_score_1200' && data.score >= 1200) return true;
        if (q.eventKey === 'galaga_score_2500' && data.score >= 2500) return true;
      }
      return false;
    };

    Object.keys(store.active).forEach(qId => {
      const q = this.getQuestById(qId);
      if (!q) return;
      const entry = store.active[qId];
      if (entry.progress >= q.target) return;

      if (matchesEvent(q, eventKey, payload)) {
        entry.progress = Math.min(q.target, (entry.progress || 0) + 1);
        changed = true;
        if (entry.progress >= q.target && window.State) {
          State.showToast(`QUEST READY TO CLAIM: ${q.title}! 📜✨`);
        }
      }
    });

    if (changed) {
      this.syncWorldEntities();
      this.updateTrackerPill();
      if (window.State) State.save();
    }
  },

  // =========================================================================
  // NPC DIALOGUE QUESTS & FULL 60-QUEST LOG UI
  // =========================================================================
  renderNpcQuestsHtml(npcId) {
    const list = this.getQuestsForNpc(npcId);
    if (!list.length) return '';

    const cards = list.map(q => {
      const st = this.getStatus(q.id);
      const store = this.ensureStore();
      const prog = store.active[q.id] ? (store.active[q.id].progress || 0) : 0;

      if (st === 'completed') {
        return `<div class="p-1.5 rounded border border-emerald-500/30 bg-emerald-950/20 flex items-center justify-between text-[10px]"><span class="text-emerald-300 font-cyber font-bold">✓ ${q.title}</span><span class="text-emerald-400 font-mono text-[9px]">DONE</span></div>`;
      }
      if (st === 'ready') {
        return `
          <div class="p-2 rounded border border-amber-400 bg-amber-950/35 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="font-cyber font-bold text-amber-300 text-[11px]">? ${q.title}</span>
              <button onclick="QuestSystem.claimQuest('${q.id}');document.getElementById('npcQuestContainer').innerHTML=QuestSystem.renderNpcQuestsHtml('${npcId}');" class="px-2.5 py-1 rounded bg-amber-400 text-black font-cyber font-bold text-[10px] animate-pulse">CLAIM REWARD</button>
            </div>
            <div class="text-[9.5px] text-amber-200">+${q.rewardXp} XP • +${q.rewardTokens}🪙 • +${q.rewardTapes}📼</div>
          </div>`;
      }
      if (st === 'active') {
        return `
          <div class="p-2 rounded border border-[#00f0ff]/50 bg-cyan-950/20 space-y-1">
            <div class="flex items-center justify-between">
              <span class="font-cyber font-bold text-[#00f0ff] text-[10.5px]">⏳ ${q.title}</span>
              <span class="font-mono text-[10px] text-cyan-300 font-bold">${prog}/${q.target}</span>
            </div>
            <div class="text-[9.5px] text-neutral-300">${q.desc}</div>
            ${q.hint ? `<div class="text-[8.5px] text-cyan-400 font-mono">TIP: ${q.hint}</div>` : ''}
          </div>`;
      }
      return `
        <div class="p-2 rounded border border-purple-500/40 bg-neutral-900/90 space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="font-cyber font-bold text-white text-[10.5px]">! ${q.title}</span>
            <button onclick="QuestSystem.acceptQuest('${q.id}');document.getElementById('npcQuestContainer').innerHTML=QuestSystem.renderNpcQuestsHtml('${npcId}');" class="px-2.5 py-1 rounded bg-purple-600 text-white font-cyber font-bold text-[9.5px] active:scale-95">ACCEPT</button>
          </div>
          <div class="text-[9.5px] text-neutral-300">${q.desc}</div>
          <div class="text-[8.5px] text-amber-300 font-mono">REWARD: +${q.rewardXp} XP • +${q.rewardTokens}🪙 • +${q.rewardTapes}📼</div>
        </div>`;
    }).join('');

    return `
      <div class="mt-2 pt-2 border-t border-neutral-800 space-y-1.5 text-left">
        <div class="text-[9px] font-cyber font-bold text-purple-300 uppercase tracking-wider">📜 NPC QUESTLINES (${list.length})</div>
        <div class="space-y-1.5 max-h-[34vh] overflow-y-auto pr-1">${cards}</div>
      </div>`;
  },

  openQuestLog(filter = 'active') {
    if (window.State && typeof State.closeModals === 'function') State.closeModals();
    const m = document.getElementById('questModal');
    if (m) m.classList.remove('hidden');
    this.renderQuestLog(filter);
  },

  setDimFilter(dim, curTab = 'available') {
    this.activeDimFilter = dim || 'all';
    this.renderQuestLog(curTab);
  },

  renderQuestLog(filter = 'active') {
    const body = document.getElementById('questLogBody');
    const countEl = document.getElementById('questLogSummary');
    const claimAllBtn = document.getElementById('questClaimAllBtn');
    const dimBar = document.getElementById('questDimFilterBar');
    if (!body) return;
    const store = this.ensureStore();
    const total = this.QUEST_CATALOG.length;
    const done = store.completed.length;
    const activeCount = Object.keys(store.active).length;
    const readyCount = Object.keys(store.active).filter(id => this.getStatus(id) === 'ready').length;

    if (countEl) countEl.innerText = `${done}/${total} COMPLETED • ${activeCount} ACTIVE`;
    if (claimAllBtn) {
      claimAllBtn.classList.toggle('hidden', readyCount === 0);
      claimAllBtn.innerText = `📦 CLAIM ALL (${readyCount})`;
    }

    ['active', 'available', 'completed'].forEach(f => {
      const btn = document.getElementById(`qTab_${f}`);
      if (btn) {
        btn.className = f === filter
          ? 'flex-1 py-1.5 rounded font-cyber font-bold text-[10px] bg-[#00f0ff] text-black'
          : 'flex-1 py-1.5 rounded font-cyber font-bold text-[10px] bg-neutral-900 text-neutral-300';
      }
    });

    if (dimBar) {
      const dims = [
        { k: 'all', l: 'ALL' },
        { k: 'underground', l: 'UNDERGROUND' },
        { k: 'retrocade', l: 'RETROCADE' },
        { k: 'wasteland', l: 'WASTELAND' },
        { k: 'horizon', l: 'NIRVANA' }
      ];
      dimBar.innerHTML = dims.map(d => `<button onclick="QuestSystem.setDimFilter('${d.k}', '${filter}')" class="px-2 py-0.5 rounded font-mono text-[8.5px] font-bold ${this.activeDimFilter === d.k ? 'bg-purple-500 text-white' : 'bg-neutral-900 text-neutral-400 border border-neutral-800'}">${d.l}</button>`).join('');
    }

    const filtered = this.QUEST_CATALOG.filter(q => {
      if (this.activeDimFilter !== 'all' && q.dim !== this.activeDimFilter) return false;
      const st = this.getStatus(q.id);
      if (filter === 'active') return st === 'active' || st === 'ready';
      if (filter === 'available') return st === 'available';
      return st === 'completed';
    });

    if (!filtered.length) {
      body.innerHTML = `<div class="p-4 text-center text-neutral-400 font-mono text-xs">No quests match this filter yet. Talk to NPCs marked with <b class="text-[#00f0ff]">!</b> across all 4 dimensions!</div>`;
      return;
    }

    body.innerHTML = filtered.map(q => {
      const st = this.getStatus(q.id);
      const prog = store.active[q.id] ? (store.active[q.id].progress || 0) : 0;
      const isTracked = this.trackedQuestId === q.id;
      const dimBadge = q.dim === 'horizon' ? 'NIRVANA' : q.dim.toUpperCase();
      let btnHtml = '';
      if (st === 'ready') {
        btnHtml = `
          <div class="flex gap-1 shrink-0">
            <button onclick="QuestSystem.claimQuest('${q.id}');QuestSystem.renderQuestLog('${filter}');"
              class="px-2.5 py-1 rounded bg-amber-400 text-black font-cyber font-bold text-[9.5px] animate-pulse">
              CLAIM!
            </button>
          </div>`;
      } else if (st === 'active') {
        const trackCls = isTracked ? 'bg-lime-400 text-black' : 'bg-neutral-800 text-lime-300';
        btnHtml = `
          <div class="flex items-center gap-1 shrink-0">
            <button onclick="QuestSystem.setTrackedQuest('${q.id}');QuestSystem.renderQuestLog('${filter}');"
              class="px-1.5 py-1 rounded font-cyber font-bold text-[8.5px] ${trackCls}">
              ${isTracked ? 'GPS ON' : '🎯'}
            </button>
            <button onclick="QuestSystem.warpToQuest('${q.id}')"
              class="px-1.5 py-1 rounded bg-purple-600/80 text-white font-cyber font-bold text-[8.5px]">
              🚐 GO
            </button>
            <span class="px-1.5 py-1 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300 font-mono text-[9px]">
              ${prog}/${q.target}
            </span>
          </div>`;
      } else if (st === 'available') {
        btnHtml = `
          <div class="flex items-center gap-1 shrink-0">
            <button onclick="QuestSystem.warpToQuest('${q.id}')"
              class="px-1.5 py-1 rounded bg-neutral-800 text-purple-300 font-cyber font-bold text-[8.5px]">
              🚐
            </button>
            <button onclick="QuestSystem.acceptQuest('${q.id}');QuestSystem.renderQuestLog('${filter}');"
              class="px-2 py-1 rounded bg-purple-600 text-white font-cyber font-bold text-[9.5px]">
              ACCEPT
            </button>
          </div>`;
      } else {
        btnHtml = `<span class="text-emerald-400 font-cyber font-bold text-[9.5px] shrink-0">DONE ✓</span>`;
      }

      return `
        <div class="p-2 rounded-lg border ${st === 'ready' ? 'border-amber-400 bg-amber-950/25' : (isTracked ? 'border-lime-400/70 bg-lime-950/15' : 'border-neutral-800 bg-neutral-900/75')} flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[8px] px-1 py-0.2 rounded bg-black border border-neutral-700 text-purple-300 font-mono">${dimBadge}</span>
              <span class="font-cyber font-bold text-white text-[10.5px]">${q.title}</span>
            </div>
            <div class="text-[9.5px] text-neutral-400 mt-0.5">${q.desc}</div>
            <div class="text-[8.5px] text-amber-300 font-mono mt-0.5">+${q.rewardXp} XP • +${q.rewardTokens}🪙 • +${q.rewardTapes}📼</div>
          </div>
          ${btnHtml}
        </div>`;
    }).join('');
  }
};

window.QuestSystem = QuestSystem;
