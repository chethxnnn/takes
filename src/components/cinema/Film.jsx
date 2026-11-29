import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { setClock, useP } from '../../lib/clock';
import { captionIndex, sentences } from '../../lib/sequence';
import { score } from '../../lib/score';
import { sfx } from '../../lib/sound';
import { timeline } from './film';
import { Leader, Opening, ChapterScene, ProjectScene, MediaScene, NowScene, Stinger, PartTwo } from './scenes';
import { C, prog, fadeIn, Title, Mono } from './kit';
import GenreScene from './genre/GenreScene';

/* ───────── The phone notice ───────── */
function Silence({ s }) {
  return (
    <svg className="fs" viewBox="0 0 1920 804" aria-hidden="true" style={{ background: '#07080b' }}>
      <g style={fadeIn(0.03, 0.15)}>
        <g transform="translate(960 300)">
          <rect x="-70" y="-130" width="140" height="250" rx="26" fill="none" stroke={C.ivory} strokeWidth="8" />
          <circle cy="92" r="9" fill={C.ivory} />
          <path d="M-110 -150 L110 150" stroke={C.red} strokeWidth="12" strokeLinecap="round" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: `calc(1 - ${prog(0.15, 0.3)})` }} />
        </g>
        <Title y={570} size={50} style={fadeIn(0.2, 0.32)}>{s.content.cinema?.silence || 'Phones on silent, please.'}</Title>
      </g>
    </svg>
  );
}

/* ───────── The certificate. A fictional board, clearly a parody ───────── */
function Certificate({ s }) {
  const cin = s.film ? { ...(s.content.cinema || {}), rating: s.film.rating, languages: 'English', warnings: [s.film.ratingNote, `Genre: ${s.film.genre}`] } : (s.content.cinema || {});
  const no = `TK/${(s.facts.city || 'BLR').slice(0, 3).toUpperCase()}/${s.facts.year}/${String(s.runtime | 0).padStart(4, '0')}`;
  return (
    <svg className="fs" viewBox="0 0 1920 804" aria-hidden="true" style={{ background: '#07080b' }}>
      <g style={{ opacity: prog(0, 0.08) }}>
        <rect x="430" y="40" width="1060" height="724" rx="6" fill="#f4ecd8" />
        <rect x="452" y="62" width="1016" height="680" fill="none" stroke="#7a5b3a" strokeWidth="3" />
        <rect x="462" y="72" width="996" height="660" fill="none" stroke="#7a5b3a" strokeWidth="1.2" />
        <circle cx="560" cy="160" r="54" fill="none" stroke="#7a5b3a" strokeWidth="3" /><path d="M528 160 h64 v34 h-64z M528 160 l8 -20 52 -6 4 14" fill="none" stroke="#7a5b3a" strokeWidth="3" />
        <text x="960" y="136" textAnchor="middle" fontFamily="var(--serif)" fontWeight="600" fontSize="30" letterSpacing="3" fill="#3b2a1c">BOARD OF TAKES CERTIFICATION</text>
        <text x="960" y="170" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize="21" fill="#6b5640">A fictional board, for a true story</text>
        <g transform="translate(1370 168)"><circle r="64" fill="#3b2a1c" /><text y="-4" textAnchor="middle" fontFamily="var(--sans)" fontWeight="800" fontSize="46" fill="#f4ecd8">{(cin.rating || 'U/A').split(' ')[0]}</text><text y="34" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="24" fill="#f4ecd8">{(cin.rating || '').split(' ').slice(1).join(' ')}</text></g>
        <path d="M520 220 H1400" stroke="#7a5b3a" strokeWidth="1.5" />
        {[['Title of the film', (s.film?.title || s.content.settings.appName || 'Takes').toUpperCase()], ['Language', cin.languages || 'English'], ['Length', s.runtimeLabel], ['Certificate no.', no]].map(([k, v], i) => (
          <g key={k}><text x="540" y={272 + i * 46} fontFamily="var(--sans)" fontSize="21" fill="#6b5640">{k}</text><text x="820" y={272 + i * 46} fontFamily="var(--serif)" fontSize="27" fill="#2a1f15">{v}</text></g>
        ))}
        <text x="540" y="480" fontFamily="var(--serif)" fontStyle="italic" fontSize="22" fill="#4a3826">Examined and found fit for public exhibition, with the following notes:</text>
        {(cin.warnings || []).slice(0, 4).map((w, i) => <text key={i} x="560" y={520 + i * 34} fontFamily="var(--sans)" fontSize="21" fill="#2a1f15" style={fadeIn(0.15 + i * 0.06, 0.2 + i * 0.06)}>· {w}</text>)}
        <path d="M1100 680 c20 -40 40 10 60 -20 s30 -30 50 0 s40 10 70 -14" fill="none" stroke="#2a3a6a" strokeWidth="3" strokeLinecap="round" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: `calc(1 - ${prog(0.35, 0.5)})` }} />
        <text x="1190" y="716" textAnchor="middle" fontFamily="var(--sans)" fontSize="16" fill="#6b5640">Chairperson, for the board</text>
      </g>
      <g style={{ opacity: prog(0.5, 0.52), transform: `rotate(-12deg) scale(calc(1.8 - ${prog(0.5, 0.56)} * .8))`, transformOrigin: '760px 650px', transformBox: 'view-box' }}>
        <rect x="600" y="600" width="320" height="100" rx="12" fill="none" stroke={C.red} strokeWidth="7" /><text x="760" y="670" textAnchor="middle" fontFamily="var(--sans)" fontWeight="800" fontSize="54" letterSpacing="8" fill={C.red}>PASSED</text>
      </g>
    </svg>
  );
}

/* ───────── End credits, rolling ───────── */
function Credits({ s }) {
  const c = s.content; const fx = s.facts; const cin = c.cinema || {};
  const vis = (a = []) => a.filter((x) => x && x.visible !== false);
  const places = [...new Set([...vis(c.education).map((e) => e.school), ...vis(c.experience).map((j) => j.company), fx.city].filter(Boolean))];
  const kit = vis(c.skills).slice(0, 4);
  const voiced = s.film ? true : c.chapters.some((x) => x.voice?.url);
  const block = (role, names) => (names.length ? <div className="cr-b" key={role}><span>{role}</span>{names.map((n) => <b key={n}>{n}</b>)}</div> : null);
  return (
    <div className="credits">
      <div className="cr-roll">
        <div className="cr-title">{s.film?.title || c.settings.appName || 'Takes'}</div>
        {s.film && block('A', [`${s.film.genre.toLowerCase()} cut of the same true story`])}
        {block('Written and directed by', [fx.name])}
        {block('Starring', [`${fx.name} as himself`])}
        {block('Edited by', [fx.name])}
        {block('Narration', [voiced ? 'Kokoro-82M, an open-source voice' : 'Your inner voice, reading along'])}
        {block('Original score', ['Synthesised live, in your browser'])}
        {block('Locations', places)}
        {kit.length ? block('Equipment', kit.map((g) => `${g.group}: ${(g.items || []).slice(0, 4).join(', ')}`)) : null}
        {!s.film && block('Also produced', vis(c.projects).map((p) => p.title))}
        {block('Special thanks', [s.guest, ...(cin.thanks || [])].filter(Boolean))}
        {s.audience?.length ? <div className="cr-b cr-aud"><span>And the audience</span><p>{s.audience.map((n, i) => <b key={`${n}${i}`} className={n === s.guestFirst ? 'me' : ''}>{n}</b>)}</p></div> : null}
        <p className="cr-note">{cin.disclaimer}</p>
        <p className="cr-note">Filmed on location in {fx.location}. © {fx.year} {fx.name}.</p>
      </div>
    </div>
  );
}

/* ───────── Trailer title cards ───────── */
function TCard({ s }) {
  if (s.green) {
    return (
      <svg className="fs" viewBox="0 0 1920 804" aria-hidden="true" style={{ background: '#0c3b1f' }}>
        <rect x="360" y="150" width="1200" height="504" fill="none" stroke="#e9f2e4" strokeWidth="4" style={fadeIn(0.02, 0.1)} />
        {s.lines.map((l, i) => <Title key={i} y={370 + i * 80} size={i ? 44 : 40} color="#e9f2e4" spacing="0.12em" style={fadeIn(0.04 + i * 0.05, 0.14 + i * 0.05)}>{l}</Title>)}
        <Mono x={960} y={590} anchor="middle" size={18} color="#bcd3b4" spacing="0.4em" style={fadeIn(0.2, 0.3)}>{'BY THE BOARD OF TAKES CERTIFICATION'}</Mono>
      </svg>
    );
  }
  const big = s.isTitle ? 210 : s.isEnd ? 110 : 76;
  const gap = s.isTitle ? 0 : s.isEnd ? 120 : 96;
  const y0 = 402 - ((s.lines.length - 1) * gap) / 2 + (s.isTitle ? 70 : 20);
  return (
    <svg className="fs" viewBox="0 0 1920 804" aria-hidden="true" style={{ background: '#050506' }}>
      {s.lines.map((l, i) => (
        <Title key={i} y={y0 + i * gap} size={i && s.isEnd ? 44 : big} italic={!s.isTitle && !(s.isEnd && i === 0)} spacing={s.isTitle ? '0.18em' : s.isEnd && !i ? '0.3em' : '-0.02em'} color={s.isEnd && i ? '#bdb6a8' : C.ivory}
          style={{ opacity: `calc(${prog(0.06 + i * 0.16, 0.22 + i * 0.16)} * (1 - ${prog(0.88, 1)}))`, transform: s.isTitle ? `scale(calc(1.06 - ${prog(0, 1)} * .06))` : 'none', transformOrigin: '960px 402px', transformBox: 'view-box' }}>{l}</Title>
      ))}
    </svg>
  );
}

/** Silent film intertitle, in place of subtitles. */
function Intertitle({ s }) {
  const lines = useMemo(() => sentences(s.script || ''), [s.script]);
  const k = useP((p) => captionIndex(s, p));
  if (!lines.length) return null;
  return <div className="intertitle" aria-live="polite"><p key={k}>{lines[k]}</p></div>;
}

const SCENE = { tcard: TCard, silence: Silence, certificate: Certificate, leader: Leader, opening: Opening, chapter: ChapterScene, project: ProjectScene, media: MediaScene, now: NowScene, credits: Credits, stinger: Stinger, part2: PartTwo, genre: GenreScene };

/** Lower-third chapter card, the first few seconds of every chapter. */
function ChapterCard({ card }) {
  return (
    <div className="ch-card" style={{ opacity: `calc(${prog(0.01, 0.04)} * (1 - ${prog(0.14, 0.18)}))` }}>
      <span>Chapter {String(card.n).padStart(2, '0')} of {String(card.of).padStart(2, '0')} · {card.when}</span>
      <b>{card.title}</b>
    </div>
  );
}
function Subtitles({ s }) {
  const lines = useMemo(() => sentences(s.script || ''), [s.script]);
  const k = useP((p) => captionIndex(s, p));
  if (!lines.length) return null;
  return <div className="subs" aria-live="polite"><p key={k}>{lines[k]}</p></div>;
}

/**
 * The projector. Plays one reel from start to end, painting --p into the frame
 * every animation frame, following the voice-over and switching the score's mood.
 */
const Film = forwardRef(function Film({ reel, ctx, captions = true, voiceOn = true, musicOn = true, autoplay = true, silent = false, onEnd, onState, onCut }, ref) {
  const tl = useMemo(() => timeline(reel), [reel]);
  const T = tl.length ? tl[tl.length - 1].end : 1;
  const stage = useRef(null); const frame = useRef(null); const audio = useRef(null);
  const tRef = useRef(0); const playRef = useRef(autoplay); const idxRef = useRef(0); const ended = useRef(false);
  const [idx, setIdx] = useState(0); const [playing, setPlaying] = useState(autoplay);
  const opts = useRef({}); opts.current = { voiceOn: voiceOn && !silent, musicOn, onEnd, onState, onCut };

  useLayoutEffect(() => {
    const el = stage.current;
    const fit = () => { const r = el.getBoundingClientRect(); el.style.setProperty('--fs', String(Math.min(r.width / 1920, r.height / 804))); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let raf; let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(80, now - last) / 1000; last = now;
      if (playRef.current && !ended.current) {
        tRef.current += dt;
        if (tRef.current >= T) { tRef.current = T - 0.001; ended.current = true; playRef.current = false; setPlaying(false); opts.current.onEnd?.(); }
      }
      const t = tRef.current;
      let i = idxRef.current;
      while (i < tl.length - 1 && t >= tl[i].end) i++;
      while (i > 0 && t < tl[i].start) i--;
      if (i !== idxRef.current) { idxRef.current = i; setIdx(i); if (playRef.current) opts.current.onCut?.(tl[i]); }
      const s = tl[i];
      const raw = Math.max(0, Math.min(1, (t - s.start) / s.dur));
      // Trailer slices play only part of a scene: a window from pFrom to pTo.
      const p = s.pFrom != null ? s.pFrom + (s.pTo - s.pFrom) * raw : raw;
      frame.current?.style.setProperty('--p', p.toFixed(4));
      setClock(p, t, playRef.current);
      // Voice-over follows the playhead and re-syncs if it drifts.
      const a = audio.current;
      if (a) {
        const v = s.voice && opts.current.voiceOn ? s.voice : null;
        const at = v ? t - s.start - 0.3 : 0;
        const want = v && playRef.current && at >= 0 && at < (v.duration || 1e9);
        if (!want) { if (!a.paused) a.pause(); score.duck(false); }
        else {
          if (a.dataset.src !== v.url) { a.dataset.src = v.url; a.src = v.url; a.currentTime = Math.max(0, at); }
          if (Math.abs(a.currentTime - at) > 0.35) { try { a.currentTime = at; } catch { /* not ready */ } }
          if (a.paused) a.play().catch(() => {});
          score.duck(true);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tl, T]);

  // The score follows each scene's mood.
  const scene = tl[idx];
  useEffect(() => {
    if (!musicOn) { score.stop(0.4); return; }
    if (playing && scene?.mood) score.play(silent ? 'silent' : scene.mood);
    else if (playing && scene && scene.mood === null) score.stop(0.8);
  }, [scene?.key, musicOn, playing, silent]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { opts.current.onState?.({ idx, playing, scene: tl[idx], T }); }, [idx, playing]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { score.stop(0.6); if (audio.current) audio.current.pause(); }, []);

  useImperativeHandle(ref, () => ({
    play() { if (ended.current) return; playRef.current = true; setPlaying(true); },
    pause() { playRef.current = false; setPlaying(false); audio.current?.pause(); score.stop(0.5); },
    toggle() { this[playRef.current ? 'pause' : 'play'](); sfx[playRef.current ? 'play' : 'pause'](); },
    seek(t) { tRef.current = Math.max(0, Math.min(T - 0.01, t)); ended.current = false; },
    next() { const s = tl[idxRef.current + 1]; if (s) { tRef.current = s.start + 0.01; ended.current = false; } else { tRef.current = T - 0.01; } },
    prev() { const s = tl[Math.max(0, idxRef.current - (tRef.current - tl[idxRef.current].start > 2 ? 0 : 1))]; tRef.current = s.start + 0.01; ended.current = false; },
    get t() { return tRef.current; }, get playing() { return playRef.current; }, get T() { return T; }, get idx() { return idxRef.current; }, get tl() { return tl; },
  }), [tl, T]);

  if (!scene) return null;
  const Comp = SCENE[scene.kind] || (() => null);
  const s = { ...scene, ...ctx };
  return (
    <div className="film-stage" ref={stage}>
      <audio ref={audio} preload="auto" hidden />
      <div className={`film-frame ${silent ? 'silent' : ''} ${scene.grade ? `fg-${scene.grade}` : ''}`} ref={frame}>
        <div className="film-scene" key={scene.key}><Comp s={s} /></div>
        {scene.card && <ChapterCard card={scene.card} />}
        {silent ? (scene.script && <Intertitle s={s} />) : (captions && scene.script && <Subtitles s={s} />)}
        {silent && <div className="silent-fx" aria-hidden="true"><i /><i /></div>}
        <div className="grain" aria-hidden="true" />
        <div className="vignette" aria-hidden="true" />
      </div>
    </div>
  );
});

export default Film;
export { SCENE };
