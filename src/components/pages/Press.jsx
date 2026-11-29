import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useContent } from '../../lib/content';
import { StaticP } from '../../lib/clock';
import { sentences } from '../../lib/sequence';
import { download } from '../../lib/exporters';
import { sfx } from '../../lib/sound';
import { buildFilm, runtimeLabel } from '../cinema/film';
import { CHAPTER_SETS } from '../cinema/scenes';
import { story, plain, quotable } from '../read/story';
import { I } from '../ui/Icons';
import { reach, reachLabel, reachTarget } from '../../lib/guest';

/** One frame of the film, frozen, scaled to its box. */
function Still({ s, p = 0.6 }) {
  const box = useRef(null); const [fs, setFs] = useState(0.3);
  useLayoutEffect(() => {
    const el = box.current; const fit = () => setFs(el.clientWidth / 1920);
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  const Set = CHAPTER_SETS[s.data.art];
  if (!Set) return null;
  return (
    <figure className="pr-still">
      <div className="still-box film-stage" ref={box} style={{ '--fs': fs }}>
        <StaticP.Provider value={p}><div className="film-frame" style={{ '--p': p }}><div className="film-scene"><Set s={s} /></div></div></StaticP.Provider>
      </div>
      <figcaption><b>{s.data.title}</b><span>{s.data.when}</span></figcaption>
    </figure>
  );
}

/**
 * The press kit, like a film's EPK: logline, synopsis, the fact sheet, stills from the
 * film and a junket where you pick the questions. Every answer is the narrator's own words.
 */
export default function Press() {
  const { content: c } = useContent();
  const nav = useNavigate();
  const film = useMemo(() => buildFilm(c), [c]);
  const s = story(c); const f = c._facts || {}; const cin = c.cinema || {};
  const ctx = { content: c, facts: f, guest: '' };
  const chapterScenes = [...film.act1, ...film.options.flatMap((o) => o.scenes)].filter((x) => x.kind === 'chapter');
  const stills = [0, 2, 5, 7].map((i) => chapterScenes[i]).filter(Boolean).map((x) => ({ ...x, ...ctx }));
  const places = [...new Set([...s.edu.map((e) => e.school), ...s.jobs.map((j) => j.company), f.city].filter(Boolean))];
  const facts = [
    ['Running time', runtimeLabel(film.runtime)], ['Certificate', cin.rating || 'U'], ['Genres', cin.genres], ['Languages', cin.languages],
    ['Chapters', `${s.chapters.length}, from ${s.chapters[0]?.year || ''} to ${s.chapters[s.chapters.length - 1]?.year || ''}`],
    ['Projects', String(s.projects.length)], ['Locations', places.join(', ')], ['Narration', c.chapters.some((x) => x.voice?.url) ? 'Kokoro-82M, open-source voice' : 'Captions only'],
    ['Score', 'Synthesised live in the browser'], ['Aspect ratio', '2.39 : 1, scope'],
  ].filter(([, v]) => v);
  const QA = useMemo(() => [
    ['Why make a portfolio that looks like a video editor?', plain(c.profile.lede)],
    ['Where does the story start?', sentences(s.chapters[0]?.text || '').slice(0, 2).join(' ')],
    ['What are you proudest of building?', s.featured[0] ? s.script(s.featured[0]) : ''],
    ['How do you work?', plain(c.profile.bio)],
    ['What is the hardest moment in the film?', quotable(s.byArt('cams')?.text || s.chapters[3]?.text || '', { min: 8 })],
    ['What happens after the credits?', `${c.profile.status}. ${s.wip ? s.script(s.wip) : ''}`.trim()],
  ].filter(([, a]) => a), [c, s]);
  const [open, setOpen] = useState(0);

  const kit = () => {
    const md = [`# ${c.settings.appName || 'Takes'}: press kit`, '', `**Logline.** ${c.profile.tagline}`, '', `**Synopsis.** ${plain(c.profile.lede)} ${plain(c.profile.bio)}`, '', '## Fact sheet', ...facts.map(([k, v]) => `- ${k}: ${v}`), '',
      '## Chapters', ...s.chapters.map((x, i) => `${i + 1}. ${x.title} (${x.when})`), '', '## Contact', `- ${reachLabel(c)}`, ...(c.profile.socials || []).map((x) => `- ${x.label}: ${x.url}`), `- ${location.origin}`, ''].join('\n');
    sfx.chime(); download('takes-press-kit.md', md, 'text/markdown');
  };

  return (
    <div className="press" data-scroll>
      <header className="rd-bar">
        <button className="rd-back" onClick={() => { sfx.close(); nav('/'); }}><I.back /><span>Back</span></button>
        <div className="rd-mid"><b>Press kit</b><span>for journalists, recruiters and the curious</span></div>
        <div className="rd-right"><button className="btn" onClick={kit}><I.download />Download</button></div>
      </header>
      <main className="pr-in">
        <section className="pr-hero">
          <p className="pr-k">Electronic press kit</p>
          <h1>{c.settings.appName || 'Takes'}</h1>
          <p className="pr-log">{c.profile.tagline}</p>
          <p className="pr-by">A film by {f.name}. {runtimeLabel(film.runtime)}. {cin.rating}.</p>
          <div className="pr-acts"><button className="btn primary" onClick={() => nav('/cinema')}><I.film />Book a screening</button><button className="btn" onClick={() => nav('/cinema?trailer=1')}><I.play />Watch the trailer</button></div>
        </section>
        <section className="pr-syn">
          <h2>Synopsis</h2>
          <p>{plain(c.profile.lede)}</p>
          <p>{plain(c.profile.bio)}</p>
        </section>
        <section className="pr-stills">
          <h2>Stills</h2>
          <div className="pr-grid">{stills.map((x) => <Still key={x.key} s={x} />)}</div>
        </section>
        <section className="pr-facts">
          <h2>Fact sheet</h2>
          <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>
        <section className="pr-junket">
          <h2>The junket</h2>
          <p className="pr-note">Pick a question. Every answer is {f.firstName}'s own words, taken from the film.</p>
          <div className="pr-qs">
            {QA.map(([q, a], i) => (
              <div key={q} className={`pr-q ${open === i ? 'on' : ''}`}>
                <button type="button" aria-expanded={open === i} onClick={() => { sfx.soft(); setOpen(open === i ? -1 : i); }}><span>Q.</span>{q}<I.chevron /></button>
                <AnimatePresence initial={false}>
                  {open === i && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}><span>A.</span>{a}</motion.p>}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </section>
        <section className="pr-crew">
          <h2>Cast and crew</h2>
          <dl>{[['Written and directed by', f.name], ['Starring', `${f.name} as himself`], ['Edited by', f.name], ['Production', c.copy?.clapperProduction || 'Takes']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p className="pr-contact">Press and hiring: <a href={reach(c)} target={reachTarget(c)} rel="noopener noreferrer">{reachLabel(c)}</a></p>
        </section>
      </main>
    </div>
  );
}
