import { motion } from 'framer-motion';
import { sfx } from '../../lib/sound';

/**
 * The application frame. Edge to edge on every screen: a toolbar on top and the
 * body underneath, like a real editor running full screen.
 */
export default function Window({ toolbar, children, className = '', label = 'Takes' }) {
  return (
    <div className="desk">
      <motion.div
        className={`win ${className}`}
        role="application"
        aria-label={label}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35 }}
      >
        <header className="tb">{toolbar}</header>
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
