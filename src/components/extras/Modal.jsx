import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { I } from '../ui/Icons';

/** A shared overlay panel: centred on desktop, a bottom sheet on phones. */
export default function Modal({ onClose, title, kicker, children, className = '', wide = false, bare = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.querySelector('input, button, [tabindex]')?.focus({ preventScroll: true });
    return () => prev?.focus?.({ preventScroll: true });
  }, []);
  return (
    <motion.div className="xm-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`xm ${wide ? 'wide' : ''} ${className}`}
        initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }} transition={{ type: 'spring', bounce: 0, duration: 0.32 }}>
        {!bare && (
          <header className="xm-h">
            <div>{kicker && <em>{kicker}</em>}<b>{title}</b></div>
            <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><I.close /></button>
          </header>
        )}
        {children}
      </motion.div>
    </motion.div>
  );
}
