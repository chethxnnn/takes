import { useRef, useState } from 'react';
import { I } from '../ui/Icons';
import { adminApi } from '../../lib/content';
import { availableRefs, visibleSequences } from '../../lib/sequence';
import { projectScript } from '../../lib/narrate';
import { sfx } from '../../lib/sound';

const COLORS = ['#cc785c', '#c48a5c', '#4f9e8f', '#6f8551', '#5a86b8', '#a0687b', '#3d3d3a'];

export function Field({ f, value, onChange, content, toast }) {
  const id = `f-${f.key}`;
  const common = { id, value: value ?? '', onChange: (e) => onChange(e.target.value) };
  let input;
  switch (f.type) {
    case 'textarea': input = <textarea {...common} rows={f.rows || 4} />; break;
    case 'number': input = <input {...common} type="number" inputMode="numeric" onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />; break;
    case 'url': input = <input {...common} type="url" placeholder="https://" />; break;
    case 'toggle': return (
      <div className="af af-row"><label htmlFor={id}>{f.label}</label>
        <button id={id} type="button" className="switch" role="switch" aria-checked={!!(value ?? f.def)} onClick={() => { const v = !(value ?? f.def); v ? sfx.toggleOn() : sfx.toggleOff(); onChange(v); }} />
      </div>
    );
    case 'select': input = <select {...common}>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>; break;
    case 'chapterSelect': input = <select {...common}>{(content.chapters || []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>; break;
    case 'sequenceSelect': input = <select {...common}>{visibleSequences(content).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>; break;
    case 'tags': input = <Tags value={value || []} onChange={onChange} id={id} />; break;
    case 'lines': input = <textarea id={id} rows={f.rows || 4} value={(value || []).join('\n')} onChange={(e) => onChange(e.target.value.split('\n'))} onBlur={(e) => onChange(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))} />; break;
    case 'voice': input = <VoiceField value={value || { url: '', duration: 0, cues: [] }} onChange={onChange} id={id} toast={toast} />; break;
    case 'image': input = <ImageField value={value || ''} onChange={onChange} id={id} toast={toast} />; break;
    case 'color': input = (
      <div className="af-colors">{COLORS.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={value === c} style={{ background: c }} onClick={() => { sfx.soft(); onChange(c); }} />)}
        <input type="color" value={value || '#cc785c'} onChange={(e) => onChange(e.target.value)} aria-label="Custom colour" /></div>
    ); break;
    case 'pairs': input = <Pairs f={f} value={value || []} onChange={onChange} />; break;
    case 'group': return (
      <fieldset className="af-group"><legend>{f.label}</legend>
        <div className={`af-grid ${f.flat ? 'wide' : ''}`}>{f.fields.map((sf) => <Field key={sf.key} f={sf} value={(value || {})[sf.key]} onChange={(v) => onChange({ ...(value || {}), [sf.key]: v })} content={content} toast={toast} />)}</div>
      </fieldset>
    );
    case 'scenes': input = <SceneRefs value={value || []} onChange={onChange} content={content} />; break;
    case 'narration': {
      // flat: `value` is the whole project draft, so the auto script can be previewed live.
      const auto = projectScript(value || {});
      const own = (value || {})[f.key] || '';
      input = (
        <div className="narr">
          <textarea id={id} rows={5} value={own} placeholder={auto} onChange={(e) => onChange(e.target.value)} />
          <div className="img-btns">
            {!own && <button type="button" className="btn" onClick={() => { sfx.soft(); onChange(auto); }}>Edit this script</button>}
            {own && <button type="button" className="btn ghost" onClick={() => { sfx.soft(); onChange(''); }}>Use the auto script</button>}
          </div>
        </div>
      );
      break;
    }
    default: input = <input {...common} type="text" />;
  }
  return (
    <div className={`af ${['textarea', 'tags', 'lines', 'image', 'pairs', 'scenes', 'narration', 'voice'].includes(f.type) ? 'wide' : ''}`}>
      <label htmlFor={id}>{f.label}</label>
      {input}
      {f.hint && <p className="af-hint">{f.hint}</p>}
    </div>
  );
}

function Tags({ value, onChange, id }) {
  const [draft, setDraft] = useState('');
  const add = (raw) => { const parts = raw.split(',').map((s) => s.trim()).filter(Boolean); if (parts.length) { onChange([...value, ...parts]); sfx.soft(); } setDraft(''); };
  return (
    <div className="tags" onClick={(e) => e.currentTarget.querySelector('input')?.focus()}>
      {value.map((t, i) => <span key={`${t}-${i}`} className="tag">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((_, j) => j !== i))}><I.close /></button></span>)}
      <input id={id} value={draft} placeholder={value.length ? '' : 'Type and press Enter'} onChange={(e) => { if (e.target.value.endsWith(',')) add(e.target.value); else setDraft(e.target.value); }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(draft); } else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1)); }} onBlur={() => draft && add(draft)} />
    </div>
  );
}

function ImageField({ value, onChange, id, toast }) {
  const file = useRef(null);
  const [busy, setBusy] = useState(false);
  const up = async (f) => {
    if (!f) return;
    setBusy(true);
    try { const url = await adminApi.upload(f); onChange(url); sfx.chime(); toast('Image uploaded'); } catch (e) { sfx.error(); toast(e.message); }
    setBusy(false);
  };
  return (
    <div className="img-field">
      <div className="img-prev" style={value ? { backgroundImage: `url("${value}")` } : undefined}>{!value && <I.upload />}</div>
      <div className="img-ctl">
        <input id={id} type="url" value={value.startsWith('data:') ? '(uploaded image)' : value} placeholder="Paste an image link" onChange={(e) => onChange(e.target.value)} />
        <div className="img-btns">
          <button type="button" className="btn" onClick={() => file.current?.click()} disabled={busy}><I.upload />{busy ? 'Uploading' : 'Upload'}</button>
          {value && <button type="button" className="btn ghost" onClick={() => onChange('')}>Remove</button>}
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => up(e.target.files?.[0])} />
      </div>
    </div>
  );
}

/** Read an audio file's length in the browser. */
function probe(url) {
  return new Promise((res) => {
    const a = new Audio(); a.preload = 'metadata';
    a.onloadedmetadata = () => res(Number.isFinite(a.duration) ? Math.round(a.duration * 100) / 100 : 0);
    a.onerror = () => res(0); a.src = url;
  });
}
function VoiceField({ value, onChange, id, toast }) {
  const file = useRef(null);
  const [busy, setBusy] = useState(false);
  const set = async (url, cues = []) => {
    const duration = url ? await probe(url) : 0;
    onChange({ url, duration, cues });
    if (url && !duration) toast('Could not read the audio length. Check the link.');
  };
  const up = async (f) => {
    if (!f) return;
    setBusy(true);
    try { const url = await adminApi.upload(f); await set(url, []); sfx.chime(); toast('Voice-over uploaded'); } catch (e) { sfx.error(); toast(e.message); }
    setBusy(false);
  };
  const cueText = (value.cues || []).join(', ');
  return (
    <div className="voice-field">
      <input id={id} type="url" value={value.url?.startsWith('data:') ? '(uploaded audio)' : value.url || ''} placeholder="Paste an MP3 link, or upload" onChange={(e) => onChange({ ...value, url: e.target.value })} onBlur={(e) => { if (e.target.value && !e.target.value.startsWith('(')) set(e.target.value, value.cues); }} />
      <div className="img-btns">
        <button type="button" className="btn" onClick={() => file.current?.click()} disabled={busy}><I.upload />{busy ? 'Uploading' : 'Upload audio'}</button>
        {value.url && <button type="button" className="btn ghost" onClick={() => onChange({ url: '', duration: 0, cues: [] })}>Remove</button>}
      </div>
      <input ref={file} type="file" accept="audio/*" hidden onChange={(e) => up(e.target.files?.[0])} />
      {value.url && <audio controls preload="metadata" src={value.url} className="voice-prev" />}
      {value.url && <p className="af-hint">{value.duration ? `${value.duration.toFixed(1)} s. The clip lasts this long plus a breath.` : 'Length unknown.'}</p>}
      {value.url && (
        <label className="af sub"><span>Caption cues (seconds, one per sentence)</span>
          <input type="text" value={cueText} placeholder="Optional. Filled in by the voice pack import." onChange={(e) => onChange({ ...value, cues: e.target.value.split(',').map((x) => parseFloat(x)).filter((x) => Number.isFinite(x)) })} />
        </label>
      )}
    </div>
  );
}

function Pairs({ f, value, onChange }) {
  const set = (i, k, v) => onChange(value.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div className="pairs">
      {value.map((x, i) => (
        <div className="pair" key={i}>
          <input value={x[f.a] || ''} placeholder={f.aLabel} onChange={(e) => set(i, f.a, e.target.value)} aria-label={f.aLabel} />
          <input value={x[f.b] || ''} placeholder={f.bLabel} onChange={(e) => set(i, f.b, e.target.value)} aria-label={f.bLabel} />
          <button type="button" className="icon-btn" aria-label="Remove" onClick={() => onChange(value.filter((_, j) => j !== i))}><I.close /></button>
        </div>
      ))}
      <button type="button" className="btn ghost add-line" onClick={() => onChange([...value, { [f.a]: '', [f.b]: '' }])}><I.plus />Add link</button>
    </div>
  );
}

function SceneRefs({ value, onChange, content }) {
  const refs = availableRefs(content);
  const name = (r) => refs.find(([k]) => k === r)?.[1] || `Missing: ${r}`;
  const move = (i, d) => { const j = i + d; if (j < 0 || j >= value.length) return; const n = [...value]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); sfx.soft(); };
  return (
    <div className="refs">
      <ol>
        {value.map((r, i) => (
          <li key={`${r}-${i}`}>
            <span className="ref-n num">{String(i + 1).padStart(2, '0')}</span>
            <span className={`ref-name ${name(r).startsWith('Missing') ? 'bad' : ''}`}>{name(r)}</span>
            <button type="button" className="icon-btn" aria-label="Move up" onClick={() => move(i, -1)}><I.up /></button>
            <button type="button" className="icon-btn" aria-label="Move down" onClick={() => move(i, 1)}><I.down /></button>
            <button type="button" className="icon-btn" aria-label="Remove" onClick={() => onChange(value.filter((_, j) => j !== i))}><I.close /></button>
          </li>
        ))}
      </ol>
      <select value="" onChange={(e) => { if (e.target.value) { onChange([...value, e.target.value]); sfx.soft(); } }} aria-label="Add a clip">
        <option value="">Add a clip…</option>
        {refs.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
    </div>
  );
}
