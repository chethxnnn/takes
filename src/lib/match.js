/**
 * Reads a job description and finds what in this story matches it, without any AI and
 * without leaving the browser. Only real skills, projects and chapters are ever used:
 * anything the job asks for that isn't in the story is listed honestly as missing.
 */
const vis = (a = []) => a.filter((x) => x && x.visible !== false);
const norm = (s = '') => ` ${String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9+#.\s/-]/g, ' ').replace(/\s+/g, ' ')} `;

// Different ways a job post writes the same thing.
const SYN = {
  javascript: ['javascript', 'js', 'es6', 'ecmascript'], typescript: ['typescript', 'ts'], react: ['react', 'react.js', 'reactjs', 'react 19'],
  'node.js': ['node', 'node.js', 'nodejs'], express: ['express', 'express.js', 'expressjs'], 'next.js': ['next.js', 'nextjs'],
  python: ['python', 'py'], java: ['java'], sql: ['sql', 'mysql', 'postgres', 'postgresql', 'sqlite'], mongodb: ['mongodb', 'mongo', 'nosql'],
  'machine learning': ['machine learning', 'ml', 'scikit-learn', 'sklearn', 'random forest'], ai: ['ai', 'artificial intelligence', 'genai', 'generative ai', 'llm', 'llms', 'gpt', 'rag'],
  nlp: ['nlp', 'natural language'], tailwind: ['tailwind', 'tailwindcss'], css: ['css', 'scss', 'sass'], html: ['html', 'html5'],
  git: ['git', 'github', 'version control'], rest: ['rest', 'restful', 'rest api', 'rest apis', 'api', 'apis'], vercel: ['vercel'], aws: ['aws', 'amazon web services'],
  docker: ['docker', 'containers'], 'socket.io': ['socket.io', 'websocket', 'websockets', 'real-time', 'realtime'], flask: ['flask'], vite: ['vite'],
  supabase: ['supabase'], firebase: ['firebase'], figma: ['figma'], 'video editing': ['video editing', 'premiere', 'after effects', 'davinci', 'final cut', 'video'],
  'full stack': ['full stack', 'full-stack', 'fullstack', 'end to end', 'end-to-end'], frontend: ['frontend', 'front-end', 'front end', 'ui'], backend: ['backend', 'back-end', 'back end', 'server'],
  algorithms: ['algorithms', 'data structures', 'dsa'], 'c++': ['c++', 'cpp'],
};
// Common asks in job posts, so we can say honestly which ones the story doesn't cover.
const ASKS = ['typescript', 'react', 'node.js', 'python', 'java', 'sql', 'mongodb', 'aws', 'docker', 'kubernetes', 'go', 'rust', 'graphql', 'redis', 'kafka', 'azure', 'gcp', 'terraform', 'next.js', 'vue', 'angular', 'swift', 'kotlin', 'flutter', 'c++', 'machine learning', 'ai', 'nlp', 'tailwind', 'git', 'rest', 'ci/cd', 'testing', 'figma', 'spark', 'pytorch', 'tensorflow', 'django', 'spring', '.net', 'php', 'ruby'];
const ALIAS_EXTRA = { kubernetes: ['kubernetes', 'k8s'], go: ['golang', 'go lang'], 'ci/cd': ['ci/cd', 'ci cd', 'continuous integration'], testing: ['testing', 'unit tests', 'jest', 'cypress', 'playwright'], gcp: ['gcp', 'google cloud'], '.net': ['.net', 'dotnet', 'c#'] };

// Chapters that answer the soft side of a job post.
const THEMES = [
  ['badge', /\b(lead|leader|leadership|mentor|ownership|captain|manage)/, 'leadership'],
  ['hack', /\b(hackathon|fast[- ]paced|deadline|startup|ship|shipping|scrappy|0 to 1|zero to one|pressure)/, 'shipping under pressure'],
  ['km', /\b(video|content|creative|creator|storytelling|media|design|brand|social)/, 'creative work'],
  ['wifi', /\b(curious|curiosity|self[- ]?taught|learn|learning|hacker|tinker)/, 'curiosity'],
  ['cams', /\b(remote|async|communication|collaborat|cross[- ]functional)/, 'remote collaboration'],
  ['boss', /\b(enterprise|consult|client|stakeholder|scale|large[- ]scale|production)/, 'working at scale'],
];

const variants = (k) => SYN[k] || ALIAS_EXTRA[k] || [k];
const has = (text, words) => words.some((w) => { const v = norm(w).trim(); return v && new RegExp(`(^|[\\s/(])${v.replace(/[.+#?*()[\]\\]/g, '\\$&')}(?=$|[\\s/),.:;])`).test(text); });
const canon = (term) => {
  const t = norm(term).trim();
  const hit = Object.entries(SYN).find(([, ws]) => ws.some((w) => t === w || t.startsWith(`${w} `)));
  return hit ? hit[0] : t;
};

export function guessCompany(jd = '') {
  const m = jd.match(/\b(?:[Aa]t|[Jj]oin(?:ing)?|[Aa]bout)\s+([A-Z][\w&.-]+(?:[ \t](?:[A-Z][\w&.-]+|&)){0,2})/);
  const bad = /^(The|Our|We|You|This|A|An|Us|Company|Team|Role|Least|Scale)\b/;
  return m && !bad.test(m[1]) ? m[1].replace(/[.,]$/, '') : '';
}
export function guessRole(jd = '') {
  const line = jd.split('\n').map((l) => l.trim()).find((l) => /(engineer|developer|intern|analyst|designer|scientist|manager|architect|sde)/i.test(l) && l.length < 90);
  return line ? line.replace(/^(job title|role|position)\s*[:-]\s*/i, '').replace(/[.:]$/, '') : '';
}

export function matchJD(c, jd) {
  const text = norm(jd);
  const projects = vis(c.projects);
  const jobs = vis(c.experience);
  const own = new Map(); // canonical term -> display name
  const add = (t) => { const k = canon(t); if (k && !own.has(k)) own.set(k, t); };
  vis(c.skills).forEach((g) => (g.items || []).forEach(add));
  projects.forEach((p) => (p.stack || []).forEach(add));
  jobs.forEach((j) => (j.stack || []).forEach(add));

  const matched = [...own.entries()].filter(([k, name]) => has(text, [...variants(k), name])).map(([k, name]) => ({ k, name }));
  const mk = new Set(matched.map((m) => m.k));
  const missing = ASKS.filter((k) => !mk.has(k) && !own.has(k) && has(text, variants(k)));

  const scoreP = (p) => {
    const stack = (p.stack || []).map(canon);
    const body = norm(`${p.title} ${p.subtitle} ${p.summary} ${p.description}`);
    return matched.reduce((a, m) => a + (stack.includes(m.k) ? 3 : 0) + (has(body, variants(m.k)) ? 1 : 0), 0) + (p.featured ? 0.5 : 0);
  };
  const ranked = projects.map((p) => ({ p, s: scoreP(p) })).sort((a, b) => b.s - a.s);
  const picks = ranked.filter((r) => r.s >= 3).slice(0, 3);
  const chosen = picks.length ? picks : ranked.slice(0, 2);

  const chapters = vis(c.chapters);
  const theme = THEMES.map(([art, re, why]) => ({ art, why, ch: chapters.find((x) => x.art === art), n: (text.match(new RegExp(re.source, 'g')) || []).length })).filter((t) => t.ch && t.n).sort((a, b) => b.n - a.n)[0];
  const creative = /\b(content|creator|social media|video|youtube|instagram|audience)/.test(text);

  const refs = ['title', 'job:current', ...chosen.map((r) => `project:${r.p.id}`), theme && `chapter:${theme.ch.id}`, 'toolkit', creative && 'stats', 'contact'].filter(Boolean);
  const total = matched.length + missing.length;
  return {
    refs, matched, missing, coverage: total ? Math.round((matched.length / total) * 100) : 0,
    projects: chosen.map((r) => ({ id: r.p.id, title: r.p.title, why: (r.p.stack || []).filter((x) => mk.has(canon(x))).slice(0, 4) })),
    chapter: theme ? { id: theme.ch.id, title: theme.ch.title, why: theme.why } : null,
    creative, company: guessCompany(jd), role: guessRole(jd),
  };
}
