import { useEffect, useRef } from 'react';
import { handView, stopHand } from '../../lib/senses';
import { I } from '../ui/Icons';

const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];

/** A small mirrored camera view with the tracked hand drawn on top, so you can see it working. */
export default function HandPreview() {
  const cv = useRef(null);
  useEffect(() => {
    let raf;
    const draw = () => {
      const c = cv.current; const v = handView.video;
      if (c && v) {
        const x = c.getContext('2d'); const w = c.width; const h = c.height;
        x.save(); x.translate(w, 0); x.scale(-1, 1); x.drawImage(v, 0, 0, w, h);
        const p = handView.points;
        if (p) {
          x.strokeStyle = '#5db8a6'; x.lineWidth = 2.5; x.lineCap = 'round';
          BONES.forEach(([a, b]) => { x.beginPath(); x.moveTo(p[a].x * w, p[a].y * h); x.lineTo(p[b].x * w, p[b].y * h); x.stroke(); });
          x.fillStyle = '#fffefb'; p.forEach((q) => { x.beginPath(); x.arc(q.x * w, q.y * h, 2.4, 0, 7); x.fill(); });
        }
        x.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="hand-pv" role="status" aria-label="Hand tracking is on">
      <canvas ref={cv} width="200" height="150" />
      <div className="hand-pv-b"><span><i />Palm: pause · Swipe: change clip</span><button type="button" aria-label="Turn hand tracking off" onClick={stopHand}><I.close /></button></div>
    </div>
  );
}
