// Bouncy Japanese Toy-Arcade Party Web Audio Engine: Claw Servo Whirr, Prong Snap, Metallic Steal Clang, Bomb Pop, Magnet Hum & Chute Jackpot Jingle!

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// Upbeat Kawaii Arcade Pop Synth Melody (C Major -> Am -> F -> G!)
const ARCADE_MELODY = [72, 76, 79, 84, 81, 79, 76, 79, 77, 74, 72, 74, 76, 79, 83, 79];
const ARCADE_BASS = [48, 48, 57, 57, 53, 53, 55, 55];

export class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.noiseBuf = null;
    this.muted = false;

    this.musicActive = false;
    this.musicTimer = 0;
    this.musicStep = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.90;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 4.2;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.42;
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 1.0;

      this.musicBus.connect(comp);
      this.sfxBus.connect(comp);
      comp.connect(this.master);
      this.master.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 1.4);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.90, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  startMusic() {
    this.ensureContext();
    this.musicActive = true;
    this.musicTimer = 0;
    this.musicStep = 0;
  }

  stopMusic() {
    this.musicActive = false;
  }

  _playBell(time, freq, dur, vol, bus = null, type = 'triangle') {
    const ctx = this.ctx;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o1.type = type;
    o2.type = 'sine';
    o1.frequency.setValueAtTime(freq, time);
    o2.frequency.setValueAtTime(freq * 2.0, time);
    const g2 = ctx.createGain();
    g2.gain.value = 0.24;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(bus || this.sfxBus);
    o1.start(time);
    o2.start(time);
    o1.stop(time + dur + 0.03);
    o2.stop(time + dur + 0.03);
  }

  updateMusic(dt, inFever = false) {
    if (!this.musicActive || !this.ctx || this.muted) return;
    const stepDur = inFever ? 0.155 : 0.185;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer += stepDur;

    const t = this.ctx.currentTime + 0.02;
    const s = this.musicStep++;

    // Bouncy Japanese toy-arcade synth chime
    const note = ARCADE_MELODY[s % ARCADE_MELODY.length] + (inFever ? 2 : 0);
    this._playBell(t, midiToFreq(note), 0.22, s % 2 === 0 ? 0.10 : 0.065, this.musicBus, 'triangle');

    // Warm bouncy bass
    if (s % 2 === 0) {
      const bm = ARCADE_BASS[Math.floor(s / 2) % ARCADE_BASS.length];
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(midiToFreq(bm), t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.20, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g);
      g.connect(this.musicBus);
      o.start(t);
      o.stop(t + 0.20);
    }

    // Crisp hi-hat tick
    if (s % 2 === 1 && this.noiseBuf) {
      const src = ctxNoise(this.ctx, this.noiseBuf);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 7200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.04, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.04);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.musicBus);
      src.start(t);
      src.stop(t + 0.05);
    }
  }

  // ---- SIGNATURE CLAW ARCADE FOLEY ----

  // Zippy Claw Drop Whirr!
  playClawDrop() {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(210, t + 0.24);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    o.connect(g);
    g.connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.28);
  }

  // Satisfying Squishy Plush Snatch Pop!
  playGrab(isJackpot = false) {
    this.ensureContext();
    const t = this.ctx.currentTime;
    this._playBell(t, midiToFreq(isJackpot ? 84 : 76), 0.28, 0.22, this.sfxBus);
    this._playBell(t + 0.045, midiToFreq(isJackpot ? 91 : 81), 0.34, 0.18, this.sfxBus);
  }

  // Empty Claw Clack
  playEmptySnap() {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(110, t + 0.07);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(g);
    g.connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.09);
  }

  // MID-AIR CLAW CLASH & PRIZE STEAL CLANG!!
  playClawSteal() {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    // Metallic clang + victory steal zing!
    [520, 780, 1240].forEach((f, idx) => {
      this._playBell(t + idx * 0.018, f, 0.32, 0.20, this.sfxBus, 'sawtooth');
    });
    this._playBell(t + 0.08, midiToFreq(84), 0.42, 0.22, this.sfxBus);
    this._playBell(t + 0.14, midiToFreq(88), 0.48, 0.20, this.sfxBus);
  }

  // Prize Dropped Into Chute -> Classic Arcade Coin-Jackpot Fanfare!
  playScoreChute(points = 200) {
    this.ensureContext();
    const t = this.ctx.currentTime;
    const notes = points >= 600 ? [72, 76, 79, 84, 88, 91] : [72, 76, 79, 84];
    notes.forEach((m, i) => {
      this._playBell(t + i * 0.042, midiToFreq(m), 0.38, 0.20, this.sfxBus);
    });
  }

  // Mystery Capsule Crack -> Super Magnet / Toy Rain Magic Arpeggio!
  playMagnetPower() {
    this.ensureContext();
    const t = this.ctx.currentTime;
    [67, 72, 76, 79, 84, 88, 91].forEach((m, i) => {
      this._playBell(t + i * 0.032, midiToFreq(m), 0.42, 0.18, this.sfxBus);
    });
  }

  // Cartoon Bomb KABOOM!
  playBombBoom() {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(145, t);
    o.frequency.exponentialRampToValueAtTime(34, t + 0.34);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.45, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    o.connect(g);
    g.connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.40);

    if (this.noiseBuf) {
      const src = ctxNoise(ctx, this.noiseBuf);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2400, t);
      lp.frequency.exponentialRampToValueAtTime(380, t + 0.36);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.32, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(this.sfxBus);
      src.start(t);
      src.stop(t + 0.42);
    }
  }

  playCountdownTick(sec) {
    this.ensureContext();
    const t = this.ctx.currentTime;
    this._playBell(t, midiToFreq(sec <= 3 ? 84 : 79), 0.24, sec <= 3 ? 0.24 : 0.16, this.sfxBus);
  }

  playVictoryFanfare(won = true) {
    this.ensureContext();
    const t = this.ctx.currentTime;
    const seq = won
      ? [{ t: 0, n: 72 }, { t: 0.12, n: 76 }, { t: 0.24, n: 79 }, { t: 0.38, n: 84 }, { t: 0.38, n: 76 }, { t: 0.38, n: 79 }]
      : [{ t: 0, n: 76 }, { t: 0.16, n: 74 }, { t: 0.34, n: 72 }];
    seq.forEach((s) => this._playBell(t + s.t, midiToFreq(s.n), 0.55, 0.22, this.sfxBus));
  }
}

function ctxNoise(ctx, buf) {
  const src = ctx.createBufferSource();
  src.buffer = buf;
  return src;
}
