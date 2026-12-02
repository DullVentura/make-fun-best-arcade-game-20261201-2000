// All sound is synthesised with WebAudio: no audio files, no network. Each effect is one
// short oscillator or noise burst, pitched by the prism colour where the colour matters.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function noise(duration, volume, lowpass) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  }

  /** Prism colours sit on different notes, so a matched shot sounds brighter. */
  const PRISM_FREQ = [660, 520, 440];

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    shoot(prism) { tone(PRISM_FREQ[prism] ?? 520, 0.07, 'square', 0.05, (PRISM_FREQ[prism] ?? 520) * 1.6); },
    matchKill() { tone(880, 0.12, 'sine', 0.12, 1320); noise(0.12, 0.08, 3200); },
    plainKill() { tone(320, 0.08, 'triangle', 0.07, 180); noise(0.08, 0.05, 1800); },
    collect(match) {
      tone(match ? 990 : 620, 0.1, 'sine', 0.1, match ? 1480 : 780);
      if (match) setTimeout(() => tone(1480, 0.12, 'sine', 0.08, 1980), 60);
    },
    hit() { tone(180, 0.35, 'sawtooth', 0.16, 55); noise(0.3, 0.18, 900); },
    waveClear() {
      [523, 659, 784].forEach((freq, i) => setTimeout(() => tone(freq, 0.16, 'triangle', 0.1), i * 90));
    },
    gameOver() {
      [392, 311, 233].forEach((freq, i) => setTimeout(() => tone(freq, 0.3, 'triangle', 0.11), i * 170));
    },
    prismSwitch() { tone(740, 0.05, 'square', 0.04, 990); },
    powerup() {
      [660, 880, 1320].forEach((freq, i) => setTimeout(() => tone(freq, 0.12, 'sine', 0.1), i * 70));
    },
    bomb() { noise(0.5, 0.22, 700); tone(120, 0.5, 'sawtooth', 0.14, 40); },
    bossSpawn() { tone(90, 0.7, 'sawtooth', 0.16, 45); tone(140, 0.7, 'square', 0.08, 70); },
    bossKill() {
      [523, 659, 784, 1046].forEach((freq, i) => setTimeout(() => tone(freq, 0.18, 'triangle', 0.11), i * 100));
      noise(0.4, 0.12, 2400);
    },
    shieldSave() { tone(1200, 0.15, 'sine', 0.1, 1800); noise(0.15, 0.08, 4000); },
  };
}
