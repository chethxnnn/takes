/**
 * Shared helpers for the read-mode formats. Everything is drawn from the CMS
 * content, and quotes are always the narrator's own sentences, never invented.
 */
import { sentences } from '../../lib/sequence';
import { sortJobs } from '../../lib/tokens';
import { projectScript } from '../../lib/narrate';

export const vis = (a = []) => a.filter((x) => x && x.visible !== false);
export const host = (u = '') => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
export const plain = (s = '') => String(s).replace(/\*(.+?)\*/g, '$1');
export const trimDot = (s = '') => String(s).trim().replace(/[.!?।]+$/, '');
export function list(items, and = 'and') {
  const a = items.filter(Boolean);
  if (a.length < 2) return a[0] || '';
  return `${a.slice(0, -1).join(', ')} ${and} ${a[a.length - 1]}`;
}
const DEVA = /[ऀ-ॿ]/;

/** The most quotable sentence of a text: a real sentence, not too short, not too long. */
export function quotable(text = '', { min = 7, max = 170, skip = 0 } = {}) {
  const s = sentences(text).filter((x) => !DEVA.test(x));
  const good = s.filter((x) => { const w = x.split(/\s+/).length; return w >= min && x.length <= max; });
  return (good[skip] || good[0] || s[0] || '').trim();
}
/** A short line, good for a speech bubble. */
export function punchy(text = '', max = 90) {
  const s = sentences(text).filter((x) => !DEVA.test(x) && x.length <= max && x.split(/\s+/).length >= 3);
  return (s.sort((a, b) => a.length - b.length)[Math.min(1, s.length - 1)] || s[0] || '').trim();
}

export function story(c) {
  const f = c._facts || {};
  const chapters = vis(c.chapters);
  const projects = vis(c.projects);
  const featured = projects.filter((p) => p.featured).length ? projects.filter((p) => p.featured) : projects.slice(0, 3);
  const jobs = sortJobs(vis(c.experience));
  const byArt = (art) => chapters.find((x) => x.art === art);
  const km = byArt('km');
  const firstYear = km?.year || (String(c.profile.lede || '').match(/\b(19|20)\d{2}\b/) || [])[0] || '';
  return {
    c, f, p: c.profile, chapters, projects, featured, jobs,
    edu: vis(c.education), skills: vis(c.skills), channels: vis(c.channels), passions: vis(c.passions), notes: vis(c.notes),
    wip: projects.find((x) => x.status === 'In progress'),
    firstYear, byArt, script: projectScript,
  };
}

export const today = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
/** The visitor's name, if they gave one at the cinema box office. */
export const guestName = () => { try { return (localStorage.getItem('takes.cinema.name') || '').split(' ')[0]; } catch { return ''; } };
