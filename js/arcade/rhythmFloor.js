/**
 * CLUB LOWLIFE // ARCADE CABINET 04: RETROCADE RHYTHM FLOOR (4-LANE MOBILE RHYTHM)
 * File: js/arcade/rhythmFloor.js
 * Mechanics: 4-Lane Neon Note Highway synced to Club Lowlife BPM,
 *            Direct Canvas Tap Lanes (Mobile) + [D/F/J/K] or [Arrows] (Desktop),
 *            Combo Multiplier, Fever Mode, & Score->XP/Token Payout
 */

const RhythmFloor = {
  canvas: null,
  ctx: null,
  running: false,
  gameOver: false,
  rewardsPaid: false,
  animId: null,
  score: 0,
  combo: 0,
  maxCombo: 0,
  health: 100,
  trackKey: 'dancing_master',
  bpm: 130,
  notes: [],
  laneFlashes: [0, 0, 0, 0],
  judgments: [],
  elapsedMs: 0,
  songDurationMs: 45000,
  nextSpawnMs: 600,
  _lastFrameTime: 0,
  _boundPointer: false,

  LANE_COLORS: ['#00f0ff', '#a3e635', '#ec4899', '#facc15'],
  LANE_KEYS: ['D', 'F', 'J', 'K'],
  HIT_Y: 372,
  LANE_X: [120, 210, 300, 390],
  LANE_W: 90,

  start(trackKey = 'dancing_master') {
    this.canvas = document.getElementById('arcadeCanvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.canvas.width = 600;
    this.canvas.height = 450;

    const title = document.getElementById('arcadeTitle');
    if (title) title.innerText = 'RETROCADE // 4-LANE RHYTHM FLOOR';
    const hint = document.getElementById('arcadeControlsHint');
    if (hint) hint.innerText = 'TAP THE 4 LANES (MOBILE) OR PRESS [D / F / J / K] / [ARROWS] ON BEAT!';
    const modal = document.getElementById('arcadeModal');
    if (modal) modal.classList.remove('hidden');
    if (window.State) State.activeMiniGame = this;

    this.trackKey = trackKey || 'dancing_master';
    if (window.AudioEngine && AudioEngine.TRACK_CATALOG && AudioEngine.TRACK_CATALOG[this.trackKey]) {
      this.bpm = AudioEngine.TRACK_CATALOG[this.trackKey].tempo || 130;
      if (typeof AudioEngine.setTrackBgm === 'function') {
        AudioEngine.setTrackBgm(this.trackKey);
      }
    } else {
      this.bpm = 130;
    }

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.health = 100;
    this.notes = [];
    this.laneFlashes = [0, 0, 0, 0];
    this.judgments = [];
    this.elapsedMs = 0;
    this.nextSpawnMs = 900;
    this.gameOver = false;
    this.rewardsPaid = false;
    this._lastFrameTime = performance.now();

    this.bindCanvasTouch();
    this.running = true;
    this.loop();
  },

  retry() {
    this.start(this.trackKey);
  },

  stop() {
    this.running = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    this.finalizeRewards(false);
  },

  endGame(cleared = false) {
    this.gameOver = true;
    this.finalizeRewards(cleared);
  },

  finalizeRewards(cleared) {
    if (this.rewardsPaid) return;
    if (this.score > 0 || cleared) {
      this.rewardsPaid = true;
      if (window.State && typeof State.recordArcadeScore === 'function') {
        State.recordArcadeScore('rhythmFloor', this.score);
      }
      if (window.State && typeof State.awardArcadeRewards === 'function') {
        State.awardArcadeRewards('RETROCADE RHYTHM', this.score, cleared);
      }
      if (window.QuestSystem && typeof QuestSystem.recordEvent === 'function') {
        QuestSystem.recordEvent('rhythm_score', { score: this.score, maxCombo: this.maxCombo, cleared });
      }
    }
  },

  bindCanvasTouch() {
    if (this._boundPointer || !this.canvas) return;
    this._boundPointer = true;
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.running || (window.State && State.activeMiniGame !== this)) return;
      if (this.gameOver) {
        this.retry();
        return;
      }
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
      for (let i = 0; i < 4; i++) {
        if (x >= this.LANE_X[i] && x <= this.LANE_X[i] + this.LANE_W) {
          this.hitLane(i);
          return;
        }
      }
      // Fallback: map left/right edges to outer lanes
      this.hitLane(x < 300 ? 0 : 3);
    });
  },

  handleKey(key) {
    if (!this.running || this.gameOver) return;
    const k = String(key || '').toLowerCase();
    if (k === 'd' || k === 'arrowleft') this.hitLane(0);
    else if (k === 'f' || k === 'arrowdown') this.hitLane(1);
    else if (k === 'j' || k === 'arrowup') this.hitLane(2);
    else if (k === 'k' || k === 'arrowright') this.hitLane(3);
  },

  hitLane(lane) {
    if (lane < 0 || lane > 3 || this.gameOver) return;
    this.laneFlashes[lane] = 10;

    let bestIdx = -1;
    let bestDist = 999;
    for (let i = 0; i < this.notes.length; i++) {
      const n = this.notes[i];
      if (n.lane !== lane || n.hit) continue;
      const d = Math.abs(n.y - this.HIT_Y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }

    if (bestIdx >= 0 && bestDist <= 56) {
      const note = this.notes[bestIdx];
      note.hit = true;
      const isPerfect = bestDist <= 24;
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      const mult = 1 + Math.min(4, Math.floor(this.combo / 10));
      const pts = (isPerfect ? 120 : 70) * mult;
      this.score += pts;
      this.health = Math.min(100, this.health + (isPerfect ? 2.5 : 1));
      this.judgments.push({
        text: isPerfect ? `PERFECT +${pts}` : `GOOD +${pts}`,
        color: isPerfect ? '#a3e635' : '#00f0ff',
        y: this.HIT_Y - 26,
        life: 24
      });
      if (window.AudioEngine && typeof AudioEngine.playSfx === 'function') {
        AudioEngine.playSfx(isPerfect ? 'coin' : 'spin');
      }
    } else {
      this.combo = 0;
      this.health = Math.max(0, this.health - 4);
      this.judgments.push({ text: 'MISS', color: '#ff003c', y: this.HIT_Y - 20, life: 20 });
    }
  },

  loop() {
    if (!this.running) return;
    const now = performance.now();
    const dtMs = Math.min(50, Math.max(8, now - this._lastFrameTime));
    this._lastFrameTime = now;

    this.update(dtMs);
    this.draw();
    this.animId = requestAnimationFrame(() => this.loop());
  },

  update(dtMs) {
    if (this.gameOver) return;

    this.elapsedMs += dtMs;
    const beatMs = (60 / this.bpm) * 1000;
    const stepMs = beatMs; // Quarter-note on-beat rhythm grid (smooth & readable)

    while (this.elapsedMs >= this.nextSpawnMs && this.elapsedMs < this.songDurationMs - 1800) {
      const lane = Math.floor(Math.random() * 4);
      this.notes.push({ lane, y: 40, hit: false });
      // Occasional chord double on beat
      if (Math.random() < 0.14) {
        const lane2 = (lane + 1 + Math.floor(Math.random() * 3)) % 4;
        this.notes.push({ lane: lane2, y: 40, hit: false });
      }
      this.nextSpawnMs += stepMs;
    }

    const speedPxPerMs = 0.18;
    for (let i = this.notes.length - 1; i >= 0; i--) {
      const n = this.notes[i];
      n.y += speedPxPerMs * dtMs;
      if (n.hit) {
        this.notes.splice(i, 1);
      } else if (n.y > this.HIT_Y + 56) {
        this.notes.splice(i, 1);
        this.combo = 0;
        this.health = Math.max(0, this.health - 7);
        this.judgments.push({ text: 'MISS', color: '#ff003c', y: this.HIT_Y - 20, life: 20 });
      }
    }

    for (let i = 0; i < 4; i++) {
      if (this.laneFlashes[i] > 0) this.laneFlashes[i]--;
    }
    for (let i = this.judgments.length - 1; i >= 0; i--) {
      this.judgments[i].y -= 0.7;
      this.judgments[i].life--;
      if (this.judgments[i].life <= 0) this.judgments.splice(i, 1);
    }

    if (this.health <= 0) {
      this.endGame(false);
    } else if (this.elapsedMs >= this.songDurationMs && this.notes.length === 0) {
      this.endGame(true);
    }
  },

  draw() {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.fillStyle = '#070a12';
    ctx.fillRect(0, 0, 600, 450);

    // 4-Lane Highway
    for (let i = 0; i < 4; i++) {
      const lx = this.LANE_X[i];
      ctx.fillStyle = this.laneFlashes[i] > 0 ? 'rgba(255,255,255,0.12)' : (i % 2 === 0 ? '#0c1220' : '#101728');
      ctx.fillRect(lx, 32, this.LANE_W, 418);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(lx, 32, this.LANE_W, 418);

      // Receptor Target Zone
      ctx.fillStyle = this.laneFlashes[i] > 0 ? this.LANE_COLORS[i] : 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(lx + 6, this.HIT_Y - 12, this.LANE_W - 12, 24);
      ctx.strokeStyle = this.LANE_COLORS[i];
      ctx.lineWidth = 2;
      ctx.strokeRect(lx + 6, this.HIT_Y - 12, this.LANE_W - 12, 24);

      ctx.fillStyle = this.laneFlashes[i] > 0 ? '#000' : this.LANE_COLORS[i];
      ctx.font = 'bold 12px "Share Tech Mono"';
      ctx.textAlign = 'center';
      ctx.fillText(this.LANE_KEYS[i], lx + this.LANE_W / 2, this.HIT_Y + 4);
    }

    // Falling Notes
    this.notes.forEach(n => {
      const lx = this.LANE_X[n.lane];
      const col = this.LANE_COLORS[n.lane];
      ctx.fillStyle = col;
      ctx.fillRect(lx + 10, n.y - 9, this.LANE_W - 20, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx + 14, n.y - 4, this.LANE_W - 28, 6);
    });

    // Judgments
    this.judgments.forEach(j => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, j.life / 24);
      ctx.fillStyle = j.color;
      ctx.font = 'bold 14px "Chakra Petch"';
      ctx.textAlign = 'center';
      ctx.fillText(j.text, 300, j.y);
      ctx.restore();
    });

    // Top HUD
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(8, 10, 16, 0.92)';
    ctx.fillRect(0, 0, 600, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px "Share Tech Mono"';
    ctx.fillText(`SCORE:${this.score}`, 12, 20);
    ctx.fillStyle = '#a3e635';
    ctx.fillText(`COMBO:${this.combo}x`, 155, 20);
    ctx.fillStyle = '#00f0ff';
    ctx.fillText(`BPM:${this.bpm}`, 275, 20);

    // Health Bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(390, 10, 195, 12);
    ctx.fillStyle = this.health > 40 ? '#4ade80' : '#ff003c';
    ctx.fillRect(390, 10, 195 * Math.max(0, this.health / 100), 12);

    if (this.gameOver) {
      ctx.fillStyle = 'rgba(5, 6, 11, 0.88)';
      ctx.fillRect(90, 115, 420, 215);
      ctx.strokeStyle = this.health > 0 ? '#a3e635' : '#ff003c';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(90, 115, 420, 215);
      ctx.textAlign = 'center';
      ctx.fillStyle = this.health > 0 ? '#a3e635' : '#ff003c';
      ctx.font = 'bold 20px "Chakra Petch"';
      ctx.fillText(this.health > 0 ? 'DANCE FLOOR CLEARED!' : 'LOST THE GROOVE', 300, 162);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px "Share Tech Mono"';
      ctx.fillText(`SCORE: ${this.score} PTS  |  MAX COMBO: ${this.maxCombo}x`, 300, 202);
      ctx.fillStyle = '#00f0ff';
      ctx.font = 'bold 12px "Share Tech Mono"';
      ctx.fillText('TAP OR PRESS [SPACE] TO PLAY AGAIN', 300, 258);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px "Share Tech Mono"';
      ctx.fillText('PRESS [ESC] TO EXIT TO RETROCADE', 300, 290);
      ctx.textAlign = 'left';
    }
  }
};

window.RhythmFloor = RhythmFloor;
