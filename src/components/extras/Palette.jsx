import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useContent } from '../../lib/content';
import { buildScenes, visibleSequences } from '../../lib/sequence';
import { cmd, getNow, ui } from '../../lib/bus';
import { prefs, toggleSound } from '../../lib/prefs';
import { visits } from '../../lib/visits';
import { bookingHref, hasEmail, reach, reachLabel } from '../../lib/guest';
import { sfx } from '../../lib/sound';
import { useToast } from '../../App';
import { FORMATS } from '../read/Formats';
import { I } from '../ui/Icons';
import Modal from './Modal';

/** Fuzzy match: every typed letter in order, with a bonus for word starts and runs. */
function score(text, q) {
  if (!q) return 1;
  const t = text.toLowerCase(); let i = 0; let s = 0; let run = 0;
  for (const ch of q.toLowerCase()) {
    if (ch === ' ') continue;
    const j = t.indexOf(ch, i);
    if (j < 0) return 0;
    run = j === i ? run + 1 : 0;
    s += 1 + run * 2 + (j === 0 || t[j - 1] === ' ' ? 3 : 0) - Math.min(3, (j - i) * 0.1);
    i = j + 1;
  }
  return s + (t.startsWith(q.toLowerCase()) ? 10 : 0);
}

export default function Palette({ onClose }) {
  const { content: c } = useContent();
  const nav = useNavigate();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [k, setK] = useState(0);
  const list = useRef(null);
  useEffect(() => { visits.award('palette'); }, []);

  const items = useMemo(() => {
    const go = (to) => () => nav(to);
    const seqs = visibleSequences(c);
    const at = (seqId, type, id) => {
      const seq = seqs.find((s) => s.id === seqId); if (!seq) return null;
      const sc = buildScenes(c, seq).find((s) => s.type === type && s.data.id === id);
      return sc ? `/edit/${seq.id}?t=${(sc.start + 0.01).toFixed(2)}` : null;
    };
    const inEditor = getNow()?.where === 'editor';
    const out = [
      ...seqs.map((s) => ({ g: 'Edits', label: s.name, hint: s.logline, icon: I.edits, run: go(`/edit/${s.id}`) })),
      ...c.chapters.filter((x) => x.visible !== false).map((x) => ({ g: 'Chapters', label: x.title, hint: x.when, icon: I.book, run: go(at('origin', 'chapter', x.id) || '/edit/origin') })),
      ...c.projects.filter((x) => x.visible !== false).map((x) => ({ g: 'Projects', label: x.title, hint: x.subtitle, icon: I.layers, run: go(at('work', 'project', x.id) || '/edit/work') })),
      { g: 'Watch', label: 'The film', hint: 'Book a seat at the cinema', icon: I.film, run: go('/cinema') },
      { g: 'Watch', label: 'The trailer', hint: 'Under a minute', icon: I.film, run: go('/cinema?trailer=1') },
      { g: 'Watch', label: 'The Making Of', hint: 'Code and commits, as an edit', icon: I.edits, run: go('/edit/making') },
      { g: 'Watch', label: 'Multiverse', hint: 'What if one thing went differently', icon: I.spark, run: go('/multiverse') },
      ...FORMATS.map((f) => ({ g: 'Read', label: `Read as ${f.label.toLowerCase()}`, hint: f.note, icon: I.book, run: go(f.to) })),
      { g: 'Tools', label: 'Cut it for a job description', hint: 'Paste a JD, get a 60-second edit', icon: I.edits, run: go('/cut') },
      { g: 'Tools', label: 'Business card', hint: 'Flip it, scan it, save the contact', icon: I.card, run: go('/card') },
      { g: 'Tools', label: 'Try BillDost', hint: 'A working sandbox, shop and team side', icon: I.play, run: go('/try/billdost') },
      { g: 'Tools', label: 'Press kit', hint: 'Fact sheet, synopsis, the junket', icon: I.quote, run: go('/press') },
      { g: 'Tools', label: 'Editing lab', hint: 'The Kuleshov experiment', icon: I.eye, run: go('/lab') },
      { g: 'Tools', label: 'Control room', hint: 'Phone remote, voice, clap, hand, tilt', icon: I.phone, run: () => ui.open('control') },
      { g: 'Tools', label: 'Awards shelf', hint: 'What you have unlocked', icon: I.trophy, run: () => ui.open('awards') },
      { g: 'Tools', label: 'Time capsule', hint: 'Leave a note to be opened later', icon: I.calendar, run: () => ui.open('capsule') },
      { g: 'Actions', label: 'Book a screening', hint: 'A short call', icon: I.calendar, run: () => { location.href = bookingHref(c); } },
      { g: 'Actions', label: hasEmail(c) ? 'Copy email' : 'Message on LinkedIn', hint: reachLabel(c), icon: hasEmail(c) ? I.copy : I.arrowUpRight, run: async () => { if (!hasEmail(c)) { window.open(reach(c), '_blank', 'noopener'); return; } try { await navigator.clipboard.writeText(c.profile.email); toast('Email copied'); } catch { toast(c.profile.email); } } },
      { g: 'Actions', label: 'Open the résumé', hint: 'PDF', icon: I.arrowUpRight, run: () => window.open(c.profile.resumeUrl, '_blank', 'noopener') },
      { g: 'Actions', label: 'Sound on or off', icon: I.soundOn, run: () => toggleSound() },
      { g: 'Actions', label: 'Captions on or off', icon: I.cc, run: () => prefs.set({ captions: !prefs.get().captions }) },
      { g: 'Actions', label: prefs.get().silent ? 'Back to colour and sound' : 'Silent film mode', hint: 'Sepia, intertitles, a piano', icon: I.film, run: () => { prefs.set({ silent: !prefs.get().silent }); toast(prefs.get().silent ? 'Silent film mode on' : 'Silent film mode off'); } },
      c.settings?.bgMusicUrl && { g: 'Actions', label: prefs.get().music ? 'Stop the background music' : 'Play background music', icon: I.wave, run: () => prefs.set({ music: !prefs.get().music }) },
      inEditor && { g: 'This edit', label: 'Pop out the player', hint: 'A floating window over your other tabs', icon: I.popout, run: () => cmd('popout') },
      inEditor && { g: 'This edit', label: 'Export for Final Cut Pro (.fcpxml)', icon: I.download, run: () => cmd('export', 'fcpxml') },
      inEditor && { g: 'This edit', label: 'Export an EDL (.edl)', icon: I.download, run: () => cmd('export', 'edl') },
      inEditor && { g: 'This edit', label: 'Export subtitles (.srt)', icon: I.download, run: () => cmd('export', 'srt') },
      inEditor && { g: 'This edit', label: 'Record this edit as a video', hint: 'WebM, with the voice-over', icon: I.film, run: () => cmd('export', 'video') },
    ].filter(Boolean);
    return out;
  }, [c, nav, toast]);

  const shown = useMemo(() => {
    if (!q.trim()) return items.filter((x) => ['Watch', 'Tools', 'This edit'].includes(x.g) || x.g === 'Edits');
    const t = q.trim().toLowerCase();
    // Plain substring matches win; fuzzy matching only fills in when there are few of them.
    const sub = items.filter((x) => `${x.label} ${x.hint || ''}`.toLowerCase().includes(t)).sort((a, b) => (b.label.toLowerCase().includes(t) - a.label.toLowerCase().includes(t)));
    if (sub.length >= 3) return sub.slice(0, 14);
    const fz = items.filter((x) => !sub.includes(x)).map((x) => ({ x, s: score(x.label, t) })).filter((r) => r.s > t.length * 2.2).sort((a, b) => b.s - a.s).map((r) => r.x);
    return [...sub, ...fz].slice(0, 14);
  }, [items, q]);
  useEffect(() => { setK(0); }, [q]);
  useEffect(() => { list.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }, [k]);

  const run = (x) => { sfx.tap(); onClose(); setTimeout(() => x.run(), 10); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setK((v) => Math.min(shown.length - 1, v + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setK((v) => Math.max(0, v - 1)); }
    else if (e.key === 'Enter' && shown[k]) { e.preventDefault(); run(shown[k]); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
  };
  let lastG = null;
  return (
    <Modal onClose={onClose} title="Command palette" bare className="pal">
      <div className="pal-in">
        <I.search />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Jump to a chapter, a project, a format, or a tool…" aria-label="Search everything" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-activedescendant={`pal-${k}`} />
        <kbd>esc</kbd>
      </div>
      <div className="pal-list" id="pal-list" role="listbox" ref={list}>
        {shown.map((x, i) => {
          const head = x.g !== lastG ? <div className="pal-g" key={`g-${x.g}-${i}`}>{x.g}</div> : null; lastG = x.g;
          const Icon = x.icon || I.chevron;
          return [head, (
            <button type="button" id={`pal-${i}`} role="option" aria-selected={i === k} key={`${x.g}-${x.label}`} className={`pal-row ${i === k ? 'on' : ''}`} onMouseMove={() => setK(i)} onClick={() => run(x)}>
              <Icon /><b>{x.label}</b>{x.hint && <span>{x.hint}</span>}
            </button>
          )];
        })}
        {!shown.length && <p className="pal-empty">Nothing matches “{q}”.</p>}
      </div>
      <footer className="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> to move</span><span><kbd>↵</kbd> to open</span><span><kbd>⌘</kbd><kbd>K</kbd> anywhere</span></footer>
    </Modal>
  );
}
