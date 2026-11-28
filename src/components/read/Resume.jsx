import { fmt } from '../../lib/stats';
import { story, host, plain } from './story';

/** A clean, one-page résumé. Plain structure, so it prints well and parses well. */
export default function Resume({ c, stats }) {
  const s = story(c); const { f, p } = s;
  const projects = [...s.featured, ...s.projects.filter((x) => !s.featured.includes(x))].slice(0, 6);
  return (
    <article className="cv">
      <header className="cv-head">
        <div>
          <h1>{f.name}</h1>
          <p className="cv-role">{p.headline}</p>
        </div>
        <ul className="cv-contact">
          <li>{p.location}</li>
          <li><a href={`mailto:${p.email}`}>{p.email}</a></li>
          {(p.socials || []).slice(0, 3).map((x) => <li key={x.label}><a href={x.url}>{host(x.url)}{new URL(x.url, 'https://x.y').pathname.replace(/\/$/, '')}</a></li>)}
        </ul>
      </header>
      <section><h2>Summary</h2><p>{plain(p.bio)}</p></section>
      <section>
        <h2>Experience</h2>
        {s.jobs.map((j) => (
          <div key={j.id} className="cv-item">
            <div className="cv-line"><b>{j.role}, {j.company}</b><span>{j.start} to {j.end || 'Present'} · {j.location}</span></div>
            <p>{j.summary}</p>
            <ul>{(j.points || []).map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
        ))}
      </section>
      <section>
        <h2>Projects</h2>
        {projects.map((x) => (
          <div key={x.id} className="cv-item">
            <div className="cv-line"><b>{x.title} <i>· {x.subtitle}</i></b><span>{x.year} · {x.status}</span></div>
            <p>{x.summary} <span className="cv-stack">{(x.stack || []).slice(0, 6).join(', ')}.</span> {x.liveUrl && <a href={x.liveUrl}>{host(x.liveUrl)}</a>}{x.liveUrl && x.codeUrl ? ' · ' : ''}{x.codeUrl && <a href={x.codeUrl}>source</a>}</p>
          </div>
        ))}
      </section>
      <section>
        <h2>Education</h2>
        {s.edu.map((e) => (
          <div key={e.id} className="cv-item">
            <div className="cv-line"><b>{e.degree}, {e.school}</b><span>{e.years}</span></div>
            <p>{e.score} {e.scoreLabel}. {e.notes}</p>
          </div>
        ))}
      </section>
      <section className="cv-two">
        <div><h2>Skills</h2>{s.skills.map((g) => <p key={g.id}><b>{g.group}:</b> {g.items.join(', ')}</p>)}</div>
        <div><h2>Creator</h2><p>{fmt(stats.totalViews, true)} views and an audience of {fmt(stats.audience, true)}+ across {s.channels.length} channels. {s.passions[0]?.description}</p></div>
      </section>
    </article>
  );
}
