import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { story, trimDot, list, plain, guestName, today } from './story';
import { getFor } from '../../lib/guest';
import { reach, reachLabel, reachTarget } from '../../lib/guest';

export default function Letter({ c }) {
  const s = story(c); const { f, p } = s;
  const [to] = useState(() => guestName() || (getFor() ? `${getFor()} team` : ''));
  const [open, setOpen] = useState(false);
  // Printing a sealed letter would print nothing, so open it first.
  useEffect(() => { const f = () => setOpen(true); addEventListener('beforeprint', f); return () => removeEventListener('beforeprint', f); }, []);
  const titles = s.chapters.map((ch) => trimDot(ch.title));
  const chain = titles.map((t, i) => <span key={t}>{i ? (i === titles.length - 1 ? ' and ' : ', ') : ''}<em>{t}</em></span>);
  const proud = s.featured.map((x) => x.title);
  return (
    <div className="lt">
      <AnimatePresence>
      {!open && (
      <motion.div key="env" className="lt-env" onClick={() => setOpen(true)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setOpen(true); }} aria-label="Open the letter"
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0, scale: 0.9, transition: { duration: 0.4 } }} transition={{ duration: 0.6 }}>
        <div className="lt-flap" />
        <div className="lt-front"><span>To {to || 'you'}</span><em>From {f.name}, {f.city}</em><i className="lt-stamp">₹0</i></div>
        <p className="lt-hint">Tap to open</p>
      </motion.div>
      )}
      </AnimatePresence>
      {open && (
      <motion.article className="lt-paper" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.25, ease: [0.23, 1, 0.32, 1] }}>
        <p className="lt-date">{f.city}, {today()}</p>
        <p className="lt-dear">Dear {to || 'you'},</p>
        <p>Thank you for stopping by. {plain(p.lede)}</p>
        <p>The short version of my story goes like this: {chain}. Every one of those is a chapter you can watch, but here is the honest summary. {plain(p.bio)}</p>
        {proud.length > 0 && <p>The things I am proudest of are {list(proud)}. {s.script(s.featured[0]).split(/(?<=[.!?])\s/)[0]}</p>}
        <p>Right now I am a {f.role} at {f.company}, and {trimDot(p.status).toLowerCase()}. {plain(c.copy?.exportSub || '').replace(`${trimDot(p.status)}.`, '').trim()}</p>
        <p>If any of this sounds like the start of something, write to me at <a href={reach(c)} target={reachTarget(c)} rel="noopener noreferrer">{reachLabel(c)}</a>. I would love to hear what you are building.</p>
        <p className="lt-sign">With gratitude,</p>
        <p className="lt-name">{f.name}</p>
        <p className="lt-ps">P.S. If you would rather watch than read, there is a whole film, with an interval and everything. <Link to="/cinema">Book a free ticket.</Link></p>
      </motion.article>
      )}
    </div>
  );
}
