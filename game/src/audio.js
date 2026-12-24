// Audio: fully synthesised WebAudio — generative gamelan-style plucked
// melody over a soft gong cycle, sea wash, footsteps, splashes and chimes.
// Nothing is loaded; everything is oscillators and filtered noise.

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.musicOn = true;
    this.soundOn = true;
    this.nextNoteAt = 0;
    this.step = 0;
    // Pelog-flavoured scale (semitone offsets from the tonic).
    this.scale = [0, 1, 4, 7, 8, 11, 12, 13, 16];
    this.tonic = 196; // G3
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.8;
    // Gentle limiter so gong + plucks + sea never clip together.
    const limiter = this.ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 6;
    this.master.connect(limiter).connect(this.ctx.destination);
    this.startSea();
    this.nextNoteAt = this.ctx.currentTime + 0.4;
  }

  startSea() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.96 + white * 0.04;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    this.seaGain = ctx.createGain();
    this.seaGain.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(this.seaGain.gain);
    source.connect(filter).connect(this.seaGain).connect(this.master);
    source.start();
    lfo.start();
  }

  pluck(freq, when, gain = 0.16, decay = 1.6) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = freq * 2.76;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    const og = ctx.createGain();
    og.gain.value = 0.32;
    osc.connect(g);
    overtone.connect(og).connect(g);
    g.connect(this.master);
    osc.start(when);
    overtone.start(when);
    osc.stop(when + decay + 0.1);
    overtone.stop(when + decay + 0.1);
  }

  gong(when) {
    const ctx = this.ctx;
    for (const [mult, gain] of [[1, 0.2], [1.5, 0.1], [2.02, 0.07], [2.94, 0.04]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 98 * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(gain, when + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 5.5);
      osc.connect(g).connect(this.master);
      osc.start(when);
      osc.stop(when + 5.6);
    }
  }

  // Called every frame; schedules the generative melody ahead of time.
  update(sailing) {
    if (!this.ctx || !this.musicOn) return;
    const now = this.ctx.currentTime;
    if (this.seaGain) this.seaGain.gain.value = sailing ? 0.11 : 0.05;
    while (this.nextNoteAt < now + 0.6) {
      const step = this.step++;
      const beat = 0.46;
      if (step % 16 === 0) this.gong(this.nextNoteAt);
      // A wandering pentatonic-ish line with rests, denser under sail.
      const density = sailing ? 0.82 : 0.62;
      if (Math.random() < density) {
        const degree = this.scale[Math.floor(Math.random() * this.scale.length)];
        const octave = Math.random() < 0.22 ? 2 : 1;
        const freq = this.tonic * octave * Math.pow(2, degree / 12);
        this.pluck(freq, this.nextNoteAt, 0.11 + Math.random() * 0.07);
        if (Math.random() < 0.3) {
          this.pluck(freq * Math.pow(2, 7 / 12), this.nextNoteAt + beat / 2, 0.06, 1.1);
        }
      }
      this.nextNoteAt += beat;
    }
  }

  tone(freq, dur = 0.18, gain = 0.14, type = 'sine') {
    if (!this.ctx || !this.soundOn) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = osc.context.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  jump() { this.tone(330, 0.16, 0.07, 'triangle'); }
  splash() { this.tone(180, 0.3, 0.08, 'triangle'); }
  collect() {
    this.tone(880, 0.22, 0.12);
    setTimeout(() => this.tone(1318, 0.3, 0.1), 90);
  }
  brazierLit() {
    if (!this.ctx || !this.soundOn) return;
    const now = this.ctx.currentTime;
    this.gong(now);
    [0, 4, 7, 12].forEach((semi, i) => {
      this.pluck(this.tonic * 2 * Math.pow(2, semi / 12), now + i * 0.14, 0.16, 2.2);
    });
  }
  discover() {
    this.tone(659, 0.25, 0.09);
    setTimeout(() => this.tone(988, 0.35, 0.09), 130);
  }
  talk() { this.tone(520, 0.12, 0.06, 'triangle'); }
  uiClick() { this.tone(740, 0.08, 0.05, 'triangle'); }
}
