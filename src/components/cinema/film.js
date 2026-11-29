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

/**
 * The trailer: under a minute, cut from the film itself. Short slices of each chapter's
 * busiest moment, intercut with title cards that are built from the facts, ending on the
 * title and "Now showing". No voice-over: trailers sell with pictures.
 */
export function buildTrailer(film, c) {
  const fx = c._facts || {};
  const chapters = film.act1.concat(film.options.flatMap((o) => o.scenes)).filter((s) => s.kind === 'chapter');
  const slice = (s, from, to, dur) => ({ ...s, key: `tr-${s.key}`, voice: null, script: '', card: null, pFrom: from, pTo: to, dur, mood: 'tense' });
  const card = (key, lines, dur = 2.6, mood = 'tense') => ({ key: `tc-${key}`, kind: 'tcard', lines, dur, mood });
  // Lines that only appear when the chapter they describe is in the film.
  const BEFORE = {
    diary: ['One kid wrote the same line', 'in every school diary'],
    km: ['He learned to cut video', 'before he learned to cut code'],
    cams: ['Then the world went on mute'],
    hack: ['Thirty-six hours.', 'No sleep.'],
    boss: ['And then, the final boss'],
  };
  const body = [];
  chapters.slice(0, 8).forEach((s, i) => {
    const art = s.data?.art;
    if (BEFORE[art]) body.push(card(art, BEFORE[art], art === 'hack' ? 2.2 : 2.6));
    body.push(slice(s, 0.2 + (i % 3) * 0.08, 0.68 + (i % 2) * 0.12, i === chapters.length - 1 ? 3.2 : 2.5));
  });
  const n = chapters.length; const pj = vis(c.projects).length;
  return [
    { key: 'tc-leader', kind: 'tcard', lines: ['THE FOLLOWING PREVIEW HAS BEEN APPROVED', 'FOR ALL AUDIENCES'], dur: 3.4, mood: null, green: true },
    card('city', [`In ${fx.city || 'a city'} of a billion dreams`], 2.8, 'open'),
    ...body.slice(0, -1),
    card('count', [`${n} chapters.`, `${pj} things built.`, 'One long edit.'], 3.4, 'rise'),
    body[body.length - 1],
    { key: 'tc-title', kind: 'tcard', lines: [(c.settings.appName || 'Takes').toUpperCase()], dur: 3.6, mood: 'rise', isTitle: true },
    { key: 'tc-now', kind: 'tcard', lines: ['NOW SHOWING', `at ${c.cinema?.theatre || 'Takes Talkies'}`], dur: 3.4, mood: 'rise', isEnd: true },
  ].filter(Boolean);
}
