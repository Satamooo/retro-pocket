// Battle City — WebAudio sound effects (no external files).
window.BC = window.BC || {};

(function () {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq || 900, t);
    filter.frequency.exponentialRampToValueAtTime(80, t + dur);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
  }

  window.BC.audio = {
    ensure, // called on first touch so iOS creates the AudioContext inside a gesture
    shoot() { tone(880, 0.09, 'square', 0.07, 220); },
    enemyShoot() { tone(520, 0.08, 'square', 0.05, 160); },
    explosion() { noise(0.45, 0.3, 700); tone(120, 0.35, 'sawtooth', 0.12, 40); },
    brickHit() { noise(0.12, 0.12, 1400); },
    hit() { tone(300, 0.15, 'square', 0.12, 90); },
    powerup() { tone(660, 0.1, 'sine', 0.12); setTimeout(() => tone(990, 0.14, 'sine', 0.12), 90); },
    life() { tone(520, 0.12, 'sine', 0.12); setTimeout(() => tone(780, 0.12, 'sine', 0.12), 110); setTimeout(() => tone(1040, 0.2, 'sine', 0.12), 220); },
    gameOver() { tone(400, 0.3, 'sawtooth', 0.14, 60); setTimeout(() => tone(200, 0.5, 'sawtooth', 0.14, 40), 250); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sine', 0.13), i * 140)); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
  };
})();
