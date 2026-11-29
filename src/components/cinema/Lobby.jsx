/**
 * The multiplex lobby. Posters drift slowly left to right (drag or swipe to browse,
 * they wait while you look); pick one to open its page, then book a seat. The marquee
 * and the flip board show who has really watched, from the audience wall.
 */
import { Children, cloneElement, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { StaticP } from '../../lib/clock';
import { sfx } from '../../lib/sound';
import { I } from '../ui/Icons';
import { GENRE_SETS } from './genre/sets';
import { FILMS, SOON, buildGenre, useVoicePack, filmById } from './genre/films';
import { runtimeLabel } from './film';


function Art({ art, c }) {
  const Set = GENRE_SETS[art] || GENRE_SETS.card;
  const s = { set: art, props: art === 'shop' ? { broken: false } : art === 'firstrepo' ? {} : {}, content: c, facts: c._facts, heading: '' };
  return <div className="pp-art" style={{ '--p': 0.72 }}><StaticP.Provider value={0.72}><Set s={s} /></StaticP.Provider></div>;
}

/** A poster for any film in the programme. */
export function FilmPoster({ f, c, soon, onClick, active }) {
  const pp = f.poster || {};
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={`fposter ${soon ? 'soon' : ''} ${active ? 'on' : ''}`} onClick={onClick} style={{ '--pb': pp.bg, '--pf': pp.fg, '--pa': pp.accent }} aria-label={`${f.title}, ${f.genre}${soon ? ', coming soon' : ''}`}>
      {f.id === 'original' ? <div className="pp-art pp-orig" aria-hidden="true"><span>{c.settings.appName || 'Takes'}</span></div> : <Art art={pp.art} c={c} />}
      <div className="pp-txt">
        <em>{f.genre}</em>
        <b>{f.title}</b>
        <span>{f.tagline}</span>
      </div>
      {soon && <i className="pp-soon">Coming soon</i>}
      {f.rating && <i className="pp-rate">{f.rating.split(' ')[0]}</i>}
    </Tag>
  );
}

/** A strip that drifts by itself, loops, and lets you take over with a drag or a swipe. */
function Drift({ children, n }) {
  const ref = useRef(null); const hold = useRef(0);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollLeft = el.scrollWidth / 2;
    let raf; let last = performance.now(); let acc = el.scrollLeft;
    const loop = (now) => {
      const dt = Math.min(64, now - last); last = now;
      const half = el.scrollWidth / 2;
      if (!reduce && now > hold.current) { acc -= dt * 0.028; el.scrollLeft = acc; } else acc = el.scrollLeft;
      if (el.scrollLeft <= 2) { el.scrollLeft += half; acc = el.scrollLeft; }
      if (el.scrollLeft >= half * 1.5) { el.scrollLeft -= half; acc = el.scrollLeft; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const pause = () => { hold.current = performance.now() + 2600; };
    ['pointerdown', 'wheel', 'touchstart', 'pointerenter', 'focusin'].forEach((e) => el.addEventListener(e, pause, { passive: true }));
    const move = () => { if (hold.current > performance.now()) pause(); };
    el.addEventListener('pointermove', move, { passive: true });
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return <div className="drift" ref={ref}><div className="drift-row">{Children.toArray(children)}{Children.toArray(children).map((ch) => cloneElement(ch, { key: `copy-${ch.key}`, tabIndex: -1, 'aria-hidden': true }))}</div></div>;
}

/** "Tonight's audience": a split-flap board of the most recent names. */
function Board({ names }) {
  const [k, setK] = useState(0);
  const rows = 5;
  useEffect(() => { if (names.length <= rows) return undefined; const id = setInterval(() => setK((x) => (x + 1) % names.length), 2600); return () => clearInterval(id); }, [names.length]);
  const shown = names.length ? Array.from({ length: Math.min(rows, names.length) }, (_, i) => names[(k + i) % names.length]) : [];
  return (
    <aside className="flap" aria-label="Tonight's audience">
      <div className="fl-h">Tonight's audience</div>
      {shown.length ? shown.map((r, i) => (
        <div className="fl-row" key={`${r.booking}-${i}-${k}`}>
          <span className="fl-n">{r.name.toUpperCase().padEnd(10, ' ').slice(0, 10).split('').map((ch, j) => <i key={j} style={{ '--d': `${j * 40}ms` }}>{ch}</i>)}</span>
          <span className="fl-f">{(filmById(r.film)?.genre || 'Drama').slice(0, 6).toUpperCase()}</span>
          <span className="fl-s">{r.seat || '--'}</span>
        </div>
      )) : <div className="fl-empty">The first name on this board could be yours.</div>}
    </aside>
  );
}

export default function Lobby({ c, aud, originalRuntime, onOpen, onBook, onTrailer, onSizzle }) {
  const original = useMemo(() => ({
    id: 'original', title: c.settings.appName || 'Takes', genre: 'The original', rating: c.cinema?.rating || 'U/A', tagline: c.profile?.lede || '',
    logline: c.profile?.lede || '', poster: { bg: '#141413', fg: '#faf9f5', accent: '#cc785c' },
  }), [c]);
  const all = [original, ...FILMS];
  const [sel, setSel] = useState(null);
  const f = all.find((x) => x.id === sel) || null;
  const recent = aud.recent;
  const names = [...new Set(recent.map((r) => r.name))];
  const marquee = names.length ? `Now showing to ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` and ${names.length - 2} other${names.length - 2 === 1 ? '' : 's'}` : ''}` : 'Now showing: eight cuts of one true story';
  const watched = (id) => recent.filter((r) => (r.film || 'original') === id).length;
  const pack = useVoicePack(sel && sel !== 'original' ? sel : null);
  const rt = (x) => (x.id === 'original' ? originalRuntime : runtimeLabel(buildGenre(x, pack).runtime));
  const open = (id) => { sfx.tap(); setSel(id); onOpen?.(id); requestAnimationFrame(() => document.querySelector('.lobby-film')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })); };

  return (
    <div className="lobby">
      <div className="marquee" aria-live="polite"><div className="mq-bulbs" aria-hidden="true" /><b>{c.cinema?.theatre || 'Takes Talkies'}</b><span>{marquee}</span></div>
      <div className="lobby-in">
        <section className="lobby-wall">
          <div className="lw-h"><h1>What's on</h1><p>One life, eight films. Pick how you want to meet him.</p>{onSizzle && <button type="button" className="bo-ghost lw-sizzle" onClick={onSizzle}><I.play />Play the 30-second reel</button>}</div>
          <Drift n={all.length}>
            {all.map((x) => <FilmPoster key={x.id} f={x} c={c} onClick={() => open(x.id)} active={sel === x.id} />)}
            {SOON.map((x) => <FilmPoster key={x.id} f={x} c={c} soon />)}
          </Drift>
        </section>
        <AnimatePresence mode="wait">
          {f && (
            <motion.section key={f.id} className="lobby-film" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} style={{ '--pa': f.poster.accent }}>
              <FilmPoster f={f} c={c} />
              <div className="lf-info">
                <p className="bo-k">{f.genre}</p>
                <h2>{f.title}</h2>
                <p className="bo-meta"><span className="rate">{f.rating}</span><span>{rt(f)}</span>{watched(f.id) ? <span>{watched(f.id)} watched this</span> : null}</p>
                <p className="bo-syn">{f.logline}</p>
                {f.ratingNote && <p className="lf-note">{f.ratingNote}</p>}
                <div className="bo-row">
                  <button type="button" className="bo-cta" onClick={() => onBook(f.id)}>Book a seat · ₹0</button>
                  <button type="button" className="bo-ghost" onClick={() => onTrailer(f.id)}><I.play />Trailer</button>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
        <div className="lobby-foot">
          <Board names={recent.slice(0, 30)} />
          <div className="lobby-note">
            <p>Every film here is the same true story: the same years, the same projects, the same numbers. Only the telling changes. Pick the documentary for the architecture, the comedy for the copyright strikes, the romance for the music, or the mystery if you like a puzzle.</p>
            <Link className="bo-ghost" to="/read">Prefer to read? The screenplay</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
