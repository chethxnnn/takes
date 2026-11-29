import { useSyncExternalStore } from 'react';
import { initSound, setSoundEnabled, soundState, onSoundChange, sfx } from './sound';

const KEY = 'takes.prefs.v1';
const defaults = { accent: '#cc785c', captions: true, skim: true, voice: true, silent: false, haptics: true, music: false };
let state = { ...defaults };
try { state = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* ignore */ }
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export function applyAccent(hex) {
  const r = document.documentElement.style;
  r.setProperty('--accent', hex);
  r.setProperty('--accent-soft', `color-mix(in srgb, ${hex} 14%, transparent)`);
}

export const prefs = {
  get: () => state,
  set(patch) {
    state = { ...state, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
    if (patch.accent) applyAccent(patch.accent);
    if ('haptics' in patch) { try { localStorage.setItem('takes.haptics', patch.haptics ? '1' : '0'); } catch { /* ignore */ } }
    if ('silent' in patch) document.documentElement.classList.toggle('silent-film', !!patch.silent);
    emit();
  },
  init(settings) {
    initSound(settings?.soundDefault !== false);
    let stored = {};
    try { stored = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* ignore */ }
    if (!stored.accent && settings?.accent) state.accent = settings.accent;
    applyAccent(state.accent);
    document.documentElement.classList.toggle('silent-film', !!state.silent);
  },
};

let snap = { ...state, sound: soundState.enabled };
function getSnap() {
  if (Object.keys(state).some((k) => snap[k] !== state[k]) || snap.sound !== soundState.enabled) {
    snap = { ...state, sound: soundState.enabled };
  }
  return snap;
}
onSoundChange(emit);

export function usePrefs() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getSnap, getSnap);
}

export function toggleSound() {
  const next = !soundState.enabled;
  setSoundEnabled(next);
  if (next) sfx.toggleOn();
}

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
