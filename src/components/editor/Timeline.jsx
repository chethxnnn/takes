import { forwardRef, memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { tc } from '../../lib/sequence';
import { sfx } from '../../lib/sound';

/* Deterministic little waveform, so the same clip always draws the same audio. */
function wave(seed, n) {
  let d = ''; let r = (seed * 9301 + 49297) % 233280;
  for (let i = 0; i < n; i++) {
    r = (r * 9301 + 49297) % 233280;
    const env = 0.3 + 0.7 * Math.abs(Math.sin((i / n) * Math.PI * (1.5 + (seed % 4) * 0.5)));
    const h = Math.max(0.08, (r / 233280) * env) * 46;
    d += `M${i * 3} ${50 - h}h1.8v${h * 2}h-1.8z`;
  }
  return d;
}
const Wave = memo(({ seed, dur }) => {
  const n = Math.max(10, Math.round(dur * 4));
  return <svg className="wave" viewBox={`0 0 ${n * 3} 100`} preserveAspectRatio="none" aria-hidden="true"><path d={wave(seed, n)} /></svg>;
});

const ICON = {
  clapper: 'M3 8h14v8H3zM3 8l2-4 12-1v3', chapter: 'M5 3h10v14l-5-3-5 3z', window: 'M3 5h14v10H3zM3 8h14', sheet: 'M5 3h10v14H5zM8 7h4M8 10h4',
  card: 'M3 5h14v10H3zM6 9h4', keys: 'M3 6h14v9H3zM6 9h1M9 9h1M12 9h1M7 12h6', chart: 'M5 15V9M10 15V5M15 15v-4', phone: 'M7 3h6v14H7z',
  film: 'M4 4h12v12H4zM7 4v12M13 4v12', play: 'M7 5l8 5-8 5z', note: 'M4 5h12v10H4zM7 9h6', export: 'M10 13V4M7 7l3-3 3 3M5 12v4h10v-4',
};
const typeIcon = { title: 'clapper', chapter: 'chapter', project: 'window', job: 'sheet', education: 'card', toolkit: 'keys', stats: 'chart', channel: 'phone', passion: 'film', video: 'play', note: 'note', contact: 'export', code: 'keys', commits: 'sheet' };
export function ClipIcon({ type, size = 14 }) {
  return <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON[typeIcon[type]] || ICON.film} /></svg>;
}

const Timeline = forwardRef(function Timeline({ scenes, T, idx, onUserScrub, onSkim, onSeek, skimEnabled, compact }, ref) {
  const scroller = useRef(null);
  const [w, setW] = useState(800);
  const [pps, setPps] = useState(compact ? 18 : 14);
  const ppsRef = useRef(pps); ppsRef.current = pps;
  const expected = useRef(-1); // scrollLeft we set ourselves; anything else is the user
  const lastT = useRef(0);
  const drag = useRef(null);
  const [skimX, setSkimX] = useState(null);

  useLayoutEffect(() => {
    const el = scroller.current;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el); setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Fit roughly a minute of footage on first measure.
  const fitted = useRef(false);
  useEffect(() => {
    if (fitted.current || w < 100) return;
    fitted.current = true;
    setPps(Math.max(compact ? 12 : 8, Math.min(32, w / (compact ? 30 : 62))));
  }, [w, compact]);

  useImperativeHandle(ref, () => ({
    setTime(t) {
      const el = scroller.current; if (!el) return;
      const left = t * ppsRef.current;
      el.scrollLeft = left;
      expected.current = el.scrollLeft;
      lastT.current = t;
    },
    zoom(f) { setPps((v) => Math.max(4, Math.min(80, v * f))); },
    get pps() { return ppsRef.current; },
  }), []);

  // Keep the playhead time stable when zoom changes.
  const prevPps = useRef(pps);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (prevPps.current !== pps && el) { el.scrollLeft = lastT.current * pps; expected.current = el.scrollLeft; }
    prevPps.current = pps;
  }, [pps]);

  const onScroll = () => {
    const el = scroller.current;
    const t = el.scrollLeft / ppsRef.current;
    if (Math.abs(el.scrollLeft - expected.current) < 1) return; // our own write
    expected.current = -1;
    const a = lastT.current;
    // detents: tick each second, stronger on a cut
    if (Math.floor(a) !== Math.floor(t)) {
      const cut = scenes.some((s) => (s.start > Math.min(a, t) && s.start <= Math.max(a, t)));
      sfx.tick(cut);
    }
    lastT.current = t;
    onUserScrub(t);
  };

  const onWheel = (e) => {
    const el = scroller.current;
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); setPps((v) => Math.max(4, Math.min(80, v * (e.deltaY > 0 ? 0.9 : 1.1)))); return; }
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); el.scrollLeft += e.deltaY; }
  };
  const wheelRef = useRef(onWheel); wheelRef.current = onWheel;
  useEffect(() => {
    const el = scroller.current;
    const h = (e) => wheelRef.current(e);
    el.addEventListener('wheel', h, { passive: false });
    return () => el.removeEventListener('wheel', h);
  }, []);

  // Mouse drag to scrub (touch uses native momentum scrolling).
  const pd = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { x: e.clientX, left: scroller.current.scrollLeft, moved: false, target: e.target };
    scroller.current.setPointerCapture(e.pointerId);
  };
  const pm = (e) => {
    const el = scroller.current;
    if (drag.current) {
      const dx = e.clientX - drag.current.x;
      if (Math.abs(dx) > 3) { drag.current.moved = true; el.classList.add('dragging'); }
      if (drag.current.moved) el.scrollLeft = drag.current.left - dx;
      return;
    }
    if (e.pointerType === 'mouse' && skimEnabled) {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      setSkimX(x);
      const t = (el.scrollLeft + x - w / 2) / ppsRef.current;
      onSkim(t >= 0 && t <= T ? t : null);
    }
  };
  const pu = (e) => {
    const el = scroller.current;
    el.classList.remove('dragging');
    if (drag.current && !drag.current.moved) {
      const r = el.getBoundingClientRect();
      const clip = drag.current.target.closest?.('[data-i]');
      const inV2 = drag.current.target.closest?.('.lane-v2');
      const t = clip && inV2 ? scenes[+clip.dataset.i].start + 0.01 : (el.scrollLeft + e.clientX - r.left - w / 2) / ppsRef.current;
      sfx.soft();
      onSeek(Math.max(0, Math.min(T - 0.01, t)));
    }
    drag.current = null;
  };
  const leave = () => { setSkimX(null); onSkim(null); };

  const groups = useMemo(() => {
    const g = [];
    scenes.forEach((s) => { const last = g[g.length - 1]; if (last && last.group === s.group) last.end = s.end; else g.push({ group: s.group, start: s.start, end: s.end, i: s.i, color: s.color }); });
    return g;
  }, [scenes]);

  const ticks = useMemo(() => {
    const steps = [1, 2, 5, 10, 15, 30, 60];
    const major = steps.find((s) => s * pps >= 80) || 60;
    const minor = major / (major >= 10 ? 5 : major);
    const out = [];
    for (let t = 0; t <= T + 0.001; t += minor) out.push({ t, major: Math.abs(t / major - Math.round(t / major)) < 1e-6 });
    return out;
  }, [pps, T]);

  const pad = w / 2;
  const X = (t) => pad + t * pps;
  const W = (a, b) => Math.max(2, (b - a) * pps - 2);

  return (
    <div className={`tl ${compact ? 'compact' : ''}`}>
      <div className="tl-heads" aria-hidden="true">
        <div className="th th-ruler" />
        {!compact && <div className="th th-v2"><b>V2</b><span>Titles</span></div>}
        <div className="th th-v1"><b>V1</b><span>Picture</span></div>
        <div className="th th-a1"><b>A1</b><span>Voice</span></div>
        {!compact && <div className="th th-a2"><b>A2</b><span>Score</span></div>}
      </div>
      <div className="tl-scroll" ref={scroller} onScroll={onScroll} onPointerDown={pd} onPointerMove={pm} onPointerUp={pu} onPointerCancel={pu} onPointerLeave={leave} role="slider" aria-label="Timeline" aria-valuemin={0} aria-valuemax={Math.round(T)} tabIndex={-1}>
        <div className="tl-inner" style={{ width: T * pps + w }}>
          <div className="lane lane-ruler">
            {ticks.map(({ t, major }) => <i key={t} className={major ? 'maj' : ''} style={{ left: X(t) }}>{major && <span>{tc(t, false)}</span>}</i>)}
            {scenes.filter((s, i) => s.type === 'chapter' && (i === 0 || scenes[i - 1].data?.year !== s.data.year)).map((s) => <b key={s.key} className="yr" style={{ left: X(s.start) }}>{s.data.year}</b>)}
          </div>
          {!compact && (
            <div className="lane lane-v2">
              {groups.map((g) => <div key={g.i} data-i={g.i} className="clip c-group" style={{ left: X(g.start), width: W(g.start, g.end), '--cc': g.color }}><span>{g.group}</span></div>)}
            </div>
          )}
          <div className="lane lane-v1">
            {scenes.map((s) => (
              <div key={s.key} data-i={s.i} className={`clip c-pic ${s.i === idx ? 'on' : ''}`} style={{ left: X(s.start), width: W(s.start, s.end), '--cc': s.color }} title={`${s.label} · ${tc(s.dur, false)}`}>
                {s.type === 'project' && s.data.image ? <span className="film" style={{ backgroundImage: `url("${s.data.image}")` }} /> : null}
                <span className="clip-l"><ClipIcon type={s.type} size={12} /><span>{s.file}</span></span>
              </div>
            ))}
          </div>
          <div className="lane lane-a1">
            {scenes.map((s, i) => <div key={s.key} className="clip c-aud" style={{ left: X(s.start), width: W(s.start, s.end) }}><Wave seed={i + 5} dur={s.dur * (s.type === 'chapter' ? 1 : 0.55)} /></div>)}
          </div>
          {!compact && (
            <div className="lane lane-a2">
              <div className="clip c-mus" style={{ left: X(0), width: W(0, T) }}><span className="mus-l">{scenes[0]?.copy?.scoreTrack || 'score_FINAL_final_2.mp3'}</span><Wave seed={2} dur={T / 3} /></div>
            </div>
          )}
        </div>
      </div>
      <div className="playhead" aria-hidden="true"><span className="ph-tc num" data-tc /></div>
      {skimX != null && skimEnabled && <div className="skimmer" style={{ left: `calc(var(--head-w) + ${skimX}px)` }} aria-hidden="true" />}
      {!compact && (
        <div className="tl-zoom">
          <button className="icon-btn sm" aria-label="Zoom out" onClick={() => { sfx.soft(); setPps((v) => Math.max(4, v / 1.25)); }}>−</button>
          <input type="range" min="4" max="80" step="0.5" value={pps} onChange={(e) => setPps(+e.target.value)} aria-label="Timeline zoom" />
          <button className="icon-btn sm" aria-label="Zoom in" onClick={() => { sfx.soft(); setPps((v) => Math.min(80, v * 1.25)); }}>+</button>
        </div>
      )}
    </div>
  );
});

export default Timeline;
