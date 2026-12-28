/**
 * CLUB LOWLIFE // LOWLIFE STUDIO MOBILE DAW UI CONTROLLER
 * File: js/studio/lowlifeDaw.js
 * Workflow: FL / Lemon Studio Inspired Pattern Sequencer, Scale-Locked Piano Roll,
 *           Live MPC Pads w/ Hi-Hat Roll & Synth Keyboard, Song Arranger, & FX Mixer
 */

const LowlifeDaw = {
  isOpen: false,
  activeTab: 'rack', // 'rack' | 'piano' | 'pads' | 'song' | 'mixer'
  selectedChannel: 5, // Default melodic channel for Piano Roll & Keyboard (SUB 808)
  pianoOctave: 3,     // Starting octave (shows 2 octaves)
  pianoScaleLock: true,
  noteLength: 2,      // 1=1/16, 2=1/8, 4=1/4, 8=1/2
  isRecording: false,
  noteRepeatRate: 0,  // 0=OFF, 2=1/8, 4=1/16, 8=1/32 (subdivisions per beat)
  _repeatTimer: null,
  _rafId: null,
  _lastVisualStep: -1,
  _lastVisualBar: -1,
  _isPainting: false,
  _paintValue: 0,
  _paintChannel: -1,
  _tapTimes: [],
  _sessionXpAwarded: false,
  _exportBusy: false,
  _pendingSampleChannel: -1,
  _listenersBound: false,

  escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  },

  initListeners() {
    if (this._listenersBound) return;
    this._listenersBound = true;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.isOpen && window.DawEngine && DawEngine.isPlaying) {
        this.stopPlay();
      }
    });

    window.addEventListener('pointerup', () => {
      this._isPainting = false;
      this._paintChannel = -1;
      this.stopNoteRepeat();
    });
    window.addEventListener('pointercancel', () => {
      this._isPainting = false;
      this._paintChannel = -1;
      this.stopNoteRepeat();
    });

    const fileInput = document.getElementById('dawSampleFileInput');
    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        const chIdx = this._pendingSampleChannel;
        this._pendingSampleChannel = -1;
        const file = e.target && e.target.files ? e.target.files[0] : null;
        e.target.value = '';
        if (chIdx < 0 || !file || !window.DawEngine) return;
        const res = await DawEngine.loadCustomSample(chIdx, file);
        if (res.ok) {
          if (window.State) State.showToast(`LOADED SAMPLE "${res.name}" ON CH ${chIdx + 1}! 🎛️`);
          this.renderActiveTab();
        } else {
          if (window.State) State.showToast(`SAMPLE ERROR: ${res.error}`);
        }
      });
    }
  },

  open() {
    if (!window.DawEngine) return;
    this.initListeners();

    if (window.State && typeof State.closeModals === 'function') {
      State.closeModals();
    }
    if (window.AudioEngine && typeof AudioEngine.pauseForDaw === 'function') {
      AudioEngine.pauseForDaw();
    }
    if (window.Input && typeof Input.resetKeys === 'function') {
      Input.resetKeys();
    }

    DawEngine.ensureProject();
    DawEngine.ensureAudio();

    const modal = document.getElementById('dawModal');
    if (modal) modal.classList.remove('hidden');

    this.isOpen = true;
    this.renderTransport();
    this.renderTabButtons();
    this.renderActiveTab();
    this.startVisualLoop();
  },

  close() {
    this.onModalClosed();
    const modal = document.getElementById('dawModal');
    if (modal) modal.classList.add('hidden');
  },

  onModalClosed() {
    if (!this.isOpen && (!window.DawEngine || !DawEngine.isPlaying)) return;
    this.isOpen = false;
    this.stopNoteRepeat();
    if (window.DawEngine && DawEngine.isPlaying) {
      DawEngine.stop();
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._lastVisualStep = -1;
    this._lastVisualBar = -1;
    if (window.AudioEngine && typeof AudioEngine.resumeAfterDaw === 'function') {
      AudioEngine.resumeAfterDaw();
    }
  },

  // =========================================================================
  // TRANSPORT, PRESETS, SAVE & WAV EXPORT
  // =========================================================================
  togglePlay() {
    if (!window.DawEngine) return;
    DawEngine.unlockSync();
    if (DawEngine.isPlaying) {
      this.stopPlay();
    } else {
      const ok = DawEngine.start();
      if (!ok && window.State) State.showToast('TAP PLAY AGAIN TO ENABLE AUDIO');
      this.renderTransport();
    }
  },

  stopPlay() {
    if (!window.DawEngine) return;
    DawEngine.stop();
    this._clearPlayheadClasses();
    this._lastVisualStep = -1;
    this._lastVisualBar = -1;
    this.renderTransport();
  },

  toggleRec() {
    this.isRecording = !this.isRecording;
    this.renderTransport();
    if (window.State) State.showToast(this.isRecording ? '● REC ARMED: TAP PADS OR KEYS TO RECORD!' : 'RECORD DISARMED');
  },

  toggleMode() {
    if (!window.DawEngine) return;
    DawEngine.mode = DawEngine.mode === 'pattern' ? 'song' : 'pattern';
    this.renderTransport();
    if (window.State) State.showToast(`MODE: ${DawEngine.mode.toUpperCase()}`);
  },

  setBpm(val) {
    if (!window.DawEngine) return;
    const p = DawEngine.ensureProject();
    p.bpm = DawEngine.clamp(Math.round(val), 60, 200, p.bpm);
    DawEngine.applyFxState();
    this.renderTransport();
  },

  tapTempo() {
    const now = Date.now();
    this._tapTimes = this._tapTimes.filter(t => now - t < 2200);
    this._tapTimes.push(now);
    if (this._tapTimes.length >= 2) {
      let sum = 0;
      for (let i = 1; i < this._tapTimes.length; i++) sum += this._tapTimes[i] - this._tapTimes[i - 1];
      const avgMs = sum / (this._tapTimes.length - 1);
      if (avgMs > 250 && avgMs < 1100) {
        this.setBpm(60000 / avgMs);
      }
    }
  },

  selectPattern(idx) {
    if (!window.DawEngine) return;
    DawEngine.activePattern = Math.max(0, Math.min(DawEngine.NUM_PATTERNS - 1, idx));
    this.renderTransport();
    if (this.activeTab === 'rack' || this.activeTab === 'piano') this.renderActiveTab();
  },

  undoEdit() {
    if (!window.DawEngine) return;
    if (DawEngine.undo()) {
      this.renderTransport();
      this.renderActiveTab();
      if (window.State) State.showToast('UNDID LAST EDIT ↩️');
    } else if (window.State) {
      State.showToast('NOTHING TO UNDO');
    }
  },

  switchSlot(slotIdx) {
    if (!window.DawEngine) return;
    const sIdx = Math.max(0, Math.min(3, Number(slotIdx) || 0));
    DawEngine.activeSlot = sIdx;
    const loaded = DawEngine.loadProject(sIdx);
    if (loaded) {
      DawEngine.project = loaded;
      if (window.State) State.showToast(`LOADED SAVE SLOT ${sIdx + 1}: ${loaded.name} 💾`);
    } else {
      if (window.State) State.showToast(`SLOT ${sIdx + 1} SELECTED (HIT 💾 TO SAVE HERE)`);
    }
    this.renderTransport();
    this.renderActiveTab();
  },

  renameBeat() {
    if (!window.DawEngine) return;
    const p = DawEngine.ensureProject();
    if (window.prompt) {
      const next = window.prompt('Rename your beat:', p.name || 'MY BEAT');
      if (next && next.trim()) {
        p.name = next.trim().slice(0, 28).toUpperCase();
        this.renderTransport();
      }
    }
  },

  copyPatternToNext() {
    if (!window.DawEngine) return;
    const dstIdx = (DawEngine.activePattern + 1) % DawEngine.NUM_PATTERNS;
    this.copyPatternTo(dstIdx);
  },

  copyPatternTo(dstIdx) {
    if (!window.DawEngine) return;
    const p = DawEngine.ensureProject();
    const srcIdx = DawEngine.activePattern;
    const target = Math.max(0, Math.min(DawEngine.NUM_PATTERNS - 1, Number(dstIdx) || 0));
    if (target === srcIdx) return;
    DawEngine.pushUndo();
    p.patterns[target] = JSON.parse(JSON.stringify(p.patterns[srcIdx]));
    DawEngine.activePattern = target;
    this.renderTransport();
    this.renderActiveTab();
    if (window.State) State.showToast(`COPIED P${srcIdx + 1} → P${target + 1} ✓`);
  },

  shiftChannelSteps(dir) {
    if (!window.DawEngine) return;
    DawEngine.pushUndo();
    const pat = DawEngine.ensureProject().patterns[DawEngine.activePattern];
    const row = pat.steps[this.selectedChannel];
    if (!row || !row.length) return;
    if (dir < 0) {
      const first = row.shift();
      row.push(first);
    } else {
      const last = row.pop();
      row.unshift(last);
    }
    this.renderActiveTab();
  },

  fillOffbeat() {
    if (!window.DawEngine) return;
    DawEngine.pushUndo();
    const pat = DawEngine.ensureProject().patterns[DawEngine.activePattern];
    for (let s = 0; s < DawEngine.NUM_STEPS; s++) {
      pat.steps[this.selectedChannel][s] = (s % 4 === 2) ? 0.90 : 0;
    }
    DawEngine.audition(this.selectedChannel);
    this.renderActiveTab();
  },

  transposeNotes(semitones) {
    if (!window.DawEngine) return;
    const pat = DawEngine.ensureProject().patterns[DawEngine.activePattern];
    const list = pat.notes[this.selectedChannel];
    if (!list || !list.length) {
      if (window.State) State.showToast('NO NOTES TO TRANSPOSE');
      return;
    }
    DawEngine.pushUndo();
    list.forEach(n => {
      n.midi = Math.max(24, Math.min(96, n.midi + semitones));
    });
    DawEngine.audition(this.selectedChannel, list[0].midi, 0.28);
    this.renderActiveTab();
  },

  unmuteAll() {
    if (!window.DawEngine) return;
    DawEngine.ensureProject().channels.forEach(ch => {
      ch.mute = false;
      ch.solo = false;
    });
    this.renderActiveTab();
    if (window.State) State.showToast('ALL CHANNELS UNMUTED ✓');
  },

  loadPreset(presetId) {
    if (!window.DawEngine) return;
    DawEngine.loadPreset(presetId);
    this.renderTransport();
    this.renderActiveTab();
    const p = DawEngine.ensureProject();
    if (window.State) State.showToast(`LOADED PRESET: ${p.name} (${p.bpm} BPM) 🎹`);
  },

  awardProducerXpOnce() {
    if (this._sessionXpAwarded) return;
    if (window.State && typeof State.addXp === 'function') {
      this._sessionXpAwarded = true;
      State.addXp(40, 'LOWLIFE STUDIO BEAT PRODUCTION');
    }
  },

  saveBeat() {
    if (!window.DawEngine) return;
    const ok = DawEngine.saveProject();
    if (ok) {
      this.awardProducerXpOnce();
      if (window.QuestSystem && typeof QuestSystem.recordEvent === 'function') {
        QuestSystem.recordEvent('daw_save', { bpm: DawEngine.ensureProject().bpm });
      }
      if (window.State) State.showToast('BEAT SAVED LOCALLY! 💾');
    } else {
      if (window.State) State.showToast('SAVE FAILED (STORAGE FULL/BLOCKED)');
    }
  },

  async shareBeatLink() {
    if (!window.DawEngine) return;
    const url = DawEngine.getShareUrl();
    if (!url) return;
    if (window.QuestSystem && typeof QuestSystem.recordEvent === 'function') {
      QuestSystem.recordEvent('daw_share', {});
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
        if (window.State) State.showToast('BEAT SHARE LINK COPIED! 🔗 DM OR POST IT!');
        return;
      }
    } catch (_) {}
    if (window.prompt) {
      window.prompt('Copy your Lowlife Studio Beat Link:', url);
    }
  },

  async exportWavBeat() {
    if (!window.DawEngine || this._exportBusy) return;
    this._exportBusy = true;
    this.renderTransport();
    try {
      const { blob, filename, durationSec } = await DawEngine.exportWav();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => {
        try { URL.revokeObjectURL(url); } catch (_) {}
      }, 5000);
      this.awardProducerXpOnce();
      if (window.QuestSystem && typeof QuestSystem.recordEvent === 'function') {
        QuestSystem.recordEvent('daw_export', { filename });
      }
      if (window.State) State.showToast(`EXPORTED ${filename} (${durationSec.toFixed(1)}s) ⬇️`);
    } catch (e) {
      console.warn('WAV export failed:', e);
      if (window.State) State.showToast('WAV EXPORT ERROR ON THIS BROWSER');
    } finally {
      this._exportBusy = false;
      this.renderTransport();
    }
  },

  // =========================================================================
  // TAB SWITCHING & VISUAL PLAYHEAD LOOP
  // =========================================================================
  setTab(tab) {
    const valid = ['rack', 'piano', 'pads', 'song', 'mixer'];
    this.activeTab = valid.includes(tab) ? tab : 'rack';
    if (this.activeTab === 'piano') {
      // Ensure a melodic channel is easy to work with if user picked a kick
      const ch = DawEngine.ensureProject().channels[this.selectedChannel];
      const meta = DawEngine.getInstrumentMeta(ch.instrument);
      if (!meta.melodic) {
        const melIdx = DawEngine.ensureProject().channels.findIndex(c => DawEngine.getInstrumentMeta(c.instrument).melodic);
        if (melIdx >= 0) this.selectedChannel = melIdx;
      }
    }
    this.stopNoteRepeat();
    this.renderTabButtons();
    this.renderActiveTab();
  },

  renderTabButtons() {
    const tabs = [
      { id: 'rack',  label: '🎛️ RACK' },
      { id: 'piano', label: '🎹 PIANO' },
      { id: 'pads',  label: '🥁 PADS' },
      { id: 'song',  label: '🧱 SONG' },
      { id: 'mixer', label: '🎚️ MIXER' }
    ];
    const bar = document.getElementById('dawTabBar');
    if (!bar) return;
    bar.innerHTML = tabs.map(t => {
      const on = t.id === this.activeTab;
      const cls = on
        ? 'bg-lime-400 text-black shadow-[0_0_12px_rgba(163,230,53,0.45)]'
        : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:bg-neutral-800';
      return `<button onclick="LowlifeDaw.setTab('${t.id}')"
        class="flex-1 py-1.5 px-1 rounded font-cyber font-bold text-[9.5px] sm:text-[11px] transition active:scale-95 ${cls}">
        ${t.label}
      </button>`;
    }).join('');
  },

  renderTransport() {
    const mount = document.getElementById('dawTransportBar');
    if (!mount || !window.DawEngine) return;
    const p = DawEngine.ensureProject();
    const playing = DawEngine.isPlaying;

    mount.innerHTML = `
      <!-- Row 1: Beat Title + Always-Pinned EXIT Button -->
      <div class="flex items-center justify-between gap-1.5 w-full">
        <div class="flex items-center gap-1.5 min-w-0 flex-1">
          <button onclick="LowlifeDaw.renameBeat()" class="text-[11px] sm:text-sm font-cyber font-bold text-lime-300 truncate hover:text-white text-left" title="Tap to Rename Beat">${this.escapeHtml(p.name || 'LOWLIFE STUDIO')} ✏️</button>
          <canvas id="dawMeterCanvas" width="60" height="18" class="hidden sm:block rounded bg-black border border-neutral-800 shrink-0"></canvas>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button onclick="LowlifeDaw.undoEdit()" class="px-1.5 py-1 rounded bg-neutral-800 border border-neutral-600 text-neutral-200 font-cyber font-bold text-[9px] active:scale-95" title="Undo">↩️</button>
          <button onclick="LowlifeDaw.shareBeatLink()" class="px-1.5 py-1 rounded bg-neutral-800 border border-purple-500/50 text-purple-300 font-cyber font-bold text-[9px] active:scale-95" title="Share">🔗</button>
          <button onclick="LowlifeDaw.saveBeat()" class="px-1.5 py-1 rounded bg-neutral-800 border border-cyan-500/50 text-cyan-300 font-cyber font-bold text-[9px] active:scale-95" title="Save">💾</button>
          <button onclick="LowlifeDaw.exportWavBeat()" ${this._exportBusy ? 'disabled' : ''} class="px-1.5 py-1 rounded bg-gradient-to-r from-cyan-400 to-lime-400 text-black font-cyber font-bold text-[9px] active:scale-95" title="Export .WAV">${this._exportBusy ? '⏳' : 'WAV'}</button>
          <button onclick="LowlifeDaw.close()" class="px-2 py-1 rounded bg-rose-950/90 border border-rose-500/70 text-rose-200 hover:bg-rose-600 hover:text-white font-cyber font-bold text-[9.5px] active:scale-95 shrink-0">✕ EXIT</button>
        </div>
      </div>

      <!-- Row 2: Transport + BPM + Pattern + Presets/Slots -->
      <div class="flex flex-wrap items-center justify-between gap-1 w-full mt-1.5 pt-1.5 border-t border-neutral-800/80">
        <div class="flex items-center gap-1 shrink-0">
          <button onclick="LowlifeDaw.togglePlay()" class="px-2.5 py-1 rounded font-cyber font-bold text-[10px] active:scale-95 transition ${playing ? 'bg-rose-600 text-white' : 'bg-lime-400 text-black'}">${playing ? '■ STOP' : '▶ PLAY'}</button>
          <button onclick="LowlifeDaw.toggleRec()" class="px-1.5 py-1 rounded font-cyber font-bold text-[9.5px] active:scale-95 transition ${this.isRecording ? 'bg-red-600 text-white animate-pulse' : 'bg-neutral-900 border border-red-500/40 text-red-400'}" title="Live Record">●</button>
          <button onclick="LowlifeDaw.toggleMode()" class="px-1.5 py-1 rounded font-cyber font-bold text-[9px] active:scale-95 transition ${DawEngine.mode === 'song' ? 'bg-purple-500 text-white' : 'bg-neutral-900 border border-cyan-500/40 text-cyan-300'}">${DawEngine.mode === 'song' ? 'SONG' : 'PAT'}</button>
        </div>

        <div class="flex items-center gap-0.5 bg-black/70 border border-neutral-800 rounded px-1 py-0.5 font-mono shrink-0">
          <button onclick="LowlifeDaw.setBpm(${p.bpm - 2})" class="w-5 h-5 rounded bg-neutral-800 text-white text-[9.5px] font-bold active:bg-lime-400 active:text-black">-</button>
          <span class="text-[9.5px] font-bold text-lime-300 px-1 text-center">${Math.round(p.bpm)}</span>
          <button onclick="LowlifeDaw.setBpm(${p.bpm + 2})" class="w-5 h-5 rounded bg-neutral-800 text-white text-[9.5px] font-bold active:bg-lime-400 active:text-black">+</button>
          <button onclick="LowlifeDaw.tapTempo()" class="px-1 h-5 rounded bg-neutral-800 text-cyan-300 text-[8px] font-cyber font-bold">TAP</button>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <select id="dawSlotSelect" onchange="LowlifeDaw.switchSlot(this.value)" class="bg-neutral-900 border border-neutral-700 text-amber-300 text-[9px] font-mono rounded px-1 py-0.5" title="Save Slot">
            ${[0, 1, 2, 3].map(s => `<option value="${s}" ${DawEngine.activeSlot === s ? 'selected' : ''}>S${s + 1}${DawEngine.hasSavedSlot(s) ? '*' : ''}</option>`).join('')}
          </select>
          <select id="dawPresetSelect" onchange="LowlifeDaw.loadPreset(this.value)" class="bg-neutral-900 border border-neutral-700 text-[#00f0ff] text-[9px] font-mono rounded px-1 py-0.5 max-w-[105px] sm:max-w-[140px]">
            <optgroup label="── OFFICIAL REMIX PACK ──">
              <option value="dancing_remix" ${DawEngine._activePresetId === 'dancing_remix' ? 'selected' : ''}>DANCING REMIX</option>
              <option value="777_remix" ${DawEngine._activePresetId === '777_remix' ? 'selected' : ''}>777 HIGHS REMIX</option>
              <option value="galaga_remix" ${DawEngine._activePresetId === 'galaga_remix' ? 'selected' : ''}>GALAGA REMIX</option>
            </optgroup>
            <optgroup label="── STUDIO STARTERS ──">
              <option value="club_lowlife" ${DawEngine._activePresetId === 'club_lowlife' ? 'selected' : ''}>CLUB LOWLIFE</option>
              <option value="night_shift" ${DawEngine._activePresetId === 'night_shift' ? 'selected' : ''}>NIGHT SHIFT</option>
              <option value="retrocade_house" ${DawEngine._activePresetId === 'retrocade_house' ? 'selected' : ''}>RETROCADE 8-BIT</option>
              <option value="blank" ${DawEngine._activePresetId === 'blank' ? 'selected' : ''}>BLANK CANVAS</option>
            </optgroup>
          </select>
        </div>

        <div class="flex items-center gap-0.5 shrink-0">
          ${[0, 1, 2, 3].map(idx => {
            const on = idx === DawEngine.activePattern;
            const col = DawEngine.PATTERN_COLORS[idx];
            return `<button onclick="LowlifeDaw.selectPattern(${idx})" class="w-6 h-5 rounded font-cyber font-bold text-[9px] active:scale-95 transition" style="${on ? `background:${col};color:#05080f;` : `background:#111622;color:${col};border:1px solid ${col}55;`}">P${idx + 1}</button>`;
          }).join('')}
          <button onclick="LowlifeDaw.copyPatternToNext()" class="px-1 h-5 rounded bg-neutral-900 border border-neutral-700 text-neutral-300 font-cyber text-[8px] font-bold" title="Copy Pattern">CP</button>
        </div>
      </div>
    `;
  },

  renderActiveTab() {
    const ws = document.getElementById('dawWorkspace');
    if (!ws || !window.DawEngine) return;
    if (this.activeTab === 'rack') this.renderRack(ws);
    else if (this.activeTab === 'piano') this.renderPianoRoll(ws);
    else if (this.activeTab === 'pads') this.renderPads(ws);
    else if (this.activeTab === 'song') this.renderSong(ws);
    else if (this.activeTab === 'mixer') this.renderMixer(ws);
  },

  // =========================================================================
  // TAB 1: CHANNEL RACK / 16-STEP SEQUENCER
  // =========================================================================
  renderRack(ws) {
    const p = DawEngine.ensureProject();
    const pat = p.patterns[DawEngine.activePattern];

    const anyMutedOrSolo = p.channels.some(c => c.mute || c.solo);
    const copyTargets = [0, 1, 2, 3].filter(i => i !== DawEngine.activePattern).map(i =>
      `<button onclick="LowlifeDaw.copyPatternTo(${i})" class="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-[8.5px] font-cyber font-bold active:scale-95" style="color:${DawEngine.PATTERN_COLORS[i]};">→P${i + 1}</button>`
    ).join('');

    const quickTools = `
      <div class="space-y-1 px-2 py-1.5 rounded-lg bg-black/70 border border-neutral-800 mb-1.5 font-mono text-[9px]">
        <div class="flex items-center justify-between gap-1 flex-wrap">
          <div class="flex items-center gap-1 flex-wrap">
            <button onclick="LowlifeDaw.fillChannel(2)" class="px-1.5 py-0.5 rounded bg-neutral-800 text-lime-300 font-cyber font-bold">2-ST</button>
            <button onclick="LowlifeDaw.fillChannel(4)" class="px-1.5 py-0.5 rounded bg-neutral-800 text-cyan-300 font-cyber font-bold">4-ST</button>
            <button onclick="LowlifeDaw.fillOffbeat()" class="px-1.5 py-0.5 rounded bg-neutral-800 text-purple-300 font-cyber font-bold">OFF</button>
            <button onclick="LowlifeDaw.shiftChannelSteps(-1)" class="px-1.5 py-0.5 rounded bg-neutral-800 text-white font-bold" title="Shift Channel Steps Left">◀</button>
            <button onclick="LowlifeDaw.shiftChannelSteps(1)" class="px-1.5 py-0.5 rounded bg-neutral-800 text-white font-bold" title="Shift Channel Steps Right">▶</button>
            <button onclick="LowlifeDaw.clearChannel()" class="px-1.5 py-0.5 rounded bg-neutral-800 text-rose-300 font-cyber font-bold">CLR</button>
            <button onclick="LowlifeDaw.clearPattern()" class="px-1.5 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-rose-300 font-cyber font-bold">CLR P${DawEngine.activePattern + 1}</button>
          </div>
          <div class="flex items-center gap-1">
            <span class="text-neutral-400">SWG</span>
            <input type="range" min="0" max="50" value="${p.swing}" class="daw-slider w-14" oninput="LowlifeDaw.setSwing(this.value)">
            <span id="dawSwingVal" class="text-lime-300 font-bold w-6 text-right">${Math.round(p.swing)}%</span>
          </div>
        </div>
        <div class="flex items-center justify-between gap-1 pt-1 border-t border-neutral-800/70">
          <div class="flex items-center gap-1 flex-wrap">
            <span class="text-neutral-400 text-[8.5px]">COPY P${DawEngine.activePattern + 1}:</span>
            ${copyTargets}
          </div>
          ${anyMutedOrSolo ? `<button onclick="LowlifeDaw.unmuteAll()" class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300 font-cyber font-bold text-[8.5px]">UNMUTE ALL</button>` : ''}
        </div>
      </div>
    `;

    const rows = p.channels.map((ch, cIdx) => {
      const isSel = cIdx === this.selectedChannel;
      const meta = DawEngine.getInstrumentMeta(ch.instrument);
      const customName = DawEngine.customSampleNames[cIdx];
      const noteCount = pat.notes[cIdx] ? pat.notes[cIdx].length : 0;
      const stepsHtml = pat.steps[cIdx].map((val, sIdx) => {
        const beatGroup = Math.floor(sIdx / 4) % 2 === 0 ? 'beat-a' : 'beat-b';
        const beatGap = (sIdx % 8 === 4) ? 'beat-gap' : '';
        const onClass = val > 0 ? 'step-on' : '';
        return `<button type="button" data-ch="${cIdx}" data-step="${sIdx}" style="--step-color:${ch.color};" class="daw-step-btn ${beatGroup} ${beatGap} ${onClass}" aria-label="${this.escapeHtml(ch.name)} step ${sIdx + 1}"><span class="daw-step-num">${sIdx + 1}</span></button>`;
      }).join('');

      return `
        <div class="p-1.5 sm:p-2 rounded-lg border ${isSel ? 'border-lime-400/70 bg-neutral-900/95' : 'border-neutral-800/90 bg-neutral-950/90'}">
          <div class="flex items-center justify-between gap-1.5 mb-1.5">
            <button onclick="LowlifeDaw.selectAndAuditionChannel(${cIdx})" class="flex items-center gap-1.5 min-w-0 flex-1 text-left active:opacity-80">
              <span class="w-2.5 h-6 rounded-sm shrink-0" style="background:${ch.color};box-shadow:0 0 8px ${ch.color}66;"></span>
              <span class="font-cyber font-bold text-[10.5px] sm:text-xs text-white truncate">${this.escapeHtml(ch.name)}</span>
              <span class="text-[8.5px] font-mono px-1 rounded bg-black/70 border border-neutral-700 text-neutral-300 shrink-0">${customName ? `📂 ${this.escapeHtml(customName)}` : meta.short}</span>
              ${noteCount > 0 ? `<span class="text-[8px] font-mono px-1 rounded bg-purple-900/70 border border-purple-400/50 text-purple-200 shrink-0">🎹${noteCount}</span>` : ''}
            </button>
            <div class="flex items-center gap-1 shrink-0">
              <button onclick="LowlifeDaw.toggleMute(${cIdx})" class="w-6 h-6 rounded font-cyber font-bold text-[9px] active:scale-95 ${ch.mute ? 'bg-rose-600 text-white' : 'bg-neutral-800 text-neutral-400'}">M</button>
              <button onclick="LowlifeDaw.toggleSolo(${cIdx})" class="w-6 h-6 rounded font-cyber font-bold text-[9px] active:scale-95 ${ch.solo ? 'bg-amber-400 text-black' : 'bg-neutral-800 text-neutral-400'}">S</button>
            </div>
          </div>
          <div class="daw-step-grid" data-rack-grid="${cIdx}">${stepsHtml}</div>
        </div>
      `;
    }).join('');

    ws.innerHTML = `<div class="space-y-1.5 pb-4">${quickTools}${rows}</div>`;
    this._bindRackPaintHandlers(ws);
  },

  _bindRackPaintHandlers(ws) {
    ws.querySelectorAll('.daw-step-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const ch = Number(btn.dataset.ch);
        const step = Number(btn.dataset.step);
        const pat = DawEngine.ensureProject().patterns[DawEngine.activePattern];
        const cur = pat.steps[ch][step] > 0;
        const nextVal = cur ? 0 : 0.92;
        DawEngine.pushUndo();
        this.selectedChannel = ch;
        this._setStepValue(ch, step, nextVal, btn);
        if (nextVal > 0) DawEngine.audition(ch);
      });
    });
  },

  _setStepValue(ch, step, val, btnEl) {
    const pat = DawEngine.ensureProject().patterns[DawEngine.activePattern];
    if (!pat || !pat.steps[ch]) return;
    if (pat.steps[ch][step] === val) return;
    pat.steps[ch][step] = val;
    if (btnEl) btnEl.classList.toggle('step-on', val > 0);
  },

  selectAndAuditionChannel(chIdx) {
    this.selectedChannel = chIdx;
    DawEngine.audition(chIdx);
    if (this.activeTab === 'rack') this.renderRack(document.getElementById('dawWorkspace'));
  },

  fillChannel(everyN) {
    DawEngine.pushUndo();
    const pat = DawEngine.ensureProject().patterns[DawEngine.activePattern];
    for (let s = 0; s < DawEngine.NUM_STEPS; s++) {
      pat.steps[this.selectedChannel][s] = (s % everyN === 0) ? 0.92 : 0;
    }
    DawEngine.audition(this.selectedChannel);
    this.renderActiveTab();
  },

  clearChannel() {
    DawEngine.pushUndo();
    const pat = DawEngine.ensureProject().patterns[DawEngine.activePattern];
    pat.steps[this.selectedChannel].fill(0);
    pat.notes[this.selectedChannel] = [];
    this.renderActiveTab();
  },

  clearPattern() {
    DawEngine.pushUndo();
    const p = DawEngine.ensureProject();
    p.patterns[DawEngine.activePattern] = DawEngine.createEmptyPattern();
    this.renderActiveTab();
    if (window.State) State.showToast(`CLEARED PATTERN P${DawEngine.activePattern + 1}`);
  },

  setSwing(val) {
    const p = DawEngine.ensureProject();
    p.swing = DawEngine.clamp(val, 0, 50, 0);
    const el = document.getElementById('dawSwingVal');
    if (el) el.innerText = `${Math.round(p.swing)}%`;
  },

  toggleMute(chIdx) {
    const ch = DawEngine.ensureProject().channels[chIdx];
    ch.mute = !ch.mute;
    this.renderActiveTab();
  },

  toggleSolo(chIdx) {
    const ch = DawEngine.ensureProject().channels[chIdx];
    ch.solo = !ch.solo;
    this.renderActiveTab();
  },

  // =========================================================================
  // TAB 2: TOUCH-FRIENDLY SCALE-LOCKED PIANO ROLL
  // =========================================================================
  renderPianoRoll(ws) {
    const p = DawEngine.ensureProject();
    const pat = p.patterns[DawEngine.activePattern];
    const ch = p.channels[this.selectedChannel];
    const notes = pat.notes[this.selectedChannel] || [];

    const chPills = p.channels.map((c, idx) => {
      const on = idx === this.selectedChannel;
      const style = on
        ? `background:${c.color};color:#05080f;`
        : `background:#111622;color:${c.color};border:1px solid ${c.color}44;`;
      return `<button
        onclick="LowlifeDaw.selectedChannel=${idx};DawEngine.audition(${idx});LowlifeDaw.renderActiveTab();"
        class="px-2 py-1 rounded font-cyber font-bold text-[9px] shrink-0 active:scale-95 transition"
        style="${style}">
        ${this.escapeHtml(c.name)}
      </button>`;
    }).join('');

    const scaleKey = this.pianoScaleLock ? p.scale : 'chromatic';
    const scaleNotes = DawEngine.getScaleNotes(p.rootNote, scaleKey, this.pianoOctave, this.pianoOctave + 1);

    const toolbar = `
      <div class="space-y-1.5 mb-2">
        <div class="daw-scroll flex items-center gap-1 overflow-x-auto pb-0.5">${chPills}</div>
        <div class="flex flex-wrap items-center justify-between gap-1.5 p-1.5 rounded-lg bg-black/75 border border-neutral-800 font-mono text-[9.5px]">
          <div class="flex items-center gap-1 flex-wrap">
            <select onchange="LowlifeDaw.setScaleRoot(this.value)" class="bg-neutral-900 border border-neutral-700 text-lime-300 rounded px-1 py-0.5">
              ${DawEngine.NOTE_NAMES.map((n, i) => `<option value="${i}" ${p.rootNote === i ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
            <select onchange="LowlifeDaw.setScaleKey(this.value)" class="bg-neutral-900 border border-neutral-700 text-cyan-300 rounded px-1 py-0.5">
              ${Object.entries(DawEngine.SCALES).map(([k, v]) => `<option value="${k}" ${p.scale === k ? 'selected' : ''}>${v.label}</option>`).join('')}
            </select>
            <button onclick="LowlifeDaw.toggleScaleLock()" class="px-1.5 py-0.5 rounded font-cyber font-bold text-[8.5px] ${this.pianoScaleLock ? 'bg-lime-400 text-black' : 'bg-neutral-800 text-neutral-400'}">LOCK: ${this.pianoScaleLock ? 'ON' : 'OFF'}</button>
          </div>
          <div class="flex items-center gap-1">
            <button onclick="LowlifeDaw.shiftOctave(-1)" class="px-1.5 py-0.5 rounded bg-neutral-800 text-white font-bold">OCT-</button>
            <span class="text-cyan-300 font-bold">C${this.pianoOctave}</span>
            <button onclick="LowlifeDaw.shiftOctave(1)" class="px-1.5 py-0.5 rounded bg-neutral-800 text-white font-bold">OCT+</button>
            <button onclick="LowlifeDaw.transposeNotes(-12)" class="px-1 py-0.5 rounded bg-neutral-800 text-purple-300 font-bold" title="Transpose -1 Octave">-12</button>
            <button onclick="LowlifeDaw.transposeNotes(12)" class="px-1 py-0.5 rounded bg-neutral-800 text-purple-300 font-bold" title="Transpose +1 Octave">+12</button>
            <select onchange="LowlifeDaw.noteLength=Number(this.value)||2" class="bg-neutral-900 border border-neutral-700 text-amber-300 rounded px-1 py-0.5">
              <option value="1" ${this.noteLength === 1 ? 'selected' : ''}>1/16</option>
              <option value="2" ${this.noteLength === 2 ? 'selected' : ''}>1/8</option>
              <option value="4" ${this.noteLength === 4 ? 'selected' : ''}>1/4</option>
              <option value="8" ${this.noteLength === 8 ? 'selected' : ''}>1/2</option>
            </select>
            <button onclick="LowlifeDaw.clearNotes()" class="px-1.5 py-0.5 rounded bg-rose-950/70 border border-rose-500/40 text-rose-300 font-cyber font-bold text-[8.5px]">CLR</button>
          </div>
        </div>
      </div>
    `;

    // Note lookup map: "midi:step" -> note obj
    const noteMap = new Map();
    notes.forEach(n => noteMap.set(`${n.midi}:${n.step}`, n));

    let gridHtml = `<div class="daw-piano-grid">`;
    // Header row
    gridHtml += `<div class="daw-piano-key is-black text-lime-300" style="height:20px;font-size:8px;">NOTE</div>`;
    for (let s = 0; s < DawEngine.NUM_STEPS; s++) {
      gridHtml += `<div data-pheader="${s}" class="h-5 flex items-center justify-center text-[8px] font-mono ${s % 4 === 0 ? 'text-lime-300 font-bold border-l border-neutral-500/50' : 'text-neutral-500'} bg-black/80">${s + 1}</div>`;
    }

    scaleNotes.forEach(sn => {
      const kClass = sn.isRoot ? 'is-root' : (sn.isBlack ? 'is-black' : 'is-white');
      gridHtml += `<button type="button" onclick="DawEngine.audition(LowlifeDaw.selectedChannel, ${sn.midi}, 0.35)" class="daw-piano-key ${kClass}">${sn.name}</button>`;
      for (let s = 0; s < DawEngine.NUM_STEPS; s++) {
        const beatGroup = Math.floor(s / 4) % 2 === 0 ? 'beat-a' : 'beat-b';
        const beatLine = s % 4 === 0 ? 'beat-line' : '';
        const rootRow = sn.isRoot ? 'is-root-row' : '';
        const nObj = noteMap.get(`${sn.midi}:${s}`);
        const barW = nObj ? `calc(${Math.min(nObj.len, DawEngine.NUM_STEPS - s)} * 100% - 2px)` : '0';
        const barHtml = nObj ? `<span class="daw-note-bar" style="width:${barW};background:${ch.color};--note-color:${ch.color};"></span>` : '';
        gridHtml += `<div data-step="${s}" onclick="LowlifeDaw.togglePianoNote(${sn.midi}, ${s})" class="daw-piano-cell ${beatGroup} ${beatLine} ${rootRow}">${barHtml}</div>`;
      }
    });
    gridHtml += `</div>`;

    ws.innerHTML = `<div class="flex flex-col h-full gap-1.5">${toolbar}<div class="daw-scroll flex-1 min-h-0 overflow-auto rounded-lg border border-neutral-800 bg-black">${gridHtml}</div></div>`;
  },

  togglePianoNote(midi, step) {
    DawEngine.pushUndo();
    const p = DawEngine.ensureProject();
    const pat = p.patterns[DawEngine.activePattern];
    const list = pat.notes[this.selectedChannel];
    const existingIdx = list.findIndex(n => n.midi === midi && n.step === step);
    if (existingIdx >= 0) {
      list.splice(existingIdx, 1);
    } else {
      list.push({ step, midi, len: this.noteLength, vel: 0.80 });
      DawEngine.audition(this.selectedChannel, midi, Math.max(0.18, DawEngine.getStepDurationSec() * this.noteLength));
    }
    this.renderActiveTab();
  },

  setScaleRoot(v) {
    DawEngine.ensureProject().rootNote = Math.floor(DawEngine.clamp(v, 0, 11, 0));
    this.renderActiveTab();
  },

  setScaleKey(k) {
    if (DawEngine.SCALES[k]) DawEngine.ensureProject().scale = k;
    this.renderActiveTab();
  },

  toggleScaleLock() {
    this.pianoScaleLock = !this.pianoScaleLock;
    this.renderActiveTab();
  },

  shiftOctave(delta) {
    this.pianoOctave = Math.max(2, Math.min(5, this.pianoOctave + delta));
    this.renderActiveTab();
  },

  clearNotes() {
    DawEngine.pushUndo();
    DawEngine.ensureProject().patterns[DawEngine.activePattern].notes[this.selectedChannel] = [];
    this.renderActiveTab();
  },

  // =========================================================================
  // TAB 3: LIVE MPC PADS (WITH HI-HAT NOTE REPEAT) & PLAYABLE SYNTH KEYBOARD
  // =========================================================================
  renderPads(ws) {
    const p = DawEngine.ensureProject();
    const melCh = p.channels[this.selectedChannel];
    const keys = DawEngine.getScaleNotes(p.rootNote, this.pianoScaleLock ? p.scale : 'chromatic', this.pianoOctave, this.pianoOctave).reverse();

    const padsHtml = p.channels.map((ch, idx) => {
      const customName = DawEngine.customSampleNames[idx];
      return `
        <button type="button" data-pad="${idx}" style="--pad-color:${ch.color};" class="daw-pad daw-touch-pad p-1.5 flex flex-col items-start justify-between text-left">
          <div class="flex items-center justify-between w-full">
            <span class="text-[8px] font-mono text-neutral-400">${idx + 1}</span>
            <span class="w-1.5 h-1.5 rounded-full" style="background:${ch.color};"></span>
          </div>
          <div class="font-cyber font-bold text-[9.5px] sm:text-xs text-white leading-tight truncate w-full">${this.escapeHtml(ch.name)}</div>
          <div class="text-[7.5px] font-mono text-neutral-400 truncate w-full">${customName ? `📂${this.escapeHtml(customName)}` : DawEngine.getInstrumentMeta(ch.instrument).short}</div>
        </button>
      `;
    }).join('');

    const repeatBar = `
      <div class="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-black/75 border border-neutral-800 font-mono text-[9.5px]">
        <div class="flex items-center gap-1 flex-wrap">
          <span class="text-lime-400 font-bold">ROLL:</span>
          ${[
            { rate: 0, label: 'OFF' },
            { rate: 2, label: '1/8' },
            { rate: 4, label: '1/16' },
            { rate: 8, label: '1/32' }
          ].map(r => `<button onclick="LowlifeDaw.noteRepeatRate=${r.rate};LowlifeDaw.renderActiveTab();" class="px-2 py-1 rounded font-cyber font-bold text-[9px] ${this.noteRepeatRate === r.rate ? 'bg-lime-400 text-black' : 'bg-neutral-800 text-neutral-300'}">${r.label}</button>`).join('')}
        </div>
        <div class="flex items-center gap-1">
          <span class="text-neutral-400">KEYS:</span>
          <span class="font-bold" style="color:${melCh.color};">${this.escapeHtml(melCh.name)}</span>
          <button onclick="LowlifeDaw.shiftOctave(-1)" class="px-1.5 py-0.5 rounded bg-neutral-800 text-white font-bold">-</button>
          <span class="text-cyan-300">C${this.pianoOctave}</span>
          <button onclick="LowlifeDaw.shiftOctave(1)" class="px-1.5 py-0.5 rounded bg-neutral-800 text-white font-bold">+</button>
        </div>
      </div>
    `;

    const kbdHtml = keys.map(k => {
      const kClass = k.isRoot ? 'is-root' : (k.isBlack ? 'is-black' : 'is-white');
      return `<button type="button" data-midi="${k.midi}" class="daw-kbd-key daw-touch-pad flex-1 ${kClass}"><span>${k.name}</span></button>`;
    }).join('');

    ws.innerHTML = `
      <div class="daw-scroll-y space-y-2 pb-3">
        <div class="grid grid-cols-4 gap-1.5">${padsHtml}</div>
        ${repeatBar}
        <div class="rounded-lg border border-neutral-800 bg-black p-1">
          <div class="flex gap-1 w-full">${kbdHtml}</div>
        </div>
        <div class="text-center text-[9px] font-mono text-neutral-400">
          ${this.isRecording ? '<span class="text-red-400 font-bold">● RECORDING LIVE</span> — Taps quantize into P' + (DawEngine.activePattern + 1) : 'TIP: Toggle <span class="text-red-400 font-bold">●</span> + <span class="text-lime-400 font-bold">▶</span> to live-record drums & melodies!'}
        </div>
      </div>
    `;

    ws.querySelectorAll('.daw-pad').forEach(padEl => {
      padEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const idx = Number(padEl.dataset.pad);
        this._firePad(idx, padEl);
        if (this.noteRepeatRate > 0) {
          this.stopNoteRepeat();
          const pNow = DawEngine.ensureProject();
          const intervalMs = Math.max(40, (60 / pNow.bpm / this.noteRepeatRate) * 1000);
          this._repeatTimer = setInterval(() => this._firePad(idx, padEl), intervalMs);
        }
      });
      padEl.addEventListener('pointerup', () => this.stopNoteRepeat());
      padEl.addEventListener('pointerleave', () => this.stopNoteRepeat());
    });

    ws.querySelectorAll('.daw-kbd-key').forEach(keyEl => {
      keyEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const midi = Number(keyEl.dataset.midi);
        this._fireKey(midi, keyEl);
      });
    });
  },

  _firePad(chIdx, el) {
    this.selectedChannel = chIdx;
    DawEngine.audition(chIdx);
    if (el) {
      el.classList.add('pad-hit');
      setTimeout(() => el.classList.remove('pad-hit'), 95);
    }
    if (this.isRecording && DawEngine.isPlaying) {
      const step = DawEngine.visualStep >= 0 ? DawEngine.visualStep : DawEngine.currentStep;
      const pat = DawEngine.ensureProject().patterns[DawEngine.activePattern];
      if (pat && pat.steps[chIdx]) {
        DawEngine.pushUndo();
        pat.steps[chIdx][step % DawEngine.NUM_STEPS] = 0.94;
      }
    }
  },

  _fireKey(midi, el) {
    DawEngine.audition(this.selectedChannel, midi, 0.35);
    if (el) {
      el.classList.add('kbd-hit');
      setTimeout(() => el.classList.remove('kbd-hit'), 110);
    }
    if (this.isRecording && DawEngine.isPlaying) {
      const step = (DawEngine.visualStep >= 0 ? DawEngine.visualStep : DawEngine.currentStep) % DawEngine.NUM_STEPS;
      const pat = DawEngine.ensureProject().patterns[DawEngine.activePattern];
      const list = pat.notes[this.selectedChannel];
      if (list && !list.some(n => n.step === step && n.midi === midi)) {
        DawEngine.pushUndo();
        list.push({ step, midi, len: this.noteLength, vel: 0.85 });
      }
    }
  },

  stopNoteRepeat() {
    if (this._repeatTimer) {
      clearInterval(this._repeatTimer);
      this._repeatTimer = null;
    }
  },

  // =========================================================================
  // TAB 4: SONG ARRANGER / PLAYLIST (4 PATTERNS x 8 BARS)
  // =========================================================================
  renderSong(ws) {
    const p = DawEngine.ensureProject();
    let grid = `<div class="daw-song-grid"><div></div>`;
    for (let b = 0; b < DawEngine.NUM_BARS; b++) {
      grid += `<div class="text-center font-mono text-[9px] text-neutral-400 font-bold pb-1">BAR ${b + 1}</div>`;
    }
    for (let patIdx = 0; patIdx < DawEngine.NUM_PATTERNS; patIdx++) {
      const col = DawEngine.PATTERN_COLORS[patIdx];
      grid += `<button onclick="LowlifeDaw.selectPattern(${patIdx});LowlifeDaw.setTab('rack');" class="h-11 rounded font-cyber font-bold text-[10px] active:scale-95" style="background:${col}22;border:1px solid ${col};color:${col};">PAT ${patIdx + 1}</button>`;
      for (let b = 0; b < DawEngine.NUM_BARS; b++) {
        const on = !!(p.song[patIdx] && p.song[patIdx][b]);
        grid += `<button type="button" data-bar="${b}" onclick="LowlifeDaw.toggleSongCell(${patIdx}, ${b})" style="--pat-color:${col};" class="daw-song-cell ${on ? 'song-on' : ''}">${on ? `P${patIdx + 1}` : '·'}</button>`;
      }
    }
    grid += `</div>`;

    ws.innerHTML = `
      <div class="daw-scroll-y space-y-2.5 pb-4">
        <div class="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-black/75 border border-neutral-800">
          <div class="text-[10px] font-mono text-neutral-300">Tap blocks to arrange an 8-bar song, then hit <b class="text-purple-300">PLAY SONG</b>!</div>
          <div class="flex items-center gap-1.5">
            <button onclick="LowlifeDaw.autoArrange()" class="px-2 py-1 rounded bg-neutral-800 text-cyan-300 font-cyber font-bold text-[9.5px] active:scale-95">AUTO ARRANGE</button>
            <button onclick="LowlifeDaw.clearSong()" class="px-2 py-1 rounded bg-rose-950/70 border border-rose-500/40 text-rose-300 font-cyber font-bold text-[9.5px] active:scale-95">CLEAR</button>
            <button onclick="LowlifeDaw.playSongMode()" class="px-2.5 py-1 rounded bg-purple-500 text-white font-cyber font-bold text-[9.5px] active:scale-95">▶ PLAY SONG</button>
          </div>
        </div>
        <div class="daw-scroll overflow-x-auto p-2 rounded-lg bg-black/90 border border-neutral-800">${grid}</div>
      </div>
    `;
  },

  toggleSongCell(patIdx, barIdx) {
    DawEngine.pushUndo();
    const p = DawEngine.ensureProject();
    p.song[patIdx][barIdx] = !p.song[patIdx][barIdx];
    this.renderActiveTab();
  },

  autoArrange() {
    DawEngine.pushUndo();
    DawEngine.ensureProject().song = [
      [true,  true,  false, false, false, false, true,  false],
      [false, true,  false, false, false, false, false, true ],
      [false, false, true,  true,  true,  true,  false, false],
      [false, false, false, false, false, false, true,  true ]
    ];
    this.renderActiveTab();
    if (window.State) State.showToast('AUTO-ARRANGED 8-BAR INTRO → DROP → OUTRO ✓');
  },

  clearSong() {
    DawEngine.pushUndo();
    const p = DawEngine.ensureProject();
    p.song = p.song.map(row => row.map(() => false));
    this.renderActiveTab();
  },

  async playSongMode() {
    DawEngine.mode = 'song';
    if (!DawEngine.isPlaying) await DawEngine.start();
    this.renderTransport();
  },

  // =========================================================================
  // TAB 5: 8-CHANNEL MIXER, CUSTOM SAMPLES & MASTER FX RACK
  // =========================================================================
  renderMixer(ws) {
    const p = DawEngine.ensureProject();
    const fx = p.fx;

    const fxRack = `
      <div class="p-2.5 rounded-lg bg-black/85 border border-lime-400/45 space-y-2">
        <div class="flex items-center justify-between flex-wrap gap-1.5">
          <span class="font-cyber font-bold text-lime-300 text-[11px] uppercase">⚡ MASTER FX RACK & LIMITER</span>
          <div class="flex items-center gap-1.5">
            <select onchange="LowlifeDaw.setFx('delayDiv', this.value)" class="bg-neutral-900 border border-neutral-700 text-cyan-300 rounded px-1.5 py-0.5 text-[9.5px] font-mono">
              <option value="1/8" ${fx.delayDiv === '1/8' ? 'selected' : ''}>DLY 1/8</option>
              <option value="3/16" ${fx.delayDiv === '3/16' ? 'selected' : ''}>DLY 3/16</option>
              <option value="1/4" ${fx.delayDiv === '1/4' ? 'selected' : ''}>DLY 1/4</option>
            </select>
            <button onclick="LowlifeDaw.toggleHalfTime()" class="px-2 py-0.5 rounded font-cyber font-bold text-[9.5px] active:scale-95 ${fx.halfTime ? 'bg-pink-500 text-white shadow-[0_0_10px_rgba(236,72,153,0.5)]' : 'bg-neutral-800 text-neutral-300'}">HALF-TIME: ${fx.halfTime ? 'ON' : 'OFF'}</button>
          </div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono text-[9.5px]">
          <label class="space-y-1">
            <div class="flex justify-between"><span class="text-neutral-400">LP FILTER</span><span id="fxValCutoff" class="text-cyan-300">${Math.round(fx.filterCutoff)}Hz</span></div>
            <input type="range" min="220" max="18000" step="20" value="${fx.filterCutoff}" class="daw-slider daw-slider-cyan" oninput="LowlifeDaw.setFx('filterCutoff', this.value)">
          </label>
          <label class="space-y-1">
            <div class="flex justify-between"><span class="text-neutral-400">RESONANCE</span><span id="fxValQ" class="text-cyan-300">${fx.filterQ.toFixed(1)}</span></div>
            <input type="range" min="0.5" max="8" step="0.1" value="${fx.filterQ}" class="daw-slider daw-slider-cyan" oninput="LowlifeDaw.setFx('filterQ', this.value)">
          </label>
          <label class="space-y-1">
            <div class="flex justify-between"><span class="text-neutral-400">808 DRIVE</span><span id="fxValDrive" class="text-pink-300">${Math.round(fx.drive * 100)}%</span></div>
            <input type="range" min="0" max="1" step="0.02" value="${fx.drive}" class="daw-slider daw-slider-pink" oninput="LowlifeDaw.setFx('drive', this.value)">
          </label>
          <label class="space-y-1">
            <div class="flex justify-between"><span class="text-neutral-400">REVERB</span><span id="fxValReverb" class="text-lime-300">${Math.round(fx.reverbMix * 100)}%</span></div>
            <input type="range" min="0" max="0.9" step="0.02" value="${fx.reverbMix}" class="daw-slider" oninput="LowlifeDaw.setFx('reverbMix', this.value)">
          </label>
          <label class="space-y-1">
            <div class="flex justify-between"><span class="text-neutral-400">DELAY</span><span id="fxValDelay" class="text-lime-300">${Math.round(fx.delayMix * 100)}%</span></div>
            <input type="range" min="0" max="0.9" step="0.02" value="${fx.delayMix}" class="daw-slider" oninput="LowlifeDaw.setFx('delayMix', this.value)">
          </label>
          <label class="space-y-1">
            <div class="flex justify-between"><span class="text-neutral-400">MASTER VOL</span><span id="fxValMaster" class="text-amber-300">${Math.round(fx.masterVol * 100)}%</span></div>
            <input type="range" min="0" max="1.2" step="0.02" value="${fx.masterVol}" class="daw-slider" oninput="LowlifeDaw.setFx('masterVol', this.value)">
          </label>
        </div>
      </div>
    `;

    const strips = p.channels.map((ch, idx) => {
      const customName = DawEngine.customSampleNames[idx];
      return `
        <div class="p-2 rounded-lg bg-neutral-950 border border-neutral-800 space-y-1.5 font-mono text-[9px]">
          <div class="flex items-center justify-between gap-1">
            <button onclick="DawEngine.audition(${idx})" class="font-cyber font-bold text-[10px] truncate text-left hover:underline" style="color:${ch.color};" title="Tap to Audition">▶ ${idx + 1}. ${this.escapeHtml(ch.name)}</button>
            <div class="flex items-center gap-1">
              <button onclick="LowlifeDaw.toggleMute(${idx})" class="w-5 h-5 rounded font-bold text-[8.5px] ${ch.mute ? 'bg-rose-600 text-white' : 'bg-neutral-800 text-neutral-400'}">M</button>
              <button onclick="LowlifeDaw.toggleSolo(${idx})" class="w-5 h-5 rounded font-bold text-[8.5px] ${ch.solo ? 'bg-amber-400 text-black' : 'bg-neutral-800 text-neutral-400'}">S</button>
            </div>
          </div>
          <select onchange="LowlifeDaw.setChannelInstrument(${idx}, this.value)" class="w-full bg-neutral-900 border border-neutral-700 text-white rounded px-1 py-1 text-[9px]">
            ${DawEngine.INSTRUMENTS.map(inst => `<option value="${inst.id}" ${ch.instrument === inst.id ? 'selected' : ''}>${inst.name}</option>`).join('')}
          </select>
          <div class="flex items-center gap-1">
            <button onclick="LowlifeDaw.triggerSampleUpload(${idx})" class="flex-1 py-1 rounded bg-neutral-900 border border-cyan-500/40 text-cyan-300 font-cyber font-bold text-[8.5px] truncate active:scale-95">📂 ${customName ? this.escapeHtml(customName) : 'LOAD SAMPLE'}</button>
            ${customName ? `<button onclick="DawEngine.clearCustomSample(${idx});LowlifeDaw.renderActiveTab();" class="px-1.5 py-1 rounded bg-rose-950 text-rose-300 font-bold">✕</button>` : ''}
          </div>
          <label class="block"><span class="text-neutral-400">VOL</span><input type="range" min="0" max="1.2" step="0.02" value="${ch.vol}" class="daw-slider" oninput="LowlifeDaw.setChannelParam(${idx}, 'vol', this.value)"></label>
          <label class="block"><span class="text-neutral-400">PAN</span><input type="range" min="-1" max="1" step="0.05" value="${ch.pan}" class="daw-slider daw-slider-cyan" oninput="LowlifeDaw.setChannelParam(${idx}, 'pan', this.value)"></label>
          <div class="grid grid-cols-2 gap-1.5">
            <label class="block"><span class="text-neutral-400">REV</span><input type="range" min="0" max="1" step="0.02" value="${ch.reverb}" class="daw-slider daw-slider-pink" oninput="LowlifeDaw.setChannelParam(${idx}, 'reverb', this.value)"></label>
            <label class="block"><span class="text-neutral-400">DLY</span><input type="range" min="0" max="1" step="0.02" value="${ch.delay}" class="daw-slider daw-slider-pink" oninput="LowlifeDaw.setChannelParam(${idx}, 'delay', this.value)"></label>
          </div>
        </div>
      `;
    }).join('');

    const anyMutedOrSolo = p.channels.some(c => c.mute || c.solo);
    const mixerNav = `
      <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-black/80 border border-neutral-800">
        <button onclick="LowlifeDaw.setTab('rack')" class="px-2.5 py-1 rounded bg-neutral-800 border border-lime-400/50 text-lime-300 font-cyber font-bold text-[10px] active:scale-95">◀ BACK TO RACK</button>
        ${anyMutedOrSolo ? `<button onclick="LowlifeDaw.unmuteAll()" class="px-2 py-1 rounded bg-amber-500/20 border border-amber-400 text-amber-300 font-cyber font-bold text-[10px]">UNMUTE ALL</button>` : ''}
        <button onclick="LowlifeDaw.close()" class="px-2.5 py-1 rounded bg-rose-950/90 border border-rose-500/70 text-rose-200 font-cyber font-bold text-[10px] active:scale-95">✕ EXIT DAW</button>
      </div>
    `;
    ws.innerHTML = `<div class="space-y-2 pb-4">${mixerNav}${fxRack}<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">${strips}</div></div>`;
  },

  setFx(key, value) {
    const fx = DawEngine.ensureProject().fx;
    if (key === 'delayDiv') fx.delayDiv = value;
    else fx[key] = Number(value);
    DawEngine.applyFxState();
    const map = {
      filterCutoff: ['fxValCutoff', `${Math.round(fx.filterCutoff)}Hz`],
      filterQ:      ['fxValQ', fx.filterQ.toFixed(1)],
      drive:        ['fxValDrive', `${Math.round(fx.drive * 100)}%`],
      reverbMix:    ['fxValReverb', `${Math.round(fx.reverbMix * 100)}%`],
      delayMix:     ['fxValDelay', `${Math.round(fx.delayMix * 100)}%`],
      masterVol:    ['fxValMaster', `${Math.round(fx.masterVol * 100)}%`]
    };
    if (map[key]) {
      const el = document.getElementById(map[key][0]);
      if (el) el.innerText = map[key][1];
    }
  },

  toggleHalfTime() {
    const fx = DawEngine.ensureProject().fx;
    fx.halfTime = !fx.halfTime;
    this.renderActiveTab();
    if (window.State) State.showToast(fx.halfTime ? 'HALF-TIME FX: ON 🐢' : 'HALF-TIME FX: OFF');
  },

  setChannelInstrument(chIdx, instId) {
    const ch = DawEngine.ensureProject().channels[chIdx];
    ch.instrument = instId;
    DawEngine.audition(chIdx);
  },

  setChannelParam(chIdx, key, val) {
    const ch = DawEngine.ensureProject().channels[chIdx];
    ch[key] = Number(val);
  },

  triggerSampleUpload(chIdx) {
    this._pendingSampleChannel = chIdx;
    const input = document.getElementById('dawSampleFileInput');
    if (input) input.click();
  },

  // =========================================================================
  // ZERO-JITTER rAF PLAYHEAD & SPECTRUM METER LOOP
  // =========================================================================
  _clearPlayheadClasses() {
    document.querySelectorAll('#dawModal .playhead, #dawModal .playhead-bar').forEach(el => {
      el.classList.remove('playhead', 'playhead-bar');
    });
  },

  startVisualLoop() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    const tick = () => {
      if (!this.isOpen) {
        this._rafId = null;
        return;
      }

      if (window.DawEngine) {
        const pos = DawEngine.pollVisualPosition();
        if (pos.step !== this._lastVisualStep || pos.bar !== this._lastVisualBar) {
          this._clearPlayheadClasses();
          if (pos.step >= 0) {
            if (this.activeTab === 'rack') {
              document.querySelectorAll(`#dawWorkspace .daw-step-btn[data-step="${pos.step}"]`).forEach(el => el.classList.add('playhead'));
            } else if (this.activeTab === 'piano') {
              document.querySelectorAll(`#dawWorkspace .daw-piano-cell[data-step="${pos.step}"]`).forEach(el => el.classList.add('playhead'));
            } else if (this.activeTab === 'song' && pos.bar >= 0) {
              document.querySelectorAll(`#dawWorkspace .daw-song-cell[data-bar="${pos.bar}"]`).forEach(el => el.classList.add('playhead-bar'));
            }
          }
          this._lastVisualStep = pos.step;
          this._lastVisualBar = pos.bar;
        }

        // Mini Spectrum Meter
        const meter = document.getElementById('dawMeterCanvas');
        if (meter && meter.getContext) {
          const mctx = meter.getContext('2d');
          const bins = DawEngine.getSpectrumBins();
          mctx.fillStyle = '#05070c';
          mctx.fillRect(0, 0, meter.width, meter.height);
          for (let i = 0; i < 16; i++) {
            const h = Math.max(1, Math.min(meter.height - 2, bins[i] * (meter.height - 2)));
            mctx.fillStyle = i % 3 === 0 ? '#a3e635' : (i % 3 === 1 ? '#00f0ff' : '#ec4899');
            mctx.fillRect(2 + i * 4, meter.height - h - 1, 3, h);
          }
        }
      }

      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }
};

window.LowlifeDaw = LowlifeDaw;
