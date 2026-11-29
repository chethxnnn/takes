/**
 * Self-hosts the hand-tracking engine, so no script loads from a third-party CDN.
 * Runs before dev and build: copies the WebAssembly files from the installed package
 * into public/mediapipe/wasm, and fetches the hand model once into public/mediapipe.
 * If the model cannot be downloaded (offline build), the app falls back to Google's copy.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const src = 'node_modules/@mediapipe/tasks-vision/wasm';
const out = 'public/mediapipe';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

mkdirSync(join(out, 'wasm'), { recursive: true });
if (existsSync(src)) {
  for (const f of readdirSync(src)) {
    const to = join(out, 'wasm', f);
    if (!existsSync(to) || statSync(to).size !== statSync(join(src, f)).size) copyFileSync(join(src, f), to);
  }
  console.log('[mediapipe] engine files ready');
} else console.warn('[mediapipe] package not installed, skipping');

const model = join(out, 'hand_landmarker.task');
if (!existsSync(model)) {
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
    const r = await fetch(MODEL, { signal: ctrl.signal }); clearTimeout(t);
    if (!r.ok) throw new Error(String(r.status));
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 1_000_000) throw new Error('model looks too small');
    writeFileSync(model, buf);
    console.log(`[mediapipe] model saved (${(buf.length / 1048576).toFixed(1)} MB)`);
  } catch (e) { console.warn(`[mediapipe] model not downloaded (${e.message}); the app will use Google's copy`); }
}
