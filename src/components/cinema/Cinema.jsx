import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useContent, ss } from '../../lib/content';
import { useLiveStats } from '../../lib/stats';
import { usePrefs, prefs } from '../../lib/prefs';
import { sfx, unlockAudio } from '../../lib/sound';
import { score } from '../../lib/score';
import { useToast } from '../../App';
import { I } from '../ui/Icons';
import Film from './Film';
import Booking, { Ticket, downloadTicket } from './Booking';
import Interval from './Interval';
import { buildFilm, buildTrailer, reelTwo, runtimeLabel, timeline } from './film';
import { joinParty, newCode, me, cleanCode } from './party';
import { publicName } from '../../lib/clean';
import { onCmd, setNow, buzz, ui } from '../../lib/bus';
import { visits } from '../../lib/visits';
import { bookingHref, reach, reachTarget } from '../../lib/guest';
import { addReaction, heat, loadHeat, isGlobal, SLOT_SEC } from '../../lib/heat';
import { GoldenReel } from '../extras/bits';
import { record, useAudience } from '../../lib/audience';
import Lobby from './Lobby';
import { filmById, useVoicePack, buildGenre, buildGenreTrailer, buildSizzle } from './genre/films';

const REACTIONS = ['😂', '🔥', '👏', '😮', '❤️'];
/** A colour from another browser, used only if it really is a plain colour. */
const safeColor = (c) => (typeof c === 'string' && /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([\d\s.,%]+\))$/i.test(c) ? c : '#cc785c');
const ticketKey = (id) => (id && id !== 'original' ? `takes.cinema.ticket.${id}` : 'takes.cinema.ticket');
const loadTicket = (id) => { try { return JSON.parse(ss.get(ticketKey(id))) || null; } catch { return null; } };

/** The reel's progress bar, painted straight from the projector every frame. */
function Progress({ film }) {
  const bar = useRef(null);
  useEffect(() => { let r; const f = () => { const fm = film.current; if (fm && bar.current) bar.current.style.transform = `scaleX(${Math.min(1, fm.t / fm.T)})`; r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [film]);
  return <div className="hb-prog"><i ref={bar} /></div>;
}

/** Where people reacted, drawn over the progress bar. */
function HeatStrip({ reel, tick }) {
  const tl = useMemo(() => timeline(reel), [reel]);
  const T = tl.length ? tl[tl.length - 1].end : 1;
  const bars = useMemo(() => {
    const h = heat(); const out = [];
    tl.forEach((s) => { for (let k = 0; k * SLOT_SEC < s.dur; k++) { const n = h[`${s.key}:${k}`] || 0; if (n) out.push({ x: (s.start + k * SLOT_SEC) / T, w: SLOT_SEC / T, n }); } });
    const max = Math.max(1, ...out.map((b) => b.n));
    return out.map((b) => ({ ...b, a: 0.25 + 0.75 * (b.n / max) }));
  }, [tl, T, tick]);
  if (!bars.length) return null;
  return <div className="heat" title={isGlobal() ? 'Where everyone reacted' : 'Where you reacted'} aria-hidden="true">{bars.map((b, i) => <i key={i} style={{ left: `${b.x * 100}%`, width: `${Math.max(0.4, b.w * 100)}%`, opacity: b.a }} />)}</div>;
}

function Curtain() {
  return (
    <motion.div className="curtain" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 2.4, duration: 0.8 }} aria-hidden="true">
      <motion.div className="cu l" initial={{ x: 0 }} animate={{ x: '-100%' }} transition={{ delay: 0.6, duration: 1.8, ease: [0.65, 0, 0.35, 1] }} />
      <motion.div className="cu r" initial={{ x: 0 }} animate={{ x: '100%' }} transition={{ delay: 0.6, duration: 1.8, ease: [0.65, 0, 0.35, 1] }} />
      <motion.div className="cu-val" initial={{ y: 0 }} animate={{ y: '-100%' }} transition={{ delay: 0.5, duration: 1.4, ease: [0.65, 0, 0.35, 1] }} />
    </motion.div>
  );
}

export default function Cinema() {
  const { content } = useContent();
  const stats = useLiveStats(content.stats);
  const pr = usePrefs();
  const toast = useToast();
  const nav = useNavigate();
  const [qs, setQs] = useSearchParams();
  const film = useMemo(() => buildFilm(content), [content]);
  const filmId = qs.get('film') && (qs.get('film') === 'original' || filmById(qs.get('film'))) ? qs.get('film') : 'original';
  const genre = filmId === 'original' ? null : filmById(filmId);
  const pack = useVoicePack(filmId);
  const gfilm = useMemo(() => (genre ? buildGenre(genre, pack) : null), [genre, pack]);
  const runtime = runtimeLabel(gfilm ? gfilm.runtime : film.runtime);
  const origRuntime = runtimeLabel(film.runtime);
  const lobbyPack = useVoicePack('lobby');
  const sizzle = useMemo(() => buildSizzle(lobbyPack), [lobbyPack]);

  const [stage, setStage] = useState(() => (qs.get('trailer') ? 'trailer' : qs.get('film') || qs.get('party') ? 'book' : 'lobby'));
  const trailer = useMemo(() => (genre ? buildGenreTrailer(genre, pack) : buildTrailer(film, content)), [film, content, genre, pack]);
  const [heatTick, setHeatTick] = useState(0);
  useEffect(() => { loadHeat().then(() => setHeatTick((n) => n + 1)); }, []);
  const [ticket, setTicket] = useState(() => loadTicket(filmId));
  useEffect(() => { setTicket(loadTicket(filmId)); }, [filmId]);
  const aud = useAudience();
  const filmTitle = genre ? genre.title : content.settings.appName || 'Takes';
  const goFilm = (id, next = 'book') => { score.stop(0.3); const q = new URLSearchParams(qs); q.set('film', id); q.delete('trailer'); setQs(q); setStage(next); scrollTo(0, 0); };
  const toLobby = () => { score.stop(0.3); const q = new URLSearchParams(qs); q.delete('film'); q.delete('trailer'); setQs(q); setStage('lobby'); scrollTo(0, 0); };
  const [picks, setPicks] = useState([]);
  const [reel2, setReel2] = useState(null);
  const [music, setMusic] = useState(true);
  const [idle, setIdle] = useState(false);
  const [fstate, setFstate] = useState(null);
  const [curtain, setCurtain] = useState(false);
  const [floaters, setFloaters] = useState([]);
  const filmRef = useRef(null);
  const stageRef = useRef(stage); stageRef.current = stage;
  // Small hook for automated UI tests (dev builds only).
  useEffect(() => { if (import.meta.env.DEV) window.__cinema = { film: filmRef, setStage, setPicks }; });

  /* ───────── Watch together ───────── */
  const code = cleanCode(qs.get('party'));
  const self = useMemo(me, []);
  const isHost = !code || ss.get(`takes.party.host.${code}`) === '1';
  const [members, setMembers] = useState([]);
  const [hostStage, setHostStage] = useState('book');
  const [follow, setFollow] = useState(false);
  const [votes, setVotes] = useState({});
  const [myVotes, setMyVotes] = useState([]);
  const party = useRef(null);
  const voteBook = useRef({});
  const followRef = useRef(follow); followRef.current = follow;
  const picksRef = useRef(picks); picksRef.current = picks;

  const optionIds = useMemo(() => new Set(film.options.map((o) => o.id)), [film]);
  const validPick = (id) => typeof id === 'string' && optionIds.has(id);
  const validState = (m) => ['lobby', 'book', 'trailer', 'hall1', 'interval', 'hall2', 'end', 'sizzle'].includes(m.stage) && Number.isFinite(m.t) && m.t >= 0 && m.t < 7200 && (m.picks == null || Array.isArray(m.picks));
  const cleanVotes = (v) => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, n]) => optionIds.has(k) && Number.isInteger(n) && n >= 0 && n < 1000));
  const float = useCallback((e, color) => {
    const k = Math.random().toString(36).slice(2);
    setFloaters((f) => [...f.slice(-24), { k, e, color, x: 8 + Math.random() * 84 }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.k !== k)), 3200);
  }, []);

  const applyHost = useCallback((m) => {
    setHostStage(m.stage);
    if (m.picks) setPicks(m.picks);
    if (m.votes) setVotes(m.votes);
    if (!followRef.current) return;
    if (m.stage !== stageRef.current) {
      if (m.stage === 'hall2') setReel2(reelTwo(film, m.picks));
      setStage(m.stage);
      return;
    }
    const f = filmRef.current;
    if (f && (m.stage === 'hall1' || m.stage === 'hall2')) {
      if (Math.abs(f.t - m.t) > 0.8) f.seek(m.t);
      if (m.playing && !f.playing) f.play();
      if (!m.playing && f.playing) f.pause();
    }
  }, [film]);

  useEffect(() => {
    if (!code) return undefined;
    let dead = false;
    joinParty(code, { ...self, name: ticket?.name || '', seat: ticket?.seat || null, host: isHost }, {
      presence: (list) => { if (!dead) setMembers(list.slice(0, 40).map((x) => ({ ...x, name: x.name ? publicName(String(x.name)) : '', color: safeColor(x.color), seat: typeof x.seat === 'string' && /^[A-Z]\d{1,2}$/.test(x.seat) ? x.seat : null }))); },
      message: (m) => {
        // Every message is checked: only known stages, the five reactions, real picks.
        if (!m || typeof m !== 'object') return;
        if (m.type === 'state' && !isHost && validState(m)) applyHost({ ...m, picks: (m.picks || []).filter(validPick), votes: cleanVotes(m.votes) });
        else if (m.type === 'react' && REACTIONS.includes(m.e)) float(m.e, safeColor(m.color));
        else if (m.type === 'vote' && isHost) {
          if (typeof m.from !== 'string' || !Array.isArray(m.ids)) return;
          const b = voteBook.current; b[m.from.slice(0, 16)] = m.ids.filter(validPick).slice(0, 8);
          const tally = {}; Object.values(b).forEach((ids) => ids.forEach((id) => { tally[id] = (tally[id] || 0) + 1; }));
          setVotes(tally);
        }
      },
      error: () => toast('Could not connect the watch party. Check your connection.'),
    }).then((p) => { if (dead) p.leave(); else party.current = p; });
    return () => { dead = true; party.current?.leave(); party.current = null; };
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  // The host keeps everyone in step.
  useEffect(() => {
    if (!code || !isHost) return undefined;
    const send = () => { const f = filmRef.current; party.current?.send({ type: 'state', stage: stageRef.current, t: f?.t || 0, playing: !!f?.playing, picks: picksRef.current, votes }); };
    send(); const id = setInterval(send, 1000); return () => clearInterval(id);
  }, [code, isHost, stage, picks, votes]);

  const startParty = () => {
    const c = newCode();
    ss.set(`takes.party.host.${c}`, '1');
    setQs(filmId !== 'original' ? { party: c, film: filmId } : { party: c }, { replace: true });
    sfx.toggleOn();
  };
  const copyLink = async () => {
    const url = `${location.origin}${location.pathname}?party=${code}${filmId !== 'original' ? `&film=${filmId}` : ''}`;
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Watch with me', url }); else { await navigator.clipboard.writeText(url); toast('Party link copied'); } } catch { /* cancelled */ }
  };
  const react = (e) => {
    sfx.soft(); buzz(8); float(e, self.color); party.current?.send({ type: 'react', e, color: self.color });
    const f = filmRef.current; const sc = f?.tl?.[f.idx];
    if (sc && stageRef.current.startsWith('hall')) { addReaction(sc.key, f.t - sc.start, e); setHeatTick((n) => n + 1); }
  };
  const reactRef = useRef(react); reactRef.current = react;
  const vote = (id) => { const next = myVotes.includes(id) ? myVotes.filter((x) => x !== id) : [...myVotes, id]; setMyVotes(next); party.current?.send({ type: 'vote', from: self.id, ids: next }); };

  /* ───────── Flow ───────── */
  const book = (t0) => { const t = { ...t0, film: filmId, filmTitle, ...(genre ? { rating: genre.rating } : {}) }; setTicket(t); ss.set(ticketKey(filmId), JSON.stringify(t)); party.current?.update({ name: t.name, seat: t.seat }); record(t, filmId); };
  const enter = () => {
    unlockAudio(); sfx.sheet();
    // On phones, go full screen and turn sideways where the browser allows it.
    if (matchMedia('(pointer: coarse)').matches) {
      try { document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } catch { /* not allowed */ }
    }
    if (code && !isHost) { setFollow(true); followRef.current = true; return; }
    setCurtain(true); setTimeout(() => setCurtain(false), 3400);
    setStage('hall1');
  };
  const roll = () => { setReel2(reelTwo(film, picksRef.current)); setStage('hall2'); };
  const exit = () => { score.stop(0.4); nav('/'); };

  useEffect(() => { if (stage === 'end') visits.award('director'); }, [stage]);
  useEffect(() => { if (members.length > 1) visits.award('party'); }, [members.length]);

  /* ───────── Phone remote, voice, clap and hand all arrive here ───────── */
  useEffect(() => onCmd((name, arg) => {
    const f = filmRef.current;
    const inHall = stageRef.current.startsWith('hall') || stageRef.current === 'trailer';
    if (name === 'react') { if (inHall) reactRef.current(arg || '👏'); return inHall; }
    if (name === 'captions') { prefs.set({ captions: !prefs.get().captions }); return true; }
    if (name === 'silent') { prefs.set({ silent: !prefs.get().silent }); return true; }
    if (!inHall || !f || (code && !isHost)) return false;
    if (name === 'play') f.play(); else if (name === 'pause') f.pause(); else if (name === 'toggle') f.toggle();
    else if (name === 'next') f.next(); else if (name === 'prev') f.prev(); else if (name === 'restart') { f.seek(0); f.play(); } else return false;
    return true;
  }), [code, isHost]);
  useEffect(() => {
    const sc = fstate?.scene;
    setNow({
      where: 'cinema', title: content.settings.appName || 'Takes', label: sc?.card?.title || sc?.data?.title || (stage === 'interval' ? 'Interval' : stage === 'book' ? 'Box office' : stage === 'trailer' ? 'Trailer' : stage === 'end' ? 'Lights up' : 'The film'),
      type: sc?.kind || stage, stage, playing: !!fstate?.playing, i: fstate?.idx ?? 0, n: filmRef.current?.tl?.length || 0, reactions: true,
      extras: sc ? { lines: (sc.script || '').split(/(?<=[.!?])\s+/).slice(0, 4), note: sc.data?.margin || sc.data?.summary || '', chips: (sc.data?.stack || []).slice(0, 8), links: [sc.data?.liveUrl && { label: 'Live site', url: sc.data.liveUrl }, sc.data?.codeUrl && { label: 'Source', url: sc.data.codeUrl }].filter(Boolean), when: sc.data?.when || sc.card?.when || '' } : null,
    });
  }, [fstate, stage]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => setNow(null), []);

  useEffect(() => { document.body.classList.add('in-cinema'); return () => { document.body.classList.remove('in-cinema'); score.stop(0.3); }; }, []);
  useEffect(() => { score.setEnabled(music); }, [music]);

  // Controls hide while the film plays and you leave the mouse alone.
  useEffect(() => {
    if (!stage.startsWith('hall') && stage !== 'trailer' && stage !== 'sizzle') return undefined;
    let t; const wake = () => { setIdle(false); clearTimeout(t); t = setTimeout(() => setIdle(true), 2600); };
    wake(); addEventListener('pointermove', wake); addEventListener('keydown', wake);
    return () => { clearTimeout(t); removeEventListener('pointermove', wake); removeEventListener('keydown', wake); };
  }, [stage]);

  const canControl = !code || isHost;
  useEffect(() => {
    if (!stage.startsWith('hall') && stage !== 'trailer' && stage !== 'sizzle') return undefined;
    const k = (e) => {
      if (e.target.closest('input, textarea')) return;
      const f = filmRef.current; if (!f) return;
      const map = {
        ' ': () => canControl && f.toggle(), ArrowRight: () => canControl && f.next(), ArrowLeft: () => canControl && f.prev(),
        c: () => prefs.set({ captions: !pr.captions }), m: () => setMusic((v) => !v), f: () => fullscreen(), s: () => prefs.set({ silent: !prefs.get().silent }),
      };
      const fn = map[e.key] || map[e.key.toLowerCase?.()];
      if (fn) { e.preventDefault(); fn(); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [stage, canControl, pr.captions]);
  const fullscreen = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch { /* not allowed */ } };

  const ctx = useMemo(() => ({ content, facts: content._facts, stats, runtime: gfilm ? gfilm.runtime : film.runtime, runtimeLabel: runtime, guest: ticket?.name || '', guestFirst: (ticket?.name || '').trim().split(' ')[0].slice(0, 14), guestColor: self.color, audience: aud.recent.map((r) => r.name).slice(0, 48) }), [content, stats, film.runtime, gfilm, runtime, ticket?.name, self.color, aud.recent]);
  const others = members.filter((m) => m.id !== self.id);
  const partyChip = code && (
    <div className="party-chip">
      <div className="pc-avs">{members.slice(0, 6).map((m) => <span key={m.id} style={{ background: m.color }} title={m.name || 'Guest'}>{(m.name || '?')[0].toUpperCase()}</span>)}</div>
      <span className="pc-n">{members.length} watching{isHost ? ' · you host' : ''}</span>
      <button type="button" onClick={copyLink}>Invite</button>
    </div>
  );

  /* ───────── The lobby ───────── */
  if (stage === 'lobby') {
    return (
      <div className="cinema cin-book cin-lobby">
        <header className="cin-top">
          <Link to="/" className="cin-back" onClick={() => sfx.close()}><I.back />Takes</Link>
          <div className="cin-brand"><span>{content.cinema?.theatre || 'Takes Talkies'}</span><em>{content._facts.city}</em></div>
          <span />
        </header>
        <Lobby c={content} aud={aud} originalRuntime={origRuntime} onSizzle={() => { unlockAudio(); sfx.sheet(); setStage('sizzle'); }} onBook={(id) => goFilm(id)} onTrailer={(id) => { unlockAudio(); sfx.sheet(); goFilm(id, 'trailer'); }} />
      </div>
    );
  }

  /* ───────── Box office ───────── */
  if (stage === 'book') {
    return (
      <div className="cinema cin-book">
        <header className="cin-top">
          {code ? <Link to="/" className="cin-back" onClick={() => sfx.close()}><I.back />Takes</Link> : <button type="button" className="cin-back" onClick={() => { sfx.close(); toLobby(); }}><I.back />All films</button>}
          <div className="cin-brand"><span>{content.cinema?.theatre || 'Takes Talkies'}</span><em>{content._facts.city}</em></div>
          {code ? partyChip : <button type="button" className="cin-party" onClick={startParty}><I.user />Watch with friends</button>}
        </header>
        {code && (
          <div className="party-note">
            {isHost ? <>You're hosting a watch party. Share the link; friends pick seats next to you, and the film plays in sync for everyone. <button type="button" onClick={copyLink}>Copy invite link</button></> : <>You've joined a watch party. Pick a seat; the host starts the film for everyone.</>}
          </div>
        )}
        <Booking c={content} runtime={runtime} ticket={ticket} onBook={book} onEnter={enter} party={!!code} friends={others} isHost={isHost} partyStage={hostStage}
          onTrailer={() => { unlockAudio(); sfx.sheet(); setStage('trailer'); }} themeName={ticket?.name}
          onSeat={(seat) => party.current?.update({ seat })} genre={genre} filmTitle={filmTitle} />
      </div>
    );
  }

  /* ───────── The sizzle reel ───────── */
  if (stage === 'sizzle') {
    const done = () => { score.stop(0.6); setStage('lobby'); };
    return (
      <div className={`cinema hall trailer ${idle ? 'idle' : ''}`}>
        <Film key={`sizzle-${lobbyPack ? 1 : 0}`} ref={filmRef} reel={sizzle} ctx={ctx} captions={false} voiceOn={pr.voice !== false} musicOn={music} onEnd={done} onState={setFstate} onCut={() => buzz(6)} />
        <header className="hall-top"><button type="button" className="cin-back" onClick={done}><I.close />Back to the lobby</button><div className="ht-now">One life. Eight films.</div><span /></header>
        <div className="hall-bar"><Progress film={filmRef} /></div>
      </div>
    );
  }

  /* ───────── The trailer ───────── */
  if (stage === 'trailer') {
    const done = () => { score.stop(0.6); const q = new URLSearchParams(qs); q.delete('trailer'); setQs(q, { replace: true }); setStage('book'); };
    return (
      <div className={`cinema hall trailer ${idle ? 'idle' : ''} ${genre ? `hall-${genre.grade}` : ''}`}>
        <Film key={`trailer-${filmId}-${pack ? 1 : 0}`} ref={filmRef} reel={trailer} ctx={ctx} captions={false} voiceOn={!!genre && pr.voice !== false} musicOn={music} silent={pr.silent} onEnd={done} onState={setFstate} onCut={() => buzz(6)} />
        <div className="rotate-hint" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></svg>Turn your phone sideways</div>
        <header className="hall-top">
          <button type="button" className="cin-back" onClick={done}><I.close />Close trailer</button>
          <div className="ht-now">{genre ? `${genre.title} · official trailer` : 'Official trailer'}</div>
          <button type="button" className="cin-party" onClick={() => { done(); }}>Book a seat</button>
        </header>
        <div className="hall-bar"><Progress film={filmRef} /></div>
      </div>
    );
  }

  /* ───────── Interval ───────── */
  if (stage === 'interval') {
    return (
      <div className="cinema cin-interval">
        <header className="cin-top dark"><button type="button" className="cin-back" onClick={exit}><I.close />Leave</button><div className="cin-brand"><span>{content.cinema?.theatre || 'Takes Talkies'}</span></div>{partyChip || <span />}</header>
        <Interval film={film} ctx={ctx} picks={picks} setPicks={setPicks} onRoll={roll} canControl={canControl} votes={votes} onVote={vote} myVotes={myVotes} partyOn={!!code} />
        <Floaters list={floaters} />
      </div>
    );
  }

  /* ───────── Lights up ───────── */
  if (stage === 'end') return <EndScreen c={content} ticket={ticket} filmTitle={filmTitle} onLobby={toLobby} next={genre?.next ? { ...genre.next, film: filmById(genre.next.id) } : { id: 'engineers-cut', line: 'Want the technical cut? The Engineer\'s Cut.', film: filmById('engineers-cut') }} onNext={(id) => goFilm(id)} onRename={(n) => { try { localStorage.setItem('takes.cinema.name', n); } catch { /* ignore */ } book({ ...ticket, name: n, guest: false, wall: true }); }} onWall={(v) => book({ ...ticket, wall: v })} onAgain={() => { setStage('book'); setPicks([]); }} code={code} copyLink={copyLink} />;

  /* ───────── The hall ───────── */
  const reel = gfilm ? gfilm.reel : stage === 'hall1' ? film.act1 : reel2 || reelTwo(film, picks);
  const scene = fstate?.scene;
  return (
    <div className={`cinema hall ${idle ? 'idle' : ''} ${genre ? `hall-${genre.grade}` : ''}`}>
      <Film key={`${filmId}-${stage}`} ref={filmRef} reel={reel} ctx={ctx} captions={pr.captions} voiceOn={pr.voice !== false} musicOn={music} autoplay={canControl} silent={pr.silent} onCut={() => buzz(8)}
        onEnd={() => { if (!canControl) return; setStage(gfilm || stage !== 'hall1' ? 'end' : 'interval'); }} onState={setFstate} />
      <AnimatePresence>{curtain && <Curtain key="c" />}</AnimatePresence>
      <div className="rotate-hint" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></svg>Turn your phone sideways</div>
      <header className="hall-top">
        <button type="button" className="cin-back" onClick={exit}><I.close />Leave</button>
        <div className="ht-now">{genre ? genre.title : scene?.card ? scene.card.title : stage === 'hall1' ? 'Part one' : 'Part two'}</div>
        {partyChip || <span />}
      </header>
      {scene?.kind === 'stinger' && <GoldenReel n={3} className="gr-stinger" label="A golden reel under the desk" />}
      <div className="hall-bar">
        <HeatStrip reel={reel} tick={heatTick} />
        <Progress film={filmRef} />
        <div className="hb-row">
          <div className="hb-l">
            <button type="button" className="hb-btn" aria-label="Previous scene" disabled={!canControl} onClick={() => filmRef.current?.prev()}><I.prev /></button>
            <button type="button" className="hb-play" aria-label={fstate?.playing ? 'Pause' : 'Play'} disabled={!canControl} onClick={() => filmRef.current?.toggle()}>{fstate?.playing ? <I.pause /> : <I.play />}</button>
            <button type="button" className="hb-btn" aria-label="Next scene" disabled={!canControl} onClick={() => filmRef.current?.next()}><I.next /></button>
            {!canControl && <span className="hb-note">The host controls playback</span>}
          </div>
          <div className="hb-react">{REACTIONS.map((e) => <button key={e} type="button" onClick={() => react(e)} aria-label={`React ${e}`}>{e}</button>)}</div>
          <div className="hb-r">
            <button type="button" className={`hb-tog ${pr.captions ? 'on' : ''}`} onClick={() => prefs.set({ captions: !pr.captions })} aria-pressed={pr.captions}>CC</button>
            <button type="button" className={`hb-tog ${pr.voice !== false ? 'on' : ''}`} onClick={() => prefs.set({ voice: !(pr.voice !== false) })} aria-pressed={pr.voice !== false}>Voice</button>
            <button type="button" className={`hb-tog ${music ? 'on' : ''}`} onClick={() => setMusic((v) => !v)} aria-pressed={music}>Music</button>
            <button type="button" className={`hb-tog hide-xs ${pr.silent ? 'on' : ''}`} onClick={() => prefs.set({ silent: !pr.silent })} aria-pressed={!!pr.silent} title="Silent film mode (S)">Silent</button>
            <button type="button" className="hb-btn" aria-label="Control room: phone remote and new senses" onClick={() => ui.open('control')}><I.phone /></button>
            <button type="button" className="hb-btn" aria-label="Full screen" onClick={fullscreen}><I.expand /></button>
          </div>
        </div>
      </div>
      <Floaters list={floaters} />
    </div>
  );
}

function Floaters({ list }) {
  return <div className="floaters" aria-hidden="true">{list.map((f) => <span key={f.k} style={{ left: `${f.x}%`, '--fc': f.color }}>{f.e}</span>)}</div>;
}

/** Every ticket ever booked, pinned like stubs on a corkboard, newest on top. */
function StubWall({ aud, me, onRemove }) {
  const list = aud.all.slice(0, 120);
  if (!list.length) return null;
  const mineShown = me && list.some((r) => r.booking === me);
  return (
    <section className="stubwall" aria-label="Everyone who has watched">
      <div className="sw-h"><b>The audience</b><span>{aud.all.length} {aud.all.length === 1 ? 'ticket' : 'tickets'} so far</span>{mineShown && onRemove && <button type="button" onClick={onRemove}>Take my name off</button>}</div>
      <div className="sw-board">
        {list.map((r, i) => {
          const tilt = ((r.booking.charCodeAt(1) || 0) % 9) - 4;
          return (
            <div key={r.booking} className={`stub ${r.booking === me ? 'me' : ''}`} style={{ '--t': `${tilt}deg`, '--d': `${Math.min(i, 30) * 25}ms` }}>
              <b>{r.name}</b><span>{r.seat || 'Free seat'}</span><em>{new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</em>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function EndScreen({ c, ticket, onAgain, code, copyLink, onRename, onWall, filmTitle, onLobby, next, onNext }) {
  const aud = useAudience();
  const [stars, setStars] = useState(() => { try { return Number(localStorage.getItem('takes.cinema.stars')) || 0; } catch { return 0; } });
  const fx = c._facts; const p = c.profile;
  const rate = (n) => { setStars(n); sfx.chime(); visits.award('critic'); try { localStorage.setItem('takes.cinema.stars', String(n)); } catch { /* ignore */ } };
  return (
    <div className="cinema cin-end">
      <motion.div className="end-in" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }}>
        <p className="bo-k">Lights up</p>
        <h1>Thank you for watching{ticket?.name && !ticket.guest ? `, ${ticket.name.split(' ')[0]}` : ''}.</h1>
        <p className="end-sub">If this felt like a story worth continuing, {fx.firstName} would love to hear from you.</p>
        {next?.film && <button type="button" className="end-next" onClick={() => onNext(next.id)} style={{ '--pa': next.film.poster.accent, '--pb': next.film.poster.bg }}><span>Up next</span><b>{next.line}</b><em>{next.film.genre} · Book a seat</em></button>}
        <div className="stars" role="radiogroup" aria-label="Rate the film">
          {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={stars === n} className={n <= stars ? 'on' : ''} onClick={() => rate(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`}>★</button>)}
          <span>{stars ? ['', 'Honest.', 'Fair.', 'Kind.', 'Very kind.', 'Standing ovation.'][stars] : 'Rate the film'}</span>
        </div>
        <div className="end-acts">
          <a className="bo-cta" href={reach(c, 'I watched the film')} target={reachTarget(c)} rel="noopener noreferrer">Write to {fx.firstName}</a>
          <a className="bo-ghost" href={bookingHref(c, 'A screening')} target={c.settings?.calUrl ? '_blank' : undefined} rel="noopener noreferrer">Book a screening</a>
          <button type="button" className="bo-ghost" onClick={() => ui.open('capsule')}>Leave a note in the time capsule</button>
          <Link className="bo-ghost" to="/read">Read the screenplay</Link>
          <Link className="bo-ghost" to="/">Back to the edits</Link>
          <button type="button" className="bo-ghost" onClick={onAgain}>Watch again</button>
          {onLobby && <button type="button" className="bo-ghost" onClick={onLobby}>Pick another film</button>}
          {code && <button type="button" className="bo-ghost" onClick={copyLink}>Invite someone else</button>}
        </div>
        {ticket && <div className="end-ticket"><Ticket t={ticket} c={c} onRename={onRename} film={filmTitle} /><button type="button" className="bo-ghost" onClick={() => downloadTicket(ticket, c)}>Keep the ticket</button></div>}
        <StubWall aud={aud} me={ticket?.id} onRemove={ticket ? () => onWall(false) : null} />
      </motion.div>
    </div>
  );
}
