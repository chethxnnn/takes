/**
 * GET /api/stats  (Vercel serverless function, free on Hobby)
 * Live audience numbers fetched on the server so keys never reach the browser.
 *   YouTube   Data API v3 channels.list?forHandle=   free key, 1 unit per call
 *   GitHub    public REST API                          no key needed
 *   Instagram Graph API business discovery             free, business or creator token
 * Which accounts to count comes from the "stats" section you edit in /admin.
 * Vercel's CDN caches the answer (s-maxage), and a copy is kept in Supabase so
 * a cold start still answers instantly.
 */
const env = (k) => process.env[k] || '';
const SB = env('SUPABASE_URL') || env('VITE_SUPABASE_URL');
const ANON = env('VITE_SUPABASE_ANON_KEY') || env('SUPABASE_ANON_KEY');
const SERVICE = env('SUPABASE_SERVICE_ROLE_KEY') || env('SUPABASE_SECRET_KEY');
const TTL = (Number(env('STATS_TTL_MINUTES')) || 360) * 60;

async function getJSON(url, headers = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'takes-portfolio', ...headers }, signal: ctrl.signal });
    if (!r.ok) throw new Error(`${r.status}`);
    return await r.json();
  } finally { clearTimeout(timer); }
}

// Legacy anon/service_role keys are JWTs and also go in Authorization. The newer
// sb_publishable_ / sb_secret_ keys go in the apikey header only.
const auth = (key) => (key.startsWith('eyJ') ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key });
const rest = (path, key) => getJSON(`${SB}/rest/v1/${path}`, auth(key));

async function config() {
  if (!SB || !ANON) return {};
  // The cleaned public copy (supabase/hardening.sql); the raw table before that file is run.
  try { const rows = await rest('public_sections?key=eq.stats&select=data', ANON); return rows?.[0]?.data || {}; } catch { /* not set up yet */ }
  try { const rows = await rest('sections?key=eq.stats&select=data', ANON); return rows?.[0]?.data || {}; } catch { return {}; }
}

async function youtube(handles = []) {
  const key = env('YOUTUBE_API_KEY');
  if (!key || !handles.length) return [];
  const out = await Promise.all(handles.map(async (h) => {
    try {
      const handle = h.startsWith('@') ? h : `@${h}`;
      const j = await getJSON(`https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&forHandle=${encodeURIComponent(handle)}&key=${key}`);
      const ch = j.items && j.items[0];
      if (!ch) return null;
      return { handle, title: ch.snippet.title, views: +ch.statistics.viewCount || 0, subscribers: +ch.statistics.subscriberCount || 0, videos: +ch.statistics.videoCount || 0, live: true };
    } catch { return null; }
  }));
  return out.filter(Boolean);
}

async function github(user) {
  if (!user) return null;
  const headers = env('GITHUB_TOKEN') ? { Authorization: `Bearer ${env('GITHUB_TOKEN')}` } : {};
  try {
    const [u, repos] = await Promise.all([
      getJSON(`https://api.github.com/users/${encodeURIComponent(user)}`, headers),
      getJSON(`https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100`, headers),
    ]);
    return { followers: u.followers || 0, repos: u.public_repos || 0, stars: (repos || []).reduce((a, r) => a + (r.stargazers_count || 0), 0), live: true };
  } catch { return null; }
}

async function instagram(usernames = []) {
  const token = env('IG_ACCESS_TOKEN'); const me = env('IG_USER_ID');
  if (!token || !me || !usernames.length) return [];
  const out = await Promise.all(usernames.map(async (name) => {
    try {
      const fields = `business_discovery.username(${name}){followers_count,media_count,username}`;
      const j = await getJSON(`https://graph.facebook.com/v21.0/${me}?fields=${encodeURIComponent(fields)}&access_token=${token}`);
      const b = j.business_discovery;
      return b ? { username: b.username, followers: b.followers_count || 0, posts: b.media_count || 0, live: true } : null;
    } catch { return null; }
  }));
  return out.filter(Boolean);
}

function timingSafe(a, b) {
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function cached() {
  if (!SB || !SERVICE) return null;
  try { const rows = await rest('stats_cache?id=eq.1&select=data', SERVICE); return rows?.[0]?.data || null; } catch { return null; }
}
async function store(v) {
  if (!SB || !SERVICE) return;
  try {
    await fetch(`${SB}/rest/v1/stats_cache`, {
      method: 'POST',
      headers: { ...auth(SERVICE), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ id: 1, data: v, fetched_at: new Date().toISOString() }),
    });
  } catch { /* cache is optional */ }
}

// A forced refresh spends your YouTube and Instagram API quota, so it needs the secret
// STATS_REFRESH_KEY (?fresh=1&key=...), or a cache that is already 10 minutes old.
const MIN_FORCE_AGE = 10 * 60 * 1000;

export default async function handler(req, res) {
  let v = await cached();
  const age = v ? Date.now() - new Date(v.fetchedAt).getTime() : Infinity;
  const secret = env('STATS_REFRESH_KEY');
  const keyOk = !!secret && typeof req.query?.key === 'string' && req.query.key.length === secret.length && timingSafe(req.query.key, secret);
  const force = req.query?.fresh === '1' && (keyOk || age > MIN_FORCE_AGE);
  const stale = !v || force || age > TTL * 1000;
  if (stale) {
    const cfg = await config();
    const [yt, gh, ig] = await Promise.all([youtube(cfg.youtubeHandles), github(cfg.githubUser), instagram(cfg.instagramUsernames)]);
    const fresh = { youtube: yt, github: gh, instagram: ig, fetchedAt: new Date().toISOString(), source: 'server' };
    const live = (x) => (x?.youtube || []).length + (x?.instagram || []).length + (x?.github ? 1 : 0);
    // Never let a failed round (rate limit, expired token) replace good numbers.
    if (live(fresh) >= live(v) || !v) { v = fresh; if (live(fresh)) await store(v); }
  }
  const anyLive = (v?.youtube || []).length || (v?.instagram || []).length || v?.github;
  // Only let the CDN hold on to an answer for long when it actually has live numbers.
  res.setHeader('Cache-Control', force ? 'no-store' : anyLive ? `public, s-maxage=${TTL}, stale-while-revalidate=86400` : 'public, s-maxage=300');
  res.status(200).json(v);
}
