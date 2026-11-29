import { useMemo } from 'react';
import qrcode from 'qrcode-generator';

/** QR matrix for a string (error correction M, smallest version that fits). */
export function qrMatrix(text) {
  const q = qrcode(0, 'M');
  q.addData(text); q.make();
  const n = q.getModuleCount();
  return { n, dark: (r, c) => q.isDark(r, c) };
}

/** A crisp, scalable QR code as one SVG path. */
export function QR({ value, size = 96, fg = 'currentColor', bg = 'transparent', margin = 2, label, className }) {
  const d = useMemo(() => {
    const { n, dark } = qrMatrix(value);
    let p = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (dark(r, c)) p += `M${c + margin} ${r + margin}h1v1h-1z`;
    return { p, n: n + margin * 2 };
  }, [value, margin]);
  return (
    <svg className={className} width={size} height={size} viewBox={`0 0 ${d.n} ${d.n}`} shapeRendering="crispEdges" role="img" aria-label={label || `QR code for ${value}`}>
      <rect width={d.n} height={d.n} fill={bg} />
      <path d={d.p} fill={fg} />
    </svg>
  );
}

/** Draw a QR code into a canvas context (for downloadable PNGs). */
export function drawQR(ctx, value, x, y, size, fg = '#111', bg = '#fff') {
  const { n, dark } = qrMatrix(value);
  const m = 2; const cell = size / (n + m * 2);
  ctx.fillStyle = bg; ctx.fillRect(x, y, size, size);
  ctx.fillStyle = fg;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (dark(r, c)) ctx.fillRect(x + (c + m) * cell, y + (r + m) * cell, Math.ceil(cell), Math.ceil(cell));
}

export const siteUrl = (path = '/') => `${typeof location !== 'undefined' ? location.origin : 'https://takes-ten.vercel.app'}${path}`;
