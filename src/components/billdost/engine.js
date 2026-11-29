/**
 * The BillDost sandbox engine. The money maths, receipt layout and assistant answers are
 * ported from the real billdost-app (src/lib/money.ts, thermal.ts, assistant/*), so every
 * total here is right to the paisa. Everything runs in the browser; nothing is sent anywhere.
 */

/* ───────── money.ts, ported ───────── */
export const toPaise = (r) => Math.round(((r || 0) + Number.EPSILON) * 100);
export const fromPaise = (p) => p / 100;
const half = (v) => Math.floor(v + 0.5);
const clampPct = (p) => (Number.isFinite(p) ? Math.min(100, Math.max(0, p)) : 0);

function allocateProRata(total, weights) {
  const shares = weights.map(() => 0);
  const sum = weights.reduce((a, b) => a + b, 0);
  if (total <= 0 || sum <= 0) return shares;
  const exact = weights.map((w) => (total * w) / sum);
  const floors = exact.map(Math.floor);
  let rem = total - floors.reduce((a, b) => a + b, 0);
  exact.map((v, i) => ({ i, f: v - Math.floor(v) })).sort((a, b) => b.f - a.f || a.i - b.i).forEach(({ i }) => { if (rem > 0) { floors[i] += 1; rem -= 1; } });
  return floors;
}

/** Same rules as BillDost: tax on the discounted value, odd paisa to CGST, optional round-off. */
export function computeTotals({ items, discount_pct = 0, shop_state_code = '29', customer_state_code = null, is_gst_registered = true, round_off = true }) {
  const inter = Boolean(is_gst_registered && customer_state_code && customer_state_code !== shop_state_code);
  const bases = items.map((it) => half((it.quantity || 0) * toPaise(it.unit_price)));
  const itemDisc = items.map((it, i) => half((bases[i] * clampPct(it.discount_pct || 0)) / 100));
  const after = bases.map((b, i) => b - itemDisc[i]);
  const billTotal = after.reduce((a, b) => a + b, 0);
  const shares = allocateProRata(billTotal > 0 ? half((billTotal * clampPct(discount_pct)) / 100) : 0, after);
  let sub = 0; let disc = 0; let taxable = 0; let cg = 0; let sg = 0; let ig = 0;
  const lines = items.map((it, i) => {
    const d = itemDisc[i] + shares[i]; const t = bases[i] - d;
    let tax = 0; let c = 0; let s = 0; let g = 0;
    if (is_gst_registered && t > 0) { tax = half((t * (it.tax_rate || 0)) / 100); if (inter) g = tax; else { c = Math.ceil(tax / 2); s = tax - c; } }
    sub += bases[i]; disc += d; taxable += t; cg += c; sg += s; ig += g;
    return { name: it.name, hsn_code: it.hsn_code || null, tax_rate: it.tax_rate, quantity: it.quantity, unit_price: it.unit_price, base: fromPaise(bases[i]), taxable_amt: fromPaise(t), tax_amt: fromPaise(tax), total: fromPaise(t + tax) };
  });
  const pre = taxable + cg + sg + ig;
  const ro = round_off ? half(pre / 100) * 100 - pre : 0;
  return { lines, subtotal: fromPaise(sub), discount_amt: fromPaise(disc), taxable_amt: fromPaise(taxable), cgst_amt: fromPaise(cg), sgst_amt: fromPaise(sg), igst_amt: fromPaise(ig), tax_amt: fromPaise(cg + sg + ig), round_off_amt: fromPaise(ro), total: fromPaise(pre + ro), is_interstate: inter };
}

export function derivePaymentStatus(paid, total) {
  const p = toPaise(paid); const t = toPaise(total);
  if (p <= 0) return 'unpaid'; if (p >= t) return 'paid'; return 'partial';
}

/** ₹1,23,456.00, the way BillDost prints money. */
export const inr = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** Assistant style: whole rupees stay whole. */
export const rs = (n) => { const r = Math.round((Number(n) || 0) * 100) / 100; return `₹${r.toLocaleString('en-IN', { minimumFractionDigits: Math.abs(r % 1) > 0.001 ? 2 : 0, maximumFractionDigits: 2 })}`; };

/* ───────── thermal.ts, ported ───────── */
export const charsPerLine = (mm) => (mm === 58 ? 32 : 48);
export function wrap(text, width) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean); const out = []; let cur = '';
  words.forEach((w) => { const c = cur ? `${cur} ${w}` : w; if (c.length <= width) cur = c; else { if (cur) out.push(cur); cur = w.length > width ? w.slice(0, width) : w; } });
  if (cur) out.push(cur); return out;
}
export function row(left, right, width) {
  const r = String(right); if (r.length >= width) return r;
  const max = width - r.length - 1; const l = left.length > max ? left.slice(0, Math.max(max, 0)) : left;
  return l + ' '.repeat(width - l.length - r.length) + r;
}
const center = (s, w) => { const t = s.slice(0, w); const pad = Math.floor((w - t.length) / 2); return ' '.repeat(pad) + t; };
const amt = (n) => (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function receiptLines(shop, bill, mm = 58) {
  const w = charsPerLine(mm); const t = bill.totals; const d = '-'.repeat(w);
  const out = [center(shop.name.toUpperCase(), w), center(shop.city, w), center(`GSTIN ${shop.gstin}`, w), d,
    row(`Bill ${bill.number}`, bill.date, w), row(bill.customer || 'Walk-in', bill.time, w), d];
  t.lines.forEach((l) => { out.push(...wrap(l.name, w).slice(0, 2)); out.push(row(`  ${l.quantity} x ${amt(l.unit_price)}`, amt(l.base), w)); });
  out.push(d, row('Taxable', amt(t.taxable_amt), w));
  if (t.cgst_amt) out.push(row('CGST', amt(t.cgst_amt), w), row('SGST', amt(t.sgst_amt), w));
  if (t.igst_amt) out.push(row('IGST', amt(t.igst_amt), w));
  if (t.round_off_amt) out.push(row('Round off', `${t.round_off_amt > 0 ? '+' : ''}${amt(t.round_off_amt)}`, w));
  out.push('='.repeat(w), row('TOTAL', `Rs ${amt(t.total)}`, w), '='.repeat(w));
  out.push(row('Paid', amt(bill.paid), w));
  if (bill.total - bill.paid > 0.005) out.push(row('Udhaar (baki)', amt(bill.total - bill.paid), w));
  out.push(d, center('Dhanyavaad! Phir aaiye.', w));
  return out;
}

/* ───────── The sandbox shop ───────── */
export const SHOP = { name: 'Prakash Glass & Plywoods', owner: 'Prakash', city: 'Bengaluru', state: '29', gstin: '29ABCDE1234F1Z5', category: 'Hardware', phone: '98XXX XXX10' };

/** A hardware catalogue, the kind a new shop is set up with. Prices before GST. */
export const CATALOG = [
  { id: 'ply18', name: 'Plywood 18mm BWR (8x4)', hsn: '4412', rate: 18, price: 2450, unit: 'sheet', stock: 40, alert: 10 },
  { id: 'ply12', name: 'Plywood 12mm MR (8x4)', hsn: '4412', rate: 18, price: 1680, unit: 'sheet', stock: 25, alert: 8 },
  { id: 'glass5', name: 'Clear glass 5mm (per sq ft)', hsn: '7005', rate: 18, price: 62, unit: 'sq ft', stock: 600, alert: 100 },
  { id: 'mirror', name: 'Mirror 4mm (per sq ft)', hsn: '7009', rate: 18, price: 95, unit: 'sq ft', stock: 220, alert: 50 },
  { id: 'lam', name: 'Laminate 1mm sheet', hsn: '4823', rate: 18, price: 1150, unit: 'sheet', stock: 6, alert: 8 },
  { id: 'hinge', name: 'Soft-close hinge (pair)', hsn: '8302', rate: 18, price: 340, unit: 'pair', stock: 80, alert: 20 },
  { id: 'fevicol', name: 'Wood adhesive 1kg', hsn: '3506', rate: 18, price: 410, unit: 'tin', stock: 30, alert: 10 },
  { id: 'screw', name: 'Wood screws (box of 100)', hsn: '7318', rate: 18, price: 120, unit: 'box', stock: 3, alert: 10 },
  { id: 'channel', name: 'Drawer channel 18in', hsn: '8302', rate: 18, price: 520, unit: 'pair', stock: 45, alert: 10 },
];

export const PIPELINE = ['Requested', 'Called', 'Setup', 'Review', 'Live'];
export const OTHER_SHOPS = [
  { name: 'Sharma Kirana', city: 'Jaipur', stage: 'Live', since: 'Mar' },
  { name: 'Lakshmi Silks', city: 'Mysuru', stage: 'Live', since: 'May' },
  { name: 'Om Hardware', city: 'Pune', stage: 'Setup', since: '' },
];

/* ───────── The assistant: fixed intents, answers only from the shop's own data ───────── */
export const CHIPS = ['Aaj ki sales kitni hai?', 'Low stock kya hai?', 'Kis kis se udhaar lena hai?', 'Aaj payment kitna aaya?'];
const has = (t, ...w) => w.some((x) => t.includes(x));
export function ask(q, st) {
  const t = q.toLowerCase().replace(/[?!.,]/g, ' ').replace(/\s+/g, ' ').trim();
  const bills = st.bills; const note = 'Sandbox shop ke data se. Koi andaaza nahi.';
  if (has(t, 'low stock', 'stock kam', 'kam stock', 'khatam', 'reorder')) {
    const low = st.stock.filter((p) => p.stock <= p.alert);
    return low.length ? { headline: `${low.length} item${low.length > 1 ? 's' : ''} low stock par`, lines: low.map((p) => (p.stock <= 0 ? `${p.name}: stock khatam` : `${p.name}: sirf ${p.stock} bacha hai`)), note } : { headline: 'Stock theek hai', lines: ['Abhi koi item low stock par nahi hai.'], note };
  }
  if (has(t, 'kis kis', 'kaun kaun', 'udhaar wale', 'debtor') || (has(t, 'udhaar') && has(t, 'list', 'kaun', 'kis'))) {
    const u = st.udhaar.filter((x) => x.amount > 0.005);
    const total = u.reduce((a, x) => a + x.amount, 0);
    return u.length ? { headline: rs(total), lines: [`${u.length} customer se udhaar lena hai:`, ...u.map((x, i) => `${i + 1}. ${x.name}: ${rs(x.amount)}`)], note } : { headline: rs(0), lines: ['Kisi ka udhaar baki nahi hai.'], note };
  }
  if (has(t, 'udhaar') && has(t, 'kitna', 'total', 'baki', 'baaki')) {
    const total = st.udhaar.reduce((a, x) => a + x.amount, 0);
    return { headline: rs(total), lines: [`Kul ${rs(total)} udhaar baki hai.`], note };
  }
  if (has(t, 'payment', 'aaya', 'mila', 'received')) {
    const paid = bills.reduce((a, b) => a + b.paid, 0);
    return { headline: rs(paid), lines: [bills.length ? `Aaj ${rs(paid)} payment aaya.` : 'Aaj abhi tak koi payment nahi aaya.'], note };
  }
  if (has(t, 'sale', 'sales', 'bikri', 'aaj', 'today')) {
    if (!bills.length) return { headline: rs(0), lines: ['Aaj abhi tak koi bill nahi bana.'], note };
    const total = bills.reduce((a, b) => a + b.total, 0); const paid = bills.reduce((a, b) => a + b.paid, 0);
    const lines = [`Aaj ${bills.length} bill bane, kul ${rs(total)} ki sales hui.`, `Usme se ${rs(paid)} payment aa chuka hai.`];
    if (total - paid > 0.5) lines.push(`${rs(total - paid)} abhi baki hai.`);
    return { headline: rs(total), lines, note };
  }
  return { headline: 'Yeh abhi samajh nahi aaya', lines: ['Sales, payment, udhaar ya low stock ke baare mein poochiye.'], note };
}

/* ───────── Story ───────── */
export const STEPS = [
  { side: 'shop', title: 'A shop asks to join', hint: 'Fill the request as Prakash Glass & Plywoods and send it. Watch the team side.' },
  { side: 'team', title: 'The team calls and sets it up', hint: 'You are on the BillDost team now. Move the new card through Called, Setup and Review.' },
  { side: 'team', title: 'Only the founder can activate', hint: 'Try to create the activation link as a team member. Then switch to Founder.' },
  { side: 'shop', title: 'The shopkeeper gets in', hint: 'Open the activation link, set a password, and land in a ready, stocked shop.' },
  { side: 'shop', title: 'Peak hour at the counter', hint: 'Tap items to bill. Try paying half: the rest goes to udhaar by itself.' },
  { side: 'shop', title: 'The bill goes out', hint: 'The thermal receipt prints, and the same bill reaches the customer on WhatsApp.' },
  { side: 'shop', title: 'The wall between shops', hint: 'Try to open another shop’s bills. See who says no.' },
  { side: 'team', title: 'Back at the portal', hint: 'Today shows the new shop’s first sale. That is the whole loop.' },
];
