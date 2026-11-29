import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { adminApi, MODE, DEMO_PASSCODE, DEMO_ALLOWED, useContent, seed, getSupabase } from '../../lib/content';
import { SECTIONS, GROUPS } from './schema';
import { Field } from './Fields';
import { I, Wordmark } from '../ui/Icons';
import { sfx, unlockAudio } from '../../lib/sound';
import { useToast } from '../../App';
import { writtenNarration } from '../../lib/narrate';

const byKey = Object.fromEntries(SECTIONS.map((s) => [s.key, s]));
const clone = (x) => JSON.parse(JSON.stringify(x));
const newId = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

function useSave() {
  const { raw: content, replaceLocal, source } = useContent();
  const toast = useToast();
  return async (key, data, msg = 'Saved') => {
    try {
      const next = await adminApi.saveSection(key, data, content, source);
      replaceLocal(next);
      sfx.chime(); toast(msg);
      return true;
    } catch (e) { sfx.error(); toast(e.message); return false; }
  };
}

/* ───────── Login ───────── */
function Login({ onIn }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState('password');
  const [code, setCode] = useState('');
  const submit = async (e) => {
    e.preventDefault(); unlockAudio(); setBusy(true); setErr('');
    try {
      if (step === 'code') { await adminApi.verifyCode(code); sfx.chime(); onIn(); }
      else { const r = await adminApi.login(u, p); if (r === 'mfa') { setStep('code'); sfx.soft(); } else { sfx.chime(); onIn(); } }
    } catch (x) { sfx.error(); setErr(x.message); }
    setBusy(false);
  };
  return (
    <div className="adm-login">
      <motion.form className="login-card" onSubmit={submit} initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', bounce: 0, duration: 0.5 }}>
        <Wordmark size="lg" />
        <h1>Admin</h1>
        <p className="login-sub">Edit every clip, line and number on the site. Changes go live instantly.</p>
        {step === 'code' ? (
          <label className="af"><span>6-digit code from your authenticator app</span><input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} autoFocus /></label>
        ) : (
          <>
            {MODE === 'supabase' && <label className="af"><span>Email</span><input type="email" value={u} onChange={(e) => setU(e.target.value)} autoComplete="email" autoFocus /></label>}
            <label className="af"><span>{MODE === 'supabase' ? 'Password' : 'Passcode'}</span><input type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" autoFocus={MODE !== 'supabase'} /></label>
          </>
        )}
        {err && <p className="login-err" role="alert">{err}</p>}
        <button className="btn primary login-go" disabled={busy}>{busy ? 'Checking' : step === 'code' ? 'Verify' : 'Sign in'}</button>
        {MODE === 'local' && (DEMO_ALLOWED ? <p className="login-demo">Demo mode. No server is connected, so edits are saved in this browser only. Passcode: <b>{DEMO_PASSCODE}</b></p> : <p className="login-demo">The admin needs Supabase. Add the two VITE_SUPABASE variables in Vercel and redeploy.</p>)}
        <Link className="login-back" to="/">Back to the site</Link>
      </motion.form>
    </div>
  );
}

/* ───────── List section ───────── */
function ListSection({ sec }) {
  const { raw: content } = useContent();
  const save = useSave();
  const items = content[sec.key] || [];
  const [editing, setEditing] = useState(null); // { index, draft }
  const [confirm, setConfirm] = useState(null);
  const toast = useToast();

  const persist = (next, msg) => save(sec.key, next, msg);
  const move = (i, d) => { const j = i + d; if (j < 0 || j >= items.length) return; const n = clone(items); [n[i], n[j]] = [n[j], n[i]]; sfx.soft(); persist(n, 'Order saved'); };
  const toggleVis = (i) => { const n = clone(items); n[i].visible = n[i].visible === false; n[i].visible ? sfx.toggleOn() : sfx.toggleOff(); persist(n, n[i].visible ? 'Now visible' : 'Hidden from the site'); };
  const add = () => {
    sfx.sheet();
    const draft = { id: newId(sec.prefix), visible: true };
    sec.fields.forEach((f) => { if (draft[f.key] === undefined) draft[f.key] = f.type === 'tags' || f.type === 'lines' || f.type === 'scenes' || f.type === 'pairs' ? [] : f.type === 'toggle' ? (f.def ?? false) : f.type === 'select' ? f.options[0][0] : ''; });
    setEditing({ index: -1, draft });
  };
  const commit = async () => {
    const n = clone(items);
    if (editing.index === -1) n.push(editing.draft); else n[editing.index] = editing.draft;
    if (await persist(n, editing.index === -1 ? 'Added' : 'Saved')) setEditing(null);
  };
  const remove = async (i) => { const n = items.filter((_, j) => j !== i); if (await persist(n, 'Deleted')) setConfirm(null); };

  return (
    <div className="adm-sec">
      <header className="adm-head">
        <div><h2>{sec.label}</h2><p>{sec.blurb}</p></div>
        <button className="btn primary" onClick={add}><I.plus />Add</button>
      </header>
      <div className="rows">
        <AnimatePresence initial={false}>
          {items.map((x, i) => (
            <motion.div key={x.id || i} className={`row ${x.visible === false ? 'off' : ''}`} layout transition={{ type: 'spring', bounce: 0, duration: 0.35 }}>
              <span className="row-n num">{String(i + 1).padStart(2, '0')}</span>
              {sec.thumb && <span className="row-th" style={sec.thumb(x) ? { backgroundImage: `url("${sec.thumb(x)}")` } : undefined} />}
              <button className="row-main" onClick={() => { sfx.sheet(); setEditing({ index: i, draft: clone(x) }); }}>
                <b>{sec.title(x) || 'Untitled'}</b><span>{sec.sub?.(x)}</span>
              </button>
              <div className="row-act">
                <button className="icon-btn" aria-label={x.visible === false ? 'Show on site' : 'Hide from site'} title={x.visible === false ? 'Hidden' : 'Visible'} onClick={() => toggleVis(i)}>{x.visible === false ? <I.eyeOff /> : <I.eye />}</button>
                <button className="icon-btn" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}><I.up /></button>
                <button className="icon-btn" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}><I.down /></button>
                <button className="icon-btn danger" aria-label="Delete" onClick={() => { sfx.soft(); setConfirm(i); }}><I.trash /></button>
              </div>
              <AnimatePresence>
                {confirm === i && (
                  <motion.div className="confirm" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.15 }}>
                    <span>Delete “{sec.title(x)}”? This cannot be undone.</span>
                    <button className="btn" onClick={() => setConfirm(null)}>Cancel</button>
                    <button className="btn primary danger" onClick={() => remove(i)}>Delete</button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
        {!items.length && <div className="rows-empty">Nothing here yet. Add the first one.</div>}
      </div>

      <AnimatePresence>
        {editing && (
          <>
            <motion.div className="adm-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditing(null)} />
            <motion.aside className="adm-sheet" role="dialog" aria-label={`Edit ${sec.label}`} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', bounce: 0, duration: 0.42 }}>
              <header><b>{editing.index === -1 ? `New ${sec.label.toLowerCase().replace(/s$/, '')}` : sec.title(editing.draft) || 'Edit'}</b><button className="icon-btn" aria-label="Close" onClick={() => setEditing(null)}><I.close /></button></header>
              <div className="adm-form" data-scroll>
                {sec.fields.map((f) => <Field key={f.key} f={f} value={f.flat ? editing.draft : editing.draft[f.key]} onChange={(v) => setEditing((e) => ({ ...e, draft: { ...e.draft, [f.key]: v } }))} content={content} toast={toast} />)}
              </div>
              <footer><button className="btn" onClick={() => setEditing(null)}>Cancel</button><button className="btn primary" onClick={commit}><I.check />Save</button></footer>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────── Single section ───────── */
function SingleSection({ sec }) {
  const { raw: content } = useContent();
  const save = useSave();
  const toast = useToast();
  const [draft, setDraft] = useState(() => clone(content[sec.key]));
  const base = useRef(JSON.stringify(content[sec.key]));
  useEffect(() => { base.current = JSON.stringify(content[sec.key]); setDraft(clone(content[sec.key])); }, [sec.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(draft) !== base.current;
  const commit = async () => { if (await save(sec.key, draft)) base.current = JSON.stringify(draft); setDraft((d) => ({ ...d })); };
  return (
    <div className="adm-sec">
      <header className="adm-head"><div><h2>{sec.label}</h2><p>{sec.blurb}</p></div></header>
      <div className="adm-card"><div className="adm-form inline">{sec.fields.map((f) => <Field key={f.key} f={f} value={f.flat ? draft : draft[f.key]} onChange={(v) => setDraft((d) => (f.flat ? { ...d, ...v } : { ...d, [f.key]: v }))} content={content} toast={toast} />)}</div></div>
      <div className="savebar-wrap"><AnimatePresence>
        {dirty && (
          <motion.div className="savebar" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.4 }}>
            <span>You have unsaved changes</span>
            <button className="btn" onClick={() => { sfx.soft(); setDraft(JSON.parse(base.current)); }}>Discard</button>
            <button className="btn primary" onClick={commit}><I.check />Save changes</button>
          </motion.div>
        )}
      </AnimatePresence></div>
    </div>
  );
}

/* ───────── Backup ───────── */
function Backup() {
  const { raw: content, replaceLocal } = useContent();
  const toast = useToast();
  const file = useRef(null);
  const download = () => {
    // Projects saved before narration existed get their written script in the backup, so the voice tool reads the same words.
    const out = { ...content, projects: (content.projects || []).map((p) => (p.narration === undefined && writtenNarration(p.id) ? { ...p, narration: writtenNarration(p.id) } : p)) };
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `takes-content-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    sfx.chime(); toast('Backup downloaded');
  };
  const restore = async (f) => {
    if (!f) return;
    try { const data = JSON.parse(await f.text()); const n = await adminApi.saveAll(data); replaceLocal(n); sfx.chime(); toast('Content restored'); } catch (e) { sfx.error(); toast(e.message || 'That file is not a Takes backup.'); }
  };
  const pack = useRef(null);
  const importPack = async (f) => {
    if (!f) return;
    try {
      const vp = JSON.parse(await f.text());
      let hit = 0;
      const link = (list) => list.map((c) => { const v = vp[c.id]; if (!v) return c; hit++; return { ...c, voice: { url: v.url, duration: v.duration, cues: v.cues || [] } }; });
      const chapters = link(content.chapters); const ch = hit;
      const projects = link(content.projects); const pj = hit - ch;
      if (!hit) throw new Error('No chapter or project ids in that file match your content.');
      let n = await adminApi.saveSection('chapters', chapters, content);
      n = await adminApi.saveSection('projects', projects, n);
      replaceLocal(n); sfx.chime(); toast(`Voice-over linked to ${ch} chapters and ${pj} projects`);
    } catch (e) { sfx.error(); toast(e.message || 'That is not a voice pack.'); }
  };
  const reset = async () => {
    if (MODE === 'local') { replaceLocal(adminApi.resetLocal()); sfx.toggleOff(); toast('Back to the original content'); return; }
    // Keep voice-overs that are already linked, so a reset never silences the edit.
    const voices = Object.fromEntries((content.chapters || []).filter((c) => c.voice?.url).map((c) => [c.id, c.voice]));
    const fresh = { ...seed, chapters: seed.chapters.map((c) => (voices[c.id] ? { ...c, voice: voices[c.id] } : c)) };
    try { const n = await adminApi.saveAll(fresh); replaceLocal(n); toast('Server content reset'); } catch (e) { toast(e.message); }
  };
  return (
    <div className="adm-sec">
      <header className="adm-head"><div><h2>Backup</h2><p>Download everything as one JSON file, restore it later, or move it between demo mode and Supabase. On a fresh Supabase project, Reset loads the starting content.</p></div></header>
      <div className="backup-grid">
        <div className="adm-card bk"><I.export /><b>Download a backup</b><p>Every section, as a single file.</p><button className="btn primary" onClick={download}>Download JSON</button></div>
        <div className="adm-card bk"><I.upload /><b>Restore from a file</b><p>Replaces all content with the file.</p><button className="btn" onClick={() => file.current?.click()}>Choose file</button><input ref={file} type="file" accept="application/json" hidden onChange={(e) => restore(e.target.files?.[0])} /></div>
        <div className="adm-card bk"><I.soundOn /><b>Import a voice pack</b><p>The voice-pack.json made by the voice tool. Links every chapter's and project's audio and caption timing at once.</p><button className="btn" onClick={() => pack.current?.click()}>Choose voice-pack.json</button><input ref={pack} type="file" accept="application/json" hidden onChange={(e) => importPack(e.target.files?.[0])} /></div>
        <div className="adm-card bk"><I.trash /><b>Reset to original</b><p>{MODE === 'local' ? 'Forget the edits saved in this browser.' : 'Overwrite Supabase with the starting content.'}</p><button className="btn ghost danger-t" onClick={reset}>Reset</button></div>
      </div>
    </div>
  );
}

/* ───────── Time capsule inbox ───────── */
function Capsules() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [peek, setPeek] = useState(false);
  useEffect(() => {
    if (MODE !== 'supabase') { setErr('Time capsule notes are stored in Supabase. In demo mode they arrive by email instead.'); return; }
    getSupabase().then((sb) => sb.from('capsules').select('*').order('created_at', { ascending: false })).then(({ data, error }) => {
      if (error) setErr(/relation|does not exist|schema cache/i.test(error.message) ? 'Run supabase/extras.sql once in the Supabase SQL editor to switch on the time capsule and the reaction heatmap.' : error.message);
      else setRows(data || []);
    });
  }, []);
  const today = new Date().toISOString().slice(0, 10);
  const due = (rows || []).filter((r) => r.opens_at <= today);
  const sealed = (rows || []).filter((r) => r.opens_at > today);
  return (
    <div className="adm-sec">
      <header className="adm-head"><div><h2>Time capsule</h2><p>Notes visitors left for you, sealed until the date they picked. Opened notes show in full; sealed ones stay sealed unless you peek.</p></div>
        {sealed.length > 0 && <button className="btn ghost" onClick={() => setPeek((v) => !v)}>{peek ? 'Seal them again' : `Peek at ${sealed.length} sealed`}</button>}</header>
      {err && <p className="adm-note">{err}</p>}
      {rows && !rows.length && <p className="adm-note">No notes yet. Visitors find the time capsule at the end of the film and in the ⌘K palette.</p>}
      <div className="caps-list">
        {[...due, ...(peek ? sealed : [])].map((r) => (
          <div key={r.id} className="adm-card cap-row"><div className="cap-meta"><b>{r.name || 'Anonymous'}</b>{r.company && <span>{r.company}</span>}<em>Left {new Date(r.created_at).toLocaleDateString('en-IN')} · opens {r.opens_at}</em></div><p>{r.note}</p></div>
        ))}
        {!peek && sealed.map((r) => <div key={r.id} className="adm-card cap-row sealed"><div className="cap-meta"><b>Sealed</b><em>Opens {r.opens_at}</em></div></div>)}
      </div>
    </div>
  );
}

/* ───────── Audience wall: every name, with a Hide switch ───────── */
function Names() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const load = () => getSupabase().then((sb) => sb.from('audience').select('*').order('created_at', { ascending: false }).limit(500)).then(({ data, error }) => {
    if (error) setErr(/relation|does not exist|schema cache/i.test(error.message) ? 'Run supabase/extras.sql once in the Supabase SQL editor to switch on the audience wall.' : error.message);
    else {
      const latest = new Map(); (data || []).forEach((r) => { if (!latest.has(r.booking)) latest.set(r.booking, { ...r, hidden: (data || []).some((x) => x.booking === r.booking && x.hidden) }); });
      setRows([...latest.values()]);
    }
  });
  useEffect(() => { if (MODE !== 'supabase') setErr('The audience wall is stored in Supabase. In demo mode each browser only sees its own ticket.'); else load(); }, []);
  const [words, setWords] = useState([]); const [word, setWord] = useState('');
  const loadWords = () => getSupabase().then((sb) => sb.from('name_blocklist').select('word').order('word')).then(({ data, error }) => { if (!error) setWords((data || []).map((w) => w.word)); });
  useEffect(() => { if (MODE === 'supabase') loadWords(); }, []);
  const addWord = async () => {
    const w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (w.length < 2) { setErr('A blocked word needs at least two letters, a to z.'); return; }
    const sb = await getSupabase();
    const { error } = await sb.from('name_blocklist').insert({ word: w });
    if (error && !/duplicate/i.test(error.message)) setErr(error.message); else { setWord(''); setErr(''); loadWords(); }
  };
  const dropWord = async (w) => { const sb = await getSupabase(); const { error } = await sb.from('name_blocklist').delete().eq('word', w); if (error) setErr(error.message); else loadWords(); };
  const toggle = async (r) => {
    const sb = await getSupabase();
    const { error } = await sb.from('audience').update({ hidden: !r.hidden }).eq('booking', r.booking);
    if (error) setErr(error.message); else load();
  };
  return (
    <div className="adm-sec">
      <header className="adm-head"><div><h2>Audience wall</h2><p>First names from cinema tickets. Rude names are blocked twice, in the browser and in the database; anything else you do not want shown, hide here and it disappears everywhere at once. Add your own words below to block them for good.</p></div></header>
      {err && <p className="adm-note">{err}</p>}
      {MODE === 'supabase' && (
        <div className="adm-card blk">
          <b>Your blocked words</b>
          <p>Any name containing one of these is refused, in the browser as people type and in the database. Letters a to z only; leetspeak like 0 for o is caught automatically.</p>
          <div className="blk-row"><input value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addWord(); }} placeholder="Add a word" aria-label="Word to block" maxLength={24} /><button className="btn" onClick={addWord}>Block</button></div>
          <div className="blk-words">{words.length ? words.map((w) => <span key={w}>{w}<button onClick={() => dropWord(w)} aria-label={`Unblock ${w}`}>×</button></span>) : <em>None yet. The built-in list already covers English, Hindi, Hinglish and Kannada.</em>}</div>
        </div>
      )}
      {rows && !rows.length && <p className="adm-note">No tickets yet.</p>}
      <div className="caps-list">
        {(rows || []).map((r) => (
          <div key={r.booking} className={`adm-card cap-row ${r.hidden ? 'sealed' : ''}`}>
            <div className="cap-meta"><b>{r.name || 'Removed by the visitor'}</b><span>{r.film} · seat {r.seat || 'free'}</span><em>{new Date(r.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</em>
              {r.name && <button className="btn ghost" onClick={() => toggle(r)}>{r.hidden ? 'Show' : 'Hide'}</button>}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────── Security ───────── */
function Security() {
  const toast = useToast();
  const [factors, setFactors] = useState(null);
  const [enroll, setEnroll] = useState(null);
  const [code, setCode] = useState('');
  const [usage, setUsage] = useState(null);
  const [err, setErr] = useState('');
  const refresh = () => adminApi.mfa.status().then(setFactors).catch((e) => setErr(e.message));
  useEffect(() => { if (MODE !== 'supabase') return; refresh(); adminApi.usage().then(setUsage).catch((e) => setErr(e.message)); }, []);
  if (MODE !== 'supabase') return <div className="adm-sec"><header className="adm-head"><div><h2>Security</h2><p>Two-step sign-in and usage need Supabase. Demo mode keeps edits in this browser only.</p></div></header></div>;
  const start = async () => { setErr(''); try { setEnroll(await adminApi.mfa.start()); } catch (e) { setErr(e.message); } };
  const finish = async () => { setErr(''); try { await adminApi.mfa.finish(enroll.id, code); setEnroll(null); setCode(''); sfx.chime(); toast('Two-step sign-in is on'); refresh(); } catch (e) { sfx.error(); setErr(e.message); } };
  const remove = async (id) => { if (!confirmRemove()) return; try { await adminApi.mfa.remove(id); toast('Authenticator removed'); refresh(); } catch (e) { setErr(e.message); } };
  const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;
  return (
    <div className="adm-sec">
      <header className="adm-head"><div><h2>Security</h2><p>Protect the admin with a second step, and keep an eye on what visitors write.</p></div></header>
      {err && <p className="adm-note" role="alert">{err}</p>}
      <div className="adm-card sec-card">
        <b>Two-step sign-in</b>
        {factors && factors.length ? (
          <>
            <p>On. Signing in needs your password and a code from your authenticator app. Every admin change in the database also requires it.</p>
            {factors.map((f) => <div key={f.id} className="sec-row"><span>{f.friendly_name || 'Authenticator'}</span><button className="btn ghost" onClick={() => remove(f.id)}>Remove</button></div>)}
          </>
        ) : enroll ? (
          <>
            <p>Scan this with Google Authenticator, Microsoft Authenticator or 1Password, then type the 6-digit code it shows.</p>
            <img className="sec-qr" src={enroll.qr} alt="QR code for your authenticator app" width="180" height="180" />
            <p className="sec-secret">Can't scan? Enter this key: <code>{enroll.secret}</code></p>
            <div className="blk-row"><input inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" aria-label="Code from your authenticator app" /><button className="btn primary" onClick={finish}>Turn on</button></div>
          </>
        ) : (
          <>
            <p>Off. Anyone with your password can edit the site. Turn this on so a stolen password is not enough.</p>
            <button className="btn primary" onClick={start} disabled={!factors}>Set up two-step sign-in</button>
          </>
        )}
      </div>
      <div className="adm-card sec-card">
        <b>What visitors have written</b>
        {usage ? <p>Database {mb(usage.db_bytes)} of the free 500 MB · {usage.reactions} reactions · {usage.capsules} time-capsule notes · {usage.audience} audience entries · {usage.writes_today} writes in the last 24 hours. Each visitor is limited to a few writes a minute and a daily cap.</p> : <p>Loading…</p>}
      </div>
      <div className="adm-card sec-card">
        <b>Check once in Supabase</b>
        <p>Authentication, Sign In / Providers: “Allow new users to sign up” off. Authentication, Attack Protection: leaked-password protection on. These live in the Supabase dashboard, not here.</p>
      </div>
    </div>
  );
}
const confirmRemove = () => window.confirm('Remove this authenticator? Signing in will need only your password until you set it up again.');

/* ───────── Shell ───────── */
function SectionRoute() {
  const { key } = useParams();
  const sec = byKey[key];
  if (!sec) return <Navigate to="/admin/profile" replace />;
  return sec.kind === 'list' ? <ListSection key={key} sec={sec} /> : <SingleSection key={key} sec={sec} />;
}

function Shell({ onOut }) {
  const nav = useNavigate();
  const { status, raw } = useContent();
  const [menu, setMenu] = useState(false);
  const signOut = () => { adminApi.logout(); sfx.close(); onOut(); nav('/admin/login'); };
  return (
    <div className="adm">
      <aside className={`adm-side ${menu ? 'open' : ''}`}>
        <div className="adm-brand"><Wordmark name={raw.settings?.appName || 'Takes'} size="sm" /><span className="adm-tag">Admin</span></div>
        <nav onClick={() => setMenu(false)}>
          {GROUPS.map((g) => (
            <div key={g} className="adm-group">
              <div className="adm-gh">{g}</div>
              {SECTIONS.filter((s) => s.group === g).map((s) => { const Ico = I[s.icon] || I.edits; return <NavLink key={s.key} to={`/admin/${s.key}`} onClick={() => sfx.soft()}><Ico />{s.label}</NavLink>; })}
            </div>
          ))}
          <div className="adm-group"><div className="adm-gh">Data</div><NavLink to="/admin/capsules" onClick={() => sfx.soft()}><I.calendar />Time capsule</NavLink><NavLink to="/admin/names" onClick={() => sfx.soft()}><I.user />Audience wall</NavLink><NavLink to="/admin/backup" onClick={() => sfx.soft()}><I.copy />Backup</NavLink><NavLink to="/admin/security" onClick={() => sfx.soft()}><I.lock />Security</NavLink></div>
        </nav>
        <div className="adm-mode">
          <span className={`mode-dot ${MODE === 'supabase' ? (status === 'live' ? 'ok' : 'warn') : 'demo'}`} />
          <div><b>{MODE === 'supabase' ? (status === 'live' ? 'Supabase connected' : 'Supabase unreachable') : 'Demo mode'}</b><span>{MODE === 'supabase' ? 'Edits are live for everyone' : 'Edits save to this browser'}</span></div>
        </div>
      </aside>
      <div className="adm-main">
        <header className="adm-top">
          <button className="icon-btn adm-burger" aria-label="Menu" onClick={() => setMenu((m) => !m)}><I.sidebar /></button>
          <div className="adm-top-r">
            <a className="btn ghost" href={import.meta.env.VITE_ROUTER === 'hash' ? '#/' : '/'} target="_blank" rel="noopener noreferrer"><I.eye />View site</a>
            <button className="btn" onClick={signOut}><I.logout />Sign out</button>
          </div>
        </header>
        <div className="adm-scroll" data-scroll>
          <Routes>
            <Route path="backup" element={<Backup />} />
            <Route path="security" element={<Security />} />
            <Route path="capsules" element={<Capsules />} />
            <Route path="names" element={<Names />} />
            <Route path=":key" element={<SectionRoute />} />
            <Route path="*" element={<Navigate to="profile" replace />} />
          </Routes>
        </div>
      </div>
      {menu && <div className="adm-menu-scrim" onClick={() => setMenu(false)} />}
    </div>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState(null);
  const [full, setFull] = useState(MODE === 'local');
  const [loadErr, setLoadErr] = useState('');
  const { loadAdmin } = useContent();
  useEffect(() => { adminApi.verify().then(setAuthed); }, []);
  // Edit only the full copy (hidden items included), never the visitors' cleaned copy.
  useEffect(() => { if (authed && !full) loadAdmin().then(() => setFull(true)).catch((e) => setLoadErr(e.message)); }, [authed]); // eslint-disable-line react-hooks/exhaustive-deps
  // Keep the admin out of search engines.
  useEffect(() => {
    let m = document.querySelector('meta[name="robots"]'); const made = !m;
    if (made) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); }
    const before = m.content; m.content = 'noindex, nofollow';
    return () => { if (made) m.remove(); else m.content = before; };
  }, []);
  useEffect(() => { document.body.classList.add('admin-mode'); return () => document.body.classList.remove('admin-mode'); }, []);
  const routes = useMemo(() => (
    <Routes>
      <Route path="login" element={authed ? <Navigate to="/admin/profile" replace /> : <Login onIn={() => setAuthed(true)} />} />
      <Route path="*" element={authed ? <Shell onOut={() => setAuthed(false)} /> : <Navigate to="/admin/login" replace />} />
    </Routes>
  ), [authed]);
  if (authed === null) return <div className="adm-boot" />;
  if (authed && !full) return <div className="adm-boot">{loadErr && <p className="adm-note" role="alert">Could not load your content: {loadErr}. Run supabase/hardening.sql, then sign in again.</p>}</div>;
  return routes;
}
