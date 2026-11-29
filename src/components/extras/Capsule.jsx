import { useState } from 'react';
import { useContent, publicInsert } from '../../lib/content';
import { guest } from '../../lib/guest';
import { sfx } from '../../lib/sound';
import Modal from './Modal';
import { reach, hasEmail } from '../../lib/guest';

const WHEN = [['3m', 'In 3 months', 90], ['1y', 'In a year', 365], ['5y', 'In five years', 1826]];

/**
 * The time capsule. A visitor leaves a note that is sealed until a date they pick.
 * With Supabase set up (supabase/extras.sql) it lands in a write-only table that only
 * the admin can read; otherwise it opens as an email, scheduled in the subject line.
 */
export default function Capsule({ onClose }) {
  const { content: c } = useContent();
  const g = guest();
  const first = c._facts?.firstName || 'him';
  const [name, setName] = useState(g.name || '');
  const [note, setNote] = useState('');
  const [when, setWhen] = useState('1y');
  const [state, setState] = useState('write'); // write | sealing | sealed
  const opens = () => { const d = new Date(); d.setDate(d.getDate() + WHEN.find((w) => w[0] === when)[2]); return d; };
  const seal = async () => {
    if (!note.trim()) return;
    setState('sealing'); sfx.tap();
    const at = opens();
    const ok = await publicInsert('capsules', { name: name.trim().slice(0, 60) || null, note: note.trim().slice(0, 1200), opens_at: at.toISOString().slice(0, 10), company: g.company || null });
    if (!ok) {
      const d = at.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
      if (hasEmail(c)) location.href = reach(c, `Time capsule: open on ${d}`, `${note.trim()}\n\n${name.trim()}`);
      else { try { await navigator.clipboard.writeText(`Time capsule, open on ${d}:\n\n${note.trim()}\n\n${name.trim()}`); } catch { /* ignore */ } window.open(reach(c), '_blank', 'noopener'); }
    }
    setTimeout(() => { sfx.chime(); setState(ok ? 'sealed' : 'mailed'); }, 900);
  };
  const date = opens().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <Modal onClose={onClose} title="Time capsule" kicker={`A note for ${first}, opened later`} className="cap">
      {state !== 'sealed' && state !== 'mailed' ? (
        <div className={`cap-body ${state}`}>
          <p className="cap-lede">Write something {first} reads on a date you choose: a prediction, a dare, a question for his future self. He promises not to peek.</p>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1200} rows={5} placeholder={`Dear ${first} of ${opens().getFullYear()},`} aria-label="Your note" />
          <div className="cap-when" role="radiogroup" aria-label="When to open">
            {WHEN.map(([k, label]) => <button key={k} type="button" role="radio" aria-checked={when === k} className={when === k ? 'on' : ''} onClick={() => { sfx.soft(); setWhen(k); }}>{label}</button>)}
          </div>
          <div className="cap-row">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Your name (optional)" aria-label="Your name" />
            <button type="button" className="btn primary" disabled={!note.trim() || state === 'sealing'} onClick={seal}>{state === 'sealing' ? 'Sealing…' : `Seal until ${date}`}</button>
          </div>
        </div>
      ) : (
        <div className="cap-done">
          <svg viewBox="0 0 120 90" aria-hidden="true"><rect x="10" y="20" width="100" height="62" rx="6" fill="#efe9de" stroke="#141413" strokeWidth="2.5" /><path d="M10 26 60 58 110 26" fill="none" stroke="#141413" strokeWidth="2.5" /><circle cx="60" cy="58" r="11" fill="#cc785c" stroke="#141413" strokeWidth="2.5" /><path d="M55 58h10M60 53v10" stroke="#fffefb" strokeWidth="2.5" /></svg>
          <b>{state === 'sealed' ? `Sealed. It opens on ${date}.` : 'Your mail app has the note ready.'}</b>
          <span>{state === 'sealed' ? `${first} will read it then, not before.` : `Press send and it is sealed. The opening date is in the subject line.`}</span>
          <button type="button" className="btn" onClick={onClose}>Close</button>
        </div>
      )}
    </Modal>
  );
}
