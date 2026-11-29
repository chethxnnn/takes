/**
 * Keeps names on tickets and on the audience wall clean.
 *
 * The same check runs twice: here in the browser as the visitor types, and again inside
 * Supabase before a name is saved (supabase/extras.sql), so it cannot be skipped by
 * posting straight to the database. Covers English, Hindi and Hinglish, and Kannada
 * written in English letters, plus the usual disguises: 4 for a, 0 for o, f.u.c.k,
 * fuuuck. Words that also live inside ordinary names (like "Kshitij" or "Hancock") are
 * matched only as whole words.
 */

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i', '+': 't' };

/** Lower case, accents off, leetspeak undone. Keeps letters, digits turned letters, and spaces. */
export function normalise(s = '') {
  return String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[0134578@$!|+]/g, (ch) => LEET[ch] || ch)
    .replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}
const squeeze = (s) => s.replace(/(\p{L})\1+/gu, '$1');

// Matched anywhere, even inside a longer word or across spaced-out letters.
export const ANYWHERE = [
  // English
  'fuck', 'fck', 'motherf', 'cunt', 'bitch', 'biatch', 'whore', 'slut', 'nigger', 'nigga', 'faggot', 'fagot', 'retard', 'rapist', 'pedo', 'porn', 'penis', 'vagina', 'pussy', 'asshole', 'arsehole', 'bastard', 'wanker', 'dildo', 'blowjob', 'handjob', 'horny', 'hitler',
  // Hindi and Hinglish
  'chutiya', 'chutia', 'chootiya', 'madarchod', 'maderchod', 'madarchood', 'behenchod', 'bhenchod', 'bahenchod', 'benchod', 'bhosdi', 'bhosad', 'bhosda', 'gaandu', 'gandu', 'lauda', 'lavda', 'lawda', 'jhaat', 'jhatu', 'chinal', 'raand', 'kutiya', 'harami', 'haraami', 'chodu', 'chudai', 'gaand', 'tatti',
  // Kannada, in English letters
  'bolimaga', 'bolimagne', 'bolimagane', 'soolemaga', 'sulemaga', 'ninamman', 'ninnamman', 'ninakkan', 'tunne', 'thunne', 'tullu', 'thullu', 'boli magane',
  // Devanagari and Kannada script
  'चूतिया', 'चुतिया', 'मादरचोद', 'भेनचोद', 'बहनचोद', 'भोसड़ी', 'गांडू', 'गाण्डू', 'रंडी', 'लौड़ा', 'ಸೂಳೆ', 'ಬೋಳಿಮಗ', 'ತುಣ್ಣೆ', 'ತುಲ್ಲು',
];
// Matched only as whole words, because they hide inside real names.
export const WHOLE = ['shit', 'dick', 'cock', 'ass', 'arse', 'cum', 'sex', 'tit', 'tits', 'fag', 'rape', 'bc', 'mc', 'bsdk', 'mkc', 'bkl', 'lund', 'loda', 'lode', 'randi', 'chod', 'soole', 'boli', 'kutta', 'kutti', 'saali', 'kamina', 'kamine', 'gand', 'suar', 'isis', 'nazi', 'boob', 'boobs', 'nude', 'nudes'];

const ANY = [...new Set(ANYWHERE.map((w) => squeeze(normalise(w).replace(/\s/g, ''))))];
const WHOLE_SET = new Set(WHOLE.map((w) => normalise(w)));
const two = (s) => s.replace(/(\p{L})\1{2,}/gu, '$1$1');

/** True when a name contains a word we never show. */
/** Words you add in /admin/names. Loaded once from Supabase; the database checks them too. */
let EXTRA = [];
export const setExtraWords = (list = []) => { EXTRA = list.map((w) => normalise(w).replace(/\s/g, '')).filter((w) => w.length >= 2); };

export function isRude(name = '') {
  const n = normalise(name);
  if (!n) return false;
  const flat = n.replace(/\s/g, '');
  if (EXTRA.some((w) => flat.includes(w) || squeeze(flat).includes(w))) return true;
  const words = n.split(' ');
  if (words.some((w) => WHOLE_SET.has(w) || WHOLE_SET.has(two(w)) || WHOLE_SET.has(squeeze(w)))) return true;
  const joined = n.replace(/\s/g, '');
  const sq = squeeze(joined);
  return ANY.some((w) => joined.includes(w) || sq.includes(w));
}

/**
 * Check a name for a ticket. Returns { ok, name, reason }: the tidied name when it can be
 * shown, or why not. Letters, spaces and . ' - only, 2 to 24 characters, no links.
 */
export function checkName(raw = '') {
  const name = String(raw).replace(/\s+/g, ' ').trim();
  if (!name) return { ok: true, name: '' };
  if (/https?:|www\.|\.(com|in|net|org)\b|@/i.test(name)) return { ok: false, name, reason: 'Names only, no links.' };
  if (!/^[\p{L}\p{M} .'-]+$/u.test(name)) return { ok: false, name, reason: 'Letters and spaces only.' };
  if (name.replace(/[^\p{L}]/gu, '').length < 2) return { ok: false, name, reason: 'At least two letters.' };
  if (name.length > 24) return { ok: false, name, reason: '24 characters at most.' };
  if (isRude(name)) return { ok: false, rude: true, name, reason: 'That name can’t go on the wall, so your ticket will just say “A guest”.' };
  return { ok: true, name: name.replace(/\b\p{Ll}/gu, (m) => m.toUpperCase()) };
}

/** The first name that is safe to show publicly, or "A guest". */
export const publicName = (raw = '') => { const r = checkName(raw); return r.ok && r.name ? r.name.split(' ')[0] : 'A guest'; };
