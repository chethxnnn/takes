import { Hero } from '../cinema/kit';
import { story, quotable, trimDot, list, plain } from './story';
import { reach, reachLabel, reachTarget, hasEmail } from '../../lib/guest';

/* The questions are the interviewer's; every answer is the narrator's own text. */
const ASK = {
  diary: (ch) => `Is it true you decided to become an engineer on ${ch.when}?`,
  wifi: () => 'When did computers stop being merely interesting?',
  km: () => 'Where did the video editing begin?',
  badge: () => 'What were you like at school?',
  cams: () => 'And then the pandemic arrived. What happened to the plan?',
  sea: () => 'What did the first day of college feel like?',
  hack: () => 'How did the next four years go?',
  boss: () => 'And placement season?',
};

export default function Interview({ c }) {
  const s = story(c); const { f, p } = s;
  const pull = quotable(s.chapters.find((x) => x.art === 'sea')?.text || s.chapters[1]?.text || p.bio, { min: 6, max: 120 });
  const qa = [
    ...s.chapters.map((ch) => ({ q: (ASK[ch.art] || ((x) => `Tell us about "${trimDot(x.title)}".`))(ch), a: ch.text })),
    s.featured[0] && { q: `Of everything you have built, what are you proudest of?`, a: s.script(s.featured[0]) },
    s.passions.length && { q: 'What happens when you are off the clock?', a: s.passions.slice(0, 3).map((x) => x.description).join(' ') },
    { q: 'What is next?', a: `${p.status}. ${s.wip ? `${s.script(s.wip)}` : ''} ${plain(c.copy?.exportSub || '')}`.trim() },
  ].filter(Boolean);
  return (
    <article className="iv">
      <header className="iv-mast"><span>Takes</span><em>The Interview Issue</em><span>{f.year}</span></header>
      <section className="iv-hero">
        <div className="iv-port"><svg viewBox="-200 -420 400 430" aria-hidden="true"><Hero age="adult" outfit="formal" lanyard pose="think" mood="smile" /></svg></div>
        <div>
          <p className="iv-kick">In conversation</p>
          <h1>{f.name}</h1>
          <p className="iv-stand">{f.role} at {f.company}, video editor since {s.firstYear || 'school'}, and the director of his own portfolio. We talked about diaries, cracked apps, copyright strikes and the final boss.</p>
          <blockquote>“{pull}”</blockquote>
        </div>
      </section>
      <section className="iv-body">
        <p className="iv-intro"><span className="iv-drop">{f.firstName.charAt(0)}</span>{f.firstName.slice(1)} is {f.age}, lives in {f.city}, and answers questions the way he edits: fast cuts, no filler. {plain(p.bio)}</p>
        {qa.map((x, i) => (
          <div key={i} className="iv-qa">
            <p className="iv-q">{x.q}</p>
            <p className="iv-a"><b>{f.firstName.toUpperCase()}:</b> {x.a}</p>
          </div>
        ))}
        <aside className="iv-rapid">
          <h3>Rapid fire</h3>
          <dl>
            <div><dt>City</dt><dd>{f.city}</dd></div>
            <div><dt>Day job</dt><dd>{f.role}, {f.company}</dd></div>
            {s.skills.slice(0, 3).map((g) => <div key={g.id}><dt>{g.group}</dt><dd>{list(g.items.slice(0, 4))}</dd></div>)}
            {p.hindiLine && <div><dt>A line he lives by</dt><dd lang="hi">{p.hindiLine}<small>{p.hindiNote}</small></dd></div>}
            <div><dt>Reach him</dt><dd><a href={reach(c)} target={reachTarget(c)} rel="noopener noreferrer">{reachLabel(c)}</a></dd></div>
          </dl>
        </aside>
      </section>
    </article>
  );
}
