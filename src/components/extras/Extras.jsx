/**
 * The layer that sits over every page: the ⌘K palette, the control room (phone remote
 * and the new senses), the awards shelf, the screensaver, the tab that talks, the
 * console greeting and the background music. Mounted once, inside the router.
 */
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useContent } from '../../lib/content';
import { ui, getNow, cmd, onCmd } from '../../lib/bus';
import { visits, onAward, AWARDS, REELS } from '../../lib/visits';
import { followEyes, useSenses } from '../../lib/senses';
import { usePrefs } from '../../lib/prefs';
import { sfx } from '../../lib/sound';
import { useToast } from '../../App';
import { I } from '../ui/Icons';
import { reach } from '../../lib/guest';

const Palette = lazy(() => import('./Palette'));
const ControlRoom = lazy(() => import('./ControlRoom'));
const Awards = lazy(() => import('./Awards'));
const Capsule = lazy(() => import('./Capsule'));
const HandPreview = lazy(() => import('./HandPreview'));
const BgMusic = lazy(() => import('./BgMusic'));
const Screensaver = lazy(() => import('./Screensaver'));

/* ───────── The console, for the engineers who open it ───────── */
function greet(c) {
  if (window.takes) return;
  const f = c._facts || {};
  const big = 'font: italic 600 34px Georgia, serif; color: #cc785c; padding: 6px 0;';
  const body = 'font: 13px/1.6 ui-monospace, Menlo, monospace; color: #8e8b82;';
  console.log('%cTakes%c\n\nHello, fellow engineer. This whole site is one long edit by %s.\nReact 19, Vite, Supabase, an rAF clock that drives --p in CSS, and a voice-over made with Kokoro.\n\nType takes.help() to see what else is in here.', big, body, f.name || 'the author');
  window.takes = {
    help() {
      visits.award('console');
      console.log('%ctakes.source()%c  where the code lives\n%ctakes.awards()%c  what you have unlocked\n%ctakes.reel()%c    there is a golden reel hidden in this console\n%ctakes.hire()%c    the shortest path to an email', 'color:#cc785c', 'color:inherit', 'color:#cc785c', 'color:inherit', 'color:#cc785c', 'color:inherit', 'color:#cc785c', 'color:inherit');
      return 'Have fun.';
    },
    source() { return 'https://github.com/chethxnnn/takes'; },
    awards() { return Object.keys(visits.get().awards).map((k) => AWARDS[k]?.[0]).filter(Boolean); },
    reel() { visits.reel(4); return 'Golden reel 4 of 5. You found the one in the console.'; },
    hire() { window.open(reach(c, 'Found you through the console'), '_blank', 'noopener'); return 'Opening the way in.'; },
  };
}

/* ───────── The tab that talks ───────── */
function useTabTalk(c) {
  useEffect(() => {
    let orig = document.title; let away = 0; let iv = null; let back = null;
    const icon = document.querySelector('link[rel="icon"][type="image/svg+xml"]') || document.querySelector('link[rel="icon"]');
    const origIcon = icon?.getAttribute('href');
    const paused = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#141413"/><rect x="10" y="9" width="4" height="14" rx="1" fill="#faf9f5"/><rect x="18" y="9" width="4" height="14" rx="1" fill="#faf9f5"/><circle cx="26" cy="6" r="4" fill="#d4574a"/></svg>')}`;
    const first = c._facts?.firstName || 'He';
    const onVis = () => {
      if (document.hidden) {
        clearTimeout(back); orig = document.title; away = Date.now();
        const n = getNow();
        const lines = n?.playing ? [`▶ Still playing: ${n.label}`, `${n.label} · come back for the next cut`]
          : n?.where === 'cinema' ? ['🎬 Your seat is still warm', 'The interval is not over yet'] : [`✂ ${first} is still editing`, '🎬 Paused on your last take'];
        let k = 0; document.title = lines[0];
        iv = setInterval(() => { k += 1; document.title = lines[k % lines.length]; }, 2600);
        if (icon) icon.setAttribute('href', paused);
      } else {
        clearInterval(iv);
        if (icon && origIcon) icon.setAttribute('href', origIcon);
        if (Date.now() - away > 4000) { document.title = '👋 Welcome back'; back = setTimeout(() => { document.title = orig; }, 1600); } else document.title = orig;
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); clearInterval(iv); clearTimeout(back); };
  }, [c._facts?.firstName]); // eslint-disable-line react-hooks/exhaustive-deps
}

/* ───────── Award toasts ───────── */
function AwardToasts() {
  const [list, setList] = useState([]);
  useEffect(() => onAward((id) => {
    if (id.startsWith('reel:')) return;
    const k = Math.random().toString(36).slice(2);
    setList((l) => [...l.slice(-1), { k, id }]); sfx.chime();
    setTimeout(() => setList((l) => l.filter((x) => x.k !== k)), 4200);
  }), []);
  return (
    <div className="award-wrap" aria-live="polite">
      <AnimatePresence>
        {list.map((a) => (
          <motion.button type="button" key={a.k} className="award-toast" onClick={() => ui.open('awards')}
            initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }} transition={{ type: 'spring', bounce: 0.3, duration: 0.5 }}>
            <span className="at-ico"><I.trophy /></span>
            <span><em>Award unlocked</em><b>{AWARDS[a.id][0]}</b><small>{AWARDS[a.id][1]}</small></span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}

export default function Extras() {
  const { content } = useContent();
  const nav = useNavigate();
  const loc = useLocation();
  const pr = usePrefs();
  const sn = useSenses();
  const [open, setOpen] = useState(null); // 'palette' | 'control' | 'awards' | 'capsule'
  const [arg, setArg] = useState(null);
  const [saver, setSaver] = useState(false);
  const openRef = useRef(open); openRef.current = open;

  useEffect(() => { greet(content); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useTabTalk(content);
  useEffect(() => followEyes(), []);
  useEffect(() => {
    const h = new Date().getHours(); if (h < 5) visits.award('night-owl');
    if (visits.returning()) visits.award('loyal');
  }, []);
  useEffect(() => ui.on((name, a) => { setArg(a ?? null); setOpen(name); }), []);

  // ⌘K / Ctrl+K anywhere, and "?" for the control room.
  useEffect(() => {
    const k = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => (o === 'palette' ? null : 'palette')); return; }
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'Escape' && openRef.current) { e.stopImmediatePropagation(); setOpen(null); }
    };
    addEventListener('keydown', k, true);
    return () => removeEventListener('keydown', k, true);
  }, []);

  // Commands that are about places, not playback.
  useEffect(() => onCmd((name) => {
    if (name === 'home') { nav('/'); return true; }
    if (name === 'cinema') { nav('/cinema'); return true; }
    return false;
  }), [nav]);

  // The screensaver: a minute and a half of stillness on a page that isn't playing.
  useEffect(() => {
    const calm = /^\/($|read|for|card|press|multiverse)/.test(loc.pathname);
    if (!calm) return undefined;
    let t; const wake = () => { clearTimeout(t); t = setTimeout(() => { if (!getNow()?.playing && !openRef.current && !document.hidden) setSaver(true); }, 90_000); };
    wake(); const ev = ['pointermove', 'keydown', 'scroll', 'touchstart', 'wheel'];
    ev.forEach((e) => addEventListener(e, wake, { passive: true, capture: true }));
    return () => { clearTimeout(t); ev.forEach((e) => removeEventListener(e, wake, { capture: true })); };
  }, [loc.pathname]);

  const close = () => setOpen(null);
  const hideMusic = /^\/(edit|cinema|admin|remote|read\/radio)/.test(loc.pathname);
  return (
    <>
      <AwardToasts />
      <Suspense fallback={null}>
        <AnimatePresence>
          {open === 'palette' && <Palette key="pal" onClose={close} />}
          {open === 'control' && <ControlRoom key="ctl" onClose={close} />}
          {open === 'awards' && <Awards key="aw" onClose={close} />}
          {open === 'capsule' && <Capsule key="cap" onClose={close} arg={arg} />}
        </AnimatePresence>
        {sn.hand === 'on' && <HandPreview />}
        {saver && <Screensaver onExit={() => setSaver(false)} />}
        {content.settings?.bgMusicUrl && !hideMusic && <BgMusic url={content.settings.bgMusicUrl} on={pr.music} />}
      </Suspense>
      {sn.heard && (sn.voice === 'on' || sn.clap === 'on' || sn.hand === 'on') && <div className="heard" key={sn.heard}>{sn.heard}</div>}
    </>
  );
}

export { cmd };
export { GoldenReel, useOnSet } from './bits';
