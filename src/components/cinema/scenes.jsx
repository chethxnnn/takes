import { useEffect, useRef } from 'react';
import { useP } from '../../lib/clock';
import { sfx } from '../../lib/sound';
import { CHAPTER_ART } from '../art/Art';
import { fmt } from '../../lib/stats';
import { C, L, prog, fadeIn, between, move, Cam, Sky, Skyline, Stars, Rain, Dust, Title, Mono, Hero, Flare, uid } from './kit';

/* Every scene draws on a 1920 x 804 frame (2.39:1, CinemaScope) and animates from --p. */
const Frame = ({ children, bg = C.night }) => (
  <svg className="fs" viewBox="0 0 1920 804" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ background: bg }}>{children}</svg>
);
/** Fire once when playback crosses a point. */
function useCue(at, fn) {
  const crossed = useP((p, playing) => (playing ? p >= at : null));
  const prev = useRef(crossed);
  useEffect(() => { if (prev.current === false && crossed === true) fn(); prev.current = crossed; }, [crossed]); // eslint-disable-line react-hooks/exhaustive-deps
}

/* ───────── Academy leader: 8 to 3, then the beep ───────── */
export function Leader() {
  const f = useP((p) => Math.min(7.999, p * 8));
  const n = 8 - Math.floor(f);
  const ang = (f % 1) * 360;
  const playing = useP((p, pl) => pl);
  const last = useRef(n);
  useEffect(() => { if (playing && n !== last.current) { if (n >= 3) sfx.tick(true); if (n === 2) sfx.beep(); } last.current = n; }, [n, playing]);
  if (n <= 2) return <Frame bg="#000"><g className="scratch"><path d="M612 0v804M1408 0v804" stroke="#fff" strokeWidth="1.5" opacity=".1" /></g></Frame>;
  const r = 330; const a = (ang - 90) * Math.PI / 180;
  const sweep = `M960 402 L960 ${402 - r} A${r} ${r} 0 ${ang > 180 ? 1 : 0} 1 ${960 + r * Math.cos(a)} ${402 + r * Math.sin(a)} Z`;
  return (
    <Frame bg="#9a958c">
      <rect width="1920" height="804" fill="#9a958c" />
      <path d={sweep} fill="#6e6a63" />
      <circle cx="960" cy="402" r={r} fill="none" stroke="#efece6" strokeWidth="10" />
      <circle cx="960" cy="402" r={r - 50} fill="none" stroke="#efece6" strokeWidth="6" />
      <path d="M960 0v804M0 402h1920" stroke="#2d2b28" strokeWidth="5" />
      <text x="960" y="402" dy="0.35em" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="420" fill="#1d1c1a">{n}</text>
      <g className="scratch"><path d="M412 0v804M1530 0l-30 804" stroke="#fff" strokeWidth="2" opacity=".25" /></g>
    </Frame>
  );
}

/* ───────── Studio ident and main title ───────── */
export function Opening({ s }) {
  const fx = s.facts;
  const letters = (s.content.settings.appName || 'Takes').toUpperCase().split('');
  useCue(0.5, () => sfx.open());
  const beam = uid('beam');
  return (
    <Frame bg="#050506">
      <defs><linearGradient id={beam} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6e0" stopOpacity=".55" /><stop offset="1" stopColor="#fff6e0" stopOpacity="0" /></linearGradient></defs>
      <path d="M930 -10 L990 -10 L1340 804 L580 804 Z" fill={`url(#${beam})`} style={{ opacity: `calc(.25 + .5 * ${prog(0, 0.12)})` }} />
      <Dust />
      <g style={between(0.04, 0.46)}>
        <text x="960" y="380" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontWeight="600" fontSize="150" letterSpacing="-6" fill={C.ivory}>{s.content.settings.appName || 'Takes'}<tspan fill={C.red}>.</tspan></text>
        <Mono x={960} y={450} anchor="middle" size={24} spacing="0.6em">PICTURES</Mono>
        <Mono x={960} y={560} anchor="middle" size={20} spacing="0.5em" style={fadeIn(0.22, 0.3)}>PRESENTS</Mono>
      </g>
      <g style={fadeIn(0.5, 0.56)}>
        {letters.map((ch, i) => (
          <text key={i} x={960 + (i - (letters.length - 1) / 2) * 210} y="430" textAnchor="middle" fontFamily="var(--serif)" fontSize="260" fontWeight="400" fill={C.ivory}
            style={{ opacity: prog(0.52 + i * 0.04, 0.6 + i * 0.04), transform: `translateY(calc((1 - ${prog(0.52 + i * 0.04, 0.64 + i * 0.04)}) * 40px))` }}>{ch}</text>
        ))}
        <Title y={540} size={44} italic color="#d9d2c4" style={fadeIn(0.72, 0.8)}>a film by {fx.name}</Title>
        <Mono x={960} y={700} anchor="middle" size={18} spacing="0.45em" style={fadeIn(0.8, 0.88)}>{(s.content.copy.scriptBased || 'Based on a true story').toUpperCase()}</Mono>
      </g>
    </Frame>
  );
}

/* ───────── Ch: the declaration. A night birth, then every school diary ───────── */
function Declaration({ s }) {
  const d = s.data;
  const year0 = Number(String(d.year || 2004)) + 6;
  const yr = useP((p) => year0 + Math.min(7, Math.max(0, Math.floor((p - 0.5) / 0.06))));
  const sky = uid('sky');
  return (
    <Frame>
      <g style={{ opacity: `calc(1 - ${prog(0.4, 0.46)})` }}>
        <Cam to={1.06}>
          <Sky id={sky} top="#0e1022" bottom="#2a2c48" />
          <Stars />
          <circle cx="1580" cy="140" r="60" fill="#f4ecd8" />
          <Skyline y={720} color="#1c1f33" litFrom={0.02} />
          <g transform="translate(820 300)">
            <rect width="300" height="420" fill="#2e3350" {...L} />
            <rect x="120" y="-50" width="60" height="50" fill={C.paper} {...L} /><path d="M150 -42v34M133 -25h34" stroke={C.red} strokeWidth="10" />
            {[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={40 + c * 130} y={40 + r * 120} width="90" height="80" rx="4" fill={r === 1 && c === 1 ? C.amber : '#40466a'} style={r === 1 && c === 1 ? { opacity: `calc(.3 + .7 * ${prog(0.08, 0.14)})` } : undefined} />))}
            <g style={fadeIn(0.14, 0.2)}><Hero age="baby" x={215} y={232} s={0.38} /></g>
          </g>
          <g style={between(0.2, 0.38)}><path d="M1150 330 q120 -40 230 0 q20 60 -60 80 l-40 40 0 -38 q-120 -10 -130 -82z" fill={C.paper} {...L} /><Title x={1262} y={395} size={56} italic color={C.ink}>Waah!</Title></g>
          <Mono x={120} y={140} size={22} style={fadeIn(0.03, 0.08)}>BENGALURU · {String(d.when || '').toUpperCase()}</Mono>
        </Cam>
      </g>
      <g style={fadeIn(0.42, 0.48)}>
        <Cam from={1.04} to={1}>
          <rect width="1920" height="804" fill="#e9dcc5" />
          <rect x="140" y="80" width="620" height="320" rx="10" fill="#2f3b33" stroke="#7a5a3c" strokeWidth="18" />
          <text x="450" y="270" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize="110" fill="#e8e4d8" opacity=".85">AIM?</text>
          <rect x="0" y="560" width="1920" height="260" fill="#b58556" /><rect x="0" y="560" width="1920" height="16" fill="#8e6338" />
          <Hero age="kid" outfit="school" pose="type" x={520} y={640} s={1.05} mood="grin" />
          <g transform="translate(860 300) rotate(-4)">
            <path d="M0 40 Q170 10 330 40 L330 330 Q170 300 0 330 Z" fill={C.paper} {...L} />
            <path d="M330 40 Q490 10 660 40 L660 330 Q490 300 330 330 Z" fill={C.paper} {...L} />
            <text x="370" y="110" fontFamily="var(--sans)" fontWeight="700" fontSize="28" letterSpacing="4" fill={C.ink} opacity=".55">AIM</text>
            <defs><clipPath id={`${sky}c`}><rect x="365" y="120" width="290" height="110" style={{ transform: `scaleX(${prog(0.55, 0.78)})`, transformOrigin: '365px 0', transformBox: 'view-box' }} /></clipPath></defs>
            <text x="370" y="200" fontFamily="var(--serif)" fontStyle="italic" fontSize="70" fill={C.sky} clipPath={`url(#${sky}c)`}>{d.artLabel || 'Engineer'}</text>
            <path d="M372 222 Q470 240 620 216" stroke={C.clay} strokeWidth="6" fill="none" strokeLinecap="round" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: `calc(1 - ${prog(0.78, 0.86)})` }} />
            <text x="370" y="290" fontFamily="var(--sans)" fontWeight="700" fontSize="20" letterSpacing="3" fill={C.ink} opacity=".4">BACKUP PLAN: ________</text>
            {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M30 ${110 + i * 44} Q160 ${98 + i * 44} 300 ${116 + i * 44}`} stroke={C.ink} strokeWidth="2" opacity=".15" fill="none" />)}
          </g>
          <g transform="translate(1600 120)"><rect x="-90" y="-50" width="180" height="100" rx="10" fill={C.clay} {...L} /><text y="18" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="52" fill={C.paper}>{yr}</text></g>
        </Cam>
      </g>
      <Flare a={0.38} b={0.5} />
    </Frame>
  );
}

/* ───────── Ch: the cracked version. A dark room, a glowing screen ───────── */
function Cracked({ s }) {
  const nets = ['Sharma_Home', 'JioFiber_5G', 'TP-LINK_A3F', 'Hidden network'];
  return (
    <Frame bg="#0f1118">
      <Cam to={1.07} y={480}>
        <rect width="1920" height="804" fill="#141724" />
        <rect x="1400" y="90" width="360" height="300" rx="8" fill="#1d2235" stroke="#30364f" strokeWidth="10" /><circle cx="1650" cy="170" r="40" fill="#efe6cc" opacity=".9" />
        <path d="M1400 240h360M1580 90v300" stroke="#30364f" strokeWidth="8" />
        <rect x="0" y="600" width="1920" height="220" fill="#2a2420" />
        <Hero age="teen" outfit="hoodie" pose="type" seated x={960} y={690} s={1.05} glow={C.teal} mood="grin" />
        <g transform="translate(960 600)"><rect x="-170" y="-110" width="340" height="120" rx="10" fill="#2b2a27" {...L} /><rect x="-190" y="6" width="380" height="18" rx="6" fill="#3a3834" {...L} /><circle cx="0" cy="-50" r="12" fill={C.teal} opacity=".7" /></g>
        <g transform="translate(160 150)" style={fadeIn(0.05, 0.12)}>
          <rect width="420" height="380" rx="28" fill="#202536" stroke={C.teal} strokeWidth="3" />
          <Mono x={30} y={52} size={18} color={C.teal} opacity={1}>WI-FI NETWORKS</Mono>
          {nets.map((n, i) => (
            <g key={n} transform={`translate(24 ${78 + i * 72})`} style={fadeIn(0.08 + i * 0.05, 0.12 + i * 0.05)}>
              <rect width="372" height="56" rx="12" fill={i === 2 ? '#24453f' : '#262b3d'} stroke={i === 2 ? C.teal : 'none'} strokeWidth="2.5" />
              <text x="22" y="36" fontFamily="var(--sans)" fontSize="22" fill={C.ivory}>{n}</text>
              <text x="340" y="36" textAnchor="end" fontFamily="var(--sans)" fontSize="20" fill={i === 2 ? C.teal : '#8e8b82'}>{i === 2 ? 'cracking…' : '●●●'}</text>
            </g>
          ))}
        </g>
        <g transform="translate(1440 430)" style={fadeIn(0.3, 0.36)}>
          <path d="M40 90 V55 a50 50 0 0 1 100 0 V90" fill="none" stroke={C.ivory} strokeWidth="14" style={{ transform: `translateY(calc(${prog(0.42, 0.5)} * -38px))` }} />
          <rect x="10" y="90" width="160" height="130" rx="20" style={{ fill: `color-mix(in srgb, ${C.teal} calc(${prog(0.42, 0.5)} * 100%), #4a4f66)` }} stroke={C.ivory} strokeWidth="4" />
          <circle cx="90" cy="150" r="12" fill={C.night} />
        </g>
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i} transform={`translate(${380 + i * 140} ${470 - (i % 3) * 30})`} style={{ opacity: prog(0.52 + i * 0.025, 0.56 + i * 0.025), transform: `translateY(calc((1 - ${prog(0.52 + i * 0.025, 0.6 + i * 0.025)}) * -300px))` }}>
            <path d="M0 16 L30 0 L60 16 L60 50 L30 66 L0 50 Z" fill={i % 2 ? C.kraft : C.oat} {...L} strokeWidth="3" />
            <text x="30" y="44" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="13" fill={C.ink}>.apk</text>
          </g>
        ))}
        <g transform="translate(1180 120)" style={{ opacity: prog(0.78, 0.84), transform: `scale(calc(1.3 - ${prog(0.78, 0.86)} * .3))`, transformOrigin: '1330px 200px', transformBox: 'view-box' }}>
          <rect width="300" height="160" rx="22" fill={C.amber} {...L} />
          <text x="150" y="80" textAnchor="middle" fontFamily="var(--serif)" fontSize="72" fill={C.ink}>@</text>
          <text x="150" y="130" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="17" letterSpacing="2" fill={C.ink}>FIRST EMAIL ID IN SCHOOL</text>
        </g>
      </Cam>
    </Frame>
  );
}

/* ───────── Ch: the KineMaster era. A phone, an upload, the strikes ───────── */
function EditorEra() {
  const shake = useP((p, pl) => pl && p > 0.6 && p < 0.84);
  const subs = useP((p) => Math.round(Math.min(1, p / 0.55) * 1240));
  return (
    <Frame bg="#efe6d6">
      <g className={shake ? 'shake' : ''}>
        <Cam to={1.05}>
          <rect width="1920" height="804" fill="#efe6d6" />
          <circle cx="960" cy="420" r="380" fill="#e6d8c2" />
          <g transform="translate(760 70) rotate(-4 200 340)">
            <rect width="400" height="700" rx="56" fill={C.night} {...L} />
            <rect x="22" y="70" width="356" height="200" rx="14" fill="#2b2f3f" />
            <path d="M180 140 v60 l50 -30z" fill={C.ivory} />
            {[[C.clay, 30, 150], [C.teal, 20, 220], [C.kraft, 60, 120], [C.amber, 10, 260]].map(([c, x, w], i) => <rect key={i} x={22 + x} y={300 + i * 54} width={w} height="38" rx="9" fill={c} />)}
            <g style={{ transform: `translateX(calc(var(--p) * 300px))` }}><path d="M40 290 v230" stroke={C.red} strokeWidth="4" /><path d="M32 286 h16 l-8 10z" fill={C.red} /></g>
            <rect x="22" y="560" width="356" height="70" rx="16" fill="#2b2f3f" />
            <rect x="34" y="584" width="332" height="22" rx="11" fill="#40465e" />
            <rect x="34" y="584" height="22" rx="11" fill={C.clay} style={{ width: `calc(${prog(0.12, 0.5)} * 332px)` }} />
            <Mono x={200} y={656} anchor="middle" size={16} color={C.ivory}>UPLOADING… MY_FIRST_MIX_FINAL.MP4</Mono>
          </g>
          <g transform="translate(1320 220)" style={fadeIn(0.3, 0.36)}>
            <rect width="300" height="120" rx="20" fill={C.paper} {...L} />
            <rect x="24" y="30" width="80" height="60" rx="16" fill={C.red} /><path d="M54 46 v28 l24 -14z" fill={C.paper} />
            <text x="124" y="60" fontFamily="var(--sans)" fontWeight="700" fontSize="34" fill={C.ink}>{subs.toLocaleString('en-IN')}</text>
            <text x="124" y="90" fontFamily="var(--sans)" fontSize="18" fill={C.ink} opacity=".6">views (and climbing)</text>
          </g>
          {[[0.62, 380, 160, -10], [0.7, 540, 330, 8], [0.78, 330, 480, -4]].map(([a, x, y, r], i) => (
            <g key={i} style={{ opacity: prog(a, a + 0.02), transform: `scale(calc(1.7 - ${prog(a, a + 0.04)} * .7))`, transformOrigin: `${x}px ${y}px`, transformBox: 'view-box' }}>
              <g transform={`rotate(${r} ${x} ${y})`}>
                <circle cx={x} cy={y} r="92" fill="none" stroke={C.red} strokeWidth="10" /><circle cx={x} cy={y} r="74" fill="none" stroke={C.red} strokeWidth="3" />
                <text x={x} y={y + 32} textAnchor="middle" fontFamily="var(--serif)" fontWeight="600" fontSize="96" fill={C.red}>©</text>
              </g>
            </g>
          ))}
          <Hero age="teen" outfit="tee" pose="think" x={1480} y={760} s={0.9} mood={shake ? 'wow' : 'smile'} />
          <Mono x={120} y={90} size={22} color={C.ink}>2015 · KINEMASTER, THE OG</Mono>
        </Cam>
      </g>
    </Frame>
  );
}

/* ───────── Ch: Captain. The stage, the badge, the scoreboard ───────── */
function Captain({ s }) {
  const score = String(s.data.text || '').match(/(\d{2})\s*(?:percent|%)/i)?.[1] || '';
  return (
    <Frame bg="#3a2424">
      <Cam to={1.06} y={430}>
        <rect width="1920" height="804" fill="#5b2a2a" />
        <path d="M0 0 h360 q-40 400 0 804 H0Z" fill="#8f2f2f" /><path d="M1920 0 h-360 q40 400 0 804 H1920Z" fill="#8f2f2f" />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${60 + i * 80} 0 q-30 400 0 804`} stroke="#6e2222" strokeWidth="6" fill="none" />)}
        <rect x="560" y="70" width="800" height="90" rx="10" fill={C.amber} {...L} /><Title y={134} size={54} color={C.ink} weight={600} spacing="0.12em">ANNUAL DAY</Title>
        <rect x="0" y="560" width="1920" height="260" fill="#7a4e2d" />
        <Hero age="kid" outfit="school" pose="stand" x={960} y={600} s={1.25} mood="smile" style={{ opacity: `calc(1 - ${prog(0.5, 0.52)})` }} />
        <Hero age="kid" outfit="school" pose="cheer" x={960} y={600} s={1.25} mood="grin" style={fadeIn(0.5, 0.52)} />
        <g transform="translate(990 330)" style={{ opacity: prog(0.22, 0.26), transform: `scale(calc(1.6 - ${prog(0.22, 0.28)} * .6))`, transformOrigin: '1010px 360px', transformBox: 'view-box' }}>
          <path d="M20 0 L52 10 L48 50 Q40 74 20 84 Q0 74 -8 50 L-12 10 Z" fill={C.kraft} {...L} strokeWidth="3" />
          <path d="M20 22 l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1z" fill={C.paper} />
        </g>
        <g transform="translate(1420 230)" style={fadeIn(0.32, 0.38)}>
          <rect width="320" height="220" rx="16" fill="#1f1e1c" {...L} />
          <Mono x={160} y={56} anchor="middle" size={20} color={C.amber} opacity={1}>CBSE · CLASS X</Mono>
          <text x="160" y="170" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="100" fill={C.ivory}>{score || '★'}<tspan fontSize="50">{score ? '%' : ''}</tspan></text>
        </g>
        <g transform="translate(470 210)" style={fadeIn(0.68, 0.74)}>
          <circle cx="40" cy="190" r="14" fill={C.paper} {...L} strokeWidth="3" /><circle cx="70" cy="150" r="22" fill={C.paper} {...L} strokeWidth="3" />
          <ellipse cx="160" cy="70" rx="150" ry="80" fill={C.paper} {...L} />
          <Title x={160} y={92} size={64} italic color={C.ink}>IIT?</Title>
        </g>
        {Array.from({ length: 16 }, (_, i) => (
          <g key={i} className={`bob b${i % 3}`}><ellipse cx={60 + i * 122} cy={804} rx="62" ry="90" fill="#1f1414" /><circle cx={60 + i * 122} cy={720 + (i % 3) * 8} r="42" fill="#1f1414" /></g>
        ))}
      </Cam>
    </Frame>
  );
}

/* ───────── Ch: Camera off. Rain, a grid of black tiles, the calendar ───────── */
function CameraOff({ s }) {
  const months = ['MAR 2020', 'APR 2020', 'JUN 2020', 'SEP 2020', 'DEC 2020', 'MAR 2021', 'JUN 2021', 'AUG 2021'];
  const m = useP((p) => months[Math.min(months.length - 1, Math.max(0, Math.floor((p - 0.1) / 0.075)))]);
  const pct = String(s.data.text || '').match(/(\d{2})\s*(?:percent|%)\s*in\s*12/i)?.[1] || String(s.data.text || '').match(/(\d{2})\s*percent/gi)?.slice(-1)[0]?.match(/\d+/)?.[0] || '';
  return (
    <Frame bg="#141a26">
      <Cam to={1.05} x={900}>
        <rect width="1920" height="804" fill="#1b2232" />
        <rect x="80" y="80" width="420" height="440" rx="8" fill="#26324a" stroke="#3a4766" strokeWidth="12" />
        <svg x="86" y="86" width="408" height="428" viewBox="0 0 408 428"><Rain n={30} /></svg>
        <path d="M80 300h420M290 80v440" stroke="#3a4766" strokeWidth="8" />
        <g transform="translate(620 90)">
          <rect width="900" height="560" rx="22" fill="#0e0f13" {...L} />
          {Array.from({ length: 9 }, (_, i) => {
            const x = 30 + (i % 3) * 284; const y = 30 + Math.floor(i / 3) * 172; const me = i === 4;
            return (
              <g key={i}>
                <rect x={x} y={y} width="264" height="152" rx="12" stroke={me ? C.clay : 'none'} strokeWidth="5" style={{ fill: `color-mix(in srgb, #4b5672 calc((1 - ${prog(0.1 + i * 0.05, 0.14 + i * 0.05)}) * 100%), #1d1f26)` }} />
                <path d={`M${x + 110} ${y + 62} h36 v28 h-36z M${x + 146} ${y + 70} l16 -8 v30 l-16 -8 M${x + 104} ${y + 100} l60 -46`} fill="none" stroke="#6d7590" strokeWidth="4" strokeLinejoin="round" />
                <text x={x + 14} y={y + 140} fontFamily="var(--sans)" fontSize="17" fill={me ? C.clay : '#8e8b82'}>{me ? 'You (muted)' : `student_${i + 1}`}</text>
              </g>
            );
          })}
        </g>
        <rect x="560" y="660" width="1020" height="200" fill="#3b3128" />
        <g transform="translate(1660 120)">
          <rect width="190" height="210" rx="12" fill={C.paper} {...L} /><rect width="190" height="56" rx="12" fill={C.red} {...L} />
          <text x="95" y="150" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="30" fill={C.ink}>{m.split(' ')[0]}</text>
          <text x="95" y="188" textAnchor="middle" fontFamily="var(--mono)" fontSize="24" fill={C.ink} opacity=".6">{m.split(' ')[1]}</text>
        </g>
        <g transform="translate(1660 420)"><circle cx="95" cy="95" r="90" fill={C.paper} {...L} /><g style={{ transform: 'rotate(calc(var(--p) * 1440deg))', transformOrigin: '95px 95px', transformBox: 'view-box' }}><path d="M95 95V30" stroke={C.ink} strokeWidth="6" strokeLinecap="round" /></g><g style={{ transform: 'rotate(calc(var(--p) * 120deg))', transformOrigin: '95px 95px', transformBox: 'view-box' }}><path d="M95 95h44" stroke={C.ink} strokeWidth="9" strokeLinecap="round" /></g></g>
        {[0, 1, 2].map((i) => <text key={i} x={1150 + i * 40} y={400 - i * 44} fontFamily="var(--serif)" fontStyle="italic" fontSize={36 + i * 12} fill={C.ivory} style={{ opacity: `clamp(0, calc((var(--p) - ${0.35 + i * 0.06}) * 6), .85)` }}>z</text>)}
        <g style={{ opacity: prog(0.76, 0.78), transform: `rotate(-6deg) scale(calc(1.3 - ${prog(0.76, 0.82)} * .3))`, transformOrigin: '1280px 560px', transformBox: 'view-box' }}>
          <rect x="1150" y="440" width="260" height="230" fill="#f2d98c" {...L} strokeWidth="3" /><rect x="1150" y="440" width="260" height="26" fill="#e6c76a" />
          <text x="1280" y="590" textAnchor="middle" fontFamily="var(--serif)" fontSize="96" fill={C.ink}>{pct || '★'}<tspan fontSize="46">{pct ? '%' : ''}</tspan></text>
          <text x="1280" y="638" textAnchor="middle" fontFamily="var(--sans)" fontSize="20" fill={C.ink} opacity=".7">Class 12, anyway</text>
        </g>
      </Cam>
    </Frame>
  );
}

/* ───────── Ch: Bada samandar. A college gate, then the deep end ───────── */
function Samandar({ s }) {
  const school = s.content.education.find((e) => /b\.?e|b\.?tech|engineering|computer/i.test(e.degree || ''))?.school || s.content.education[0]?.school || 'College';
  const short = school.split(/[\s,(]/)[0];
  const water = uid('w');
  return (
    <Frame bg="#0d3b52">
      <g style={{ transform: `translateY(calc(${prog(0.28, 0.42)} * -804px))` }}>
        <g>
          <rect width="1920" height="804" fill="#f3e3c4" />
          <circle cx="1560" cy="170" r="80" fill={C.amber} opacity=".8" />
          <rect x="0" y="600" width="1920" height="204" fill="#c9b48e" />
          <g transform="translate(560 140)"><rect width="60" height="460" fill="#8a5a3a" {...L} /><rect x="740" width="60" height="460" fill="#8a5a3a" {...L} /><path d="M-30 0 Q400 -110 830 0 L830 70 Q400 -40 -30 70Z" fill={C.clay} {...L} />
            <text x="400" y="34" textAnchor="middle" fontFamily="var(--serif)" fontWeight="600" fontSize="52" letterSpacing="6" fill={C.paper}>{short.toUpperCase()}</text></g>
          <g style={move(0.02, 0.26, 640, 0)}><Hero age="teen" outfit="hoodie" pose="walk" backpack x={300} y={700} s={0.95} mood="wow" /></g>
        </g>
        <g transform="translate(0 804)">
          <defs><linearGradient id={water} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a8fae" /><stop offset="1" stopColor="#0b2f45" /></linearGradient></defs>
          <rect width="1920" height="804" fill={`url(#${water})`} />
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${200 + i * 380} 0 L${120 + i * 380} 804 L${260 + i * 380} 804 Z`} fill="#ffffff" opacity=".05" />)}
          {Array.from({ length: 34 }, (_, i) => {
            const y = 90 + ((i * 67) % 620); const x = (i * 211) % 1920; const sc = 0.6 + (i % 4) * 0.2; const col = [C.amber, C.teal, C.kraft, C.sky, C.fig][i % 5];
            return (
              <g key={i} style={{ transform: `translateX(calc(var(--p) * ${(i % 2 ? -1 : 1) * (120 + (i % 5) * 50)}px))` }}>
                <g transform={`translate(${x} ${y}) scale(${(i % 2 ? -1 : 1) * sc} ${sc})`}><path d="M0 0 q40 -28 80 0 q-40 28 -80 0z M80 0 l26 -18 v36z" fill={col} {...L} strokeWidth="3" /><circle cx="22" cy="-4" r="4" fill={C.ink} /></g>
              </g>
            );
          })}
          <g style={{ transform: `translateX(calc(${prog(0.4, 1)} * 340px))` }}>
            <g transform="translate(700 430) scale(1.6)"><path d="M0 0 q50 -36 100 0 q-50 36 -100 0z M100 0 l32 -22 v44z" fill={C.clay} {...L} strokeWidth="3" /><circle cx="26" cy="-6" r="5" fill={C.ink} /><path d="M24 -24 q12 -16 28 -4" fill="none" stroke={C.hair} strokeWidth="5" strokeLinecap="round" /></g>
          </g>
          {Array.from({ length: 16 }, (_, i) => <circle key={i} className={`bubble u${i % 5}`} cx={(i * 131) % 1920} cy={780} r={4 + (i % 4) * 3} fill="none" stroke="#bfe7f0" strokeWidth="2" opacity=".6" />)}
          <Title x={960} y={200} size={110} italic style={fadeIn(0.5, 0.58)}>Bada samandar.</Title>
        </g>
      </g>
    </Frame>
  );
}

/* ───────── Ch: 36 hours. Laptops, cans, a clock that will not slow down ───────── */
function Hackathon({ s }) {
  const left = useP((p) => { const h = Math.max(0, 36 - Math.floor(p * 37)); return `${String(h).padStart(2, '0')}:${String(Math.floor((1 - ((p * 37) % 1)) * 59)).padStart(2, '0')}:00`; });
  const cgpa = String(s.data.text || '').match(/(\d+\.\d+)/)?.[1] || '';
  const sun = uid('sun');
  return (
    <Frame bg="#121624">
      <Cam to={1.06} y={460}>
        <defs><linearGradient id={sun} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6c37a" /><stop offset="1" stopColor="#e7845c" /></linearGradient></defs>
        <rect width="1920" height="804" fill="#151a2a" />
        {[0, 1, 2, 3].map((i) => <g key={i}><rect x={160 + i * 420} y="70" width="300" height="230" rx="6" fill="#20283e" stroke="#2f3955" strokeWidth="10" /><rect x={165 + i * 420} y="75" width="290" height="220" fill={`url(#${sun})`} style={{ opacity: prog(0.78, 0.95) }} /></g>)}
        <g transform="translate(960 160)"><circle r="96" fill={C.paper} {...L} /><g style={{ transform: 'rotate(calc(var(--p) * 2160deg))', transformBox: 'view-box', transformOrigin: '960px 160px' }}><path d="M0 0V-70" stroke={C.clay} strokeWidth="7" strokeLinecap="round" /></g><g style={{ transform: 'rotate(calc(var(--p) * 180deg))', transformBox: 'view-box', transformOrigin: '960px 160px' }}><path d="M0 0H48" stroke={C.ink} strokeWidth="10" strokeLinecap="round" /></g><circle r="10" fill={C.ink} /></g>
        <rect x="760" y="282" width="400" height="64" rx="12" fill="#0d1018" /><text x="960" y="327" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="40" fill={C.red}>{left}</text>
        <rect x="0" y="600" width="1920" height="220" fill="#3a2f27" />
        {[-560, -280, 280, 560].map((dx, i) => (
          <g key={i} transform={`translate(${960 + dx} 600)`}><circle cy="-150" r="50" fill="#232838" /><rect x="-60" y="-104" width="120" height="110" rx="34" fill="#232838" /><rect x="-90" y="-80" width="180" height="96" rx="8" fill="#2b2a27" {...L} /><circle cy="-32" r="10" fill={[C.teal, C.amber, C.sky, C.fig][i]} opacity=".7" /></g>
        ))}
        <Hero age="teen" outfit="hoodie" pose="type" seated x={960} y={690} s={0.95} glow={C.amber} mood="flat" style={{ opacity: `calc(1 - ${prog(0.86, 0.88)})` }} />
        <Hero age="teen" outfit="hoodie" pose="cheer" seated x={960} y={690} s={0.95} mood="grin" style={fadeIn(0.86, 0.88)} />
        <g transform="translate(960 600)"><rect x="-110" y="-90" width="220" height="100" rx="8" fill="#2b2a27" {...L} /></g>
        {[[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2], [1.5, 3]].map(([cx, row], i) => (
          <g key={i} transform={`translate(${130 + cx * 62} ${520 - row * 92})`} style={fadeIn(0.06 + i * 0.07, 0.1 + i * 0.07)}>
            <rect width="52" height="86" rx="9" fill={i % 2 ? C.clay : C.teal} {...L} strokeWidth="3" /><rect x="6" y="-6" width="40" height="10" rx="4" fill={C.oat} {...L} strokeWidth="2" />
          </g>
        ))}
        {cgpa && (
          <g style={{ opacity: prog(0.88, 0.9), transform: `rotate(-8deg) scale(calc(1.5 - ${prog(0.88, 0.92)} * .5))`, transformOrigin: '1560px 470px', transformBox: 'view-box' }}>
            <circle cx="1560" cy="470" r="120" fill={C.amber} {...L} /><circle cx="1560" cy="470" r="100" fill="none" stroke={C.ink} strokeWidth="2" />
            <text x="1560" y="490" textAnchor="middle" fontFamily="var(--serif)" fontSize="80" fill={C.ink}>{cgpa}</text>
            <text x="1560" y="530" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="18" letterSpacing="3" fill={C.ink}>CGPA</text>
          </g>
        )}
      </Cam>
    </Frame>
  );
}

/* ───────── Ch: the final boss. Rounds, a health bar, a door ───────── */
function Boss({ s }) {
  const company = s.data.artLabel && !/offer/i.test(s.data.artLabel) ? s.data.artLabel : (String(s.data.text || '').match(/([A-Z][A-Za-z]+(?:\s[A-Z][A-Za-z]+)?)(?:\s+India)?,?\s+as\b/)?.[1] || s.facts.company || 'The offer');
  const rounds = ['Aptitude', 'Coding', 'Technical', 'HR'];
  useCue(0.62, () => sfx.chime());
  return (
    <Frame bg="#1d1630">
      <Cam to={1.05}>
        <rect width="1920" height="804" fill="#221a38" />
        <Mono x={120} y={92} size={24} color={C.amber} opacity={1}>PLACEMENT SEASON</Mono>
        <Mono x={1800} y={92} size={24} anchor="end" color={C.red} opacity={1}>FINAL BOSS</Mono>
        <rect x="120" y="112" width="1680" height="40" rx="20" fill="#0f0c1a" stroke={C.ivory} strokeWidth="3" />
        <rect x="126" y="118" height="28" rx="14" fill={C.red} style={{ width: `calc((1 - ${prog(0.05, 0.6)}) * 1668px)` }} />
        {rounds.map((r, i) => (
          <g key={r} transform={`translate(${280 + i * 360} 190)`} style={{ opacity: `clamp(.25, calc((var(--p) - ${0.08 + i * 0.12}) * 8), 1)` }}>
            <rect width="280" height="60" rx="30" fill="#30264d" stroke={C.ivory} strokeWidth="2.5" />
            <path d="M28 30 l10 10 20 -22" stroke={C.teal} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <text x="72" y="39" fontFamily="var(--sans)" fontSize="24" fill={C.ivory}>{r}</text>
          </g>
        ))}
        <g transform="translate(760 340)">
          <rect x="-20" y="-20" width="440" height="534" rx="12" fill="#3a2f5c" {...L} />
          <rect width="400" height="494" fill="#fff4dc" style={{ opacity: prog(0.62, 0.7) }} />
          <g style={{ transform: `scaleX(calc(1 - ${prog(0.62, 0.78)} * .9))`, transformOrigin: '760px 0', transformBox: 'view-box' }}><rect width="200" height="494" fill={C.kraft} {...L} /><circle cx="176" cy="260" r="10" fill={C.ink} /></g>
          <g style={{ transform: `scaleX(calc(1 - ${prog(0.62, 0.78)} * .9))`, transformOrigin: '1160px 0', transformBox: 'view-box' }}><rect x="200" width="200" height="494" fill={C.kraft} {...L} /><circle cx="224" cy="260" r="10" fill={C.ink} /></g>
          <rect x="60" y="28" width="280" height="56" rx="8" fill={C.paper} {...L} style={{ opacity: `calc(1 - ${prog(0.62, 0.7)})` }} />
          <text x="200" y="66" style={{ opacity: `calc(1 - ${prog(0.62, 0.7)})` }} textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize={company.length > 14 ? 22 : 28} fill={C.ink}>{company}</text>
        </g>
        <g style={move(0.05, 0.6, 520, 0)}><Hero age="adult" outfit="formal" pose="walk" x={260} y={790} s={1} mood="smile" /></g>
        <g style={fadeIn(0.8, 0.86)}>
          {Array.from({ length: 40 }, (_, i) => <rect key={i} className={`confetti c${i % 5}`} x={(i * 97) % 1920} y={-20} width="14" height="22" rx="3" fill={[C.clay, C.amber, C.teal, C.sky, C.fig][i % 5]} />)}
          <Title x={1500} y={560} size={130} italic weight={500}>Placed.</Title>
        </g>
      </Cam>
    </Frame>
  );
}

/* ───────── Fallback for any chapter with another illustration ───────── */
function GenericSet({ s }) {
  const Art = CHAPTER_ART[s.data.art] || CHAPTER_ART.quote;
  return (
    <Frame bg="#f1e9dc">
      <rect width="1920" height="804" fill="#f1e9dc" />
      <Cam to={1.08}>
        <g transform="translate(560 60)"><Art label={s.data.artLabel || undefined} image={s.data.image} text={s.data.text} /></g>
      </Cam>
    </Frame>
  );
}

/** Chapters pick their set by illustration, so a renamed or new chapter still gets the right animation. */
export const CHAPTER_SETS = { diary: Declaration, wifi: Cracked, km: EditorEra, badge: Captain, cams: CameraOff, sea: Samandar, hack: Hackathon, boss: Boss };
export function ChapterScene({ s }) {
  const Set = CHAPTER_SETS[s.data.art] || GenericSet;
  return <Set s={s} />;
}

/* ───────── Things I built: one billboard per featured project ───────── */
export function ProjectScene({ s }) {
  const d = s.data;
  const host = (() => { try { return new URL(d.liveUrl).hostname.replace(/^www\./, ''); } catch { return ''; } })();
  const tone = [C.teal, C.clay, C.sky, C.fig, C.olive][s.n % 5];
  const shot = uid('shot');
  // Stack chips laid out left to right, stopping before they run into the browser window.
  const chips = []; let at = 0;
  (d.stack || []).forEach((x) => { const w = x.length * 13 + 52; if (at + w < 820 && chips.length < 5) { chips.push({ x, at }); at += w; } });
  return (
    <Frame bg="#16181f">
      <rect width="1920" height="804" fill="#16181f" />
      <circle cx="1300" cy="402" r="520" fill={tone} opacity=".12" />
      <g style={{ transform: `translateX(calc((1 - ${prog(0, 0.12)}) * 80px))`, opacity: prog(0, 0.1) }}>
        <Mono x={120} y={190} size={20} color={tone} opacity={1}>THINGS I BUILT · {String(s.n).padStart(2, '0')} OF {String(s.of).padStart(2, '0')}</Mono>
        <Title x={120} y={330} size={d.title.length > 12 ? 104 : 136} anchor="start" spacing="-0.035em">{d.title}</Title>
        <text x="124" y="400" fontFamily="var(--sans)" fontSize="34" fill="#cfc8bb">{d.subtitle}</text>
        {chips.map(({ x, at }, i) => (
          <g key={x} transform={`translate(${124 + at} 450)`} style={fadeIn(0.15 + i * 0.05, 0.2 + i * 0.05)}>
            <rect width={x.length * 13 + 40} height="46" rx="23" fill="none" stroke={tone} strokeWidth="2.5" />
            <text x="20" y="31" fontFamily="var(--sans)" fontSize="22" fill={C.ivory}>{x}</text>
          </g>
        ))}
        {host && <Mono x={124} y={600} size={22} color={C.ivory} opacity={0.9} style={fadeIn(0.4, 0.46)}>LIVE AT {host.toUpperCase()}</Mono>}
        <rect x="124" y="618" height="4" rx="2" fill={tone} style={{ width: `calc(${prog(0.42, 0.6)} * 300px)` }} />
      </g>
      <g style={{ transform: `translateX(calc((1 - ${prog(0, 0.14)}) * 200px))`, opacity: prog(0.02, 0.12) }}>
        <g transform="translate(980 110)">
          <rect width="820" height="540" rx="22" fill="#0d0e12" stroke="#2c2f3a" strokeWidth="4" />
          <circle cx="30" cy="26" r="7" fill={C.red} /><circle cx="54" cy="26" r="7" fill={C.amber} /><circle cx="78" cy="26" r="7" fill={C.teal} />
          <rect x="110" y="14" width="600" height="24" rx="12" fill="#22252e" /><text x="130" y="32" fontFamily="var(--mono)" fontSize="15" fill="#8e8b82">{host || `${d.title.toLowerCase().replace(/\s+/g, '')}.dev`}</text>
          <defs><clipPath id={shot}><rect x="14" y="52" width="792" height="474" rx="10" /></clipPath></defs>
          {d.image ? <image href={d.image} x="14" y="52" width="792" height="900" preserveAspectRatio="xMidYMin slice" clipPath={`url(#${shot})`} style={{ transform: `translateY(calc(var(--p) * -200px))` }} />
            : <g clipPath={`url(#${shot})`}><rect x="14" y="52" width="792" height="474" fill={tone} opacity=".25" /><Title x={410} y={320} size={84}>{d.title}</Title></g>}
        </g>
      </g>
    </Frame>
  );
}

/* ───────── Meri media: phones, reels, the counters ───────── */
export function MediaScene({ s }) {
  const st = s.stats || { totalViews: 0, audience: 0 };
  const shown = useP((p) => Math.min(1, p * 1.4));
  const ease = 1 - Math.pow(1 - shown, 3);
  const handles = (s.content.channels || []).filter((c) => c.visible !== false).slice(0, 6);
  return (
    <Frame bg="#1a1422">
      <rect width="1920" height="804" fill="#1d1626" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} style={{ transform: `translateY(calc((1 - ${prog(i * 0.06, 0.2 + i * 0.06)}) * 500px))` }}>
          <g transform={`translate(${1060 + i * 190} ${130 + (i % 2) * 60}) rotate(${(i - 1.5) * 5})`}>
            <rect width="220" height="440" rx="34" fill="#0d0b12" stroke="#3b3346" strokeWidth="4" />
            <rect x="12" y="12" width="196" height="416" rx="24" fill={[C.clay, C.teal, C.fig, C.amber][i]} opacity=".85" />
            <circle cx="110" cy="220" r="40" fill={C.ivory} opacity=".9" /><path d="M98 200 v40 l34 -20z" fill={C.ink} />
            <rect x="30" y="360" width="120" height="12" rx="6" fill={C.ivory} opacity=".8" /><rect x="30" y="384" width="80" height="10" rx="5" fill={C.ivory} opacity=".5" />
          </g>
        </g>
      ))}
      <Mono x={120} y={180} size={22} color={C.amber} opacity={1}>{(s.content.copy.statsKicker || 'Meri media').toUpperCase()}</Mono>
      <text x="116" y="330" fontFamily="var(--sans)" fontWeight="600" fontSize="150" letterSpacing="-4" fill={C.ivory}>{fmt(st.totalViews * ease, true)}</text>
      <text x="124" y="390" fontFamily="var(--serif)" fontStyle="italic" fontSize="40" fill="#d9cfe0">views, and an audience of {fmt(st.audience * ease, true)}+</text>
      {handles.map((c, i) => (
        <g key={c.id} style={fadeIn(0.3 + i * 0.06, 0.36 + i * 0.06)}>
          <rect x={124 + (i % 3) * 270} y={460 + Math.floor(i / 3) * 70} width="250" height="52" rx="26" fill="none" stroke="#5a4c66" strokeWidth="2" />
          <text x={146 + (i % 3) * 270} y={494 + Math.floor(i / 3) * 70} fontFamily="var(--sans)" fontSize="20" fill={C.ivory}>{c.handle.startsWith('@') || c.handle.startsWith('in/') ? c.handle : `@${c.handle}`}</text>
        </g>
      ))}
    </Frame>
  );
}

/* ───────── Present day ───────── */
export function NowScene({ s }) {
  const fx = s.facts;
  const sky = uid('ns');
  return (
    <Frame bg="#f4d9b8">
      <Cam to={1.05} y={500}>
        <Sky id={sky} top="#f7c98f" bottom="#fbeedd" />
        <circle cx="1500" cy="250" r="110" fill="#fff1d6" />
        <Skyline y={700} color="#e0b98f" lit="#fff6e5" density={0.9} litFrom={2} />
        <g transform="translate(1180 120)"><rect width="380" height="600" fill="#cf9f70" {...L} /><rect x="40" y="40" width="300" height="70" rx="6" fill={C.paper} {...L} /><text x="190" y="88" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize={fx.company.length > 14 ? 24 : 30} fill={C.ink}>{fx.company}</text>
          {Array.from({ length: 12 }, (_, i) => <rect key={i} x={50 + (i % 3) * 100} y={150 + Math.floor(i / 3) * 110} width="80" height="80" rx="4" fill="#fff3df" opacity=".7" />)}</g>
        <rect x="0" y="700" width="1920" height="120" fill="#d8b48a" />
        <g style={move(0, 0.8, 760, 0)}><Hero age="adult" outfit="formal" lanyard pose="walk" x={300} y={790} s={0.72} hold="none" mood="smile" /></g>
        {s.guestFirst && (
          // A cameo: the visitor, by the name on their ticket, waiting at the door.
          <g style={fadeIn(0.5, 0.62)}>
            <Hero age="adult" outfit="tee" tint={s.guestFirstColor || C.sky} pose="wave" x={1660} y={790} s={0.6} mood="grin" />
            <g transform="translate(1660 470)"><rect x={-Math.max(70, s.guestFirst.length * 13 + 30)} y="-34" width={Math.max(140, s.guestFirst.length * 26 + 60)} height="50" rx="25" fill={C.paper} {...L} strokeWidth="3" /><text y="0" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="24" fill={C.ink}>{s.guestFirst}</text><text y="44" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize="22" fill={C.ink} opacity=".7">special appearance</text></g>
          </g>
        )}
      </Cam>
      <g>
        <Title x={120} y={170} anchor="start" size={84} color={C.ink} italic style={between(0.04, 0.34)}>Present day.</Title>
        <Title x={120} y={170} anchor="start" size={fx.role.length + fx.company.length > 30 ? 60 : 76} color={C.ink} style={between(0.32, 0.64)}>{fx.role}{fx.company ? `, ${fx.company}` : ''}.</Title>
        <Title x={120} y={170} anchor="start" size={70} color={C.ink} italic style={between(0.62, 0.84)}>{fx.status}.</Title>
        <Title x={120} y={170} anchor="start" size={70} color={C.ink} style={fadeIn(0.82, 0.9)}>The story is still being filmed.</Title>
      </g>
    </Frame>
  );
}

/* ───────── Post-credits scene ───────── */
export function Stinger({ s }) {
  const cin = s.content.cinema || {};
  const wip = s.content.projects.find((p) => p.visible !== false && p.status === 'In progress') || s.content.projects.find((p) => p.visible !== false);
  useCue(0.08, () => sfx.toggleOn());
  return (
    <Frame bg="#07080b">
      <g className="flicker" style={fadeIn(0.04, 0.12)}>
        <path d="M1290 470 L1120 660 L1520 660 Z" fill={C.amber} opacity=".12" />
        <ellipse cx="960" cy="560" rx="460" ry="220" fill={C.amber} opacity=".06" />
        <Hero age="adult" outfit="hoodie" pose="type" seated x={960} y={740} s={0.9} glow={C.teal} mood="smile" />
        <rect x="0" y="650" width="1920" height="170" fill="#1a1612" /><rect x="0" y="650" width="1920" height="10" fill="#2a231c" />
        <g transform="translate(960 650)"><rect x="-150" y="-104" width="300" height="104" rx="8" fill="#2b2a27" {...L} /><circle cy="-52" r="10" fill={C.teal} opacity=".6" /></g>
        <g transform="translate(1290 650)"><rect x="-50" y="-12" width="100" height="12" rx="4" fill="#3a3834" /><path d="M0 -12 L-40 -120 L10 -190" fill="none" stroke="#3a3834" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /><path d="M-26 -176 L46 -210 L56 -150 Z" fill={C.amber} {...L} /></g>
      </g>
      <g style={fadeIn(0.3, 0.38)}>
        <Mono x={960} y={110} anchor="middle" size={20} spacing="0.5em" color={C.amber} opacity={1}>COMING SOON</Mono>
        <Title y={196} size={86} italic>{wip?.title || 'The next one'}</Title>
      </g>
      <Title y={264} size={34} color="#bdb6a8" style={fadeIn(0.5, 0.58)}>{cin.stingerLine || 'Some stories are still in post-production.'}</Title>
      <Mono x={960} y={770} anchor="middle" size={22} spacing="0.4em" opacity={1} style={fadeIn(0.75, 0.85)}>{(cin.returnLine || 'To be continued').toUpperCase()}</Mono>
    </Frame>
  );
}

/* ───────── Part two card ───────── */
export function PartTwo({ s }) {
  useCue(0.05, () => sfx.clap());
  return (
    <Frame bg="#050506">
      <Mono x={960} y={330} anchor="middle" size={24} spacing="0.6em" style={fadeIn(0.05, 0.2)}>AFTER THE INTERVAL</Mono>
      <Title y={470} size={150} italic style={fadeIn(0.15, 0.35)}>Part two.</Title>
      <Mono x={960} y={560} anchor="middle" size={20} spacing="0.3em" style={fadeIn(0.4, 0.55)}>{s.picksLabel}</Mono>
    </Frame>
  );
}
