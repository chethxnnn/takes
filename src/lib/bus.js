/**
 * One command bus for every way of controlling playback: the keyboard, the ⌘K palette,
 * a paired phone, voice commands, a clap, a hand gesture. Players (the editor, the
 * cinema) listen; inputs only ever send words like 'play', 'next' or 'captions'.
 *
 * The same module carries "now playing": whichever player is on screen publishes what
 * it is showing, and the phone remote, the pop-out window and the tab title read it.
 */
const cmdSubs = new Set();
const nowSubs = new Set();
let now = null;

export const COMMANDS = ['play', 'pause', 'toggle', 'next', 'prev', 'captions', 'silent', 'restart', 'home', 'cinema', 'react'];

/** Send a command. Returns true if a player handled it. */
export function cmd(name, arg) {
  let handled = false;
  cmdSubs.forEach((f) => { if (f(name, arg) !== false) handled = true; });
  return handled;
}
export function onCmd(fn) { cmdSubs.add(fn); return () => cmdSubs.delete(fn); }

/** What is on screen right now: { where, title, label, type, id, t, T, playing, extras }. */
export function setNow(patch) {
  now = patch ? { ...(now || {}), ...patch, at: Date.now() } : null;
  nowSubs.forEach((f) => f(now));
}
export const getNow = () => now;
export function onNow(fn) { nowSubs.add(fn); return () => nowSubs.delete(fn); }

/** Open a global panel from anywhere: 'palette', 'control', 'awards', 'capsule'. */
const uiSubs = new Set();
export const ui = {
  open(name, arg) { uiSubs.forEach((f) => f(name, arg)); },
  on(fn) { uiSubs.add(fn); return () => uiSubs.delete(fn); },
};

/** A short buzz on phones, when the visitor allows it. Every cut can be felt. */
export function buzz(pattern = 12) {
  try {
    if (localStorage.getItem('takes.haptics') === '0') return;
    if (matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(pattern);
  } catch { /* not supported */ }
}
