import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import Window from '../ui/Window';
import { I, Wordmark } from '../ui/Icons';
import { useContent } from '../../lib/content';
import { buildScenes, customSequence, humanDur } from '../../lib/sequence';
import { matchJD } from '../../lib/match';
import { setFor } from '../../lib/guest';
import { visits } from '../../lib/visits';
import { sfx } from '../../lib/sound';
import { useToast } from '../../App';

const LABEL = { rest: 'REST APIs', aws: 'AWS', gcp: 'GCP', 'ci/cd': 'CI/CD', sql: 'SQL', ai: 'AI', nlp: 'NLP', graphql: 'GraphQL', typescript: 'TypeScript', 'node.js': 'Node.js', 'next.js': 'Next.js', '.net': '.NET', 'c++': 'C++', pytorch: 'PyTorch', tensorflow: 'TensorFlow', mongodb: 'MongoDB', go: 'Go' };

const EXAMPLE = `Software Engineer, Full Stack
About Acme Labs
We are a fast-paced startup looking for an engineer who can ship. You will build React and Node.js services, design REST APIs, and work with SQL databases.
Nice to have: Python, Docker, experience with LLMs or AI features, and a creative streak.
You take ownership and communicate clearly with a remote team.`;

/**
 * Paste a job description, get a cut: an edit of the story made for that one role,
 * with an honest list of what matched and what the story doesn't cover yet.
 */
export default function Cut() {
  const { content: c } = useContent();
  const nav = useNavigate();
  const toast = useToast();
  const [qs] = useSearchParams();
  const [jd, setJd] = useState('');
  const [company, setCompany] = useState(qs.get('for') || '');
  const [touched, setTouched] = useState(!!qs.get('for'));
  const m = useMemo(() => (jd.trim().length > 40 ? matchJD(c, jd) : null), [c, jd]);
  useEffect(() => { if (m?.company && !touched) setCompany(m.company); }, [m?.company]); // eslint-disable-line react-hooks/exhaustive-deps
  const seq = useMemo(() => (m ? customSequence(m.refs, company ? `A cut for ${company}` : 'A cut for you') : null), [m, company]);
  const scenes = useMemo(() => (seq ? buildScenes(c, seq) : []), [c, seq]);
  const T = scenes.length ? scenes[scenes.length - 1].end : 0;
  const link = seq ? `/edit/cut?r=${encodeURIComponent(seq.scenes.join(','))}${company ? `&for=${encodeURIComponent(company)}` : ''}` : '';
  const first = c._facts?.firstName || 'him';

  const watch = () => { sfx.open(); visits.award('cutter'); if (company) setFor(company); nav(link); };
  const share = async () => {
    const url = `${location.origin}${link}`;
    visits.award('cutter');
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: seq.name, url }); else { await navigator.clipboard.writeText(url); toast('Link to this cut copied'); } } catch { /* cancelled */ }
  };

  const toolbar = (
    <>
      <button className="tb-back" onClick={() => { sfx.close(); nav('/'); }} aria-label="All edits"><I.back /><span className="hide-phone">Edits</span></button>
      <span className="tb-brand hide-phone"><Wordmark name={c.settings.appName || 'Takes'} size="sm" /></span>
      <div className="tb-title"><b>Cut it for a job</b><span className="hide-phone">Paste a job description, get an edit</span></div>
      <div className="tb-right" />
    </>
  );
  return (
    <Window className="cutpage" toolbar={toolbar} label="Cut it for a job">
      <div className="cut-grid" data-scroll>
        <section className="cut-in">
          <p className="cut-k">The casting call</p>
          <h1>Paste the job. <em>Get the cut.</em></h1>
          <p className="cut-lede">Takes reads the job description in your browser, finds the projects, skills and chapters of {first}'s story that answer it, and edits them into one short film. Nothing is sent anywhere.</p>
          <label className="cut-field">
            <span>Job description</span>
            <textarea value={jd} onChange={(e) => setJd(e.target.value)} rows={12} placeholder="Paste the whole post: the title, what you'll do, what they're looking for." aria-label="Job description" />
          </label>
          <div className="cut-row">
            <label className="cut-field sm"><span>Company</span><input value={company} onChange={(e) => { setTouched(true); setCompany(e.target.value); }} placeholder="Optional" maxLength={40} /></label>
            {!jd && <button type="button" className="btn" onClick={() => { sfx.soft(); setJd(EXAMPLE); }}>Try an example</button>}
            {jd && <button type="button" className="btn ghost" onClick={() => { setJd(''); setTouched(false); setCompany(qs.get('for') || ''); }}>Clear</button>}
          </div>
        </section>

        <section className={`cut-out ${m ? 'on' : ''}`} aria-live="polite">
          {!m ? (
            <div className="cut-empty">
              <svg viewBox="0 0 120 90" aria-hidden="true"><rect x="8" y="22" width="104" height="60" rx="8" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M8 22 22 6h90l-14 16M36 6 22 22M64 6 50 22M92 6 78 22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" /></svg>
              <b>Waiting for a script.</b>
              <span>The cut, what matched and what didn't will appear here as you paste.</span>
            </div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <div className="cut-meter">
                <div className="cm-ring" style={{ '--v': m.coverage }}><b>{m.coverage}<small>%</small></b></div>
                <div>
                  <b>{m.role || 'This role'}{company ? ` at ${company}` : ''}</b>
                  <span>{m.matched.length} of the {m.matched.length + m.missing.length} skills it names {m.matched.length === 1 ? 'is' : 'are'} in the story{m.missing.length ? `; ${m.missing.length} ${m.missing.length === 1 ? "isn't" : "aren't"} yet` : ''}.</span>
                </div>
              </div>
              {!!m.matched.length && <div className="cut-chips"><em>Matched</em>{m.matched.map((x) => <span key={x.k} className="ok">{x.name}</span>)}</div>}
              {!!m.missing.length && <div className="cut-chips"><em>Not in the story yet</em>{m.missing.map((x) => <span key={x}>{LABEL[x] || x.replace(/\b[a-z]/g, (ch) => ch.toUpperCase())}</span>)}</div>}
              <div className="cut-edl">
                <div className="ce-h"><b>{seq.name}</b><span className="num">{humanDur(T)} · {scenes.length} clips</span></div>
                <ol>
                  {scenes.map((s) => {
                    const why = s.type === 'project' ? m.projects.find((p) => p.id === s.data.id)?.why : s.type === 'chapter' ? [m.chapter?.why] : null;
                    return (
                      <li key={s.key}>
                        <i style={{ background: s.color }} />
                        <span><b>{s.label}</b>{why?.filter(Boolean).length ? <em>for {why.filter(Boolean).join(', ')}</em> : <em>{s.group}</em>}</span>
                        <span className="num">{humanDur(s.dur)}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <div className="cut-acts">
                <button type="button" className="btn primary" onClick={watch}><I.play />Watch the cut</button>
                <button type="button" className="btn" onClick={share}><I.link />Copy a link to it</button>
              </div>
              <p className="cut-fine">Matching is by keywords, so it can miss things a person would catch. Everything in the cut is real; nothing is added to fit.</p>
            </motion.div>
          )}
        </section>
      </div>
    </Window>
  );
}
