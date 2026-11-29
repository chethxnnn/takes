import { useEffect, useRef, useState } from 'react';
import { prefs } from '../../lib/prefs';
import { sfx } from '../../lib/sound';
import { I } from '../ui/Icons';

/** Accepts a YouTube video or playlist link and returns what the player needs. */
export function parseYouTube(url = '') {
  try {
    const u = new URL(url.trim());
    const list = u.searchParams.get('list');
    let id = u.searchParams.get('v') || '';
    if (u.hostname.includes('youtu.be')) id = u.pathname.slice(1);
    if (u.pathname.startsWith('/embed/') || u.pathname.startsWith('/shorts/')) id = u.pathname.split('/')[2];
    return id || list ? { id: id || null, list: list || null } : null;
  } catch { return null; }
}

let apiP = null;
const loadApi = () => (apiP ||= new Promise((res) => {
  if (window.YT?.Player) { res(window.YT); return; }
  const prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => { prev?.(); res(window.YT); };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; document.head.appendChild(s);
}));

/**
 * Background music from a YouTube link the admin sets. Off until the visitor turns it on,
 * low volume, and the player stays visible while it plays (YouTube requires a visible player).
 */
export default function BgMusic({ url, on }) {
  const src = parseYouTube(url);
  const host = useRef(null); const player = useRef(null);
  const [title, setTitle] = useState('');
  const [mini, setMini] = useState(false);
  useEffect(() => {
    if (!on || !src) return undefined;
    let dead = false;
    loadApi().then((YT) => {
      if (dead || !host.current) return;
      player.current = new YT.Player(host.current, {
        host: 'https://www.youtube-nocookie.com', width: '320', height: '180',
        videoId: src.id || undefined,
        playerVars: { autoplay: 1, controls: 1, loop: 1, rel: 0, modestbranding: 1, playsinline: 1, ...(src.list ? { listType: 'playlist', list: src.list } : { playlist: src.id }) },
        events: {
          onReady: (e) => { e.target.setVolume(14); e.target.playVideo(); setTitle(e.target.getVideoData?.().title || ''); },
          onStateChange: (e) => { if (e.data === 1) setTitle(e.target.getVideoData?.().title || ''); },
        },
      });
    });
    return () => { dead = true; try { player.current?.destroy(); } catch { /* ignore */ } player.current = null; };
  }, [on, src?.id, src?.list]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!src) return null;
  if (!on) {
    return <button type="button" className="bgm-pill" onClick={() => { sfx.toggleOn(); prefs.set({ music: true }); }} aria-label="Play background music"><I.wave /><span>Music</span></button>;
  }
  return (
    <div className={`bgm ${mini ? 'mini' : ''}`}>
      <div className="bgm-h">
        <span className="bgm-eq" aria-hidden="true"><i /><i /><i /></span>
        <b title={title}>{title || 'Background music'}</b>
        <button type="button" aria-label={mini ? 'Show player' : 'Make smaller'} onClick={() => setMini((m) => !m)}><I.chevron style={{ transform: mini ? 'rotate(180deg)' : 'none' }} /></button>
        <button type="button" aria-label="Stop music" onClick={() => { sfx.toggleOff(); prefs.set({ music: false }); }}><I.close /></button>
      </div>
      <div className="bgm-v"><div ref={host} /></div>
    </div>
  );
}
