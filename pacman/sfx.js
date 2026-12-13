/* sfx.js — WebAudio sound effects, no audio files. */
window.PM = window.PM || {};

PM.Sfx = {
  ctx: null, wk: false, muted: false,

  // call on first user gesture (browser autoplay policy)
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(freq, dur, o) {
    if (!this.ctx || this.muted) return;
    o = o || {};
    const t = this.ctx.currentTime + (o.when || 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    g.gain.setValueAtTime(o.vol || 0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  },

  waka() { this.wk = !this.wk; this.tone(this.wk ? 520 : 360, 0.07); },
  pellet() { this.tone(180, 0.15, { slide: 90, type: 'sawtooth' }); },
  ghostEat() { this.tone(300, 0.25, { slide: 900 }); },
  fruit() { this.tone(700, 0.08); this.tone(1000, 0.1, { when: 0.09 }); },
  death() { this.tone(700, 0.7, { slide: 60, type: 'sawtooth', vol: 0.09 }); },
  ready() { [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.12, { when: i * 0.13 })); },
  over() { [392, 311, 233, 155].forEach((f, i) => this.tone(f, 0.22, { when: i * 0.2, type: 'triangle' })); },
  win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.15, { when: i * 0.12 })); }
};