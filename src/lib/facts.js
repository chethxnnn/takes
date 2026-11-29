/**
 * Live facts that any text in the CMS can reference with {curly} tokens.
 * Change jobs in the admin and every line that says {company} or {role}
 * updates on its own: the headline, the cold open, the export dialog, the screenplay.
 *
 *   {name} {firstName} {role} {company} {jobSince} {location} {city} {status}
 *   {age} {birthYear} {years} {yearsWords} {chapters} {chaptersWords}
 *   {projects} {projectsWords} {edits} {editsWords} {year}
 */
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function words(n) {
  n = Math.max(0, Math.floor(n));
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : '');
  return String(n);
}
const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);
const vis = (a = []) => a.filter((x) => x && x.visible !== false);

/** "Jan 2026" or "2026-01" to a timestamp; unknown dates sort last. */
export function when(s = '') {
  if (!s) return 0;
  const t = Date.parse(/^\d{4}$/.test(s.trim()) ? `1 Jan ${s}` : /^[A-Za-z]{3,9}\s+\d{4}$/.test(s.trim()) ? `1 ${s}` : s);
  return Number.isNaN(t) ? 0 : t;
}

/** Current job first, then most recent end date. The admin order does not matter. */
export function sortJobs(list = []) {
  return [...list].sort((a, b) => {
    const ac = !a.end, bc = !b.end;
    if (ac !== bc) return ac ? -1 : 1;
    return (when(b.end) || when(b.start)) - (when(a.end) || when(a.start)) || when(b.start) - when(a.start);
  });
}

export function currentJob(c) {
  const jobs = sortJobs(vis(c.experience));
  return jobs.find((j) => !j.end) || jobs[0] || null;
}

/**
 * Today's date in your home time zone (Settings > Time zone, default India), so every
 * visitor in the world sees your age change on the same day: your birthday.
 */
export function today(tz = 'Asia/Kolkata') {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Asia/Kolkata', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { y: +parts.year, m: +parts.month - 1, d: +parts.day, key: `${parts.year}-${parts.month}-${parts.day}` };
  } catch {
    const n = new Date(); return { y: n.getFullYear(), m: n.getMonth(), d: n.getDate(), key: n.toDateString() };
  }
}

export function facts(c) {
  const p = c.profile || {};
  const job = currentJob(c);
  // Age is worked out from your date of birth every time the page loads (and again at
  // midnight), so it goes up by itself on your birthday. Parsed as a local date so
  // it is the same in every time zone.
  const m = String(p.born || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const born = m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  const now = today(c.settings?.timezone);
  let age = born ? now.y - born.getFullYear() : 0;
  if (born && (now.m < born.getMonth() || (now.m === born.getMonth() && now.d < born.getDate()))) age -= 1;
  age = Math.max(0, age);
  const counts = { chapters: vis(c.chapters).length, projects: vis(c.projects).length, edits: vis(c.sequences).length };
  return {
    name: p.name || '', firstName: (p.name || '').split(' ')[0], location: p.location || '', city: (p.location || '').split(',')[0], status: p.status || '',
    role: job?.role || '', company: job?.company || '', jobSince: job?.start || '',
    age: String(age), birthYear: born ? String(born.getFullYear()) : '', years: String(age), yearsWords: words(age), YearsWords: cap(words(age)),
    chapters: String(counts.chapters), chaptersWords: words(counts.chapters), ChaptersWords: cap(words(counts.chapters)),
    projects: String(counts.projects), projectsWords: words(counts.projects), ProjectsWords: cap(words(counts.projects)),
    edits: String(counts.edits), editsWords: words(counts.edits), EditsWords: cap(words(counts.edits)),
    year: String(now.y),
  };
}

export function fill(str, f) {
  if (typeof str !== 'string') return str;
  const out = str.replace(/\{(\w+)\}/g, (m, k) => (f[k] !== undefined && f[k] !== '' ? f[k] : m));
  // "a {role}" becomes "an Analyst" when the filled word starts with a vowel sound.
  return out.replace(/\b([Aa]) ([AEIO][a-z])/g, (m, a, w) => `${a}n ${w}`);
}
function deep(v, f) {
  if (typeof v === 'string') return fill(v, f);
  if (Array.isArray(v)) return v.map((x) => deep(x, f));
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = deep(v[k], f); return o; }
  return v;
}

export function applyTokens(raw) {
  const f = facts(raw);
  const out = deep(raw, f);
  // An empty headline follows the current job automatically. So does one that was typed
  // by hand as "<role> at <company>" for any job on the list, so switching jobs never
  // leaves an old title stuck on the site.
  const typed = (out.profile.headline || '').trim().toLowerCase();
  const stale = typed && (raw.experience || []).some((j) => typed === `${j.role || ''} at ${j.company || ''}`.trim().toLowerCase());
  if (!typed || stale) out.profile = { ...out.profile, headline: f.role && f.company ? `${f.role} at ${f.company}` : f.role || f.company || '' };
  out._facts = f;
  return out;
}

export const TOKEN_HELP = 'Tokens: {role} {company} {age} {years} {yearsWords} {name} {city} {status} {chapters} {projects} {edits} {editsWords}. Wrap words in *stars* for the accent italic.';
