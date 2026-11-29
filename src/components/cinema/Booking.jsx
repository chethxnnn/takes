import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { sfx } from '../../lib/sound';
import { score } from '../../lib/score';
import { checkName } from '../../lib/clean';
import { useAudience } from '../../lib/audience';
import { I } from '../ui/Icons';
import { C, Hero } from './kit';
import { FilmPoster } from './Lobby';
import { filmById } from './genre/films';

/* ───────── The poster ───────── */
export function Poster({ c, runtime }) {
  const p = c.profile; const cin = c.cinema || {}; const app = c.settings.appName || 'Takes';
  return (
    <svg className="poster" viewBox="0 0 600 900" role="img" aria-label={`${app} film poster`}>
      <defs>
        <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2b880" /><stop offset=".55" stopColor="#cc785c" /><stop offset="1" stopColor="#2a1c22" /></linearGradient>
        <radialGradient id="ps" cx=".5" cy=".38" r=".5"><stop offset="0" stopColor="#fff2d8" stopOpacity=".9" /><stop offset="1" stopColor="#fff2d8" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="600" height="900" fill="url(#pg)" />
      <circle cx="300" cy="330" r="250" fill="url(#ps)" />
      {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M300 330 L${300 + Math.cos(i / 18 * Math.PI * 2) * 700} ${330 + Math.sin(i / 18 * Math.PI * 2) * 700}`} stroke="#fff4dd" strokeWidth="18" opacity=".06" />)}
      <g transform="translate(0 0)">
        {Array.from({ length: 7 }, (_, i) => <rect key={i} x={i * 90} y="560" width="70" height={140 + (i * 53) % 120} fill="#2a1c22" opacity=".55" />)}
      </g>
      <Hero age="adult" outfit="hoodie" pose="wave" x={290} y={700} s={1.02} mood="grin" />
      <g transform="translate(402 420) rotate(12)">
        <rect x="-44" y="0" width="88" height="62" rx="6" fill="#1f1e1c" stroke={C.ink} strokeWidth="3" />
        <g transform="rotate(-18 -44 0)"><rect x="-44" y="-18" width="88" height="18" rx="3" fill={C.paper} stroke={C.ink} strokeWidth="3" />{[0, 1, 2].map((i) => <path key={i} d={`M${-34 + i * 28} -16 l12 0 -9 14 -12 0z`} fill={C.ink} />)}</g>
      </g>
      <text x="300" y="120" textAnchor="middle" fontFamily="var(--mono)" fontSize="15" letterSpacing="6" fill="#2a1c22" opacity=".8">{(cin.theatre || 'TAKES TALKIES').toUpperCase()} PRESENTS</text>
      <text x="300" y="235" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontWeight="600" fontSize="150" letterSpacing="-6" fill={C.ink}>{app}</text>
      <text x="300" y="282" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize="23" fill="#2a1c22">{p.tagline}</text>
      <rect x="0" y="720" width="600" height="180" fill="#1a1114" />
      <text x="300" y="770" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="13" letterSpacing="3.5" fill="#e8dccb">A {(p.name || '').toUpperCase()} FILM</text>
      <text x="300" y="800" textAnchor="middle" fontFamily="var(--sans)" fontSize="11" letterSpacing="1.6" fill="#bfb2a1">WRITTEN, DIRECTED, EDITED AND STARRING {(p.name || '').toUpperCase()}</text>
      <text x="300" y="820" textAnchor="middle" fontFamily="var(--sans)" fontSize="11" letterSpacing="1.6" fill="#bfb2a1">MUSIC SYNTHESISED LIVE · {(cin.languages || '').toUpperCase()}</text>
      <rect x="236" y="842" width="52" height="28" rx="4" fill="none" stroke="#e8dccb" strokeWidth="1.5" /><text x="262" y="861" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="12" fill="#e8dccb">{(cin.rating || 'U/A').split(' ')[0]}</text>
      <text x="300" y="861" fontFamily="var(--mono)" fontSize="12" letterSpacing="2" fill="#e8dccb">{runtime}</text>
    </svg>
  );
}

/* ───────── Seats ───────── */
const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const seatLabel = (id) => id || '';

function SeatMap({ day, mine, onPick, friends, past = {} }) {
  const taken = useMemo(() => {
    const t = new Set();
    [...ROWS, 'R'].forEach((r) => { for (let n = 1; n <= 14; n++) if (hash(`${day}${r}${n}`) % 100 < 36) t.add(`${r}${n}`); });
    return t;
  }, [day]);
  const friendAt = Object.fromEntries((friends || []).filter((f) => f.seat).map((f) => [f.seat, f]));
  const seat = (id, wide) => {
    const fr = friendAt[id];
    const state = mine === id ? 'mine' : fr ? 'friend' : taken.has(id) ? 'taken' : 'free';
    const was = state === 'free' ? past[id] : null;
    return (
      <button key={id} type="button" className={`seat ${state} ${wide ? 'wide' : ''} ${was ? 'was' : ''}`} title={was ? `${was.name} sat here on ${new Date(was.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : undefined} disabled={state === 'taken' || state === 'friend'} style={fr ? { '--fc': fr.color } : undefined}
        aria-label={`Seat ${id}${state === 'taken' ? ', taken' : state === 'friend' ? `, ${fr.name || 'a friend'}` : ''}`} aria-pressed={mine === id}
        onClick={() => { sfx.soft(); onPick(mine === id ? null : id); }}>
        {fr ? (fr.name || '?')[0].toUpperCase() : was ? was.name[0].toUpperCase() : id.replace(/^[A-Z]/, '')}
      </button>
    );
  };
  return (
    <div className="seatmap">
      <div className="tier">Recliner · ₹0</div>
      <div className="srow"><span className="rl">R</span><div className="seats">{Array.from({ length: 8 }, (_, i) => seat(`R${i + 1}`, true))}</div><span className="rl">R</span></div>
      <div className="tier">Prime · ₹0</div>
      {ROWS.map((r, ri) => (
        <div key={r} className="srow-wrap">
        {ri === 4 && <div className="tier">Classic · ₹0</div>}
        <div className="srow">
          <span className="rl">{r}</span>
          <div className="seats">
            {Array.from({ length: 14 }, (_, i) => <span key={i} className={i === 3 || i === 11 ? 'gap' : undefined}>{seat(`${r}${i + 1}`)}</span>)}
          </div>
          <span className="rl">{r}</span>
        </div>
        </div>
      ))}
      <div className="screen"><i /><span>Screen this way</span></div>
      <div className="legend"><span><i className="seat free" />Available</span><span><i className="seat mine" />Your seat</span><span><i className="seat taken" />Taken</span>{friends?.length ? <span><i className="seat friend" style={{ '--fc': C.teal }} />Friends</span> : null}</div>
    </div>
  );
}

/* ───────── The ticket ───────── */
export function Ticket({ t, c, onRename, film }) {
  const bars = useMemo(() => Array.from({ length: 34 }, (_, i) => 1 + (hash(t.id + i) % 4)), [t.id]);
  const cin = c.cinema || {};
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState(t.name || '');
  const chk = checkName(draft);
  const save = () => { if (!chk.ok) return; sfx.chime(); onRename?.(chk.name); setEdit(false); };
  return (
    <div className={`ticket tk-g-${filmById(t.film)?.grade || 'original'}`}>
      <div className="tk-main">
        <div className="tk-top"><span>{cin.theatre || 'Takes Talkies'}</span><span>{cin.screen || 'Audi 1'}</span></div>
        <div className="tk-film">{film || t.filmTitle || c.settings.appName || 'Takes'}<em>{(t.rating || cin.rating || 'U/A').split(' ')[0]}</em></div>
        <div className="tk-grid">
          <div><label>Date</label><b>{t.date}</b></div>
          <div><label>Show</label><b>{t.time}</b></div>
          <div><label>Seat</label><b className="big">{t.seat || 'Free seating'}</b></div>
          <div className="tk-guest"><label>Guest</label>
            {edit ? (
              <span className="tk-edit">
                <input autoFocus value={draft} maxLength={24} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEdit(false); }} aria-label="Name on the ticket" aria-invalid={!chk.ok} />
                <button type="button" onClick={save} disabled={!chk.ok} aria-label="Save name"><I.check /></button>
                {!chk.ok && <em>{chk.reason}</em>}
              </span>
            ) : (
              <b>{t.name || 'Guest'}{onRename && <button type="button" className="tk-pen" onClick={() => { setDraft(t.name || ''); setEdit(true); }} aria-label="Edit the name on the ticket"><I.edit /></button>}</b>
            )}
          </div>
        </div>
        <div className="tk-foot">Booking {t.id} · ₹0, on the house</div>
      </div>
      <div className="tk-stub">
        <div className="tk-admit">Admit one</div>
        <div className="tk-bars">{bars.map((w, i) => <i key={i} style={{ width: w }} />)}</div>
        <div className="tk-id">{t.id}</div>
      </div>
    </div>
  );
}

/** Draw the ticket onto a canvas, so the visitor can keep it. */
export async function downloadTicket(t, c) {
  try { await document.fonts?.ready; } catch { /* ignore */ }
  const cin = c.cinema || {};
  const W = 1200; const H = 480; const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.fillStyle = '#16131a'; g.fillRect(0, 0, W, H);
  rr(40, 40, 1120, 400, 24); g.fillStyle = '#f4ecd8'; g.fill();
  g.fillStyle = '#cc785c'; g.fillRect(40, 40, 14, 400);
  g.setLineDash([10, 10]); g.strokeStyle = '#b9a98f'; g.lineWidth = 3; g.beginPath(); g.moveTo(880, 60); g.lineTo(880, 420); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#16131a'; [[880, 40], [880, 440]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = '#6b5640'; g.font = '600 20px "JetBrains Mono Variable", monospace'; g.fillText((cin.theatre || 'Takes Talkies').toUpperCase(), 90, 100); g.fillText((cin.screen || 'Audi 1').toUpperCase(), 690, 100);
  g.fillStyle = '#141413'; g.font = 'italic 600 110px "Source Serif 4 Variable", Georgia, serif'; g.fillText(t.filmTitle || c.settings.appName || 'Takes', 86, 215);
  const fields = [['DATE', t.date], ['SHOW', t.time], ['SEAT', t.seat || 'Free'], ['GUEST', t.name || 'Guest']];
  fields.forEach(([k, v], i) => { const x = 90 + i * 190; g.fillStyle = '#8b7760'; g.font = '600 16px "Inter Variable", sans-serif'; g.fillText(k, x, 290); g.fillStyle = '#141413'; g.font = `${i === 2 ? '700 44px' : '600 26px'} "Inter Variable", sans-serif`; g.fillText(String(v).slice(0, 14), x, i === 2 ? 340 : 330); });
  g.fillStyle = '#8b7760'; g.font = '16px "JetBrains Mono Variable", monospace'; g.fillText(`BOOKING ${t.id} · ₹0, ON THE HOUSE`, 90, 400);
  g.save(); g.translate(1020, 240); g.fillStyle = '#141413'; g.font = '700 22px "Inter Variable", sans-serif'; g.textAlign = 'center'; g.fillText('ADMIT ONE', 0, -120);
  let x = -90; for (let i = 0; i < 34; i++) { const w = 2 + (hash(t.id + i) % 4) * 2; if (x + w > 90) break; g.fillRect(x, -80, w, 150); x += w + 3; }
  g.font = '16px "JetBrains Mono Variable", monospace'; g.fillText(t.id, 0, 110); g.restore();
  const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = `${(c.settings.appName || 'takes').toLowerCase()}-ticket-${t.seat || t.id}.png`; a.click();
}

/* ───────── Box office ───────── */
export default function Booking({ c, runtime, ticket, onBook, onEnter, party, friends, onSeat, isHost, partyStage, onTrailer, themeName, filmTitle, genre }) {
  const aud = useAudience();
  const [theme, setTheme] = useState(false);
  const playTheme = () => { const n = themeName || ticket?.name || 'Takes'; const d = score.theme(n); setTheme(true); setTimeout(() => setTheme(false), d * 1000 + 300); };
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const shows = useMemo(() => {
    const out = []; const d = new Date(now); d.setSeconds(0, 0);
    out.push({ id: 'now', label: 'Now', sub: 'Starts when you sit' });
    let m = Math.ceil((d.getHours() * 60 + d.getMinutes() + 20) / 30) * 30;
    for (let i = 0; i < 3; i++, m += 150) { const h = Math.floor(m / 60) % 24; const mm = m % 60; out.push({ id: `${h}:${mm}`, label: new Date(2000, 0, 1, h, mm).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }), sub: 'Fast-forwarded to now' }); }
    return out;
  }, [day]); // eslint-disable-line react-hooks/exhaustive-deps
  const [show, setShow] = useState('now');
  const [seat, setSeat] = useState(null);
  const [name, setName] = useState(() => { try { return localStorage.getItem('takes.cinema.name') || ''; } catch { return ''; } });
  const [wall, setWall] = useState(true);
  const chk = checkName(name);
  const pick = (s) => { setSeat(s); onSeat?.(s); };
  const rename = (n) => { try { localStorage.setItem('takes.cinema.name', n); } catch { /* ignore */ } setName(n); onBook({ ...ticket, name: n, guest: false, wall: ticket?.guest ? true : ticket?.wall }); };
  const canBook = chk.ok || chk.rude;
  const book = () => {
    if (!canBook) return;
    sfx.chime();
    try { localStorage.setItem('takes.cinema.name', chk.rude ? '' : name.trim()); } catch { /* ignore */ }
    const sh = shows.find((x) => x.id === show);
    onBook({ id: `TK${(hash(`${day}${seat}${name}${Date.now()}`) % 0xffffff).toString(36).toUpperCase().padStart(5, '0')}`, seat, name: chk.rude ? 'A guest' : chk.name, guest: !!chk.rude, wall: chk.rude ? false : wall, date: now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), time: sh.id === 'now' ? now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : sh.label });
  };
  const cin = c.cinema || {};
  return (
    <div className="boxoffice">
      <section className="bo-film">
        {genre ? <FilmPoster f={genre} c={c} /> : <Poster c={c} runtime={runtime} />}
        <div className="bo-info">
          <p className="bo-k">Now showing at {cin.theatre || 'Takes Talkies'}</p>
          <h1>{genre ? genre.title : c.settings.appName || 'Takes'}</h1>
          <p className="bo-meta"><span className="rate">{genre ? genre.rating : cin.rating}</span><span>{runtime}</span><span>{genre ? genre.genre : cin.genres}</span></p>
          <p className="bo-lang">{genre ? 'English, with subtitles' : cin.languages}</p>
          <p className="bo-syn">{genre ? genre.logline : c.profile.lede}</p>
          {genre?.ratingNote && <p className="lf-note">{genre.ratingNote}</p>}
          {onTrailer && <button type="button" className="bo-trailer" onClick={onTrailer}><I.play />Watch the trailer<span>under a minute</span></button>}
        </div>
      </section>

      <section className="bo-book">
        <AnimatePresence mode="wait">
          {!ticket ? (
            <motion.div key="pick" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="bo-step"><b>1</b>Pick a show <span className="bo-date">{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>
              <div className="shows">{shows.map((s) => <button key={s.id} type="button" className={`show ${show === s.id ? 'on' : ''}`} onClick={() => { sfx.soft(); setShow(s.id); }}><b>{s.label}</b><span>{s.sub}</span></button>)}</div>
              <div className="bo-step"><b>2</b>Pick a seat {party && <span className="bo-date">Friends' seats show their initial</span>}</div>
              <SeatMap day={day} mine={seat} onPick={pick} friends={friends} past={aud.seats} />
              <div className="bo-step"><b>3</b>Name on the ticket <span className="bo-date">Optional. It stays in your browser, and it ends up in the credits.</span></div>
              <div className="bo-row">
                <input className={`bo-name ${chk.ok ? '' : 'bad'}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={24} aria-label="Name on the ticket" aria-invalid={!chk.ok} aria-describedby="bo-name-msg" />
                <button type="button" className="bo-cta" disabled={!seat || !canBook} onClick={book}>{seat ? `Book seat ${seat} · ₹0` : 'Pick a seat first'}</button>
              </div>
              {!chk.ok && <p className={`bo-err ${chk.rude ? 'soft' : ''}`} id="bo-name-msg" role="alert">{chk.reason}</p>}
              <label className="bo-wall"><input type="checkbox" checked={wall} onChange={(e) => setWall(e.target.checked)} /><span>Show my first name on the audience wall</span></label>
            </motion.div>
          ) : (
            <motion.div key="done" className="bo-done" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <p className="bo-k">Booking confirmed</p>
              <h2>Enjoy the show{ticket.name && !ticket.guest ? `, ${ticket.name.split(' ')[0]}` : ''}.</h2>
              <motion.div initial={{ rotate: -2, scale: 0.96 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', bounce: 0.4 }}><Ticket t={ticket} c={c} onRename={rename} film={filmTitle} /></motion.div>
              <div className="bo-row">
                <button type="button" className="bo-ghost" onClick={() => { sfx.tap(); downloadTicket(ticket, c); }}>Download ticket</button>
                <button type="button" className={`bo-ghost bo-theme ${theme ? 'on' : ''}`} onClick={playTheme} aria-label={`Play the theme song for ${ticket.name || 'your ticket'}`}><span className="bgm-eq" aria-hidden="true"><i /><i /><i /></span>{ticket.name && !ticket.guest ? `${ticket.name.split(' ')[0]}'s theme` : 'Your theme song'}</button>
                {(!party || isHost) && <button type="button" className="bo-cta" onClick={onEnter}>Enter the hall</button>}
                {party && !isHost && <span className="bo-wait">{partyStage === 'book' ? 'Waiting for the host to open the doors…' : 'The show has started.'}</span>}
                {party && !isHost && partyStage !== 'book' && <button type="button" className="bo-cta" onClick={onEnter}>Join the screening</button>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

