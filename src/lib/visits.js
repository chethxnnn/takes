/**
 * What this visitor has seen, across visits, kept only in their own browser.
 * Powers "Previously on Takes", the New badges, the awards shelf and the golden reel hunt.
 * Nothing here leaves the device.
 */
import { useSyncExternalStore } from 'react';

const KEY = 'takes.visits.v1';
const GAP = 30 * 60 * 1000; // a new visit starts after 30 minutes away

const blank = () => ({ first: Date.now(), last: 0, visits: 0, seen: {}, recent: [], known: [], prevKnown: [], awards: {}, reels: [], prevLast: 0 });
let st = blank();
try { st = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* ignore */ }
const subs = new Set();
const awardSubs = new Set();
const save = () => { st = { ...st }; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ignore */ } subs.forEach((f) => f()); };

// Start of a visit: remember when the previous one was, and what existed then.
(function begin() {
  const now = Date.now();
  if (!st.last || now - st.last > GAP) {
    st.prevLast = st.last; st.visits += 1; st.prevKnown = st.known || [];
    st.recentPrev = st.recent || []; st.recent = [];
  }
  st.last = now; save();
}());

export const AWARDS = {
  'first-cut': ['First cut', 'Opened your first edit.'],
  'binge': ['Binge-watcher', 'Played three different edits.'],
  'director': ['Sat through it all', 'Watched the film to the post-credits scene.'],
  'critic': ['Critic', 'Rated the film.'],
  'bookworm': ['Bookworm', 'Read the story in three formats.'],
  'loyal': ['Previously on', 'Came back for another visit.'],
  'night-owl': ['Night owl', 'Visited between midnight and 5 am.'],
  'palette': ['Power user', 'Opened the command palette.'],
  'conductor': ['Conductor', 'Controlled playback without touching anything.'],
  'remote': ['Second screen', 'Paired a phone as the remote.'],
  'party': ['Watch party', 'Watched together with someone.'],
  'cutter': ['Casting director', 'Made a cut for a job description.'],
  'kuleshov': ['Film school', 'Ran the Kuleshov experiment.'],
  'multiverse': ['Multiverse', 'Visited three other universes.'],
  'corner': ['Screensaver', 'Saw the logo hit the corner.'],
  'console': ['View source', 'Said hello in the console.'],
  'hunter': ['Golden reel hunter', 'Found all five golden reels.'],
};
export const REELS = 5;

export const visits = {
  get: () => st,
  /** True on a return visit, once there is something to recap. */
  returning: () => st.visits > 1 && st.prevLast > 0,
  seen(kind, id, label) {
    const k = `${kind}:${id}`;
    if (!st.seen[k]) st.seen[k] = { n: 0, label };
    st.seen[k].n += 1; st.seen[k].at = Date.now(); st.seen[k].label = label || st.seen[k].label;
    st.recent = [k, ...st.recent.filter((x) => x !== k)].slice(0, 12);
    save();
  },
  /** Record every content id that exists now; returns the ids that are new since last visit. */
  know(ids) {
    const prev = new Set(st.prevKnown || []);
    const fresh = prev.size ? ids.filter((x) => !prev.has(x)) : [];
    st.known = ids; save();
    return fresh;
  },
  award(id) {
    if (!AWARDS[id] || st.awards[id]) return false;
    st.awards[id] = Date.now(); save();
    awardSubs.forEach((f) => f(id));
    return true;
  },
  has: (id) => !!st.awards[id],
  reel(n) {
    if (st.reels.includes(n)) return false;
    st.reels = [...st.reels, n].sort(); save();
    awardSubs.forEach((f) => f(`reel:${n}`));
    if (st.reels.length >= REELS) visits.award('hunter');
    return true;
  },
  count(prefix) { return Object.keys(st.seen).filter((k) => k.startsWith(prefix)).length; },
  reset() { st = blank(); save(); },
};

export function onAward(fn) { awardSubs.add(fn); return () => awardSubs.delete(fn); }
export function useVisits() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => st, () => st);
}
