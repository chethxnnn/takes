import { useEffect, useMemo, useRef, useState } from 'react';
import { sentences } from '../../lib/sequence';
import { sfx } from '../../lib/sound';
import { story } from './story';

/** Pick the clearest male English voice the device offers, for episodes without a recording. */
function pickVoice() {
  const vs = (typeof speechSynthesis !== 'undefined' && speechSynthesis.getVoices()) || [];
  const en = vs.filter((v) => /^en/i.test(v.lang));
  const pref = [/Rishi/i, /Google UK English Male/i, /Daniel/i, /Microsoft (Ravi|Guy|David|Mark)/i, /Alex/i, /male/i];
  for (const re of pref) { const v = en.find((x) => re.test(x.name)); if (v) return v; }
  return en.find((v) => /en-IN/i.test(v.lang)) || en[0] || null;
}

export default function Radio({ c }) {
  const s = story(c); const { f, p } = s;
  const freq = useMemo(() => { const m = String(p.born || '').match(/\d{4}-(\d{2})-(\d{2})/); return m ? `${m[2]}.${m[1]}` : '101.5'; }, [p.born]);
  const eps = useMemo(() => [
    ...s.chapters.map((ch) => ({ id: ch.id, kind: 'Story', title: ch.title, when: ch.when, text: ch.text, voice: ch.voice?.url ? ch.voice : null })),
    ...s.featured.map((x) => ({ id: x.id, kind: 'Things I built', title: x.title, when: String(x.year || ''), text: s.script(x), voice: x.voice?.url ? x.voice : null })),
  ], [c]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [on, setOn] = useState(false);
  const [line, setLine] = useState(0);
  const audio = useRef(null);
  const ep = eps[i];
  const lines = useMemo(() => sentences(ep?.text || ''), [ep]);
  const onRef = useRef(on); onRef.current = on;

  // Play the current episode: the recorded voice if there is one, the device's voice otherwise.
  useEffect(() => {
    const a = audio.current;
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    a?.pause();
    setLine(0);
    if (!on || !ep) return undefined;
    let dead = false;
    const next = () => { if (!dead && onRef.current) { if (i < eps.length - 1) { sfx.sheet(); setI(i + 1); } else setOn(false); } };
    if (ep.voice) {
      a.src = ep.voice.url; a.currentTime = 0; a.play().catch(() => setOn(false));
      const cues = ep.voice.cues || [];
      const tick = () => { let k = 0; cues.forEach((t, j) => { if (a.currentTime >= t - 0.05) k = j; }); setLine(k); };
      a.ontimeupdate = tick; a.onended = next;
    } else if (typeof speechSynthesis !== 'undefined') {
      const v = pickVoice();
      lines.forEach((l, k) => {
        const u = new SpeechSynthesisUtterance(l.replace(/&/g, ' and '));
        if (v) u.voice = v; u.rate = 0.98; u.pitch = 0.95;
        u.onstart = () => { if (!dead) setLine(k); };
        if (k === lines.length - 1) u.onend = () => setTimeout(next, 600);
        speechSynthesis.speak(u);
      });
    }
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new window.MediaMetadata({ title: ep.title, artist: `${f.name} · Takes FM ${freq}`, album: ep.kind });
        navigator.mediaSession.setActionHandler('play', () => setOn(true));
        navigator.mediaSession.setActionHandler('pause', () => setOn(false));
        navigator.mediaSession.setActionHandler('nexttrack', () => setI((x) => Math.min(eps.length - 1, x + 1)));
        navigator.mediaSession.setActionHandler('previoustrack', () => setI((x) => Math.max(0, x - 1)));
      } catch { /* not supported */ }
    }
    return () => { dead = true; if (a) { a.onended = null; a.ontimeupdate = null; } };
  }, [i, on]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); audio.current?.pause(); }, []);
  useEffect(() => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices(); }, []);

  const tune = (k) => { sfx.sheet(); setI(Math.max(0, Math.min(eps.length - 1, k))); };
  const needle = eps.length > 1 ? (i / (eps.length - 1)) : 0;
  return (
    <div className="rd">
      <audio ref={audio} preload="auto" hidden />
      <div className="rd-set">
        <div className="rd-top"><span>Takes</span><em>FM {freq}</em></div>
        <div className="rd-face">
          <div className="rd-grille" aria-hidden="true" />
          <div className="rd-panel">
            <div className="rd-dial" aria-hidden="true">
              <div className="rd-scale">{[88, 92, 96, 100, 104, 108].map((n) => <span key={n}>{n}</span>)}</div>
              <i className="rd-needle" style={{ left: `calc(8% + ${needle} * 84%)` }} />
            </div>
            <div className={`rd-vfd ${on ? 'on' : ''}`} aria-live="polite">
              <small>{ep?.kind} · {String(i + 1).padStart(2, '0')} of {String(eps.length).padStart(2, '0')}{ep?.voice ? '' : ' · read by your device'}</small>
              <b>{ep?.title}</b>
              <p>{on ? lines[line] : 'Press play, put the phone down, listen.'}</p>
            </div>
            <div className="rd-knobs">
              <button type="button" className="rd-knob" onClick={() => tune(i - 1)} aria-label="Previous episode">◀</button>
              <button type="button" className={`rd-play ${on ? 'on' : ''}`} onClick={() => { sfx.tap(); setOn(!on); }} aria-label={on ? 'Pause' : 'Play'}>{on ? 'Pause' : 'Play'}</button>
              <button type="button" className="rd-knob" onClick={() => tune(i + 1)} aria-label="Next episode">▶</button>
            </div>
          </div>
        </div>
        <div className="rd-feet" aria-hidden="true"><i /><i /></div>
      </div>
      <section className="rd-prog">
        <h2>Tonight's programme</h2>
        <ol>
          {eps.map((e, k) => (
            <li key={e.id} className={k === i ? 'on' : ''}>
              <button type="button" onClick={() => { tune(k); setOn(true); }}>
                <span className="rd-n">{String(k + 1).padStart(2, '0')}</span>
                <span className="rd-t"><b>{e.title}</b><small>{e.kind}{e.when ? ` · ${e.when}` : ''}</small></span>
                <span className="rd-v">{e.voice ? `${Math.round(e.voice.duration)} s` : 'live read'}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="rd-note">Works with the screen off and from the lock screen. Episodes without a recording are read aloud by your device. <a href="/feed.xml">Subscribe as a podcast</a>: paste the feed link into any podcast app.</p>
      </section>
    </div>
  );
}
