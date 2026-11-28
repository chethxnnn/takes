/** Token logic lives in facts.js (plain JS, also used by the build for SEO). */
export * from './facts';

/** "Let's cut *the next one* together." -> React nodes with <em>. */
export function rich(str = '') {
  const parts = String(str).split(/\*(.+?)\*/g);
  return parts.map((p, i) => (i % 2 ? { em: p, i } : p)).map((p) => (typeof p === 'string' ? p : <em key={p.i}>{p.em}</em>));
}
