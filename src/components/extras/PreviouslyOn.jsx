import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { visits } from '../../lib/visits';
import { sfx } from '../../lib/sound';

const since = (ms) => {
  const d = Math.round((Date.now() - ms) / 86400000);
  if (d < 1) { const h = Math.max(1, Math.round((Date.now() - ms) / 3600000)); return `${h} hour${h > 1 ? 's' : ''} ago`; }
  if (d < 14) return `${d} day${d > 1 ? 's' : ''} ago`;
  const w = Math.round(d / 7); return w < 9 ? `${w} weeks ago` : `${Math.round(d / 30)} months ago`;
};

/**
 * "Previously on Takes": a returning visitor gets the TV recap. Quick cuts of what they
 * watched last time, then what is new since. Shown once per visit, skippable.
 */
export default function PreviouslyOn({ c, fresh, onDone }) {
  const st = visits.get();
  const cuts = useMemo(() => {
    const names = Object.fromEntries([...c.chapters.map((x) => [`chapter:${x.id}`, x.title]), ...c.projects.map((x) => [`project:${x.id}`, x.title])]);
    const kind = (k) => (k.startsWith('chapter') ? 'Chapter' : k.startsWith('project') ? 'Project' : 'Clip');
    return (st.recentPrev || []).map((k) => ({ kind: kind(k), title: names[k] || st.seen[k]?.label })).filter((x) => x.title).slice(0, 4);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const newOnes = fresh.map((id) => c.chapters.find((x) => `chapter:${x.id}` === id)?.title || c.projects.find((x) => `project:${x.id}` === id)?.title).filter(Boolean);
  const frames = [
    { k: 'open', big: `Previously on ${c.settings.appName || 'Takes'}`, small: `Your last visit, ${since(st.prevLast)}` },
    ...cuts.map((x, i) => ({ k: `c${i}`, big: x.title, small: `${x.kind} you watched` })),
    newOnes.length ? { k: 'new', big: `${newOnes.length} new since then`, small: newOnes.slice(0, 3).join(' · ') } : { k: 'new', big: 'And now, the next take.', small: 'Pick up where you left off' },
  ];
  const [i, setI] = useState(0);
  useEffect(() => {
    sfx.clap();
    const id = setInterval(() => setI((v) => { if (v >= frames.length - 1) { clearInterval(id); setTimeout(onDone, 1600); return v; } sfx.soft(); return v + 1; }), 1900);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const f = frames[i];
  return (
    <motion.div className="prev-on" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.5 } }} role="dialog" aria-label="Previously on">
      <div className="po-bars" aria-hidden="true" />
      <AnimatePresence mode="wait">
        <motion.div key={f.k} className={`po-f ${f.k === 'open' ? 'open' : ''}`} initial={{ opacity: 0, scale: 1.04, filter: 'blur(6px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.45 }}>
          <em>{f.small}</em><b>{f.big}</b>
        </motion.div>
      </AnimatePresence>
      <div className="po-dots">{frames.map((x, j) => <i key={x.k} className={j <= i ? 'on' : ''} />)}</div>
      <button type="button" className="po-skip" onClick={() => { sfx.tap(); onDone(); }}>Skip recap</button>
    </motion.div>
  );
}
