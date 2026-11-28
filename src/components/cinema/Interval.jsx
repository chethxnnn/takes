import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { StaticP } from '../../lib/clock';
import { sfx } from '../../lib/sound';
import { score } from '../../lib/score';
import { SCENE } from './Film';
import { runtimeLabel } from './film';

/** A frozen frame of a scene, scaled into a card. */
function Thumb({ scene, ctx, at = 0.6 }) {
  const box = useRef(null); const [k, setK] = useState(0.15);
  useLayoutEffect(() => { const el = box.current; const fit = () => setK(el.clientWidth / 1920); fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect(); }, []);
  const Comp = SCENE[scene.kind];
  return (
    <div className="opt-thumb" ref={box}>
      <div className="opt-frame" style={{ transform: `scale(${k})`, '--p': at }}>
        <StaticP.Provider value={at}><Comp s={{ ...scene, ...ctx }} /></StaticP.Provider>
      </div>
    </div>
  );
}

function Chai() {
  return (
    <svg viewBox="0 0 260 200" className="chai" aria-hidden="true">
      {[0, 1, 2].map((i) => <path key={i} className={`steam s${i}`} d={`M${96 + i * 26} 70 q-12 -18 0 -36 q12 -18 0 -36`} fill="none" stroke="#f4ecd8" strokeWidth="5" strokeLinecap="round" />)}
      <path d="M70 80 h110 l-12 96 a10 10 0 0 1 -10 9 h-66 a10 10 0 0 1 -10 -9z" fill="#f4ecd8" stroke="#141413" strokeWidth="4" strokeLinejoin="round" />
      <path d="M76 98 h98" stroke="#c8935f" strokeWidth="14" />
      <path d="M190 120 q40 10 0 40" fill="none" stroke="#141413" strokeWidth="4" />
      <path d="M200 190 l30 -60 l26 60z" fill="#e8a55a" stroke="#141413" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="222" cy="168" r="3" fill="#141413" /><circle cx="234" cy="176" r="3" fill="#141413" />
    </svg>
  );
}

export default function Interval({ film, ctx, picks, setPicks, onRoll, canControl, votes, onVote, myVotes, partyOn, seconds = 75 }) {
  const [left, setLeft] = useState(seconds);
  const cin = ctx.content.cinema || {};
  useEffect(() => { score.play('interval'); return () => {}; }, []);
  useEffect(() => {
    if (!canControl) return undefined;
    const id = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(id); onRoll(); return 0; } return l - 1; }), 1000);
    return () => clearInterval(id);
  }, [canControl]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = (id) => {
    if (!canControl) { onVote?.(id); sfx.soft(); return; }
    sfx.soft();
    setPicks(picks.includes(id) ? picks.filter((x) => x !== id) : [...picks, id]);
  };
  const chosen = picks.length ? picks : film.options.map((o) => o.id);
  const total = chosen.reduce((a, id) => a + (film.options.find((o) => o.id === id)?.dur || 0), 0);
  return (
    <div className="interval">
      <div className="bulbs top" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} />)}</div>
      <div className="bulbs bottom" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} />)}</div>
      <header className="iv-head">
        <Chai />
        <div>
          <motion.h1 initial={{ letterSpacing: '0.6em', opacity: 0 }} animate={{ letterSpacing: '0.18em', opacity: 1 }} transition={{ duration: 1.2, ease: [0.23, 1, 0.32, 1] }}>{(cin.intervalTitle || 'Interval').toUpperCase()}</motion.h1>
          <p>{cin.intervalLine}</p>
        </div>
        <div className="iv-clock" title="Part two starts by itself when this runs out">
          <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="none" stroke="rgba(244,236,216,.2)" strokeWidth="6" /><circle cx="40" cy="40" r="34" fill="none" stroke="#e8a55a" strokeWidth="6" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - left / seconds} transform="rotate(-90 40 40)" /></svg>
          <b>{canControl ? left : '…'}</b>
        </div>
      </header>
      <p className="iv-how">{canControl ? 'Tap the scenes you want, in the order you want them. Tap none to see them all in story order.' : 'The host picks the order. Tap a scene to vote for it.'}</p>
      <div className="iv-opts">
        {film.options.map((o) => {
          const n = picks.indexOf(o.id);
          const v = votes?.[o.id] || 0;
          return (
            <button key={o.id} type="button" className={`iv-opt ${n >= 0 ? 'on' : ''} ${myVotes?.includes(o.id) ? 'voted' : ''}`} onClick={() => toggle(o.id)} aria-pressed={n >= 0}>
              <Thumb scene={o.scenes[0]} ctx={ctx} />
              <div className="iv-meta"><b>{o.title}</b><span>{o.line}</span><em>{runtimeLabel(o.dur)}</em></div>
              {n >= 0 && <span className="iv-n">{n + 1}</span>}
              {partyOn && v > 0 && <span className="iv-v">{v} vote{v > 1 ? 's' : ''}</span>}
            </button>
          );
        })}
      </div>
      <footer className="iv-foot">
        <span>Part two: {chosen.length} of {film.options.length} scenes · {runtimeLabel(total)}, then the ending</span>
        {canControl ? <button type="button" className="bo-cta" onClick={() => { sfx.clap(); onRoll(); }}>Roll part two</button> : <span className="bo-wait">Waiting for the host…</span>}
      </footer>
    </div>
  );
}
