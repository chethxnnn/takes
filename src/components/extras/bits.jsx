/** Small pieces of the extras layer that pages import directly, kept out of the lazy chunk. */
import { useEffect, useState } from 'react';
import { visits, REELS } from '../../lib/visits';
import { sfx } from '../../lib/sound';
import { useToast } from '../../App';

/* ───────── A golden reel, hidden somewhere ───────── */
export function GoldenReel({ n, className = '', label }) {
  const toast = useToast();
  const [found, setFound] = useState(() => visits.get().reels.includes(n));
  if (found) return null;
  return (
    <button type="button" className={`golden-reel ${className}`} aria-label={label || 'A golden film reel'}
      onClick={(e) => { e.stopPropagation(); sfx.chime(); visits.reel(n); setFound(true); toast(`Golden reel ${visits.get().reels.length} of ${REELS} found`); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#e8b04a" stroke="#9c6a14" strokeWidth="1.4" /><circle cx="12" cy="12" r="2.2" fill="#9c6a14" />{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={12 + 5.6 * Math.cos((a * Math.PI) / 180)} cy={12 + 5.6 * Math.sin((a * Math.PI) / 180)} r="2" fill="#fff3d6" stroke="#9c6a14" strokeWidth=".8" />)}</svg>
    </button>
  );
}

/* ───────── Live from the set: what's being worked on right now ───────── */
export function useOnSet(c) {
  const [push, setPush] = useState(null);
  const user = c.stats?.githubUser;
  useEffect(() => {
    if (!user) return undefined;
    const KEY = `takes.onset.${user}`;
    try { const v = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (v) { setPush(v); return undefined; } } catch { /* ignore */ }
    let dead = false;
    fetch(`https://api.github.com/users/${user}/events/public?per_page=20`).then((r) => (r.ok ? r.json() : [])).then((ev) => {
      const e = (ev || []).find((x) => x.type === 'PushEvent');
      if (!e || dead) return;
      const v = { repo: e.repo?.name, at: e.created_at, msg: e.payload?.commits?.[e.payload.commits.length - 1]?.message?.split('\n')[0] || '' };
      setPush(v); try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ }
    }).catch(() => {});
    return () => { dead = true; };
  }, [user]);
  return { text: (c.settings?.onSet || '').trim(), push };
}

