import { createContext, useContext, useRef, useSyncExternalStore } from 'react';

/**
 * The playback clock. The editor writes progress here every frame. Continuous
 * motion reads the CSS variable --p; discrete things (which subtitle, which key
 * is pressed, a counter's value) subscribe through useP and only re-render when
 * their derived value actually changes.
 */
export const clock = { p: 0, t: 0, playing: false, subs: new Set() };
export function setClock(p, t, playing) {
  clock.p = p; clock.t = t; clock.playing = playing;
  clock.subs.forEach((f) => f());
}
const subscribe = (f) => { clock.subs.add(f); return () => clock.subs.delete(f); };

/** Static progress for thumbnails and the read view. null means "follow the clock". */
export const StaticP = createContext(null);

export function useP(select) {
  const fixed = useContext(StaticP);
  const sel = useRef(select); sel.current = select;
  const get = () => sel.current(fixed == null ? clock.p : fixed, fixed == null ? clock.playing : false);
  return useSyncExternalStore(fixed == null ? subscribe : noopSub, get, get);
}
const noopSub = () => () => {};
