/**
 * Real exports of an edit, for people who edit for a living:
 *   FCPXML - opens in Final Cut Pro (and DaVinci Resolve) as a timeline of titled clips with markers
 *   EDL    - CMX 3600, the oldest interchange format there is; any NLE imports it
 *   SRT    - the voice-over captions, timed to the edit
 * The clips are placeholders named after each scene, so the structure and timing travel.
 */
import { sentences, captionIndex, FPS } from './sequence';

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const frames = (t) => Math.round(t * FPS);
const rt = (t) => `${frames(t)}/${FPS}s`;
const p2 = (n) => String(n).padStart(2, '0');
const tcF = (f) => `${p2(Math.floor(f / (FPS * 3600)))}:${p2(Math.floor(f / (FPS * 60)) % 60)}:${p2(Math.floor(f / FPS) % 60)}:${p2(f % FPS)}`;
const slug = (s = '') => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'edit';

export function download(name, text, type = 'text/plain') {
  const url = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function toFCPXML(seq, scenes, by = '') {
  const T = scenes.length ? scenes[scenes.length - 1].end : 0;
  const clips = scenes.map((s) => {
    const lines = sentences(s.script || '');
    const markers = s.data?.voice?.cues?.length === lines.length
      ? lines.map((l, i) => `          <marker start="${rt(s.data.voice.cues[i] + 0.3)}" duration="1/${FPS}s" value="${esc(l.slice(0, 120))}"/>`).join('\n') : '';
    return `        <gap name="${esc(s.label)}" offset="${rt(s.start)}" start="0s" duration="${rt(s.dur)}">
          <note>${esc(`${s.group} · ${s.file}`)}</note>
${markers}
        </gap>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.10">
  <resources>
    <format id="r1" name="FFVideoFormat1080p24" frameDuration="1/${FPS}s" width="1920" height="1080"/>
  </resources>
  <library>
    <event name="Takes">
      <project name="${esc(seq.name)}">
        <sequence format="r1" duration="${rt(T)}" tcStart="0s" tcFormat="NDF">
          <spine>
${clips}
          </spine>
        </sequence>
      </project>
    </event>
  </library>
  <!-- Exported from Takes${by ? ` by ${esc(by)}` : ''}. Each gap is a scene; markers are the voice-over lines. -->
</fcpxml>
`;
}

export function toEDL(seq, scenes) {
  const head = `TITLE: ${seq.name.toUpperCase().slice(0, 60)}\nFCM: NON-DROP FRAME\n\n`;
  const rows = scenes.map((s, i) => {
    const a = frames(s.start); const b = frames(s.end); const len = b - a;
    const n = String(i + 1).padStart(3, '0');
    return `${n}  BL       V     C        ${tcF(0)} ${tcF(len)} ${tcF(a + 3600 * FPS)} ${tcF(b + 3600 * FPS)}\n* FROM CLIP NAME: ${s.file}\n* COMMENT: ${s.label}\n`;
  }).join('\n');
  return head + rows;
}

export function toSRT(scenes) {
  const t = (x) => { const ms = Math.max(0, Math.round(x * 1000)); return `${p2(Math.floor(ms / 3600000))}:${p2(Math.floor(ms / 60000) % 60)}:${p2(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`; };
  const out = []; let n = 1;
  scenes.forEach((s) => {
    const lines = sentences(s.script || '');
    if (!lines.length) return;
    // Find where each line starts by asking the same function the captions use.
    const starts = lines.map(() => null);
    for (let k = 0; k <= 400; k++) { const i = captionIndex(s, k / 400); if (starts[i] == null) starts[i] = (k / 400) * s.dur; }
    lines.forEach((l, i) => {
      const a = s.start + (starts[i] ?? 0);
      const nxt = starts.slice(i + 1).find((x) => x != null);
      const b = s.start + (nxt ?? s.dur);
      out.push(`${n++}\n${t(a)} --> ${t(Math.max(a + 0.8, b - 0.05))}\n${l}\n`);
    });
  });
  return out.join('\n');
}

export function exportFile(kind, seq, scenes, by) {
  const base = `takes-${slug(seq.name)}`;
  if (kind === 'fcpxml') download(`${base}.fcpxml`, toFCPXML(seq, scenes, by), 'application/xml');
  else if (kind === 'edl') download(`${base}.edl`, toEDL(seq, scenes));
  else if (kind === 'srt') download(`${base}.srt`, toSRT(scenes));
}

/**
 * Record the edit as a real video file: the browser captures this tab (you approve it),
 * crops to the frame where Region Capture is supported, mixes in the voice-over, and
 * saves a WebM when playback reaches the end.
 */
export async function recordVideo({ target, audioEl, start, stop, onState }) {
  if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') throw new Error('This browser cannot record a tab. Try Chrome or Edge on a computer.');
  const display = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, displaySurface: 'browser' }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' });
  const [track] = display.getVideoTracks();
  try { if (window.CropTarget && target && track.cropTo) await track.cropTo(await window.CropTarget.fromElement(target)); } catch { /* full tab then */ }
  const tracks = [track];
  try { const a = audioEl?.captureStream?.() || audioEl?.mozCaptureStream?.(); a?.getAudioTracks().forEach((t) => tracks.push(t)); } catch { /* no audio */ }
  const stream = new MediaStream(tracks);
  const type = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6_000_000 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise((res) => { rec.onstop = () => { display.getTracks().forEach((t) => t.stop()); res(new Blob(chunks, { type: 'video/webm' })); }; });
  track.addEventListener('ended', () => { if (rec.state !== 'inactive') rec.stop(); });
  rec.start(500); onState?.('recording');
  start();
  const finish = () => { if (rec.state !== 'inactive') rec.stop(); stop?.(); };
  return { finish, done };
}
