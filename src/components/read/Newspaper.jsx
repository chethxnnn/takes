import { fmt } from '../../lib/stats';
import { story, quotable, host, plain, trimDot, today, list } from './story';
import { reachLabel } from '../../lib/guest';

/* How each kind of chapter is introduced on the front page. The quote that follows is always his. */
const LEADS = {
  diary: (ch, s) => `${s.f.firstName} says he has known what he wanted to be since ${ch.when}.`,
  wifi: () => 'The early signs were technical.',
  km: (ch) => `By ${ch.year || ch.when} he was editing video on a phone.`,
  badge: () => 'At school, he led from the front.',
  cams: () => 'Then the pandemic moved school online.',
  sea: () => 'College was a much bigger pond.',
  hack: () => 'What followed were hackathons and very long nights.',
  boss: () => 'The ending, for now, is a happy one.',
};
const VERBS = ['he says', 'he recalls', 'he adds', 'he explains', 'he says'];
/** Newspaper style: a quote that ends in a full stop takes a comma before the attribution. */
const q4 = (q = '') => q.replace(/\.\s*$/, ',');
const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

export default function Newspaper({ c, stats }) {
  const s = story(c); const { f, p } = s;
  const lead = s.featured[0];
  const headline = `${f.firstName}, ${f.age}, ships ${s.projects.length} projects and a portfolio you can play`;
  const paras = s.chapters.map((ch, i) => {
    const intro = (LEADS[ch.art] || ((x) => `Then came what he calls "${trimDot(x.title).toLowerCase()}".`))(ch, s);
    const q = quotable(ch.text, { skip: ch.art === 'diary' ? 1 : 0 });
    return { k: ch.id, intro, q, verb: VERBS[i % VERBS.length] };
  });
  const firstQ = paras[0];
  return (
    <article className="np">
      <header className="np-mast">
        <div className="np-ears">
          <div className="np-ear">{f.city} edition<br />Weather: 100% chance of shipping</div>
          <h1>The Daily Take</h1>
          <div className="np-ear r">Vol. {f.age} · No. {s.chapters.length}<br />Price: ₹0, as always</div>
        </div>
        <div className="np-rule"><span>{today()}</span><span>All the news that fits the timeline</span><span>Est. {f.birthYear}</span></div>
      </header>

      <section className="np-lead">
        <h2>{headline}</h2>
        <p className="np-deck">{plain(p.tagline)} A {f.role ? f.role.toLowerCase() : 'developer'} by day and a video editor since {s.firstYear || 'school'}, the {f.city} {f.role ? 'engineer' : 'creator'} has turned his whole life into an edit you can scrub.</p>
        <p className="np-by">By our {f.city} correspondent</p>
        <div className="np-cols">
          <p className="np-drop">{f.city.toUpperCase()}: {firstQ?.intro} "{q4(firstQ?.q)}" {firstQ?.verb}.</p>
          {paras.slice(1).map((x) => <p key={x.k}>{x.intro} "{q4(x.q)}" {x.verb}.</p>)}
          <p>Today he works as a {f.role} at {f.company}. {s.jobs[0]?.summary} Asked what comes next, he points to the work. "{quotable(s.script(lead || {}), { min: 6 })}"</p>
          <p className="np-end">He is, in his own words, "{trimDot(p.status).toLowerCase()}". Readers can reach him at {reachLabel(c)}.</p>
        </div>
      </section>

      <aside className="np-side">
        {lead?.image && (
          <figure className="np-photo">
            <img src={lead.image} alt={`${lead.title} screenshot`} loading="lazy" />
            <figcaption><b>{lead.title}.</b> {lead.summary}</figcaption>
          </figure>
        )}
        <section className="np-box">
          <h3>Market watch</h3>
          <dl className="np-ticker">
            <div><dt>Views</dt><dd>{fmt(stats.totalViews, true)} ▲</dd></div>
            <div><dt>Audience</dt><dd>{fmt(stats.audience, true)} ▲</dd></div>
            <div><dt>Projects</dt><dd>{s.projects.length} ▲</dd></div>
            <div><dt>Copyright strikes</dt><dd>stable</dd></div>
          </dl>
        </section>
        <section className="np-box">
          <h3>Scoreboard</h3>
          {s.edu.map((e) => <div key={e.id} className="np-score"><span>{e.school}</span><b>{e.score}<small> {e.scoreLabel === 'percent' ? '%' : e.scoreLabel}</small></b></div>)}
        </section>
        <section className="np-box np-scope">
          <h3>Horoscope for recruiters</h3>
          <p><b>All signs.</b> A message sent today will be answered within a day. Lucky number: {f.age}. Lucky city: {f.city}.</p>
        </section>
      </aside>

      <section className="np-briefs">
        <h3 className="np-sec">In other news</h3>
        <div className="np-brief-grid">
          {s.projects.map((x) => (
            <div key={x.id} className="np-brief">
              <h4>{x.title}: {x.subtitle}</h4>
              <p>{x.summary} <i>{x.status}, {x.year}.</i></p>
            </div>
          ))}
        </div>
      </section>

      <section className="np-class">
        <h3 className="np-sec">Classifieds</h3>
        <div className="np-ads">
          <div className="np-ad big"><b>SITUATION WANTED.</b> {f.role}, {f.age}, {f.city}. Full-stack, AI and SAP. Edits video for fun. {p.status}. Write to {reachLabel(c)}.</div>
          {s.projects.filter((x) => x.liveUrl).slice(0, 4).map((x) => <div key={x.id} className="np-ad"><b>{x.title.toUpperCase()}.</b> {x.summary} Visit {host(x.liveUrl)}.</div>)}
          {s.notes.slice(0, 2).map((n) => <div key={n.id} className="np-ad"><b>LOST: {trimDot(n.title).toUpperCase()}.</b> {n.body}</div>)}
          <div className="np-ad"><b>FOR HIRE: ONE EDITOR.</b> {cap(list(s.passions.slice(0, 3).map((x) => x.title.toLowerCase())))}. Rates negotiable. Vibes not.</div>
        </div>
      </section>
      <footer className="np-foot">Printed and published by {f.name} from {p.location}. Also available as a film, a screenplay and a comic.</footer>
    </article>
  );
}
