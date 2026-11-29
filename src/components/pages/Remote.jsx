import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { cleanCode } from '../cinema/party';
import { joinAsPhone } from '../../lib/remote';
import { I } from '../ui/Icons';

const REACTIONS = ['😂', '🔥', '👏', '😮', '❤️'];
const tap = () => { try { navigator.vibrate?.(12); } catch { /* ignore */ } };

/**
 * The phone side of "phone as the remote". It controls whatever is playing on the big
 * screen and shows extras for the scene on screen: the lines, links and the kit used.
 */
export default function Remote() {
  const { code } = useParams();
  const [now, setNow] = useState(null);
  const [screens, setScreens] = useState(0);
  const [state, setState] = useState('connecting');
  const ch = useRef(null);
  useEffect(() => {
    document.body.classList.add('remote-mode');
    let dead = false;
    const clean = cleanCode(String(code || '').toUpperCase());
    if (!clean) { setState('error'); return () => document.body.classList.remove('remote-mode'); }
    joinAsPhone(clean, { onNow: (n) => { if (!dead) { setNow(n); setState('live'); } }, onPresence: (n) => { if (!dead) setScreens(n); } })
      .then((c) => { if (dead) c.leave(); else { ch.current = c; setState((s) => (s === 'connecting' ? 'waiting' : s)); } })
      .catch(() => setState('error'));
    return () => { dead = true; ch.current?.leave(); document.body.classList.remove('remote-mode'); };
  }, [code]);
  const send = (name, arg) => { tap(); ch.current?.send(name, arg); };
  const e = now?.extras;
  const live = state === 'live' && now;
  return (
    <div className="rm">
      <header className="rm-h">
        <b>Takes <em>remote</em></b>
        <span className={`rm-st ${live || screens ? 'on' : ''}`}><i />{state === 'error' ? 'Could not connect' : live || screens ? 'Connected' : 'Looking for the screen…'}</span>
      </header>

      <section className="rm-now">
        {live ? (
          <>
            <em>{now.where === 'cinema' ? 'At the cinema' : now.title}{now.n ? ` · ${now.i + 1} of ${now.n}` : ''}</em>
            <b>{now.label}</b>
            {e?.when && <span>{e.when}</span>}
          </>
        ) : (
          <>
            <em>Code {String(code).toUpperCase()}</em>
            <b>Open an edit or the film on the big screen.</b>
            <span>This phone controls it and shows extras here.</span>
          </>
        )}
      </section>

      <section className="rm-pad" aria-label="Playback">
        <button type="button" aria-label="Previous" onClick={() => send('prev')}><I.prev /></button>
        <button type="button" className="rm-play" aria-label={now?.playing ? 'Pause' : 'Play'} onClick={() => send('toggle')}>{now?.playing ? <I.pause /> : <I.play />}</button>
        <button type="button" aria-label="Next" onClick={() => send('next')}><I.next /></button>
      </section>
      <section className="rm-row">
        <button type="button" className={now?.captions ? 'on' : ''} onClick={() => send('captions')}>Captions</button>
        <button type="button" onClick={() => send('silent')}>Silent film</button>
        <button type="button" onClick={() => send('restart')}>From the top</button>
      </section>
      {now?.reactions && (
        <section className="rm-react" aria-label="React">
          {REACTIONS.map((r) => <button key={r} type="button" onClick={() => send('react', r)} aria-label={`React ${r}`}>{r}</button>)}
        </section>
      )}

      {live && e && (e.lines?.length || e.note || e.chips?.length || e.links?.length) ? (
        <section className="rm-x">
          <h2>Second screen</h2>
          {e.lines?.length > 0 && <div className="rm-lines">{e.lines.map((l, i) => <p key={i}>{l}</p>)}</div>}
          {e.note && !e.lines?.includes(e.note) && <p className="rm-note">{e.note}</p>}
          {e.chips?.length > 0 && <div className="rm-chips">{e.chips.map((x) => <span key={x}>{x}</span>)}</div>}
          {e.links?.length > 0 && <div className="rm-links">{e.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}<I.arrowUpRight /></a>)}</div>}
        </section>
      ) : null}
      <p className="rm-foot">Keep this page open. Nothing you do here is recorded.</p>
    </div>
  );
}
