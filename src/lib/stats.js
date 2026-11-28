import { useEffect, useState } from 'react';
import { MODE } from './content';

/**
 * Live audience numbers.
 * Supabase mode (deployed on Vercel): the /api/stats function fetches YouTube (Data API, free key), GitHub (public API) and
 * Instagram (Graph API business discovery, free token) and caches the result.
 * Local mode: the browser asks GitHub directly, and YouTube too if a key is provided.
 * Anything that cannot be fetched falls back to the numbers set by hand in the admin.
 */
const CACHE = 'takes.stats.v1';
const TTL = 10 * 60 * 1000;

async function localFetch(cfg) {
  const out = { youtube: [], github: null, instagram: [], fetchedAt: new Date().toISOString(), source: 'browser' };
  const jobs = [];
  if (cfg.githubUser) {
    jobs.push((async () => {
      const [u, repos] = await Promise.all([
        fetch(`https://api.github.com/users/${cfg.githubUser}`).then((r) => (r.ok ? r.json() : null)),
        fetch(`https://api.github.com/users/${cfg.githubUser}/repos?per_page=100`).then((r) => (r.ok ? r.json() : [])),
      ]);
      if (u) out.github = { followers: u.followers, repos: u.public_repos, stars: (repos || []).reduce((a, r) => a + (r.stargazers_count || 0), 0), live: true };
    })().catch(() => {}));
  }
  const key = import.meta.env.VITE_YOUTUBE_API_KEY;
  if (key) {
    (cfg.youtubeHandles || []).forEach((h) => jobs.push((async () => {
      const r = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&forHandle=${encodeURIComponent(h)}&key=${key}`).then((x) => x.json());
      const ch = r.items?.[0];
      if (ch) out.youtube.push({ handle: h, title: ch.snippet.title, views: +ch.statistics.viewCount, subscribers: +ch.statistics.subscriberCount, videos: +ch.statistics.videoCount, live: true });
    })().catch(() => {})));
  }
  await Promise.all(jobs);
  return out;
}

/** Merge live numbers over the manual ones, remembering which is which. */
export function summarise(raw, cfg) {
  const m = cfg.manual || {};
  const ytLive = (raw?.youtube || []).filter((x) => x.live);
  const igLive = (raw?.instagram || []).filter((x) => x.live);
  const yt = ytLive.length ? { views: ytLive.reduce((a, x) => a + x.views, 0), subscribers: ytLive.reduce((a, x) => a + x.subscribers, 0), live: true }
    : { views: +m.youtubeViews || 0, subscribers: +m.youtubeSubscribers || 0, live: false };
  const ig = igLive.length ? { followers: igLive.reduce((a, x) => a + x.followers, 0), views: +m.instagramViews || 0, live: true }
    : { followers: +m.instagramFollowers || 0, views: +m.instagramViews || 0, live: false };
  const gh = raw?.github?.live ? raw.github : { followers: +m.githubFollowers || 0, repos: 0, stars: 0, live: false };
  const li = { connections: +m.linkedinConnections || 0, live: false };
  const computedViews = yt.views + ig.views;
  const totalViews = Math.max(computedViews, yt.live ? computedViews : +m.totalViews || 0);
  const computedAudience = yt.subscribers + ig.followers + gh.followers + li.connections;
  const audience = Math.max(computedAudience, +m.audience || 0);
  const anyLive = yt.live || ig.live || gh.live;
  return {
    totalViews, audience, anyLive, fetchedAt: raw?.fetchedAt || null,
    rows: [
      { key: 'youtube', label: 'YouTube', value: yt.views, unit: 'views', sub: yt.subscribers ? `${fmt(yt.subscribers)} subscribers` : '', live: yt.live, color: '#d4574a' },
      { key: 'instagram', label: 'Instagram', value: ig.views, unit: 'views', sub: ig.followers ? `${fmt(ig.followers)} followers` : '', live: ig.live, color: '#c46b8a' },
      { key: 'linkedin', label: 'LinkedIn', value: li.connections, unit: 'connections', sub: '', live: false, color: '#5a86b8' },
      { key: 'github', label: 'GitHub', value: gh.live ? gh.repos : gh.followers, unit: gh.live ? 'public repos' : 'followers', sub: gh.live ? `${gh.followers} followers, ${gh.stars} stars` : '', live: gh.live, color: '#3d3d3a' },
    ],
    raw,
  };
}

export function fmt(n, compact = false) {
  if (n == null || Number.isNaN(n)) return '0';
  if (compact) {
    if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}K`;
  }
  return Math.round(n).toLocaleString('en-US');
}

export function useLiveStats(cfg) {
  const [raw, setRaw] = useState(() => { try { const c = JSON.parse(sessionStorage.getItem(CACHE)); return c && Date.now() - c.t < TTL ? c.v : null; } catch { return null; } });
  useEffect(() => {
    if (raw) return undefined;
    let dead = false;
    (async () => {
      let v = null;
      if (MODE === 'supabase') v = await fetch('/api/stats').then((r) => (r.ok ? r.json() : null)).catch(() => null);
      // Fill whatever the server could not fetch (for example GitHub rate-limiting a shared server IP) from the browser.
      const c = cfg || {};
      const missGh = !v?.github && c.githubUser;
      const missYt = !(v?.youtube || []).length && (c.youtubeHandles || []).length && import.meta.env.VITE_YOUTUBE_API_KEY;
      if (!v || missGh || missYt) {
        const l = await localFetch(c).catch(() => null);
        if (l) v = v ? { ...v, github: v.github || l.github, youtube: (v.youtube || []).length ? v.youtube : l.youtube } : l;
      }
      if (!dead && v) { setRaw(v); try { sessionStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), v })); } catch { /* ignore */ } }
    })();
    return () => { dead = true; };
  }, [raw, cfg]);
  return summarise(raw, cfg || {});
}

export function ago(iso) {
  if (!iso) return '';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
