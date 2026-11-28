/**
 * Narration for project clips. Every project gets a voice-over script in the same
 * voice as the story chapters: first person, short sentences, a little Hinglish.
 *
 * If a project has its own `narration` (typed in /admin > Projects), that is used.
 * Otherwise one is written from the project's fields, so any project added later
 * gets a script the moment it is saved.
 *
 * tools/voiceover.py has a Python copy of autoNarration(). Keep the two in step.
 */

import seed from '../data/seed.json' with { type: 'json' };

// Scripts written for the starting projects. Used when a project saved before
// narration existed has none of its own, so the live site gets them without a reset.
const WRITTEN = Object.fromEntries((seed.projects || []).filter((p) => p.narration).map((p) => [p.id, p.narration]));

const OPENERS = {
  Personal: (t) => `${t} started as a personal itch I had to scratch.`,
  College: (t) => `${t} was built in college, somewhere between lectures and deadlines.`,
  Client: (t) => `${t} was built for a client, with a real deadline and real users.`,
  Work: (t) => `${t} was built on the job.`,
};
const CLOSERS = [
  'One more take for the reel.',
  'Built it, broke it, fixed it, shipped it.',
  'Every bug in it taught me something.',
  'Not perfect. But it runs, and that is the point.',
];

const end = (s = '') => { const t = String(s).trim(); return !t ? '' : /[.!?।]$/.test(t) ? t : `${t}.`; };
const host = (u = '') => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
function list(items) {
  const a = items.filter(Boolean);
  if (a.length < 2) return a[0] || '';
  return `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
}
function hash(s = '') { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

export function autoNarration(p = {}) {
  const title = (p.title || 'This project').trim();
  const out = [];
  out.push((OPENERS[p.type] || ((t) => `${t}.`))(title));
  if (p.summary) out.push(end(p.summary));
  // One more line from the description, if it adds something the summary does not.
  const extra = String(p.description || '').split('\n').join(' ').match(/[^.!?]+[.!?]+/g) || [];
  const add = extra.map((x) => x.trim()).find((x) => x.length > 30 && x.length < 170 && !String(p.summary || '').includes(x.slice(0, 24)));
  if (add) out.push(add);
  const stack = (p.stack || []).slice(0, 4);
  if (stack.length) out.push(`Under the hood: ${list(stack)}.`);
  const h = host(p.liveUrl);
  if (p.status === 'In progress') out.push('It is still in progress. Abhi kaam chal raha hai.');
  else if (p.status === 'Paused') out.push('It is paused for now. Paused, not abandoned.');
  else out.push(h ? `It shipped, and it is live at ${h}.` : 'It shipped.');
  out.push(CLOSERS[hash(p.id || title) % CLOSERS.length]);
  return out.join(' ');
}

/** The script written for a starting project, if it has one. */
export const writtenNarration = (id) => WRITTEN[id] || '';

/** The script a project clip speaks and captions. */
export function projectScript(p = {}) {
  return (p.narration || '').trim() || (p.narration === undefined && WRITTEN[p.id]) || autoNarration(p);
}
