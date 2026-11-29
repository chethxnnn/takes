import { useId } from 'react';
import { prog } from '../art/Art';

/* Shared drawing kit for the film. Ink line, warm flat colour, everything driven by --p. */
export const C = {
  ink: '#141413', ivory: '#faf9f5', paper: '#fffdf8', oat: '#e3dacc', kraft: '#d4a27f', clay: '#cc785c', clayDeep: '#a9583e',
  teal: '#5db8a6', amber: '#e8a55a', sky: '#6a9bcc', fig: '#b07a8c', olive: '#788c5d', night: '#1b1d26', navy: '#252a3a',
  skin: '#c68a62', skinShade: '#a8704c', hair: '#231c18', red: '#d64a3a',
};
export const L = { stroke: C.ink, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' };
export { prog };
/** Fade in between a and b. */
export const fadeIn = (a, b) => ({ opacity: prog(a, b) });
/** Visible only between a and b (with short fades). */
export const between = (a, b, f = 0.03) => ({ opacity: `calc(${prog(a, a + f)} * (1 - ${prog(b - f, b)}))` });
export const move = (a, b, dx = 0, dy = 0) => ({ transform: `translate(calc(${prog(a, b)} * ${dx}px), calc(${prog(a, b)} * ${dy}px))` });
export const uid = (p) => `${p}${useId().replace(/[^a-z0-9]/gi, '')}`;

/** A slow camera push across the whole frame, like a dolly in. */
export function Cam({ from = 1, to = 1.08, x = 960, y = 402, panX = 0, panY = 0, children }) {
  return (
    <g style={{ transform: `translate(calc(var(--p) * ${panX}px), calc(var(--p) * ${panY}px)) scale(calc(${from} + var(--p) * ${to - from}))`, transformOrigin: `${x}px ${y}px`, transformBox: 'view-box' }}>
      {children}
    </g>
  );
}

/** Vertical gradient sky. */
export function Sky({ top, bottom, id }) {
  return (
    <>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient></defs>
      <rect x="-200" y="-200" width="2320" height="1204" fill={`url(#${id})`} />
    </>
  );
}

/** A Bengaluru-ish skyline: towers, a few domes, lit windows. Deterministic. */
export function Skyline({ y = 640, color = '#2b2f3f', lit = C.amber, density = 1, litFrom = 0 }) {
  const b = [];
  let x = -40; let i = 0;
  while (x < 1980) {
    const w = 70 + ((i * 53) % 90); const h = 120 + ((i * 97) % 260) * density;
    b.push({ x, w, h, i }); x += w + 6; i += 1;
  }
  return (
    <g>
      {b.map((t) => (
        <g key={t.i}>
          <rect x={t.x} y={y - t.h} width={t.w} height={t.h + 200} fill={color} />
          {t.i % 7 === 3 && <path d={`M${t.x} ${y - t.h} q${t.w / 2} -${t.w * 0.6} ${t.w} 0z`} fill={color} />}
          {Array.from({ length: Math.floor(t.h / 34) * 2 }, (_, k) => {
            const cx = t.x + 14 + (k % 2) * (t.w - 40); const cy = y - t.h + 22 + Math.floor(k / 2) * 34;
            const on = (t.i * 7 + k * 3) % 5 < 2;
            return on ? <rect key={k} x={cx} y={cy} width="12" height="14" rx="2" fill={lit} style={{ opacity: `clamp(0, calc((var(--p) - ${litFrom + ((t.i + k) % 9) * 0.03}) * 12), .85)` }} /> : null;
          })}
        </g>
      ))}
    </g>
  );
}

export function Stars({ n = 60, h = 420 }) {
  return <g>{Array.from({ length: n }, (_, i) => <circle key={i} className={`twinkle t${i % 4}`} cx={(i * 337) % 1920} cy={(i * 131) % h} r={i % 5 ? 1.6 : 2.6} fill={C.ivory} opacity=".7" />)}</g>;
}

export function Rain({ n = 70, color = '#9fb4cc' }) {
  return <g className="rain">{Array.from({ length: n }, (_, i) => <path key={i} className={`drop d${i % 5}`} d={`M${(i * 211) % 1960} ${(i * 97) % 804} l-10 34`} stroke={color} strokeWidth="2.4" strokeLinecap="round" opacity=".55" />)}</g>;
}

/** Floating dust in a projector beam. */
export function Dust({ n = 40, x0 = 700, x1 = 1220, y0 = 0, y1 = 804 }) {
  return <g>{Array.from({ length: n }, (_, i) => <circle key={i} className={`dust u${i % 6}`} cx={x0 + ((i * 89) % (x1 - x0))} cy={y0 + ((i * 151) % (y1 - y0))} r={1 + (i % 3)} fill={C.ivory} opacity=".5" />)}</g>;
}

/** Big kinetic title text, drawn in the film's serif. */
export function Title({ x = 960, y = 402, size = 120, children, style, italic = false, color = C.ivory, anchor = 'middle', weight = 400, spacing = '-0.02em' }) {
  return <text x={x} y={y} textAnchor={anchor} fontFamily="var(--serif)" fontStyle={italic ? 'italic' : 'normal'} fontWeight={weight} fontSize={size} letterSpacing={spacing} fill={color} style={style}>{children}</text>;
}
export function Mono({ x, y, size = 22, children, style, color = C.ivory, anchor = 'start', spacing = '0.18em', opacity = 0.75 }) {
  return <text x={x} y={y} textAnchor={anchor} fontFamily="var(--mono)" fontSize={size} letterSpacing={spacing} fill={color} opacity={opacity} style={style}>{children}</text>;
}

/**
 * The hero. An original cartoon of the narrator, drawn front-on so he reads at any size.
 * age: baby | kid | teen | adult      outfit: school | tee | hoodie | formal
 * pose: stand | walk | sit | cheer | type | think | wave      hold: none | phone | laptop | trophy
 */
export function Hero({ x = 0, y = 0, s = 1, age = 'teen', outfit = 'tee', pose = 'stand', hold = 'none', glow, lanyard = false, backpack = false, mood = 'smile', seated = false, style, tint }) {
  if (age === 'baby') {
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`} style={style}><g className="hero">
        <path d="M-70 0 Q-80 -70 -40 -96 L40 -96 Q80 -70 70 0 Z" fill={C.paper} {...L} />
        <path d="M-56 -30 Q0 -6 56 -30" fill="none" stroke={C.sky} strokeWidth="6" strokeLinecap="round" />
        <circle cx="0" cy="-120" r="38" fill={C.skin} {...L} />
        <path d="M-30 -138 q18 -22 44 -10" fill="none" stroke={C.hair} strokeWidth="6" strokeLinecap="round" />
        <path d="M-14 -122 q4 4 8 0 M6 -122 q4 4 8 0" fill="none" stroke={C.ink} strokeWidth="3.4" strokeLinecap="round" />
        <ellipse cx="0" cy="-104" rx="8" ry="6" fill={C.ink} />
      </g></g>
    );
  }
  const k = age === 'kid' ? 0.78 : 1;
  const headR = age === 'kid' ? 52 : 46;
  const shirt = tint || { school: C.paper, tee: C.teal, hoodie: C.clay, formal: '#e8eef6' }[outfit] || C.teal;
  const pants = outfit === 'school' ? '#3d4a66' : outfit === 'formal' ? '#2f3442' : '#3a3f52';
  const top = -200 * k; const hip = -104 * k; const sh = top + 12;
  const arms = {
    stand: [[-50, sh, -64, hip - 8], [50, sh, 64, hip - 8]],
    walk: [[-50, sh, -60, hip - 4], [50, sh, 60, hip - 4]],
    sit: [[-50, sh, -40, hip + 4], [50, sh, 40, hip + 4]],
    type: [[-50, sh, -26, hip - 20], [50, sh, 26, hip - 20]],
    cheer: [[-50, sh, -96, top - 90], [50, sh, 96, top - 90]],
    think: [[-50, sh, -64, hip - 8], [46, sh, 22, top - 22]],
    wave: [[-50, sh, -64, hip - 8], [50, sh, 104, top - 70]],
  }[pose] || [];
  const hy = top - headR - 14;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} style={style}>
    <g className={`hero ${pose === 'walk' ? 'walk' : ''}`}>
      {glow && <ellipse cx="0" cy={hy + 30} rx="150" ry="170" fill={glow} opacity=".22" />}
      {backpack && <rect x="-66" y={top + 6} width="132" height={(hip - top) * 0.9} rx="24" fill={C.olive} {...L} />}
      {pose !== 'sit' && !seated && (
        <g>
          <g className="leg-l"><rect x={-36} y={hip - 4} width="28" height={-hip + 2} rx="12" fill={pants} {...L} /><ellipse cx={-24} cy="0" rx="24" ry="11" fill={C.ink} /></g>
          <g className="leg-r"><rect x={8} y={hip - 4} width="28" height={-hip + 2} rx="12" fill={pants} {...L} /><ellipse cx={24} cy="0" rx="24" ry="11" fill={C.ink} /></g>
        </g>
      )}
      <g className="arms">
        {arms.map(([x1, y1, x2, y2], i) => (
          <g key={i}>
            <path d={`M${x1} ${y1} Q${(x1 + x2) / 2 + (i ? 14 : -14)} ${(y1 + y2) / 2} ${x2} ${y2}`} fill="none" stroke={C.ink} strokeWidth="26" strokeLinecap="round" />
            <path d={`M${x1} ${y1} Q${(x1 + x2) / 2 + (i ? 14 : -14)} ${(y1 + y2) / 2} ${x2} ${y2}`} fill="none" stroke={shirt} strokeWidth="18" strokeLinecap="round" />
            <circle cx={x2} cy={y2} r="11" fill={C.skin} {...L} strokeWidth="3" />
          </g>
        ))}
      </g>
      <rect x="-52" y={top} width="104" height={hip - top + 14} rx="30" fill={shirt} {...L} />
      {outfit === 'hoodie' && <path d={`M-30 ${top + 4} Q0 ${top + 40} 30 ${top + 4}`} fill="none" {...L} strokeWidth="3" />}
      {outfit === 'school' && <path d={`M0 ${top + 6} l-9 14 9 46 9 -46z`} fill={C.clay} {...L} strokeWidth="3" />}
      {outfit === 'formal' && <path d={`M-20 ${top + 2} L0 ${top + 26} L20 ${top + 2}`} fill="none" {...L} strokeWidth="3" />}
      {lanyard && (<g><path d={`M-22 ${top + 4} L0 ${top + 62} L22 ${top + 4}`} fill="none" stroke={C.clay} strokeWidth="5" /><rect x="-16" y={top + 58} width="32" height="40" rx="5" fill={C.paper} {...L} strokeWidth="3" /><rect x="-9" y={top + 66} width="18" height="10" rx="2" fill={C.sky} /></g>)}
      <rect x="-13" y={top - 18} width="26" height="24" fill={C.skinShade} />
      <g className="head">
        <circle cx={-headR + 2} cy={hy + 6} r="10" fill={C.skin} {...L} strokeWidth="3" />
        <circle cx={headR - 2} cy={hy + 6} r="10" fill={C.skin} {...L} strokeWidth="3" />
        <circle cx="0" cy={hy} r={headR} fill={C.skin} {...L} />
        <path d={`M${-headR - 2} ${hy - 4} C${-headR} ${hy - headR - 22} ${headR + 6} ${hy - headR - 30} ${headR + 2} ${hy - 6} C${headR - 10} ${hy - 30} ${-6} ${hy - 26} ${-headR + 12} ${hy - 10} Z`} fill={C.hair} />
        <g className="eyes"><ellipse className="eye" cx="-16" cy={hy + 2} rx="5" ry="7" fill={C.ink} /><ellipse className="eye" cx="16" cy={hy + 2} rx="5" ry="7" fill={C.ink} /></g>
        <path d={`M-22 ${hy - 14} q8 -5 15 -1 M7 ${hy - 15} q8 -4 15 1`} fill="none" stroke={C.hair} strokeWidth="4" strokeLinecap="round" />
        {mood === 'smile' && <path d={`M-14 ${hy + 20} Q0 ${hy + 32} 14 ${hy + 20}`} fill="none" {...L} strokeWidth="3.6" />}
        {mood === 'grin' && <path d={`M-18 ${hy + 18} Q0 ${hy + 40} 18 ${hy + 18} Z`} fill={C.paper} {...L} strokeWidth="3.4" />}
        {mood === 'flat' && <path d={`M-12 ${hy + 24} h24`} fill="none" {...L} strokeWidth="3.6" />}
        {mood === 'wow' && <ellipse cx="0" cy={hy + 26} rx="8" ry="10" fill={C.ink} />}
        <circle cx="-30" cy={hy + 16} r="7" fill={C.clay} opacity=".35" /><circle cx="30" cy={hy + 16} r="7" fill={C.clay} opacity=".35" />
      </g>
      {hold === 'phone' && <rect x="10" y={top - 6} width="38" height="66" rx="8" fill={C.night} {...L} strokeWidth="3" />}
      {hold === 'laptop' && <g><rect x="-80" y={hip - 70} width="160" height="96" rx="8" fill="#2b2a27" {...L} /><circle cx="0" cy={hip - 22} r="10" fill={C.ivory} opacity=".6" /></g>}
      {hold === 'trophy' && <g transform={`translate(${arms[1]?.[2] ?? 60} ${(arms[1]?.[3] ?? top) - 20})`}><path d="M-22 -40 h44 v20 a22 22 0 0 1 -44 0z" fill={C.amber} {...L} strokeWidth="3" /><rect x="-6" y="0" width="12" height="16" fill={C.amber} {...L} strokeWidth="3" /><rect x="-18" y="14" width="36" height="9" rx="2" fill={C.kraft} {...L} strokeWidth="3" /></g>}
    </g>
    </g>
  );
}

/** A film-burn / light-leak transition overlay that flares between a and b. */
export function Flare({ a, b, color = C.amber }) {
  const id = uid('fl');
  return (
    <>
      <defs><radialGradient id={id}><stop offset="0" stopColor={color} stopOpacity=".95" /><stop offset=".6" stopColor={color} stopOpacity=".35" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient></defs>
      <rect x="-200" y="-200" width="2320" height="1204" fill={`url(#${id})`} style={{ opacity: `calc(${prog(a, (a + b) / 2)} * (1 - ${prog((a + b) / 2, b)}))`, mixBlendMode: 'screen' }} />
    </>
  );
}
