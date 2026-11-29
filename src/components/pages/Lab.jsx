import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useContent } from '../../lib/content';
import { visits } from '../../lib/visits';
import { sfx } from '../../lib/sound';
import { C, L, Hero } from '../cinema/kit';
import { GoldenReel } from '../extras/bits';
import { I } from '../ui/Icons';

/* The three shots that come before the face. Drawn here, original art. */
const SHOTS = {
  dal: { label: 'A bowl of hot dal', art: (
    <g>
      <rect width="1920" height="1080" fill="#2a1d14" />
      <ellipse cx="960" cy="760" rx="620" ry="120" fill="#3b2a1c" />
      <path d="M560 600 Q960 980 1360 600 Z" fill="#e8dcc6" {...L} strokeWidth="8" />
      <ellipse cx="960" cy="600" rx="400" ry="70" fill="#e8a55a" {...L} strokeWidth="8" />
      <ellipse cx="900" cy="590" rx="40" ry="10" fill="#f3c27e" /><ellipse cx="1040" cy="610" rx="26" ry="8" fill="#5f8a3f" /><ellipse cx="980" cy="585" rx="18" ry="6" fill="#5f8a3f" />
      {[820, 960, 1100].map((x, i) => <path key={x} className="steam" style={{ animationDelay: `${i * 0.4}s` }} d={`M${x} 500 c-30 -60 30 -100 0 -160 s30 -100 0 -160`} fill="none" stroke="#f4ecd8" strokeWidth="10" strokeLinecap="round" opacity=".7" />)}
    </g>) },
  result: { label: 'The 9.01 result', art: (
    <g>
      <rect width="1920" height="1080" fill="#e8e0d2" />
      <g transform="translate(960 560) rotate(-4)">
        <rect x="-420" y="-380" width="840" height="760" rx="10" fill={C.paper} {...L} strokeWidth="8" />
        <text y="-270" textAnchor="middle" fontFamily="var(--serif)" fontSize="56" fill={C.ink}>Semester grade report</text>
        {[0, 1, 2, 3].map((i) => <rect key={i} x="-320" y={-190 + i * 70} width={i % 2 ? 420 : 520} height="18" rx="9" fill="#d6cec4" />)}
        <text y="230" textAnchor="middle" fontFamily="var(--serif)" fontWeight="600" fontSize="190" fill={C.ink}>9.01</text>
        <ellipse className="circle" cx="0" cy="170" rx="260" ry="130" fill="none" stroke={C.red} strokeWidth="12" pathLength="1" />
        <text y="320" textAnchor="middle" fontFamily="var(--sans)" fontSize="34" fill="#6c6a64" letterSpacing="6">CGPA</text>
      </g>
    </g>) },
  deadline: { label: 'A 3 a.m. deadline', art: (
    <g>
      <rect width="1920" height="1080" fill="#0b0d14" />
      <ellipse cx="960" cy="560" rx="700" ry="380" fill={C.teal} opacity=".08" />
      <rect x="560" y="260" width="800" height="500" rx="24" fill="#161a24" {...L} stroke="#3a4152" strokeWidth="8" />
      <rect x="600" y="300" width="720" height="420" rx="8" fill="#0f2a2a" />
      <text x="960" y="470" textAnchor="middle" fontFamily="var(--mono)" fontSize="52" fill="#9be3d0">Submission closes in</text>
      <text className="tick" x="960" y="590" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="120" fill="#ff8b6a">00:00:59</text>
      <path d="M480 760 h960 l60 70 H420 Z" fill="#232838" {...L} stroke="#3a4152" strokeWidth="8" />
      <g transform="translate(1620 220)"><circle r="120" fill="#1a1d28" stroke="#3a4152" strokeWidth="8" /><path d="M0 0 V-80 M0 0 L 0 0" stroke="#e9e3d6" strokeWidth="10" strokeLinecap="round" /><path d="M0 0 L60 40" stroke="#e9e3d6" strokeWidth="10" strokeLinecap="round" /><text y="100" textAnchor="middle" fontFamily="var(--sans)" fontSize="28" fill="#7d776c">3:00</text></g>
    </g>) },
};
const FEELS = ['Hungry', 'Proud', 'Exhausted', 'Nothing at all'];
const EXPECT = { dal: 'Hungry', result: 'Proud', deadline: 'Exhausted' };

/** The same face, every time. Eyes fixed so it really is identical. */
function Face() {
  return (
    <svg viewBox="0 0 1920 1080" className="lab-svg" aria-hidden="true">
      <rect width="1920" height="1080" fill="#d9cfc0" />
      <g style={{ '--ex': 0, '--ey': 0 }}><Hero age="adult" outfit="tee" pose="stand" mood="flat" x={960} y={1330} s={3.1} /></g>
    </svg>
  );
}

/**
 * The editing lab: the Kuleshov experiment. One neutral face, cut after three different
 * shots. Viewers read a different feeling into it each time; the face never changes.
 */
export default function Lab() {
  const { content: c } = useContent();
  const nav = useNavigate();
  const [shot, setShot] = useState(null);
  const [phase, setPhase] = useState('idle'); // idle | a | b | ask
  const [answers, setAnswers] = useState({});
  const timers = useRef([]);
  const done = Object.keys(answers).length === 3;
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { if (done) { visits.award('kuleshov'); sfx.chime(); } }, [done]);

  const roll = (k) => {
    timers.current.forEach(clearTimeout); timers.current = [];
    setShot(k); setPhase('a'); sfx.clap();
    timers.current.push(setTimeout(() => { setPhase('b'); sfx.soft(); }, 2600));
    timers.current.push(setTimeout(() => setPhase('ask'), 5600));
  };
  const answer = (f) => { sfx.tap(); setAnswers((a) => ({ ...a, [shot]: f })); setPhase('idle'); };
  const next = Object.keys(SHOTS).find((k) => !answers[k]);
  const fell = Object.entries(answers).filter(([k, v]) => v === EXPECT[k]).length;
  return (
    <div className="lab" data-scroll>
      <header className="rd-bar">
        <button className="rd-back" onClick={() => { sfx.close(); nav('/'); }}><I.back /><span>Back</span></button>
        <div className="rd-mid"><b>Editing lab</b><span>experiment no. 1</span></div>
        <div className="rd-right" />
      </header>
      <main className="lab-in">
        <section className="lab-head">
          <p className="pr-k">The Kuleshov experiment</p>
          <h1>Same face. <em>Three cuts.</em></h1>
          <p>Around 1920, the film-maker Lev Kuleshov cut one actor's expressionless face after different shots, and audiences praised the actor's range. Try it on yourself. Pick a shot, watch the cut, then say what {c._facts?.firstName || 'he'} is feeling.</p>
        </section>
        <section className="lab-stage" style={{ '--ex': 0, '--ey': 0 }}>
          <div className="lab-frame">
            <AnimatePresence>
              {phase === 'a' && shot && <motion.div key={`a-${shot}`} className="lab-shot" initial={{ opacity: 1 }} exit={{ opacity: 1 }}><svg viewBox="0 0 1920 1080" className={`lab-svg shot-${shot}`} aria-label={SHOTS[shot].label}>{SHOTS[shot].art}</svg></motion.div>}
              {(phase === 'b' || phase === 'ask') && <motion.div key="b" className="lab-shot"><Face /></motion.div>}
            </AnimatePresence>
            {phase === 'idle' && (
              <div className="lab-idle">
                {done ? <b>All three cuts done.</b> : <b>{next ? `Pick a shot to cut before the face` : ''}</b>}
                <span>{done ? 'Scroll down for what happened.' : 'Each one is two seconds, then a hard cut to the face.'}</span>
              </div>
            )}
            {phase === 'ask' && (
              <motion.div className="lab-ask" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <b>What is he feeling?</b>
                <div>{FEELS.map((f) => <button key={f} type="button" onClick={() => answer(f)}>{f}</button>)}</div>
              </motion.div>
            )}
            <span className="lab-tc num">{phase === 'a' ? 'SHOT A' : phase === 'b' || phase === 'ask' ? 'SHOT B · THE FACE' : 'STANDBY'}</span>
          </div>
          <div className="lab-picks">
            {Object.entries(SHOTS).map(([k, v]) => (
              <button key={k} type="button" className={`lab-pick ${answers[k] ? 'done' : ''} ${shot === k && phase !== 'idle' ? 'on' : ''}`} disabled={phase === 'a' || phase === 'b'} onClick={() => roll(k)}>
                <svg viewBox="0 0 1920 1080" aria-hidden="true">{v.art}</svg>
                <span><b>{v.label}</b><em>{answers[k] ? `You said: ${answers[k].toLowerCase()}` : 'then the face'}</em></span>
              </button>
            ))}
          </div>
        </section>
        <AnimatePresence>
          {done && (
            <motion.section className="lab-reveal" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <h2>Here are the three faces you saw.</h2>
              <div className="lab-faces">{Object.keys(SHOTS).map((k) => <figure key={k}><Face /><figcaption>after {SHOTS[k].label.toLowerCase()}<b>{answers[k]}</b></figcaption></figure>)}</div>
              <p className="lab-verdict">{fell >= 2 ? `They are the same drawing, pixel for pixel. You read ${fell === 3 ? 'three' : 'two'} different feelings into one face. That is the cut doing the acting.` : 'They are the same drawing, pixel for pixel, and you mostly saw through it. Most people do not.'}</p>
              <p className="lab-small">Editors use this every day: what comes before a shot changes what the shot means. It is also the whole idea behind this portfolio. <button type="button" className="lab-link" onClick={() => { setAnswers({}); setShot(null); setPhase('idle'); }}>Run it again</button><GoldenReel n={5} className="gr-lab" label="A golden reel, for finishing the experiment" /></p>
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
