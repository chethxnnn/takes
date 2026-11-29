/**
 * The film's score, synthesised live with the Web Audio API. No files, no licences.
 * A soft pad plays a chord progression per mood; a light pluck arpeggio rides on top.
 * It ducks under the voice-over and fades between moods like a real mix.
 */
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// MIDI roots per chord, voiced as triads in a warm mid register.
const MOODS = {
  open: { bpm: 60, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], pluck: false, level: 0.5 },
  story: { bpm: 76, chords: [[48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60]], pluck: true, level: 0.75 },
  tense: { bpm: 84, chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 56, 59]], pluck: true, level: 0.7 },
  interval: { bpm: 104, chords: [[53, 57, 60], [55, 59, 62], [48, 52, 55], [57, 60, 64]], pluck: true, level: 0.8 },
  rise: { bpm: 92, chords: [[48, 52, 55], [52, 55, 59], [57, 60, 64], [55, 59, 62]], pluck: true, level: 0.85 },
  credits: { bpm: 70, chords: [[53, 57, 60], [48, 52, 55], [55, 59, 62], [48, 52, 55]], pluck: true, level: 0.7 },
  // Genre films. Horror: slow, low minor with a semitone rub. Comedy: bouncy major. Docu: calm and even.
  horror: { bpm: 48, chords: [[45, 48, 52], [45, 48, 53], [44, 47, 52], [45, 48, 51]], pluck: false, level: 0.65 },
  comedy: { bpm: 126, chords: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], pluck: true, level: 0.7 },
  docu: { bpm: 72, chords: [[50, 53, 57], [55, 58, 62], [53, 57, 60], [57, 60, 64]], pluck: true, level: 0.55 },
  action: { bpm: 140, chords: [[45, 52, 57], [45, 52, 57], [48, 55, 60], [43, 50, 55]], pluck: true, level: 0.85 },
  scifi: { bpm: 66, chords: [[50, 57, 62], [46, 53, 58], [53, 60, 65], [48, 55, 62]], pluck: true, level: 0.6 },
  romance: { bpm: 62, chords: [[53, 57, 60], [57, 60, 64], [50, 53, 57], [55, 59, 62]], pluck: true, level: 0.6 },
  mystery: { bpm: 80, chords: [[50, 53, 57], [50, 53, 56], [48, 51, 55], [49, 52, 56]], pluck: true, level: 0.55 },
  // Silent-film piano: oom-pah stride, bass on one and three, chords on two and four.
  silent: { bpm: 118, chords: [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55]], piano: true, level: 0.8 },
};

let ctx = null; let bus = null; let duckGain = null; let timer = null;
let mood = null; let step = 0; let nextAt = 0; let enabled = true; let volume = 0.55;

function ensure() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    bus = ctx.createGain(); bus.gain.value = 0;
    duckGain = ctx.createGain(); duckGain.gain.value = 1;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 2.5;
    bus.connect(duckGain).connect(lp).connect(comp).connect(ctx.destination);
  } catch { ctx = null; }
  return ctx;
}

function pad(freqs, t, len, level) {
  freqs.forEach((f, i) => {
    [0, 1].forEach((d) => {
      const o = ctx.createOscillator(); const g = ctx.createGain(); const f2 = ctx.createBiquadFilter();
      o.type = d ? 'sine' : 'triangle'; o.frequency.value = NOTE(f - (d ? 12 : 0)); o.detune.value = (i - 1) * 5 + (d ? -3 : 3);
      f2.type = 'lowpass'; f2.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.022 * level, t + len * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len * 1.05);
      o.connect(f2).connect(g).connect(bus); o.start(t); o.stop(t + len * 1.1);
    });
  });
}
function pluck(f, t, level) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = NOTE(f + 12);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03 * level, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
  o.connect(g).connect(bus); o.start(t); o.stop(t + 0.8);
}

function key(f, t, level, len = 0.5) {
  [0, 12].forEach((o, i) => {
    const osc = ctx.createOscillator(); const g = ctx.createGain();
    osc.type = i ? 'sine' : 'triangle'; osc.frequency.value = NOTE(f + o); osc.detune.value = i ? 4 : -2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((i ? 0.012 : 0.03) * level, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(g).connect(bus); osc.start(t); osc.stop(t + len + 0.05);
  });
}

function tick() {
  if (!ctx || !mood) return;
  const m = MOODS[mood];
  const beat = 60 / m.bpm;
  const bar = beat * 4;
  while (nextAt < ctx.currentTime + 0.4) {
    const chord = m.chords[Math.floor(step / 4) % m.chords.length];
    if (m.piano) {
      if (step % 2 === 0) key(chord[0] - 12 + (step % 4 === 2 ? 7 : 0), nextAt, m.level, 0.45);
      else chord.forEach((f) => key(f, nextAt, m.level * 0.55, 0.3));
      if (step % 8 === 7) key(chord[2] + 12, nextAt + beat / 2, m.level * 0.5, 0.25);
      step += 1; nextAt += beat; continue;
    }
    if (step % 4 === 0) pad(chord, nextAt, bar, m.level);
    if (m.pluck) {
      const pat = [0, 2, 1, 2];
      pluck(chord[pat[step % 4]], nextAt, m.level);
      if (m.bpm > 90) pluck(chord[(step + 1) % 3], nextAt + beat / 2, m.level * 0.6);
    }
    step += 1; nextAt += beat;
  }
}

export const score = {
  /** Start or switch mood. Call after a user gesture. */
  play(next = 'story') {
    if (!enabled || !ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (mood === next && timer) return;
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(volume, now + 1.6);
    mood = next; step = 0; nextAt = Math.max(nextAt, now + 0.05);
    if (!timer) timer = setInterval(tick, 120);
    tick();
  },
  stop(fade = 1.2) {
    if (!ctx || !timer) return;
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(bus.gain.value, now); bus.gain.linearRampToValueAtTime(0, now + fade);
    setTimeout(() => { clearInterval(timer); timer = null; mood = null; }, fade * 1000 + 50);
  },
  /** Lower the music while someone is speaking. */
  duck(on) {
    if (!ctx) return;
    const now = ctx.currentTime;
    duckGain.gain.cancelScheduledValues(now); duckGain.gain.setValueAtTime(duckGain.gain.value, now);
    duckGain.gain.linearRampToValueAtTime(on ? 0.28 : 1, now + (on ? 0.25 : 0.8));
  },
  setEnabled(v) { enabled = v; if (!v) this.stop(0.4); },
  /**
   * A theme song for a name: the letters pick notes from a pentatonic scale, so every
   * name gets its own short motif, and the same name always sounds the same.
   */
  theme(name = '') {
    if (!ensure()) return 0;
    if (ctx.state === 'suspended') ctx.resume();
    const letters = (name.toLowerCase().replace(/[^a-z]/g, '') || 'takes').slice(0, 10).split('');
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const root = 57 + (letters.reduce((a, ch) => a + ch.charCodeAt(0), 0) % 5);
    const t0 = ctx.currentTime + 0.08;
    const was = bus.gain.value;
    bus.gain.cancelScheduledValues(t0); bus.gain.setValueAtTime(Math.max(was, 0.6), t0);
    pad([root - 12, root - 5, root], t0, 3.6, 0.9);
    let t = t0;
    letters.forEach((ch, i) => {
      const n = root + scale[(ch.charCodeAt(0) - 97) % scale.length];
      const len = i === letters.length - 1 ? 1.2 : (ch.charCodeAt(0) % 3 === 0 ? 0.42 : 0.26);
      key(n, t, 1.1, len + 0.3); t += len;
    });
    key(root + 12, t, 1, 1.4);
    const total = t - t0 + 1.4;
    if (!timer) bus.gain.linearRampToValueAtTime(0, t0 + total + 0.4);
    return total;
  },
  get enabled() { return enabled; },
  get mood() { return mood; },
};
