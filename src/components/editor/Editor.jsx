import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Window, { Segmented } from '../ui/Window';
import { I, Wordmark } from '../ui/Icons';
import Artboard from './Artboard';
import Timeline from './Timeline';
import { Bin, Inspector } from './Panels';
import { Scene } from '../scenes/Scenes';
import { useContent } from '../../lib/content';
import { buildScenes, visibleSequences, tc } from '../../lib/sequence';
import { setClock } from '../../lib/clock';
import { usePrefs, toggleSound, reducedMotion, prefs } from '../../lib/prefs';
import { useLiveStats } from '../../lib/stats';
import { sfx, unlockAudio } from '../../lib/sound';

const useMedia = (q) => {
  const [m, setM] = useState(() => matchMedia(q).matches);
  useEffect(() => { const mq = matchMedia(q); const f = () => setM(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, [q]);
  return m;
};

export default function Editor() {
  const { id } = useParams();
  const [qs] = useSearchParams();
  const nav = useNavigate();
  const { content } = useContent();
  const voiceRef = useRef(null);
  const voiceOn = useRef(true);
  const pr = usePrefs();
  voiceOn.current = pr.voice !== false;
  const stats = useLiveStats(content.stats);
  const phone = useMedia('(max-width: 760px), (max-height: 560px) and (orientation: landscape)');
  const portrait = useMedia('(orientation: portrait)');

  const seq = useMemo(() => visibleSequences(content).find((s) => s.id === id) || visibleSequences(content)[0], [content, id]);
  const scenes = useMemo(() => buildScenes(content, seq), [content, seq]);
  const T = scenes.length ? scenes[scenes.length - 1].end : 1;

  const [format, setFormat] = useState(() => (matchMedia('(max-width: 760px) and (orientation: portrait)').matches ? '4:5' : '16:9'));
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [panels, setPanels] = useState(true);
  const [cinema, setCinema] = useState(false);
  const [sheet, setSheet] = useState(null); // phone bottom sheets: 'clips' | 'details'
  const [rate, setRate] = useState(1);

  const tRef = useRef(0);
  const anim = useRef(null); // eased seek in flight: { from, to, t0, dur }
  const skimRef = useRef(null);
  const playRef = useRef(false);
  const rateRef = useRef(1);
  const idxRef = useRef(0);
  const abRef = useRef(null);
  const cineRef = useRef(null);
  const tlRef = useRef(null);
  const tcRef = useRef(null);
  const barRef = useRef(null);
  const scenesRef = useRef(scenes); scenesRef.current = scenes;
  // Small hook for automated UI tests.
  useEffect(() => { if (import.meta.env.DEV) window.__takes = { scenes, seek: (t) => { anim.current = null; tRef.current = t; tlRef.current?.setTime(t); }, setFormat }; }, [scenes]);

  const locate = useCallback((t) => {
    const q = scenesRef.current; let lo = 0, hi = q.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (q[m].start <= t) lo = m; else hi = m - 1; }
    return lo;
  }, []);

  // Start position from ?t= (the screenplay links here) or the top.
  useEffect(() => {
    const start = Math.max(0, Math.min(T - 0.01, parseFloat(qs.get('t') || '0') || 0));
    tRef.current = start; idxRef.current = locate(start); setIdx(idxRef.current);
    requestAnimationFrame(() => tlRef.current?.setTime(start));
    setPlaying(false); playRef.current = false;
  }, [seq?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Voice-over: one audio element follows the playhead. It only speaks at normal
  // speed while playing, and re-syncs if it drifts more than a third of a second.
  const voiceTick = (s, t) => {
    const a = voiceRef.current;
    if (!a) return;
    const v = (s?.type === 'chapter' || s?.type === 'project') && s.data.voice?.url ? s.data.voice : null;
    const want = v && voiceOn.current && playRef.current && rateRef.current === 1 && !anim.current && skimRef.current == null;
    const at = v ? t - s.start - 0.3 : 0;
    if (!want || at < 0 || at > (v.duration || 1e9)) { if (!a.paused) a.pause(); return; }
    if (a.dataset.src !== v.url) { a.dataset.src = v.url; a.src = v.url; a.currentTime = Math.max(0, at); }
    if (Math.abs(a.currentTime - at) > 0.35) { try { a.currentTime = at; } catch { /* not seekable yet */ } }
    if (a.paused) a.play().catch(() => {});
  };

  // The frame loop: advances time while playing and paints progress.
  useEffect(() => {
    let raf; let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(80, now - last) / 1000; last = now;
      if (anim.current) {
        const a = anim.current;
        const k = Math.min(1, (now - a.t0) / a.dur);
        const e = 1 - Math.pow(1 - k, 4);
        tRef.current = a.from + (a.to - a.from) * e;
        tlRef.current?.setTime(tRef.current);
        if (k >= 1) anim.current = null;
      } else if (playRef.current) {
        let t = tRef.current + dt * rateRef.current;
        if (t >= T) { t = T - 0.001; playRef.current = false; setPlaying(false); sfx.pause(); }
        if (t < 0) { t = 0; playRef.current = false; setPlaying(false); }
        tRef.current = t;
        tlRef.current?.setTime(t);
      }
      const shown = skimRef.current ?? tRef.current;
      const i = locate(shown);
      if (i !== idxRef.current) { idxRef.current = i; setIdx(i); }
      const s = scenesRef.current[i];
      if (s) {
        const p = Math.max(0, Math.min(1, (shown - s.start) / s.dur));
        abRef.current?.style.setProperty('--p', p.toFixed(4));
        cineRef.current?.style.setProperty('--p', p.toFixed(4));
        setClock(p, shown, playRef.current && skimRef.current == null);
      }
      const code = tc(shown);
      if (tcRef.current && tcRef.current.textContent !== code) {
        tcRef.current.textContent = code;
        document.querySelectorAll('[data-tc]').forEach((n) => { n.textContent = code; });
      }
      if (barRef.current) barRef.current.style.width = `${(tRef.current / T) * 100}%`;
      voiceTick(scenesRef.current[locate(tRef.current)], tRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [T, locate]);

  const play = useCallback((on, r = 1) => {
    unlockAudio();
    if (on && tRef.current >= T - 0.05) { tRef.current = 0; tlRef.current?.setTime(0); }
    playRef.current = on; rateRef.current = r; setRate(r); setPlaying(on);
    on ? sfx.play() : sfx.pause();
  }, [T]);
  const toggle = useCallback(() => play(!playRef.current, 1), [play]);
  const seek = useCallback((t, smooth = true) => {
    const v = Math.max(0, Math.min(T - 0.01, t));
    if (playRef.current || !smooth || reducedMotion()) { anim.current = null; tRef.current = v; tlRef.current?.setTime(v); return; }
    const dist = Math.abs(v - tRef.current);
    anim.current = { from: tRef.current, to: v, t0: performance.now(), dur: Math.min(620, 260 + dist * 6) };
  }, [T]);
  const jumpClip = useCallback((i) => { const s = scenesRef.current[Math.max(0, Math.min(scenesRef.current.length - 1, i))]; if (s) seek(s.start + 0.01); }, [seek]);
  const step = useCallback((dir) => {
    const i = locate(tRef.current); const s = scenesRef.current[i];
    if (dir < 0 && tRef.current - s.start > 1.2) return jumpClip(i);
    return jumpClip(i + dir);
  }, [jumpClip, locate]);

  const onUserScrub = useCallback((t) => {
    anim.current = null;
    if (playRef.current) { playRef.current = false; setPlaying(false); }
    tRef.current = Math.max(0, Math.min(T, t));
  }, [T]);
  const onSkim = useCallback((t) => { skimRef.current = t; }, []);

  // Keyboard, the way an editor expects.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      const map = {
        ' ': toggle, k: () => play(false), l: () => play(true, playRef.current && rateRef.current > 0 ? Math.min(rateRef.current * 2, 8) : 1),
        j: () => play(true, playRef.current && rateRef.current < 0 ? Math.max(rateRef.current * 2, -8) : -1),
        ArrowLeft: () => seek(tRef.current - 1, false), ArrowRight: () => seek(tRef.current + 1, false),
        ArrowUp: () => step(-1), ArrowDown: () => step(1), Home: () => seek(0, false), End: () => seek(T - 0.05, false),
        f: () => setCinema((c) => !c), c: () => document.querySelector('[aria-label="Captions"]')?.click(), r: () => nav('/read'),
        e: () => jumpClip(scenesRef.current.length - 1), b: () => setPanels((p) => !p), i: () => setPanels((p) => !p), m: () => toggleSound(),
        Escape: () => { if (cinema) setCinema(false); else if (sheet) setSheet(null); },
        '=': () => tlRef.current?.zoom(1.25), '-': () => tlRef.current?.zoom(0.8),
      };
      const fn = map[k] || map[k.toLowerCase()];
      if (fn) { e.preventDefault(); fn(); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [toggle, play, seek, step, jumpClip, T, nav, cinema, sheet]);

  useEffect(() => { document.body.classList.toggle('is-cinema', cinema); return () => document.body.classList.remove('is-cinema'); }, [cinema]);

  const scene = scenes[idx];
  if (!seq || !scene) {
    return <Window toolbar={<div className="tb-title"><b>Nothing to play</b></div>}><div className="empty-edit"><p>This edit has no visible clips yet.</p><button className="btn" onClick={() => nav('/')}>Back to projects</button></div></Window>;
  }

  const formats = phone && portrait ? [['4:5', '4:5'], ['9:16', '9:16'], ['16:9', '16:9']] : [['16:9', '16:9'], ['4:5', '4:5'], ['9:16', '9:16']];

  const viewer = (
    <div className={`viewer ${playing ? 'is-playing' : ''}`} onClick={(e) => { if (e.target.closest('a, button, input, iframe, video')) return; toggle(); }} onDoubleClick={(e) => { if (e.target.closest('a, button, input')) return; setCinema((c) => !c); }}>
      <Artboard ref={abRef} format={format}>
        <Scene scene={scene} format={format} captions={pr.captions} stats={stats} />
      </Artboard>
    </div>
  );

  const transport = (
    <div className="transport">
      <span className="tp-tc num" ref={tcRef}>00:00:00:00</span>
      <div className="tp-mid">
        <button className="icon-btn" aria-label="Previous clip" onClick={() => { sfx.soft(); step(-1); }}><I.prev /></button>
        <button className="tp-play" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>{playing ? <I.pause /> : <I.play />}</button>
        <button className="icon-btn" aria-label="Next clip" onClick={() => { sfx.soft(); step(1); }}><I.next /></button>
        {rate !== 1 && playing && <span className="tp-rate num">{rate > 0 ? '' : '◀ '}{Math.abs(rate)}×</span>}
      </div>
      <div className="tp-right">
        <Segmented label="Aspect ratio" options={formats} value={format} onChange={setFormat} />
        <button className="icon-btn hide-phone" aria-label="Captions" aria-pressed={pr.captions} onClick={() => { const v = !pr.captions; v ? sfx.toggleOn() : sfx.toggleOff(); prefs.set({ captions: v }); }}><I.cc /></button>
        <button className="icon-btn" aria-label="Cinema mode" onClick={() => { sfx.soft(); setCinema(true); }}><I.expand /></button>
      </div>
    </div>
  );

  const toolbar = (
    <>
      <button className="tb-back" onClick={() => { sfx.close(); nav('/'); }} aria-label="All edits"><I.back /><span className="hide-phone">Edits</span></button>
      <span className="tb-brand hide-phone"><Wordmark name={content.settings.appName || 'Takes'} size="sm" live={playing} /></span>
      <div className="tb-title"><b>{seq.name}</b><span className="hide-phone">{seq.logline}</span></div>
      <div className="tb-right">
        <button className="icon-btn hide-phone" aria-label="Toggle panels" aria-pressed={panels} onClick={() => { sfx.soft(); setPanels((p) => !p); }}><I.sidebar /></button>
        {phone && <button className="icon-btn show-short" aria-label="Clips" onClick={() => { sfx.sheet(); setSheet('clips'); }}><I.layers /></button>}
        {phone && <button className="icon-btn show-short" aria-label="Details" onClick={() => { sfx.sheet(); setSheet('details'); }}><I.inspector /></button>}
        <button className="icon-btn" aria-label={pr.sound ? 'Mute sounds' : 'Turn sounds on'} onClick={toggleSound}>{pr.sound ? <I.soundOn /> : <I.soundOff />}</button>
        <button className="btn ghost hide-phone" onClick={() => { sfx.tap(); nav('/read'); }}><I.book />Read</button>
        <button className="btn primary" onClick={() => { sfx.tap(); jumpClip(scenes.length - 1); }}><I.export /><span className="hide-xs">Export</span></button>
      </div>
    </>
  );

  return (
    <Window className={`editor ${panels ? '' : 'no-panels'}`} toolbar={toolbar} label={`${content.settings.appName || 'Takes'} editor, ${seq.name}`}>
      <audio ref={voiceRef} preload="auto" hidden />
      <div className="ed-grid">
        {!phone && <Bin scenes={scenes} idx={idx} onPick={jumpClip} content={content} seqId={seq.id} />}
        <section className="ed-center">
          {viewer}
          {transport}
        </section>
        {!phone && <Inspector scene={scene} stats={stats} />}
        <div className="ed-tl">
          <Timeline ref={tlRef} scenes={scenes} T={T} idx={idx} onUserScrub={onUserScrub} onSkim={onSkim} onSeek={seek} skimEnabled={pr.skim && !phone} compact={phone} />
        </div>
      </div>

      {phone && (
        <nav className="tabbar" aria-label="Editor actions">
          <button onClick={() => { sfx.sheet(); setSheet('clips'); }}><I.layers />Clips</button>
          <button onClick={() => { sfx.sheet(); setSheet('details'); }}><I.inspector />Details</button>
          <button className="tab-play" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}><span>{playing ? <I.pause /> : <I.play />}</span></button>
          <button onClick={() => { sfx.tap(); nav('/read'); }}><I.book />Read</button>
          <button onClick={() => { sfx.tap(); setCinema(true); }}><I.expand />Cinema</button>
        </nav>
      )}

      <AnimatePresence>
        {phone && sheet && (
          <>
            <motion.div className="sheet-scrim" key="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(null)} />
            <motion.div className="bsheet" key="sheet" drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(e, info) => { if (info.offset.y > 90 || info.velocity.y > 500) setSheet(null); }}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', bounce: 0.12, duration: 0.42 }}>
              <div className="bsheet-grip" />
              {sheet === 'clips' ? <Bin scenes={scenes} idx={idx} onPick={(i) => { jumpClip(i); setSheet(null); }} content={content} seqId={seq.id} /> : <Inspector scene={scene} stats={stats} />}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {cinema && (
          <motion.div className="cinema" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <div className="cinema-stage" onClick={(e) => { if (e.target.closest('a, button, input, iframe, video')) return; toggle(); }}>
              <Artboard ref={cineRef} format={format} round={phone ? 0 : 12}>
                <Scene scene={scene} format={format} captions={pr.captions} stats={stats} />
              </Artboard>
            </div>
            <div className="cinema-bar">
              <button className="icon-btn" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>{playing ? <I.pause /> : <I.play />}</button>
              <span className="num" data-tc>00:00:00:00</span>
              <div className="cine-prog"><i ref={barRef} /></div>
              <span className="cine-name">{scene.label}</span>
              <button className="icon-btn" aria-label="Exit cinema mode" onClick={() => setCinema(false)}><I.close /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Window>
  );
}
