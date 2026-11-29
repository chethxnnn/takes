/**
 * The audience wall: everyone who booked a seat, by first name.
 *
 * Names are checked here (lib/clean.js) and again by the database before they are saved.
 * The table is insert-only: a rename is a new row for the same booking, and removing your
 * name is a row that says so. The public view returns the latest visible row per booking.
 * Without Supabase set up, the wall shows this browser's own bookings.
 */
import { useEffect, useState } from 'react';
import { publicInsert, publicSelect } from './content';
import { checkName, setExtraWords } from './clean';

const MINE = 'takes.audience.mine';
const readMine = () => { try { return JSON.parse(localStorage.getItem(MINE) || '[]'); } catch { return []; } };
const writeMine = (l) => { try { localStorage.setItem(MINE, JSON.stringify(l.slice(0, 40))); } catch { /* ignore */ } };

let cache = null; let pending = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

/** Save (or update) a ticket on the wall. Returns the first name shown, or '' if none. */
export async function record(ticket, film = 'original') {
  if (!ticket?.id) return '';
  const r = checkName(ticket.name);
  const first = r.ok && r.name ? r.name.split(' ')[0] : '';
  const show = !!first && ticket.wall !== false && !ticket.guest;
  const row = { booking: ticket.id, name: show ? first : null, film, seat: ticket.seat || null, removed: !show };
  const at = new Date().toISOString();
  writeMine([{ ...row, created_at: at }, ...readMine().filter((x) => x.booking !== ticket.id)]);
  if (cache) { cache = [{ ...row, created_at: at }, ...cache.filter((x) => x.booking !== ticket.id)]; emit(); }
  // Rate limit: at most one write per booking every 3 seconds.
  const k = `takes.audience.t.${ticket.id}`;
  try { const last = Number(sessionStorage.getItem(k) || 0); if (Date.now() - last < 3000) return first; sessionStorage.setItem(k, String(Date.now())); } catch { /* ignore */ }
  await publicInsert('audience', row);
  return show ? first : '';
}

export async function loadAudience(force = false) {
  if (cache && !force) return cache;
  if (!pending) {
    publicSelect('name_blocklist?select=word').then((rows) => { if (Array.isArray(rows)) setExtraWords(rows.map((r) => r.word)); }).catch(() => {});
    pending = publicSelect('audience_wall?select=booking,name,film,seat,created_at&order=created_at.desc&limit=300').then((rows) => {
      const mine = readMine();
      const remote = Array.isArray(rows) ? rows : [];
      const byId = new Map(remote.map((r) => [r.booking, r]));
      mine.forEach((m) => byId.set(m.booking, m)); // your own latest edit wins locally
      cache = [...byId.values()].filter((r) => !r.removed && r.name && checkName(r.name).ok).sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
      pending = null; emit();
      return cache;
    });
  }
  return pending;
}

/** The wall, live: { all, recent (last 90 days), seats: { D7: { name, date } }, mine: Set of booking ids }. */
export function useAudience() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); subs.add(f); loadAudience(); return () => subs.delete(f); }, []);
  const all = cache || [];
  const cut = Date.now() - 90 * 864e5;
  const recent = all.filter((r) => Date.parse(r.created_at) >= cut);
  const seats = {};
  [...recent].reverse().forEach((r) => { if (r.seat) seats[r.seat] = { name: r.name, date: r.created_at }; });
  return { all, recent, seats, mine: new Set(readMine().map((m) => m.booking)), ready: !!cache };
}
