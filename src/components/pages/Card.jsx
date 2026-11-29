import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useContent } from '../../lib/content';
import { QR, siteUrl } from '../../lib/qr';
import { bookingHref } from '../../lib/guest';
import { download } from '../../lib/exporters';
import { sfx } from '../../lib/sound';
import { useToast } from '../../App';
import { I } from '../ui/Icons';
import { reachLabel, hasEmail } from '../../lib/guest';

const host = (u = '') => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

function vcard(c) {
  const p = c.profile; const f = c._facts || {};
  const [first, ...rest] = (p.name || '').split(' ');
  const esc = (s = '') => String(s).replace(/([,;\\])/g, '\\$1');
  return ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(rest.join(' '))};${esc(first)};;;`, `FN:${esc(p.name)}`,
    f.role && `TITLE:${esc(f.role)}`, f.company && `ORG:${esc(f.company)}`, hasEmail(c) && `EMAIL;TYPE=INTERNET:${p.email}`,
    `URL:${siteUrl('/')}`, ...(p.socials || []).map((s) => `X-SOCIALPROFILE;TYPE=${esc(s.label.toLowerCase())}:${s.url}`),
    p.location && `ADR;TYPE=HOME:;;;${esc(p.location.split(',')[0])};;;${esc(p.location.split(',').slice(1).join(',').trim())}`,
    `NOTE:${esc(p.tagline || '')}`, 'END:VCARD'].filter(Boolean).join('\r\n');
}

/** A business card you can flip, scan, print on card stock, or save straight to contacts. */
export default function Card() {
  const { content: c } = useContent();
  const nav = useNavigate();
  const toast = useToast();
  const [flip, setFlip] = useState(false);
  const p = c.profile; const f = c._facts || {};
  const url = siteUrl('/');
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: p.name, text: p.tagline, url }); else { await navigator.clipboard.writeText(url); toast('Link copied'); } } catch { /* cancelled */ }
  };
  const Front = (
    <div className="bc-face bc-front">
      <span className="bc-brand"><b>{c.settings.appName || 'Takes'}</b><i /></span>
      <div className="bc-name"><b>{p.name}</b><span>{f.role}{f.company ? ` · ${f.company}` : ''}</span></div>
      <p className="bc-tag">{p.tagline}</p>
      <span className="bc-loc">{p.location}</span>
      <span className="bc-tc num">00:00:{String(f.age || 0).padStart(2, '0')}:00</span>
    </div>
  );
  const Back = (
    <div className="bc-face bc-back">
      <QR value={url} size={128} fg="#141413" bg="#fffefb" label="QR code to the portfolio" />
      <div className="bc-lines">
        <b>Scan to watch the edit</b>
        <span>{reachLabel(c)}</span>
        <span>{host(url)}</span>
        {(p.socials || []).slice(0, 2).map((s) => <span key={s.label}>{host(s.url)}{new URL(s.url, 'https://x.y').pathname.replace(/\/$/, '')}</span>)}
      </div>
    </div>
  );
  return (
    <div className="bcp">
      <header className="bcp-h">
        <button type="button" className="rd-back" onClick={() => { sfx.close(); nav('/'); }}><I.back /><span>Back</span></button>
        <b>Business card</b>
        <span />
      </header>
      <div className="bc-stage">
        <button type="button" className={`bc ${flip ? 'flip' : ''}`} onClick={() => { sfx.soft(); setFlip((v) => !v); }} aria-label={flip ? 'Show the front' : 'Flip the card'}>
          <div className="bc-in">{Front}{Back}</div>
        </button>
        <p className="bc-hint">Tap the card to flip it</p>
      </div>
      <div className="bc-acts">
        <button type="button" className="btn primary" onClick={() => { sfx.chime(); download(`${(p.name || 'contact').replace(/\s+/g, '-').toLowerCase()}.vcf`, vcard(c), 'text/vcard'); }}><I.user />Save contact</button>
        <a className="btn" href={bookingHref(c, 'A short call')} target={c.settings?.calUrl ? '_blank' : undefined} rel="noopener noreferrer"><I.calendar />Book a call</a>
        <button type="button" className="btn" onClick={share}><I.link />Share</button>
        <button type="button" className="btn hide-phone" onClick={() => window.print()}><I.export />Print on card stock</button>
      </div>
      <div className="bc-print" aria-hidden="true">{Front}{Back}</div>
    </div>
  );
}
