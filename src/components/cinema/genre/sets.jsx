/**
 * Sets for the genre films. Same drawing kit and the same --p clock as the original film,
 * so a genre "grade" (horror fog, comedy pop, documentary blueprint) can sit on top of any
 * of them. Each set reads only facts passed in the scene, never invents its own.
 */
import { C, L, prog, fadeIn, between, move, Cam, Sky, Skyline, Stars, Rain, Title, Mono, Hero } from '../kit';
import { CHAPTER_SETS } from '../scenes';
import { SETS2 } from './sets2';

const S = ({ children, bg = C.night }) => <svg className="fs" viewBox="0 0 1920 804" aria-hidden="true" style={{ background: bg }}>{children}</svg>;
const step = (i, n, a = 0.08, b = 0.8) => a + ((b - a) * i) / n;

/* ───────── Title card ───────── */
function Card({ s }) {
  const lines = s.props?.lines || [s.heading];
  return (
    <S bg="#050506">
      {s.props?.flash && <text x="960" y="380" textAnchor="middle" fontFamily="var(--serif)" fontSize="320" fill="#d6453a" style={{ opacity: `calc(${prog(0.5, 0.505)} * (1 - ${prog(0.53, 0.535)}))` }}>?</text>}
      {lines.map((l, i) => <Title key={i} y={402 - ((lines.length - 1) * 60) + i * 120 + 20} size={s.props?.size || 78} italic={i === 0} color={C.ivory} style={{ opacity: `calc(${prog(0.05 + i * 0.12, 0.25 + i * 0.12)} * (1 - ${prog(0.9, 1)}))` }}>{l}</Title>)}
    </S>
  );
}

/* ───────── GitHub, 20 February 2024: the first repository ───────── */
function FirstRepo({ s }) {
  const name = s.props?.name || 'Profile'; const desc = s.props?.desc || 'Personal Repsitory';
  return (
    <S bg="#0d1117">
      <Cam from={1.02} to={1.12}>
        <rect x="360" y="120" width="1200" height="560" rx="18" fill="#161b22" stroke="#30363d" strokeWidth="3" />
        <circle cx="430" cy="190" r="26" fill="#30363d" /><Mono x={476} y={198} size={26} color="#e6edf3" spacing="0">chethxnnn / </Mono>
        <text x="700" y="198" fontFamily="var(--sans)" fontWeight="700" fontSize="30" fill="#58a6ff">{name}</text>
        <rect x="400" y="236" width="1120" height="2" fill="#30363d" />
        <text x="420" y="320" fontFamily="var(--sans)" fontSize="34" fill="#e6edf3" style={fadeIn(0.15, 0.3)}>{desc}</text>
        {s.props?.name && /Vitual|Assisstant|Repsitory/.test(s.props.name) && <path d={`M700 214 ${Array.from({ length: Math.round(s.props.name.length * 1.05) }, (_, i) => `q8 ${i % 2 ? 10 : -10} 16 0`).join(' ')}`} fill="none" stroke={C.red} strokeWidth="4" style={fadeIn(0.32, 0.42)} />}
        {!s.props?.name && s.props?.squiggle !== false && <path d={`M420 334 ${Array.from({ length: 18 }, (_, i) => `q8 ${i % 2 ? 10 : -10} 16 0`).join(' ')}`} fill="none" stroke={C.red} strokeWidth="4" style={fadeIn(0.32, 0.42)} />}
        <Mono x={420} y={420} size={22} color="#7d8590" spacing="0.06em" style={fadeIn(0.4, 0.5)}>{s.props?.date || 'Created 20 February 2024'}</Mono>
        <g style={fadeIn(0.55, 0.68)}><rect x="420" y="470" width="300" height="56" rx="10" fill="#21262d" stroke="#30363d" strokeWidth="2" /><text x="570" y="507" textAnchor="middle" fontFamily="var(--sans)" fontWeight="600" fontSize="22" fill="#e6edf3">Delete repository</text>
          <path d="M405 455 L735 541 M735 455 L405 541" stroke={C.red} strokeWidth="8" strokeLinecap="round" style={fadeIn(0.7, 0.78)} /></g>
        <text x="1500" y="640" textAnchor="end" fontFamily="var(--serif)" fontStyle="italic" fontSize="34" fill="#7d8590" style={fadeIn(0.8, 0.9)}>{s.props?.note || 'Still public.'}</text>
      </Cam>
    </S>
  );
}

/* ───────── The crypt: every repository, none deleted ───────── */
const REPOS = ['Profile', 'Vitual-Assisstant', 'Malicious-URL-Detector', 'MateUp', 'Timetable-Generator', 'Portfolio', 'EcoScore', 'ProfileForge', 'FrustoChat', 'billdost-app', 'Apno-Dhun', 'takes'];
function Crypt({ s }) {
  const names = s.props?.names || REPOS;
  return (
    <S bg="#0a0b10">
      <Sky id="cr" top="#0a0b10" bottom="#1b1f2b" />
      <Stars n={40} h={300} />
      <circle cx="1560" cy="150" r="70" fill="#d8dbe6" opacity=".85" />
      <rect x="-50" y="640" width="2020" height="200" fill="#11131a" />
      <Cam from={1} to={1.1} panX={-60}>
        {names.map((n, i) => {
          const x = 120 + (i % 6) * 300 + (Math.floor(i / 6) ? 150 : 0); const y = Math.floor(i / 6) ? 690 : 560; const sc = Math.floor(i / 6) ? 1.08 : 0.86;
          return (
            <g key={n} transform={`translate(${x} ${y}) scale(${sc})`} style={{ opacity: prog(step(i, names.length, 0.04, 0.6), step(i, names.length, 0.04, 0.6) + 0.08) }}>
              <path d="M-90 0 V-150 Q-90 -230 0 -230 Q90 -230 90 -150 V0 Z" fill="#3a3f4c" stroke="#0a0b10" strokeWidth="5" />
              <text y="-150" textAnchor="middle" fontFamily="var(--serif)" fontSize="22" fill="#c9ccd6">RIP</text>
              <text y="-108" textAnchor="middle" fontFamily="var(--mono)" fontSize={n.length > 14 ? 13 : 16} fill="#e6e8ee">{n}</text>
              <text y="-70" textAnchor="middle" fontFamily="var(--mono)" fontSize="14" fill="#8b90a0">still public</text>
            </g>
          );
        })}
      </Cam>
      <g className="fog"><ellipse cx="500" cy="700" rx="700" ry="60" fill="#c9d2e3" opacity=".12" /><ellipse cx="1500" cy="720" rx="800" ry="70" fill="#c9d2e3" opacity=".1" /></g>
      <Title y={110} size={64} italic color="#e6e8ee" style={fadeIn(0.62, 0.75)}>{s.props?.title || '19 repositories. 0 deleted.'}</Title>
    </S>
  );
}

/* ───────── A shop counter at peak hour ───────── */
function Shop({ s }) {
  const n = s.props?.queue ?? 7; const broken = s.props?.broken !== false; const fixedAt = s.props?.fixedAt ?? 0.6;
  return (
    <S bg="#2a2018">
      <Cam from={1} to={1.06}>
        <rect x="0" y="0" width="1920" height="804" fill="#3b2c1f" />
        {Array.from({ length: 6 }, (_, i) => <g key={i}><rect x={80 + i * 300} y="80" width="260" height="260" rx="6" fill="#4a3826" stroke="#2a1f15" strokeWidth="4" />{[0, 1, 2].map((k) => <rect key={k} x={96 + i * 300} y={100 + k * 80} width="228" height="56" rx="4" fill={[C.amber, C.teal, C.clay, C.sky][(i + k) % 4]} opacity=".7" />)}</g>)}
        <text x="960" y="60" textAnchor="middle" fontFamily="var(--sans)" fontWeight="800" fontSize="36" fill={C.amber}>{s.props?.shop || 'PRAKASH GLASS & PLYWOODS'}</text>
        <rect x="0" y="520" width="1920" height="300" fill="#5a4330" />
        <rect x="0" y="510" width="1920" height="22" fill="#7a5c40" />
        {/* the billing screen */}
        <g transform="translate(1180 330)">
          <rect x="0" y="0" width="380" height="250" rx="14" fill="#111" stroke={C.ink} strokeWidth="5" />
          <rect x="14" y="14" width="352" height="200" rx="6" fill={broken ? '#2b0f0f' : '#f5f5f7'} style={{ opacity: broken ? `calc(1 - ${prog(fixedAt, fixedAt + 0.05)})` : 1 }} />
          {broken && <g style={{ opacity: `calc(1 - ${prog(fixedAt, fixedAt + 0.05)})` }}><text x="190" y="110" textAnchor="middle" fontFamily="var(--mono)" fontSize="30" fill="#ff6b5a">ERROR</text><text x="190" y="150" textAnchor="middle" fontFamily="var(--mono)" fontSize="18" fill="#ff9a8a">billing stopped</text></g>}
          <g style={{ opacity: broken ? prog(fixedAt, fixedAt + 0.05) : 1 }}>
            <rect x="14" y="14" width="352" height="200" rx="6" fill="#f5f5f7" />
            <text x="40" y="56" fontFamily="var(--sans)" fontWeight="800" fontSize="22" fill="#1d1d1f">BillDost</text>
            {[0, 1, 2].map((k) => <rect key={k} x="40" y={80 + k * 34} width={220 - k * 40} height="16" rx="8" fill="#d2d2d7" />)}
            <text x="340" y="196" textAnchor="end" fontFamily="var(--sans)" fontWeight="700" fontSize="26" fill="#1b7a4a">₹ 4,250.00</text>
          </g>
          <rect x="160" y="250" width="60" height="40" fill="#222" />
        </g>
        {/* receipt printing */}
        <g transform="translate(1600 420)" style={{ opacity: broken ? prog(fixedAt + 0.05, fixedAt + 0.08) : 1 }}>
          <rect x="0" y="0" width="140" height="80" rx="10" fill="#e9e9ee" stroke={C.ink} strokeWidth="4" />
          <rect x="22" y={`calc(-120px * ${prog(fixedAt + 0.08, fixedAt + 0.25)})`} width="96" height="130" fill="#fff" stroke="#bbb" strokeWidth="2" style={{ transform: `translateY(calc(-120px * ${prog(fixedAt + 0.08, fixedAt + 0.25)}))` }} />
        </g>
        {/* the queue */}
        {Array.from({ length: n }, (_, i) => <g key={i} style={broken ? { transform: `translateX(calc(${prog(fixedAt + 0.1, 1)} * ${-120 - i * 10}px))` } : undefined}><Hero age="adult" outfit={['tee', 'hoodie', 'formal'][i % 3]} tint={[C.sky, C.fig, C.olive, C.amber, C.teal][i % 5]} pose="stand" x={1040 - i * 140} y={790} s={0.55 - i * 0.02} mood={broken ? 'flat' : 'smile'} /></g>)}
        <g transform="translate(1380 790)"><Hero age="adult" outfit="formal" pose="stand" x={0} y={0} s={0.6} mood={broken ? 'wow' : 'grin'} /></g>
      </Cam>
      {s.props?.thumbs && <g style={fadeIn(0.6, 0.7)}><rect x="760" y="120" width="300" height="120" rx="24" fill="#fff" stroke={C.ink} strokeWidth="4" /><text x="910" y="200" textAnchor="middle" fontSize="64">👍</text></g>}
      {s.props?.clock && <g><rect x="60" y="640" width="250" height="110" rx="16" fill="rgba(0,0,0,.6)" /><text x="185" y="718" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="58" fill={C.red}>{s.props.clock}</text></g>}
    </S>
  );
}

/* ───────── The database: a hallway of locked doors, one per shop ───────── */
function Doors({ s }) {
  const shops = s.props?.names || ['Prakash Glass', 'Sharma Kirana', 'Lakshmi Silks', 'Om Hardware', 'Gupta Medical', 'Raj Mobiles'];
  const open = s.props?.open;
  return (
    <S bg="#0e1016">
      <Cam from={1} to={1.18} y={430}>
        <path d="M0 0 L760 300 L1160 300 L1920 0 Z" fill="#20253a" />
        <path d="M0 804 L760 520 L1160 520 L1920 804 Z" fill="#1c2030" />
        <path d="M0 0 L760 300 L760 520 L0 804 Z" fill="#12141d" /><path d="M1920 0 L1160 300 L1160 520 L1920 804 Z" fill="#12141d" />
        <rect x="760" y="300" width="400" height="220" fill="#0a0b10" />
        {shops.map((n, i) => {
          const left = i % 2 === 0; const k = Math.floor(i / 2); const depth = [0, 0.45, 0.72][k];
          const x = left ? 80 + depth * 560 : 1840 - depth * 560; const w = 260 * (1 - depth * 0.7); const h = 440 * (1 - depth * 0.62); const y = 402 - h / 2 + 40;
          return (
            <g key={n}>
              <rect x={left ? x : x - w} y={y} width={w} height={h} fill="#3b4260" stroke="#56608a" strokeWidth="4" />
              <circle cx={left ? x + w * 0.82 : x - w * 0.82} cy={y + h * 0.55} r={9 * (1 - depth * 0.6)} fill={C.amber} />
              <text x={left ? x + w / 2 : x - w / 2} y={y + 40 * (1 - depth * 0.5)} textAnchor="middle" fontFamily="var(--mono)" fontSize={22 * (1 - depth * 0.5)} fill="#dfe4f2">{n}</text>
              {open ? <rect x={left ? x + 6 : x - w + 6} y={y + 6} width={w - 12} height={h - 12} fill="#ffd27a" style={{ opacity: `calc(${prog(0.1 + i * 0.1, 0.18 + i * 0.1)} * .55)` }} />
                : <g style={between(0.3 + i * 0.08, 0.42 + i * 0.08)}><text x={left ? x + w / 2 : x - w / 2} y={y + h / 2} textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize={30 * (1 - depth * 0.5)} fill="#ff5a4a">DENIED</text></g>}
            </g>
          );
        })}
        {/* the shadow trying every handle */}
        <g style={{ transform: `translate(calc(${prog(0.2, 0.9)} * 380px), 0)` }}><path d="M700 640 q30 -200 60 -260 q40 -40 70 0 q30 60 50 260 z" fill="#05060a" stroke="#6b7598" strokeWidth="3" /><circle cx="795" cy="360" r="42" fill="#05060a" stroke="#6b7598" strokeWidth="3" /></g>
      </Cam>
      <g style={fadeIn(0.6, 0.72)}><rect x="460" y="40" width="1000" height="90" rx="14" fill="rgba(0,0,0,.7)" /><text x="960" y="96" textAnchor="middle" fontFamily="var(--mono)" fontSize="28" fill="#9be3d0">{s.props?.caption || 'the lock is in the database, not the code'}</text></g>
    </S>
  );
}

/* ───────── A deploy log at 3 am ───────── */
function Deploy({ s }) {
  const lines = s.props?.lines || ['$ cf deploy mta_archives/app.mtar', 'Uploading application...', 'ERROR  service binding failed', 'ERROR  route not found: approuter', 'ERROR  deploy failed after 6m 12s', '$ # read every file. what breaks without it?', 'mta.yaml ........ fixed', 'xs-app.json ..... fixed', 'Deploy succeeded.'];
  return (
    <S bg="#0b0d10">
      <Cam from={1.02} to={1.1}>
        <rect x="240" y="80" width="1440" height="600" rx="18" fill="#101418" stroke="#2a3038" strokeWidth="3" />
        <rect x="240" y="80" width="1440" height="54" rx="18" fill="#1a1f26" /><circle cx="284" cy="107" r="10" fill={C.red} /><circle cx="316" cy="107" r="10" fill={C.amber} /><circle cx="348" cy="107" r="10" fill={C.teal} />
        <Mono x={960} y={115} anchor="middle" size={20} color="#7d8590" spacing="0.06em">{s.props?.time || '03:00 AM'}</Mono>
        {lines.map((l, i) => <text key={i} x="290" y={200 + i * 52} fontFamily="var(--mono)" fontSize="30" fill={/^ERROR/.test(l) ? '#ff6b5a' : /succeeded|fixed/.test(l) ? '#7cc3a8' : '#d8dee6'} style={{ opacity: prog(step(i, lines.length, 0.05, 0.85), step(i, lines.length, 0.05, 0.85) + 0.03) }}>{l}</text>)}
      </Cam>
    </S>
  );
}

/* ───────── Dawn: the laptop closes, the diary is open ───────── */
function Dawn({ s }) {
  return (
    <S bg="#1a1520">
      <Sky id="dw" top="#2b2340" bottom="#e8a55a" />
      <rect x="0" y="560" width="1920" height="260" fill="#3a2a1e" />
      <g transform="translate(420 250) scale(1.45)">
        <rect x="0" y="0" width="520" height="190" rx="10" fill={C.paper} stroke={C.ink} strokeWidth="5" />
        <path d="M260 0 V190" stroke={C.ink} strokeWidth="4" />
        <text x="40" y="70" fontFamily="var(--mono)" fontSize="22" fill="#8b7760">AIM:</text>
        <text x="40" y="120" fontFamily="var(--serif)" fontStyle="italic" fontSize="34" fill={C.ink}>मैं इंजीनियर बनूँगा</text>
        <text x="300" y="70" fontFamily="var(--mono)" fontSize="22" fill="#8b7760" style={fadeIn(0.55, 0.65)}>{s.props?.now === '' ? '' : 'NOW:'}</text>
        <text x="300" y="120" fontFamily="var(--serif)" fontStyle="italic" fontSize="21" fill={C.clayDeep} style={fadeIn(0.62, 0.8)}>{s.props?.now ?? 'Analyst, KPMG India'}</text>
      </g>
      <g transform="translate(1260 600)">
        <rect x="0" y="-12" width="420" height="18" rx="4" fill="#2b2f3f" />
        <g style={{ transform: `rotateX(calc(${prog(0.1, 0.45)} * 88deg))`, transformOrigin: '210px -10px', transformBox: 'view-box' }}><rect x="10" y="-270" width="400" height="260" rx="10" fill="#22262f" stroke={C.ink} strokeWidth="4" /><rect x="24" y="-256" width="372" height="232" fill="#3b4a66" opacity=".7" /></g>
      </g>
    </S>
  );
}

/* ───────── KPMG, 2026: an enterprise office ───────── */
function Office({ s }) {
  return (
    <S bg="#e9eef5">
      <Cam from={1} to={1.06}>
        <rect x="0" y="0" width="1920" height="804" fill="#dfe6ef" />
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x={i * 250} y="0" width="230" height="520" fill="#cfd9e6" stroke="#b9c6d6" strokeWidth="3" />)}
        <rect x="0" y="520" width="1920" height="300" fill="#9aa7b8" />
        <g transform="translate(560 170)" style={fadeIn(0.05, 0.2)}>
          <rect x="0" y="0" width="800" height="70" rx="8" fill="#00338d" /><text x="400" y="47" textAnchor="middle" fontFamily="var(--sans)" fontWeight="800" fontSize="34" fill="#fff" letterSpacing=".2em">{s.props?.sign || 'KPMG INDIA'}</text>
        </g>
        <g transform="translate(420 300)">
          {[0, 1, 2].map((k) => <g key={k} style={fadeIn(0.15 + k * 0.08, 0.25 + k * 0.08)}><rect x={k * 380} y="0" width="340" height="200" rx="10" fill="#14213d" stroke={C.ink} strokeWidth="4" /><rect x={k * 380 + 16} y="16" width="308" height="168" rx="4" fill={['#f5f7fa', '#eef3fb', '#f7f3ee'][k]} />{[0, 1, 2, 3].map((r) => <rect key={r} x={k * 380 + 32} y={40 + r * 34} width={260 - r * 30} height="14" rx="7" fill={['#00338d', '#1b7a4a', C.clay][k]} opacity={0.25 + r * 0.12} />)}</g>)}
        </g>
        <g style={move(0, 0.5, 0, 0)}><Hero age="adult" outfit="formal" lanyard pose="stand" x={960} y={790} s={0.66} mood="smile" /></g>
      </Cam>
      {s.props?.caption && <g style={fadeIn(0.3, 0.45)}><rect x="410" y="40" width="1100" height="76" rx="14" fill="rgba(20,33,61,.9)" /><text x="960" y="90" textAnchor="middle" fontFamily="var(--sans)" fontWeight="600" fontSize="28" fill="#fff">{s.props.caption}</text></g>}
    </S>
  );
}

/* ───────── The udhaar book becomes BillDost ───────── */
function Ledger({ s }) {
  const rows = [['Ramesh', '1,200'], ['Sunita', '450'], ['Mohan', '2,800'], ['Asha', '300']];
  return (
    <S bg="#3b2c1f">
      <Cam from={1} to={1.05}>
        <g transform="translate(240 120)" style={{ opacity: `calc(1 - ${prog(0.5, 0.62)} * .6)` }}>
          <rect x="0" y="0" width="640" height="560" rx="10" fill="#f1e2bf" stroke={C.ink} strokeWidth="5" />
          <text x="320" y="70" textAnchor="middle" fontFamily="var(--serif)" fontWeight="700" fontSize="48" fill="#8a2d1d">UDHAAR</text>
          {rows.map(([n, v], i) => <g key={n} style={fadeIn(0.05 + i * 0.06, 0.12 + i * 0.06)}><text x="60" y={170 + i * 90} fontFamily="var(--serif)" fontStyle="italic" fontSize="38" fill="#2b2b6b">{n}</text><text x="580" y={170 + i * 90} textAnchor="end" fontFamily="var(--serif)" fontStyle="italic" fontSize="38" fill="#2b2b6b">₹{v}</text><path d={`M50 ${190 + i * 90} H590`} stroke="#c9a76a" strokeWidth="2" /></g>)}
        </g>
        <g transform="translate(1040 90)" style={{ opacity: prog(0.45, 0.6), transform: `translate(1040px, calc(90px + (1 - ${prog(0.45, 0.6)}) * 40px))` }}>
          <rect x="0" y="0" width="640" height="620" rx="34" fill="#f5f5f7" stroke={C.ink} strokeWidth="5" />
          <text x="44" y="78" fontFamily="var(--sans)" fontWeight="800" fontSize="40" fill="#1d1d1f" letterSpacing="-0.02em">BillDost</text>
          <text x="44" y="130" fontFamily="var(--sans)" fontWeight="600" fontSize="24" fill="#6e6e73">Udhaar · outstanding</text>
          {rows.map(([n, v], i) => <g key={n}><rect x="34" y={160 + i * 96} width="572" height="80" rx="18" fill="#fff" /><circle cx="84" cy={200 + i * 96} r="22" fill="#1b7a4a" opacity=".14" /><text x="84" y={208 + i * 96} textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="20" fill="#1b7a4a">{n[0]}</text><text x="126" y={208 + i * 96} fontFamily="var(--sans)" fontWeight="600" fontSize="26" fill="#1d1d1f">{n}</text><text x="580" y={208 + i * 96} textAnchor="end" fontFamily="var(--sans)" fontWeight="700" fontSize="26" fill="#ff3b30">₹{v}.00</text></g>)}
          <g style={fadeIn(0.7, 0.8)}><rect x="34" y="552" width="572" height="48" rx="24" fill="#25d366" /><text x="320" y="584" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="22" fill="#fff">Send reminder on WhatsApp</text></g>
        </g>
      </Cam>
    </S>
  );
}

/* ───────── Apno Dhun: the vinyl player ───────── */
function Vinyl({ s }) {
  const vibes = ['Lok', 'Byaav', 'Trend', 'Bhakti'];
  return (
    <S bg="#12081a">
      <circle cx="960" cy="380" r="420" fill={C.clay} opacity=".18" className="glow-pulse" />
      <g style={{ transform: `rotate(calc(var(--p) * 540deg))`, transformOrigin: '960px 360px', transformBox: 'view-box' }}>
        <circle cx="960" cy="360" r="250" fill="#111" stroke="#2a2a2a" strokeWidth="6" />
        {[200, 160, 120].map((r) => <circle key={r} cx="960" cy="360" r={r} fill="none" stroke="#222" strokeWidth="3" />)}
        <circle cx="960" cy="360" r="80" fill={C.clay} /><circle cx="960" cy="360" r="10" fill="#111" />
        <text x="960" y="352" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize="26" fill="#fff">Apno</text><text x="960" y="382" textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize="26" fill="#fff">Dhun</text>
      </g>
      {Array.from({ length: 24 }, (_, i) => <rect key={i} className={`eqbar e${i % 5}`} x={600 + i * 30} y="660" width="18" height="80" rx="4" fill={C.amber} opacity=".8" style={{ transformOrigin: `${609 + i * 30}px 740px`, transformBox: 'view-box' }} />)}
      {vibes.map((v, i) => <g key={v} style={fadeIn(0.1 + i * 0.08, 0.2 + i * 0.08)}><rect x={300 + i * 360} y="40" width="240" height="64" rx="32" fill={i === Math.min(3, Math.floor((s.props?.vibe ?? 0)))? C.clay : 'rgba(255,255,255,.08)'} stroke="rgba(255,255,255,.25)" strokeWidth="2" /><text x={420 + i * 360} y="82" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="26" fill="#fff">{v}</text></g>)}
    </S>
  );
}

/* ───────── chethanOS: a GitHub profile that boots ───────── */
function Boot({ s }) {
  const lines = ['chethanOS v2.0', 'BIOS check ............ OK', 'Mounting repositories ... 19', 'Loading hand-drawn SVG ... OK', 'JavaScript ............ none', 'ARCHIVE RECOVERY ..... 5 sectors', 'Passphrase ........... _ _ _ _ _'];
  return (
    <S bg="#000">
      <rect x="160" y="60" width="1600" height="684" rx="30" fill="#04140a" stroke="#1d3b26" strokeWidth="8" />
      {lines.map((l, i) => <text key={i} x="240" y={160 + i * 74} fontFamily="var(--mono)" fontSize="38" fill="#45f07a" style={{ opacity: prog(step(i, lines.length, 0.05, 0.75), step(i, lines.length, 0.05, 0.75) + 0.02) }}>{l}</text>)}
      <rect x="240" y={160 + lines.length * 74 - 30} width="22" height="40" fill="#45f07a" className="gblink" />
      <rect x="160" y="60" width="1600" height="684" rx="30" fill="url(#scan)" opacity=".25" />
      <defs><pattern id="scan" width="4" height="6" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#000" /></pattern></defs>
    </S>
  );
}

/* ───────── Documentary diagrams ───────── */
const box = (x, y, w, h, title, sub, accent, style) => (
  <g style={style}>
    <rect x={x} y={y} width={w} height={h} rx="16" fill={accent ? 'rgba(204,120,92,.16)' : 'rgba(255,255,255,.04)'} stroke={accent ? C.clay : '#5d6b85'} strokeWidth="3" />
    <text x={x + w / 2} y={y + (sub ? h / 2 - 6 : h / 2 + 10)} textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="28" fill="#e9eef7">{title}</text>
    {sub && <text x={x + w / 2} y={y + h / 2 + 30} textAnchor="middle" fontFamily="var(--mono)" fontSize="19" fill="#9aa8c0">{sub}</text>}
  </g>
);
const arrow = (x1, y1, x2, y2, style) => <g style={style}><path d={`M${x1} ${y1} L${x2} ${y2}`} stroke="#7d8db0" strokeWidth="3" markerEnd="url(#dg-arrow)" /></g>;
function Grid({ children, title, kicker }) {
  return (
    <S bg="#0f1726">
      <defs>
        <pattern id="bp" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#1c2a44" strokeWidth="1.5" /></pattern>
        <marker id="dg-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#7d8db0" /></marker>
      </defs>
      <rect width="1920" height="804" fill="url(#bp)" />
      {kicker && <Mono x={100} y={80} size={20} color="#e8a55a" spacing="0.24em" opacity={1}>{kicker}</Mono>}
      {title && <text x="100" y="134" fontFamily="var(--serif)" fontSize="50" fill="#f2f5fb">{title}</text>}
      {children}
    </S>
  );
}
const F = (a) => fadeIn(a, a + 0.08);
const DIAGRAMS = {
  arch: (s) => (
    <Grid kicker="CHAPTER 1" title="Stack and layer">
      {box(120, 240, 520, 110, 'React · SAP UI5', 'his hands-on layer', true, F(0.05))}
      {box(120, 420, 520, 110, 'ABAP OData services', 'integrates and debugs against', false, F(0.2))}
      {box(120, 600, 520, 110, 'SAP S/4HANA', 'the system of record', false, F(0.32))}
      {arrow(380, 350, 380, 418, F(0.15))}{arrow(380, 530, 380, 598, F(0.28))}
      {box(800, 240, 460, 110, 'SAP BTP', 'Cloud Foundry · HTML5 repo', false, F(0.42))}
      {box(800, 420, 460, 110, 'SAP AI Core', 'embeddings · models', false, F(0.5))}
      {box(800, 600, 460, 110, 'SAP Build Process', 'Automation bots', false, F(0.58))}
      {box(1420, 240, 400, 470, 'KPMG India', 'Analyst since 5 Oct 2026', true, F(0.7))}
    </Grid>
  ),
  portal: () => (
    <Grid kicker="CHAPTER 2" title="12 apps, one data layer">
      {Array.from({ length: 12 }, (_, i) => box(120 + (i % 6) * 285, 210 + Math.floor(i / 6) * 130, 250, 100, `App ${i + 1}`, null, false, F(0.03 + i * 0.03)))}
      {box(560, 520, 800, 100, 'One authenticated fetch layer', 'written once, reused 12 times', true, F(0.5))}
      {arrow(960, 470, 960, 518, F(0.45))}
      {box(660, 670, 600, 90, 'SAP ABAP OData', null, false, F(0.62))}
      {arrow(960, 620, 960, 668, F(0.58))}
    </Grid>
  ),
  rag: () => (
    <Grid kicker="CHAPTER 3" title="Answers from documents, not memory">
      {box(100, 230, 300, 110, '60+ SAP docs', 'specs and code', false, F(0.04))}
      {arrow(400, 285, 470, 285, F(0.1))}
      {box(470, 230, 260, 110, 'Chunks', null, false, F(0.12))}
      {arrow(730, 285, 800, 285, F(0.18))}
      {box(800, 230, 320, 110, 'Embeddings', 'SAP AI Core', false, F(0.2))}
      {arrow(1120, 285, 1190, 285, F(0.26))}
      {box(1190, 230, 300, 110, 'FAISS index', null, true, F(0.28))}
      {box(100, 520, 300, 110, 'A question', null, false, F(0.4))}
      {arrow(400, 575, 1188, 575, F(0.45))}
      {arrow(1340, 342, 1340, 518, F(0.5))}
      {box(1190, 520, 300, 110, 'Nearest chunks', 'cosine similarity', false, F(0.52))}
      {arrow(1490, 575, 1560, 575, F(0.6))}
      {box(1560, 470, 280, 210, 'Answer', 'only from those chunks', true, F(0.64))}
    </Grid>
  ),
  bots: () => (
    <Grid kicker="CHAPTER 4" title="Two bots, four to five hours back a month">
      {[0, 1].map((k) => <g key={k}>{box(140, 230 + k * 250, 360, 110, `Bot ${k + 1}`, 'SAP Build Process Automation', true, F(0.05 + k * 0.2))}{arrow(500, 285 + k * 250, 600, 285 + k * 250, F(0.1 + k * 0.2))}{box(600, 230 + k * 250, 420, 110, 'Repetitive checks', 'once done by hand', false, F(0.12 + k * 0.2))}{arrow(1020, 285 + k * 250, 1120, 285 + k * 250, F(0.16 + k * 0.2))}{box(1120, 230 + k * 250, 300, 110, 'Verified', null, false, F(0.18 + k * 0.2))}</g>)}
      <text x="1640" y="420" textAnchor="middle" fontFamily="var(--serif)" fontSize="120" fill="#e8a55a" style={F(0.6)}>4–5 h</text>
      <text x="1640" y="480" textAnchor="middle" fontFamily="var(--mono)" fontSize="22" fill="#9aa8c0" style={F(0.65)}>saved every month</text>
    </Grid>
  ),
  suite: () => (
    <Grid kicker="CHAPTER 5" title="Five apps, one design standard">
      {box(120, 220, 600, 480, 'Site Master', '9 sections · 57 fields · 13 statuses', true, F(0.05))}
      {['acquired', 'survey', 'design', 'project', 'deployed'].map((st, i) => <g key={st} style={F(0.15 + i * 0.05)}><circle cx={190 + i * 115} cy="560" r="20" fill={i < 4 ? C.clay : '#2b3a55'} /><text x={190 + i * 115} y="610" textAnchor="middle" fontFamily="var(--mono)" fontSize="16" fill="#9aa8c0">{st}</text></g>)}
      {['Developed Area', 'Tenancy', 'Customer Agreement', 'Builder Agreement'].map((n, i) => box(800, 220 + i * 125, 520, 100, n, 'same shell, same tokens', false, F(0.4 + i * 0.07)))}
      {box(1400, 220, 420, 480, 'SAP BTP', 'HTML5 repo · Work Zone · SAP 72 font · Horizon tokens', false, F(0.72))}
    </Grid>
  ),
  intents: () => (
    <Grid kicker="CHAPTER 6" title="An assistant that cannot invent a number">
      {box(120, 230, 480, 450, '31 intents', 'deterministic, from real data', true, F(0.05))}
      {['sales this month', 'open billing requests', 'invoice status', 'project balance', 'where is this number from?'].map((q, i) => <text key={q} x="160" y={360 + i * 58} fontFamily="var(--mono)" fontSize="22" fill="#c8d2e6" style={F(0.12 + i * 0.05)}>› {q}</text>)}
      {box(700, 230, 520, 210, 'Pricing lifecycle rebuild', 'PO balances · part payments · credit memos · POC revenue', false, F(0.45))}
      <text x="1500" y="420" textAnchor="middle" fontFamily="var(--serif)" fontSize="150" fill="#7cc3a8" style={F(0.55)}>232</text>
      <text x="1500" y="480" textAnchor="middle" fontFamily="var(--mono)" fontSize="22" fill="#9aa8c0" style={F(0.6)}>automated checks, all green</text>
      {box(700, 480, 520, 200, 'Deployed', 'SAP BTP Cloud Foundry · Vercel', false, F(0.68))}
    </Grid>
  ),
  validate: () => (
    <Grid kicker="CHAPTER 7" title="AI output, checked by a human">
      {box(140, 220, 460, 470, 'Invoice PDF', 'the source of truth', false, F(0.05))}
      {box(760, 220, 460, 470, 'Extracted JSON', 'what the AI produced', false, F(0.15))}
      {['supplier', 'invoice no.', 'date', 'tax', 'total'].map((f, i) => <g key={f} style={F(0.3 + i * 0.06)}><text x="190" y={320 + i * 70} fontFamily="var(--mono)" fontSize="22" fill="#c8d2e6">{f}</text><text x="810" y={320 + i * 70} fontFamily="var(--mono)" fontSize="22" fill="#c8d2e6">{f}</text><text x="1150" y={320 + i * 70} fontFamily="var(--sans)" fontWeight="800" fontSize="28" fill={i === 3 ? C.red : '#7cc3a8'}>{i === 3 ? '✕' : '✓'}</text></g>)}
      {box(1380, 220, 420, 210, 'Two rounds', 'field by field', true, F(0.65))}
      {box(1380, 480, 420, 210, '18 use cases', 'checked against S/4HANA MM scope', false, F(0.75))}
    </Grid>
  ),
  tenants: () => (
    <Grid kicker="CHAPTER 8" title="BillDost: the wall is in the database">
      {box(120, 220, 520, 110, 'Next.js 15 · TypeScript', 'tRPC + Zod at runtime', false, F(0.05))}
      {box(120, 380, 520, 110, 'Money in integer paise', 'CGST · SGST · round-off', false, F(0.15))}
      {box(120, 540, 520, 110, 'WhatsApp service', 'Docker, self-hosted', false, F(0.25))}
      <rect x="760" y="220" width="1060" height="430" rx="20" fill="rgba(255,255,255,.03)" stroke="#5d6b85" strokeWidth="3" style={F(0.35)} />
      <text x="1290" y="270" textAnchor="middle" fontFamily="var(--sans)" fontWeight="700" fontSize="28" fill="#e9eef7" style={F(0.35)}>Supabase Postgres · Row Level Security</text>
      {['Shop A', 'Shop B', 'Shop C', 'Shop D'].map((n, i) => box(800 + i * 250, 320, 220, 280, n, 'own rows only', i === 0, F(0.45 + i * 0.06)))}
    </Grid>
  ),
  repos: () => (
    <Grid kicker="CHAPTER 9" title="19 public repositories in 21 months">
      <path d="M140 600 H1780" stroke="#5d6b85" strokeWidth="3" style={F(0.03)} />
      {['Feb 2024', 'Sep 2024', 'Aug 2025', 'Jun 2026', 'Nov 2026'].map((d, i) => <text key={d} x={160 + i * 400} y="650" textAnchor="middle" fontFamily="var(--mono)" fontSize="20" fill="#9aa8c0" style={F(0.05)}>{d}</text>)}
      {[[160, 'Profile'], [440, 'MateUp'], [520, 'Timetable'], [620, 'Portfolio'], [900, 'EcoScore'], [960, 'ProfileForge'], [1000, 'chethanOS'], [1060, 'FrustoChat'], [1350, 'billdost-app'], [1420, 'portfolio_v2'], [1500, 'dsi_telebot'], [1540, 'Apno-Dhun'], [1760, 'takes']].map(([x, n], i) => <g key={n} style={F(0.1 + i * 0.045)}><circle cx={x} cy="600" r="12" fill={C.clay} /><text x={x} y={560 - (i % 3) * 60} textAnchor="middle" fontFamily="var(--mono)" fontSize="19" fill="#e9eef7">{n}</text><path d={`M${x} 588 V${572 - (i % 3) * 60}`} stroke="#3a4a6a" strokeWidth="2" /></g>)}
    </Grid>
  ),
  method: () => (
    <Grid kicker="CHAPTER 10" title="Method">
      {['Write the problem in simple words', 'Analyse the source completely', 'Design the signature moments', 'Build the whole flow', 'Test like a user', 'Deploy properly', 'Support it'].map((t, i) => <g key={t} style={F(0.05 + i * 0.08)}><circle cx="160" cy={220 + i * 76} r="24" fill={C.clay} /><text x="160" y={228 + i * 76} textAnchor="middle" fontFamily="var(--sans)" fontWeight="800" fontSize="22" fill="#fff">{i + 1}</text><text x="210" y={230 + i * 76} fontFamily="var(--sans)" fontWeight="600" fontSize="32" fill="#e9eef7">{t}</text></g>)}
      <text x="1820" y="720" textAnchor="end" fontFamily="var(--serif)" fontStyle="italic" fontSize="40" fill="#e8a55a" style={F(0.7)}>If he cannot explain it, it does not ship.</text>
    </Grid>
  ),
};

/* ───────── Comedy: the strike counter ───────── */
function Strikes({ s }) {
  return (
    <S bg="#ffe9a8">
      <rect width="1920" height="804" fill="#ffe28a" />
      {Array.from({ length: 24 }, (_, i) => <path key={i} d={`M960 402 L${960 + Math.cos(i * 0.26) * 1400} ${402 + Math.sin(i * 0.26) * 1400} L${960 + Math.cos(i * 0.26 + 0.12) * 1400} ${402 + Math.sin(i * 0.26 + 0.12) * 1400} Z`} fill={i % 2 ? '#ffd35c' : '#ffe28a'} />)}
      <g transform="translate(560 160)"><rect x="0" y="0" width="800" height="460" rx="24" fill="#fff" stroke={C.ink} strokeWidth="6" /><rect x="0" y="0" width="800" height="70" rx="24" fill="#ff0033" /><text x="400" y="47" textAnchor="middle" fontFamily="var(--sans)" fontWeight="800" fontSize="32" fill="#fff">YouTube Studio</text>
        {[0, 1, 2].map((k) => <g key={k} style={{ opacity: prog(0.15 + k * 0.2, 0.18 + k * 0.2), transform: `scale(calc(1.6 - ${prog(0.15 + k * 0.2, 0.22 + k * 0.2)} * .6))`, transformOrigin: `${160 + k * 240}px 270px`, transformBox: 'view-box' }}><circle cx={160 + k * 240} cy="270" r="90" fill="#ff0033" stroke={C.ink} strokeWidth="6" /><text x={160 + k * 240} y="300" textAnchor="middle" fontFamily="var(--sans)" fontWeight="900" fontSize="90" fill="#fff">{k + 1}</text></g>)}
        <text x="400" y="420" textAnchor="middle" fontFamily="var(--sans)" fontWeight="800" fontSize="34" fill={C.ink} style={fadeIn(0.75, 0.85)}>Copyright strike. Reason: ¯\_(ツ)_/¯</text>
      </g>
    </S>
  );
}

/* ───────── Look up a chapter's set by its art key, with that chapter's real data ───────── */
function Chapter({ s }) {
  const art = s.props?.art;
  const ch = (s.content?.chapters || []).find((x) => x.art === art) || { title: '', when: '', art, text: '' };
  const Set = CHAPTER_SETS[art];
  return Set ? <Set s={{ ...s, data: ch }} /> : <Card s={s} />;
}

export const GENRE_SETS = {
  card: Card, chapter: Chapter, firstrepo: FirstRepo, crypt: Crypt, shop: Shop, doors: Doors, deploy: Deploy, dawn: Dawn,
  office: Office, ledger: Ledger, vinyl: Vinyl, boot: Boot, strikes: Strikes, ...SETS2,
  ...Object.fromEntries(Object.entries(DIAGRAMS).map(([k, f]) => [`dg-${k}`, ({ s }) => f(s)])),
};
export { Rain, Skyline };
