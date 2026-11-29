import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { I } from '../ui/Icons';
import { ClipIcon } from './Timeline';
import { tc, humanDur, sentences, buildScenes, visibleSequences, TONES, captionIndex } from '../../lib/sequence';
import { useP } from '../../lib/clock';
import { usePrefs, prefs, toggleSound } from '../../lib/prefs';
import { fmt, ago } from '../../lib/stats';
import { sfx } from '../../lib/sound';
import { reach, reachLabel, reachTarget, hasEmail } from '../../lib/guest';

/* ───────── Bin (left) ───────── */
export function Bin({ scenes, idx, onPick, content, seqId }) {
  const [tab, setTab] = useState('clips');
  const nav = useNavigate();
  const edits = visibleSequences(content);
  const footage = content.videos.filter((v) => v.visible !== false);
  return (
    <aside className="bin" aria-label="Media bin">
      <div className="pane-tabs" role="tablist">
        {[['clips', 'Clips'], ['edits', 'Edits'], ['footage', 'Footage']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => { sfx.soft(); setTab(k); }}>{l}{tab === k && <motion.span layoutId="bintab" className="tab-ul" transition={{ type: 'spring', bounce: 0, duration: 0.3 }} />}</button>
        ))}
      </div>
      <div className="pane-body" data-scroll>
        {tab === 'clips' && scenes.map((s, i) => {
          const head = i === 0 || scenes[i - 1].group !== s.group;
          return (
            <div key={s.key}>
              {head && <div className="bin-h"><i style={{ background: s.color }} />{s.group}</div>}
              <button className={`bin-row ${s.i === idx ? 'on' : ''}`} onClick={() => { sfx.soft(); onPick(s.i); }}>
                <span className="bin-ico" style={{ color: s.color }}><ClipIcon type={s.type} /></span>
                <span className="bin-name">{s.label}</span>
                <span className="bin-d num">{tc(s.dur, false)}</span>
              </button>
            </div>
          );
        })}
        {tab === 'edits' && edits.map((e) => {
          const sc = buildScenes(content, e);
          const T = sc.length ? sc[sc.length - 1].end : 0;
          return (
            <button key={e.id} className={`bin-edit ${e.id === seqId ? 'on' : ''}`} onClick={() => { sfx.open(); nav(`/edit/${e.id}`); }}>
              <i style={{ background: TONES[e.tone] || TONES.clay }} />
              <span><b>{e.name}</b><small>{e.logline}</small></span>
              <em className="num">{humanDur(T)}</em>
            </button>
          );
        })}
        {tab === 'footage' && (footage.length ? footage.map((v) => {
          const s = scenes.find((x) => x.type === 'video' && x.data.id === v.id);
          return (
            <button key={v.id} className="bin-row" onClick={() => { sfx.soft(); if (s) onPick(s.i); else nav('/edit/offclock'); }}>
              <span className="bin-ico" style={{ color: 'var(--olive)' }}><ClipIcon type="video" /></span>
              <span className="bin-name">{v.title}</span>
            </button>
          );
        }) : <div className="bin-empty"><b>No footage yet.</b><span>Add YouTube links or MP4 files from the admin, under Footage. They show up here and in the Off the Clock edit.</span></div>)}
      </div>
    </aside>
  );
}

/* ───────── Inspector (right) ───────── */
const SWATCHES = [['Clay', '#cc785c'], ['Kraft', '#c48a5c'], ['Teal', '#4f9e8f'], ['Olive', '#6f8551'], ['Sky', '#5a86b8'], ['Fig', '#a0687b'], ['Ink', '#3d3d3a']];

function Transcript({ scene }) {
  const lines = sentences(scene.script ?? scene.data.text);
  const k = useP((p) => captionIndex(scene, p));
  return <p className="ins-text">{lines.map((l, i) => <span key={i} className={`tr ${i === k ? 'on' : ''}`}>{l} </span>)}</p>;
}

export function Inspector({ scene, stats }) {
  const pr = usePrefs();
  if (!scene) return <aside className="ins" />;
  const d = scene.data;
  const L = ({ href, children, pri }) => (href ? <a className={`btn ${pri ? 'primary' : ''}`} href={href} target="_blank" rel="noopener noreferrer" onClick={() => sfx.tap()}>{children}<I.arrowUpRight /></a> : null);
  let body = null;
  switch (scene.type) {
    case 'title':
      body = <><p className="ins-text">{d.bio}</p><div className="ins-links"><L href={d.resumeUrl} pri>Résumé</L>{(d.socials || []).slice(0, 2).map((s) => <L key={s.label} href={s.url}>{s.label}</L>)}</div></>;
      break;
    case 'chapter':
      body = <><div className="ins-k">Transcript{d.voice?.url ? ' · voice-over' : ''}</div><Transcript scene={scene} /></>;
      break;
    case 'project':
      body = <><div className="ins-k">Narration{d.voice?.url ? ' · voice-over' : ''}</div><Transcript scene={scene} />{String(d.description || '').split('\n').filter(Boolean).map((x, i) => <p key={i} className="ins-text">{x}</p>)}<div className="ins-k">Built with</div><div className="chips">{(d.stack || []).map((x) => <span key={x}>{x}</span>)}</div><div className="ins-links">{/billdost/i.test(d.id || d.title || '') && <Link className="btn primary" to="/try/billdost" onClick={() => sfx.tap()}>Try it here</Link>}<L href={d.liveUrl} pri>Live site</L><L href={d.codeUrl}>Source</L></div></>;
      break;
    case 'job':
      body = <><p className="ins-text">{d.summary}</p><ul className="ins-list">{(d.points || []).map((x, i) => <li key={i}>{x}</li>)}</ul><div className="ins-k">Kit</div><div className="chips">{(d.stack || []).map((x) => <span key={x}>{x}</span>)}</div></>;
      break;
    case 'education':
      body = <ul className="ins-list">{d.map((e) => <li key={e.id}><b>{e.degree}</b>, {e.school}. {e.score} {e.scoreLabel}. {e.notes}</li>)}</ul>;
      break;
    case 'toolkit':
      body = d.map((g) => <div key={g.id}><div className="ins-k">{g.group}</div><div className="chips">{g.items.map((x) => <span key={x}>{x}</span>)}</div></div>);
      break;
    case 'stats':
      body = <><p className="ins-text">{stats.anyLive ? `Live data${stats.fetchedAt ? `, refreshed ${ago(stats.fetchedAt)}` : ''}. Green dots mark numbers fetched automatically; the rest are set in the admin.` : 'Live sync is not connected yet, so these are the numbers set in the admin. Add YOUTUBE_API_KEY in Vercel environment variables to count views automatically.'}</p>
        <dl className="kv">{stats.rows.map((r) => <div key={r.key}><dt>{r.label}{r.live && <i className="dot-live" />}</dt><dd className="num">{fmt(r.value)} {r.unit}</dd></div>)}<div><dt>Total views</dt><dd className="num">{fmt(stats.totalViews)}</dd></div></dl></>;
      break;
    case 'channel':
      body = <><p className="ins-text">{d.description}</p><dl className="kv"><div><dt>Handle</dt><dd>{d.handle}</dd></div><div><dt>Signal</dt><dd>{d.statValue} {d.statLabel}</dd></div></dl><div className="ins-links"><L href={d.url} pri>Open profile</L></div></>;
      break;
    case 'passion':
      body = <><p className="ins-text">{d.description}</p><div className="ins-k">Lens</div><div className="chips">{(d.tools || []).map((x) => <span key={x}>{x}</span>)}</div></>;
      break;
    case 'video':
      body = <><p className="ins-text">{d.caption}</p><div className="ins-links"><L href={d.url}>Open original</L></div></>;
      break;
    case 'note':
      body = <p className="ins-text">{d.body}</p>;
      break;
    case 'contact':
      body = <><dl className="kv"><div><dt>{hasEmail({ profile: d }) ? 'Email' : 'Write'}</dt><dd><a href={reach({ profile: d })} target={reachTarget({ profile: d })} rel="noopener noreferrer">{reachLabel({ profile: d })}</a></dd></div><div><dt>Based in</dt><dd>{d.location}</dd></div></dl><div className="ins-links"><L href={d.resumeUrl} pri>Résumé</L>{(d.socials || []).map((s) => <L key={s.label} href={s.url}>{s.label}</L>)}</div></>;
      break;
    case 'code':
      body = <><p className="ins-text">{d.note}</p><dl className="kv"><div><dt>File</dt><dd>{d.file}</dd></div><div><dt>Lines</dt><dd className="num">{d.code.split('\n').length}</dd></div></dl><div className="ins-links"><L href={`https://github.com/chethxnnn/takes/blob/main/${d.file}`} pri>Read the whole file</L></div></>;
      break;
    case 'commits':
      body = <><p className="ins-text">The real git history of this site, oldest first. Every line is a commit.</p><dl className="kv"><div><dt>Commits</dt><dd className="num">{d.length}</dd></div><div><dt>Lines added</dt><dd className="num">{d.reduce((a, x) => a + x.add, 0).toLocaleString('en-IN')}</dd></div><div><dt>Lines removed</dt><dd className="num">{d.reduce((a, x) => a + x.del, 0).toLocaleString('en-IN')}</dd></div></dl><div className="ins-links"><L href="https://github.com/chethxnnn/takes/commits/main" pri>Full history</L></div></>;
      break;
    default:
  }
  return (
    <aside className="ins" aria-label="Inspector">
      <div className="pane-title"><span className="pt-dot" style={{ background: scene.color }} /><b>{scene.label}</b></div>
      <div className="pane-body" data-scroll>
        <section className="ins-sec">{body}</section>
        <section className="ins-sec">
          <div className="ins-k">Clip</div>
          <dl className="kv"><div><dt>File</dt><dd>{scene.file}</dd></div><div><dt>In</dt><dd className="num">{tc(scene.start)}</dd></div><div><dt>Out</dt><dd className="num">{tc(scene.end)}</dd></div><div><dt>Duration</dt><dd className="num">{tc(scene.dur)}</dd></div></dl>
        </section>
        <section className="ins-sec">
          <div className="ins-k">Adjust</div>
          <div className="swatches" role="radiogroup" aria-label="Accent colour">
            {SWATCHES.map(([n, c]) => <button key={c} role="radio" aria-checked={pr.accent === c} aria-label={n} title={n} style={{ background: c }} onClick={() => { sfx.soft(); prefs.set({ accent: c }); }} />)}
          </div>
          <Toggle label="Sound" on={pr.sound} onChange={() => toggleSound()} />
          <Toggle label="Voice-over" on={pr.voice} onChange={() => { const v = !pr.voice; v ? sfx.toggleOn() : sfx.toggleOff(); prefs.set({ voice: v }); }} />
          <Toggle label="Captions" on={pr.captions} onChange={() => { const v = !pr.captions; v ? sfx.toggleOn() : sfx.toggleOff(); prefs.set({ captions: v }); }} />
          <Toggle label="Skim on hover" on={pr.skim} onChange={() => { const v = !pr.skim; v ? sfx.toggleOn() : sfx.toggleOff(); prefs.set({ skim: v }); }} />
        </section>
      </div>
    </aside>
  );
}

export function Toggle({ label, on, onChange }) {
  return (
    <label className="tog">
      <span>{label}</span>
      <button type="button" className="switch" role="switch" aria-checked={!!on} aria-label={label} onClick={onChange} />
    </label>
  );
}
