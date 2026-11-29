/**
 * Sets for Peak Hour, Retrieval, Cut to the Beat and The Passphrase. Same kit, same --p
 * clock as every other scene; each reads only the facts written in its film's script.
 */
import { C, prog, fadeIn, between, Cam, Sky, Stars, Rain, Title, Mono, Hero } from '../kit';

const S = ({ children, bg = C.night }) => <svg className="fs" viewBox="0 0 1920 804" aria-hidden="true" style={{ background: bg }}>{children}</svg>;
const at = (i, n, a = 0.06, b = 0.8) => a + ((b - a) * i) / Math.max(1, n);
const F = (a, d = 0.08) => fadeIn(a, a + d);

/* ───────── Peak Hour ───────── */
export function Laptop({ s }) {
  const buzz = s.props?.buzz;
  return (
    <S bg="#120b08">
      <rect width="1920" height="804" fill="#1d130d" />
      <rect x="1240" y="70" width="420" height="300" rx="8" fill="#2b4b77" opacity=".5" /><path d="M1450 70v300M1240 220h420" stroke="#1d130d" strokeWidth="10" />
      <rect y="560" width="1920" height="260" fill="#3a2618" />
      <Cam from={1.05} to={1.15} y={480}>
        <g transform="translate(960 560)">
          <rect x="-300" y="-14" width="600" height="22" rx="6" fill="#30343f" />
          <g style={{ transform: `rotateX(calc((1 - ${prog(0.02, 0.14)}) * 85deg))`, transformOrigin: '0px -12px', transformBox: 'view-box' }}>
            <rect x="-280" y="-380" width="560" height="368" rx="14" fill="#1b1e26" stroke={C.ink} strokeWidth="5" />
            <rect x="-262" y="-362" width="524" height="332" rx="6" fill="#0d1117" />
            {['$ tail -f logs/billing', 'ERROR  print queue stalled', 'ERROR  request timed out (shop 4471)', '$ check network ... ok', '$ check payload ... ok', '$ check service ...'].map((l, i) => <text key={i} x="-240" y={-320 + i * 40} fontFamily="var(--mono)" fontSize="22" fill={/ERROR/.test(l) ? '#ff6b5a' : '#7cc3a8'} style={F(0.18 + i * 0.07, 0.03)}>{l}</text>)}
          </g>
        </g>
        <g style={{ opacity: buzz ? 1 : 0.95 }}><g transform="translate(1380 548) rotate(-8)" className={buzz ? 'buzz' : ''}><rect x="-60" y="-24" width="120" height="48" rx="12" fill="#111" stroke="#333" strokeWidth="3" /><rect x="-50" y="-16" width="100" height="32" rx="6" fill={buzz ? '#25d366' : '#1b2a1f'} /></g></g>
      </Cam>
      {s.props?.caption && <Title y={110} size={52} italic color={C.ivory} style={F(0.35, 0.1)}>{s.props.caption}</Title>}
    </S>
  );
}

export function Split({ s }) {
  const from = s.props?.from || '11:00'; const to = s.props?.to || '07:00';
  const sec = (t) => { const [m, x] = t.split(':').map(Number); return m * 60 + x; };
  const a = sec(from); const b = sec(to); const steps = 6;
  return (
    <S bg="#0a0a0c">
      <g>
        <rect width="955" height="804" fill="#3b2c1f" />
        {Array.from({ length: 6 }, (_, i) => <g key={i} style={{ transform: `translateX(calc(${prog(0.1, 1)} * ${-8 - i * 2}px))` }}><Hero age="adult" outfit={['tee', 'hoodie', 'formal'][i % 3]} tint={[C.sky, C.fig, C.olive, C.amber, C.teal][i % 5]} pose="stand" x={160 + i * 120} y={780} s={0.5} mood="flat" /></g>)}
        <rect x="560" y="330" width="300" height="200" rx="12" fill="#111" stroke={C.ink} strokeWidth="4" /><text x="710" y="440" textAnchor="middle" fontFamily="var(--mono)" fontSize="28" fill="#ff6b5a">billing down</text>
        <text x="477" y="80" textAnchor="middle" fontFamily="var(--mono)" fontSize="22" letterSpacing=".3em" fill="#e8a55a">THE COUNTER</text>
      </g>
      <rect x="955" width="10" height="804" fill="#000" />
      <g>
        <rect x="965" width="955" height="804" fill="#0d1117" />
        <text x="1442" y="80" textAnchor="middle" fontFamily="var(--mono)" fontSize="22" letterSpacing=".3em" fill="#7cc3a8">THE CODE</text>
        {['1. restore the user’s work', '   switch the shop to offline billing', '   bills queue, print, sync later', '2. then find the real cause', '3. then write it down'].map((l, i) => <text key={i} x="1030" y={220 + i * 64} fontFamily="var(--mono)" fontSize="30" fill={i === 0 ? '#ffd27a' : '#c9d1d9'} style={F(0.08 + i * 0.12, 0.05)}>{l}</text>)}
      </g>
      <g transform="translate(960 70)">
        <rect x="-150" y="-44" width="300" height="88" rx="18" fill="rgba(0,0,0,.8)" stroke="#ff3b30" strokeWidth="3" />
        {Array.from({ length: steps + 1 }, (_, i) => { const t = Math.round(a + ((b - a) * i) / steps); const lab = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; return <text key={i} y="20" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="58" fill="#ff3b30" style={between(i / (steps + 1), (i + 1) / (steps + 1))}>{lab}</text>; })}
      </g>
    </S>
  );
}

export function City({ s }) {
  const layers = [['Network', 'the roads', true], ['Data going out', 'the trucks', true], ['The service', 'the building', false]];
  return (
    <S bg="#05070d">
      <Sky id="ct" top="#05070d" bottom="#14213d" />
      <Stars n={40} h={260} />
      <Cam from={1} to={1.12} panX={-40}>
        <rect y="560" width="1920" height="260" fill="#0b1020" />
        {[0, 1, 2, 3, 4].map((r) => <path key={r} d={`M0 ${600 + r * 40} H1920`} stroke="#1c2a44" strokeWidth="3" />)}
        <path d="M0 640 H1920" stroke="#5ee0ff" strokeWidth="4" strokeDasharray="30 30" style={{ opacity: prog(0.1, 0.2), strokeDashoffset: `calc(var(--p) * -900)` }} />
        {Array.from({ length: 14 }, (_, i) => { const h = 140 + ((i * 97) % 260); const x = 40 + i * 135; const bad = i === 9; return (
          <g key={i}><rect x={x} y={560 - h} width="110" height={h} fill={bad ? '#3b1414' : '#16203a'} stroke={bad ? '#ff3b30' : '#2a3a60'} strokeWidth="3" style={bad ? { opacity: `calc(.4 + ${prog(0.62, 0.7)} * .6)` } : undefined} />
            {Array.from({ length: Math.floor(h / 40) }, (_, k) => <rect key={k} x={x + 14 + (k % 3) * 30} y={560 - h + 16 + k * 36} width="18" height="14" fill={bad ? '#ff6b5a' : '#ffd27a'} opacity={(i + k) % 3 ? 0.7 : 0.2} />)}</g>
        ); })}
        <g style={{ transform: `translateX(calc(${prog(0.3, 0.55)} * 900px))` }}><rect x="120" y="610" width="70" height="34" rx="6" fill="#e8a55a" /><circle cx="140" cy="648" r="8" fill="#111" /><circle cx="175" cy="648" r="8" fill="#111" /></g>
      </Cam>
      <g transform="translate(90 70)">
        {layers.map(([n, m, ok], i) => <g key={n} style={F(0.12 + i * 0.22)}><rect x="0" y={i * 70} width="560" height="56" rx="12" fill="rgba(0,0,0,.6)" stroke={ok ? '#7cc3a8' : '#ff3b30'} strokeWidth="2" /><text x="24" y={i * 70 + 37} fontFamily="var(--sans)" fontWeight="700" fontSize="26" fill="#fff">{n}<tspan fill="#9aa8c0" fontWeight="400"> · {m}</tspan></text><text x="530" y={i * 70 + 38} textAnchor="end" fontFamily="var(--mono)" fontWeight="700" fontSize="24" fill={ok ? '#7cc3a8' : '#ff6b5a'}>{ok ? 'CLEAR' : 'FOUND'}</text></g>)}
      </g>
    </S>
  );
}

export function Robot() {
  return (
    <S bg="#16191f">
      <rect width="1920" height="804" fill="#1d2129" />
      <rect y="560" width="1920" height="40" fill="#2c313c" /><rect y="600" width="1920" height="210" fill="#14171d" />
      <g style={{ transform: `translateX(calc(${prog(0, 1)} * -600px))` }}>{Array.from({ length: 16 }, (_, i) => <g key={i}><rect x={300 + i * 180} y="520" width="110" height="40" rx="4" fill={C.paper} stroke="#999" strokeWidth="2" /><path d={`M${316 + i * 180} 534 h70 M${316 + i * 180} 546 h50`} stroke="#bbb" strokeWidth="4" /></g>)}</g>
      {[700, 1240].map((x, k) => (
        <g key={x} transform={`translate(${x} 160)`}>
          <rect x="-50" y="-20" width="100" height="40" rx="10" fill="#e8a55a" />
          <g className={`arm a${k}`} style={{ transformOrigin: '0px 0px', transformBox: 'view-box' }}>
            <rect x="-12" y="0" width="24" height="200" rx="10" fill="#c7ced9" stroke={C.ink} strokeWidth="4" />
            <g transform="translate(0 210)"><circle r="20" fill="#e8a55a" stroke={C.ink} strokeWidth="4" /><rect x="-30" y="16" width="60" height="70" rx="8" fill="#c7ced9" stroke={C.ink} strokeWidth="4" /><path d="M-22 90 v40 M22 90 v40" stroke={C.ink} strokeWidth="8" strokeLinecap="round" /></g>
          </g>
          <text y="-40" textAnchor="middle" fontFamily="var(--mono)" fontSize="24" fill="#e8a55a">BOT {k + 1}</text>
        </g>
      ))}
      <g style={F(0.55, 0.1)}><rect x="1460" y="80" width="380" height="150" rx="18" fill="rgba(0,0,0,.6)" /><text x="1650" y="160" textAnchor="middle" fontFamily="var(--serif)" fontSize="72" fill="#7cc3a8">4–5 h</text><text x="1650" y="205" textAnchor="middle" fontFamily="var(--mono)" fontSize="20" fill="#c9d1d9">back every month</text></g>
    </S>
  );
}

/** A billing assistant answering with a source tag under every number. */
export function Assist({ s }) {
  const qa = [['How much did we bill this month?', '₹8,42,300', 'from: invoices, Nov'], ['Which requests are still open?', '6 requests', 'from: billing requests, status = open'], ['Where is this number from?', 'Show source', '31 intents · no guessing']];
  return (
    <S bg="#0b1220">
      <rect width="1920" height="804" fill="#0e1628" />
      <g transform="translate(360 70)">
        <rect width="1200" height="660" rx="28" fill="#f5f7fb" stroke={C.ink} strokeWidth="5" />
        <rect width="1200" height="80" rx="28" fill="#00338d" /><rect y="50" width="1200" height="30" fill="#00338d" />
        <text x="40" y="52" fontFamily="var(--sans)" fontWeight="800" fontSize="28" fill="#fff">Billing assistant</text>
        {qa.map(([q, a, src], i) => (
          <g key={q} style={F(0.08 + i * 0.24, 0.06)}>
            <rect x="560" y={120 + i * 180} width="600" height="56" rx="20" fill="#00338d" /><text x="1140" y={156 + i * 180} textAnchor="end" fontFamily="var(--sans)" fontSize="24" fill="#fff">{q}</text>
            <g style={F(0.14 + i * 0.24, 0.06)}><rect x="40" y={190 + i * 180} width="560" height="84" rx="20" fill="#fff" stroke="#d2d7e3" strokeWidth="2" /><text x="70" y={240 + i * 180} fontFamily="var(--sans)" fontWeight="800" fontSize="32" fill="#14213d">{a}</text>
              <rect x="300" y={214 + i * 180} width="280" height="36" rx="18" fill="#e7f6ee" /><text x="440" y={238 + i * 180} textAnchor="middle" fontFamily="var(--mono)" fontSize="16" fill="#1b7a4a">{src}</text></g>
          </g>
        ))}
      </g>
      {s.props?.bomb && <g style={F(0.82, 0.08)}><circle cx="1700" cy="640" r="70" fill="#222" stroke="#000" strokeWidth="5" /><path d="M1740 590 q30 -40 60 -30" stroke="#8a6a3a" strokeWidth="6" fill="none" /><circle cx="1800" cy="560" r="10" fill="#ffb000" className="glow-pulse" /><text x="1700" y="652" textAnchor="middle" fontFamily="var(--mono)" fontSize="26" fill="#ff3b30">?.??</text><text x="1700" y="750" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="22" fill="#ffb4ad">a confident guess</text></g>}
    </S>
  );
}

/* ───────── Retrieval ───────── */
export function Future() {
  const qs = [['Is this invoice right?', 'Yes, definitely.'], ['How much do we owe?', 'About ₹4 lakh.'], ['Who approved this?', 'Probably finance.'], ['Is the deploy safe?', 'Absolutely.']];
  return (
    <S bg="#030612">
      <Sky id="fu" top="#030612" bottom="#1a1446" />
      <Stars n={70} h={420} />
      <Cam from={1} to={1.1} panY={-20}>
        {Array.from({ length: 18 }, (_, i) => { const x = i * 112; const h = 220 + ((i * 131) % 330); return <g key={i}><rect x={x} y={804 - h} width="90" height={h} fill="#0b1030" stroke="#2a2f7a" strokeWidth="2" /><rect x={x + 10} y={804 - h + 20} width="70" height="6" fill="#5ee0ff" opacity=".5" /></g>; })}
        {qs.map(([q, a], i) => (
          <g key={q} style={{ ...F(0.06 + i * 0.16, 0.06) }} className={`float f${i % 3}`}>
            <g transform={`translate(${200 + i * 420} ${130 + (i % 2) * 150})`}>
              <rect width="360" height="150" rx="16" fill="rgba(94,224,255,.08)" stroke="#5ee0ff" strokeWidth="2" />
              <text x="20" y="44" fontFamily="var(--mono)" fontSize="20" fill="#9fb4ff">{q}</text>
              <text x="20" y="96" fontFamily="var(--sans)" fontWeight="700" fontSize="30" fill="#fff">{a}</text>
              <rect x="20" y="114" width="150" height="24" rx="12" fill="rgba(255,90,90,.18)" /><text x="95" y="131" textAnchor="middle" fontFamily="var(--mono)" fontSize="14" fill="#ff8a8a" style={F(0.7, 0.08)}>NO SOURCE</text>
            </g>
          </g>
        ))}
      </Cam>
    </S>
  );
}

export function Holo({ s }) {
  const q = s.props?.quote;
  return (
    <S bg="#02040c">
      <rect width="1920" height="804" fill="#030716" />
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 220} y="0" width="200" height="804" fill="#060c22" stroke="#0e1a3c" strokeWidth="2" />)}
      <ellipse cx="960" cy="740" rx="260" ry="40" fill="#5ee0ff" opacity=".25" />
      <path d="M720 740 L860 160 L1060 160 L1200 740 Z" fill="url(#beam)" opacity=".35" />
      <defs><linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#5ee0ff" /><stop offset="1" stopColor="#5ee0ff" stopOpacity="0" /></linearGradient></defs>
      <g className="holo" style={{ opacity: `calc(.25 + ${prog(0.04, 0.2)} * .6)` }}>
        <g style={{ filter: 'hue-rotate(160deg) saturate(.6)' }}><Hero age="adult" outfit="formal" lanyard pose={s.props?.turn ? 'wave' : 'stand'} x={960} y={720} s={0.95} mood="smile" /></g>
      </g>
      {s.props?.label && <Mono x={960} y={90} anchor="middle" size={22} color="#5ee0ff" spacing=".3em" style={F(0.1)}>{s.props.label}</Mono>}
      {q && <g style={F(0.35, 0.12)}><rect x="360" y="40" width="1200" height="110" rx="14" fill="rgba(94,224,255,.08)" stroke="#5ee0ff" strokeWidth="2" /><text x="960" y="110" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize="44" fill="#e8f7ff">{q}</text></g>}
    </S>
  );
}

export function Library({ s }) {
  const ask = s.props?.ask;
  return (
    <S bg="#070b1a">
      <rect width="1920" height="804" fill="#0a1024" />
      <path d="M0 0 L760 300 L1160 300 L1920 0 Z" fill="#0d1530" /><path d="M0 804 L760 520 L1160 520 L1920 804 Z" fill="#111a38" />
      {Array.from({ length: 7 }, (_, r) => [0, 1].map((side) => { const d = r / 7; const x = side ? 1920 - (40 + d * 700) : 40 + d * 700; const w = 120 * (1 - d * 0.75); const h = 420 * (1 - d * 0.7);
        return <g key={`${r}${side}`}><rect x={side ? x - w : x} y={402 - h / 2 + 30} width={w} height={h} fill="#16214a" stroke="#2a3a7a" strokeWidth="2" />{Array.from({ length: 5 }, (_, k) => <rect key={k} x={(side ? x - w : x) + 6} y={402 - h / 2 + 40 + k * (h / 5)} width={w - 12} height={h / 5 - 10} fill={ask && r === 2 && k === 2 ? '#ffd27a' : '#2a3a7a'} opacity={ask && r === 2 && k === 2 ? 1 : 0.6} style={ask && r === 2 && k === 2 ? F(0.45) : undefined} />)}</g>; }))}
      {!ask && (
        <g>
          <g style={F(0.08)}><rect x="760" y="300" width="160" height="210" rx="6" fill={C.paper} /><text x="840" y="420" textAnchor="middle" fontFamily="var(--mono)" fontSize="18" fill="#555">60 docs</text></g>
          {Array.from({ length: 6 }, (_, i) => <g key={i} style={F(0.28 + i * 0.04)}><rect x={950 + (i % 3) * 60} y={310 + Math.floor(i / 3) * 90} width="48" height="70" rx="4" fill={C.paper} /><path d={`M${958 + (i % 3) * 60} ${340 + Math.floor(i / 3) * 90} h30`} stroke="#5ee0ff" strokeWidth="6" style={F(0.5 + i * 0.03)} /></g>)}
          <g style={F(0.7)}><text x="960" y="620" textAnchor="middle" fontFamily="var(--mono)" fontSize="26" fill="#5ee0ff">pages → fingerprints → index</text></g>
        </g>
      )}
      {ask && (
        <g>
          <g style={{ transform: `translateX(calc(${prog(0.15, 0.45)} * 260px - ${prog(0.55, 0.8)} * 260px))` }}><rect x="840" y="460" width="80" height="120" rx="20" fill="#c7ced9" stroke={C.ink} strokeWidth="4" /><circle cx="880" cy="440" r="34" fill="#c7ced9" stroke={C.ink} strokeWidth="4" /><rect x="862" y="430" width="36" height="12" rx="6" fill="#5ee0ff" /></g>
          <g style={F(0.75)}>{[0, 1, 2].map((k) => <rect key={k} x={1080 + k * 70} y="500" width="56" height="80" rx="4" fill={C.paper} stroke="#ffd27a" strokeWidth="3" />)}<text x="1180" y="630" textAnchor="middle" fontFamily="var(--mono)" fontSize="22" fill="#ffd27a">3 closest pages · shown</text></g>
          <g style={F(0.05)}><rect x="300" y="70" width="560" height="70" rx="35" fill="rgba(94,224,255,.12)" stroke="#5ee0ff" strokeWidth="2" /><text x="580" y="115" textAnchor="middle" fontFamily="var(--sans)" fontSize="26" fill="#e8f7ff">What is the approval rule for X?</text></g>
        </g>
      )}
    </S>
  );
}

export function Conveyor() {
  return (
    <S bg="#0b0f1e">
      <rect width="1920" height="804" fill="#0e1428" />
      <rect y="520" width="1920" height="36" fill="#26304f" /><rect y="556" width="1920" height="250" fill="#0a0f20" />
      <g style={{ transform: `translateX(calc(${prog(0, 1)} * 700px))` }}>{Array.from({ length: 10 }, (_, i) => <g key={i} transform={`translate(${-500 + i * 260} 380)`}><rect width="150" height="140" rx="6" fill={C.paper} /><text x="16" y="34" fontFamily="var(--mono)" fontSize="15" fill="#555">INVOICE</text>{[0, 1, 2, 3].map((k) => <path key={k} d={`M16 ${56 + k * 20} h${100 - k * 12}`} stroke="#bbb" strokeWidth="5" />)}<text x="122" y="128" fontFamily="var(--sans)" fontWeight="800" fontSize="30" fill={i % 4 === 1 ? C.red : '#1b7a4a'}>{i % 4 === 1 ? '✕' : '✓'}</text></g>)}</g>
      <g transform="translate(960 0)"><rect x="-120" y="180" width="240" height="40" fill="#26304f" /><path d="M-100 220 L-140 520 M100 220 L140 520" stroke="#26304f" strokeWidth="14" /><rect x="-120" y="200" width="240" height="6" fill="#5ee0ff" className="scanbar" /></g>
      <Hero age="adult" outfit="formal" pose="think" x={1500} y={800} s={0.7} mood="flat" />
      <g style={F(0.4)}><rect x="1250" y="90" width="560" height="120" rx="16" fill="rgba(0,0,0,.6)" /><text x="1530" y="145" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="28" fill="#fff">Field by field · two rounds</text><text x="1530" y="185" textAnchor="middle" fontFamily="var(--mono)" fontSize="20" fill="#5ee0ff">the final signature is human</text></g>
    </S>
  );
}

export function Deck() {
  const names = ['Site Master', 'Developed Area', 'Tenancy', 'Customer Agreement', 'Builder Agreement'];
  return (
    <S bg="#030716">
      <rect width="1920" height="804" fill="#050a1c" />
      <path d="M200 760 Q960 640 1720 760" stroke="#5ee0ff" strokeWidth="3" fill="none" opacity=".4" />
      {names.map((n, i) => { const ang = (i - 2) * 13; return (
        <g key={n} style={F(0.06 + i * 0.1)} transform={`translate(${960 + (i - 2) * 330} ${330 + Math.abs(i - 2) * 30}) rotate(${ang * 0.3})`}>
          <rect x="-150" y="-160" width="300" height="300" rx="16" fill="#0b1433" stroke="#5ee0ff" strokeWidth="2" />
          <rect x="-150" y="-160" width="300" height="44" rx="16" fill="#132257" />
          <text x="0" y="-130" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="20" fill="#e8f7ff">{n}</text>
          {i === 0 && ['acquired', 'survey', 'design', 'project'].map((x, k) => <circle key={x} cx={-90 + k * 60} cy="-70" r="12" fill="#5ee0ff" />)}
          {[0, 1, 2, 3].map((k) => <rect key={k} x="-120" y={-30 + k * 40} width={220 - k * 30} height="18" rx="9" fill="#1f3270" />)}
        </g>
      ); })}
      <g style={F(0.66)}><text x="960" y="90" textAnchor="middle" fontFamily="var(--mono)" fontSize="24" fill="#5ee0ff" letterSpacing=".2em">5 APPS · 57 FIELDS · 13 LIFE STAGES · ONE STANDARD</text></g>
    </S>
  );
}

/* ───────── Cut to the Beat ───────── */
export function Timeline({ s }) {
  const tools = s.props?.tools; const site = s.props?.site;
  const k = tools ? Math.min(tools.length - 1, 0) : 0;
  const colors = ['#cc785c', '#e8a55a', '#7cc3a8', '#9fb4ff', '#f29bb2', '#ffd27a'];
  return (
    <S bg="#2a1018">
      <rect width="1920" height="804" fill={site ? '#140a10' : '#3a1a20'} />
      <circle cx="1600" cy="160" r="120" fill="#ffb27a" opacity={site ? 0.1 : 0.35} />
      <g transform="translate(460 70)">
        <rect width="1000" height="600" rx="40" fill="#111" stroke="#000" strokeWidth="6" />
        {!site && <path d="M820 40 l60 90 l-40 40 l50 70" stroke="#666" strokeWidth="3" fill="none" />}
        <rect x="30" y="30" width="940" height="330" rx="12" fill="#1d1d24" />
        {tools ? tools.map((t, i) => <text key={t} x="500" y="215" textAnchor="middle" fontFamily="var(--sans)" fontWeight="800" fontSize="64" fill="#fff" style={between(0.04 + i * 0.3, 0.32 + i * 0.3)}>{t}</text>)
          : site ? <text x="500" y="215" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize="96" fill="#cc785c">Takes</text>
          : <g><circle cx="500" cy="195" r="70" fill="#cc785c" opacity=".5" className="glow-pulse" /><path d="M480 160 l50 35 l-50 35z" fill="#fff" /></g>}
        <rect x="30" y="380" width="940" height="190" rx="12" fill="#26262e" />
        {[0, 1, 2].map((tr) => <rect key={tr} x="40" y={396 + tr * 58} width="920" height="48" rx="6" fill="#1a1a20" />)}
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={50 + i * 92} y={402} width={84} height={36} rx="6" fill={colors[i % colors.length]} style={F(0.05 + i * 0.06, 0.02)} />)}
        <path d={`M40 ${520} ${Array.from({ length: 46 }, (_, i) => `L${40 + i * 20} ${520 + Math.sin(i * 1.3) * (i % 4 === 0 ? 22 : 8)}`).join(' ')}`} stroke="#7cc3a8" strokeWidth="3" fill="none" />
        {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${46 + i * 92} 396 v168`} stroke="#fff" strokeWidth="2" opacity=".25" />)}
        <rect x="40" y="388" width="4" height="186" fill="#ff3b30" style={{ transform: `translateX(calc(var(--p) * 900px))` }} />
      </g>
      <Mono x={960} y={44} anchor="middle" size={22} color="#ffd0b5" spacing=".3em">{site ? 'THIS SITE · ONE LONG EDIT' : s.props?.year || '2015'}</Mono>
      {k === 0 && null}
    </S>
  );
}

export function Folk() {
  return (
    <S bg="#3a1d0e">
      <Sky id="fk" top="#f2a65a" bottom="#ffd9a0" />
      <circle cx="1000" cy="190" r="100" fill="#fff1d0" />
      <path d="M0 600 Q480 540 960 590 T1920 570 V804 H0 Z" fill="#c98a4b" />
      <path d="M0 660 Q520 620 1100 660 T1920 640 V804 H0 Z" fill="#a8693a" />
      <g transform="translate(560 640)"><rect x="-26" y="-320" width="52" height="320" fill="#5b3a22" /><ellipse cx="0" cy="-360" rx="260" ry="130" fill="#4f6b2f" /><ellipse cx="-140" cy="-300" rx="140" ry="80" fill="#5d7c38" /><ellipse cx="150" cy="-310" rx="150" ry="85" fill="#5d7c38" /></g>
      <g transform="translate(700 650)"><circle cx="0" cy="-150" r="40" fill={C.skin} stroke={C.ink} strokeWidth="4" /><path d="M-46 -176 q46 -50 92 0 z" fill="#d6453a" stroke={C.ink} strokeWidth="4" /><path d="M-60 0 q0 -110 60 -110 q60 0 60 110 z" fill="#f2f0e6" stroke={C.ink} strokeWidth="4" />
        <g style={{ transform: 'rotate(-20deg)', transformOrigin: '20px -60px', transformBox: 'view-box' }}><ellipse cx="80" cy="-50" rx="30" ry="40" fill="#8a5a2b" stroke={C.ink} strokeWidth="4" /><rect x="70" y="-150" width="16" height="100" fill="#5b3a22" /></g></g>
      {['♪', '♫', '♪'].map((n, i) => <text key={i} x={800 + i * 80} y={420 - i * 30} fontSize="54" fill="#5b3a22" className={`note n${i}`}>{n}</text>)}
      <g transform="translate(1180 120)">
        {[['5.4M+', 'views'], ['15K+', 'audience']].map(([a, b], i) => <g key={a} style={F(0.55 + i * 0.12)}><rect x="0" y={i * 170} width="520" height="140" rx="20" fill="rgba(58,29,14,.78)" /><text x="40" y={i * 170 + 92} fontFamily="var(--serif)" fontSize="82" fill="#ffd9a0">{a}</text><text x="330" y={i * 170 + 88} fontFamily="var(--sans)" fontWeight="600" fontSize="30" fill="#fff1d0">{b}</text></g>)}
      </g>
    </S>
  );
}

export function Editor() {
  const lines = ['function Cut({ clips }) {', '  // pacing matters', '  return clips.map((c) =>', '    <Clip key={c.id} {...c} />', '  )', '}'];
  return (
    <S bg="#1a1218">
      <rect width="1920" height="804" fill="#24161c" />
      <rect x="1300" y="80" width="420" height="320" rx="8" fill="#ffb27a" opacity=".25" />
      <rect y="580" width="1920" height="230" fill="#3a2418" />
      <g transform="translate(380 100)"><rect width="900" height="520" rx="18" fill="#1e1e1e" stroke="#000" strokeWidth="5" /><rect width="900" height="44" rx="18" fill="#2d2d2d" /><rect y="30" width="900" height="14" fill="#2d2d2d" /><text x="30" y="30" fontFamily="var(--mono)" fontSize="18" fill="#bbb">cut.jsx</text>
        {lines.map((l, i) => <text key={i} x="40" y={110 + i * 56} fontFamily="var(--mono)" fontSize="30" fill={i === 1 ? '#7cc3a8' : '#e6e6e6'} style={F(0.1 + i * 0.09, 0.03)}>{l}</text>)}</g>
      <Hero age="adult" outfit="hoodie" pose="type" seated x={1460} y={760} s={0.66} mood="smile" />
      <g style={F(0.72)}><Title y={60} size={52} italic color="#ffd0b5">Pacing matters.</Title></g>
    </S>
  );
}

export function Heart({ s }) {
  return (
    <S bg="#1a0a12">
      <circle cx="960" cy="380" r="300" fill="#ff7aa0" opacity=".14" className="glow-pulse" />
      <g style={{ transform: `translateX(calc((1 - ${prog(0.05, 0.4)}) * -420px))` }}><path d="M960 560 L740 340 A110 110 0 0 1 960 220 Z" fill="#cc785c" stroke="#fff" strokeWidth="4" /><text x="850" y="350" textAnchor="middle" fontFamily="var(--mono)" fontSize="20" fill="#fff">clip A</text></g>
      <g style={{ transform: `translateX(calc((1 - ${prog(0.05, 0.4)}) * 420px))` }}><path d="M960 560 L1180 340 A110 110 0 0 0 960 220 Z" fill="#e8a55a" stroke="#fff" strokeWidth="4" /><text x="1070" y="350" textAnchor="middle" fontFamily="var(--mono)" fontSize="20" fill="#fff">clip B</text></g>
      <g style={F(0.4, 0.04)}><path d="M960 220 V560" stroke="#fff" strokeWidth="6" /></g>
      {s.props?.caption && <Title y={690} size={58} italic color="#ffe6ef" style={F(0.5, 0.12)}>{s.props.caption}</Title>}
    </S>
  );
}

/* ───────── The Passphrase ───────── */
export function Desk({ s }) {
  const closed = s.props?.closed;
  return (
    <S bg="#0b0d10">
      <rect width="1920" height="804" fill="#121519" />
      <g transform="translate(1260 60)"><rect width="520" height="360" fill="#1d2a38" stroke="#000" strokeWidth="10" /><path d="M260 0v360M0 180h520" stroke="#000" strokeWidth="8" /></g>
      <defs><clipPath id="win"><rect x="1260" y="60" width="520" height="360" /></clipPath></defs>
      <g clipPath="url(#win)" opacity=".6"><Rain n={60} /></g>
      <rect y="520" width="1920" height="300" fill="#3a2a1e" />
      <g transform="translate(560 430)">
        <path d="M0 120 L80 0 H560 L640 120 Z" fill="#c9a76a" stroke="#000" strokeWidth="4" />
        <g style={closed ? undefined : { transform: `rotateX(calc(${prog(0.1, 0.3)} * 70deg))`, transformOrigin: '320px 0px', transformBox: 'view-box' }}><path d="M80 0 L120 -60 H520 L560 0 Z" fill="#b8955a" stroke="#000" strokeWidth="4" /></g>
        <rect x="200" y="30" width="240" height="56" rx="6" fill="#f4ecd8" stroke="#000" strokeWidth="3" /><text x="320" y="66" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="24" fill="#2a1f15">CHETHAN P</text>
        {closed && <g style={F(0.55, 0.08)}><rect x="420" y="-10" width="200" height="70" rx="8" fill="none" stroke={C.red} strokeWidth="6" transform="rotate(-10 520 25)" /><text x="520" y="38" textAnchor="middle" fontFamily="var(--sans)" fontWeight="800" fontSize="34" fill={C.red} transform="rotate(-10 520 25)">OPEN</text></g>}
      </g>
      <g transform="translate(300 470)"><rect x="-10" y="0" width="80" height="80" rx="6" fill="#ddd" opacity=".85" /><path d="M70 20 q30 0 30 25 q0 25 -30 25" stroke="#ddd" strokeWidth="8" fill="none" /><path d="M10 -20 q10 -20 0 -40 M40 -20 q10 -20 0 -40" stroke="#888" strokeWidth="4" fill="none" className="steam" /></g>
      <ellipse cx="960" cy="0" rx="600" ry="300" fill="#ffd27a" opacity=".06" />
      <Mono x={120} y={90} size={22} color="#d6453a" spacing=".3em">{closed ? 'CASE FILE · CONCLUSION' : 'CASE FILE · RECEIVED SUNDAY'}</Mono>
    </S>
  );
}

export function Evidence({ s }) {
  const items = [['Exhibit 1', 'School diary', 'AIM: engineer'], ['Exhibit 2', '10 years', 'of video editing'], ['Exhibit 3', '19 repos', 'in 21 months'], ['Exhibit 4', 'Big Four', 'full-time role'], ['Exhibit 5', 'BillDost', 'real shops']];
  const pos = [[300, 200], [760, 140], [1240, 210], [520, 520], [1080, 540]];
  const connect = s.props?.connect;
  return (
    <S bg="#2a1f15">
      <rect width="1920" height="804" fill="#6b4a2e" />
      <rect x="100" y="60" width="1720" height="690" fill="#a87b4f" stroke="#3a2a1e" strokeWidth="14" />
      {Array.from({ length: 60 }, (_, i) => <circle key={i} cx={120 + ((i * 271) % 1680)} cy={80 + ((i * 167) % 650)} r="2" fill="#7a5532" />)}
      {pos.map(([x, y], i) => pos.slice(i + 1).map(([x2, y2], j) => <path key={`${i}-${j}`} d={`M${x + 110} ${y + 20} L${x2 + 110} ${y2 + 20}`} stroke="#d6453a" strokeWidth="4" style={connect ? F(0.1 + (i + j) * 0.05) : F(0.82)} />))}
      {items.map(([k, a, b], i) => { const [x, y] = pos[i]; return (
        <g key={k} style={connect ? undefined : F(at(i, 5, 0.04, 0.7))} transform={`rotate(${(i % 2 ? 3 : -3)} ${x + 110} ${y + 80})`}>
          <rect x={x} y={y} width="220" height="170" fill="#f4ecd8" stroke="#2a1f15" strokeWidth="3" />
          <text x={x + 16} y={y + 36} fontFamily="var(--mono)" fontSize="18" fill="#d6453a">{k}</text>
          <text x={x + 16} y={y + 90} fontFamily="var(--serif)" fontWeight="700" fontSize="34" fill="#2a1f15">{a}</text>
          <text x={x + 16} y={y + 130} fontFamily="var(--sans)" fontSize="20" fill="#5a4636">{b}</text>
          <circle cx={x + 110} cy={y + 20} r="12" fill="#d6453a" stroke="#000" strokeWidth="2" />
        </g>
      ); })}
      {connect && <g style={F(0.72, 0.1)}><rect x="560" y="330" width="800" height="110" rx="10" fill="#1d1712" /><text x="960" y="398" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize="44" fill="#f4ecd8">He leaves evidence on purpose.</text></g>}
    </S>
  );
}

export function Sectors() {
  return (
    <S bg="#000">
      <rect x="160" y="60" width="1600" height="684" rx="30" fill="#04140a" stroke="#1d3b26" strokeWidth="8" />
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i}>
          <rect x={230 + i * 300} y="200" width="260" height="340" rx="8" fill="none" stroke="#1d6b36" strokeWidth="3" />
          <text x={360 + i * 300} y="250" textAnchor="middle" fontFamily="var(--mono)" fontSize="22" fill="#45f07a">SECTOR {i + 1}</text>
          {Array.from({ length: 6 }, (_, k) => <text key={k} x={260 + i * 300 + (k % 3) * 70} y={320 + Math.floor(k / 3) * 60} fontFamily="var(--mono)" fontSize="26" fill="#1d6b36">{'01'[(i + k) % 2]}{'10'[(i * k) % 2]}</text>)}
          <g style={{ opacity: `calc(${prog(0.15 + i * 0.13, 0.2 + i * 0.13)} * (1 - ${prog(0.24 + i * 0.13, 0.28 + i * 0.13)}))` }}><circle cx={360 + i * 300} cy="460" r="50" fill="#45f07a" opacity=".25" /><text x={360 + i * 300} y="482" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="64" fill="#b8ffcf">?</text></g>
        </g>
      ))}
      <Mono x={960} y={640} anchor="middle" size={26} color="#45f07a" spacing=".2em" style={F(0.8)}>one letter per sector · built from real project data</Mono>
    </S>
  );
}

export const SETS2 = { laptop: Laptop, split: Split, city: City, robot: Robot, assist: Assist, future: Future, holo: Holo, library: Library, conveyor: Conveyor, deck: Deck, timeline: Timeline, folk: Folk, editor: Editor, heart: Heart, desk: Desk, evidence: Evidence, sectors: Sectors };
