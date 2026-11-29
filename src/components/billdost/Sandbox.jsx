/**
 * Try BillDost: a working pocket copy of the real product, in its own design, played from
 * both sides at once: the shop counter and the BillDost team portal. Runs entirely in the
 * browser. Nothing is real, nothing is sent, and one button resets it.
 */
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useContent } from '../../lib/content';
import { CATALOG, CHIPS, OTHER_SHOPS, PIPELINE, SHOP, STEPS, ask, computeTotals, derivePaymentStatus, inr, receiptLines, rs } from './engine';
import '../../styles/billdost.css';

/* ───────── Small line icons, in the spirit of the app's own ───────── */
const P = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', pos: 'M4 5h16v10H4zM8 19h8M12 15v4', bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11', box: 'M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10',
  today: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4', pipe: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v5h-4z', shops: 'M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18', issue: 'M12 3l10 18H2zM12 10v5M12 18v.5',
  team: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6', audit: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  check: 'M5 12l5 5 9-10', spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', reset: 'M4 4v6h6M20 20v-6h-6M5 15a7 7 0 0 0 12 3M19 9A7 7 0 0 0 7 6',
};
const Ic = ({ d, s = 18 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[d]} /></svg>;
const Tile = ({ name, s = 36 }) => <span className="bd-tile" style={{ width: s, height: s, fontSize: s * 0.45 }} aria-hidden="true">{name[0]}</span>;
const Wordmark = ({ admin }) => <span className="bd-word">BillDost{admin && <i>ADMIN</i>}</span>;

/* ───────── State ───────── */
const now = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const fresh = () => ({
  step: 0, role: 'member', req: null, stage: -1, link: null, audit: [], activated: false,
  stock: CATALOG.map((p) => ({ ...p })), cart: [], customer: '', pay: 'cash', bills: [], udhaar: [{ name: 'Suresh Carpenter', amount: 1850 }], last: null, wall: null,
  shopView: 'request', teamView: 'today', pulse: 0, badge: { shop: false, team: false }, lastSide: 'shop',
});
const log = (st, who, what, ok = true) => [{ t: now(), who, what, ok }, ...st.audit];
const touch = (st, side) => ({ pulse: st.pulse + 1, badge: { ...st.badge, [side]: true }, lastSide: side });

function reducer(st, a) {
  switch (a.type) {
    case 'reset': return fresh();
    case 'view': return { ...st, [a.side === 'shop' ? 'shopView' : 'teamView']: a.view };
    case 'seen': return { ...st, badge: { ...st.badge, [a.side]: false } };
    case 'request': return { ...st, req: a.req, stage: 0, step: Math.max(st.step, 1), teamView: 'pipeline', shopView: 'waiting', audit: log(st, 'System', `New request: ${a.req.name}`), ...touch(st, 'team') };
    case 'move': {
      if (st.stage < 0 || st.stage >= 3) return st;
      const stage = st.stage + 1;
      return { ...st, stage, step: stage >= 3 ? Math.max(st.step, 2) : st.step, audit: log(st, st.role === 'founder' ? 'Chethan (Founder)' : 'You (Team)', `Moved ${st.req.name} to ${PIPELINE[stage]}`) };
    }
    case 'role': return { ...st, role: a.role };
    case 'activate': {
      if (st.stage < 3 || st.link) return st;
      if (st.role !== 'founder') return { ...st, audit: log(st, 'You (Team)', 'Tried to create an activation link: refused, founder only', false), denied: Date.now() };
      return { ...st, link: `bd-${Math.random().toString(36).slice(2, 8)}`, step: Math.max(st.step, 3), shopView: 'activate', audit: log(st, 'Chethan (Founder)', `Created a one-time activation link for ${st.req.name}`), ...touch(st, 'shop') };
    }
    case 'password': return { ...st, activated: true, stage: 4, step: Math.max(st.step, 4), shopView: 'pos', audit: log(st, 'System', `${st.req.name} is live. Link used and expired.`), ...touch(st, 'team') };
    case 'add': {
      const p = st.stock.find((x) => x.id === a.id); const inCart = st.cart.find((c) => c.id === a.id);
      if (!p || (inCart?.qty || 0) >= p.stock) return st;
      return { ...st, cart: inCart ? st.cart.map((c) => (c.id === a.id ? { ...c, qty: c.qty + 1 } : c)) : [...st.cart, { id: a.id, qty: 1 }] };
    }
    case 'qty': return { ...st, cart: st.cart.map((c) => (c.id === a.id ? { ...c, qty: c.qty + a.d } : c)).filter((c) => c.qty > 0) };
    case 'customer': return { ...st, customer: a.v };
    case 'pay': return { ...st, pay: a.v };
    case 'bill': {
      const { totals } = a; const total = totals.total;
      const paid = st.pay === 'udhaar' ? 0 : st.pay === 'half' ? Math.round(total / 2) : total;
      const customer = st.customer.trim() || (st.pay === 'cash' || st.pay === 'upi' ? 'Walk-in' : 'Ramesh Interiors');
      const number = `PGP/26-27/${String(st.bills.length + 1).padStart(4, '0')}`;
      const bill = { number, customer, totals, total, paid, status: derivePaymentStatus(paid, total), mode: st.pay, date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), time: now() };
      const stock = st.stock.map((p) => { const c = st.cart.find((x) => x.id === p.id); return c ? { ...p, stock: p.stock - c.qty } : p; });
      const due = total - paid;
      const udhaar = due > 0.005 ? (st.udhaar.some((u) => u.name === customer) ? st.udhaar.map((u) => (u.name === customer ? { ...u, amount: u.amount + due } : u)) : [...st.udhaar, { name: customer, amount: due }]) : st.udhaar;
      return { ...st, bills: [bill, ...st.bills], last: bill, stock, udhaar, cart: [], customer: '', pay: 'cash', step: Math.max(st.step, 5), shopView: 'receipt', audit: log(st, st.req?.name || SHOP.name, `First bill ${number}, ${inr(total)}`), ...touch(st, 'team') };
    }
    case 'collect': return { ...st, udhaar: st.udhaar.map((u) => (u.name === a.name ? { ...u, amount: 0 } : u)), audit: log(st, st.req?.name || SHOP.name, `Collected ${inr(a.amount)} udhaar from ${a.name}`) };
    case 'next': return { ...st, step: Math.max(st.step, a.to), shopView: a.to === 6 ? 'wall' : st.shopView };
    case 'wall': return { ...st, wall: a.which, step: Math.max(st.step, 7), teamView: 'today', audit: log(st, 'Database', `Blocked ${st.req?.name || SHOP.name} from reading another shop's invoices (RLS)`), ...touch(st, 'team') };
    default: return st;
  }
}

/* ───────── Shop side screens ───────── */
function RequestForm({ dispatch }) {
  const [f, setF] = useState({ name: SHOP.name, owner: SHOP.owner, phone: SHOP.phone, city: SHOP.city, category: SHOP.category });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ok = f.name.trim().length > 2 && f.owner.trim();
  return (
    <div className="bd-auth">
      <div className="bd-auth-card">
        <Wordmark />
        <h3>Apni dukaan BillDost par laaiye</h3>
        <p className="bd-muted">Request bhejiye. Team aapko call karke sab set kar degi.</p>
        <label>Dukaan ka naam<input value={f.name} onChange={set('name')} /></label>
        <div className="bd-two"><label>Owner<input value={f.owner} onChange={set('owner')} /></label><label>Phone<input value={f.phone} onChange={set('phone')} /></label></div>
        <div className="bd-two"><label>City<input value={f.city} onChange={set('city')} /></label>
          <label>Category<select value={f.category} onChange={set('category')}>{['Hardware', 'Kirana', 'Garments', 'Pharmacy', 'Electronics'].map((c) => <option key={c}>{c}</option>)}</select></label></div>
        <button type="button" className="bd-btn" disabled={!ok} onClick={() => dispatch({ type: 'request', req: { ...f, name: f.name.trim() } })}>Request bhejo</button>
        <p className="bd-fine">Sandbox: phone number is not used and nothing is sent.</p>
      </div>
    </div>
  );
}

function Waiting({ st }) {
  return (
    <div className="bd-auth"><div className="bd-auth-card bd-center">
      <Tile name={st.req?.name || 'S'} s={56} />
      <h3>Request mil gayi</h3>
      <p className="bd-muted">{st.stage >= 3 ? 'Setup ho gaya. Founder ka activation link aane wala hai.' : `Team aapko jaldi call karegi. Abhi: ${PIPELINE[Math.max(0, st.stage)]}`}</p>
      <div className="bd-steps">{PIPELINE.slice(0, 4).map((p, i) => <span key={p} className={i <= st.stage ? 'on' : ''}>{p}</span>)}</div>
    </div></div>
  );
}

function Activate({ st, dispatch }) {
  const [pw, setPw] = useState(''); const ok = pw.length >= 8;
  return (
    <div className="bd-auth"><div className="bd-auth-card">
      <Wordmark />
      <div className="bd-linkbar"><Ic d="lock" s={14} />billdost.in/activate/{st.link}</div>
      <h3>Namaste {st.req?.owner || 'ji'}, password set kijiye</h3>
      <p className="bd-muted">Yeh link sirf ek baar chalega.</p>
      <label>Naya password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Kam se kam 8 characters" autoComplete="new-password" /></label>
      <button type="button" className="bd-btn" disabled={!ok} onClick={() => dispatch({ type: 'password' })}>Dukaan kholo</button>
      <p className="bd-fine">Sandbox: the password is not stored anywhere.</p>
    </div></div>
  );
}

function Pos({ st, dispatch }) {
  const lines = st.cart.map((c) => { const p = st.stock.find((x) => x.id === c.id); return { ...p, qty: c.qty }; });
  const totals = useMemo(() => computeTotals({ items: lines.map((l) => ({ name: l.name, hsn_code: l.hsn, quantity: l.qty, unit_price: l.price, tax_rate: l.rate })) }), [st.cart]); // eslint-disable-line react-hooks/exhaustive-deps
  const pays = [['cash', 'Cash Paid'], ['upi', 'UPI Paid'], ['half', 'Aadha Paid'], ['udhaar', 'Udhaar']];
  return (
    <div className="bd-pos">
      <div className="bd-h"><h2>POS Counter</h2><span className="bd-chip">Peak hour</span></div>
      <div className="bd-grid">
        {st.stock.map((p) => {
          const n = st.cart.find((c) => c.id === p.id)?.qty || 0;
          return (
            <button key={p.id} type="button" className={`bd-item ${n ? 'in' : ''}`} onClick={() => dispatch({ type: 'add', id: p.id })} disabled={p.stock <= n}>
              <b>{p.name}</b><span>{inr(p.price)} / {p.unit}</span>
              <em className={p.stock - n <= p.alert ? 'low' : ''}>{p.stock - n} left</em>
              {n > 0 && <i>{n}</i>}
            </button>
          );
        })}
      </div>
      <div className="bd-billpane">
        <input className="bd-in" value={st.customer} onChange={(e) => dispatch({ type: 'customer', v: e.target.value })} placeholder="Customer naam (Walk-in)" aria-label="Customer naam" />
        <div className="bd-lines">
          {!lines.length ? <p className="bd-muted bd-empty">Item tap karo, bill yahan banta jayega.</p> : lines.map((l) => (
            <div key={l.id} className="bd-line">
              <span><b>{l.name}</b><em>{inr(l.price)} each · GST {l.rate}%</em></span>
              <button type="button" aria-label={`${l.name} quantity kam karo`} onClick={() => dispatch({ type: 'qty', id: l.id, d: -1 })}><Ic d="minus" s={14} /></button>
              <strong>{l.qty}</strong>
              <button type="button" aria-label={`${l.name} quantity badhao`} onClick={() => dispatch({ type: 'add', id: l.id })}><Ic d="plus" s={14} /></button>
              <span className="bd-amt">{inr(l.price * l.qty)}</span>
            </div>
          ))}
        </div>
        <div className="bd-sum">
          <div><span>Taxable</span><span>{inr(totals.taxable_amt)}</span></div>
          <div><span>CGST</span><span>{inr(totals.cgst_amt)}</span></div>
          <div><span>SGST</span><span>{inr(totals.sgst_amt)}</span></div>
          {totals.round_off_amt !== 0 && <div><span>Round off</span><span>{totals.round_off_amt > 0 ? '+' : '-'}{inr(Math.abs(totals.round_off_amt))}</span></div>}
          <div className="bd-total"><span>Total</span><span>{inr(totals.total)}</span></div>
        </div>
        <div className="bd-pays" role="radiogroup" aria-label="Payment">{pays.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={st.pay === k} className={st.pay === k ? 'on' : ''} onClick={() => dispatch({ type: 'pay', v: k })}>{l}</button>)}</div>
        <button type="button" className="bd-btn bd-big" disabled={!lines.length} onClick={() => dispatch({ type: 'bill', totals })}>Bill Banao · {inr(totals.total)}</button>
      </div>
    </div>
  );
}

/** A demo QR: real finder squares, random modules. It encodes nothing and pays no one. */
function DemoQR({ seed = 'x', size = 96 }) {
  const n = 21; let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000) / 1000; };
  const finder = (x, y) => (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
  const cells = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!finder(x, y) && rnd() > 0.52) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
  const F = ({ x, y }) => <g><rect x={x} y={y} width="7" height="7" /><rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" /><rect x={x + 2} y={y + 2} width="3" height="3" /></g>;
  return <svg width={size} height={size} viewBox="-1 -1 23 23" fill="#000" aria-label="Demo QR, not payable"><rect x="-1" y="-1" width="23" height="23" fill="#fff" />{cells}<F x={0} y={0} /><F x={14} y={0} /><F x={0} y={14} /></svg>;
}

function Receipt({ st, dispatch }) {
  const b = st.last; const [mm, setMm] = useState(58);
  if (!b) return null;
  const shop = { ...SHOP, name: st.req?.name || SHOP.name, city: st.req?.city || SHOP.city };
  const lines = receiptLines(shop, b, mm);
  return (
    <div className="bd-receipt-view">
      <div className="bd-h"><h2>Bill {b.number} ready hai!</h2>
        <div className="bd-seg">{[58, 80].map((w) => <button key={w} type="button" className={mm === w ? 'on' : ''} onClick={() => setMm(w)}>{w} mm</button>)}</div></div>
      <div className="bd-rv">
        <div className="bd-paper-wrap">
          <motion.pre key={mm} className={`bd-paper w${mm}`} initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} transition={{ duration: 1.6, ease: 'linear' }}>
            {lines.join('\n')}
            {'\n'}<span className="bd-qr"><DemoQR seed={b.number} size={mm === 58 ? 88 : 104} /><small>Scan to pay (demo, not payable)</small></span>
          </motion.pre>
        </div>
        <div className="bd-phone" aria-label="Customer's phone, a demo">
          <div className="bd-wa-top"><Tile name={shop.name} s={28} /><span><b>{shop.name}</b><em>Business account · demo</em></span></div>
          <div className="bd-wa-body">
            <motion.div className="bd-wa-msg" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.7 }}>
              <div className="bd-pdf"><span>PDF</span><b>{b.number}.pdf</b><em>1 page · A4</em></div>
              <p>Namaste {b.customer === 'Walk-in' ? 'ji' : b.customer.split(' ')[0]}, aapka bill {inr(b.total)} ka hai. {b.paid < b.total - 0.005 ? `${inr(b.total - b.paid)} udhaar mein likha gaya.` : 'Payment mil gaya, dhanyavaad!'}</p>
              <time>{b.time} ✓✓</time>
            </motion.div>
          </div>
          <div className="bd-wa-note">Demo phone. No real message was sent.</div>
        </div>
      </div>
      <div className="bd-row">
        <button type="button" className="bd-btn ghost" onClick={() => dispatch({ type: 'view', side: 'shop', view: 'pos' })}>Naya Bill (Next Customer)</button>
        {st.step <= 5 && <button type="button" className="bd-btn" onClick={() => dispatch({ type: 'next', to: 6 })}>Next: the wall between shops</button>}
      </div>
    </div>
  );
}

function Wall({ st, dispatch }) {
  const me = (st.req?.name || SHOP.name).toLowerCase().replace(/[^a-z]+/g, '-').replace(/-+$/, '');
  return (
    <div className="bd-wall">
      <div className="bd-h"><h2>Another shop's bills?</h2></div>
      <p className="bd-muted">Sharma Kirana in Jaipur also uses BillDost. Their bills live in the same database as yours. Try to read them.</p>
      <div className="bd-row">
        <button type="button" className="bd-btn" onClick={() => dispatch({ type: 'wall', which: 'app' })}>Open Sharma Kirana's bills</button>
        <button type="button" className="bd-btn ghost" onClick={() => dispatch({ type: 'wall', which: 'raw' })}>Pretend the app has a bug</button>
      </div>
      <AnimatePresence mode="wait">
        {st.wall && (
          <motion.div key={st.wall} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bd-sql">
            <pre>{`-- signed in as ${me}\nselect * from invoices\nwhere shop_id = 'sharma-kirana'${st.wall === 'raw' ? ';  -- the app forgot its own check' : ';'}`}</pre>
            <div className="bd-res"><b>0 rows</b><span>Row Level Security, policy on invoices: a row is visible only when shop_id = your shop.</span></div>
            <p>{st.wall === 'raw' ? 'Even with the app’s own check removed, Postgres still says no. ' : ''}The lock is in the database, not in the app, so a bug in the code cannot open another shop's door.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Dashboard({ st, dispatch }) {
  const total = st.bills.reduce((a, b) => a + b.total, 0); const paid = st.bills.reduce((a, b) => a + b.paid, 0);
  const due = st.udhaar.reduce((a, u) => a + u.amount, 0); const low = st.stock.filter((p) => p.stock <= p.alert);
  return (
    <div className="bd-dash">
      <div className="bd-h"><h2>Namaste {st.req?.owner || SHOP.owner}</h2></div>
      <div className="bd-kpis">
        <div><span>Aaj ki sales</span><b>{inr(total)}</b><em>{st.bills.length} bill</em></div>
        <div><span>Payment aaya</span><b>{inr(paid)}</b></div>
        <div className={due ? 'warn' : ''}><span>Udhaar baki</span><b>{inr(due)}</b></div>
        <div className={low.length ? 'warn' : ''}><span>Low stock</span><b>{low.length}</b><em>items</em></div>
      </div>
      <button type="button" className="bd-btn" onClick={() => dispatch({ type: 'view', side: 'shop', view: 'pos' })}>POS kholo</button>
      <Assistant st={st} />
    </div>
  );
}

function Invoices({ st }) {
  return (
    <div><div className="bd-h"><h2>Invoices</h2></div>
      {!st.bills.length ? <p className="bd-muted bd-empty">Abhi koi bill nahi.</p> : <div className="bd-list">{st.bills.map((b) => <div key={b.number} className="bd-li"><span><b>{b.number}</b><em>{b.customer} · {b.time}</em></span><span className={`bd-pill ${b.status}`}>{b.status === 'paid' ? 'Paid' : b.status === 'partial' ? 'Partial' : 'Unpaid'}</span><strong>{inr(b.total)}</strong></div>)}</div>}
    </div>
  );
}
function Udhaar({ st, dispatch }) {
  const list = st.udhaar.filter((u) => u.amount > 0.005);
  return (
    <div><div className="bd-h"><h2>Udhaar</h2><span className="bd-chip">{inr(list.reduce((a, u) => a + u.amount, 0))}</span></div>
      {!list.length ? <p className="bd-muted bd-empty">Kisi ka udhaar baki nahi.</p> : <div className="bd-list">{list.map((u) => <div key={u.name} className="bd-li"><Tile name={u.name} s={30} /><span><b>{u.name}</b><em>Reminder WhatsApp par jaayega (demo)</em></span><strong className="red">{inr(u.amount)}</strong><button type="button" className="bd-btn sm" onClick={() => dispatch({ type: 'collect', name: u.name, amount: u.amount })}>Mil gaya</button></div>)}</div>}
    </div>
  );
}
function Stock({ st }) {
  return (
    <div><div className="bd-h"><h2>Stock</h2><span className="bd-chip">Billing se apne aap kam hota hai</span></div>
      <div className="bd-list">{st.stock.map((p) => <div key={p.id} className="bd-li"><span><b>{p.name}</b><em>HSN {p.hsn} · GST {p.rate}%</em></span><strong className={p.stock <= p.alert ? 'red' : ''}>{p.stock} {p.unit}</strong></div>)}</div>
    </div>
  );
}

function Assistant({ st }) {
  const [q, setQ] = useState(''); const [a, setA] = useState(null);
  const go = (text) => { setQ(text); setA(ask(text, st)); };
  return (
    <div className="bd-ai">
      <div className="bd-ai-h"><Ic d="spark" s={16} /><b>BillDost Assistant</b><em>Fixed answers from your own data</em></div>
      <div className="bd-chips">{CHIPS.map((c) => <button key={c} type="button" onClick={() => go(c)}>{c}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) go(q); }}><input className="bd-in" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Poochiye, jaise: aaj ki sale?" aria-label="Ask the assistant" /></form>
      {a && <div className="bd-ai-a"><b>{a.headline}</b>{a.lines.map((l) => <p key={l}>{l}</p>)}<em>{a.note}</em></div>}
    </div>
  );
}

const SHOP_NAV = [['dashboard', 'Dashboard', 'home'], ['pos', 'POS', 'pos'], ['invoices', 'Invoices', 'bill'], ['udhaar', 'Udhaar', 'book'], ['stock', 'Stock', 'box']];
function ShopApp({ st, dispatch }) {
  const v = st.shopView; const inApp = st.activated;
  const main = useRef(null);
  useEffect(() => { main.current?.scrollTo({ top: 0 }); }, [v]);
  const screen = { request: <RequestForm dispatch={dispatch} />, waiting: <Waiting st={st} />, activate: <Activate st={st} dispatch={dispatch} />, pos: <Pos st={st} dispatch={dispatch} />, receipt: <Receipt st={st} dispatch={dispatch} />, wall: <Wall st={st} dispatch={dispatch} />, dashboard: <Dashboard st={st} dispatch={dispatch} />, invoices: <Invoices st={st} />, udhaar: <Udhaar st={st} dispatch={dispatch} />, stock: <Stock st={st} /> }[v];
  return (
    <div className={`bd-app ${inApp ? 'in' : ''}`}>
      {inApp && (
        <nav className="bd-side" aria-label="Shop app">
          <div className="bd-side-shop"><Tile name={st.req?.name || SHOP.name} /><span><b>{st.req?.name || SHOP.name}</b><em>{st.req?.category || SHOP.category}</em></span></div>
          {SHOP_NAV.map(([k, l, ic]) => <button key={k} type="button" className={v === k || (k === 'pos' && v === 'receipt') ? 'on' : ''} onClick={() => dispatch({ type: 'view', side: 'shop', view: k })}><Ic d={ic} />{l}</button>)}
        </nav>
      )}
      <div className="bd-main" ref={main}>{screen}</div>
    </div>
  );
}

/* ───────── Team side ───────── */
function Today({ st }) {
  const live = OTHER_SHOPS.filter((s) => s.stage === 'Live').length + (st.stage === 4 ? 1 : 0);
  const sale = st.bills.reduce((a, b) => a + b.total, 0); const first = st.bills[st.bills.length - 1];
  return (
    <div className="bd-canvas">
      <h2>Today</h2>
      <div className="bd-kpis">
        <div><span>Shops live</span><b>{live}</b></div>
        <div><span>Requests open</span><b>{st.stage >= 0 && st.stage < 4 ? 1 : 0}</b></div>
        <div><span>Sales today, all shops</span><b>{rs(sale)}</b><em>sandbox shop only</em></div>
        <div><span>Open issues</span><b>0</b></div>
      </div>
      {first ? (
        <motion.div className="bd-card bd-first" initial={{ scale: 0.97, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Tile name={st.req?.name || SHOP.name} /><span><b>{st.req?.name || SHOP.name} made its first sale</b><em>{first.number} · {inr(first.total)} · {first.time}</em></span>
        </motion.div>
      ) : <div className="bd-card bd-muted">{st.stage < 0 ? 'Quiet so far. A new request will show up in Pipeline.' : st.stage < 4 ? `${st.req.name} is in ${PIPELINE[st.stage]}.` : `${st.req.name} is live. Waiting for its first bill.`}</div>}
      {st.wall && <div className="bd-card"><Ic d="lock" s={16} /><span><b>The database blocked a cross-shop read</b><em>No one had to notice. The rule did its job.</em></span></div>}
      {st.step >= 7 && <div className="bd-card bd-done"><b>That is the whole loop.</b><span>Request, call, setup, founder-only activation, first bill, WhatsApp delivery, and the wall between shops. The real one runs at billdost.in.</span></div>}
    </div>
  );
}

function Pipeline({ st, dispatch }) {
  const [shake, setShake] = useState(0);
  useEffect(() => { if (st.denied) setShake(st.denied); }, [st.denied]);
  const board = useRef(null);
  useEffect(() => { const b = board.current; const m = b?.querySelector('.bd-mine'); if (b && m) b.scrollTo({ left: Math.max(0, m.parentElement.offsetLeft - 8), behavior: 'smooth' }); }, [st.stage]);
  const cols = PIPELINE.map((p, i) => ({ p, cards: [...OTHER_SHOPS.filter((s) => s.stage === p).map((s) => ({ ...s, other: true })), ...(st.stage === i ? [{ name: st.req.name, city: st.req.city, me: true }] : [])] }));
  return (
    <div className="bd-canvas">
      <div className="bd-h"><h2>Pipeline</h2>
        <div className="bd-seg" role="radiogroup" aria-label="Signed in as">{[['member', 'Team member'], ['founder', 'Founder']].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={st.role === k} className={st.role === k ? 'on' : ''} onClick={() => dispatch({ type: 'role', role: k })}>{l}</button>)}</div>
      </div>
      <div className="bd-board" ref={board}>
        {cols.map(({ p, cards }) => (
          <div key={p} className="bd-col"><div className="bd-col-h">{p}<span>{cards.length}</span></div>
            {cards.map((c) => (
              <div key={c.name} className={`bd-card bd-k ${c.me ? 'bd-mine' : ''}`}>
                <Tile name={c.name} s={28} /><span><b>{c.name}</b><em>{c.city}</em></span>
                {c.me && st.stage < 3 && <button type="button" className="bd-btn sm" onClick={() => dispatch({ type: 'move' })}>Move to {PIPELINE[st.stage + 1]}</button>}
                {c.me && st.stage === 3 && !st.link && <motion.button key={shake} animate={shake ? { x: [0, -6, 6, -4, 4, 0] } : {}} type="button" className="bd-btn sm" onClick={() => dispatch({ type: 'activate' })}>Create activation link</motion.button>}
                {c.me && st.link && st.stage < 4 && <em className="bd-ok"><Ic d="check" s={12} />Link sent, waiting</em>}
              </div>
            ))}
          </div>
        ))}
      </div>
      <AnimatePresence>{st.denied && st.role === 'member' && st.stage === 3 && !st.link && <motion.div className="bd-deny" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><Ic d="lock" s={16} /><span><b>Only the founder can activate a shop.</b> Team members can call, set up and review. Switch to Founder above. Both attempts land in the audit log.</span></motion.div>}</AnimatePresence>
    </div>
  );
}
function Shops({ st }) {
  const all = [...OTHER_SHOPS, ...(st.req ? [{ name: st.req.name, city: st.req.city, stage: PIPELINE[st.stage] }] : [])];
  return <div className="bd-canvas"><h2>Shops</h2><div className="bd-list">{all.map((s) => <div key={s.name} className="bd-li"><Tile name={s.name} s={30} /><span><b>{s.name}</b><em>{s.city}</em></span><span className={`bd-pill ${s.stage === 'Live' ? 'paid' : 'partial'}`}>{s.stage}</span></div>)}</div></div>;
}
function Audit({ st }) {
  return <div className="bd-canvas"><h2>Audit log</h2>{!st.audit.length ? <p className="bd-muted">Nothing yet. Every action on either side writes itself here.</p> : <div className="bd-list">{st.audit.map((e, i) => <div key={i} className={`bd-li ${e.ok ? '' : 'bad'}`}><time>{e.t}</time><span><b>{e.who}</b><em>{e.what}</em></span></div>)}</div>}</div>;
}
const TEAM_NAV = [['today', 'Today', 'today'], ['pipeline', 'Pipeline', 'pipe'], ['shops', 'Shops', 'shops'], ['issues', 'Issues', 'issue'], ['team', 'Team', 'team'], ['audit', 'Audit log', 'audit']];
function Portal({ st, dispatch }) {
  const v = st.teamView;
  const main = useRef(null);
  useEffect(() => { main.current?.scrollTo({ top: 0 }); }, [v]);
  const screen = { today: <Today st={st} />, pipeline: <Pipeline st={st} dispatch={dispatch} />, shops: <Shops st={st} />, audit: <Audit st={st} />,
    issues: <div className="bd-canvas"><h2>Issues</h2><p className="bd-muted">No open issues. Shops report problems from inside the app, and they land here.</p></div>,
    team: <div className="bd-canvas"><h2>Team</h2><div className="bd-list"><div className="bd-li"><Tile name="Chethan" s={30} /><span><b>Chethan</b><em>Founder · can activate shops</em></span></div><div className="bd-li"><Tile name="You" s={30} /><span><b>You</b><em>Team member · call, setup, review</em></span></div></div></div> }[v];
  return (
    <div className="bd-portal">
      <header className="bd-ph"><Wordmark admin /><span className="bd-who">{st.role === 'founder' ? 'Chethan · Founder' : 'You · Team'}</span></header>
      <div className="bd-pmain" ref={main}>{screen}</div>
      <nav className="bd-dock" aria-label="Team portal">{TEAM_NAV.map(([k, l, ic]) => <button key={k} type="button" className={v === k ? 'on' : ''} onClick={() => dispatch({ type: 'view', side: 'team', view: k })} aria-label={l}><Ic d={ic} /><span>{l}</span>{k === 'audit' && st.audit.length > 0 && <i>{st.audit.length}</i>}</button>)}</nav>
    </div>
  );
}

/* ───────── Doing a step for the visitor ───────── */
function autoStep(st, dispatch) {
  const d = (a) => dispatch(a);
  switch (st.step) {
    case 0: return d({ type: 'request', req: { name: SHOP.name, owner: SHOP.owner, phone: SHOP.phone, city: SHOP.city, category: SHOP.category } });
    case 1: for (let i = st.stage; i < 3; i++) d({ type: 'move' }); return d({ type: 'view', side: 'team', view: 'pipeline' });
    case 2: d({ type: 'role', role: 'founder' }); return d({ type: 'activate' });
    case 3: return d({ type: 'password' });
    case 4: {
      ['ply18', 'hinge', 'hinge', 'fevicol'].forEach((id) => d({ type: 'add', id })); d({ type: 'customer', v: 'Ramesh Interiors' }); d({ type: 'pay', v: 'half' });
      const items = [{ p: 'ply18', q: 1 }, { p: 'hinge', q: 2 }, { p: 'fevicol', q: 1 }].map(({ p, q }) => { const x = st.stock.find((s) => s.id === p); return { name: x.name, hsn_code: x.hsn, quantity: q, unit_price: x.price, tax_rate: x.rate }; });
      return setTimeout(() => d({ type: 'bill', totals: computeTotals({ items }) }), 500);
    }
    case 5: return d({ type: 'next', to: 6 });
    case 6: return d({ type: 'wall', which: 'app' });
    default: return null;
  }
}

export default function Sandbox() {
  const { content } = useContent();
  const [st, dispatch] = useReducer(reducer, null, fresh);
  const [tab, setTab] = useState('shop');
  const [flash, setFlash] = useState(false);
  const first = useRef(true);
  useEffect(() => { document.title = 'Try BillDost · sandbox'; }, []);
  useEffect(() => { if (first.current) { first.current = false; return undefined; } setFlash(true); const t = setTimeout(() => setFlash(false), 900); return () => clearTimeout(t); }, [st.pulse]);
  // On phones, follow the story to the side that matters, and badge the other.
  useEffect(() => { const side = STEPS[Math.min(st.step, 7)].side; setTab(side); }, [st.step]);
  useEffect(() => { if (st.badge[tab]) dispatch({ type: 'seen', side: tab }); }, [tab, st.badge]);
  const step = STEPS[Math.min(st.step, STEPS.length - 1)];
  const project = (content.projects || []).find((p) => /billdost/i.test(p.id || p.title));
  return (
    <div className="bd-page">
      <div className="bd-ribbon" role="note">Sandbox. Nothing here is real: no shop data, no messages, no network calls. It runs in your browser.</div>
      <header className="bd-top">
        <Link to="/" className="bd-back">← {content.settings?.appName || 'Takes'}</Link>
        <div className="bd-title"><Wordmark /><span>Try it, from both sides</span></div>
        <div className="bd-top-r">
          <button type="button" className="bd-btn ghost sm" onClick={() => dispatch({ type: 'reset' })}><Ic d="reset" s={14} />Reset</button>
          <a className="bd-btn sm" href={project?.liveUrl || 'https://billdost.in'} target="_blank" rel="noopener noreferrer">Real BillDost</a>
        </div>
      </header>

      <section className="bd-guide" aria-live="polite">
        <ol className="bd-dots">{STEPS.map((s, i) => <li key={s.title} className={i < st.step ? 'done' : i === st.step ? 'on' : ''} title={s.title}><span>{i + 1}</span></li>)}</ol>
        <div className="bd-g-txt"><b>{st.step + 1}. {step.title}</b><span>{step.hint}</span></div>
        {st.step < 7 && <button type="button" className="bd-btn ghost sm" onClick={() => autoStep(st, dispatch)}>Do it for me</button>}
      </section>

      <div className="bd-tabs" role="tablist">
        {[['shop', 'Shop app'], ['team', 'Team portal']].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{st.badge[k] && tab !== k && <i aria-label="changed" />}</button>)}
      </div>

      <div className={`bd-stage show-${tab}`}>
        <section className="bd-pane bd-pane-shop" aria-label="Shop app">
          <div className="bd-pane-h"><span>Shopkeeper's side</span><em>{st.req?.name || SHOP.name}</em></div>
          <ShopApp st={st} dispatch={dispatch} />
        </section>
        <div className={`bd-wire ${flash ? 'live' : ''} from-${st.lastSide}`} aria-hidden="true"><i /></div>
        <section className="bd-pane bd-pane-team" aria-label="Team portal">
          <div className="bd-pane-h"><span>BillDost team's side</span><em>admin portal</em></div>
          <Portal st={st} dispatch={dispatch} />
        </section>
      </div>
      <footer className="bd-foot">Built from the real billdost-app: the same GST maths in integer paise, the same receipt layout, the same assistant intents and the same database rule between shops. Design and wordmark are BillDost's own.</footer>
    </div>
  );
}
