// audio.js — every sound is synthesized with WebAudio: no audio files, no
// network, just powder, wood and gold.

export function makeAudio() {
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

  function noiseBurst(duration, filterFreq, gain, type = 'lowpass') {
    const ac = ensure();
    if (!ac || muted) return;
    const len = Math.floor(ac.sampleRate * duration);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(ac.destination);
    src.start();
  }

  function tone(freq, duration, gain, type = 'sine', slideTo = null) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration);
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.connect(g); g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    cannon() { noiseBurst(0.5, 320, 0.9); tone(70, 0.4, 0.5, 'sine', 38); },
    splash() { noiseBurst(0.35, 900, 0.35, 'bandpass'); },
    hit() { noiseBurst(0.25, 500, 0.6); tone(180, 0.2, 0.3, 'square', 90); },
    coin() { tone(880, 0.12, 0.25); setTimeout(() => tone(1318, 0.2, 0.25), 90); },
    sink() { noiseBurst(0.9, 240, 0.7); tone(120, 0.9, 0.4, 'sine', 40); },
    dock() { tone(523, 0.15, 0.25); setTimeout(() => tone(659, 0.15, 0.25), 130); setTimeout(() => tone(784, 0.25, 0.25), 260); },
  };
}
