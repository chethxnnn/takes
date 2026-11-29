import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useContent } from '../../lib/content';
import { StaticP } from '../../lib/clock';
import { visits } from '../../lib/visits';
import { sfx } from '../../lib/sound';
import { CHAPTER_SETS } from '../cinema/scenes';
import { buildScenes, visibleSequences } from '../../lib/sequence';
import { I } from '../ui/Icons';

const TINT = { sepia: 'sepia(.85) contrast(1.05)', mono: 'grayscale(1) contrast(1.15)', cool: 'hue-rotate(160deg) saturate(.8)', warm: 'hue-rotate(-25deg) saturate(1.3)', invert: 'invert(1) hue-rotate(180deg)' };

/** A slowly playing loop of one chapter's film set, tinted for its universe. */
function Screen({ ch, ctx, tint }) {
  const box = useRef(null); const frame = useRef(null);
  const [fs, setFs] = useState(0.3);
  useLayoutEffect(() => { const el = box.current; const fit = () => setFs(el.clientWidth / 1920); fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => {
    let raf; const t0 = performance.now();
    const loop = (now) => { const p = 0.12 + (((now - t0) / 16000) % 1) * 0.8; frame.current?.style.setProperty('--p', p.toFixed(4)); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [ch?.id]);
  const Set = CHAPTER_SETS[ch?.art];
  return (
    <div className="mv-screen film-stage" ref={box} style={{ '--fs': fs }}>
      <StaticP.Provider value={0.5}>
        <div className="film-frame" ref={frame} style={{ filter: TINT[tint] || 'none' }}>
          {Set && <div className="film-scene"><Set s={{ data: ch, ...ctx }} /></div>}
        </div>
      </StaticP.Provider>
    </div>
  );
}

/** Channel static between universes. */
function Static({ on }) {
  const cv = useRef(null);
  useEffect(() => {
    if (!on) return undefined;
    const c = cv.current; const x = c.getContext('2d'); let raf;
    const img = x.createImageData(c.width, c.height);
    const loop = () => { for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } x.putImageData(img, 0, 0); raf = requestAnimationFrame(loop); };
    loop(); return () => cancelAnimationFrame(raf);
  }, [on]);
  return <canvas ref={cv} width="240" height="100" className={`mv-static ${on ? 'on' : ''}`} aria-hidden="true" />;
}

/**
 * The multiverse dial. Each stop forks from a real chapter into a what-if, clearly marked
 * as fiction. One line stays true in every universe.
 */
export default function Multiverse() {
  const { content: c } = useContent();
  const nav = useNavigate();
  const list = useMemo(() => (c.multiverse || []).filter((u) => u.visible !== false && c.chapters.some((x) => x.id === u.chapter)), [c]);
  const stops = useMemo(() => [{ id: 'prime', prime: true, code: 'E-PRIME', title: 'This universe.', chapter: c.chapters[0]?.id }, ...list], [list, c.chapters]);
  const [i, setI] = useState(0);
  const [noise, setNoise] = useState(false);
  const been = useRef(new Set());
  const dial = useRef(null); const drag = useRef(null);
  const u = stops[i]; const ch = c.chapters.find((x) => x.id === u.chapter);
  const ctx = { content: c, facts: c._facts || {}, guest: '' };

  const go = (n) => {
    const k = (n + stops.length) % stops.length;
    if (k === i) return;
    setNoise(true); sfx.tick(); setTimeout(() => setNoise(false), 380);
    setI(k);
    if (!stops[k].prime) { been.current.add(stops[k].id); if (been.current.size >= 3) visits.award('multiverse'); }
  };
  useEffect(() => {
    const k = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go(i + 1); if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(i - 1); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  // Turn the dial by dragging around it.
  const angleOf = (e) => { const r = dial.current.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };
  const step = 300 / Math.max(1, stops.length - 1);
  const rot = -150 + i * step;
  const onDown = (e) => { drag.current = { a: angleOf(e), i }; e.currentTarget.setPointerCapture(e.pointerId); };
  const onMove = (e) => {
    if (!drag.current) return;
    let d = ((angleOf(e) - drag.current.a) * 180) / Math.PI; if (d > 180) d -= 360; if (d < -180) d += 360;
    const n = Math.max(0, Math.min(stops.length - 1, drag.current.i + Math.round(d / step)));
    if (n !== i) go(n);
  };

  return (
    <div className="mv" data-scroll>
      <header className="rd-bar dark">
        <button className="rd-back" onClick={() => { sfx.close(); nav('/'); }}><I.back /><span>Back</span></button>
        <div className="rd-mid"><b>Multiverse</b><span>what if</span></div>
        <div className="rd-right" />
      </header>
      <main className="mv-in">
        <section className="mv-tv">
          <div className="mv-bezel">
            <Screen key={u.id} ch={ch} ctx={ctx} tint={u.prime ? null : u.tint} />
            <Static on={noise} />
            <span className="mv-code num">{u.code}</span>
            {!u.prime && <span className="mv-fic">What if · fiction</span>}
          </div>
          <div className="mv-ctl">
            <div className="mv-dial" ref={dial} role="slider" tabIndex={0} aria-label="Universe" aria-valuemin={0} aria-valuemax={stops.length - 1} aria-valuenow={i} aria-valuetext={u.title}
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
              {stops.map((s, k) => { const a = ((-150 + k * step - 90) * Math.PI) / 180; return <i key={s.id} className={k === i ? 'on' : ''} style={{ left: `${50 + 47 * Math.cos(a)}%`, top: `${50 + 47 * Math.sin(a)}%` }} />; })}
              <div className="mv-knob" style={{ transform: `rotate(${rot}deg)` }}><b /></div>
            </div>
            <div className="mv-btns">
              <button type="button" aria-label="Previous universe" onClick={() => go(i - 1)}><I.prev /></button>
              <button type="button" aria-label="Next universe" onClick={() => go(i + 1)}><I.next /></button>
            </div>
          </div>
        </section>
        <section className="mv-text">
          <AnimatePresence mode="wait">
            <motion.div key={u.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
              <p className="mv-k">{u.prime ? 'Where you are now' : `Forks from: ${(ch?.title || '').replace(/[.!?]+$/, '')} (${ch?.when})`}</p>
              <h1>{u.title}</h1>
              {u.prime ? (
                <>
                  <p>{c.copy?.multiverseIntro}</p>
                  <div className="mv-acts"><button className="btn primary" onClick={() => go(1)}>Turn the dial</button><button className="btn" onClick={() => nav('/cinema')}>Watch the real story</button></div>
                </>
              ) : (
                <>
                  <p className="mv-story">{u.text}</p>
                  <p className="mv-real">In the real universe: <button type="button" onClick={() => { const seq = visibleSequences(c).find((x) => x.id === 'origin'); const sc = seq && buildScenes(c, seq).find((x) => x.type === 'chapter' && x.data.id === ch?.id); nav(sc ? `/edit/origin?t=${(sc.start + 0.01).toFixed(2)}` : '/edit/origin'); }}>{ch?.title}</button></p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
          <p className="mv-const"><span>True in every universe</span>{c.copy?.multiverseConstant}</p>
        </section>
      </main>
    </div>
  );
}
