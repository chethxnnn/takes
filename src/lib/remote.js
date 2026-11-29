/**
 * Phone as the remote. The laptop opens a private channel with a short code and shows
 * it as a QR code; the phone that scans it sends commands and receives "now playing",
 * so it doubles as a second screen with extras for whatever is on screen.
 * Same transport as the watch party: Supabase Realtime, or BroadcastChannel in demo mode.
 */
import { useSyncExternalStore } from 'react';
import { joinParty, newCode, me } from '../components/cinema/party';
import { cmd, getNow, onNow } from './bus';
import { visits } from './visits';

const PREFIX = 'takes-remote-';
// A paired phone may only steer playback and react; nothing that opens, saves or exports.
const ALLOWED = new Set(['play', 'pause', 'toggle', 'next', 'prev', 'restart', 'captions', 'silent', 'react', 'home', 'cinema']);
const EMOJI = new Set(['😂', '🔥', '👏', '😮', '❤️']);
const st = { code: null, phones: 0, status: 'off' };
let snap = { ...st };
const subs = new Set();
const set = (p) => { Object.assign(st, p); snap = { ...st }; subs.forEach((f) => f()); };
export const useRemote = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => snap, () => snap);

let ch = null; let offNow = null; let beat = null;
export async function pair() {
  if (ch) return st.code;
  const code = newCode();
  set({ code, status: 'waiting', phones: 0 });
  const self = { ...me(), role: 'screen' };
  ch = await joinParty(code, self, {
    presence: (list) => {
      const phones = list.filter((m) => m.role === 'phone').length;
      if (phones && !st.phones) visits.award('remote');
      set({ phones, status: phones ? 'paired' : 'waiting' });
      if (phones) send();
    },
    message: (m) => {
      if (m?.type === 'cmd' && ALLOWED.has(m.name)) cmd(m.name, m.name === 'react' ? (EMOJI.has(m.arg) ? m.arg : '👏') : undefined);
      if (m.type === 'hello') send();
    },
    error: () => set({ status: 'error' }),
  }, PREFIX);
  const send = () => ch?.send({ type: 'now', now: getNow() });
  offNow = onNow(() => send());
  beat = setInterval(send, 2000);
  return code;
}
export function unpair() { ch?.leave(); ch = null; offNow?.(); clearInterval(beat); set({ code: null, phones: 0, status: 'off' }); }

/** The phone's side of the channel. */
export async function joinAsPhone(code, { onNow: got, onPresence }) {
  const c = await joinParty(code, { ...me(), role: 'phone' }, {
    presence: (list) => onPresence?.(list.filter((m) => m.role === 'screen').length),
    message: (m) => { if (m.type === 'now') got?.(m.now); },
  }, PREFIX);
  c.send({ type: 'hello' });
  return { send: (name, arg) => c.send({ type: 'cmd', name, arg }), leave: c.leave };
}
