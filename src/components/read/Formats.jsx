import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useContent } from '../../lib/content';
import { useLiveStats } from '../../lib/stats';
import { sfx } from '../../lib/sound';
import { I } from '../ui/Icons';
import { visits } from '../../lib/visits';

/** Every way the same story can be read. The screenplay lives at /read. */
export const FORMATS = [
  { id: 'screenplay', to: '/read', label: 'Screenplay', note: 'the script' },
  { id: 'newspaper', to: '/read/newspaper', label: 'Newspaper', note: 'the morning edition' },
  { id: 'comic', to: '/read/comic', label: 'Comic', note: 'issue one' },
  { id: 'interview', to: '/read/interview', label: 'Interview', note: 'in conversation' },
  { id: 'letter', to: '/read/letter', label: 'Letter', note: 'a note to you' },
  { id: 'radio', to: '/read/radio', label: 'Radio', note: 'listen, screen off' },
  { id: 'resume', to: '/read/resume', label: 'Résumé', note: 'the short version' },
];

export function FormatStrip({ current }) {
  return (
    <nav className="fmt-strip" aria-label="Read it as">
      <span className="fmt-k">Read it as</span>
      {FORMATS.map((f) => (
        <Link key={f.id} to={f.to} className={`fmt ${current === f.id ? 'on' : ''}`} aria-current={current === f.id ? 'page' : undefined} onClick={() => sfx.soft()}>{f.label}</Link>
      ))}
    </nav>
  );
}

const VIEWS = {
  newspaper: lazy(() => import('./Newspaper')),
  comic: lazy(() => import('./Comic')),
  interview: lazy(() => import('./Interview')),
  letter: lazy(() => import('./Letter')),
  radio: lazy(() => import('./Radio')),
  resume: lazy(() => import('./Resume')),
};

export default function Formats() {
  const { style } = useParams();
  const nav = useNavigate();
  const { content } = useContent();
  const stats = useLiveStats(content.stats);
  const View = VIEWS[style];
  const f = FORMATS.find((x) => x.id === style);
  useEffect(() => { document.body.classList.add('reading'); return () => document.body.classList.remove('reading'); }, []);
  useEffect(() => { if (style) { visits.seen('format', style, style); if (visits.count('format:') >= 3) visits.award('bookworm'); } }, [style]);
  if (!View) return <Navigate to="/read" replace />;
  return (
    <div className={`read fmt-${style}`} data-scroll>
      <header className="rd-bar">
        <button className="rd-back" onClick={() => { sfx.close(); if (window.history.length > 1) nav(-1); else nav('/'); }}><I.back /><span>Back</span></button>
        <div className="rd-mid"><b>{content.copy?.scriptTitle || 'Takes'}</b><span>{f.note}</span></div>
        <div className="rd-right">
          {style !== 'radio' && <button className="btn" onClick={() => { sfx.tap(); window.print(); }}>{style === 'resume' ? 'Save as PDF' : 'Print'}</button>}
        </div>
      </header>
      <FormatStrip current={style} />
      <Suspense fallback={<div className="fmt-loading" />}><View c={content} stats={stats} /></Suspense>
    </div>
  );
}
