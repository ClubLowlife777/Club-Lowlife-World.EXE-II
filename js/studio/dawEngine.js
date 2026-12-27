/**
 * CLUB LOWLIFE // LOWLIFE STUDIO CORE WEB AUDIO DAW ENGINE
 * File: js/studio/dawEngine.js
 * Architecture: Unified Live + OfflineAudioContext Synthesis, 12 Stock Instruments,
 *               Custom Sample Buffer Support, Sample-Accurate Lookahead Scheduler,
 *               Pattern & Song Mode, Swing, Half-Time FX, & 16-Bit Stereo WAV Export
 */

const DawEngine = {
  STORAGE_KEY: 'club_lowlife_daw_projects_v1',
  SAMPLE_RATE: 44100,
  NUM_CHANNELS: 8,
  NUM_PATTERNS: 4,
  NUM_STEPS: 16,
  NUM_BARS: 8,

  NOTE_NAMES: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'],
  SCALES: {
    minor:          { label: 'Natural Minor', intervals: [0, 2, 3, 5, 7, 8, 10] },
    pentatonic:     { label: 'Minor Pent.',   intervals: [0, 3, 5, 7, 10] },
    harmonic_minor: { label: 'Harmonic Min',  intervals: [0, 2, 3, 5, 7, 8, 11] },
    major:          { label: 'Major',         intervals: [0, 2, 4, 5, 7, 9, 11] },
    chromatic:      { label: 'Chromatic',     intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }
  },

  PATTERN_COLORS: ['#a3e635', '#00f0ff', '#ec4899', '#facc15'],

  // 12 Stock Studio Instruments (Zero External Assets Required)
  INSTRUMENTS: [
    { id: 'kick_808',   name: '808 Kick',      short: 'KICK',   category: 'drums',   defaultMidi: 36, melodic: false },
    { id: 'snare_trap', name: 'Trap Snare',    short: 'SNARE',  category: 'drums',   defaultMidi: 38, melodic: false },
    { id: 'clap_808',   name: '808 Clap',      short: 'CLAP',   category: 'drums',   defaultMidi: 39, melodic: false },
    { id: 'hat_closed', name: 'Closed Hat',    short: 'CH',     category: 'drums',   defaultMidi: 42, melodic: false },
    { id: 'hat_open',   name: 'Open Hat',      short: 'OH',     category: 'drums',   defaultMidi: 46, melodic: false },
    { id: 'perc_tom',   name: 'Cyber Tom/Rim', short: 'PERC',   category: 'drums',   defaultMidi: 45, melodic: false },
    { id: 'bass_808',   name: 'Sub 808 Bass',  short: '808',    category: 'bass',    defaultMidi: 36, melodic: true  },
    { id: 'bass_reese', name: 'Reese Bass',    short: 'REESE',  category: 'bass',    defaultMidi: 36, melodic: true  },
    { id: 'synth_lead', name: 'Supersaw Lead', short: 'LEAD',   category: 'synth',   defaultMidi: 60, melodic: true  },
    { id: 'synth_keys', name: 'Neon Keys',     short: 'KEYS',   category: 'synth',   defaultMidi: 60, melodic: true  },
    { id: 'synth_acid', name: 'Acid 303',      short: '303',    category: 'synth',   defaultMidi: 48, melodic: true  },
    { id: 'synth_nes',  name: 'NES Chiptune',  short: 'NES',    category: 'synth',   defaultMidi: 60, melodic: true  }
  ],

  DEFAULT_CHANNEL_SPECS: [
    { name: '808 KICK',   instrument: 'kick_808',   color: '#ff3b5c', vol: 0.90, pan: 0.0,  reverb: 0.04, delay: 0.00 },
    { name: 'TRAP SNARE', instrument: 'snare_trap', color: '#f97316', vol: 0.78, pan: 0.0,  reverb: 0.16, delay: 0.04 },
    { name: 'CLAP 808',   instrument: 'clap_808',   color: '#facc15', vol: 0.70, pan: 0.06, reverb: 0.22, delay: 0.08 },
    { name: 'CLOSED HAT', instrument: 'hat_closed', color: '#a3e635', vol: 0.56, pan: -0.14, reverb: 0.06, delay: 0.06 },
    { name: 'OPEN HAT',   instrument: 'hat_open',   color: '#2dd4bf', vol: 0.52, pan: 0.18, reverb: 0.18, delay: 0.12 },
    { name: 'SUB 808',    instrument: 'bass_808',   color: '#38bdf8', vol: 0.86, pan: 0.0,  reverb: 0.02, delay: 0.00 },
    { name: 'CYBER LEAD', instrument: 'synth_lead', color: '#c084fc', vol: 0.62, pan: -0.10, reverb: 0.30, delay: 0.26 },
    { name: 'NEON KEYS',  instrument: 'synth_keys', color: '#ec4899', vol: 0.60, pan: 0.12, reverb: 0.36, delay: 0.22 }
  ],

  // Live Runtime State
  ctx: null,
  liveBus: null,
  analyser: null,
  freqData: null,
  iosUnlocked: false,
  noiseBufferCache: new WeakMap(),
  reverbBufferCache: new WeakMap(),
  customSamples: [null, null, null, null, null, null, null, null],
  customSampleNames: ['', '', '', '', '', '', '', ''],

  project: null,
  isPlaying: false,
  mode: 'pattern', // 'pattern' | 'song'
  activePattern: 0,
  currentStep: 0,
  currentBar: 0,
  visualStep: -1,
  visualBar: -1,
  nextNoteTime: 0,
  schedulerTimer: null,
  lookaheadMs: 25,
  scheduleAheadSec: 0.11,
  visualQueue: [],
  _activePresetId: 'club_lowlife',
  _onTransportStop: null,
  _undoStack: [],
  activeSlot: 0,

  pushUndo() {
    try {
      const p = this.ensureProject();
      const snap = JSON.stringify({ patterns: p.patterns, song: p.song, bpm: p.bpm, swing: p.swing });
      if (this._undoStack.length > 0 && this._undoStack[this._undoStack.length - 1] === snap) return;
      this._undoStack.push(snap);
      if (this._undoStack.length > 25) this._undoStack.shift();
    } catch (_) {}
  },

  undo() {
    if (!this._undoStack.length) return false;
    try {
      const snap = JSON.parse(this._undoStack.pop());
      const p = this.ensureProject();
      if (snap.patterns) p.patterns = snap.patterns;
      if (snap.song) p.song = snap.song;
      if (typeof snap.bpm === 'number') p.bpm = snap.bpm;
      if (typeof snap.swing === 'number') p.swing = snap.swing;
      return true;
    } catch (_) {
      return false;
    }
  },

  clamp(val, min, max, fallback = min) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  },

  midiToFreq(midi) {
    const m = this.clamp(midi, 12, 108, 60);
    return 440 * Math.pow(2, (m - 69) / 12);
  },

  getInstrumentMeta(instId) {
    return this.INSTRUMENTS.find(i => i.id === instId) || this.INSTRUMENTS[0];
  },

  getDelayDivBeats(divKey) {
    if (divKey === '1/8') return 0.5;
    if (divKey === '1/4') return 1.0;
    return 0.75; // '3/16' dotted-eighth trap bounce
  },

  getScaleNotes(rootIndex = 0, scaleKey = 'minor', minOctave = 3, maxOctave = 5) {
    const root = ((Math.floor(rootIndex) || 0) % 12 + 12) % 12;
    const scaleDef = this.SCALES[scaleKey] || this.SCALES.minor;
    const intervalSet = new Set(scaleDef.intervals);
    const out = [];
    const lo = Math.max(1, Math.min(6, Math.floor(minOctave)));
    const hi = Math.max(lo, Math.min(7, Math.floor(maxOctave)));

    for (let oct = hi; oct >= lo; oct--) {
      for (let semi = 11; semi >= 0; semi--) {
        const midi = (oct + 1) * 12 + semi;
        if (midi < 24 || midi > 96) continue;
        const rel = ((semi - root) % 12 + 12) % 12;
        if (!intervalSet.has(rel)) continue;
        out.push({
          midi,
          name: `${this.NOTE_NAMES[semi]}${oct}`,
          isRoot: rel === 0,
          isBlack: this.NOTE_NAMES[semi].includes('#')
        });
      }
    }
    return out;
  },

  createEmptyPattern() {
    const steps = [];
    const notes = [];
    for (let c = 0; c < this.NUM_CHANNELS; c++) {
      steps.push(new Array(this.NUM_STEPS).fill(0));
      notes.push([]);
    }
    return { steps, notes };
  },

  createDefaultProject(name = 'UNTITLED BEAT', bpm = 132) {
    const channels = this.DEFAULT_CHANNEL_SPECS.map((spec, idx) => ({
      id: idx,
      name: spec.name,
      instrument: spec.instrument,
      color: spec.color,
      vol: spec.vol,
      pan: spec.pan,
      reverb: spec.reverb,
      delay: spec.delay,
      mute: false,
      solo: false
    }));

    const patterns = [];
    for (let p = 0; p < this.NUM_PATTERNS; p++) {
      patterns.push(this.createEmptyPattern());
    }

    const song = [];
    for (let p = 0; p < this.NUM_PATTERNS; p++) {
      song.push(new Array(this.NUM_BARS).fill(false));
    }
    song[0][0] = true;

    return {
      version: 1,
      name,
      bpm: this.clamp(bpm, 60, 200, 132),
      swing: 8,
      rootNote: 0, // C
      scale: 'minor',
      fx: {
        masterVol: 0.85,
        filterCutoff: 18000,
        filterQ: 0.8,
        drive: 0.08,
        reverbMix: 0.24,
        delayMix: 0.18,
        delayDiv: '3/16',
        halfTime: false
      },
      channels,
      patterns,
      song
    };
  },

  buildPreset(presetId) {
    const makeSteps = (indices) => {
      const arr = new Array(this.NUM_STEPS).fill(0);
      indices.forEach(entry => {
        if (Array.isArray(entry)) {
          const [s, v] = entry;
          if (s >= 0 && s < this.NUM_STEPS) arr[s] = this.clamp(v, 0, 1, 0.9);
        } else if (entry >= 0 && entry < this.NUM_STEPS) {
          arr[entry] = 0.92;
        }
      });
      return arr;
    };

    if (presetId === 'dancing_remix') {
      const p = this.createDefaultProject('DANCING REMIX', 130);
      p.rootNote = 4; // E minor
      p.scale = 'minor';
      p.swing = 4;
      p.channels[5].name = 'DANCING SUB';
      p.channels[5].instrument = 'bass_808';
      p.channels[6].name = 'DANCING LEAD';
      p.channels[6].instrument = 'synth_lead';
      p.channels[7].name = 'CM9 CHORDS';
      p.channels[7].instrument = 'synth_keys';
      p.fx.reverbMix = 0.28;
      p.fx.delayMix = 0.22;
      p.fx.delayDiv = '1/8';

      // 4-on-the-floor Club Kick + Snare/Clap + Offbeat Hat
      p.patterns[0].steps[0] = makeSteps([0, 4, 8, 12]);
      p.patterns[0].steps[1] = makeSteps([4, 12]);
      p.patterns[0].steps[2] = makeSteps([4, 12]);
      p.patterns[0].steps[3] = makeSteps([2, 6, 10, 14]);
      p.patterns[0].steps[4] = makeSteps([2, 10]);
      // Official "DANCING" Drop Bass MIDI (C3=48, E2=40, G2=43)
      p.patterns[0].notes[5] = [
        { step: 0, midi: 48, len: 6, vel: 0.94 },
        { step: 6, midi: 48, len: 2, vel: 0.85 },
        { step: 8, midi: 40, len: 4, vel: 0.92 },
        { step: 12, midi: 43, len: 2, vel: 0.88 },
        { step: 14, midi: 48, len: 2, vel: 0.90 }
      ];

      // Official "DANCING" Lead & Syncopated 9th Chords
      p.patterns[1].notes[6] = [
        { step: 0, midi: 71, len: 4, vel: 0.82 }, // B4
        { step: 6, midi: 64, len: 4, vel: 0.78 }, // E4
        { step: 10, midi: 71, len: 2, vel: 0.84 },
        { step: 12, midi: 67, len: 2, vel: 0.80 }, // G4
        { step: 14, midi: 74, len: 2, vel: 0.86 }  // D5
      ];
      p.patterns[1].notes[7] = [
        { step: 0, midi: 60, len: 3, vel: 0.52 }, { step: 0, midi: 64, len: 3, vel: 0.5 }, { step: 0, midi: 67, len: 3, vel: 0.5 }, { step: 0, midi: 71, len: 3, vel: 0.48 },
        { step: 6, midi: 60, len: 3, vel: 0.52 }, { step: 6, midi: 64, len: 3, vel: 0.5 }, { step: 6, midi: 67, len: 3, vel: 0.5 },
        { step: 10, midi: 59, len: 4, vel: 0.54 }, { step: 10, midi: 64, len: 4, vel: 0.52 }, { step: 10, midi: 67, len: 4, vel: 0.5 }
      ];

      p.patterns[2] = JSON.parse(JSON.stringify(p.patterns[0]));
      p.patterns[2].notes[6] = JSON.parse(JSON.stringify(p.patterns[1].notes[6]));
      p.patterns[2].notes[7] = JSON.parse(JSON.stringify(p.patterns[1].notes[7]));

      p.patterns[3].steps[0] = makeSteps([0, 4, 8, 12, 14]);
      p.patterns[3].steps[2] = makeSteps([12, 14, 15]);
      p.patterns[3].notes[7] = JSON.parse(JSON.stringify(p.patterns[1].notes[7]));

      p.song = [
        [true,  true,  false, false, false, false, true,  false],
        [false, true,  false, false, false, false, false, true ],
        [false, false, true,  true,  true,  true,  false, false],
        [false, false, false, false, false, false, true,  true ]
      ];
      return p;
    }

    if (presetId === '777_remix') {
      const p = this.createDefaultProject('777 HIGHS REMIX', 136);
      p.rootNote = 7; // G minor
      p.scale = 'minor';
      p.swing = 12;
      p.channels[5].name = '777 REESE';
      p.channels[5].instrument = 'bass_reese';
      p.channels[6].name = 'HIGHS SAW';
      p.channels[6].instrument = 'synth_lead';
      p.channels[7].name = 'CASINO BELL';
      p.channels[7].instrument = 'synth_keys';
      p.fx.drive = 0.16;
      p.fx.reverbMix = 0.30;

      p.patterns[0].steps[0] = makeSteps([0, 3, 8, 10, 14]);
      p.patterns[0].steps[1] = makeSteps([4, 12]);
      p.patterns[0].steps[2] = makeSteps([4, 12, 15]);
      p.patterns[0].steps[3] = makeSteps([0, 2, 4, 6, 7, 8, 10, 12, 13, 14, 15]);
      p.patterns[0].notes[5] = [
        { step: 0, midi: 43, len: 6, vel: 0.90 },
        { step: 8, midi: 46, len: 4, vel: 0.88 },
        { step: 12, midi: 41, len: 4, vel: 0.86 }
      ];
      p.patterns[1].notes[6] = [
        { step: 0, midi: 67, len: 2, vel: 0.78 }, { step: 2, midi: 70, len: 2, vel: 0.76 },
        { step: 4, midi: 74, len: 2, vel: 0.82 }, { step: 8, midi: 77, len: 4, vel: 0.86 },
        { step: 12, midi: 74, len: 2, vel: 0.78 }, { step: 14, midi: 70, len: 2, vel: 0.75 }
      ];
      p.patterns[2] = JSON.parse(JSON.stringify(p.patterns[0]));
      p.patterns[2].notes[6] = JSON.parse(JSON.stringify(p.patterns[1].notes[6]));
      p.patterns[3].steps[0] = makeSteps([0, 8]);
      p.patterns[3].notes[6] = JSON.parse(JSON.stringify(p.patterns[1].notes[6]));
      p.song = [
        [true, true, false, false, false, false, true, false],
        [false, true, false, false, false, false, false, true],
        [false, false, true, true, true, true, false, false],
        [false, false, false, false, false, false, true, true]
      ];
      return p;
    }

    if (presetId === 'galaga_remix') {
      const p = this.createDefaultProject('GALAGA REMIX', 142);
      p.rootNote = 2; // D minor
      p.scale = 'harmonic_minor';
      p.swing = 6;
      p.channels[5].name = 'VOID 808';
      p.channels[5].instrument = 'bass_808';
      p.channels[6].name = 'GALAGA NES';
      p.channels[6].instrument = 'synth_nes';
      p.channels[7].name = 'RAIDEN 303';
      p.channels[7].instrument = 'synth_acid';
      p.fx.drive = 0.20;
      p.fx.delayMix = 0.24;

      p.patterns[0].steps[0] = makeSteps([0, 4, 8, 12, 14]);
      p.patterns[0].steps[1] = makeSteps([4, 12]);
      p.patterns[0].steps[3] = makeSteps([0, 1, 2, 4, 6, 8, 9, 10, 12, 14, 15]);
      p.patterns[0].notes[5] = [
        { step: 0, midi: 38, len: 4, vel: 0.94 }, { step: 8, midi: 38, len: 4, vel: 0.90 }, { step: 12, midi: 45, len: 4, vel: 0.92 }
      ];
      p.patterns[1].notes[6] = [
        { step: 0, midi: 62, len: 1, vel: 0.78 }, { step: 2, midi: 65, len: 1, vel: 0.78 },
        { step: 4, midi: 69, len: 1, vel: 0.82 }, { step: 6, midi: 74, len: 2, vel: 0.86 },
        { step: 8, midi: 73, len: 2, vel: 0.82 }, { step: 10, midi: 69, len: 2, vel: 0.78 },
        { step: 12, midi: 65, len: 2, vel: 0.76 }, { step: 14, midi: 64, len: 2, vel: 0.78 }
      ];
      p.patterns[2] = JSON.parse(JSON.stringify(p.patterns[0]));
      p.patterns[2].notes[6] = JSON.parse(JSON.stringify(p.patterns[1].notes[6]));
      p.patterns[3].steps[2] = makeSteps([4, 8, 12, 14, 15]);
      p.song = [
        [true, true, false, false, false, false, true, false],
        [false, true, false, false, false, false, false, true],
        [false, false, true, true, true, true, false, false],
        [false, false, false, false, false, false, true, true]
      ];
      return p;
    }

    if (presetId === 'night_shift') {
      const p = this.createDefaultProject('NIGHT SHIFT', 140);
      p.rootNote = 9; // A minor
      p.scale = 'minor';
      p.swing = 14;
      p.channels[5].name = 'REESE BASS';
      p.channels[5].instrument = 'bass_reese';
      p.channels[6].name = 'ACID 303';
      p.channels[6].instrument = 'synth_acid';
      p.channels[7].name = 'TRAP KEYS';
      p.channels[7].instrument = 'synth_keys';
      p.fx.drive = 0.18;
      p.fx.reverbMix = 0.28;
      p.fx.delayMix = 0.22;

      // P1: Dark Trap Drums
      p.patterns[0].steps[0] = makeSteps([0, 3, 6, 10, 14]);
      p.patterns[0].steps[1] = makeSteps([4, 12]);
      p.patterns[0].steps[2] = makeSteps([12]);
      p.patterns[0].steps[3] = makeSteps([0, 2, 4, 6, 7, 8, 10, 11, 12, 14, 15]);
      p.patterns[0].steps[4] = makeSteps([2, 14]);
      p.patterns[0].notes[5] = [
        { step: 0, midi: 33, len: 6, vel: 0.9 },
        { step: 6, midi: 36, len: 4, vel: 0.85 },
        { step: 10, midi: 31, len: 6, vel: 0.92 }
      ];

      // P2: Acid & Keys
      p.patterns[1].notes[6] = [
        { step: 0, midi: 45, len: 2, vel: 0.78 }, { step: 3, midi: 48, len: 1, vel: 0.7 },
        { step: 6, midi: 52, len: 2, vel: 0.85 }, { step: 8, midi: 45, len: 2, vel: 0.78 },
        { step: 11, midi: 50, len: 1, vel: 0.75 }, { step: 14, midi: 48, len: 2, vel: 0.82 }
      ];
      p.patterns[1].notes[7] = [
        { step: 0, midi: 57, len: 6, vel: 0.55 }, { step: 0, midi: 60, len: 6, vel: 0.5 }, { step: 0, midi: 64, len: 6, vel: 0.5 },
        { step: 8, midi: 55, len: 6, vel: 0.55 }, { step: 8, midi: 59, len: 6, vel: 0.5 }, { step: 8, midi: 62, len: 6, vel: 0.5 }
      ];

      // P3: Full Drop (copy P1 + P2 + extra kicks/claps)
      p.patterns[2] = JSON.parse(JSON.stringify(p.patterns[0]));
      p.patterns[2].steps[2] = makeSteps([4, 12]);
      p.patterns[2].notes[6] = JSON.parse(JSON.stringify(p.patterns[1].notes[6]));
      p.patterns[2].notes[7] = JSON.parse(JSON.stringify(p.patterns[1].notes[7]));

      // P4: Half-Time Bridge
      p.patterns[3].steps[0] = makeSteps([0, 10]);
      p.patterns[3].steps[2] = makeSteps([8]);
      p.patterns[3].steps[4] = makeSteps([4, 12]);
      p.patterns[3].notes[7] = JSON.parse(JSON.stringify(p.patterns[1].notes[7]));

      p.song = [
        [true,  true,  false, false, false, false, true,  false],
        [false, true,  false, false, false, false, false, true ],
        [false, false, true,  true,  true,  true,  false, false],
        [false, false, false, false, false, false, true,  true ]
      ];
      return p;
    }

    if (presetId === 'retrocade_house') {
      const p = this.createDefaultProject('RETROCADE 8-BIT', 128);
      p.rootNote = 0; // C minor
      p.scale = 'minor';
      p.swing = 6;
      p.channels[5].name = 'ACID 303';
      p.channels[5].instrument = 'synth_acid';
      p.channels[6].name = 'NES LEAD';
      p.channels[6].instrument = 'synth_nes';
      p.channels[7].name = 'CLUB KEYS';
      p.channels[7].instrument = 'synth_keys';
      p.fx.reverbMix = 0.25;
      p.fx.delayMix = 0.26;
      p.fx.delayDiv = '1/8';

      // P1: 4-on-the-floor Club Groove
      p.patterns[0].steps[0] = makeSteps([0, 4, 8, 12]);
      p.patterns[0].steps[1] = makeSteps([4, 12]);
      p.patterns[0].steps[2] = makeSteps([4, 12]);
      p.patterns[0].steps[3] = makeSteps([0, 1, 4, 5, 8, 9, 12, 13]);
      p.patterns[0].steps[4] = makeSteps([2, 6, 10, 14]);
      p.patterns[0].notes[5] = [
        { step: 2, midi: 36, len: 2, vel: 0.85 }, { step: 6, midi: 36, len: 2, vel: 0.82 },
        { step: 10, midi: 39, len: 2, vel: 0.88 }, { step: 14, midi: 43, len: 2, vel: 0.86 }
      ];

      // P2: 8-Bit Chiptune Hook
      p.patterns[1].notes[6] = [
        { step: 0, midi: 60, len: 2, vel: 0.72 }, { step: 2, midi: 63, len: 2, vel: 0.68 },
        { step: 4, midi: 67, len: 2, vel: 0.78 }, { step: 6, midi: 70, len: 2, vel: 0.72 },
        { step: 8, midi: 72, len: 4, vel: 0.85 }, { step: 12, midi: 67, len: 2, vel: 0.74 },
        { step: 14, midi: 63, len: 2, vel: 0.72 }
      ];
      p.patterns[1].notes[7] = [
        { step: 0, midi: 48, len: 3, vel: 0.52 }, { step: 0, midi: 55, len: 3, vel: 0.5 }, { step: 0, midi: 60, len: 3, vel: 0.5 },
        { step: 6, midi: 48, len: 3, vel: 0.5 },  { step: 6, midi: 55, len: 3, vel: 0.48 },
        { step: 10, midi: 51, len: 4, vel: 0.54 }, { step: 10, midi: 58, len: 4, vel: 0.52 }
      ];

      p.patterns[2] = JSON.parse(JSON.stringify(p.patterns[0]));
      p.patterns[2].notes[6] = JSON.parse(JSON.stringify(p.patterns[1].notes[6]));
      p.patterns[2].notes[7] = JSON.parse(JSON.stringify(p.patterns[1].notes[7]));

      p.patterns[3].steps[0] = makeSteps([0, 4, 8, 12, 14, 15]);
      p.patterns[3].steps[2] = makeSteps([12, 14, 15]);
      p.patterns[3].steps[4] = makeSteps([2, 6, 10]);

      p.song = [
        [true,  true,  false, false, false, false, false, true ],
        [false, true,  false, false, false, true,  false, false],
        [false, false, true,  true,  true,  true,  false, false],
        [false, false, false, false, false, false, true,  true ]
      ];
      return p;
    }

    if (presetId === 'blank') {
      return this.createDefaultProject('BLANK CANVAS', 130);
    }

    // Default: 'club_lowlife' (132 BPM Cyber-Trap / Club Anthem)
    const p = this.createDefaultProject('CLUB LOWLIFE', 132);
    p.rootNote = 0; // C minor
    p.scale = 'minor';
    p.swing = 10;
    p.fx.drive = 0.12;
    p.fx.reverbMix = 0.26;
    p.fx.delayMix = 0.20;

    // P1: Core Drums + 808 Bounce
    p.patterns[0].steps[0] = makeSteps([0, 6, 10]);
    p.patterns[0].steps[1] = makeSteps([4, 12]);
    p.patterns[0].steps[2] = makeSteps([4, 12]);
    p.patterns[0].steps[3] = makeSteps([0, 2, 4, 6, 8, 10, 12, 13, 14, 15]);
    p.patterns[0].steps[4] = makeSteps([2, 14]);
    p.patterns[0].notes[5] = [
      { step: 0,  midi: 36, len: 5, vel: 0.96 },
      { step: 6,  midi: 36, len: 3, vel: 0.88 },
      { step: 10, midi: 39, len: 4, vel: 0.92 },
      { step: 14, midi: 43, len: 2, vel: 0.84 }
    ];

    // P2: Cyber Lead + Neon Chord Stabs
    p.patterns[1].notes[6] = [
      { step: 0,  midi: 60, len: 3, vel: 0.72 },
      { step: 3,  midi: 63, len: 2, vel: 0.68 },
      { step: 6,  midi: 67, len: 3, vel: 0.80 },
      { step: 10, midi: 65, len: 2, vel: 0.72 },
      { step: 12, midi: 63, len: 2, vel: 0.74 },
      { step: 14, midi: 67, len: 2, vel: 0.78 }
    ];
    p.patterns[1].notes[7] = [
      { step: 0, midi: 48, len: 4, vel: 0.56 }, { step: 0, midi: 55, len: 4, vel: 0.52 }, { step: 0, midi: 63, len: 4, vel: 0.52 },
      { step: 8, midi: 51, len: 4, vel: 0.56 }, { step: 8, midi: 58, len: 4, vel: 0.52 }, { step: 8, midi: 67, len: 4, vel: 0.52 }
    ];

    // P3: Full Anthem Drop (P1 + P2 combined)
    p.patterns[2] = JSON.parse(JSON.stringify(p.patterns[0]));
    p.patterns[2].notes[6] = JSON.parse(JSON.stringify(p.patterns[1].notes[6]));
    p.patterns[2].notes[7] = JSON.parse(JSON.stringify(p.patterns[1].notes[7]));

    // P4: Breakdown / Riser
    p.patterns[3].steps[0] = makeSteps([0, 12, 14]);
    p.patterns[3].steps[2] = makeSteps([4, 12, 15]);
    p.patterns[3].steps[4] = makeSteps([0, 8]);
    p.patterns[3].notes[7] = JSON.parse(JSON.stringify(p.patterns[1].notes[7]));

    p.song = [
      [true,  true,  false, false, false, false, true,  false],
      [false, true,  false, false, false, false, false, true ],
      [false, false, true,  true,  true,  true,  false, false],
      [false, false, false, false, false, false, true,  true ]
    ];
    return p;
  },

  sanitizeProject(raw) {
    const fallback = this.buildPreset('club_lowlife');
    if (!raw || typeof raw !== 'object') return fallback;

    const validInstIds = new Set(this.INSTRUMENTS.map(i => i.id));
    const validScales = new Set(Object.keys(this.SCALES));
    const validDelayDivs = new Set(['1/8', '3/16', '1/4']);

    const out = this.createDefaultProject(
      typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 28) : 'CUSTOM BEAT',
      this.clamp(raw.bpm, 60, 200, 132)
    );
    out.swing = this.clamp(raw.swing, 0, 50, 8);
    out.rootNote = Math.floor(this.clamp(raw.rootNote, 0, 11, 0));
    out.scale = validScales.has(raw.scale) ? raw.scale : 'minor';

    if (raw.fx && typeof raw.fx === 'object') {
      out.fx.masterVol = this.clamp(raw.fx.masterVol, 0, 1.2, 0.85);
      out.fx.filterCutoff = this.clamp(raw.fx.filterCutoff, 200, 18000, 18000);
      out.fx.filterQ = this.clamp(raw.fx.filterQ, 0.5, 8.0, 0.8);
      out.fx.drive = this.clamp(raw.fx.drive, 0, 1.0, 0.08);
      out.fx.reverbMix = this.clamp(raw.fx.reverbMix, 0, 0.9, 0.24);
      out.fx.delayMix = this.clamp(raw.fx.delayMix, 0, 0.9, 0.18);
      out.fx.delayDiv = validDelayDivs.has(raw.fx.delayDiv) ? raw.fx.delayDiv : '3/16';
      out.fx.halfTime = !!raw.fx.halfTime;
    }

    if (Array.isArray(raw.channels)) {
      for (let c = 0; c < this.NUM_CHANNELS; c++) {
        const src = raw.channels[c];
        if (!src || typeof src !== 'object') continue;
        out.channels[c] = {
          id: c,
          name: typeof src.name === 'string' && src.name.trim() ? src.name.trim().slice(0, 14) : out.channels[c].name,
          instrument: validInstIds.has(src.instrument) ? src.instrument : out.channels[c].instrument,
          color: typeof src.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(src.color) ? src.color : out.channels[c].color,
          vol: this.clamp(src.vol, 0, 1.2, out.channels[c].vol),
          pan: this.clamp(src.pan, -1, 1, 0),
          reverb: this.clamp(src.reverb, 0, 1, out.channels[c].reverb),
          delay: this.clamp(src.delay, 0, 1, out.channels[c].delay),
          mute: !!src.mute,
          solo: !!src.solo
        };
      }
    }

    if (Array.isArray(raw.patterns)) {
      for (let p = 0; p < this.NUM_PATTERNS; p++) {
        const pSrc = raw.patterns[p];
        if (!pSrc || typeof pSrc !== 'object') continue;
        const cleanPat = this.createEmptyPattern();
        if (Array.isArray(pSrc.steps)) {
          for (let c = 0; c < this.NUM_CHANNELS; c++) {
            const row = pSrc.steps[c];
            if (!Array.isArray(row)) continue;
            for (let s = 0; s < this.NUM_STEPS; s++) {
              const v = Number(row[s]);
              cleanPat.steps[c][s] = Number.isFinite(v) && v > 0 ? this.clamp(v, 0, 1, 0.9) : 0;
            }
          }
        }
        if (Array.isArray(pSrc.notes)) {
          for (let c = 0; c < this.NUM_CHANNELS; c++) {
            const nList = pSrc.notes[c];
            if (!Array.isArray(nList)) continue;
            cleanPat.notes[c] = nList
              .filter(n => n && typeof n === 'object')
              .slice(0, 64)
              .map(n => ({
                step: Math.floor(this.clamp(n.step, 0, this.NUM_STEPS - 1, 0)),
                midi: Math.floor(this.clamp(n.midi, 24, 96, 60)),
                len: Math.floor(this.clamp(n.len, 1, 16, 2)),
                vel: this.clamp(n.vel, 0.1, 1.0, 0.78)
              }));
          }
        }
        out.patterns[p] = cleanPat;
      }
    }

    if (Array.isArray(raw.song)) {
      for (let p = 0; p < this.NUM_PATTERNS; p++) {
        const row = raw.song[p];
        if (!Array.isArray(row)) continue;
        for (let b = 0; b < this.NUM_BARS; b++) {
          out.song[p][b] = !!row[b];
        }
      }
    }

    return out;
  },

  ensureProject() {
    if (!this.project) {
      this.project = this.loadProject() || this.buildPreset('club_lowlife');
    }
    return this.project;
  },

  loadPreset(presetId) {
    this._activePresetId = presetId || 'club_lowlife';
    this.project = this.buildPreset(this._activePresetId);
    this.applyFxState();
    return this.project;
  },

  saveProject(slotIdx = this.activeSlot) {
    try {
      const sIdx = Math.max(0, Math.min(3, Number(slotIdx) || 0));
      this.activeSlot = sIdx;
      const proj = this.ensureProject();
      const key = sIdx === 0 ? this.STORAGE_KEY : `${this.STORAGE_KEY}_slot${sIdx}`;
      const payload = JSON.stringify({
        savedAt: Date.now(),
        presetId: this._activePresetId,
        project: proj
      });
      if (typeof localStorage !== 'undefined' && localStorage) {
        localStorage.setItem(key, payload);
        return true;
      }
    } catch (e) {
      console.warn('DAW saveProject error:', e);
    }
    return false;
  },

  hasSavedSlot(slotIdx) {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) return false;
      const sIdx = Math.max(0, Math.min(3, Number(slotIdx) || 0));
      const key = sIdx === 0 ? this.STORAGE_KEY : `${this.STORAGE_KEY}_slot${sIdx}`;
      return !!localStorage.getItem(key);
    } catch (_) {
      return false;
    }
  },

  loadProject(slotIdx = this.activeSlot) {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) return null;
      const sIdx = Math.max(0, Math.min(3, Number(slotIdx) || 0));
      this.activeSlot = sIdx;
      const key = sIdx === 0 ? this.STORAGE_KEY : `${this.STORAGE_KEY}_slot${sIdx}`;
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      this._activePresetId = typeof parsed.presetId === 'string' ? parsed.presetId : 'custom';
      return this.sanitizeProject(parsed.project || parsed);
    } catch (e) {
      console.warn('DAW loadProject recovery (corrupt save ignored):', e);
      return null;
    }
  },

  // =========================================================================
  // WEB AUDIO CONTEXT, BUFFERS & MASTER FX BUS (LIVE + OFFLINE)
  // =========================================================================
  // Synchronous iOS/Android gesture unlock — MUST be called directly in tap/click handler
  unlockSync() {
    try {
      if (!this.ctx) {
        if (typeof window !== 'undefined' && window.AudioEngine && AudioEngine.ctx) {
          this.ctx = AudioEngine.ctx;
        } else {
          const AudioCtx = (typeof window !== 'undefined') ? (window.AudioContext || window.webkitAudioContext) : null;
          if (!AudioCtx) return null;
          this.ctx = new AudioCtx();
        }
      }
      if (!this.liveBus && this.ctx) {
        this.liveBus = this.buildMasterBus(this.ctx, this.ensureProject().fx, true);
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.iosUnlocked && this.ctx && typeof this.ctx.createBuffer === 'function') {
        const buf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.ctx.destination);
        src.start(0);
        this.iosUnlocked = true;
      }
      return this.ctx;
    } catch (e) {
      console.warn('DAW unlockSync error:', e);
      return null;
    }
  },

  async ensureAudio() {
    try {
      this.unlockSync();
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this.applyFxState();
      return this.ctx;
    } catch (e) {
      console.warn('DAW ensureAudio error:', e);
      return null;
    }
  },

  createNoiseBuffer(ctx) {
    if (ctx && this.noiseBufferCache.has(ctx)) {
      return this.noiseBufferCache.get(ctx);
    }
    const sr = ctx.sampleRate || this.SAMPLE_RATE;
    const len = Math.max(1024, Math.floor(sr * 1.2));
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    if (ctx) this.noiseBufferCache.set(ctx, buf);
    return buf;
  },

  createReverbImpulse(ctx, durationSec = 1.7, decay = 2.4) {
    if (ctx && this.reverbBufferCache.has(ctx)) {
      return this.reverbBufferCache.get(ctx);
    }
    const sr = ctx.sampleRate || this.SAMPLE_RATE;
    const len = Math.max(1024, Math.floor(sr * durationSec));
    const impulse = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.6;
      }
    }
    if (ctx) this.reverbBufferCache.set(ctx, impulse);
    return impulse;
  },

  makeDriveCurve(amount = 0.1) {
    const k = this.clamp(amount, 0, 1, 0) * 65;
    const samples = 256;
    const curve = new Float32Array(samples);
    if (k < 0.01) {
      for (let i = 0; i < samples; i++) curve[i] = (i * 2) / samples - 1;
      return curve;
    }
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  },

  buildMasterBus(ctx, fxState, isLive = false) {
    const fx = fxState || this.ensureProject().fx;
    const bpm = this.ensureProject().bpm || 132;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 1.0;

    // Reverb Send Bus
    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 1.0;
    const convolver = ctx.createConvolver();
    convolver.buffer = this.createReverbImpulse(ctx, 1.7, 2.4);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = this.clamp(fx.reverbMix, 0, 0.9, 0.24);
    reverbSend.connect(convolver);
    convolver.connect(reverbReturn);

    // Tempo-Synced Stereo Delay Bus (Feedback strictly clamped <= 0.72)
    const delaySend = ctx.createGain();
    delaySend.gain.value = 1.0;
    const delayNode = ctx.createDelay(2.0);
    const delaySec = this.clamp((60 / bpm) * this.getDelayDivBeats(fx.delayDiv), 0.08, 1.5, 0.34);
    delayNode.delayTime.value = delaySec;
    const delayFb = ctx.createGain();
    delayFb.gain.value = 0.42;
    const delayTone = ctx.createBiquadFilter();
    delayTone.type = 'lowpass';
    delayTone.frequency.value = 3400;
    const delayReturn = ctx.createGain();
    delayReturn.gain.value = this.clamp(fx.delayMix, 0, 0.9, 0.18);

    delaySend.connect(delayNode);
    delayNode.connect(delayTone);
    delayTone.connect(delayFb);
    delayFb.connect(delayNode);
    delayTone.connect(delayReturn);

    // Master Filter -> Soft-Clip Drive -> Limiter Compressor -> Master Gain
    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = this.clamp(fx.filterCutoff, 200, 18000, 18000);
    masterFilter.Q.value = this.clamp(fx.filterQ, 0.5, 8.0, 0.8);

    const driveNode = ctx.createWaveShaper();
    driveNode.curve = this.makeDriveCurve(fx.drive || 0);
    driveNode.oversample = '2x';

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 8;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.12;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.clamp(fx.masterVol, 0, 1.2, 0.85);

    dryGain.connect(masterFilter);
    reverbReturn.connect(masterFilter);
    delayReturn.connect(masterFilter);
    masterFilter.connect(driveNode);
    driveNode.connect(limiter);
    limiter.connect(masterGain);

    let analyser = null;
    if (isLive && typeof ctx.createAnalyser === 'function') {
      analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);
      this.analyser = analyser;
      this.freqData = new Uint8Array(analyser.frequencyBinCount);
    } else {
      masterGain.connect(ctx.destination);
    }

    return {
      dryGain,
      reverbSend,
      reverbReturn,
      delaySend,
      delayNode,
      delayFb,
      delayReturn,
      masterFilter,
      driveNode,
      limiter,
      masterGain,
      analyser
    };
  },

  applyFxState() {
    if (!this.ctx || !this.liveBus) return;
    try {
      const fx = this.ensureProject().fx;
      const now = this.ctx.currentTime;
      const bpm = this.ensureProject().bpm || 132;
      const delaySec = this.clamp((60 / bpm) * this.getDelayDivBeats(fx.delayDiv), 0.08, 1.5, 0.34);

      this.liveBus.masterGain.gain.setTargetAtTime(this.clamp(fx.masterVol, 0, 1.2, 0.85), now, 0.02);
      this.liveBus.masterFilter.frequency.setTargetAtTime(this.clamp(fx.filterCutoff, 200, 18000, 18000), now, 0.02);
      this.liveBus.masterFilter.Q.setTargetAtTime(this.clamp(fx.filterQ, 0.5, 8.0, 0.8), now, 0.02);
      this.liveBus.reverbReturn.gain.setTargetAtTime(this.clamp(fx.reverbMix, 0, 0.9, 0.24), now, 0.02);
      this.liveBus.delayReturn.gain.setTargetAtTime(this.clamp(fx.delayMix, 0, 0.9, 0.18), now, 0.02);
      this.liveBus.delayNode.delayTime.setTargetAtTime(delaySec, now, 0.04);
      this.liveBus.delayFb.gain.setTargetAtTime(0.42, now, 0.02);
      this.liveBus.driveNode.curve = this.makeDriveCurve(fx.drive || 0);
    } catch (e) {
      console.warn('DAW applyFxState error:', e);
    }
  },

  // =========================================================================
  // UNIFIED VOICE SYNTHESIS (12 INSTRUMENTS + CUSTOM SAMPLE PLAYBACK)
  // =========================================================================
  isChannelAudible(channelIdx) {
    const chs = this.ensureProject().channels;
    const ch = chs[channelIdx];
    if (!ch) return false;
    const anySolo = chs.some(c => c.solo);
    if (anySolo) return !!ch.solo;
    return !ch.mute;
  },

  triggerVoice(ctx, bus, channel, midiNote, time, durationSec = 0.22, velocity = 0.9, customBuffer = null) {
    if (!ctx || !bus || !channel) return;
    try {
      const t = Math.max(ctx.currentTime || 0, Number.isFinite(time) ? time : 0);
      const vel = this.clamp(velocity, 0.05, 1.0, 0.85);
      const vol = this.clamp(channel.vol, 0, 1.2, 0.8) * vel;
      if (vol <= 0.001) return;

      const dur = this.clamp(durationSec, 0.04, 4.0, 0.22);
      const inst = channel.instrument || 'kick_808';
      const meta = this.getInstrumentMeta(inst);
      const noteMidi = Number.isFinite(midiNote) ? midiNote : meta.defaultMidi;
      const freq = this.midiToFreq(noteMidi);

      // Per-voice output stage: Pan + Dry + Reverb/Delay Sends
      const voiceOut = ctx.createGain();
      voiceOut.gain.setValueAtTime(vol, t);

      let panNode = voiceOut;
      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(this.clamp(channel.pan, -1, 1, 0), t);
        voiceOut.connect(p);
        panNode = p;
      }

      panNode.connect(bus.dryGain);
      const revAmt = this.clamp(channel.reverb, 0, 1, 0);
      if (revAmt > 0.01) {
        const rSend = ctx.createGain();
        rSend.gain.setValueAtTime(revAmt, t);
        panNode.connect(rSend);
        rSend.connect(bus.reverbSend);
      }
      const delAmt = this.clamp(channel.delay, 0, 1, 0);
      if (delAmt > 0.01) {
        const dSend = ctx.createGain();
        dSend.gain.setValueAtTime(delAmt, t);
        panNode.connect(dSend);
        dSend.connect(bus.delaySend);
      }

      // Custom User Sample Playback (Pitched relative to C4 / MIDI 60)
      if (customBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = customBuffer;
        if (meta.melodic) {
          src.playbackRate.setValueAtTime(Math.pow(2, (noteMidi - 60) / 12), t);
        }
        const g = ctx.createGain();
        g.gain.setValueAtTime(1.0, t);
        const maxLen = Math.min(4.0, customBuffer.duration || dur);
        g.gain.setValueAtTime(1.0, t + Math.max(0.02, maxLen - 0.03));
        g.gain.exponentialRampToValueAtTime(0.0001, t + maxLen);
        src.connect(g);
        g.connect(voiceOut);
        src.start(t);
        src.stop(t + maxLen + 0.02);
        return;
      }

      // 12 Pure Web Audio Stock Instruments
      if (inst === 'kick_808') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(158, t);
        osc.frequency.exponentialRampToValueAtTime(44, t + 0.11);
        g.gain.setValueAtTime(0.95, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
        osc.connect(g);
        g.connect(voiceOut);
        osc.start(t);
        osc.stop(t + 0.36);

        // Punchy click transient
        const click = ctx.createOscillator();
        const cg = ctx.createGain();
        click.type = 'triangle';
        click.frequency.setValueAtTime(480, t);
        click.frequency.exponentialRampToValueAtTime(90, t + 0.02);
        cg.gain.setValueAtTime(0.32, t);
        cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
        click.connect(cg);
        cg.connect(voiceOut);
        click.start(t);
        click.stop(t + 0.03);
      } else if (inst === 'snare_trap') {
        const noise = ctx.createBufferSource();
        noise.buffer = this.createNoiseBuffer(ctx);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(1400, t);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.65, t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        noise.connect(hp);
        hp.connect(ng);
        ng.connect(voiceOut);
        noise.start(t);
        noise.stop(t + 0.18);

        const body = ctx.createOscillator();
        const bg = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(215, t);
        body.frequency.exponentialRampToValueAtTime(102, t + 0.08);
        bg.gain.setValueAtTime(0.55, t);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.10);
        body.connect(bg);
        bg.connect(voiceOut);
        body.start(t);
        body.stop(t + 0.12);
      } else if (inst === 'clap_808') {
        const offsets = [0, 0.011, 0.022];
        offsets.forEach((off, idx) => {
          const src = ctx.createBufferSource();
          src.buffer = this.createNoiseBuffer(ctx);
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1350, t + off);
          bp.Q.setValueAtTime(1.4, t + off);
          const g = ctx.createGain();
          const tail = idx === 2 ? 0.15 : 0.025;
          g.gain.setValueAtTime(idx === 2 ? 0.7 : 0.45, t + off);
          g.gain.exponentialRampToValueAtTime(0.0001, t + off + tail);
          src.connect(bp);
          bp.connect(g);
          g.connect(voiceOut);
          src.start(t + off);
          src.stop(t + off + tail + 0.02);
        });
      } else if (inst === 'hat_closed' || inst === 'hat_open') {
        const isOpen = inst === 'hat_open';
        const decay = isOpen ? 0.28 : 0.042;
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer(ctx);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(isOpen ? 6500 : 7600, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(isOpen ? 0.36 : 0.32, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        src.connect(hp);
        hp.connect(g);
        g.connect(voiceOut);
        src.start(t);
        src.stop(t + decay + 0.02);

        const metal = ctx.createOscillator();
        const mg = ctx.createGain();
        metal.type = 'square';
        metal.frequency.setValueAtTime(isOpen ? 5800 : 8200, t);
        mg.gain.setValueAtTime(0.055, t);
        mg.gain.exponentialRampToValueAtTime(0.0001, t + decay * 0.7);
        metal.connect(mg);
        mg.connect(voiceOut);
        metal.start(t);
        metal.stop(t + decay + 0.01);
      } else if (inst === 'perc_tom') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(Math.max(120, freq * 2.2), t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(70, freq * 0.9), t + 0.13);
        g.gain.setValueAtTime(0.7, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc.connect(g);
        g.connect(voiceOut);
        osc.start(t);
        osc.stop(t + 0.18);
      } else if (inst === 'bass_808') {
        const endT = t + Math.max(0.28, dur * 1.15);
        const osc = ctx.createOscillator();
        const harm = ctx.createOscillator();
        const hg = ctx.createGain();
        const g = ctx.createGain();
        const lp = ctx.createBiquadFilter();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 1.55, t);
        osc.frequency.exponentialRampToValueAtTime(freq, t + 0.045);

        harm.type = 'triangle';
        harm.frequency.setValueAtTime(freq * 2, t);
        hg.gain.setValueAtTime(0.22, t);

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420, t);

        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.88, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, endT);

        osc.connect(lp);
        harm.connect(hg);
        hg.connect(lp);
        lp.connect(g);
        g.connect(voiceOut);
        osc.start(t);
        harm.start(t);
        osc.stop(endT + 0.03);
        harm.stop(endT + 0.03);
      } else if (inst === 'bass_reese') {
        const endT = t + Math.max(0.2, dur);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(920, t);
        lp.frequency.exponentialRampToValueAtTime(260, endT);
        lp.Q.setValueAtTime(3.2, t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.42, t + 0.015);
        g.gain.setValueAtTime(0.38, Math.max(t + 0.02, endT - 0.05));
        g.gain.exponentialRampToValueAtTime(0.0001, endT);

        lp.connect(g);
        g.connect(voiceOut);

        [-11, 11].forEach(det => {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, t);
          osc.detune.setValueAtTime(det, t);
          osc.connect(lp);
          osc.start(t);
          osc.stop(endT + 0.03);
        });
      } else if (inst === 'synth_lead') {
        const endT = t + Math.max(0.14, dur);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(3600, t);
        lp.frequency.exponentialRampToValueAtTime(900, endT);
        lp.Q.setValueAtTime(2.6, t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.26, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, endT + 0.06);

        lp.connect(g);
        g.connect(voiceOut);

        [-10, 0, 10].forEach(det => {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, t);
          osc.detune.setValueAtTime(det, t);
          osc.connect(lp);
          osc.start(t);
          osc.stop(endT + 0.08);
        });
      } else if (inst === 'synth_keys') {
        const endT = t + Math.max(0.26, dur * 1.15);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.36, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, endT + 0.14);

        const osc1 = ctx.createOscillator();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, t);

        const osc2 = ctx.createOscillator();
        const og2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2, t);
        og2.gain.setValueAtTime(0.18, t);
        og2.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

        osc1.connect(g);
        osc2.connect(og2);
        og2.connect(g);
        g.connect(voiceOut);

        osc1.start(t);
        osc2.start(t);
        osc1.stop(endT + 0.16);
        osc2.stop(endT + 0.16);
      } else if (inst === 'synth_acid') {
        const endT = t + Math.max(0.14, dur);
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.setValueAtTime(9.0, t);
        lp.frequency.setValueAtTime(Math.min(4800, freq * 8), t);
        lp.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 1.4), endT);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.45, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, endT + 0.04);

        osc.connect(lp);
        lp.connect(g);
        g.connect(voiceOut);
        osc.start(t);
        osc.stop(endT + 0.06);
      } else if (inst === 'synth_nes') {
        const endT = t + Math.max(0.10, dur);
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.24, t + 0.004);
        g.gain.setValueAtTime(0.20, Math.max(t + 0.01, endT - 0.03));
        g.gain.exponentialRampToValueAtTime(0.0001, endT + 0.02);
        osc.connect(g);
        g.connect(voiceOut);
        osc.start(t);
        osc.stop(endT + 0.04);
      }
    } catch (e) {
      console.warn('DAW triggerVoice error:', e);
    }
  },

  async audition(channelIdx, midiNote = null, durationSec = 0.25) {
    this.unlockSync();
    const ctx = await this.ensureAudio();
    if (!ctx || !this.liveBus) return;
    const ch = this.ensureProject().channels[channelIdx];
    if (!ch) return;
    const meta = this.getInstrumentMeta(ch.instrument);
    const note = Number.isFinite(midiNote) ? midiNote : meta.defaultMidi;
    this.triggerVoice(ctx, this.liveBus, ch, note, ctx.currentTime + 0.005, durationSec, 0.92, this.customSamples[channelIdx]);
  },

  async loadCustomSample(channelIdx, file) {
    if (!file) return { ok: false, error: 'No file selected' };
    try {
      const ctx = await this.ensureAudio();
      if (!ctx) return { ok: false, error: 'Audio unavailable' };
      const arr = await file.arrayBuffer();
      const buf = await ctx.decodeAudioData(arr);
      this.customSamples[channelIdx] = buf;
      this.customSampleNames[channelIdx] = (file.name || 'SAMPLE').replace(/\.[^/.]+$/, '').slice(0, 14).toUpperCase();
      return { ok: true, name: this.customSampleNames[channelIdx] };
    } catch (e) {
      console.warn('Custom sample decode failed:', e);
      return { ok: false, error: 'Unsupported audio file' };
    }
  },

  clearCustomSample(channelIdx) {
    this.customSamples[channelIdx] = null;
    this.customSampleNames[channelIdx] = '';
  },

  // =========================================================================
  // SAMPLE-ACCURATE LOOKAHEAD SCHEDULER (PATTERN & SONG MODE)
  // =========================================================================
  getStepDurationSec() {
    const proj = this.ensureProject();
    const bpm = this.clamp(proj.bpm, 60, 200, 132);
    const base = 60 / bpm / 4;
    return proj.fx.halfTime ? base * 2 : base;
  },

  getActiveSongBars() {
    const proj = this.ensureProject();
    let lastActive = 0;
    for (let b = 0; b < this.NUM_BARS; b++) {
      for (let p = 0; p < this.NUM_PATTERNS; p++) {
        if (proj.song[p][b]) lastActive = b;
      }
    }
    return lastActive + 1;
  },

  scheduleStep(stepIndex, barIndex, audioTime, stepDurSec, ctx = this.ctx, bus = this.liveBus, mode = this.mode) {
    if (!ctx || !bus) return;
    const proj = this.ensureProject();
    const swingRatio = this.clamp(proj.swing, 0, 50, 0) / 100;
    const swingOffset = (stepIndex % 2 === 1) ? stepDurSec * swingRatio * 0.65 : 0;
    const t = audioTime + swingOffset;

    const patternIndices = [];
    if (mode === 'song') {
      for (let p = 0; p < this.NUM_PATTERNS; p++) {
        if (proj.song[p] && proj.song[p][barIndex]) patternIndices.push(p);
      }
    } else {
      patternIndices.push(this.activePattern);
    }

    patternIndices.forEach(patIdx => {
      const pat = proj.patterns[patIdx];
      if (!pat) return;
      for (let c = 0; c < this.NUM_CHANNELS; c++) {
        if (!this.isChannelAudible(c)) continue;
        const ch = proj.channels[c];
        const meta = this.getInstrumentMeta(ch.instrument);
        const buf = this.customSamples[c];

        // Channel Rack 16-step hit
        const stepVel = pat.steps[c] ? pat.steps[c][stepIndex] : 0;
        if (stepVel > 0) {
          this.triggerVoice(ctx, bus, ch, meta.defaultMidi, t, stepDurSec * 1.4, stepVel, buf);
        }

        // Piano Roll polyphonic notes
        const noteList = pat.notes[c];
        if (Array.isArray(noteList)) {
          for (let i = 0; i < noteList.length; i++) {
            const n = noteList[i];
            if (n && n.step === stepIndex) {
              this.triggerVoice(ctx, bus, ch, n.midi, t, Math.max(0.08, stepDurSec * (n.len || 1) * 0.96), n.vel || 0.8, buf);
            }
          }
        }
      }
    });
  },

  start() {
    const ctx = this.unlockSync();
    if (!ctx) return false;
    if (this.isPlaying) return true;

    this.applyFxState();
    this.isPlaying = true;
    this.currentStep = 0;
    this.currentBar = 0;
    this.visualQueue = [];
    this.nextNoteTime = ctx.currentTime + 0.02;

    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
    this._schedulerTick();
    this.schedulerTimer = setInterval(() => this._schedulerTick(), this.lookaheadMs);
    return true;
  },

  stop() {
    this.isPlaying = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.visualQueue = [];
    this.visualStep = -1;
    this.visualBar = -1;
    if (typeof this._onTransportStop === 'function') this._onTransportStop();
  },

  _schedulerTick() {
    if (!this.isPlaying || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const stepDur = this.getStepDurationSec();
    let safety = 0;
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadSec && safety < 16) {
      this.scheduleStep(this.currentStep, this.currentBar, this.nextNoteTime, stepDur, this.ctx, this.liveBus, this.mode);
      this.visualQueue.push({ step: this.currentStep, bar: this.currentBar, time: this.nextNoteTime });
      if (this.visualQueue.length > 32) this.visualQueue.shift();

      this.nextNoteTime += stepDur;
      this.currentStep++;
      if (this.currentStep >= this.NUM_STEPS) {
        this.currentStep = 0;
        if (this.mode === 'song') {
          const totalBars = Math.max(1, this.getActiveSongBars());
          this.currentBar = (this.currentBar + 1) % totalBars;
        }
      }
      safety++;
    }
  },

  pollVisualPosition() {
    if (!this.isPlaying || !this.ctx) {
      return { step: -1, bar: -1 };
    }
    const now = this.ctx.currentTime;
    while (this.visualQueue.length > 0 && this.visualQueue[0].time <= now) {
      const evt = this.visualQueue.shift();
      this.visualStep = evt.step;
      this.visualBar = evt.bar;
    }
    return { step: this.visualStep, bar: this.visualBar };
  },

  getSpectrumBins() {
    const out = new Array(16).fill(0);
    if (!this.analyser || !this.freqData) return out;
    this.analyser.getByteFrequencyData(this.freqData);
    for (let i = 0; i < 16; i++) {
      out[i] = (this.freqData[i] || 0) / 255;
    }
    return out;
  },

  // =========================================================================
  // REAL 16-BIT STEREO RIFF/WAVE ENCODER & OFFLINE AUDIO EXPORT
  // =========================================================================
  encodeWav(audioBuffer) {
    const numChannels = Math.min(2, Math.max(1, audioBuffer.numberOfChannels || 1));
    const sampleRate = audioBuffer.sampleRate || this.SAMPLE_RATE;
    const length = audioBuffer.length || 0;
    const bytesPerSample = 2;
    const blockAlign = numChannels * bytesPerSample;
    const dataSize = length * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    const chans = [];
    for (let c = 0; c < numChannels; c++) chans.push(audioBuffer.getChannelData(c));

    let offset = 44;
    for (let i = 0; i < length; i++) {
      for (let c = 0; c < numChannels; c++) {
        let s = chans[c][i];
        if (!Number.isFinite(s)) s = 0;
        s = Math.max(-1, Math.min(1, s));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        offset += 2;
      }
    }
    return buffer;
  },

  async exportWav() {
    const OfflineCtx = (typeof window !== 'undefined') ? (window.OfflineAudioContext || window.webkitOfflineAudioContext) : null;
    if (!OfflineCtx) throw new Error('OfflineAudioContext unsupported on this browser');

    const proj = this.ensureProject();
    const stepDur = this.getStepDurationSec();
    const barsToRender = this.mode === 'song' ? Math.max(1, Math.min(this.NUM_BARS, this.getActiveSongBars())) : 2;
    const totalSteps = barsToRender * this.NUM_STEPS;
    const tailSec = 1.5;
    const durationSec = totalSteps * stepDur + tailSec;
    const totalFrames = Math.ceil(durationSec * this.SAMPLE_RATE);

    const offline = new OfflineCtx(2, totalFrames, this.SAMPLE_RATE);
    const bus = this.buildMasterBus(offline, proj.fx, false);

    for (let b = 0; b < barsToRender; b++) {
      for (let s = 0; s < this.NUM_STEPS; s++) {
        const t = (b * this.NUM_STEPS + s) * stepDur;
        this.scheduleStep(s, b, t, stepDur, offline, bus, this.mode);
      }
    }

    const rendered = await offline.startRendering();
    const wavBytes = this.encodeWav(rendered);
    const blob = new Blob([wavBytes], { type: 'audio/wav' });
    const safeName = (proj.name || 'lowlife-beat').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lowlife-beat';
    const filename = `${safeName}-${Math.round(proj.bpm)}bpm.wav`;
    return { blob, filename, durationSec };
  },

  // =========================================================================
  // 1-TAP SHAREABLE BEAT LINKS (?beat=...)
  // =========================================================================
  encodeBeatToToken() {
    try {
      const proj = this.ensureProject();
      const json = JSON.stringify(proj);
      const bytes = new TextEncoder().encode(json);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) {
      console.warn('Beat encode error:', e);
      return '';
    }
  },

  decodeBeatToken(token) {
    try {
      if (!token || typeof token !== 'string' || token.length > 28000) return null;
      const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json);
      return this.sanitizeProject(parsed);
    } catch (e) {
      console.warn('Beat decode error:', e);
      return null;
    }
  },

  getShareUrl() {
    const token = this.encodeBeatToToken();
    if (!token || typeof window === 'undefined' || !window.location) return '';
    const base = window.location.origin + window.location.pathname;
    return `${base}?beat=${token}`;
  },

  loadBeatFromUrl() {
    try {
      if (typeof window === 'undefined' || !window.location || !window.location.search) return false;
      const params = new URLSearchParams(window.location.search);
      const token = params.get('beat');
      if (!token) return false;
      const decoded = this.decodeBeatToken(token);
      if (!decoded) return false;
      this.project = decoded;
      this._activePresetId = 'custom';
      return true;
    } catch (e) {
      return false;
    }
  }
};

window.DawEngine = DawEngine;
