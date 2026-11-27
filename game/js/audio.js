// audio.js -- every sound is synthesized with WebAudio, no audio files.
// Gobbles, chimes, thuds, the farmer's shout, stings, a fanfare, and a
// slow plucked banjo-style melody loop for the background music.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicOn = false;
  }

  // Must be called from a user gesture at least once.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
    } catch {
      return false;
    }
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopMusic();
    else if (this.musicOn) this.startMusic();
    return this.muted;
  }

  // One short oscillator blip with an envelope.
  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // A plucked string: triangle wave through a quick lowpass decay.
  pluck(freq, vol = 0.16) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filt = this.ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(3200, t0);
    filt.frequency.exponentialRampToValueAtTime(500, t0 + 0.35);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.55);
  }

  gobble() {
    // Jump chirp: three quick descending gobbles.
    this.tone(520, 0.09, 'square', 0.10, 0, 380);
    this.tone(460, 0.09, 'square', 0.10, 0.09, 340);
    this.tone(560, 0.11, 'square', 0.09, 0.18, 420);
  }

  chime() {
    // Pickup: bright two-note chime.
    this.tone(880, 0.14, 'sine', 0.16);
    this.tone(1318, 0.22, 'sine', 0.14, 0.09);
  }

  pieChime() {
    this.tone(784, 0.14, 'sine', 0.16);
    this.tone(988, 0.14, 'sine', 0.16, 0.09);
    this.tone(1175, 0.26, 'sine', 0.15, 0.18);
  }

  thud() {
    // Landing: low thump.
    this.tone(140, 0.12, 'sine', 0.22, 0, 55);
  }

  dashWhoosh() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = 0.18;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * len), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(500, t0);
    filt.frequency.exponentialRampToValueAtTime(2400, t0 + len);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t0);
  }

  spot() {
    // Farmer spots you: a sharp "hey!" blip.
    this.tone(700, 0.1, 'square', 0.12, 0, 900);
    this.tone(900, 0.16, 'square', 0.12, 0.1, 1100);
  }

  hurt() {
    this.tone(220, 0.2, 'sawtooth', 0.14, 0, 110);
    this.tone(160, 0.24, 'sawtooth', 0.12, 0.08, 80);
  }

  sting() {
    // Caught: a sad descending sting.
    const notes = [392, 370, 349, 311];
    notes.forEach((f, i) => this.tone(f, 0.34, 'sawtooth', 0.12, i * 0.22));
    this.tone(196, 0.6, 'sine', 0.16, 0.9, 98);
  }

  fanfare() {
    // Escaped: a bright little victory run.
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.18, i * 0.13));
    this.tone(1568, 0.5, 'triangle', 0.16, notes.length * 0.13);
  }

  startMusic() {
    this.musicOn = true;
    if (!this.ctx || this.muted || this.musicTimer) return;
    // Slow banjo-like plucked melody in C major pentatonic, one note per beat.
    const melody = [
      523, 0, 659, 784, 659, 0, 587, 0,
      523, 0, 440, 523, 587, 659, 0, 0,
      698, 0, 784, 880, 784, 0, 659, 0,
      587, 659, 587, 440, 523, 0, 0, 0,
    ];
    const bass = [131, 0, 0, 0, 98, 0, 0, 0, 131, 0, 0, 0, 98, 0, 110, 0,
      131, 0, 0, 0, 98, 0, 0, 0, 110, 0, 98, 0, 131, 0, 0, 0];
    this.musicStep = 0;
    const beatMs = 340;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const i = this.musicStep % melody.length;
      if (melody[i]) this.pluck(melody[i], 0.11);
      if (bass[i]) this.pluck(bass[i], 0.10);
      this.musicStep++;
    }, beatMs);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
