/**
 * Turns the CMS content into the film: reel one (up to the interval), the choices
 * offered at the interval, and the finale (present day, credits, post-credits).
 * Everything comes from content, so a new chapter or project joins the film by itself.
 */
import { scriptOf } from '../../lib/sequence';

const vis = (a = []) => a.filter((x) => x && x.visible !== false);
const words = (s = '') => s.trim().split(/\s+/).filter(Boolean).length;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const MOOD = { diary: 'story', wifi: 'tense', km: 'story', badge: 'rise', cams: 'tense', sea: 'story', hack: 'rise', boss: 'rise' };

function narrated(kind, data, extra = {}) {
  const script = scriptOf(kind, data);
  const voice = data.voice?.url ? data.voice : null;
  const dur = voice?.duration > 0 ? voice.duration + 0.8 : clamp(words(script) / 2.5, kind === 'project' ? 12 : 14, 34);
  return { kind, data, script, voice, dur, ...extra };
}

export function buildFilm(c) {
  const chapters = vis(c.chapters);
  const cin = c.cinema || {};
  let cut = chapters.findIndex((x) => x.id === cin.intervalAfter);
  if (cut < 0) cut = Math.ceil(chapters.length / 2) - 1;
  const before = chapters.slice(0, cut + 1);
  const after = chapters.slice(cut + 1);

  const chapterScene = (ch) => narrated('chapter', ch, { key: ch.id, mood: MOOD[ch.art] || 'story', card: { n: chapters.indexOf(ch) + 1, of: chapters.length, title: ch.title, when: ch.when } });

  const act1 = [
    { key: 'silence', kind: 'silence', dur: 6, mood: 'open' },
    { key: 'certificate', kind: 'certificate', dur: 8, mood: 'open' },
    { key: 'leader', kind: 'leader', dur: 8, mood: null },
    { key: 'opening', kind: 'opening', dur: 12, mood: 'open' },
    ...before.map(chapterScene),
  ];

  const featured = vis(c.projects).filter((p) => p.featured);
  const built = (featured.length ? featured : vis(c.projects).slice(0, 3));
  const options = [
    ...after.map((ch) => ({ id: ch.id, title: ch.title, line: ch.when, scenes: [chapterScene(ch)] })),
    built.length && { id: 'projects', title: 'Things I built', line: built.map((p) => p.title).join(', '), scenes: built.map((p, i) => narrated('project', p, { key: `pj-${p.id}`, mood: 'rise', n: i + 1, of: built.length })) },
    vis(c.channels).length && { id: 'media', title: c.copy?.statsKicker || 'Meri media', line: 'The numbers, counted live', scenes: [{ key: 'media', kind: 'media', dur: 14, mood: 'interval' }] },
  ].filter(Boolean).map((o) => ({ ...o, dur: o.scenes.reduce((a, s) => a + s.dur, 0) }));

  const finale = [
    { key: 'now', kind: 'now', dur: 16, mood: 'rise' },
    { key: 'credits', kind: 'credits', dur: 34, mood: 'credits' },
    { key: 'stinger', kind: 'stinger', dur: 14, mood: null },
  ];
  const runtime = [...act1, ...options.flatMap((o) => o.scenes), ...finale].reduce((a, s) => a + s.dur, 0) + 5;
  return { act1, options, finale, runtime };
}

/** Reel two: the part-two card, the visitor's picks in their order, then the finale. */
export function reelTwo(film, picks) {
  const chosen = (picks?.length ? picks : film.options.map((o) => o.id)).map((id) => film.options.find((o) => o.id === id)).filter(Boolean);
  const label = chosen.map((o) => o.title.replace(/\.$/, '')).join('  ·  ').toUpperCase();
  return [{ key: 'part2', kind: 'part2', dur: 6, mood: 'story', picksLabel: label }, ...chosen.flatMap((o) => o.scenes), ...film.finale];
}

/** Lay a reel out in time. */
export function timeline(reel) {
  let t = 0;
  return reel.map((s, i) => { const o = { ...s, i, start: t, end: t + s.dur }; t += s.dur; return o; });
}

export const runtimeLabel = (sec) => { const m = Math.floor(sec / 60); const s = Math.round(sec % 60); return `${m} min ${String(s).padStart(2, '0')} s`; };
