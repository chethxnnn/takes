import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import seed from '../data/seed.json';
import { applyTokens, today } from './tokens';

const SB_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
export const MODE = SB_URL && SB_KEY ? 'supabase' : 'local';

// Visitors only ever read, so they get a plain fetch. The full Supabase client
// (auth, storage) is loaded on demand, which keeps it out of the public bundle.
let client = null;
export async function getSupabase() {
  if (MODE !== 'supabase') return null;
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js');
    client = createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'takes.auth' } });
  }
  return client;
}
const sbHeaders = () => (SB_KEY.startsWith('eyJ') ? { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } : { apikey: SB_KEY });
async function fetchSections() {
  const r = await fetch(`${SB_URL}/rest/v1/sections?select=key,data`, { headers: sbHeaders() });
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  return r.json();
}

/**
 * Public writes for the visitor features (time capsule notes, reactions). Each table
 * allows anonymous inserts only, see supabase/extras.sql. Returns false when the
 * table is not set up yet, so callers can fall back quietly.
 */
export async function publicInsert(table, row) {
  if (MODE !== 'supabase') return false;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/${table}`, { method: 'POST', headers: { ...sbHeaders(), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) });
    return r.ok;
  } catch { return false; }
}
export async function publicSelect(path) {
  if (MODE !== 'supabase') return null;
  try { const r = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: sbHeaders() }); return r.ok ? r.json() : null; } catch { return null; }
}

const LOCAL_KEY = 'takes.content.v2';
const CACHE_KEY = 'takes.cache.v2';
export const SECTIONS = Object.keys(seed);

const read = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota or private mode */ } };
/** sessionStorage that never throws (sandboxed frames and private modes can refuse it). */
export const ss = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } },
  del: (k) => { try { sessionStorage.removeItem(k); } catch { /* ignore */ } },
};

/** Fill any section missing from stored data with the seed, so new fields never crash old content. */
export function normalise(data) {
  const out = { ...seed };
  if (data && typeof data === 'object') {
    for (const key of SECTIONS) {
      if (data[key] === undefined || data[key] === null) continue;
      if (Array.isArray(seed[key])) out[key] = Array.isArray(data[key]) ? data[key] : seed[key];
      else out[key] = { ...seed[key], ...data[key] };
    }
  }
  return out;
}

/**
 * The deployed voice pack (public/voice/voice-pack.json) is the truth about the audio
 * files: their exact length and caption cues. Any chapter or project whose voice-over
 * points at one of those files (or has none) is linked to it here, so regenerating the
 * voices and pushing is enough; no admin import, and captions never drift from audio.
 */
const path = (u = '') => String(u).split('?')[0];
export function withPack(data, pack) {
  if (!pack || !data) return data;
  const link = (list = []) => list.map((x) => {
    const v = pack[x.id];
    if (!v?.url || (x.voice?.url && path(x.voice.url) !== path(v.url))) return x;
    if (x.voice?.url === v.url && x.voice?.duration === v.duration) return x;
    return { ...x, voice: { url: v.url, duration: v.duration, cues: v.cues || [] } };
  });
  return { ...data, chapters: link(data.chapters), projects: link(data.projects) };
}

const Ctx = createContext(null);

export function ContentProvider({ children }) {
  const [raw, setRaw] = useState(() => normalise(MODE === 'local' ? read(LOCAL_KEY) : read(CACHE_KEY)));
  const [status, setStatus] = useState(MODE === 'local' ? 'local' : 'loading');
  const [pack, setPack] = useState(null);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}voice/voice-pack.json`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then(setPack).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    if (MODE === 'local') { setRaw(normalise(read(LOCAL_KEY))); setStatus('local'); return; }
    try {
      const data = await fetchSections();
      const obj = {};
      (data || []).forEach((r) => { if (!r.key.startsWith('_')) obj[r.key] = r.data; });
      const next = normalise(obj);
      setRaw(next);
      write(CACHE_KEY, next);
      setStatus('live');
    } catch {
      setStatus('offline');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Keep other open tabs (and the admin) in sync in local mode.
  useEffect(() => {
    if (MODE !== 'local') return undefined;
    const onStorage = (e) => { if (e.key === LOCAL_KEY) setRaw(normalise(read(LOCAL_KEY))); };
    addEventListener('storage', onStorage);
    return () => removeEventListener('storage', onStorage);
  }, []);

  const replaceLocal = useCallback((next) => {
    const n = normalise(next);
    setRaw(n);
    write(MODE === 'local' ? LOCAL_KEY : CACHE_KEY, n);
  }, []);

  // `content` is what visitors see: tokens like {company} or {age} already filled in.
  // Re-fill tokens when the date changes in your home time zone, so {age} ticks over on
  // your birthday even if a visitor keeps the tab open past midnight.
  const linked = useMemo(() => withPack(raw, pack), [raw, pack]);
  const tz = raw.settings?.timezone;
  const [day, setDay] = useState(() => today(tz).key);
  useEffect(() => {
    const id = setInterval(() => { const k = today(tz).key; setDay((d) => (d === k ? d : k)); }, 30000);
    return () => clearInterval(id);
  }, [tz]);
  const content = useMemo(() => applyTokens(linked), [linked, day]); // eslint-disable-line react-hooks/exhaustive-deps
  const value = useMemo(() => ({ content, raw: linked, status, reload: load, replaceLocal }), [content, linked, status, load, replaceLocal]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useContent = () => useContext(Ctx);

/* ───────── Admin persistence ───────── */
const TOKEN_KEY = 'takes.admin.token';
export const DEMO_PASSCODE = 'chethan';

async function assertAdmin() {
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc('is_admin');
  if (error) throw new Error('Could not check admin access. Did you run supabase/schema.sql?');
  if (!data) { await supabase.auth.signOut(); throw new Error('This account is not on the admin list. Add its email to the admins table.'); }
}

export const adminApi = {
  async login(email, password) {
    if (MODE === 'local') {
      if (password.trim().toLowerCase() !== DEMO_PASSCODE) throw new Error('That passcode is not right.');
      ss.set(TOKEN_KEY, 'local');
      return true;
    }
    const supabase = await getSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message);
    await assertAdmin();
    return true;
  },
  async logout() {
    ss.del(TOKEN_KEY);
    if (MODE === 'supabase') await (await getSupabase()).auth.signOut();
  },
  async verify() {
    if (MODE === 'local') return ss.get(TOKEN_KEY) === 'local';
    const supabase = await getSupabase();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return false;
    try { await assertAdmin(); return true; } catch { return false; }
  },
  async saveSection(key, data, current) {
    const next = normalise({ ...current, [key]: data });
    if (MODE === 'local') { write(LOCAL_KEY, next); return next; }
    const supabase = await getSupabase();
    const { error } = await supabase.from('sections').upsert({ key, data, updated_at: new Date().toISOString() });
    if (error) throw new Error(/row-level security|permission|JWT/i.test(error.message) ? 'Not allowed. Sign in again with your admin account.' : error.message);
    return next;
  },
  async saveAll(all) {
    const n = normalise(all);
    if (MODE === 'local') { write(LOCAL_KEY, n); return n; }
    const rows = SECTIONS.map((key) => ({ key, data: n[key], updated_at: new Date().toISOString() }));
    const supabase = await getSupabase();
    const { error } = await supabase.from('sections').upsert(rows);
    if (error) throw new Error(error.message);
    return n;
  },
  async upload(file) {
    if (MODE === 'local') {
      // Demo mode: keep small files inline so the preview still works.
      if (file.size > 1_500_000) throw new Error('In demo mode files must be under 1.5 MB. Connect Supabase for real uploads.');
      return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
    }
    const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
    const path = `uploads/${Date.now().toString(36)}-${safe}`;
    const supabase = await getSupabase();
    const { error } = await supabase.storage.from('media').upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw new Error(error.message);
    return supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
  },
  resetLocal() { try { localStorage.removeItem(LOCAL_KEY); } catch { /* ignore */ } return normalise(null); },
};

export { seed };
