import { useEffect, useRef, useState } from 'react';
import { CHAPTER_ART, Clapper, prog } from '../art/Art';
import { useP } from '../../lib/clock';
import { sentences, captionIndex } from '../../lib/sequence';
import { rich } from '../../lib/tokens';
import { fmt, ago } from '../../lib/stats';
import { sfx } from '../../lib/sound';
import { I } from '../ui/Icons';
import { useToast } from '../../App';
import { getFor, reach, reachLabel, hasEmail } from '../../lib/guest';

const pad = (n) => String(n).padStart(2, '0');
const hostOf = (u = '') => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const slugName = (s = '') => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
const Ext = ({ href, children, primary }) => (href ? <a className={`sb ${primary ? 'pri' : ''}`} href={href} target="_blank" rel="noopener noreferrer" onClick={() => sfx.tap()}>{children}</a> : null);

/* Fire a sound once when progress crosses a point while playing. */
function useCue(at, fn) {
  const crossed = useP((p, playing) => (playing ? p >= at : null));
  const prev = useRef(crossed);
  useEffect(() => { if (prev.current === false && crossed === true) fn(); prev.current = crossed; }, [crossed]); // eslint-disable-line react-hooks/exhaustive-deps
}

/* ───────── Cold open ───────── */
function Title({ s, f }) {
  const d = s.data; const cp = s.copy; const fx = s.facts;
  useCue(0.06, () => sfx.clap());
  return (
    <div className="sc sc-title">
      <div className="ti-text">
        <p className="kick"><span className="dot" />{cp.titleKicker}</p>
        <h1 className="ti-name">{d.name}<span className="acc">.</span></h1>
        <svg className="ti-swash" viewBox="0 0 600 40" aria-hidden="true"><path d="M6 26 C 150 6, 330 38, 594 14" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: `calc(1 - ${prog(0.08, 0.3)})` }} /></svg>
        <p className="ti-lede">{d.lede}</p>
        {d.hindiLine && <p className="ti-hindi"><span lang="hi">{d.hindiLine}</span><small>{d.hindiNote}</small></p>}
      </div>
      <div className="ti-art"><Clapper tall={f === 'port'} production={cp.clapperProduction || 'Takes'} take={fx.age || ''} director={d.name} roll={fx.birthYear || ''} city={fx.city || ''} /></div>
      <div className="ti-meta"><span>{d.headline}</span><span>{d.location}</span><span>{d.status}</span></div>
    </div>
  );
}

/* Burned-in captions that follow the voice-over (or the reading pace without one). */
function Captions({ s }) {
  const lines = sentences(s.script ?? s.data.text);
  const k = useP((p) => captionIndex(s, p));
  if (!lines.length) return null;
  return (
    <div className="caps" aria-live="polite">
      <p className="cap" key={k}><span>{lines[k]}</span></p>
      <div className="cap-dots">{lines.map((_, i) => <i key={i} className={i <= k ? 'on' : ''} />)}</div>
    </div>
  );
}

/* ───────── Chapter, with live captions ───────── */
function Chapter({ s, captions }) {
  const d = s.data;
  const Art = CHAPTER_ART[d.art] || CHAPTER_ART.diary;
  const idx = s.allChapters.findIndex((c) => c.id === d.id);
  return (
    <div className={`sc sc-chap ${idx % 2 ? 'alt' : ''}`}>
      <div className="ch-text">
        <p className="kick"><span className="dot" />Chapter {pad(idx + 1)} of {pad(s.allChapters.length)}</p>
        <div className="ch-year">{d.when}</div>
        <h2 className="ch-title">{d.title}</h2>
      </div>
      <div className="ch-art"><Art label={d.artLabel || undefined} image={d.image} text={d.text} /></div>
      {captions && <Captions s={s} />}
    </div>
  );
}

/* ───────── Project, narrated ───────── */
function Project({ s, captions, thumb }) {
  const d = s.data;
  const caps = captions && !thumb && !!s.script;
  return (
    <div className={`sc sc-proj ${caps ? 'has-caps' : ''}`}>
      <div className="pj-device">
        <div className="pj-screen">
          {d.image ? <div className="pj-shot" style={{ backgroundImage: `url("${d.image}")` }} role="img" aria-label={`${d.title} screenshot`} />
            : <div className="pj-blank"><span>{d.title}</span></div>}
          <div className="pj-glare" />
        </div>
        <div className="pj-base"><i /></div>
      </div>
      <div className="pj-text">
        <p className="kick"><span className="dot" />{s.copy.workKicker} · {pad(s.n)} of {pad(s.of)}</p>
        <h2 className="pj-title">{d.title}</h2>
        <p className="pj-sub">{d.subtitle} <span className="pj-tag">{d.status}</span></p>
        <p className="pj-sum">{d.summary}</p>
        <div className="pills">{(d.stack || []).slice(0, 5).map((x) => <span key={x}>{x}</span>)}</div>
        <div className="sbs"><Ext href={d.liveUrl} primary>{hostOf(d.liveUrl) ? `Visit ${hostOf(d.liveUrl)}` : 'Visit'}</Ext><Ext href={d.codeUrl}>Source</Ext></div>
      </div>
      {caps && <Captions s={s} />}
    </div>
  );
}

/* ───────── Job, as a production call sheet ───────── */
function Job({ s }) {
  const d = s.data;
  return (
    <div className="sc sc-job">
      <div className="jb-left">
        <p className="kick"><span className="dot" />{s.copy.jobKicker} · {pad(s.n)} of {pad(s.of)}</p>
        <h2 className="jb-role">{d.role}</h2>
        <p className="jb-co">at {d.company}</p>
        <p className="jb-sum">{d.summary}</p>
      </div>
      <div className="sheet">
        <svg className="clip-icon" viewBox="0 0 60 140" aria-hidden="true"><path d="M20 130 V30 a14 14 0 0 1 28 0 v84 a8 8 0 0 1 -16 0 V40" fill="none" stroke="#a9583e" strokeWidth="6" strokeLinecap="round" /></svg>
        <div className="sh-head"><b>Call sheet</b><span>Day {d.end ? 'wrapped' : 'one, still shooting'}</span></div>
        <div className="sh-grid">
          <div><label>Production</label><span>{d.company}</span></div>
          <div><label>Role</label><span>{d.role}</span></div>
          <div><label>Call</label><span>{d.start}</span></div>
          <div><label>Wrap</label><span>{d.end || 'Present'}</span></div>
          <div className="wide"><label>Location</label><span>{d.location}</span></div>
        </div>
        <div className="sh-scenes">
          <label>Scenes</label>
          <ol>{(d.points || []).slice(0, 4).map((p, i) => <li key={i} style={{ opacity: `clamp(.25, calc(var(--p) * 5 - ${i * 0.7}), 1)` }}><span>{pad(i + 1)}</span>{p}</li>)}</ol>
        </div>
        <div className="sh-crew"><label>Kit</label><div className="pills sm">{(d.stack || []).slice(0, 8).map((x) => <span key={x}>{x}</span>)}</div></div>
      </div>
    </div>
  );
}

/* ───────── Education, as a report card ───────── */
function Education({ s }) {
  return (
    <div className="sc sc-edu">
      <div className="ed-head">
        <p className="kick"><span className="dot" />{s.copy.eduKicker}</p>
        <h2 className="ed-title">{rich(s.copy.eduTitle)}</h2>
      </div>
      <div className="ed-rows">
        {s.data.map((e, i) => (
          <div className="ed-row" key={e.id} style={{ opacity: `clamp(0, calc(var(--p) * 6 - ${i * 0.8}), 1)`, transform: `translateY(calc((1 - clamp(0, calc(var(--p) * 6 - ${i * 0.8}), 1)) * 18px))` }}>
            <div className="ed-score">{e.score}<small>{e.scoreLabel}</small></div>
            <div className="ed-info"><b>{e.degree}</b><span>{e.school}</span><em>{e.notes}</em></div>
            <div className="ed-years">{e.years}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────── Toolkit, as a keyboard being typed on ───────── */
function Toolkit({ s, f }) {
  const keys = s.data.flatMap((g, gi) => g.items.map((it) => ({ it, g: g.group, gi })));
  const n = keys.length;
  const k = useP((p) => Math.min(n - 1, Math.floor(p * 1.15 * n)));
  const playing = useP((p, pl) => pl);
  useEffect(() => { if (playing) sfx.key(); }, [k]); // eslint-disable-line react-hooks/exhaustive-deps
  const R = f === 'port' ? 6 : 4;
  const rows = []; const per = Math.ceil(n / R);
  for (let r = 0; r < R; r++) rows.push(keys.slice(r * per, r * per + per));
  return (
    <div className="sc sc-kit">
      <div className="kt-head">
        <p className="kick"><span className="dot" />{s.copy.kitKicker} · {n} tools</p>
        <h2 className="kt-title">{rich(s.copy.kitTitle)}</h2>
        <div className="kt-typed"><span className="kt-group">{keys[k]?.g}</span><span className="kt-word">{keys[k]?.it}</span><span className="kt-caret" /></div>
      </div>
      <div className="kb" style={{ '--per': per }}>
        {rows.map((row, r) => (
          <div className="kb-row" key={r} style={{ paddingLeft: `${(r % 3) * 22}px` }}>
            {row.map((x, i) => {
              const idx = r * per + i;
              return <div key={x.it + idx} className={`kc g${x.gi % 6} ${idx <= k ? 'down' : ''} ${idx === k ? 'now' : ''}`}><span>{x.it}</span></div>;
            })}
          </div>
        ))}
        <div className="kb-row"><div className="kc space"><span>Space to play</span></div></div>
      </div>
    </div>
  );
}

/* ───────── Live numbers ───────── */
function Stats({ s, stats }) {
  const shown = useP((p) => Math.round(Math.min(1, p * 1.6) * 80) / 80);
  const total = Math.round(stats.totalViews * easeOut(shown));
  const max = Math.max(...stats.rows.map((r) => r.value), 1);
  return (
    <div className="sc sc-stats">
      <div className="st-top">
        <p className="kick"><span className="dot" />{s.copy.statsKicker}</p>
        <p className={`live ${stats.anyLive ? 'on' : ''}`}>{stats.anyLive ? <><i />Live{stats.fetchedAt ? ` · updated ${ago(stats.fetchedAt)}` : ''}</> : 'Counts set by hand, live sync off'}</p>
      </div>
      <div className="st-big">
        <div className="st-num num">{fmt(total)}</div>
        <p className="st-cap">{s.copy.statsCaption} <b>{fmt(stats.audience, true)}+</b></p>
      </div>
      <div className="st-bars">
        {stats.rows.map((r, i) => (
          <div className="st-row" key={r.key}>
            <span className="st-l">{r.label}{r.live && <i className="st-live" title="Live" />}</span>
            <div className="st-track"><div className="st-fill" style={{ background: r.color, width: `calc(${Math.max(0.02, r.value / max) * 100}% * ${prog(0.1 + i * 0.08, 0.5 + i * 0.08)})` }} /></div>
            <span className="st-v num">{fmt(r.value, true)}<small> {r.unit}</small></span>
          </div>
        ))}
      </div>
      {s.n === 1 && null}
    </div>
  );
}
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

/* ───────── Channel, on a phone ───────── */
const PLATFORM = { instagram: ['Instagram', '#c46b8a'], youtube: ['YouTube', '#d4574a'], linkedin: ['LinkedIn', '#5a86b8'], github: ['GitHub', '#3d3d3a'], x: ['X', '#3d3d3a'] };
function avatarFor(d) {
  if (d.avatar) return d.avatar;
  const h = (d.handle || '').replace(/^@/, '').replace(/^in\//, '');
  if (d.platform === 'instagram') return `https://unavatar.io/instagram/${h}?fallback=false`;
  if (d.platform === 'youtube') return `https://unavatar.io/youtube/${h}?fallback=false`;
  if (d.platform === 'x') return `https://unavatar.io/x/${h}?fallback=false`;
  return '';
}
function Avatar({ d, size }) {
  const [bad, setBad] = useState(false);
  const src = avatarFor(d);
  const initials = d.name.split(/[\s.]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return <div className="av" style={{ width: size, height: size }}>{src && !bad ? <img src={src} alt="" onError={() => setBad(true)} /> : <span>{initials}</span>}</div>;
}
function Channel({ s, stats }) {
  const d = s.data;
  const [pname, pcol] = PLATFORM[d.platform] || [d.platform, '#3d3d3a'];
  const liveRow = stats.rows.find((r) => r.key === d.platform && r.live);
  const big = liveRow ? `${fmt(liveRow.value, true)}` : d.statValue;
  const bigL = liveRow ? `${liveRow.unit}, live` : d.statLabel;
  return (
    <div className="sc sc-chan" style={{ '--pc': pcol }}>
      <div className="cn-text">
        <p className="kick"><span className="dot" style={{ background: pcol }} />{pname} · {pad(s.n)} of {pad(s.of)}</p>
        <h2 className="cn-name">{d.name}</h2>
        <p className="cn-handle">{d.handle.startsWith('@') || d.handle.startsWith('in/') ? d.handle : `@${d.handle}`}</p>
        <p className="cn-desc">{d.description}</p>
        <div className="sbs"><Ext href={d.url} primary>Open on {pname}</Ext></div>
      </div>
      <div className="phone">
        <div className="ph-island" />
        <div className="ph-screen">
          <div className="ph-top"><Avatar d={d} size={150} /><div className="ph-stats"><div><b>{big}</b><span>{bigL}</span></div></div></div>
          <p className="ph-name">{d.name}</p>
          <p className="ph-bio">{d.description.split('.')[0]}.</p>
          <div className="ph-btn">Follow</div>
          <div className="ph-grid">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ opacity: `clamp(.15, calc(var(--p) * 10 - ${i}), 1)`, background: `color-mix(in srgb, ${pcol} ${20 + ((i * 37) % 50)}%, #efe9de)` }} />)}</div>
        </div>
      </div>
    </div>
  );
}

/* ───────── Passion, as a 35mm contact sheet ───────── */
function Passion({ s }) {
  const d = s.data;
  const frames = [...(d.tools || []), d.title, ...(d.tools || [])].slice(0, 6);
  const pick = Math.min(2, frames.length - 1);
  return (
    <div className="sc sc-pass">
      <div className="ps-text">
        <p className="kick"><span className="dot" />{s.copy.passionKicker} · {pad(s.n)} of {pad(s.of)}</p>
        <h2 className="ps-title">{d.title}<span className="acc">.</span></h2>
        <p className="ps-desc">{d.description}</p>
      </div>
      <div className="lightbox">
        <div className="strip">
          <div className="edge top">{frames.slice(0, 3).map((_, i) => <span key={i}>TAKES 400 ▸ {Number.parseInt(d.frame || '10', 10) + i}</span>)}</div>
          <div className="frames">
            {frames.map((x, i) => (
              <div className={`fr f${(i + s.n) % 4}`} key={i}><span>{x}</span></div>
            ))}
            <svg className="grease" viewBox="0 0 300 220" aria-hidden="true" preserveAspectRatio="none" style={{ '--col': pick % 3, '--row': Math.floor(pick / 3) }}>
              <path d="M150 14 C 250 8, 292 60, 286 112 C 280 176, 210 210, 140 206 C 60 202, 10 160, 14 104 C 18 50, 70 18, 166 18" fill="none" stroke="#cc785c" strokeWidth="9" strokeLinecap="round" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: `calc(1 - ${prog(0.15, 0.45)})` }} />
            </svg>
          </div>
          <div className="edge bot">{frames.slice(0, 3).map((_, i) => <span key={i}>{i + 1}A</span>)}</div>
        </div>
        <p className="grease-note" style={{ opacity: prog(0.45, 0.55) }}>{s.copy.passionNote}</p>
      </div>
    </div>
  );
}

/* ───────── Footage ───────── */
function ytId(url = '') {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}
function Video({ s, thumb }) {
  const d = s.data;
  const [on, setOn] = useState(false);
  const id = ytId(d.url);
  const poster = d.poster || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '');
  return (
    <div className="sc sc-video">
      <div className="vd-frame">
        {on && !thumb ? (
          id ? <iframe title={d.title} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            : <video src={d.url} poster={poster || undefined} controls autoPlay playsInline />
        ) : (
          <button className="vd-poster" onClick={() => { sfx.play(); setOn(true); }} style={poster ? { backgroundImage: `url("${poster}")` } : undefined} aria-label={`Play ${d.title}`}>
            <span className="vd-play"><I.play /></span>
          </button>
        )}
      </div>
      <div className="vd-text">
        <p className="kick"><span className="dot" />{s.copy.footageKicker} · {pad(s.n)} of {pad(s.of)}</p>
        <h2 className="vd-title">{d.title}</h2>
        {d.caption && <p className="vd-cap">{d.caption}</p>}
      </div>
    </div>
  );
}

/* ───────── Blooper card ───────── */
function Note({ s }) {
  const d = s.data;
  useCue(0.04, () => sfx.stamp());
  if (d.style === 'offline') {
    return (
      <div className="sc sc-offline">
        <div className="off-bars">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
        <div className="off-box"><b>Media offline</b><span>{d.title}</span><p>{d.body}</p></div>
      </div>
    );
  }
  return (
    <div className="sc sc-note">
      <div className="nt-slate" style={{ transform: `rotate(calc(-6deg + ${prog(0, 0.08)} * 3deg)) scale(calc(1.15 - ${prog(0, 0.08)} * .15))` }}>
        <span>{d.label}</span><b>NG</b>
      </div>
      <h2 className="nt-title">{d.title}</h2>
      <p className="nt-body">{d.body}</p>
      <p className="nt-foot">{s.copy.blooperFoot}</p>
    </div>
  );
}

/* ───────── Export (contact) ───────── */
const DEFAULT_FORMATS = ['Full time role', 'Freelance', 'Collaboration', 'Just saying hi'];
function Contact({ s, thumb }) {
  const d = s.data;
  const FORMATS = (s.copy.exportFormats || []).filter(Boolean).length ? s.copy.exportFormats.filter(Boolean) : DEFAULT_FORMATS;
  const toast = useToast();
  const [fmtSel, setFmt] = useState(0);
  const [who, setWho] = useState(() => (thumb ? '' : getFor()));
  const [pct, setPct] = useState(0);
  const name = slugName(who.trim()) || 'you';
  const first = s.facts?.firstName || (d.name || '').split(' ')[0] || 'there';
  const me = slugName(first) || 'me';
  const go = () => {
    if (pct > 0 && pct < 100) return;
    sfx.tap();
    let v = 0;
    const id = setInterval(() => {
      v = Math.min(100, v + 4 + Math.random() * 9); setPct(v);
      if (Math.random() > 0.6) sfx.tick();
      if (v >= 100) {
        clearInterval(id); sfx.chime();
        const subject = `${FORMATS[fmtSel]}: ${me}-x-${name}.mp4`;
        const body = `Hi ${first},\n\nI watched the edit. I would like to talk about: ${FORMATS[fmtSel].toLowerCase()}.\n\n${who.trim() || ''}`;
        setTimeout(async () => {
          if (hasEmail({ profile: d })) location.href = reach({ profile: d }, subject, body);
          else { try { await navigator.clipboard.writeText(`${subject}\n\n${body}`); toast('Message copied. Paste it on LinkedIn.'); } catch { /* ignore */ } window.open(reach({ profile: d }), '_blank', 'noopener'); }
          setTimeout(() => setPct(0), 1500);
        }, 450);
      }
    }, 60);
  };
  const copy = async () => { const v = hasEmail({ profile: d }) ? d.email : reach({ profile: d }); try { await navigator.clipboard.writeText(v); sfx.toggleOn(); toast(hasEmail({ profile: d }) ? 'Email copied' : 'Link copied'); } catch { toast(v); } };
  return (
    <div className="sc sc-exp">
      <div className="ex-left">
        <p className="kick"><span className="dot" />{s.copy.exportKicker}</p>
        <h2 className="ex-title">{rich(s.copy.exportTitle)}</h2>
        <p className="ex-sub">{s.copy.exportSub}</p>
      </div>
      <div className="sheetdlg" role="group" aria-label="Export dialog">
        <div className="sd-head"><b>Export</b><span>Sequence to you</span></div>
        <div className="sd-row"><label>Format</label>
          <div className="sd-seg">{FORMATS.map((f, i) => <button key={f} aria-pressed={fmtSel === i} tabIndex={thumb ? -1 : 0} onClick={() => { sfx.soft(); setFmt(i); }}>{f}</button>)}</div>
        </div>
        <div className="sd-row"><label htmlFor={thumb ? undefined : 'ex-who'}>File name</label>
          <div className="sd-field">{me}-x-<input id={thumb ? undefined : 'ex-who'} tabIndex={thumb ? -1 : 0} value={who} onChange={(e) => setWho(e.target.value)} placeholder="your-name" maxLength={30} spellCheck={false} />.mp4</div>
        </div>
        <div className="sd-row"><label>Destination</label>
          <div className="sd-field"><span className="sd-email">{reachLabel({ profile: d })}</span><button className="sd-copy" tabIndex={thumb ? -1 : 0} onClick={copy}>Copy</button></div>
        </div>
        <div className="sd-bar"><i style={{ width: `${pct}%` }} /></div>
        <div className="sd-foot">
          <div className="sd-links">{(d.socials || []).slice(0, 4).map((x) => <a key={x.label} href={x.url} target="_blank" rel="noopener noreferrer" tabIndex={thumb ? -1 : 0}>{x.label}</a>)}</div>
          <div className="sbs"><Ext href={d.resumeUrl}>Résumé</Ext><button className="sb pri" tabIndex={thumb ? -1 : 0} onClick={go}>{pct > 0 && pct < 100 ? `Rendering ${Math.round(pct)}%` : 'Export'}</button></div>
        </div>
      </div>
    </div>
  );
}

/* ───────── The Making Of: real source code, typed out ───────── */
const KW = /\b(const|let|var|function|return|if|else|for|while|export|import|from|new|async|await|of|in|default|try|catch|break|case|switch)\b/;
function tokens(line) {
  const out = []; let rest = line; let k = 0;
  const re = /(\/\/.*$|\/\*.*?\*\/|^\s*\*.*$)|('(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*")|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_$][\w$]*\b)/;
  while (rest) {
    const m = rest.match(re);
    if (!m) { out.push(<span key={k++}>{rest}</span>); break; }
    if (m.index) out.push(<span key={k++}>{rest.slice(0, m.index)}</span>);
    const [w, com, str, num, id] = m;
    const cls = com ? 'tk-c' : str ? 'tk-s' : num ? 'tk-n' : id && KW.test(id) ? 'tk-k' : id && /^[A-Z]/.test(id) ? 'tk-t' : id && rest[m.index + w.length] === '(' ? 'tk-f' : '';
    out.push(<span key={k++} className={cls}>{w}</span>);
    rest = rest.slice(m.index + w.length);
  }
  return out;
}
function Code({ s, thumb }) {
  const d = s.data;
  const lines = d.code.split('\n');
  const shown = useP((p) => (thumb ? lines.length : Math.min(lines.length, Math.ceil(Math.min(1, p / 0.72) * lines.length))));
  useCue(0.04, () => sfx.tick());
  return (
    <div className="sc sc-code">
      <div className="cd-text">
        <p className="kick"><span className="dot" />The Making Of · {String(s.n).padStart(2, '0')} of {String(s.of).padStart(2, '0')}</p>
        <h2>{d.title}</h2>
        <p className="cd-note">{d.note}</p>
      </div>
      <div className="cd-pane" aria-label={`Source of ${d.file}`}>
        <div className="cd-tabs"><i /><i /><i /><span>{d.file}</span></div>
        <pre>{lines.map((l, i) => (
          <div key={i} className={`cd-l ${i < shown ? 'on' : ''} ${i === shown - 1 && shown < lines.length ? 'cur' : ''}`}><b>{i + 1}</b><code>{tokens(l)}</code></div>
        ))}</pre>
      </div>
    </div>
  );
}
function Commits({ s, thumb }) {
  const list = s.data;
  const shown = useP((p) => (thumb ? list.length : Math.min(list.length, Math.floor(Math.min(1, p / 0.8) * list.length) + 1)));
  const max = Math.max(...list.map((c) => c.add + c.del), 1);
  const add = list.reduce((a, x) => a + x.add, 0);
  return (
    <div className="sc sc-log">
      <div className="lg-head">
        <p className="kick"><span className="dot" />The Making Of · build log</p>
        <h2>{list.length} commits, {add.toLocaleString('en-IN')} lines.</h2>
      </div>
      <div className="lg-term">
        <div className="lg-bar"><i /><i /><i /><span>~/takes $ git log --reverse --shortstat</span></div>
        <div className="lg-rows">
          {list.map((c, i) => (
            <div key={c.hash} className={`lg-row ${i < shown ? 'on' : ''}`}>
              <span className="lg-h">{c.hash}</span><span className="lg-d">{c.date}</span><span className="lg-m">{c.msg}</span>
              <span className="lg-st"><i className="a" style={{ width: `${(c.add / max) * 100}%` }} /><i className="r" style={{ width: `${(c.del / max) * 100}%` }} /></span>
              <span className="lg-n"><b>+{c.add}</b> <em>−{c.del}</em></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export const SCENES = { code: Code, commits: Commits, title: Title, chapter: Chapter, project: Project, job: Job, education: Education, toolkit: Toolkit, stats: Stats, channel: Channel, passion: Passion, video: Video, note: Note, contact: Contact };

export function Scene({ scene, format, captions = true, stats, thumb = false }) {
  const C = SCENES[scene.type];
  const f = format === '16:9' ? 'land' : 'port';
  return (
    <div className={`scene-root ${f} ${format === '9:16' ? 'tall' : ''} ${thumb ? 'is-thumb' : ''}`}>
      <C s={scene} f={f} captions={captions} stats={stats} thumb={thumb} />
    </div>
  );
}

export const FORMATS_SIZE = { '16:9': [1920, 1080], '4:5': [1080, 1350], '9:16': [1080, 1920] };
