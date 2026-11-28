import { useId } from 'react';
/* Original illustrations for each chapter. Ink line, clay and oat fills.
   Everything is driven by the CSS variable --p (0 to 1, playback progress
   through the clip), so scrubbing the timeline literally draws the picture. */

const INK = '#141413';
const CLAY = '#cc785c';
const OAT = '#e3dacc';
const KRAFT = '#d4a27f';
const PAPER = '#fffdf8';
const LINE = { stroke: INK, strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };

/** progress between a and b, 0..1, as a CSS expression */
export const prog = (a, b) => `clamp(0, calc((var(--p) - ${a}) / ${b - a}), 1)`;
const draw = (a, b) => ({ strokeDasharray: 1, strokeDashoffset: `calc(1 - ${prog(a, b)})` });
const appear = (a, b) => ({ opacity: prog(a, b) });

function Diary({ label = 'Engineer' }) {
  const uid = `aim${useId().replace(/[^a-z0-9]/gi, '')}`;
  return (
    <svg viewBox="0 0 800 640" aria-hidden="true">
      <ellipse cx="420" cy="560" rx="330" ry="34" fill={OAT} opacity=".7" />
      {/* the stack of old diaries, one per year */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${70 + i * 6} ${470 - i * 34})`}>
          <rect width="190" height="30" rx="5" fill={i === 1 ? KRAFT : OAT} stroke={INK} strokeWidth="3" />
          <path d="M18 15h60" stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity=".55" />
          <text x="150" y="20" fontFamily="var(--mono)" fontSize="13" fill={INK} opacity=".7">{2017 + i}</text>
        </g>
      ))}
      <g transform="rotate(-3 470 320)">
        <path d="M280 150 Q380 130 470 160 L470 500 Q380 470 280 490 Z" fill={PAPER} {...LINE} />
        <path d="M470 160 Q560 130 660 150 L660 490 Q560 470 470 500 Z" fill={PAPER} {...LINE} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M300 ${230 + i * 40} Q380 ${218 + i * 40} 455 ${238 + i * 40}`} stroke={INK} strokeWidth="1.6" opacity=".22" fill="none" />
        ))}
        <path d="M330 200 l10 -22 10 22 -22 -14 h24 z" fill={CLAY} stroke={INK} strokeWidth="2" strokeLinejoin="round" style={appear(0.05, 0.15)} />
        <text x="490" y="230" fontFamily="var(--sans)" fontWeight="600" fontSize="22" letterSpacing="2" fill={INK} opacity=".6">AIM</text>
        <defs>
          <clipPath id={uid}><rect x="488" y="250" width="215" height="80" style={{ transform: `scaleX(${prog(0.12, 0.55)})`, transformOrigin: '488px 0', transformBox: 'view-box' }} /></clipPath>
        </defs>
        <text x="490" y="304" fontFamily="var(--serif)" fontStyle="italic" fontSize={label.length > 9 ? Math.max(28, 460 / label.length) : 50} fill={INK} clipPath={`url(#${uid})`}>{label}</text>
        <path d="M492 322 Q560 336 650 318" stroke={CLAY} strokeWidth="5" strokeLinecap="round" fill="none" pathLength="1" style={draw(0.55, 0.7)} />
        <text x="490" y="392" fontFamily="var(--sans)" fontWeight="600" fontSize="16" letterSpacing="2" fill={INK} opacity=".45">BACKUP PLAN</text>
        <path d="M492 420 h120" stroke={INK} strokeWidth="2" strokeDasharray="6 8" opacity=".35" />
        <g style={{ transform: `translateX(calc(${prog(0.12, 0.55)} * 160px))` }}>
          <g transform="rotate(32 500 280)">
            <rect x="490" y="200" width="16" height="92" rx="5" fill={CLAY} stroke={INK} strokeWidth="3" />
            <path d="M490 292 L498 312 L506 292" fill={INK} />
            <rect x="490" y="200" width="16" height="22" rx="4" fill={INK} />
          </g>
        </g>
      </g>
    </svg>
  );
}

function Wifi() {
  const nets = ['Sharma_Home', 'JioFiber_5G', 'TP-LINK_A3F', 'Hidden network'];
  return (
    <svg viewBox="0 0 800 640" aria-hidden="true">
      <ellipse cx="400" cy="580" rx="300" ry="26" fill={OAT} opacity=".7" />
      {[0, 1, 2].map((k) => (
        <path key={k} d={`M${250 - 36 - k * 42} ${120 - k * 8} A ${50 + k * 46} ${50 + k * 46} 0 0 1 ${250 + 36 + k * 42} ${120 - k * 8}`} {...LINE} strokeWidth="6" style={{ opacity: `clamp(.15, calc(var(--p) * 5 - ${k}), 1)` }} transform={`translate(0 ${k * 14})`} />
      ))}
      <circle cx="250" cy="138" r="9" fill={INK} />
      <rect x="130" y="180" width="240" height="380" rx="34" fill={PAPER} {...LINE} />
      <rect x="215" y="196" width="70" height="12" rx="6" fill={INK} />
      {nets.map((n, i) => (
        <g key={n} transform={`translate(154 ${240 + i * 74})`} style={{ opacity: `clamp(.2, calc(var(--p) * 6 - ${i * 0.8}), 1)` }}>
          <rect width="192" height="58" rx="12" fill={i === 2 ? '#f5e7df' : '#f3efe7'} stroke={i === 2 ? CLAY : 'none'} strokeWidth="2.5" />
          <text x="16" y="35" fontFamily="var(--sans)" fontSize="15" fill={INK}>{n}</text>
          <rect x="160" y="22" width="14" height="12" rx="2" fill={i === 2 ? CLAY : INK} opacity=".8" />
        </g>
      ))}
      {/* the padlock */}
      <g transform="translate(470 230)">
        <path d="M60 110 V70 a60 60 0 0 1 120 0 V110" {...LINE} strokeWidth="14" stroke={INK} style={{ transform: `translateY(calc(${prog(0.55, 0.7)} * -46px))` }} />
        <rect x="30" y="110" width="180" height="150" rx="22" style={{ fill: `color-mix(in srgb, ${CLAY} calc(${prog(0.55, 0.7)} * 100%), ${OAT})` }} stroke={INK} strokeWidth="4" />
        <circle cx="120" cy="175" r="14" fill={INK} />
        <path d="M120 185 v30" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${505 + i * 62} ${530 - (i % 2) * 6})`} style={appear(0.68 + i * 0.07, 0.75 + i * 0.07)}>
          <path d="M0 14 L26 0 L52 14 L52 44 L26 58 L0 44 Z" fill={i === 1 ? KRAFT : PAPER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M0 14 L26 28 L52 14 M26 28 V58" stroke={INK} strokeWidth="2.5" fill="none" />
        </g>
      ))}
      <text x="505" y="510" fontFamily="var(--mono)" fontSize="15" fill={INK} opacity=".55" style={appear(0.68, 0.75)}>mod_apk x47</text>
    </svg>
  );
}

function KineMaster() {
  return (
    <svg viewBox="0 0 800 640" aria-hidden="true">
      <ellipse cx="400" cy="560" rx="320" ry="28" fill={OAT} opacity=".7" />
      <rect x="90" y="220" width="620" height="300" rx="46" fill={PAPER} {...LINE} />
      <rect x="120" y="248" width="560" height="244" rx="18" fill="#f3efe7" />
      <rect x="140" y="268" width="250" height="140" rx="10" fill={INK} />
      <path d="M248 312 v52 l42 -26 z" fill={PAPER} />
      {[[0, 410, 120, CLAY], [1, 410, 200, '#5db8a6'], [2, 400, 260, KRAFT]].map(([r, x, w, c]) => (
        <rect key={r} x={x} y={274 + r * 40} width={w} height="28" rx="7" fill={c} stroke={INK} strokeWidth="2.5" />
      ))}
      {[0, 1, 2, 3].map((r) => <rect key={r} x={140 + r * 132} y="428" width="120" height="44" rx="8" fill={[CLAY, '#5db8a6', KRAFT, OAT][r]} stroke={INK} strokeWidth="2.5" opacity=".9" />)}
      <g style={{ transform: `translateX(calc(var(--p) * 380px))` }}>
        <path d="M300 420 v68" stroke={CLAY} strokeWidth="4" strokeLinecap="round" />
        <path d="M292 414 h16 l-8 10 z" fill={CLAY} />
      </g>
      {[[0.28, 210, -8], [0.5, 400, 6], [0.72, 590, -4]].map(([a, x, rot]) => (
        <g key={x} style={{ opacity: prog(a, a + 0.04), transform: `scale(calc(1.5 - ${prog(a, a + 0.06)} * .5))`, transformOrigin: `${x}px 130px`, transformBox: 'view-box' }}>
          <g transform={`rotate(${rot} ${x} 130)`}>
            <circle cx={x} cy="130" r="64" fill="none" stroke="#c64545" strokeWidth="7" />
            <circle cx={x} cy="130" r="50" fill="none" stroke="#c64545" strokeWidth="2.5" />
            <text x={x} y="152" textAnchor="middle" fontFamily="var(--serif)" fontWeight="600" fontSize="64" fill="#c64545">©</text>
          </g>
        </g>
      ))}
    </svg>
  );
}

function Badge() {
  return (
    <svg viewBox="0 0 800 640" aria-hidden="true">
      <path d="M150 60 L330 300 L330 620 L60 620 L60 120 Z" fill="#2b2a27" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M650 60 L470 300 L470 620 L740 620 L740 120 Z" fill="#2b2a27" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M330 300 L400 230 L470 300 L470 620 L330 620 Z" fill={PAPER} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M400 230 L380 360 L400 400 L420 360 Z" fill={CLAY} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* result slip sliding out of the pocket */}
      <g style={{ transform: `translateY(calc(${prog(0.35, 0.7)} * -150px))` }}>
        <rect x="520" y="430" width="150" height="190" rx="6" fill={PAPER} stroke={INK} strokeWidth="3" />
        <text x="545" y="470" fontFamily="var(--sans)" fontWeight="600" fontSize="13" letterSpacing="2" fill={INK} opacity=".55">CBSE X</text>
        <text x="540" y="535" fontFamily="var(--serif)" fontSize="58" fill={INK}>86<tspan fontSize="30">%</tspan></text>
      </g>
      <path d="M500 420 h190 v200 h-190 z" fill="#2b2a27" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M500 420 q95 40 190 0" fill="none" stroke={INK} strokeWidth="3" />
      {/* the badge */}
      <g style={{ transform: `rotate(calc(-14deg + ${prog(0, 0.25)} * 14deg))`, transformOrigin: '210px 330px', transformBox: 'view-box' }}>
        <path d="M210 250 L270 272 L264 352 Q252 398 210 420 Q168 398 156 352 L150 272 Z" fill={KRAFT} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <path d="M210 270 L252 286 L247 348 Q238 382 210 398 Q182 382 173 348 L168 286 Z" fill="none" stroke={INK} strokeWidth="2" opacity=".5" />
        <path d="M210 300 l9 20 22 2 -17 14 6 22 -20 -12 -20 12 6 -22 -17 -14 22 -2 z" fill={PAPER} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M130 420 L290 420 L300 460 L210 448 L120 460 Z" fill={CLAY} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
        <text x="210" y="444" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="17" letterSpacing="3" fill={PAPER}>CAPTAIN</text>
      </g>
    </svg>
  );
}

function Cams() {
  return (
    <svg viewBox="0 0 800 640" aria-hidden="true">
      <ellipse cx="400" cy="590" rx="320" ry="22" fill={OAT} opacity=".7" />
      <rect x="120" y="90" width="560" height="380" rx="20" fill={INK} stroke={INK} strokeWidth="4" />
      <rect x="140" y="110" width="520" height="340" rx="8" fill="#222120" />
      <path d="M70 470 h660 l-40 70 h-580 z" fill={OAT} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M350 470 h100 l-8 14 h-84 z" fill={INK} opacity=".25" />
      {Array.from({ length: 9 }, (_, i) => {
        const x = 152 + (i % 3) * 170, y = 122 + Math.floor(i / 3) * 108, me = i === 4;
        return (
          <g key={i}>
            <rect x={x} y={y} width="156" height="96" rx="8" fill="#353330" stroke={me ? CLAY : 'none'} strokeWidth="4" style={{ fill: `color-mix(in srgb, #4a4744 calc((1 - clamp(0, calc(var(--p) * 9 - ${i}), 1)) * 100%), #2a2927)` }} />
            <rect x={x + 62} y={y + 34} width="24" height="18" rx="3" fill="none" stroke="#8e8b82" strokeWidth="2.5" />
            <path d={`M${x + 86} ${y + 39} l10 -5 v20 l-10 -5`} fill="none" stroke="#8e8b82" strokeWidth="2.5" strokeLinejoin="round" />
            <path d={`M${x + 58} ${y + 58} L${x + 98} ${y + 30}`} stroke="#8e8b82" strokeWidth="2.5" strokeLinecap="round" />
            <text x={x + 10} y={y + 86} fontFamily="var(--sans)" fontSize="12" fill={me ? CLAY : '#8e8b82'}>{me ? 'You (muted)' : `student_${i + 1}`}</text>
          </g>
        );
      })}
      {['z', 'z', 'z'].map((z, i) => (
        <text key={i} x={470 + i * 26} y={300 - i * 30} fontFamily="var(--serif)" fontStyle="italic" fontSize={26 + i * 8} fill={PAPER} style={{ opacity: `clamp(0, calc(var(--p) * 4 - ${1 + i * 0.5}), .9)` }}>{z}</text>
      ))}
      <g style={{ opacity: prog(0.7, 0.74), transform: `rotate(-7deg) scale(calc(1.25 - ${prog(0.7, 0.78)} * .25))`, transformOrigin: '600px 470px', transformBox: 'view-box' }}>
        <rect x="520" y="400" width="180" height="150" fill="#f2d98c" stroke={INK} strokeWidth="3" />
        <path d="M520 400 h180 v18 h-180 z" fill="#e6c76a" />
        <text x="546" y="500" fontFamily="var(--serif)" fontSize="64" fill={INK}>96<tspan fontSize="32">%</tspan></text>
        <text x="548" y="532" fontFamily="var(--sans)" fontSize="15" fill={INK} opacity=".7">Class 12, anyway</text>
      </g>
    </svg>
  );
}

function Sea() {
  const wave = (y, amp) => { let d = `M-400 ${y}`; for (let x = -400; x <= 1300; x += 80) d += ` q40 ${-amp} 80 0`; return d; };
  return (
    <svg viewBox="0 0 800 640" aria-hidden="true">
      <circle cx="640" cy="120" r="56" fill={KRAFT} stroke={INK} strokeWidth="3.5" />
      {[0, 1, 2, 3].map((k) => (
        <path key={k} d={wave(240 + k * 92, 26 - k * 3)} {...LINE} strokeWidth={4 - k * 0.5} opacity={1 - k * 0.15} style={{ transform: `translateX(calc(var(--p) * ${-90 - k * 40}px))` }} />
      ))}
      {Array.from({ length: 22 }, (_, i) => {
        const x = (i * 131) % 760 + 20, y = 290 + ((i * 53) % 290);
        return (
          <g key={i} style={{ transform: `translateX(calc(var(--p) * ${((i % 5) - 2) * 18}px))` }}>
            <path d={`M${x} ${y} q16 -12 32 0 q-16 12 -32 0 z M${x + 32} ${y} l12 -8 v16 z`} fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" opacity=".55" />
          </g>
        );
      })}
      <g style={{ transform: `translateX(calc(var(--p) * 420px))` }}>
        <path d="M120 420 q50 -40 100 0 q-50 40 -100 0 z M220 420 l34 -24 v48 z" fill={CLAY} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="146" cy="414" r="5" fill={INK} />
        {[0, 1, 2].map((b) => <circle key={b} cx={100 - b * 18} cy={400 - b * 26} r={5 + b * 2} fill="none" stroke={INK} strokeWidth="2" opacity=".5" />)}
      </g>
    </svg>
  );
}

function Hack() {
  return (
    <svg viewBox="0 0 800 640" aria-hidden="true">
      <ellipse cx="400" cy="580" rx="320" ry="24" fill={OAT} opacity=".7" />
      <circle cx="250" cy="250" r="160" fill={PAPER} {...LINE} strokeWidth="5" />
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <path key={i} d={`M${250 + Math.cos(a) * 140} ${250 + Math.sin(a) * 140} L${250 + Math.cos(a) * (i % 3 ? 128 : 118)} ${250 + Math.sin(a) * (i % 3 ? 128 : 118)}`} stroke={INK} strokeWidth={i % 3 ? 3 : 5} strokeLinecap="round" />; })}
      <g style={{ transform: `rotate(calc(var(--p) * 720deg))`, transformOrigin: '250px 250px', transformBox: 'view-box' }}><path d="M250 250 L250 140" stroke={CLAY} strokeWidth="7" strokeLinecap="round" /></g>
      <g style={{ transform: `rotate(calc(var(--p) * 60deg))`, transformOrigin: '250px 250px', transformBox: 'view-box' }}><path d="M250 250 L320 250" stroke={INK} strokeWidth="9" strokeLinecap="round" /></g>
      <circle cx="250" cy="250" r="12" fill={INK} />
      {/* the can pyramid */}
      {[[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]].map(([cx, row], i) => (
        <g key={i} transform={`translate(${480 + cx * 76} ${470 - row * 104})`} style={appear(0.1 + i * 0.12, 0.16 + i * 0.12)}>
          <rect width="64" height="100" rx="10" fill={i % 2 ? CLAY : KRAFT} stroke={INK} strokeWidth="3.5" />
          <rect x="6" y="-6" width="52" height="12" rx="5" fill={OAT} stroke={INK} strokeWidth="3" />
          <path d="M14 40 h36 M14 54 h22" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity=".55" />
        </g>
      ))}
      <path d="M150 460 h170 l-14 100 h-142 z" fill={PAPER} {...LINE} />
      <path d="M320 480 q40 0 40 34 t-46 34" {...LINE} />
      {[0, 1, 2].map((s) => <path key={s} d={`M${190 + s * 36} 440 q-12 -20 0 -40 q12 -20 0 -40`} {...LINE} strokeWidth="3" style={{ opacity: `calc(.35 + .4 * ${prog(0, 0.5)})` }} />)}
    </svg>
  );
}

function Boss({ label = 'The offer' }) {
  return (
    <svg viewBox="0 0 800 640" aria-hidden="true">
      <rect x="80" y="60" width="640" height="56" rx="28" fill={PAPER} {...LINE} />
      <rect x="92" y="72" height="32" rx="16" fill="#c64545" style={{ width: `calc((1 - ${prog(0.05, 0.62)}) * 616px)` }} />
      <text x="96" y="152" fontFamily="var(--sans)" fontWeight="600" fontSize="17" letterSpacing="2" fill={INK} opacity=".6">PLACEMENT SEASON</text>
      <text x="704" y="152" textAnchor="end" fontFamily="var(--sans)" fontWeight="600" fontSize="17" letterSpacing="2" fill={INK} opacity=".6">FINAL BOSS</text>
      {['Aptitude', 'Coding', 'Technical', 'HR'].map((r, i) => (
        <g key={r} transform={`translate(${96 + i * 156} 182)`} style={{ opacity: `clamp(.25, calc(var(--p) * 7 - ${i}), 1)` }}>
          <rect width="140" height="40" rx="20" fill={OAT} stroke={INK} strokeWidth="2.5" />
          <path d="M18 20 l7 7 13 -14" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <text x="48" y="26" fontFamily="var(--sans)" fontSize="15" fill={INK}>{r}</text>
        </g>
      ))}
      <rect x="260" y="270" width="280" height="330" rx="10" fill={OAT} {...LINE} strokeWidth="5" />
      <path d="M280 290 h240 v310 h-240 z" style={{ fill: `color-mix(in srgb, ${CLAY} calc(${prog(0.62, 0.85)} * 100%), ${INK})` }} />
      <g style={{ transform: `scaleX(calc(1 - ${prog(0.62, 0.85)} * .78))`, transformOrigin: '280px 0', transformBox: 'view-box' }}>
        <rect x="280" y="290" width="240" height="310" fill={KRAFT} stroke={INK} strokeWidth="4" />
        <circle cx="490" cy="450" r="10" fill={INK} />
        <path d="M310 330 h180 v100 h-180 z M310 460 h180 v110 h-180 z" fill="none" stroke={INK} strokeWidth="2.5" opacity=".4" />
      </g>
      <g style={appear(0.82, 0.9)}>
        <rect x={Math.max(150, 400 - (label.length * 6 + 30))} y="226" width={Math.min(500, label.length * 12 + 60)} height="40" rx="8" fill={PAPER} stroke={INK} strokeWidth="3" />
        <text x="400" y="253" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="18" fill={INK}>{label}</text>
        {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={200 + ((i * 97) % 400)} cy={300 + ((i * 61) % 240)} r={i % 3 ? 5 : 8} fill={[CLAY, KRAFT, '#5db8a6'][i % 3]} />)}
      </g>
    </svg>
  );
}

export function Clapper({ tall, production = 'Takes', take = '22', director = '', roll = '', city = '' }) {
  return (
    <svg viewBox="0 0 640 560" aria-hidden="true" className={tall ? 'clapper tall' : 'clapper'}>
      <ellipse cx="320" cy="530" rx="250" ry="20" fill={OAT} opacity=".8" />
      <rect x="70" y="190" width="500" height="320" rx="14" fill="#1f1e1c" stroke={INK} strokeWidth="5" />
      <path d="M70 280 h500 M70 360 h500 M320 280 v80 M70 440 h500" stroke="#e8e0d2" strokeWidth="2" opacity=".35" />
      <text x="96" y="248" fontFamily="var(--sans)" fontWeight="600" fontSize="16" letterSpacing="3" fill="#e8e0d2" opacity=".6">PRODUCTION</text>
      <text x="270" y="250" fontFamily="var(--serif)" fontStyle="italic" fontSize="40" fill={PAPER}>{production}</text>
      <text x="96" y="312" fontFamily="var(--sans)" fontWeight="600" fontSize="14" letterSpacing="3" fill="#e8e0d2" opacity=".6">SCENE</text>
      <text x="96" y="348" fontFamily="var(--serif)" fontStyle="italic" fontSize="34" fill={PAPER}>01</text>
      <text x="346" y="312" fontFamily="var(--sans)" fontWeight="600" fontSize="14" letterSpacing="3" fill="#e8e0d2" opacity=".6">TAKE</text>
      <text x="346" y="348" fontFamily="var(--serif)" fontStyle="italic" fontSize="34" fill={CLAY}>{take}</text>
      <text x="96" y="392" fontFamily="var(--sans)" fontWeight="600" fontSize="14" letterSpacing="3" fill="#e8e0d2" opacity=".6">DIRECTOR</text>
      <text x="96" y="428" fontFamily="var(--serif)" fontStyle="italic" fontSize="30" fill={PAPER}>{director}</text>
      <text x="96" y="480" fontFamily="var(--mono)" fontSize="18" fill="#e8e0d2" opacity=".7">{`ROLL ${roll}${city ? ` · ${city.toUpperCase()}` : ''}`}</text>
      <g style={{ transform: `rotate(calc(-24deg + ${prog(0.02, 0.1)} * 24deg))`, transformOrigin: '78px 186px', transformBox: 'view-box' }}>
        <rect x="70" y="128" width="500" height="58" rx="8" fill={PAPER} stroke={INK} strokeWidth="5" />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${108 + i * 100} 130 l46 0 l-34 54 l-46 0 z`} fill={i % 2 ? CLAY : INK} />)}
      </g>
      <circle cx="78" cy="188" r="10" fill={PAPER} stroke={INK} strokeWidth="4" />
    </svg>
  );
}

/** Your own photo, pinned up with tape. Used for new chapters of the journey. */
function Photo({ image, label }) {
  const uid = `ph${useId().replace(/[^a-z0-9]/gi, '')}`;
  return (
    <svg viewBox="0 0 800 640" aria-hidden="true">
      <ellipse cx="400" cy="600" rx="300" ry="22" fill={OAT} opacity=".7" />
      <g style={{ transform: `rotate(calc(-4deg + ${prog(0, 0.4)} * 2deg))`, transformOrigin: '400px 320px', transformBox: 'view-box' }}>
        <rect x="150" y="70" width="500" height="500" rx="6" fill="#fff" stroke="rgba(20,20,19,.12)" strokeWidth="2" />
        <defs><clipPath id={uid}><rect x="178" y="98" width="444" height="380" rx="3" /></clipPath></defs>
        <rect x="178" y="98" width="444" height="380" rx="3" fill={OAT} />
        {image ? <image href={image} x="178" y="98" width="444" height="380" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${uid})`} />
          : <g opacity=".5"><circle cx="330" cy="230" r="40" fill={KRAFT} /><path d="M178 478 L330 330 L430 420 L520 340 L622 450 L622 478 Z" fill={KRAFT} /></g>}
        <text x="400" y="535" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize="34" fill={INK}>{label}</text>
        <rect x="330" y="50" width="140" height="44" rx="4" fill="#efe3c8" opacity=".85" transform="rotate(-3 400 72)" />
      </g>
    </svg>
  );
}

/** A big pull quote: the first line of the chapter. */
function Quote({ text = '', label }) {
  const first = (text.match(/[^.!?।]+[.!?।]?/) || [''])[0].trim();
  const size = first.length > 90 ? 34 : first.length > 50 ? 42 : 52;
  const wordsArr = first.split(' ');
  const lines = []; let line = '';
  wordsArr.forEach((w) => { if ((line + ' ' + w).length > (size > 40 ? 22 : 28)) { lines.push(line.trim()); line = w; } else line += ' ' + w; });
  if (line.trim()) lines.push(line.trim());
  return (
    <svg viewBox="0 0 800 640" aria-hidden="true">
      <text x="90" y="200" fontFamily="var(--serif)" fontSize="260" fill={CLAY} opacity=".9">“</text>
      {lines.slice(0, 6).map((l, i) => (
        <text key={i} x="120" y={250 + i * size * 1.25} fontFamily="var(--serif)" fontSize={size} fill={INK} style={{ opacity: `clamp(0, calc(var(--p) * 8 - ${i * 0.6}), 1)` }}>{l}</text>
      ))}
      {label && <text x="120" y={290 + Math.min(6, lines.length) * size * 1.25} fontFamily="var(--sans)" fontSize="20" fill={INK} opacity=".55">{label}</text>}
    </svg>
  );
}

export const CHAPTER_ART = { diary: Diary, wifi: Wifi, km: KineMaster, badge: Badge, cams: Cams, sea: Sea, hack: Hack, boss: Boss, photo: Photo, quote: Quote };
export const ART_NAMES = { diary: 'School diary (label = the word written)', wifi: 'WiFi and padlock', km: 'Editing app with strikes', badge: 'Captain badge', cams: 'Video call, cameras off', sea: 'Fish in the sea', hack: 'Clock and cans', boss: 'Boss fight door (label = the sign)', photo: 'Your photo (upload an image)', quote: 'Pull quote (first sentence)' };
export const ART_KEYS = Object.keys(CHAPTER_ART);
