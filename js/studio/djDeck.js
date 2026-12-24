/**
 * CLUB LOWLIFE // RETROCADE LIVE DJ BOOTH & STEM DECK
 * File: js/studio/djDeck.js
 * Features: Real-time Pitch/Speed (Slowed+Reverb / Nightcore), LPF Sweep,
 *           808 Sub-Boost, Beat Stutter, & 4 Synthesized Live DJ FX Pads
 */

const DjDeck = {
  isOpen: false,
  pitchRate: 1.0,
  filterCutoff: 18000,
  stutterActive: false,
  _stutterTimer: null,

  open() {
    if (window.State && typeof State.closeModals === 'function') State.closeModals();
    if (window.AudioEngine && typeof AudioEngine.init === 'function') {
      AudioEngine.init();
      if (!AudioEngine.isBgmPlaying && typeof AudioEngine.toggleBgm === 'function') {
        AudioEngine.toggleBgm();
      }
    }
    const modal = document.getElementById('djDeckModal');
    if (modal) modal.classList.remove('hidden');
    this.isOpen = true;
    this.render();
  },

  close() {
    this.stopStutter();
    this.isOpen = false;
    const modal = document.getElementById('djDeckModal');
    if (modal) modal.classList.add('hidden');
  },

  onModalClosed() {
    if (!this.isOpen && !this.stutterActive) return;
    this.stopStutter();
    this.isOpen = false;
  },

  setPitch(rate) {
    this.pitchRate = Math.max(0.72, Math.min(1.28, Number(rate) || 1.0));
    if (window.AudioEngine) {
      const cfg = AudioEngine.TRACK_CATALOG[AudioEngine.bgmVersion] || AudioEngine.TRACK_CATALOG.dancing_master;
      if (AudioEngine.bgmAudioEl) {
        AudioEngine.bgmAudioEl.playbackRate = this.pitchRate;
        try {
          // Allow pitch shift feel on browsers supporting preservesPitch
          if ('preservesPitch' in AudioEngine.bgmAudioEl) AudioEngine.bgmAudioEl.preservesPitch = false;
          if ('webkitPreservesPitch' in AudioEngine.bgmAudioEl) AudioEngine.bgmAudioEl.webkitPreservesPitch = false;
        } catch (_) {}
      }
      AudioEngine.bgmTempo = Math.round((cfg.tempo || 130) * this.pitchRate);
    }
    if (window.QuestSystem && typeof QuestSystem.recordEvent === 'function') {
      QuestSystem.recordEvent('dj_mix', { pitch: this.pitchRate });
    }
    this.render();
  },

  applyPresetMode(mode) {
    if (mode === 'slowed') {
      this.setPitch(0.82);
      this.setFilter(2600);
      if (window.AudioEngine && !AudioEngine.studioMix.subBoost) AudioEngine.toggleStudioEffect('subBoost');
      if (window.State) State.showToast('DJ DECK: SLOWED + SUB VIBES (0.82x) 🟣');
    } else if (mode === 'nightcore') {
      this.setPitch(1.16);
      this.setFilter(18000);
      if (window.State) State.showToast('DJ DECK: NIGHTCORE OVERDRIVE (1.16x) ⚡');
    } else {
      this.setPitch(1.0);
      this.setFilter(18000);
      if (window.State) State.showToast('DJ DECK: ORIGINAL TEMPO (1.00x) 💿');
    }
    this.render();
  },

  setFilter(hz) {
    this.filterCutoff = Math.max(350, Math.min(18000, Number(hz) || 18000));
    if (window.AudioEngine && AudioEngine.ctx && AudioEngine.lowPassFilter) {
      AudioEngine.lowPassFilter.frequency.setTargetAtTime(this.filterCutoff, AudioEngine.ctx.currentTime, 0.02);
    }
    const label = document.getElementById('djFilterVal');
    if (label) label.innerText = this.filterCutoff >= 17500 ? 'OPEN' : `${Math.round(this.filterCutoff)}Hz`;
  },

  toggleStutter() {
    if (this.stutterActive) {
      this.stopStutter();
    } else {
      this.stutterActive = true;
      const el = window.AudioEngine ? AudioEngine.bgmAudioEl : null;
      const anchor = el ? el.currentTime : 0;
      const stepMs = window.AudioEngine ? Math.max(95, (60 / (AudioEngine.bgmTempo || 130) / 2) * 1000) : 220;
      this._stutterTimer = setInterval(() => {
        if (el && !el.paused) {
          try { el.currentTime = anchor; } catch (_) {}
        }
      }, stepMs);
      if (window.QuestSystem) QuestSystem.recordEvent('dj_mix', { stutter: true });
    }
    this.render();
  },

  stopStutter() {
    this.stutterActive = false;
    if (this._stutterTimer) {
      clearInterval(this._stutterTimer);
      this._stutterTimer = null;
    }
  },

  async triggerPad(fxId) {
    if (window.AudioEngine && typeof AudioEngine.init === 'function') await AudioEngine.init();
    const ctx = window.AudioEngine ? AudioEngine.ctx : null;
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = AudioEngine.sfxMasterGain || ctx.destination;

    if (fxId === 'airhorn') {
      [587.33, 622.25, 880].forEach(f => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.linearRampToValueAtTime(f * 0.96, now + 0.35);
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.40);
      });
    } else if (fxId === '808drop') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.48);
      g.gain.setValueAtTime(0.55, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.68);
    } else if (fxId === 'laser') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1800, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.25);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (fxId === 'spinback') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.32);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.35);
      if (window.AudioEngine && AudioEngine.bgmAudioEl && !AudioEngine.bgmAudioEl.paused) {
        try { AudioEngine.bgmAudioEl.currentTime = Math.max(0, AudioEngine.bgmAudioEl.currentTime - 1.5); } catch (_) {}
      }
    }

    if (window.QuestSystem && typeof QuestSystem.recordEvent === 'function') {
      QuestSystem.recordEvent('dj_fx', { fxId });
    }
  },

  render() {
    const body = document.getElementById('djDeckBody');
    if (!body) return;
    const ae = window.AudioEngine;
    const activeCfg = ae && ae.TRACK_CATALOG ? (ae.TRACK_CATALOG[ae.bgmVersion] || ae.TRACK_CATALOG.dancing_master) : { title: '"DANCING"' };
    const subOn = !!(ae && ae.studioMix && ae.studioMix.subBoost);
    const chipOn = !!(ae && ae.studioMix && ae.studioMix.chiptuneBoost);

    body.innerHTML = `
      <div class="p-2.5 rounded-lg bg-black/80 border border-pink-500/40 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[8.5px] font-mono text-pink-300 uppercase">ACTIVE DECK TRACK</div>
          <div class="font-cyber font-bold text-xs sm:text-sm text-white truncate">${activeCfg.title}</div>
        </div>
        <select onchange="if(window.AudioEngine){AudioEngine.setTrackBgm(this.value);DjDeck.setPitch(DjDeck.pitchRate);}" class="bg-neutral-900 border border-neutral-700 text-[#00f0ff] rounded px-2 py-1 text-[10px] font-mono max-w-[140px]">
          ${ae ? Object.entries(ae.TRACK_CATALOG).map(([k, v]) => `<option value="${k}" ${ae.bgmVersion === k ? 'selected' : ''}>${v.title}</option>`).join('') : ''}
        </select>
      </div>

      <!-- Speed / Pitch Presets -->
      <div class="grid grid-cols-3 gap-1.5">
        <button onclick="DjDeck.applyPresetMode('slowed')" class="p-2 rounded-lg border font-cyber font-bold text-[10px] active:scale-95 transition ${this.pitchRate <= 0.88 ? 'bg-purple-600 text-white border-purple-300' : 'bg-neutral-900 border-neutral-700 text-purple-300'}">🌙 SLOWED (0.82x)</button>
        <button onclick="DjDeck.applyPresetMode('normal')" class="p-2 rounded-lg border font-cyber font-bold text-[10px] active:scale-95 transition ${this.pitchRate > 0.95 && this.pitchRate < 1.05 ? 'bg-[#00f0ff] text-black border-white' : 'bg-neutral-900 border-neutral-700 text-cyan-300'}">💿 NORMAL (1.0x)</button>
        <button onclick="DjDeck.applyPresetMode('nightcore')" class="p-2 rounded-lg border font-cyber font-bold text-[10px] active:scale-95 transition ${this.pitchRate >= 1.10 ? 'bg-pink-500 text-white border-pink-200' : 'bg-neutral-900 border-neutral-700 text-pink-300'}">⚡ SPED UP (1.16x)</button>
      </div>

      <!-- Pitch & Filter Sliders -->
      <div class="p-2.5 rounded-lg bg-black/75 border border-neutral-800 space-y-2.5 font-mono text-[10px]">
        <label class="block space-y-1">
          <div class="flex justify-between"><span class="text-neutral-400">TEMPO / PITCH FADER</span><span class="text-lime-300 font-bold">${this.pitchRate.toFixed(2)}x</span></div>
          <input type="range" min="0.72" max="1.28" step="0.02" value="${this.pitchRate}" class="daw-slider" oninput="DjDeck.setPitch(this.value)">
        </label>
        <label class="block space-y-1">
          <div class="flex justify-between"><span class="text-neutral-400">LOW-PASS FILTER SWEEP</span><span id="djFilterVal" class="text-cyan-300 font-bold">${this.filterCutoff >= 17500 ? 'OPEN' : Math.round(this.filterCutoff) + 'Hz'}</span></div>
          <input type="range" min="350" max="18000" step="50" value="${this.filterCutoff}" class="daw-slider daw-slider-cyan" oninput="DjDeck.setFilter(this.value)">
        </label>
      </div>

      <!-- Stem & Loop Toggles -->
      <div class="grid grid-cols-3 gap-1.5">
        <button onclick="if(window.AudioEngine){AudioEngine.toggleStudioEffect('subBoost');DjDeck.render();}" class="p-2 rounded-lg border font-cyber font-bold text-[9.5px] active:scale-95 ${subOn ? 'bg-cyan-500 text-black border-white' : 'bg-neutral-900 border-neutral-700 text-cyan-300'}">🔊 808 BOOST</button>
        <button onclick="if(window.AudioEngine){AudioEngine.toggleStudioEffect('chiptuneBoost');DjDeck.render();}" class="p-2 rounded-lg border font-cyber font-bold text-[9.5px] active:scale-95 ${chipOn ? 'bg-amber-400 text-black border-white' : 'bg-neutral-900 border-neutral-700 text-amber-300'}">🎹 6-CH SYNTH</button>
        <button onclick="DjDeck.toggleStutter()" class="p-2 rounded-lg border font-cyber font-bold text-[9.5px] active:scale-95 ${this.stutterActive ? 'bg-rose-600 text-white border-rose-300 animate-pulse' : 'bg-neutral-900 border-neutral-700 text-rose-300'}">🔁 STUTTER</button>
      </div>

      <!-- 4 Live DJ FX Pads -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button onclick="DjDeck.triggerPad('airhorn')" class="p-3 rounded-xl bg-amber-950/60 border-2 border-amber-400 text-amber-200 font-cyber font-bold text-[10px] active:scale-95 transition">📢 AIRHORN</button>
        <button onclick="DjDeck.triggerPad('808drop')" class="p-3 rounded-xl bg-cyan-950/60 border-2 border-[#00f0ff] text-cyan-200 font-cyber font-bold text-[10px] active:scale-95 transition">💣 808 DROP</button>
        <button onclick="DjDeck.triggerPad('laser')" class="p-3 rounded-xl bg-pink-950/60 border-2 border-pink-400 text-pink-200 font-cyber font-bold text-[10px] active:scale-95 transition">⚡ LASER</button>
        <button onclick="DjDeck.triggerPad('spinback')" class="p-3 rounded-xl bg-purple-950/60 border-2 border-purple-400 text-purple-200 font-cyber font-bold text-[10px] active:scale-95 transition">⏪ SPINBACK</button>
      </div>
    `;
  }
};

window.DjDeck = DjDeck;
