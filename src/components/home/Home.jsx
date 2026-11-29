import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Window from '../ui/Window';
import { I, Wordmark } from '../ui/Icons';
import Artboard from '../editor/Artboard';
import { Scene } from '../scenes/Scenes';
import { StaticP } from '../../lib/clock';
import { useContent } from '../../lib/content';
import { buildScenes, visibleSequences, humanDur, TONES } from '../../lib/sequence';
import { useLiveStats, fmt } from '../../lib/stats';
import { usePrefs, toggleSound } from '../../lib/prefs';
import { sfx } from '../../lib/sound';
import { rich } from '../../lib/tokens';
import { buildFilm, runtimeLabel } from '../cinema/film';
import { AnimatePresence } from 'framer-motion';
import { ss } from '../../lib/content';
import { visits } from '../../lib/visits';
import { ui } from '../../lib/bus';
import { getFor, setFor } from '../../lib/guest';
import { ago } from '../../lib/stats';
import { GoldenReel, useOnSet } from '../extras/bits';
import PreviouslyOn from '../extras/PreviouslyOn';

const EXTRAS = [
  ['cut', 'Cut it for a job', 'Paste a job description. Get a 60-second edit that fits it.', '/cut', 'new'],
  ['trailer', 'The trailer', 'The whole film, cut down to under a minute.', '/cinema?trailer=1'],
  ['multiverse', 'Multiverse', 'Turn the dial. See what changes if one thing went differently.', '/multiverse'],
  ['lab', 'Editing lab', 'One face, three cuts. Find out what the Kuleshov effect does to you.', '/lab'],
  ['control', 'Control room', 'Pair your phone as a remote. Or clap, talk, or wave to cut.', null],
  ['card', 'Business card', 'Flip it, scan it, save the contact.', '/card'],
];


function useHomeClock(tz = 'Asia/Kolkata') {
  const get = () => { try { return new Date(new Date().toLocaleString('en-US', { timeZone: tz || 'Asia/Kolkata' })); } catch { return new Date(); } };
  const [d, setD] = useState(get);
  useEffect(() => { setD(get()); const id = setInterval(() => setD(get()), 30_000); return () => clearInterval(id); }, [tz]); // eslint-disable-line react-hooks/exhaustive-deps
  const h = d.getHours();
  const part = h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Up late';
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  return { part, time };
}

function EditCard({ seq, content, stats, onOpen, big, index, fresh }) {
  const scenes = useMemo(() => buildScenes(content, seq), [content, seq]);
  const T = scenes.length ? scenes[scenes.length - 1].end : 0;
  const [h, setH] = useState(null);
  if (!scenes.length) return null;
  const cover = scenes[Math.min(scenes.length - 1, seq.cover ?? 1)];
  const t = h == null ? cover.start + cover.dur * 0.72 : h * T;
  let i = 0; while (i < scenes.length - 1 && scenes[i + 1].start <= t) i++;
  const s = scenes[i];
  const p = Math.max(0, Math.min(1, (t - s.start) / s.dur));
  const tone = TONES[seq.tone] || TONES.clay;
  const isNew = fresh?.size && scenes.some((x) => fresh.has(`${x.type}:${x.data?.id}`));
  return (
    <motion.div
      role="button"
      tabIndex={0}
      className={`card ${big ? 'big' : ''}`}
      onClick={() => onOpen(seq)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(seq); } }}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.55, delay: 0.04 * index }}
      aria-label={`Open ${seq.name}, ${humanDur(T)}`}
    >
      <div className="card-thumb"
        onPointerMove={(e) => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); setH(Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width))); }}
        onPointerLeave={() => setH(null)}>
        <StaticP.Provider value={p}>
          <Artboard format="16:9" p={p} round={10}>
            <Scene scene={s} format="16:9" stats={stats} thumb />
          </Artboard>
        </StaticP.Provider>
        {h != null && <div className="skim" style={{ left: `${h * 100}%` }}><span className="num">{s.label}</span></div>}
        <span className="card-dur num">{humanDur(T)}</span>
        {isNew && <span className="card-new">New since your last visit</span>}
      </div>
      <div className="card-meta">
        <i style={{ background: tone }} />
        <div><b>{seq.name}</b><span>{seq.logline}</span></div>
        <em className="num">{scenes.length} clips</em>
      </div>
    </motion.div>
  );
}

export default function Home() {
  const nav = useNavigate();
  const { content } = useContent();
  const stats = useLiveStats(content.stats);
  const pr = usePrefs();
  const [q, setQ] = useState('');
  const [view, setView] = useState('edits');
  const { part, time } = useHomeClock(content.settings?.timezone);
  const p = content.profile;
  const cp = content.copy || {};
  const onSet = useOnSet(content);
  const [forCo, setForCo] = useState(getFor);
  // What is new since the last visit, and the "Previously on" recap for returning visitors.
  const fresh = useMemo(() => new Set(visits.know([...content.chapters.map((x) => `chapter:${x.id}`), ...content.projects.map((x) => `project:${x.id}`)])), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [recap, setRecap] = useState(false);
  useEffect(() => {
    const st = visits.get();
    if (!visits.returning() || ss.get('takes.prevon') || !((st.recentPrev || []).length || fresh.size)) return undefined;
    const id = setInterval(() => { if (ss.get('takes.booted') === '1') { clearInterval(id); ss.set('takes.prevon', '1'); setRecap(true); } }, 300);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const edits = visibleSequences(content);
  const def = content.settings.defaultSequence;
  const ordered = [...edits].sort((a, b) => (a.id === def ? -1 : b.id === def ? 1 : 0));
  const shown = ordered.filter((e) => !q || `${e.name} ${e.logline}`.toLowerCase().includes(q.toLowerCase()));
  const footage = content.videos.filter((v) => v.visible !== false);
  const runtime = useMemo(() => runtimeLabel(buildFilm(content).runtime), [content]);

  const open = (seq, t) => { sfx.open(); nav(`/edit/${seq.id}${t ? `?t=${t}` : ''}`); };
  const newProject = () => {
    const seq = edits.find((e) => e.id === def) || edits[0];
    const sc = buildScenes(content, seq);
    const c = sc.find((x) => x.type === 'contact');
    open(seq, c ? (c.start + 0.01).toFixed(2) : undefined);
  };
  const bloopers = edits.find((e) => e.id === 'bloopers');
  const media = edits.find((e) => e.id === 'media');

  const toolbar = (
    <>
      <a className="tb-brand" href="/" onClick={(e) => { e.preventDefault(); setView('edits'); setQ(''); }} aria-label={`${content.settings.appName || 'Takes'} home`}><Wordmark name={content.settings.appName || 'Takes'} by={p.shortName || p.name} /></a>
      <label className="tb-search hide-phone"><I.search /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search edits" aria-label="Search edits" /><button type="button" className="kbd-hint" onClick={() => ui.open('palette')} aria-label="Open the command palette">⌘K</button></label>
      <div className="tb-right">
        <button className="icon-btn" aria-label={pr.sound ? 'Mute sounds' : 'Turn sounds on'} onClick={toggleSound}>{pr.sound ? <I.soundOn /> : <I.soundOff />}</button>
        <button className="icon-btn show-phone-inline" aria-label="Open the command palette" onClick={() => ui.open('palette')}><I.cmd /></button>
        <button className="icon-btn hide-phone" aria-label="Control room: phone remote and new senses" onClick={() => { sfx.tap(); ui.open('control'); }}><I.phone /></button>
        <button className="btn ghost" onClick={() => { sfx.tap(); nav('/cinema'); }}><I.film /><span className="hide-xs">Cinema</span></button>
        <button className="btn ghost hide-phone" onClick={() => { sfx.tap(); nav('/read'); }}><I.book /><span className="hide-xs">Read the script</span></button>
        <button className="btn primary" onClick={() => { sfx.tap(); newProject(); }}><I.plus /><span className="hide-xs">{cp.newProjectTitle}</span></button>
      </div>
    </>
  );

  const side = [
    ['edits', 'All edits', I.edits, edits.length, () => setView('edits')],
    ['footage', 'Raw footage', I.film, footage.length, () => setView('footage')],
    ['numbers', 'Live numbers', I.chart, stats.anyLive ? 'live' : '', () => media && open(media)],
    ['cinema', 'Cinema', I.film, 'new', () => nav('/cinema')],
    ['script', 'Read it as…', I.book, '', () => nav('/read')],
    ['trash', 'Trash', I.trash, content.notes.filter((n) => n.visible !== false).length, () => bloopers && open(bloopers)],
  ];
  const side2 = [
    ['cut', 'Cut for a job', I.edits, 'new', () => nav('/cut')],
    ['making', 'The Making Of', I.layers, '', () => nav('/edit/making')],
    ['multiverse', 'Multiverse', I.spark, '', () => nav('/multiverse')],
    ['lab', 'Editing lab', I.eye, '', () => nav('/lab')],
    ['press', 'Press kit', I.quote, '', () => nav('/press')],
    ['billdost', 'Try BillDost', I.play, 'new', () => nav('/try/billdost')],
    ['awards', 'Awards', I.trophy, Object.keys(visits.get().awards).length || '', () => ui.open('awards')],
  ];

  return (
    <Window className="home" toolbar={toolbar} label={`${content.settings.appName || 'Takes'}, all edits`}>
      <div className="home-grid">
        <aside className="side" aria-label="Library">
          <div className="side-h">Library</div>
          {side.map(([k, label, Icon, count, fn]) => (
            <button key={k} className={`side-row ${view === k ? 'on' : ''}`} onClick={() => { sfx.soft(); fn(); }}>
              <Icon /><span>{label}</span>{count !== '' && <em className={count === 'live' ? 'live-pill' : count === 'new' ? 'new-pill' : 'num'}>{count === 'live' ? 'Live' : count === 'new' ? 'New' : count}</em>}
            </button>
          ))}
          <div className="side-h">Extras</div>
          {side2.map(([k, label, Icon, count, fn]) => (
            <button key={k} className="side-row" onClick={() => { sfx.soft(); fn(); }}>
              <Icon /><span>{label}</span>{count !== '' && <em className={count === 'new' ? 'new-pill' : 'num'}>{count === 'new' ? 'New' : count}</em>}
            </button>
          ))}
          <div className="side-h">At a glance</div>
          <div className="glance">
            <div><b className="num">{fmt(stats.totalViews, true)}</b><span>views</span></div>
            <div><b className="num">{fmt(stats.audience, true)}</b><span>audience</span></div>
            <div><b className="num">{content.projects.filter((x) => x.visible !== false).length}</b><span>projects</span></div>
          </div>
          <div className="side-foot">
            <div className="me">
              <div className="me-av">{p.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</div>
              <div><b>{p.name}</b><span><i />{p.status}</span></div>
            </div>
            <a className="btn" href={p.resumeUrl} target="_blank" rel="noopener noreferrer" onClick={() => sfx.tap()}>Résumé<I.arrowUpRight /></a>
          </div>
        </aside>

        <main className="home-main" data-scroll>
          <header className="home-head">
            <p className="home-hello">{part} from {p.location?.split(',')[0] || 'home'} · {time}<GoldenReel n={1} className="gr-home" label="Something shiny next to the clock" /></p>
            {forCo && (
              <p className="for-banner"><span>This copy of the edit was prepared for <b>{forCo}</b>.</span>
                <button type="button" onClick={() => nav(`/cut?for=${encodeURIComponent(forCo)}`)}>Cut it to your job description</button>
                <button type="button" className="x" aria-label="Remove the dedication" onClick={() => { setFor(''); setForCo(''); }}>×</button></p>
            )}
            {(onSet.text || onSet.push) && (
              <p className="on-set"><span className="rec"><i />On set</span>
                {onSet.text && <span>{onSet.text}</span>}
                {onSet.push && <a href={`https://github.com/${onSet.push.repo}`} target="_blank" rel="noopener noreferrer">{onSet.text ? '· ' : ''}Last push to {onSet.push.repo.split('/')[1]} {ago(onSet.push.at)}</a>}
              </p>
            )}
            <h1>{rich(cp.homeHeadline)}</h1>
            <p className="home-sub">{cp.homeSub}</p>
            <label className="tb-search show-phone"><I.search /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search edits" aria-label="Search edits" /></label>
          </header>

          {view === 'edits' && !q && (
            <motion.button type="button" className="promo" onClick={() => { sfx.open(); nav('/cinema'); }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.6 }}>
              <span className="promo-poster" aria-hidden="true"><b>{content.settings.appName || 'Takes'}</b><i /></span>
              <span className="promo-txt">
                <em>Now showing at {content.cinema?.theatre || 'Takes Talkies'}</em>
                <b>The whole story, as an animated short film.</b>
                <span>{runtime}. Book a seat, sit through the certificate, pick what plays after the interval, stay for the post-credits scene. Watch alone or with friends.</span>
              </span>
              <span className="promo-cta">Book a free ticket</span>
            </motion.button>
          )}
          {view === 'edits' && (
            <div className="cards">
              {shown.map((seq, i) => <EditCard key={seq.id} seq={seq} content={content} stats={stats} onOpen={open} big={i === 0 && !q} index={i} fresh={fresh} />)}
              {!q && (
                <motion.button className="card new" onClick={() => { sfx.tap(); newProject(); }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
                  <div className="new-in"><span className="new-plus"><I.plus /></span><b>{cp.newProjectTitle}</b><span>{cp.newProjectSub}</span></div>
                </motion.button>
              )}
              {!shown.length && <p className="home-empty">No edit matches “{q}”.</p>}
            </div>
          )}
          {view === 'edits' && !q && (
            <section className="xtiles" aria-label="Extras">
              <h2>More ways in</h2>
              <div className="xt-grid">
                {EXTRAS.map(([k, title, line, to, tag], i) => (
                  <motion.button key={k} type="button" className={`xt xt-${k}`} onClick={() => { sfx.tap(); if (to) nav(to); else ui.open('control'); }}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.04, type: 'spring', bounce: 0, duration: 0.5 }}>
                    <span className="xt-art" aria-hidden="true" />
                    <b>{title}{tag && <em>New</em>}</b><span>{line}</span>
                  </motion.button>
                ))}
              </div>
            </section>
          )}

          {view === 'footage' && (
            <div className="footage">
              {footage.length ? footage.map((v) => (
                <button key={v.id} className="foot-card" onClick={() => { const off = edits.find((e) => e.id === 'offclock'); if (off) open(off); }}>
                  <span className="foot-ico"><I.play /></span><b>{v.title}</b><span>{v.caption}</span>
                </button>
              )) : (
                <div className="foot-empty">
                  <I.film />
                  <b>The footage bin is empty.</b>
                  <span>Add YouTube links or MP4 files in the admin under Footage. They appear here and inside the Off the Clock edit.</span>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
      <AnimatePresence>{recap && <PreviouslyOn key="po" c={content} fresh={[...fresh]} onDone={() => setRecap(false)} />}</AnimatePresence>
    </Window>
  );
}
