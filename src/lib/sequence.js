/** Turns an edit definition (a list of scene references) into timed clips. */
import { sortJobs, currentJob } from './tokens';
import { projectScript } from './narrate';
import { CODE, COMMITS } from '../data/making';

export const TONES = {
  clay: '#cc785c', kraft: '#d4a27f', teal: '#5db8a6', amber: '#e8a55a', olive: '#788c5d', fig: '#b07a8c', sky: '#6a9bcc', heather: '#9d9bc4', ink: '#3d3d3a',
};

export const TYPE_META = {
  title: { group: 'Open', tone: 'ink', icon: 'clapper' },
  chapter: { group: 'Story', tone: 'clay', icon: 'chapter' },
  project: { group: 'Work', tone: 'teal', icon: 'window' },
  job: { group: 'Career', tone: 'sky', icon: 'sheet' },
  education: { group: 'Career', tone: 'sky', icon: 'card' },
  toolkit: { group: 'Toolkit', tone: 'heather', icon: 'keys' },
  stats: { group: 'Media', tone: 'amber', icon: 'chart' },
  channel: { group: 'Media', tone: 'amber', icon: 'phone' },
  passion: { group: 'Off clock', tone: 'olive', icon: 'film' },
  video: { group: 'Footage', tone: 'olive', icon: 'play' },
  note: { group: 'Bloopers', tone: 'fig', icon: 'note' },
  contact: { group: 'Export', tone: 'clay', icon: 'export' },
  code: { group: 'Making of', tone: 'ink', icon: 'keys' },
  commits: { group: 'Making of', tone: 'olive', icon: 'sheet' },
};

const words = (s = '') => s.trim().split(/\s+/).filter(Boolean).length;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const slug = (s = '') => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const vis = (arr = []) => arr.filter((x) => x && x.visible !== false);

export function sentences(text = '') {
  // A full stop only ends a sentence when no letter or digit follows it, so "apnodhun.in" and "9.01" stay whole.
  return (text.match(/(?:[^.!?।]|[.!?।](?=[\p{L}\p{N}]))+(?:[.!?।]+|$)["'”’)🙏\s]*/gu) || [text]).map((s) => s.trim()).filter(Boolean);
}

/** What a clip says out loud and in its captions. Only chapters and projects speak. */
export function scriptOf(type, data) {
  if (type === 'chapter') return data.text || '';
  if (type === 'project') return projectScript(data);
  return '';
}

function dur(type, data, script) {
  switch (type) {
    case 'title': return 9;
    case 'chapter': return data.voice?.duration > 0 ? data.voice.duration + 0.8 : clamp(words(script) / 2.6, 12, 32);
    case 'project': return data.voice?.duration > 0 ? data.voice.duration + 0.8 : clamp(words(script) / 2.6, 10, 26);
    case 'job': return 11;
    case 'education': return 10;
    case 'toolkit': return 12;
    case 'stats': return 12;
    case 'channel': return 8;
    case 'passion': return 9;
    case 'video': return 14;
    case 'note': return 6.5;
    case 'contact': return 14;
    case 'code': return 15;
    case 'commits': return clamp(6 + data.length * 1.1, 12, 26);
    default: return 8;
  }
}

function label(type, data) {
  switch (type) {
    case 'title': return 'Cold open';
    case 'chapter': return data.title;
    case 'project': return data.title;
    case 'job': return data.company;
    case 'education': return 'Report card';
    case 'toolkit': return 'The kit';
    case 'stats': return 'Live numbers';
    case 'channel': return data.name;
    case 'passion': return data.title;
    case 'video': return data.title;
    case 'note': return data.title;
    case 'contact': return 'Export';
    case 'code': return data.title;
    case 'commits': return 'Build log';
    default: return type;
  }
}
function file(type, data) {
  if (type === 'code') return data.file.split('/').pop();
  if (type === 'commits') return 'git.log';
  const ext = { project: 'mp4', channel: 'mp4', passion: 'raw', video: 'mov', note: 'mov', toolkit: 'prfpset', contact: 'export' }[type] || 'mov';
  return `${slug(label(type, data)) || type}.${ext}`;
}

/** Every reference the admin can drop into an edit, with a readable name. */
export function availableRefs(c) {
  const out = [
    ['title', 'Cold open'], ['chapters', 'All story chapters'], ['projects', 'All projects'], ['jobs', 'All experience (newest first)'], ['job:current', 'Current job (follows your latest role)'],
    ['education', 'Report card (education)'], ['toolkit', 'The kit (skills)'], ['stats', 'Live numbers'], ['channels', 'All channels'],
    ['passions', 'All passions'], ['videos', 'All footage'], ['notes', 'All bloopers'], ['contact', 'Export (contact)'],
    ['code', 'Making of: the source code'], ['commits', 'Making of: the build log (git history)'],
  ];
  c.chapters.forEach((x) => out.push([`chapter:${x.id}`, `Chapter: ${x.title}`]));
  c.projects.forEach((x) => out.push([`project:${x.id}`, `Project: ${x.title}`]));
  c.experience.forEach((x) => out.push([`job:${x.id}`, `Job: ${x.company}`]));
  c.channels.forEach((x) => out.push([`channel:${x.id}`, `Channel: ${x.name} (${x.platform})`]));
  c.passions.forEach((x) => out.push([`passion:${x.id}`, `Passion: ${x.title}`]));
  c.videos.forEach((x) => out.push([`video:${x.id}`, `Footage: ${x.title}`]));
  c.notes.forEach((x) => out.push([`note:${x.id}`, `Blooper: ${x.title}`]));
  return out;
}

function resolve(ref, c) {
  const [kind, id] = ref.split(':');
  const one = (type, list) => { const d = vis(list).find((x) => x.id === id); return d ? [[type, d]] : []; };
  switch (kind) {
    case 'title': return [['title', c.profile]];
    case 'contact': return [['contact', c.profile]];
    case 'toolkit': return vis(c.skills).length ? [['toolkit', vis(c.skills)]] : [];
    case 'education': return vis(c.education).length ? [['education', vis(c.education)]] : [];
    case 'stats': return [['stats', c.stats]];
    case 'chapters': return vis(c.chapters).map((d) => ['chapter', d]);
    case 'projects': return [...vis(c.projects)].sort((a, b) => Number(!!b.featured) - Number(!!a.featured)).map((d) => ['project', d]);
    case 'jobs': return sortJobs(vis(c.experience)).map((d) => ['job', d]);
    case 'channels': return vis(c.channels).map((d) => ['channel', d]);
    case 'passions': return vis(c.passions).map((d) => ['passion', d]);
    case 'videos': return vis(c.videos).map((d) => ['video', d]);
    case 'notes': return vis(c.notes).map((d) => ['note', d]);
    case 'chapter': return one('chapter', c.chapters);
    case 'project': return one('project', c.projects);
    case 'job': if (id === 'current') { const j = currentJob(c); return j ? [['job', j]] : []; } return one('job', c.experience);
    case 'channel': return one('channel', c.channels);
    case 'passion': return one('passion', c.passions);
    case 'video': return one('video', c.videos);
    case 'note': return one('note', c.notes);
    case 'code': return id ? CODE.filter((x) => x.id === id).map((d) => ['code', d]) : CODE.map((d) => ['code', d]);
    case 'commits': { const out = []; for (let i = 0; i < COMMITS.length; i += 14) out.push(['commits', COMMITS.slice(i, i + 14)]); return out; }
    default: return [];
  }
}

export function buildScenes(c, seq) {
  if (!seq) return [];
  const raw = (seq.scenes || []).flatMap((r) => resolve(r, c));
  // Per-type counters so scenes can say "02 of 08".
  const totals = {}; raw.forEach(([t]) => { totals[t] = (totals[t] || 0) + 1; });
  const seen = {};
  let t = 0;
  return raw.map(([type, data], i) => {
    seen[type] = (seen[type] || 0) + 1;
    const script = scriptOf(type, data);
    const d = dur(type, data, script);
    const meta = TYPE_META[type];
    const s = {
      key: `${type}-${data?.id || i}-${i}`, i, type, data, script, dur: d, start: t, end: t + d,
      label: label(type, data), file: file(type, data), group: meta.group, tone: meta.tone, color: TONES[meta.tone],
      n: seen[type], of: totals[type], allChapters: vis(c.chapters), copy: c.copy || {}, facts: c._facts || {},
    };
    t += d;
    return s;
  });
}

export function visibleSequences(c) { return vis(c.sequences); }

/** Edits that exist even if the CMS copy predates them. */
export const BUILTIN = {
  making: { id: 'making', name: 'The Making Of', logline: 'How this site was built, cut from its own source code and git history', tone: 'ink', scenes: ['title', 'commits', 'code', 'contact'], cover: 2 },
};

/** A one-off edit made from a list of refs, like the job-description cut. */
export function customSequence(refs, name = 'A cut for you', logline = 'Edited to your brief') {
  const ok = /^(title|contact|toolkit|education|stats|chapters|projects|jobs|code|commits|(chapter|project|job|channel|passion|video|note|code):[\w-]+)$/;
  return { id: 'cut', name, logline, tone: 'clay', scenes: refs.filter((r) => ok.test(r)).slice(0, 16) };
}

/**
 * Which caption line is showing at progress p. With a voice-over the cues are exact
 * sentence start times from the voice script; without one, lines get time in
 * proportion to their length (better than equal slices).
 */
export function captionIndex(scene, p) {
  const lines = sentences(scene.script ?? scene.data.text);
  if (!lines.length) return 0;
  const local = p * scene.dur;
  const cues = scene.data.voice?.cues;
  if (scene.data.voice?.duration > 0 && Array.isArray(cues) && cues.length === lines.length) {
    let k = 0; for (let i = 0; i < cues.length; i++) if (local >= cues[i] - 0.05) k = i;
    return k;
  }
  const w = lines.map((l) => Math.max(3, words(l)));
  const total = w.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < w.length; i++) { acc += w[i] / total; if (p < acc) return i; }
  return lines.length - 1;
}

export const FPS = 24;
const p2 = (n) => String(Math.floor(n)).padStart(2, '0');
/** Timecode. With frames: HH:MM:SS:FF like any editor. Without: MM:SS for durations. */
export function tc(t, frames = true) {
  const s = Math.max(0, t || 0);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60), f = Math.floor((s % 1) * FPS);
  return frames ? `${p2(h)}:${p2(m)}:${p2(sec)}:${p2(f)}` : `${p2(m + h * 60)}:${p2(sec)}`;
}
export function humanDur(t) {
  const m = Math.floor(t / 60), s = Math.round(t % 60);
  return m ? `${m}m ${p2(s)}s` : `${s}s`;
}
