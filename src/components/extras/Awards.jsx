import { AWARDS, REELS, useVisits } from '../../lib/visits';
import { I } from '../ui/Icons';
import Modal from './Modal';

const HINTS = ['Somewhere on the home screen, near the clock.', 'At the very end of the screenplay.', 'Stay seated after the credits.', 'Engineers know where to look.', 'Finish the experiment in the editing lab.'];

export default function Awards({ onClose }) {
  const v = useVisits();
  const got = Object.keys(AWARDS).filter((k) => v.awards[k]);
  return (
    <Modal onClose={onClose} title="Awards shelf" kicker={`${got.length} of ${Object.keys(AWARDS).length} unlocked`} wide className="aws">
      <div className="aw-reels">
        <b>The golden reel hunt</b>
        <div className="aw-row">
          {Array.from({ length: REELS }, (_, i) => {
            const has = v.reels.includes(i + 1);
            return (
              <div key={i} className={`aw-reel ${has ? 'on' : ''}`} title={has ? 'Found' : HINTS[i]}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="2.2" className="hub" />{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={12 + 5.6 * Math.cos((a * Math.PI) / 180)} cy={12 + 5.6 * Math.sin((a * Math.PI) / 180)} r="2" className="hole" />)}</svg>
                <span>{has ? `Reel ${i + 1}` : HINTS[i]}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="aw-grid">
        {Object.entries(AWARDS).map(([k, [name, how]]) => {
          const at = v.awards[k];
          return (
            <div key={k} className={`aw ${at ? 'on' : ''}`}>
              <span className="aw-ico">{at ? <I.trophy /> : <I.key />}</span>
              <div><b>{at ? name : '?'.repeat(Math.min(10, name.length))}</b><span>{how}</span>{at && <em>{new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</em>}</div>
            </div>
          );
        })}
      </div>
      <p className="aw-foot">Kept in this browser only. You have visited {v.visits} time{v.visits === 1 ? '' : 's'}.</p>
    </Modal>
  );
}
