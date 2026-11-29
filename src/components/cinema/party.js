/**
 * Watch together. Everyone with the same party code joins one channel:
 *   - presence: who is here, their name, colour and seat
 *   - broadcast: the host's playback state, reactions, seat picks, interval picks
 * Deployed: Supabase Realtime (free tier, works with the public key, no tables).
 * Demo mode: BroadcastChannel, so two tabs in one browser can test it.
 */
import { MODE, getSupabase } from '../../lib/content';

const COLORS = ['#cc785c', '#5db8a6', '#e8a55a', '#6a9bcc', '#b07a8c', '#9d9bc4', '#788c5d'];
// 8 characters from 32, crypto-random: about a trillion codes, not guessable.
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => ALPHA.at(b % 32)).join('');
/** A code from a link: only the characters a real code can have, or null. */
export const cleanCode = (c) => (typeof c === 'string' && /^[A-HJ-NP-Z2-9]{6,8}$/.test(c) ? c : null);
export function me() {
  let id = null;
  try { id = sessionStorage.getItem('takes.party.me'); } catch { /* ignore */ }
  if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 10); try { sessionStorage.setItem('takes.party.me', id); } catch { /* ignore */ } }
  return { id, color: COLORS[parseInt(id, 36) % COLORS.length] };
}

export async function joinParty(code, self, on, prefix = 'takes-cinema-') {
  const room = `${prefix}${code}`;
  let state = { ...self };
  if (MODE === 'supabase') {
    const sb = await getSupabase();
    const ch = sb.channel(room, { config: { broadcast: { self: false }, presence: { key: self.id } } });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => on.message?.(payload));
    ch.on('presence', { event: 'sync' }, () => {
      const ps = ch.presenceState();
      on.presence?.(Object.values(ps).map((arr) => arr[arr.length - 1]));
    });
    await new Promise((res) => ch.subscribe((s) => { if (s === 'SUBSCRIBED') { ch.track(state); res(); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { on.error?.(s); res(); } }));
    return {
      send: (payload) => ch.send({ type: 'broadcast', event: 'm', payload }),
      update: (patch) => { state = { ...state, ...patch }; ch.track(state); },
      leave: () => { try { sb.removeChannel(ch); } catch { /* ignore */ } },
    };
  }
  // Demo mode: same-browser tabs.
  const bc = new BroadcastChannel(room);
  const peers = new Map();
  const emit = () => on.presence?.([state, ...[...peers.values()].map((p) => p.s)]);
  const beat = () => bc.postMessage({ k: 'hi', s: state });
  bc.onmessage = ({ data }) => {
    if (data.k === 'hi') { peers.set(data.s.id, { s: data.s, at: Date.now() }); emit(); }
    else if (data.k === 'bye') { peers.delete(data.id); emit(); }
    else if (data.k === 'm') on.message?.(data.p);
  };
  const iv = setInterval(() => {
    beat();
    const now = Date.now(); let gone = false;
    peers.forEach((v, k) => { if (now - v.at > 5000) { peers.delete(k); gone = true; } });
    if (gone) emit();
  }, 1500);
  beat(); emit();
  return {
    send: (p) => bc.postMessage({ k: 'm', p }),
    update: (patch) => { state = { ...state, ...patch }; beat(); emit(); },
    leave: () => { clearInterval(iv); bc.postMessage({ k: 'bye', id: state.id }); bc.close(); },
  };
}
