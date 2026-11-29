/**
 * The multiplex programme. Every genre film is one JSON file in src/data/films; its voice
 * pack (made by tools/filmvoice.py) lives in public/voice/films/<id>.json and is fetched
 * when the film is opened, so the lobby stays light.
 */
import { useEffect, useState } from 'react';

const files = import.meta.glob('../../../data/films/*.json', { eager: true, import: 'default' });
const ORDER = ['repository', 'udhaar', 'peak-hour', 'retrieval', 'cut-to-the-beat', 'passphrase', 'engineers-cut'];
export const FILMS = Object.values(files).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
export const filmById = (id) => FILMS.find((f) => f.id === id) || null;

/** Every planned film is built; the lobby has no coming-soon slots left. */
export const SOON = [];

const words = (s = '') => s.trim().split(/\s+/).filter(Boolean).length;
const packs = {};
export function useVoicePack(id) {
  const [pack, setPack] = useState(() => packs[id] || null);
  useEffect(() => {
    if (!id || id === 'original' || packs[id]) { setPack(packs[id] || null); return undefined; }
    let dead = false;
    fetch(`/voice/films/${id}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((j) => { packs[id] = j; if (!dead) setPack(j); });
    return () => { dead = true; };
  }, [id]);
  return pack;
}

function scene(f, s, pack, extra = {}) {
  const v = pack?.[s.id];
  const voice = v?.url ? v : null;
  const text = s.text || '';
  const dur = s.dur || (voice ? voice.duration + 1.2 : Math.max(8, words(text) / 2.2 + 1.5));
  return { key: `${f.id}-${s.id}`, kind: 'genre', set: s.set, grade: f.grade, props: s.props, lower: s.lower, script: text, voice, data: { text, voice, art: s.props?.art }, mood: f.mood, dur, ...extra };
}

/** The whole film: certificate, the scenes, credits, then the stinger. */
export function buildGenre(f, pack) {
  const body = f.scenes.map((s) => scene(f, s, pack));
  const reel = [
    { key: `${f.id}-silence`, kind: 'silence', dur: 5, mood: f.mood },
    { key: `${f.id}-cert`, kind: 'certificate', dur: 7, mood: f.mood, film: f },
    ...body,
    { key: `${f.id}-credits`, kind: 'credits', dur: 30, mood: 'credits', film: f },
    f.stinger && scene(f, f.stinger, pack, { mood: null }),
  ].filter(Boolean);
  return { reel, runtime: reel.reduce((a, s) => a + s.dur, 0) };
}

/** A trailer cut from the film itself: the film's own taglines between its busiest frames. */
export function buildGenreTrailer(f, pack) {
  const body = f.scenes.filter((s) => s.set !== 'card');
  const pickN = Math.min(6, body.length);
  const picks = Array.from({ length: pickN }, (_, i) => body[Math.round((i * (body.length - 1)) / Math.max(1, pickN - 1))]);
  const card = (k, lines, dur = 2.8) => {
    const v = pack?.[`tr${k}`]; const voice = v?.url ? v : null;
    return { key: `gt-${f.id}-${k}`, kind: 'tcard', lines, dur: voice ? Math.max(dur, voice.duration + 0.9) : dur, mood: f.mood, voice, script: '', data: { voice } };
  };
  const lines = f.trailer || [];
  const out = [{ key: `gt-${f.id}-leader`, kind: 'tcard', lines: ['THE FOLLOWING PREVIEW HAS BEEN APPROVED', 'FOR ALL AUDIENCES'], dur: 3.4, mood: null, green: true }];
  picks.forEach((s, i) => {
    if (lines[i]) out.push(card(i, [lines[i]]));
    out.push({ ...scene(f, s, null), key: `gt-${f.id}-${s.id}`, script: '', voice: null, pFrom: 0.25 + (i % 3) * 0.1, pTo: 0.7 + (i % 2) * 0.1, dur: 2.6 });
  });
  out.push({ key: `gt-${f.id}-title`, kind: 'tcard', lines: [f.title.toUpperCase()], dur: 3.6, mood: f.mood, isTitle: true });
  out.push({ key: `gt-${f.id}-now`, kind: 'tcard', lines: ['NOW SHOWING', f.tagline], dur: 3.6, mood: f.mood, isEnd: true });
  return out;
}

/** The runtime before the voice pack arrives, from the script length. */
export const estimate = (f) => buildGenre(f, null).runtime;

/** The lobby's sizzle reel: a few seconds of every film, between two voiced cards. */
export function buildSizzle(pack) {
  const vcard = (k, lines, extra = {}) => { const v = pack?.[k]; const voice = v?.url ? v : null; return { key: `sz-${k}`, kind: 'tcard', lines, dur: voice ? voice.duration + 1 : 3, mood: 'rise', voice, script: '', data: { voice }, ...extra }; };
  const slices = FILMS.map((f) => {
    const body = f.scenes.filter((s) => s.set !== 'card' && s.set !== 'chapter');
    const s = body[Math.floor(body.length / 2)] || f.scenes[0];
    return { ...scene(f, s, null), key: `sz-${f.id}`, script: '', voice: null, lower: `${f.title} · ${f.genre}`, pFrom: 0.35, pTo: 0.8, dur: 2.6, mood: 'rise' };
  });
  return [vcard('sizzle0', ['One life.', 'Eight films.']), ...slices, vcard('sizzle1', ['Pick how you want', 'to meet him.'], { isEnd: false })];
}
