/**
 * Who is watching, as far as they chose to tell us: a company name from a /for/acme
 * link, or the name on their cinema ticket. Kept in this browser only.
 */
const K = 'takes.for';
const clean = (s = '') => String(s).replace(/[-_]+/g, ' ').replace(/[^\p{L}\p{N} &.'+]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
export const titleCase = (s = '') => s.replace(/\b\p{L}/gu, (m) => m.toUpperCase());

export function getFor() { try { return localStorage.getItem(K) || ''; } catch { return ''; } }
export function setFor(name) {
  const v = clean(name);
  const pretty = v && v === v.toLowerCase() ? titleCase(v) : v;
  try { if (pretty) localStorage.setItem(K, pretty); else localStorage.removeItem(K); } catch { /* ignore */ }
  return pretty;
}
export function guest() {
  let ticket = null;
  try { ticket = JSON.parse(sessionStorage.getItem('takes.cinema.ticket') || 'null'); } catch { /* ignore */ }
  let name = ticket?.name || '';
  if (!name) { try { name = localStorage.getItem('takes.cinema.name') || ''; } catch { /* ignore */ } }
  return { name: name.trim(), first: name.trim().split(' ')[0] || '', company: getFor() };
}

/** "Book a screening": a Cal.com (or any booking) link if one is set, otherwise an email. */
export function bookingHref(c, topic = 'A screening') {
  const g = guest();
  const url = (c.settings?.calUrl || '').trim();
  if (url) {
    try {
      const u = new URL(url);
      if (g.name) u.searchParams.set('name', g.name);
      u.searchParams.set('notes', `${topic}${g.company ? ` for ${g.company}` : ''}, booked from Takes`);
      return u.toString();
    } catch { return url; }
  }
  const first = c._facts?.firstName || 'there';
  return `mailto:${c.profile.email}?subject=${encodeURIComponent(`${topic}${g.company ? `: ${g.company}` : ''}`)}&body=${encodeURIComponent(`Hi ${first},\n\nI would like to book a short call. A few times that work for me:\n\n- \n- \n\n${g.name || ''}`)}`;
}
