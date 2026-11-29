/**
 * New ways to control the edit, all running on the visitor's own device:
 *   voice  - say "play", "next", "pause" (Web Speech API, Chrome and Edge)
 *   clap   - clap once to cut to the next clip (microphone level, nothing recorded)
 *   hand   - an open palm pauses, a swipe changes clips (MediaPipe hand tracking)
 *   tilt   - the frame leans as you tilt your phone
 *   eyes   - the cartoon narrator looks where your pointer is
 * Every input ends up as a word on the command bus.
 */
import { useSyncExternalStore } from 'react';
import { cmd } from './bus';
import { visits } from './visits';

const state = { voice: 'off', clap: 'off', hand: 'off', tilt: 'off', heard: '' };
let snap = { ...state };
const subs = new Set();
const set = (patch) => { Object.assign(state, patch); snap = { ...state }; subs.forEach((f) => f()); };
export const useSenses = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => snap, () => snap);

const fire = (name, arg, via) => { set({ heard: `${via}: ${name}` }); visits.award('conductor'); cmd(name, arg); };

export const support = {
  voice: () => typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition),
  mic: () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia,
  tilt: () => typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches,
};

/* ───────── Voice ───────── */
const PHRASES = [
  [/\b(pause|stop|hold|wait|cut it)\b/, 'pause'], [/\b(play|action|roll|resume|go)\b/, 'play'],
  [/\b(next|skip|forward|cut)\b/, 'next'], [/\b(back|previous|rewind|before)\b/, 'prev'],
  [/\b(caption|subtitle)s?\b/, 'captions'], [/\b(silent|black and white|old film)\b/, 'silent'],
  [/\b(start over|from the top|restart)\b/, 'restart'], [/\b(home|exit|leave)\b/, 'home'], [/\b(cinema|film|movie)\b/, 'cinema'],
];
let rec = null;
export function startVoice() {
  if (!support.voice()) { set({ voice: 'unsupported' }); return; }
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  rec = new R(); rec.continuous = true; rec.interimResults = false; rec.lang = 'en-IN';
  rec.onresult = (e) => {
    const said = e.results[e.results.length - 1][0].transcript.toLowerCase().trim();
    const hit = PHRASES.find(([re]) => re.test(said));
    set({ heard: `“${said}”` });
    if (hit) fire(hit[1], undefined, 'voice');
  };
  rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { set({ voice: 'denied' }); rec = null; } };
  rec.onend = () => { if (rec && state.voice === 'on') { try { rec.start(); } catch { /* already running */ } } };
  try { rec.start(); set({ voice: 'on' }); } catch { set({ voice: 'error' }); }
}
export function stopVoice() { const r = rec; rec = null; set({ voice: 'off' }); try { r?.stop(); } catch { /* ignore */ } }

/* ───────── Clap ───────── */
let clapStop = null;
export async function startClap() {
  if (!support.mic()) { set({ clap: 'unsupported' }); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const an = ac.createAnalyser(); an.fftSize = 1024;
    ac.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    let floor = 0.02; let last = 0; let raf;
    const loop = () => {
      an.getFloatTimeDomainData(buf);
      let peak = 0; let sum = 0;
      for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > peak) peak = v; sum += v * v; }
      const rms = Math.sqrt(sum / buf.length);
      const now = performance.now();
      // A clap: a sharp peak well above the room's background level.
      if (peak > 0.45 && rms > floor * 6 && now - last > 700) { last = now; fire('next', undefined, 'clap'); }
      floor = floor * 0.98 + Math.min(rms, 0.08) * 0.02;
      raf = requestAnimationFrame(loop);
    };
    loop();
    clapStop = () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); ac.close(); };
    set({ clap: 'on' });
  } catch { set({ clap: 'denied' }); }
}
export function stopClap() { clapStop?.(); clapStop = null; set({ clap: 'off' }); }

/* ───────── Hand ───────── */
let handStop = null;
export const handView = { video: null, points: null };
export async function startHand() {
  if (!support.mic()) { set({ hand: 'unsupported' }); return; }
  set({ hand: 'loading' });
  try {
    const [{ FilesetResolver, HandLandmarker }, stream] = await Promise.all([
      import('@mediapipe/tasks-vision'),
      navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' } }),
    ]);
    // Engine and model are served by this site (tools/mediapipe.mjs); the model falls back
    // to Google's copy only if the build could not fetch it.
    const base = `${import.meta.env.BASE_URL}mediapipe`;
    const files = await FilesetResolver.forVisionTasks(`${base}/wasm`);
    const local = await fetch(`${base}/hand_landmarker.task`, { method: 'HEAD' }).then((r) => r.ok && !/text\/html/.test(r.headers.get('content-type') || '')).catch(() => false);
    const lm = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: local ? `${base}/hand_landmarker.task` : 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' },
      runningMode: 'VIDEO', numHands: 1,
    });
    const video = document.createElement('video');
    video.srcObject = stream; video.muted = true; video.playsInline = true; await video.play();
    handView.video = video;
    let raf; let lastT = -1; let trail = []; let palmSince = 0; let cool = 0;
    const loop = () => {
      const now = performance.now();
      if (video.currentTime !== lastT) {
        lastT = video.currentTime;
        const res = lm.detectForVideo(video, now);
        const h = res.landmarks?.[0];
        handView.points = h || null;
        if (h && now > cool) {
          // Open palm: all four fingertips above their middle joints.
          const open = [8, 12, 16, 20].every((tip) => h[tip].y < h[tip - 2].y);
          if (open) { if (!palmSince) palmSince = now; } else palmSince = 0;
          // Swipe: the wrist travels across a third of the frame quickly. The camera is mirrored.
          trail = [...trail.filter((p) => now - p.t < 350), { x: h[0].x, t: now }];
          const dx = trail[trail.length - 1].x - trail[0].x;
          if (Math.abs(dx) > 0.3) { fire(dx < 0 ? 'next' : 'prev', undefined, 'hand'); trail = []; cool = now + 900; palmSince = 0; }
          else if (palmSince && now - palmSince > 700) { fire('toggle', undefined, 'hand'); palmSince = 0; cool = now + 1400; }
        } else if (!h) { trail = []; palmSince = 0; }
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    handStop = () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); lm.close(); handView.video = null; handView.points = null; };
    set({ hand: 'on' });
  } catch (e) { set({ hand: /Permission|NotAllowed/i.test(String(e?.name || e)) ? 'denied' : 'error' }); }
}
export function stopHand() { handStop?.(); handStop = null; set({ hand: 'off' }); }

/* ───────── Tilt and eyes ───────── */
const root = () => document.documentElement.style;
let tiltOff = null;
export async function startTilt() {
  try {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      const ok = await DeviceOrientationEvent.requestPermission();
      if (ok !== 'granted') { set({ tilt: 'denied' }); return; }
    }
  } catch { set({ tilt: 'denied' }); return; }
  const on = (e) => {
    const x = Math.max(-1, Math.min(1, (e.gamma || 0) / 30));
    const y = Math.max(-1, Math.min(1, ((e.beta || 0) - 45) / 30));
    root().setProperty('--tx', x.toFixed(3)); root().setProperty('--ty', y.toFixed(3));
    root().setProperty('--ex', x.toFixed(3)); root().setProperty('--ey', y.toFixed(3));
  };
  addEventListener('deviceorientation', on);
  tiltOff = () => { removeEventListener('deviceorientation', on); root().setProperty('--tx', '0'); root().setProperty('--ty', '0'); };
  document.documentElement.classList.add('tilting');
  set({ tilt: 'on' });
}
export function stopTilt() { tiltOff?.(); tiltOff = null; document.documentElement.classList.remove('tilting'); set({ tilt: 'off' }); }

/** The narrator's eyes follow the pointer, on every page, for free. */
export function followEyes() {
  let raf = 0; let x = 0; let y = 0;
  const on = (e) => {
    x = (e.clientX / innerWidth) * 2 - 1; y = (e.clientY / innerHeight) * 2 - 1;
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; root().setProperty('--ex', x.toFixed(3)); root().setProperty('--ey', y.toFixed(3)); });
  };
  addEventListener('pointermove', on, { passive: true });
  return () => removeEventListener('pointermove', on);
}

export const senses = {
  voice: [startVoice, stopVoice], clap: [startClap, stopClap], hand: [startHand, stopHand], tilt: [startTilt, stopTilt],
  toggle(k) { const [on, off] = this[k]; if (state[k] === 'on' || state[k] === 'loading') off(); else on(); },
  stopAll() { stopVoice(); stopClap(); stopHand(); stopTilt(); },
};
