import { StaticP } from '../../lib/clock';
import { CHAPTER_ART } from '../art/Art';
import { Hero } from '../cinema/kit';
import { story, punchy, trimDot, host } from './story';
import { reach, reachLabel, reachTarget } from '../../lib/guest';

const SFX = { diary: 'SCRIBBLE!', wifi: 'BEEP-BOOP!', km: 'STRIKE!', badge: 'CLAP CLAP!', cams: 'ZZZ…', sea: 'SPLASH!', hack: 'GLUG GLUG!', boss: 'BOOM!', photo: 'CLICK!', quote: '!!' };
const INK = ['#f6d04d', '#ef8f6a', '#7fd0c1', '#9fc0ea', '#e9a7c0', '#c8e07a'];

function Panel({ ch, i, wide }) {
  const Art = CHAPTER_ART[ch.art] || CHAPTER_ART.quote;
  const line = punchy(ch.text);
  return (
    <figure className={`cm-panel ${wide ? 'wide' : ''}`} style={{ '--bg': INK[i % INK.length] }}>
      <div className="cm-cap">{ch.when}</div>
      <div className="cm-art" style={{ '--p': 1 }}><StaticP.Provider value={1}><Art label={ch.artLabel || undefined} image={ch.image} text={ch.text} /></StaticP.Provider></div>
      {line && <div className={`cm-bubble ${i % 2 ? 'l' : 'r'}`}>{line}</div>}
      <div className={`cm-sfx s${i % 3}`}>{SFX[ch.art] || 'WHAM!'}</div>
      <figcaption className="cm-title">{trimDot(ch.title)}</figcaption>
    </figure>
  );
}

export default function Comic({ c }) {
  const s = story(c); const { f, p } = s;
  return (
    <div className="cm">
      <section className="cm-cover">
        <div className="cm-corner"><b>No. {String(s.chapters.length).padStart(2, '0')}</b><span>₹0</span><span>{f.year}</span></div>
        <div className="cm-burst" aria-hidden="true" />
        <h1><small>The adventures of</small>{f.firstName}!</h1>
        <p className="cm-tag">{plainTag(p.tagline)}</p>
        <svg className="cm-hero" viewBox="-220 -440 440 460" aria-hidden="true"><Hero age="adult" outfit="hoodie" pose="cheer" mood="grin" /></svg>
        <div className="cm-blurb">Origin story!<br /><span>From a school diary to {f.company || 'the big leagues'}</span></div>
      </section>

      <section className="cm-grid">
        {s.chapters.map((ch, i) => <Panel key={ch.id} ch={ch} i={i} wide={i === 0 || i === s.chapters.length - 1} />)}
        <figure className="cm-panel wide cm-end" style={{ '--bg': '#141413' }}>
          <div className="cm-cap">Present day</div>
          <div className="cm-endin">
            <b>To be continued…</b>
            <span>{f.role} at {f.company}. {p.status}.</span>
            <a href={reach(c)} target={reachTarget(c)} rel="noopener noreferrer">Write the next issue with him: {reachLabel(c)}</a>
          </div>
        </figure>
      </section>

      <section className="cm-cards">
        <h2>Collect them all</h2>
        <div className="cm-deck">
          {s.projects.map((x, i) => (
            <div key={x.id} className="cm-card" style={{ '--bg': INK[i % INK.length] }}>
              <div className="cc-top"><b>{x.title}</b><span>{x.year}</span></div>
              <div className="cc-img" style={x.image ? { backgroundImage: `url("${x.image}")` } : undefined}>{!x.image && <span>{x.title[0]}</span>}</div>
              <p>{x.summary}</p>
              <dl><div><dt>Type</dt><dd>{x.type}</dd></div><div><dt>Status</dt><dd>{x.status}</dd></div><div><dt>Power</dt><dd>{(x.stack || []).length} tools</dd></div></dl>
              {(x.liveUrl || x.codeUrl) && <a href={x.liveUrl || x.codeUrl} target="_blank" rel="noopener noreferrer">{host(x.liveUrl) || 'Source'} ↗</a>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
const plainTag = (t = '') => t.replace(/\*(.+?)\*/g, '$1');
