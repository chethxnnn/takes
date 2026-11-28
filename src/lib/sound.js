/**
 * Every sound in Takes is synthesised with the Web Audio API. No audio files,
 * nothing to download, and each one is tuned to be felt more than heard.
 */
let ctx = null;
let master = null;
let noiseBuf = null;
let enabled = true;
let lastTick = 0;

const listeners = new Set();
export const soundState = { get enabled() { return enabled; } };
export function onSoundChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function setSoundEnabled(v) {
  enabled = !!v;
  try { localStorage.setItem('takes.sound', enabled ? '1' : '0'); } catch { /* ignore */ }
  listeners.forEach((fn) => fn(enabled));
}
export function initSound(defaultOn = true) {
  let stored = null;
  try { stored = localStorage.getItem('takes.sound'); } catch { /* ignore */ }
  enabled = stored === null ? defaultOn : stored === '1';
}

function ac() {
  if (!enabled) return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.55;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 3;
      master.connect(comp).connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

/** Unlock audio on the first gesture (browsers require it). */
export function unlockAudio() { ac(); }

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function tone(freq, { type = 'sine', a = 0.002, d = 0.08, peak = 0.12, at = 0, slide = 0 } = {}) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + a + d);
  env(g, t, a, peak, d);
  o.connect(g).connect(master); o.start(t); o.stop(t + a + d + 0.05);
}
function noise({ f = 3000, q = 1, a = 0.001, d = 0.03, peak = 0.2, type = 'bandpass', at = 0, sweep = 0 } = {}) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + at;
  const s = c.createBufferSource(); s.buffer = noiseBuf;
  const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t + a + d);
  const g = c.createGain(); env(g, t, a, peak, d);
  s.connect(fl).connect(g).connect(master); s.start(t); s.stop(t + a + d + 0.05);
}

export const sfx = {
  /** Button press: a short, dry tock. */
  tap() { noise({ f: 2600, q: 2.2, d: 0.018, peak: 0.16 }); tone(1150, { d: 0.035, peak: 0.05 }); },
  /** Lighter tap for small controls and hovers on list rows. */
  soft() { noise({ f: 4200, q: 3, d: 0.012, peak: 0.07 }); },
  /** Scrub detent, like a watch crown. Throttled. */
  tick(strong = false) {
    const now = performance.now();
    if (now - lastTick < (strong ? 25 : 45)) return;
    lastTick = now;
    noise({ f: strong ? 1900 : 5200, q: strong ? 4 : 6, d: strong ? 0.02 : 0.008, peak: strong ? 0.14 : 0.05 });
  },
  toggleOn() { tone(880, { d: 0.06, peak: 0.07 }); tone(1320, { d: 0.08, peak: 0.07, at: 0.055 }); },
  toggleOff() { tone(1320, { d: 0.06, peak: 0.06 }); tone(880, { d: 0.08, peak: 0.06, at: 0.055 }); },
  play() { tone(520, { d: 0.09, peak: 0.08, slide: 1.5 }); noise({ f: 1800, d: 0.02, peak: 0.06 }); },
  pause() { tone(700, { d: 0.08, peak: 0.07, slide: 0.66 }); },
  /** Opening an edit: a soft air swell. */
  open() { noise({ f: 400, q: 0.7, a: 0.05, d: 0.32, peak: 0.12, type: 'lowpass', sweep: 3800 }); tone(330, { a: 0.02, d: 0.3, peak: 0.04 }); },
  close() { noise({ f: 3200, q: 0.7, a: 0.02, d: 0.22, peak: 0.09, type: 'lowpass', sweep: 300 }); },
  /** The clapperboard. */
  clap() { noise({ f: 1500, q: 0.8, a: 0.0005, d: 0.06, peak: 0.5, type: 'highpass' }); tone(140, { a: 0.001, d: 0.12, peak: 0.25, slide: 0.5 }); },
  key() { noise({ f: 3400 + Math.random() * 800, q: 3, d: 0.014, peak: 0.11 }); tone(220, { d: 0.02, peak: 0.03 }); },
  stamp() { tone(110, { a: 0.001, d: 0.14, peak: 0.3, slide: 0.6 }); noise({ f: 900, q: 0.8, d: 0.05, peak: 0.25, type: 'lowpass' }); },
  /** The 1 kHz leader beep on the 2. */
  beep() { tone(1000, { type: 'sine', a: 0.002, d: 0.09, peak: 0.12 }); },
  chime() { tone(1046.5, { a: 0.004, d: 0.6, peak: 0.08 }); tone(1568, { a: 0.004, d: 0.8, peak: 0.06, at: 0.09 }); tone(2093, { a: 0.004, d: 0.9, peak: 0.03, at: 0.18 }); },
  error() { tone(240, { type: 'triangle', d: 0.12, peak: 0.08 }); tone(200, { type: 'triangle', d: 0.16, peak: 0.08, at: 0.11 }); },
  sheet() { noise({ f: 900, q: 0.6, a: 0.02, d: 0.16, peak: 0.07, type: 'lowpass', sweep: 2600 }); },
};
