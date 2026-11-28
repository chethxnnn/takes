import { motion } from 'framer-motion';
import { sfx } from '../../lib/sound';

/**
 * The application window. On desktop it floats on the ivory desk like a macOS
 * window; on phones it goes edge to edge. Traffic lights are real controls.
 */
export default function Window({ toolbar, children, onClose, onMinimize, onZoom, className = '', label = 'Takes' }) {
  return (
    <div className="desk">
      <motion.div
        className={`win ${className}`}
        role="application"
        aria-label={label}
        initial={{ opacity: 0, scale: 0.985, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.55 }}
      >
        <header className="tb">
          <div className="lights" role="group" aria-label="Window controls">
            <button className="light red" aria-label="Back to projects" onClick={() => { sfx.close(); onClose?.(); }}><span>×</span></button>
            <button className="light yellow" aria-label="Toggle side panels" onClick={() => { sfx.soft(); onMinimize?.(); }}><span>−</span></button>
            <button className="light green" aria-label="Cinema mode" onClick={() => { sfx.soft(); onZoom?.(); }}><span>+</span></button>
          </div>
          {toolbar}
        </header>
        <div className="win-body">{children}</div>
      </motion.div>
    </div>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} role="radio" aria-checked={value === v} aria-pressed={value === v} onClick={() => { if (value !== v) { sfx.soft(); onChange(v); } }}>
          {value === v && <motion.span layoutId={`seg-${label}`} className="thumb" style={{ left: 0, right: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.3 }} />}
          <span style={{ position: 'relative' }}>{text}</span>
        </button>
      ))}
    </div>
  );
}
