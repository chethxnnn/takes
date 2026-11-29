import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useContent } from '../../lib/content';
import { sentences } from '../../lib/sequence';
import { visits } from '../../lib/visits';
import { sfx } from '../../lib/sound';

const DEVA = /[ऀ-ॿ]/;

/**
 * Leave the page alone for a while and it turns into a screensaver: the wordmark drifts
 * like an old DVD player, lines from the story fade in and out, and if the logo ever
 * lands exactly in a corner, everyone in the room cheers.
 */
export default function Screensaver({ onExit }) {
  const { content: c } = useContent();
  const box = useRef(null); const logo = useRef(null);
  const [hue, setHue] = useState(0);
  const [corner, setCorner] = useState(0);
  const lines = useMemo(() => c.chapters.filter((x) => x.visible !== false).flatMap((ch) => sentences(ch.text).filter((s) => !DEVA.test(s) && s.length > 30 && s.length < 140).slice(0, 2).map((s) => ({ s, t: ch.title }))), [c.chapters]);
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((v) => v + 1), 7000); return () => clearInterval(id); }, []);

  useEffect(() => {
    let raf; let x = 80; let y = 60; let vx = 1.6; let vy = 1.25; let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(40, now - last) / 16.7; last = now;
      const W = box.current?.clientWidth || innerWidth; const H = box.current?.clientHeight || innerHeight;
      const w = logo.current?.offsetWidth || 200; const h = logo.current?.offsetHeight || 80;
      x += vx * dt; y += vy * dt;
      let hx = false; let hy = false;
      if (x <= 0) { x = 0; vx = Math.abs(vx); hx = true; } else if (x + w >= W) { x = W - w; vx = -Math.abs(vx); hx = true; }
      if (y <= 0) { y = 0; vy = Math.abs(vy); hy = true; } else if (y + h >= H) { y = H - h; vy = -Math.abs(vy); hy = true; }
      if (hx || hy) setHue((v) => (v + 47) % 360);
      if (hx && hy) { setCorner((n) => n + 1); visits.award('corner'); sfx.chime(); }
      if (logo.current) logo.current.style.transform = `translate(${x}px, ${y}px)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const exit = () => onExit();
    const t = setTimeout(() => { ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((e) => addEventListener(e, exit, { once: true })); }, 400);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((e) => removeEventListener(e, exit)); };
  }, [onExit]);

  const line = lines.length ? lines[k % lines.length] : null;
  const time = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  return (
    <motion.div className="saver" ref={box} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }} role="presentation">
      <div className="saver-logo" ref={logo} style={{ '--h': hue }}>
        <b>{c.settings.appName || 'Takes'}</b><i />
      </div>
      {corner > 0 && <motion.div key={corner} className="saver-corner" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: [0, 1, 1, 0], scale: 1 }} transition={{ duration: 2.4 }}>It hit the corner.</motion.div>}
      {line && <motion.p key={k} className="saver-line" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.4 }}>“{line.s}”<span>{line.t}</span></motion.p>}
      <span className="saver-hint">{time} · move to wake</span>
    </motion.div>
  );
}
