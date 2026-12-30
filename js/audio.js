// ============ EMBERFALL — procedural audio (SFX + music via WebAudio) ============
"use strict";

const AudioSys = {
  ctx: null,
  master: null,
  sfxGain: null,
  musGain: null,
  muted: false,
  unlocked: false,

  // music sequencer state
  track: null,          // current track id
  pattern: null,
  stepDur: 0,
  nextStepTime: 0,
  stepIndex: 0,
  timer: null,

  // ---------- setup ----------
  unlock() {
    if (this.unlocked && this.ctx && this.ctx.state === "running") return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.9;
        this.master.connect(this.ctx.destination);
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.55;
        this.sfxGain.connect(this.master);
        this.musGain = this.ctx.createGain();
        this.musGain.gain.value = 0.30;
        this.musGain.connect(this.master);
        this.unlocked = true;
        this.timer = setInterval(() => this._schedule(), 90);
        if (this._queuedTrack) this.playMusic(this._queuedTrack);
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    } catch (e) { /* audio unsupported — game still runs */ }
  },

  // ---------- primitives ----------
  tone({ freq = 440, dur = 0.15, type = "sine", vol = 0.3, slide = 0, attack = 0.005, when = 0, dest = null }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },

  noise({ dur = 0.2, vol = 0.25, freq = 1200, q = 1, type = "bandpass", when = 0, slideTo = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxGain);
    src.start(t0);
  },

  // ---------- SFX ----------
  sfx: {
    sword()   { AudioSys.noise({ dur: 0.12, vol: 0.28, freq: 2600, slideTo: 600, type: "highpass" }); },
    hit()     { AudioSys.noise({ dur: 0.1, vol: 0.3, freq: 700, slideTo: 180 }); AudioSys.tone({ freq: 160, dur: 0.08, type: "square", vol: 0.12, slide: -80 }); },
    hurt()    { AudioSys.tone({ freq: 200, dur: 0.18, type: "sawtooth", vol: 0.22, slide: -120 }); AudioSys.noise({ dur: 0.1, vol: 0.15, freq: 400 }); },
    die()     { AudioSys.tone({ freq: 300, dur: 0.7, type: "sawtooth", vol: 0.2, slide: -260 }); },
    coin()    { AudioSys.tone({ freq: 988, dur: 0.07, type: "square", vol: 0.16 }); AudioSys.tone({ freq: 1319, dur: 0.16, type: "square", vol: 0.16, when: 0.07 }); },
    heart()   { AudioSys.tone({ freq: 660, dur: 0.12, type: "sine", vol: 0.22 }); AudioSys.tone({ freq: 880, dur: 0.2, type: "sine", vol: 0.2, when: 0.1 }); },
    potion()  { AudioSys.tone({ freq: 500, dur: 0.1, type: "sine", vol: 0.2, slide: -200 }); AudioSys.tone({ freq: 420, dur: 0.12, type: "sine", vol: 0.18, when: 0.1, slide: -150 }); },
    key()     { AudioSys.tone({ freq: 740, dur: 0.1, type: "triangle", vol: 0.22 }); AudioSys.tone({ freq: 1109, dur: 0.1, type: "triangle", vol: 0.22, when: 0.09 }); AudioSys.tone({ freq: 1480, dur: 0.22, type: "triangle", vol: 0.22, when: 0.18 }); },
    chest()   { AudioSys.noise({ dur: 0.2, vol: 0.2, freq: 300, type: "lowpass" }); AudioSys.tone({ freq: 587, dur: 0.1, type: "triangle", vol: 0.18, when: 0.12 }); AudioSys.tone({ freq: 784, dur: 0.2, type: "triangle", vol: 0.18, when: 0.2 }); },
    roll()    { AudioSys.noise({ dur: 0.16, vol: 0.16, freq: 900, slideTo: 300 }); },
    levelup() { [523, 659, 784, 1047].forEach((f, i) => AudioSys.tone({ freq: f, dur: 0.16, type: "triangle", vol: 0.2, when: i * 0.09 })); },
    quest()   { [392, 523, 659].forEach((f, i) => AudioSys.tone({ freq: f, dur: 0.22, type: "triangle", vol: 0.2, when: i * 0.12 })); },
    save()     { [660, 880, 1100, 1320].forEach((f, i) => AudioSys.tone({ freq: f, dur: 0.3, type: "sine", vol: 0.14, when: i * 0.07 })); },
    dialog()  { AudioSys.tone({ freq: 620 + Math.random() * 60, dur: 0.035, type: "square", vol: 0.05 }); },
    bolt()    { AudioSys.tone({ freq: 900, dur: 0.18, type: "sawtooth", vol: 0.12, slide: -500 }); },
    slam()    { AudioSys.noise({ dur: 0.35, vol: 0.4, freq: 220, slideTo: 60, type: "lowpass" }); AudioSys.tone({ freq: 70, dur: 0.3, type: "sine", vol: 0.4, slide: -30 }); },
    throwRock(){ AudioSys.noise({ dur: 0.2, vol: 0.2, freq: 500, slideTo: 200 }); },
    roar()    { AudioSys.tone({ freq: 120, dur: 0.8, type: "sawtooth", vol: 0.3, slide: -70 }); AudioSys.noise({ dur: 0.7, vol: 0.25, freq: 300, slideTo: 90 }); },
    gate()    { AudioSys.noise({ dur: 0.4, vol: 0.3, freq: 160, type: "lowpass", slideTo: 60 }); },
    step()    { AudioSys.noise({ dur: 0.05, vol: 0.05, freq: 500, type: "lowpass" }); },
    swing2()  { AudioSys.noise({ dur: 0.09, vol: 0.2, freq: 2000, slideTo: 400, type: "highpass" }); },
    clink()   { AudioSys.tone({ freq: 1900, dur: 0.07, type: "triangle", vol: 0.16 }); AudioSys.tone({ freq: 2540, dur: 0.09, type: "triangle", vol: 0.13, when: 0.05 }); },
    deny()    { AudioSys.tone({ freq: 130, dur: 0.16, type: "square", vol: 0.1, slide: -40 }); },
  },

  // ---------- music ----------
  // note-name helper: "C4", "D#3", "Bb2" -> frequency
  _nf(n) {
    const m = n.match(/^([A-G])([#b]?)(\d)$/);
    if (!m) return 440;
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    const acc = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
    const midi = 12 * (+m[3] + 1) + base + acc;
    return 440 * Math.pow(2, (midi - 69) / 12);
  },

  TRACKS: {
    // Calm overworld — C major, gentle plucks
    overworld: {
      bpm: 84,
      steps: 32,
      notes: [
        // melody (triangle)
        [0,"E4",2],[2,"G4",2],[4,"A4",3],[8,"G4",2],[10,"E4",2],[12,"C4",4],
        [16,"D4",2],[18,"E4",2],[20,"G4",3],[24,"A4",2],[26,"C5",2],[28,"G4",4],
        // bass (sine, soft)
        [0,"C3",6,"b"],[8,"A2",6,"b"],[16,"F2",6,"b"],[24,"G2",6,"b"],
      ],
    },
    // Ember Cavern — A minor, sparse & echoing
    cavern: {
      bpm: 74,
      steps: 32,
      notes: [
        [0,"A2",12,"b"],[12,"E2",12,"b"],[16,"A2",12,"b"],[28,"G2",4,"b"],
        [4,"A4",3],[10,"C5",3],[18,"B4",3],[24,"E4",6],[30,"G4",2],
      ],
    },
    // Boss — D minor, driving
    boss: {
      bpm: 138,
      steps: 32,
      notes: [
        [0,"D2",1,"b"],[2,"D2",1,"b"],[4,"D2",1,"b"],[6,"F2",1,"b"],
        [8,"D2",1,"b"],[10,"D2",1,"b"],[12,"A2",1,"b"],[14,"C3",1,"b"],
        [16,"D2",1,"b"],[18,"D2",1,"b"],[20,"D2",1,"b"],[22,"F2",1,"b"],
        [24,"G2",1,"b"],[26,"A2",1,"b"],[28,"A#2",1,"b"],[30,"C3",1,"b"],
        [0,"D4",2],[4,"F4",2],[8,"A4",2],[12,"G4",2],[16,"F4",2],[20,"E4",2],[24,"D4",3],[28,"C4",2],
        [2,"h",1],[6,"h",1],[10,"h",1],[14,"h",1],[18,"h",1],[22,"h",1],[26,"h",1],[30,"h",1],
      ],
    },
  },

  playMusic(id) {
    if (!this.ctx) { this._queuedTrack = id; return; }
    if (this.track === id) return;
    this.track = id;
    this.pattern = this.TRACKS[id] || null;
    if (!this.pattern) return;
    this.stepDur = 60 / this.pattern.bpm / 2;  // 8th notes
    this.stepIndex = 0;
    this.nextStepTime = this.ctx.currentTime + 0.1;
  },

  stopMusic() { this.track = null; this.pattern = null; },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.9;
    return this.muted;
  },

  _schedule() {
    if (!this.ctx || !this.pattern || this.muted) return;
    const ahead = this.ctx.currentTime + 0.25;
    while (this.nextStepTime < ahead) {
      const s = this.stepIndex % this.pattern.steps;
      for (const note of this.pattern.notes) {
        if (note[0] !== s) continue;
        const when = this.nextStepTime - this.ctx.currentTime;
        if (note[1] === "h") {  // hat
          this._hat(when);
          continue;
        }
        const isBass = note[3] === "b";
        this._musNote(this._nf(note[1]), note[2] * this.stepDur, when, isBass);
      }
      this.nextStepTime += this.stepDur;
      this.stepIndex++;
    }
  },

  _musNote(freq, dur, when, isBass) {
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = isBass ? "sine" : "triangle";
    o.frequency.value = freq;
    const vol = isBass ? 0.30 : 0.22;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + (isBass ? 0.03 : 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * (isBass ? 0.9 : 0.85));
    o.connect(g); g.connect(this.musGain);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },

  _hat(when) {
    const t0 = this.ctx.currentTime + when;
    const len = Math.floor(this.ctx.sampleRate * 0.05);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 6000;
    const g = this.ctx.createGain(); g.gain.value = 0.10;
    src.connect(f); f.connect(g); g.connect(this.musGain);
    src.start(t0);
  },
};
