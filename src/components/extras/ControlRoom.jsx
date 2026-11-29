import { useEffect } from 'react';
import { pair, unpair, useRemote } from '../../lib/remote';
import { senses, support, useSenses } from '../../lib/senses';
import { usePrefs, prefs } from '../../lib/prefs';
import { cmd, getNow } from '../../lib/bus';
import { QR, siteUrl } from '../../lib/qr';
import { sfx } from '../../lib/sound';
import { I } from '../ui/Icons';
import Modal from './Modal';

const STATUS = { off: 'Off', on: 'On', loading: 'Loading the model…', denied: 'Permission was refused', unsupported: 'Not supported in this browser', error: 'Could not start' };

function Sense({ k, icon: Icon, title, how, ok = true }) {
  const sn = useSenses();
  const v = sn[k];
  const on = v === 'on' || v === 'loading';
  return (
    <div className={`cr-sense ${on ? 'on' : ''}`}>
      <span className="cr-ico"><Icon /></span>
      <div><b>{title}</b><span>{ok ? how : STATUS.unsupported}</span>{v !== 'off' && v !== 'on' && <em>{STATUS[v]}</em>}</div>
      <button type="button" role="switch" aria-checked={on} aria-label={title} disabled={!ok} className="cr-switch" onClick={() => { sfx[on ? 'toggleOff' : 'toggleOn'](); senses.toggle(k); }}><i /></button>
    </div>
  );
}
function Pref({ k, title, how }) {
  const pr = usePrefs();
  return (
    <div className={`cr-sense ${pr[k] ? 'on' : ''}`}>
      <div><b>{title}</b><span>{how}</span></div>
      <button type="button" role="switch" aria-checked={!!pr[k]} aria-label={title} className="cr-switch" onClick={() => { sfx[pr[k] ? 'toggleOff' : 'toggleOn'](); prefs.set({ [k]: !pr[k] }); }}><i /></button>
    </div>
  );
}

export default function ControlRoom({ onClose }) {
  const r = useRemote();
  useEffect(() => { pair(); }, []);
  const url = r.code ? siteUrl(`/remote/${r.code}`) : '';
  const coarse = matchMedia('(pointer: coarse)').matches;
  const inEditor = getNow()?.where === 'editor';
  return (
    <Modal onClose={onClose} title="Control room" kicker="Run the edit without touching it" wide className="ctl">
      <div className="cr-grid">
        <section className="cr-pair">
          <h3><I.phone />Your phone is the remote</h3>
          <p>Scan this with your phone camera. It becomes a remote and a second screen with extras for whatever is playing.</p>
          <div className="cr-qr">{url ? <QR value={url} size={176} fg="#141413" bg="#fffefb" label="Scan to pair your phone" /> : <div className="cr-qr-wait" />}</div>
          <p className={`cr-state ${r.status}`}><i />{r.status === 'paired' ? `${r.phones} phone${r.phones > 1 ? 's' : ''} connected` : r.status === 'error' ? 'Could not open the channel' : 'Waiting for a phone…'}</p>
          {url && <p className="cr-code">or open <b>{url.replace(/^https?:\/\//, '')}</b></p>}
          {r.status === 'paired' && <button type="button" className="btn" onClick={() => { unpair(); onClose(); }}>Disconnect</button>}
        </section>
        <section className="cr-list">
          <h3><I.spark />New senses</h3>
          <Sense k="voice" icon={I.mic} title="Director's voice" how="Say play, pause, next, back, captions, start over." ok={support.voice()} />
          <Sense k="clap" icon={I.wave} title="Clap to cut" how="One clap cuts to the next clip. Nothing is recorded." ok={support.mic()} />
          <Sense k="hand" icon={I.hand} title="Conduct by hand" how="Open palm to pause or play. Swipe to change clips." ok={support.mic()} />
          {coarse && <Sense k="tilt" icon={I.phone} title="Tilt" how="The frame leans as you tilt your phone." ok={support.tilt()} />}
          <h3 className="cr-h2"><I.settings />Picture and feel</h3>
          <Pref k="silent" title="Silent film mode" how="Sepia, flicker, intertitles and a piano." />
          {coarse && <Pref k="haptics" title="Feel the edit" how="A small buzz on every cut." />}
          <Pref k="captions" title="Captions" how="Burned-in subtitles for the voice-over." />
          {inEditor && <button type="button" className="btn cr-pop" onClick={() => { onClose(); cmd('popout'); }}><I.popout />Pop out a floating player</button>}
          <p className="cr-priv">Camera and microphone are only used while a switch is on, and everything is processed on your device.</p>
        </section>
      </div>
    </Modal>
  );
}
