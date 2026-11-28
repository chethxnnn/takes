import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useContent } from '../../lib/content';
import { sfx, unlockAudio } from '../../lib/sound';
import { reducedMotion } from '../../lib/prefs';

/**
 * A blank ivory page. A caret blinks, then two lines type themselves.
 * Clicking anywhere (or any key) rolls the edit with a clapperboard snap,
 * which also unlocks audio for the rest of the visit.
 */
export default function Loader({ onDone }) {
  const { content } = useContent();
  const l1 = content.settings.loaderLine1 || 'I did not make a portfolio.';
  const l2 = content.settings.loaderLine2 || 'I edited one.';
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [ready, setReady] = useState(false);
  const [frame, setFrame] = useState(0);
  const done = useRef(false);

  useEffect(() => {
    if (reducedMotion()) { setA(l1); setB(l2); setReady(true); return undefined; }
    let cancelled = false;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      await sleep(700);
      for (let i = 1; i <= l1.length && !cancelled; i++) { setA(l1.slice(0, i)); await sleep(l1[i - 1] === ' ' ? 70 : 38 + Math.random() * 40); }
      await sleep(650);
      for (let i = 1; i <= l2.length && !cancelled; i++) { setB(l2.slice(0, i)); await sleep(55 + Math.random() * 45); }
      await sleep(300);
      if (!cancelled) setReady(true);
    })();
    return () => { cancelled = true; };
  }, [l1, l2]);

  // Frame counter ticks like a camera magazine while you wait.
  useEffect(() => {
    const id = setInterval(() => setFrame((f) => f + 1), 1000 / 24);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    const t = setTimeout(() => roll(false), 4200);
    return () => clearTimeout(t);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  function roll(withGesture) {
    if (done.current) return;
    done.current = true;
    if (withGesture) { unlockAudio(); sfx.clap(); }
    onDone();
  }

  useEffect(() => {
    const k = (e) => { if (e.key === 'Tab') return; roll(true); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const typingA = a.length < l1.length;
  const s = Math.floor(frame / 24), f = frame % 24;

  return (
    <motion.div
      className="loader"
      role="button"
      tabIndex={0}
      aria-label="Open the portfolio"
      onPointerDown={() => roll(true)}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5, ease: [0.23, 1, 0.32, 1] } }}
    >
      <div className="loader-counter-l">REC</div>
      <div className="loader-counter num">{String(Math.floor(s / 60)).padStart(2, '0')}:{String(s % 60).padStart(2, '0')}:{String(f).padStart(2, '0')}</div>
      <motion.div className="loader-lines" exit={{ opacity: 0, y: -10, filter: 'blur(8px)', transition: { duration: 0.4 } }}>
        <h1 className="loader-l1">{a}{typingA && <span className="loader-caret" />}</h1>
        <p className="loader-l2">{b}{!typingA && <span className="loader-caret" style={{ background: 'var(--accent)' }} />}</p>
      </motion.div>
      <motion.div className="loader-foot" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: 0.6 }}>
        <span className="loader-roll">Click anywhere to roll <kbd>↵</kbd></span>
        <span className="dot" />
        <span>Sound on is better</span>
      </motion.div>
    </motion.div>
  );
}
