import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useContent } from '../../lib/content';
import { sortJobs } from '../../lib/tokens';
import { buildScenes, sentences, visibleSequences } from '../../lib/sequence';
import { projectScript } from '../../lib/narrate';
import { useLiveStats, fmt } from '../../lib/stats';
import { sfx } from '../../lib/sound';
import { usePrefs, toggleSound } from '../../lib/prefs';
import { I } from '../ui/Icons';
import { GoldenReel } from '../extras/bits';
import { visits } from '../../lib/visits';
import { FormatStrip } from './Formats';
import { reach, reachLabel, reachTarget, hasEmail } from '../../lib/guest';

const up = (s = '') => s.toUpperCase();
const host = (u) => { try { return new URL(u).hostname.replace('www.', ''); } catch { return u; } };
const vis = (a = []) => a.filter((x) => x && x.visible !== false);

/** Turns the content into screenplay blocks. Every number and word comes from the CMS. */
function buildScript(c, stats, director) {
  const first = up(c._facts?.firstName || (c.profile?.name || '').split(' ')[0] || 'Narrator');
  const at = (pred) => { const s = director.find(pred); return s ? +(s.start + 0.01).toFixed(2) : null; };
  const out = [];
  let n = 0;
  const scene = (heading, t, extra = {}) => { n += 1; out.push({ k: 'scene', n, heading, t, ...extra }); };
  const trans = ['CUT TO:', 'MATCH CUT TO:', 'CUT TO:', 'DISSOLVE TO:', 'CUT TO:', 'SMASH CUT TO:', 'CUT TO:', 'HARD CUT TO:'];

  out.push({ k: 'trans', text: 'FADE IN:', left: true });
  vis(c.chapters).forEach((ch, i) => {
    scene(ch.slug || `INT. SOMEWHERE - ${ch.when} - DAY`, at((s) => s.type === 'chapter' && s.data.id === ch.id), { note: ch.margin, art: ch.art });
    if (ch.action) out.push({ k: 'action', text: ch.action });
    const lines = sentences(ch.text);
    const half = Math.ceil(lines.length / 2);
    out.push({ k: 'char', text: `${first} (V.O.)` });
    out.push({ k: 'dia', text: lines.slice(0, half).join(' ') });
    if (lines.length > 3) { out.push({ k: 'paren', text: '(beat)' }); out.push({ k: 'dia', text: lines.slice(half).join(' ') }); }
    out.push({ k: 'trans', text: trans[i % trans.length] });
  });

  const pj = vis(c.projects);
  if (pj.length) {
    scene('MONTAGE - THINGS HE BUILT', at((s) => s.type === 'project'), { note: 'Every one of these shipped. Some even still work.' });
    pj.forEach((p) => {
      out.push({ k: 'insert', title: `INSERT - SCREEN: ${up(p.liveUrl ? host(p.liveUrl) : p.title)}`, text: p.summary, vo: projectScript(p), who: `${first} (V.O.)`, project: p, t: at((s) => s.type === 'project' && s.data.id === p.id) });
    });
    out.push({ k: 'action', text: 'END MONTAGE.' });
    out.push({ k: 'trans', text: 'CUT TO:' });
  }

  sortJobs(vis(c.experience)).reverse().forEach((j) => {
    scene(`INT. ${up(j.company)}, ${up(j.location || 'BENGALURU')} - ${up(j.start)} - DAY`, at((s) => s.type === 'job' && s.data.id === j.id));
    out.push({ k: 'super', text: `SUPER: ${j.role}, ${j.start} to ${j.end || 'present'}` });
    out.push({ k: 'action', text: j.summary });
    (j.points || []).forEach((pt) => out.push({ k: 'action', text: pt, bullet: true }));
  });

  const ed = vis(c.education);
  if (ed.length) {
    scene('INT. AN EXAM HALL, FOUR DIFFERENT YEARS - DAY', at((s) => s.type === 'education'));
    ed.forEach((e) => out.push({ k: 'super', text: `SUPER: ${e.degree}, ${e.school}. ${e.score} ${e.scoreLabel}. ${e.years}.` }));
  }

  const sk = vis(c.skills);
  if (sk.length) {
    scene('INSERT - A KEYBOARD, KEYS WORN SMOOTH', at((s) => s.type === 'toolkit'));
    sk.forEach((g) => out.push({ k: 'action', text: `${g.group}: ${g.items.join(', ')}.`, bullet: true }));
  }

  const ch = vis(c.channels);
  if (ch.length) {
    scene('EXT. THE INTERNET - CONTINUOUS', at((s) => s.type === 'stats'), { note: stats.anyLive ? 'These numbers are live. They will be bigger by the time you read this.' : 'Numbers as of the last edit.' });
    out.push({ k: 'action', text: `A counter ticks past ${fmt(stats.totalViews)} views. The audience: ${fmt(stats.audience)} people and counting.` });
    ch.forEach((x) => out.push({ k: 'action', text: `${x.handle.startsWith('@') || x.handle.startsWith('in/') ? x.handle : '@' + x.handle} on ${x.platform === 'x' ? 'X' : x.platform[0].toUpperCase() + x.platform.slice(1)}. ${x.description}`, bullet: true, href: x.url }));
  }

  const ps = vis(c.passions);
  if (ps.length) {
    scene(`INT. ${first}'S ROOM - 3:00 AM`, at((s) => s.type === 'passion'));
    ps.forEach((p) => out.push({ k: 'action', text: `${p.title}. ${p.description}`, bullet: true }));
  }

  const nt = vis(c.notes);
  if (nt.length) {
    scene('OUTTAKES', at((s) => s.type === 'note'), { note: 'Kept in for honesty.' });
    nt.forEach((x, i) => out.push({ k: 'action', text: `TAKE ${i + 1}. ${x.title} ${x.body}`, bullet: true }));
  }

  out.push({ k: 'trans', text: 'FADE OUT.' });
  return out;
}

function Still({ p }) {
  return (
    <figure className="still">
      <svg className="still-clip" viewBox="0 0 40 90" aria-hidden="true"><path d="M14 84 V20 a9 9 0 0 1 18 0 v52 a5 5 0 0 1 -10 0 V26" fill="none" stroke="#8e8b82" strokeWidth="3.4" strokeLinecap="round" /></svg>
      {p.image ? <img src={p.image} alt={`${p.title} screenshot`} loading="lazy" /> : <div className="still-blank">{p.title}</div>}
      <figcaption>{p.title}, {p.year}</figcaption>
    </figure>
  );
}

export default function ReadMode() {
  const { content: c } = useContent();
  const stats = useLiveStats(c.stats);
  const pr = usePrefs();
  const nav = useNavigate();
  const p = c.profile;
  const cp = c.copy || {};
  const director = useMemo(() => {
    const seqs = visibleSequences(c);
    return buildScenes(c, seqs.find((s) => s.id === 'director') || seqs[seqs.length - 1]);
  }, [c]);
  const dirId = (visibleSequences(c).find((s) => s.id === 'director') || visibleSequences(c).slice(-1)[0])?.id;
  const blocks = useMemo(() => buildScript(c, stats, director), [c, stats, director]);
  const totalScenes = blocks.filter((b) => b.k === 'scene').length;
  const [page, setPage] = useState({ page: 1, of: 1, scene: 0 });
  const root = useRef(null);
  const lastScene = useRef(0);

  useEffect(() => { document.body.classList.add('reading'); return () => document.body.classList.remove('reading'); }, []);
  useEffect(() => { visits.seen('format', 'screenplay', 'screenplay'); if (visits.count('format:') >= 3) visits.award('bookworm'); }, []);

  // Page counter and the soft typewriter return when a new scene comes into view.
  useEffect(() => {
    const el = root.current;
    const onScroll = () => {
      const pageH = 1056;
      const of = Math.max(1, Math.ceil(el.scrollHeight / pageH));
      const pg = Math.min(of, Math.floor((el.scrollTop + el.clientHeight * 0.4) / pageH) + 1);
      let sc = 0;
      el.querySelectorAll('[data-scene]').forEach((h) => { if (h.getBoundingClientRect().top < el.clientHeight * 0.45) sc = +h.dataset.scene; });
      if (sc !== lastScene.current) { if (sc > lastScene.current) sfx.key(); lastScene.current = sc; }
      setPage((o) => (o.page === pg && o.of === of && o.scene === sc ? o : { page: pg, of, scene: sc }));
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [blocks]);

  // Reveal each block once as it enters.
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: root.current, rootMargin: '0px 0px -8% 0px' });
    root.current.querySelectorAll('.rv').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [blocks]);

  const playAt = (t) => { sfx.open(); nav(`/edit/${dirId}${t != null ? `?t=${t}` : ''}`); };
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="read" ref={root} data-scroll>
      <header className="rd-bar">
        <button className="rd-back" onClick={() => { sfx.close(); if (window.history.length > 1) nav(-1); else nav('/'); }}><I.back /><span>Back to the edit</span></button>
        <div className="rd-mid"><b>{cp.scriptTitle || 'Takes'}</b><span>the screenplay</span></div>
        <div className="rd-right">
          <span className="rd-page num"><span className="rp-long">Page {page.page} of {page.of}{page.scene ? ` · Scene ${page.scene} of ${totalScenes}` : ''}</span><span className="rp-short">p. {page.page}/{page.of}</span></span>
          <button className="icon-btn" aria-label={pr.sound ? 'Mute sounds' : 'Turn sounds on'} onClick={toggleSound}>{pr.sound ? <I.soundOn /> : <I.soundOff />}</button>
          <button className="btn" onClick={() => { sfx.tap(); window.print(); }}>Print the script</button>
        </div>
      </header>
      <FormatStrip current="screenplay" />

      <div className="rd-desk">
        {/* Title page */}
        <section className="page title-page" aria-label="Title page">
          <span className="brad b1" aria-hidden="true" /><span className="brad b2" aria-hidden="true" />
          <svg className="ring" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="78" fill="none" stroke="#b07048" strokeWidth="9" opacity=".16" /><circle cx="100" cy="100" r="70" fill="none" stroke="#b07048" strokeWidth="3" opacity=".1" /></svg>
          {c._facts?.age && <div className="stamp" aria-hidden="true">Draft {c._facts.age}</div>}
          <div className="tp-center">
            <h1 className="tp-title">{cp.scriptTitle || 'Takes'}</h1>
            <p className="tp-by">{cp.scriptBy}</p>
            <p className="tp-name">{p.name}</p>
            <p className="tp-based">{cp.scriptBased}</p>
            {p.hindiLine && <p className="tp-hindi" lang="hi">“{p.hindiLine}”</p>}
          </div>
          <div className="tp-foot">
            <div><span>{p.name}</span><a href={reach(c)} target={reachTarget(c)} rel="noopener noreferrer">{reachLabel(c)}</a><span>{p.location}</span></div>
            <div className="r"><span>Revised {today}</span><span>{p.status}</span></div>
          </div>
        </section>

        {/* The script */}
        <article className="page script">
          {blocks.map((b, i) => {
            switch (b.k) {
              case 'scene':
                return (
                  <div key={i} className="sh rv" data-scene={b.n}>
                    <span className="sn l num">{b.n}</span>
                    <h2>{b.heading}</h2>
                    <span className="sn r num">{b.n}</span>
                    {b.t != null && <button className="play-scene" onClick={() => playAt(b.t)}><I.play />Play this scene</button>}
                    {b.note && <aside className={`dnote ${b.n % 2 ? 'left' : 'right'}`}><svg viewBox="0 0 80 40" aria-hidden="true"><path d={b.n % 2 ? 'M4 30 C 26 34, 50 26, 74 10 M64 8 L74 10 L70 20' : 'M76 30 C 54 34, 30 26, 6 10 M16 8 L6 10 L10 20'} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>{b.note}</aside>}
                  </div>
                );
              case 'action': return <p key={i} className={`act rv ${b.bullet ? 'bul' : ''}`}>{b.href ? <a href={b.href} target="_blank" rel="noopener noreferrer">{b.text}</a> : b.text}</p>;
              case 'char': return <p key={i} className="char rv">{b.text}</p>;
              case 'paren': return <p key={i} className="paren rv">{b.text}</p>;
              case 'dia': return <p key={i} className="dia rv">{b.text}</p>;
              case 'super': return <p key={i} className="super rv">{b.text}</p>;
              case 'trans': return <p key={i} className={`trans rv ${b.left ? 'left' : ''}`}>{b.text}</p>;
              case 'insert':
                return (
                  <div key={i} className="insert rv">
                    <p className="ins-h">{b.title}</p>
                    <p className="act">{b.text}</p>
                    {b.vo && <><p className="char">{b.who}</p><p className="dia">{b.vo}</p></>}
                    <p className="act links">
                      {b.project.liveUrl && <a href={b.project.liveUrl} target="_blank" rel="noopener noreferrer">(visit the set)</a>}
                      {b.project.codeUrl && <a href={b.project.codeUrl} target="_blank" rel="noopener noreferrer">(read the source)</a>}
                      {b.t != null && <button className="play-inline" onClick={() => playAt(b.t)}>(play the clip)</button>}
                    </p>
                    <Still p={b.project} />
                  </div>
                );
              default: return null;
            }
          })}

          <div className="the-end rv">
            <p className="end-1">{cp.scriptEnd}</p>
            <p className="end-2">{cp.scriptEnd2}<GoldenReel n={2} className="gr-script" label="A golden reel after THE END" /></p>
          </div>
        </article>

        <section className="sequel rv" aria-label="Contact">
          <p className="sq-k">{cp.sequelLabel}</p>
          <a className="sq-mail" href={reach(c, 'The next scene')} target={reachTarget(c)} rel="noopener noreferrer" onClick={() => sfx.tap()}>{reachLabel(c)}</a>
          <div className="sq-links">
            <a className="btn primary" href={p.resumeUrl} target="_blank" rel="noopener noreferrer">Résumé<I.arrowUpRight /></a>
            {(p.socials || []).map((s) => <a key={s.label} className="btn" href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>)}
            <Link className="btn ghost" to="/" onClick={() => sfx.open()}>Watch it as an edit instead</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
