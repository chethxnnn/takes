/**
 * The reaction heatmap. Every emoji thrown during the film is filed under the scene and
 * the two-second slot it landed in. With supabase/extras.sql applied, everyone's reactions
 * add up into one heatmap; without it, the heatmap is this browser's own.
 */
import { publicInsert, publicSelect } from './content';

const KEY = 'takes.heat.v1';
const SLOT = 2;
let local = {};
try { local = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* ignore */ }
let global = null;

export const slotOf = (sec) => Math.floor(Math.max(0, sec) / SLOT);
export const SLOT_SEC = SLOT;

export function addReaction(scene, sec, emoji) {
  const k = `${scene}:${slotOf(sec)}`;
  local[k] = (local[k] || 0) + 1;
  if (global) global[k] = (global[k] || 0) + 1;
  try { localStorage.setItem(KEY, JSON.stringify(local)); } catch { /* ignore */ }
  publicInsert('reactions', { scene: String(scene).slice(0, 60), slot: slotOf(sec), emoji: String(emoji).slice(0, 8) });
}

export async function loadHeat() {
  const rows = await publicSelect('reaction_heat?select=scene,slot,n');
  if (Array.isArray(rows)) { global = {}; rows.forEach((r) => { global[`${r.scene}:${r.slot}`] = Number(r.n) || 0; }); }
  return heat();
}
export const heat = () => global || local;
export const isGlobal = () => !!global;
