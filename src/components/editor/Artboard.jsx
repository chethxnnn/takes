import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { FORMATS_SIZE } from '../scenes/Scenes';

/**
 * A fixed size canvas (1920x1080, 1080x1350 or 1080x1920) scaled to fit its box.
 * Layout inside never reflows, so a scene looks identical on every screen.
 */
const Artboard = forwardRef(function Artboard({ format = '16:9', children, p, className = '', round = 10 }, abRef) {
  const wrap = useRef(null);
  const [W, H] = FORMATS_SIZE[format];
  const [box, setBox] = useState({ s: 0, w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const fit = () => {
      const r = el.getBoundingClientRect();
      const s = Math.max(0.01, Math.min(r.width / W, r.height / H));
      setBox({ s, w: Math.floor(W * s), h: Math.floor(H * s) });
    };
    fit();
    // The pop-out player renders into another window; observe with that window's own ResizeObserver.
    const RO = el.ownerDocument.defaultView?.ResizeObserver || ResizeObserver;
    const ro = new RO(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [W, H]);

  return (
    <div ref={wrap} className={`ab-wrap ${className}`}>
      <div className="ab-frame" style={{ width: box.w, height: box.h, borderRadius: round, visibility: box.s ? 'visible' : 'hidden' }}>
        <div ref={abRef} className="ab" style={{ width: W, height: H, transform: `scale(${box.s})`, ...(p != null ? { '--p': p } : null) }}>
          {children}
        </div>
      </div>
    </div>
  );
});

export default Artboard;
