/**
 * CLUB LOWLIFE // MODAL, GUIDE, FAST-TRAVEL, DISCOGRAPHY & LEADERBOARD UI
 * File: js/ui/modals.js
 * Extracted from inline <script> in index.html.
 */

let activeLeaderboardCategory = 'voidInvaders';

function openGuideModal(tab = 'links') {
  if (window.State && typeof State.closeModals === 'function') State.closeModals();
  const m = document.getElementById('guideModal');
  if (!m) return;
  m.classList.remove('hidden');
  setGuideTab(tab);
}

function openFastTravelModal() {
  openGuideModal('warp');
}

function setGuideTab(tab) {
  const tabs = ['links', 'guide', 'warp', 'idpass'];
  const panelIds = {
    links: 'guidePanelLinks',
    guide: 'guidePanelGuide',
    warp: 'guidePanelWarp',
    idpass: 'guidePanelIdpass'
  };
  const btnIds = {
    links: 'guideTabBtnLinks',
    guide: 'guideTabBtnGuide',
    warp: 'guideTabBtnWarp',
    idpass: 'guideTabBtnIdpass'
  };

  tabs.forEach(t => {
    const p = document.getElementById(panelIds[t]);
    const b = document.getElementById(btnIds[t]);
    if (p) p.classList.toggle('hidden', t !== tab);
    if (b) {
      b.className = (t === tab)
        ? 'py-1.5 px-2 rounded font-cyber font-bold text-[9px] sm:text-[10px] bg-[#00f0ff] text-black shadow-[0_0_10px_rgba(0,240,255,0.4)] transition'
        : 'py-1.5 px-2 rounded font-cyber font-bold text-[9px] sm:text-[10px] bg-neutral-900 text-neutral-300 hover:bg-neutral-800 transition';
    }
  });

  if (tab === 'links') renderStreamingQuestsUI();
  if (tab === 'warp') {
    renderDailyBountiesUI();
    renderFastTravelNodesUI();
  }
  if (tab === 'idpass') {
    if (window.State && typeof State.renderPlayerIdCardCanvas === 'function') {
      State.renderPlayerIdCardCanvas();
    }
    renderLeaderboardsUI(activeLeaderboardCategory);
  }
}

function renderStudioMixerUI() {
  const grid = document.getElementById('discoStudioMixerGrid');
  if (!grid || !window.AudioEngine || !AudioEngine.studioMix) return;
  const m = AudioEngine.studioMix;
  const items = [
    { key: 'subBoost', label: '🔊 808 SUB BOOST', activeCol: 'border-[#00f0ff] bg-[#00f0ff]/20 text-white' },
    { key: 'chiptuneBoost', label: '🎹 6-CH SYNTH', activeCol: 'border-amber-400 bg-amber-500/20 text-white' },
    { key: 'clubDoorFilter', label: '🚪 HALLWAY LPF', activeCol: 'border-pink-400 bg-pink-500/20 text-white' },
    { key: 'spatialAuto', label: '🎧 SPATIAL CLUB', activeCol: 'border-emerald-400 bg-emerald-500/20 text-white' }
  ];
  grid.innerHTML = items.map(it => {
    const on = !!m[it.key];
    return `<button onclick="if(window.AudioEngine) AudioEngine.toggleStudioEffect('${it.key}'); renderStudioMixerUI();" class="p-1.5 rounded border text-[9px] font-cyber font-bold active:scale-95 transition ${on ? it.activeCol : 'border-neutral-700 bg-neutral-900 text-neutral-400'}">${it.label}: ${on ? 'ON' : 'OFF'}</button>`;
  }).join('');
}

function renderStreamingQuestsUI() {
  if (!window.State || !Array.isArray(State.STREAMING_QUESTS)) return;
  const completed = (State.userProfile && State.userProfile.completedStreamingQuests) || [];
  const html = State.STREAMING_QUESTS.map(q => {
    const isDone = completed.includes(q.id);
    return `
      <div class="p-2 rounded border flex items-center justify-between gap-2 ${isDone ? 'border-emerald-500/50 bg-emerald-950/20' : 'border-neutral-800 bg-neutral-900/70'}">
        <div class="flex items-center gap-2">
          <span class="text-base">${q.icon}</span>
          <div>
            <div class="font-cyber font-bold text-white text-[10px] sm:text-xs">${q.title}</div>
            <div class="text-[9px] text-neutral-400">${q.desc}</div>
            <div class="text-[9px] text-[#00f0ff] font-bold mt-0.5">${q.rewardText}</div>
          </div>
        </div>
        <button onclick="if(window.State) State.claimStreamingQuest('${q.id}')" class="px-2.5 py-1.5 rounded font-cyber font-bold text-[9px] sm:text-[10px] shrink-0 active:scale-95 transition ${isDone ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300' : 'bg-[#00f0ff] text-black shadow-[0_0_10px_rgba(0,240,255,0.3)]'}">
          ${isDone ? 'CLAIMED ✓ (OPEN)' : 'STREAM & CLAIM ↗'}
        </button>
      </div>
    `;
  }).join('');

  const c1 = document.getElementById('guideStreamingQuestsContainer');
  const c2 = document.getElementById('discoStreamingQuestsContainer');
  if (c1) c1.innerHTML = html;
  if (c2) c2.innerHTML = html;
}

function renderDailyBountiesUI() {
  if (!window.State) return;
  State.checkDailyReset();
  const loginBtn = document.getElementById('dailyLoginClaimBtn');
  if (loginBtn) {
    const claimed = !!(State.userProfile && State.userProfile.dailyLoginClaimed);
    loginBtn.innerText = claimed ? 'CLAIMED TODAY ✓' : 'CLAIM +50🪙 DROP';
    loginBtn.className = claimed
      ? 'px-3 py-1.5 bg-emerald-950 border border-emerald-500/50 text-emerald-300 font-cyber font-bold text-[10px] rounded shrink-0'
      : 'px-3 py-1.5 bg-amber-500 text-black font-cyber font-bold text-xs rounded active:scale-95 transition shrink-0 shadow-[0_0_12px_rgba(245,158,11,0.4)]';
  }

  const container = document.getElementById('dailyBountiesContainer');
  if (!container || !Array.isArray(State.DAILY_BOUNTIES)) return;
  const progMap = (State.userProfile && State.userProfile.dailyProgress) || {};
  const claimedList = (State.userProfile && State.userProfile.dailyClaimed) || [];

  container.innerHTML = State.DAILY_BOUNTIES.map(b => {
    const cur = Math.min(b.target, progMap[b.actionKey] || 0);
    const pct = Math.floor((cur / b.target) * 100);
    const isClaimed = claimedList.includes(b.id);
    const isReady = cur >= b.target && !isClaimed;

    return `
      <div class="p-2 rounded border ${isClaimed ? 'border-emerald-500/40 bg-emerald-950/15' : 'border-neutral-800 bg-neutral-900/70'} flex items-center justify-between gap-2">
        <div class="flex-1">
          <div class="flex items-center justify-between">
            <span class="font-cyber font-bold text-white text-[10px] sm:text-xs">${b.icon} ${b.title}</span>
            <span class="text-[9px] text-amber-400 font-bold">+${b.xp} XP • +${b.tokens}🪙 • +${b.tapes}📼</span>
          </div>
          <div class="text-[9px] text-neutral-400 my-0.5">${b.desc}</div>
          <div class="w-full bg-black h-1.5 rounded-full overflow-hidden border border-neutral-800 mt-1">
            <div class="bg-gradient-to-r from-purple-500 to-[#00f0ff] h-full transition-all" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="shrink-0">
          ${isClaimed
            ? '<span class="px-2 py-1 text-[9px] font-cyber font-bold text-emerald-400">DONE ✓</span>'
            : (isReady
                ? `<button onclick="if(window.State) State.claimDailyBounty('${b.id}')" class="px-2.5 py-1 bg-[#00f0ff] text-black font-cyber font-bold text-[10px] rounded animate-pulse">CLAIM!</button>`
                : `<span class="px-2 py-1 text-[9px] font-mono text-neutral-400">${cur}/${b.target}</span>`)}
        </div>
      </div>
    `;
  }).join('');
}

function renderFastTravelNodesUI() {
  const container = document.getElementById('fastTravelNodesContainer');
  if (!container || !window.State || !Array.isArray(State.FAST_TRAVEL_NODES)) return;
  const tapes = (State.userProfile && State.userProfile.collectedRareTapes) || 0;

  container.innerHTML = State.FAST_TRAVEL_NODES.map(n => {
    const locked = n.requiresTapes && tapes < n.requiresTapes;
  const req = n.requiresTapes || (window.State ? State.RARE_TAPES_THRESHOLD : 100);
  return `
      <button onclick="if(window.State) State.fastTravelTo('${n.id}')" class="p-2 rounded border text-left transition flex items-center justify-between gap-2 ${locked ? 'border-neutral-800 bg-neutral-950 opacity-50' : 'border-neutral-700 bg-neutral-900/90 hover:border-[#00f0ff] active:scale-95'}">
        <div>
          <div class="font-cyber font-bold text-white text-[10px]">${n.icon} ${n.name}</div>
          <div class="text-[8.5px] text-neutral-400 leading-tight mt-0.5">${n.sub}</div>
        </div>
        <span class="px-2 py-0.5 rounded font-cyber font-bold text-[9px] shrink-0 ${locked ? 'bg-neutral-800 text-red-400' : 'bg-[#00f0ff] text-black'}">
          ${locked ? `${tapes}/${req}📼` : 'WARP 🌀'}
        </span>
      </button>
    `;
  }).join('');
}

function escapeHtmlStr(str) {
  return String(str || '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function renderLeaderboardsUI(category = 'voidInvaders') {
  activeLeaderboardCategory = category;
  ['voidInvaders', 'gridRunner', 'lowlifeLeap', 'rhythmFloor', 'bossBounties'].forEach(cat => {
    const btn = document.getElementById(`lbTab_${cat}`);
    if (btn) {
      btn.className = (cat === category)
        ? 'py-1 px-1.5 rounded font-cyber font-bold text-[9px] bg-amber-500 text-black'
        : 'py-1 px-1.5 rounded font-cyber font-bold text-[9px] bg-neutral-900 text-neutral-300 hover:bg-neutral-800';
    }
  });

  const container = document.getElementById('leaderboardListContainer');
  if (!container || !window.State || typeof State.getLeaderboardEntries !== 'function') return;
  const entries = State.getLeaderboardEntries(category);
  const unit = category === 'bossBounties' ? 'BOSSES VANQUISHED' : 'PTS';

  container.innerHTML = entries.map(e => `
    <div class="p-1.5 px-2.5 rounded border flex items-center justify-between ${e.isPlayer ? 'border-[#00f0ff] bg-[#00f0ff]/15 shadow-[0_0_10px_rgba(0,240,255,0.2)]' : 'border-neutral-800 bg-neutral-900/60'}">
      <div class="flex items-center gap-2">
        <span class="font-cyber font-bold text-xs ${e.rank === 1 ? 'text-yellow-400' : (e.rank === 2 ? 'text-neutral-300' : (e.rank === 3 ? 'text-amber-600' : 'text-neutral-500'))}">#${e.rank}</span>
        <span class="font-cyber font-bold text-[11px] ${e.isPlayer ? 'text-[#00f0ff]' : 'text-white'}">${escapeHtmlStr(e.handle)}</span>
        <span class="text-[8px] px-1 py-0.2 rounded bg-black/70 border border-neutral-700 text-neutral-300">[LVL ${e.level}] ${escapeHtmlStr(e.badge)}</span>
      </div>
      <span class="font-mono font-bold text-[11px] ${e.isPlayer ? 'text-[#00f0ff]' : 'text-amber-400'}">${e.score} ${unit}</span>
    </div>
  `).join('');
}

function openSkinLockerModal(filter = 'all') {
  if (window.State && typeof State.closeModals === 'function') State.closeModals();
  const sm = document.getElementById('skinLockerModal');
  if (sm) sm.classList.remove('hidden');
  setSkinTab(filter);
}

function setSkinTab(filter) {
  const btnAll = document.getElementById('tabFilterAll');
  const btnUnlocked = document.getElementById('tabFilterUnlocked');
  const btnStore = document.getElementById('tabFilterStore');

  if (btnAll) btnAll.className = filter === 'all' ? 'flex-1 py-1 rounded font-cyber font-bold text-[10px] bg-[#00f0ff] text-black transition' : 'flex-1 py-1 rounded font-cyber font-bold text-[10px] bg-neutral-900 text-neutral-300 hover:bg-neutral-800 transition';
  if (btnUnlocked) btnUnlocked.className = filter === 'unlocked' ? 'flex-1 py-1 rounded font-cyber font-bold text-[10px] bg-[#00f0ff] text-black transition' : 'flex-1 py-1 rounded font-cyber font-bold text-[10px] bg-neutral-900 text-neutral-300 hover:bg-neutral-800 transition';
  if (btnStore) btnStore.className = filter === 'store' ? 'flex-1 py-1 rounded font-cyber font-bold text-[10px] bg-amber-500 text-black transition' : 'flex-1 py-1 rounded font-cyber font-bold text-[10px] bg-neutral-900 text-amber-400 border border-amber-500/30 hover:bg-neutral-800 transition';

  if (window.State && typeof State.setWardrobeFilter === 'function') {
    State.setWardrobeFilter(filter);
    State.updateHud();
  }
}

function openUsernameModal() {
  const modal = document.getElementById('usernameModal');
  const input = document.getElementById('usernameInput');
  const cancelBtn = document.getElementById('usernameCancelBtn');
  if (!modal || !input) return;

  input.value = (window.State && State.userProfile && State.userProfile.handle) ? State.userProfile.handle : '';
  if (cancelBtn) cancelBtn.classList.remove('hidden');

  modal.classList.remove('hidden');
  input.focus();
}

function submitUsernameForm() {
  const input = document.getElementById('usernameInput');
  const error = document.getElementById('usernameError');
  if (!input || !error) return;
  const success = window.State && State.setHandle ? State.setHandle(input.value) : false;

  if (success) {
    error.classList.add('hidden');
    document.getElementById('usernameModal').classList.add('hidden');
    if (window.State && typeof State.renderPlayerIdCardCanvas === 'function') {
      State.renderPlayerIdCardCanvas();
    }
    if (typeof renderLeaderboardsUI === 'function') {
      renderLeaderboardsUI(activeLeaderboardCategory);
    }
    if (window.State && State.userProfile && !State.userProfile.hasSeenGuide) {
      State.userProfile.hasSeenGuide = true;
      State.save();
      setTimeout(() => openGuideModal('links'), 350);
    }
  } else {
    error.classList.remove('hidden');
  }
}

function openGearModal() {
  if (window.State && typeof State.closeModals === 'function') State.closeModals();
  const modal = document.getElementById('gearModal');
  if (!modal) return;
  if (window.State && typeof State.renderGearRack === 'function') {
    State.renderGearRack();
  }
  modal.classList.remove('hidden');
}

function openDiscographyModal(showModal = true) {
  if (showModal && window.State && typeof State.closeModals === 'function') State.closeModals();
  const container = document.getElementById('releaseListContainer');
  const modal = document.getElementById('discoModal');
  if (!container || !modal || !window.State || !Array.isArray(State.releases)) return;

  renderStudioMixerUI();
  renderStreamingQuestsUI();

  const colorMap = {
    emerald: "bg-[#1DB954] text-black font-bold",
    rose:    "bg-rose-600/30 border border-rose-500 text-rose-200",
    red:     "bg-red-600/30 border border-red-500 text-red-200",
    amber:   "bg-amber-600/30 border border-amber-500 text-amber-200",
    cyan:    "bg-cyan-500/20 border border-cyan-400 text-cyan-300",
    purple:  "bg-purple-600/30 border border-purple-500 text-purple-200"
  };

  const badgeMap = {
    pink:    "bg-pink-500/20 border-pink-500 text-pink-300",
    cyan:    "bg-cyan-500/20 border-cyan-500 text-cyan-300",
    amber:   "bg-amber-500/20 border-amber-500 text-amber-300",
    purple:  "bg-purple-500/20 border-purple-500 text-purple-300"
  };

  container.innerHTML = State.releases.map(item => {
    const isHighlight = item.highlight;
    const borderClass = isHighlight ? "border-[#00f0ff] bg-black/80 shadow-[0_0_15px_rgba(0,240,255,0.15)]" : "border-neutral-800 bg-neutral-900/60";
    const badgeClass = badgeMap[item.badgeColor] || badgeMap.cyan;

    const linkButtons = (item.links || []).map(btn => {
      const btnStyle = colorMap[btn.color] || colorMap.cyan;
      return `<a href="${btn.url}" target="_blank" rel="noopener noreferrer" 
                 class="px-2 py-1 rounded text-[9px] font-cyber tracking-wide text-center active:scale-95 transition ${btnStyle}">
                ${btn.platform}
              </a>`;
    }).join("");

    return `
      <div class="p-2.5 border rounded-lg ${borderClass} transition flex flex-col gap-1.5 font-mono">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1.5">
            <span class="text-[8px] uppercase tracking-wider font-semibold text-neutral-400 font-mono">${item.type}</span>
            <h3 class="text-xs font-bold font-cyber ${isHighlight ? 'text-[#00f0ff]' : 'text-white'}">${item.title}</h3>
          </div>
          <span class="text-[8px] font-mono uppercase px-1 py-0.2 border rounded ${badgeClass}">${item.status}</span>
        </div>
        ${item.description ? `<p class="text-[10px] text-neutral-400 leading-snug">${item.description}</p>` : ''}
        <div class="flex flex-wrap gap-1 pt-0.5">
          ${linkButtons}
          ${item.id === 'dancing'
            ? `<button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('dancing_master')" class="px-2 py-1 bg-neutral-800 text-[#00f0ff] font-cyber text-[9px] rounded active:scale-95 transition">▶ 8-BIT MASTER</button>
               <button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('dancing_nes')" class="px-2 py-1 bg-neutral-800 text-amber-400 font-cyber text-[9px] rounded active:scale-95 transition">▶ NES VERSION</button>
               <button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('dancing_synth')" class="px-2 py-1 bg-neutral-800 text-pink-400 font-cyber text-[9px] rounded active:scale-95 transition">▶ PURE SYNTH</button>`
            : `<button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('t777_master')" class="px-2 py-1 bg-neutral-800 text-[#00f0ff] font-cyber text-[9px] rounded active:scale-95 transition">▶ 777 (8-BIT)</button>
               <button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('t777_nes')" class="px-2 py-1 bg-neutral-800 text-amber-400 font-cyber text-[9px] rounded active:scale-95 transition">▶ 777 (NES)</button>
               <button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('martian_master')" class="px-2 py-1 bg-neutral-800 text-[#00f0ff] font-cyber text-[9px] rounded active:scale-95 transition">▶ MARTIAN (8-BIT)</button>
               <button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('martian_nes')" class="px-2 py-1 bg-neutral-800 text-amber-400 font-cyber text-[9px] rounded active:scale-95 transition">▶ MARTIAN (NES)</button>
               <button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('hold_master')" class="px-2 py-1 bg-neutral-800 text-purple-300 font-cyber text-[9px] rounded active:scale-95 transition">▶ HOLD (8-BIT)</button>
               <button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('hold_nes')" class="px-2 py-1 bg-neutral-800 text-purple-400 font-cyber text-[9px] rounded active:scale-95 transition">▶ HOLD (NES)</button>
               <button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('mobb_master')" class="px-2 py-1 bg-neutral-800 text-emerald-300 font-cyber text-[9px] rounded active:scale-95 transition">▶ MOBB (8-BIT)</button>
               <button onclick="if(window.AudioEngine) AudioEngine.setTrackBgm('mobb_nes')" class="px-2 py-1 bg-neutral-800 text-emerald-400 font-cyber text-[9px] rounded active:scale-95 transition">▶ MOBB (NES)</button>`}
        </div>
      </div>
    `;
  }).join("");

  if (showModal) modal.classList.remove('hidden');
}

window.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('usernameInput');
  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitUsernameForm();
    });
  }
  if (typeof openDiscographyModal === 'function') {
    const container = document.getElementById('releaseListContainer');
    if (container && window.State && Array.isArray(State.releases)) {
      openDiscographyModal(false);
    }
  }
});
