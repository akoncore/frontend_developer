// Барлық сома — бүтін теңге. Бөлшек сан сақталмайды.
export const toTenge = (v) => Math.max(Math.round(Number(v) || 0), 0);
export const formatTenge = (v) =>
  `${Math.round(v || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;

export function estimate({
  guests,
  pricePerGuest,
  hallFee = 0,
  services = [],
  servicePct = 0,
  discount = 0,
}) {
  const menu = toTenge(guests) * toTenge(pricePerGuest);
  const extra = services.reduce((s, x) => s + toTenge(x.price), 0);
  const fee = Math.round((menu * servicePct) / 100);
  return {
    menu,
    hall: toTenge(hallFee),
    extra,
    fee,
    discount: toTenge(discount),
    total: Math.max(menu + toTenge(hallFee) + extra + fee - toTenge(discount), 0),
  };
}

// Бронда бекітілген шарт: нақты қонақ саны, бірақ келісілген санның 90%-ынан кем емес.
export const MIN_GUEST_PCT = 90;
export const billableGuests = (agreed, actual) =>
  Math.max(toTenge(actual), Math.ceil((toTenge(agreed) * MIN_GUEST_PCT) / 100));

const COUNTED_CLAIM = ['accepted', 'resolved'];
const OPEN_CLAIM = ['sent', 'disputed', 'fixed'];

export function buildReportLines({
  terms,
  actualGuests,
  extras = [],
  claims = [],
  deductions = [],
}) {
  const guests = billableGuests(terms.guests, actualGuests);
  const menu = guests * terms.pricePerGuest;
  const lines = [
    {
      id: 'menu',
      kind: 'base',
      title: `Мәзір: ${terms.menuName}`,
      qty: guests,
      unit: 'адам',
      price: terms.pricePerGuest,
    },
  ];
  if (terms.hallFee)
    lines.push({
      id: 'hall',
      kind: 'base',
      title: 'Зал ақысы',
      qty: 1,
      unit: 'зал',
      price: terms.hallFee,
    });
  for (const s of terms.services)
    lines.push({
      id: `s-${s.id}`,
      kind: 'base',
      title: s.name,
      qty: 1,
      unit: 'қызмет',
      price: s.price,
    });
  if (terms.servicePct)
    lines.push({
      id: 'fee',
      kind: 'base',
      title: `Қызмет көрсету ақысы ${terms.servicePct}%`,
      qty: 1,
      unit: 'ақы',
      price: Math.round((menu * terms.servicePct) / 100),
    });
  for (const e of extras.filter((x) => x.status === 'approved'))
    lines.push({
      id: `e-${e.id}`,
      kind: 'extra',
      title: e.title,
      qty: e.qty,
      unit: 'дана',
      price: e.price,
      note: `Бекіткен: ${e.approvedByName}`,
    });
  for (const c of claims.filter((x) => x.status !== 'removed'))
    lines.push({
      id: `c-${c.id}`,
      kind: 'damage',
      claimStatus: c.status,
      title: `Залал: ${c.item}`,
      qty: 1,
      unit: 'талап',
      price: c.amount,
    });
  for (const d of deductions)
    lines.push({
      id: `d-${d.id}`,
      kind: 'deduction',
      title: d.title,
      qty: 1,
      unit: 'шегерім',
      price: d.amount,
    });
  return [...new Map(lines.map((l) => [l.id, l])).values()];
}

export const lineSum = (l) => l.qty * l.price;

export function reportTotals(lines, payments = []) {
  let total = 0;
  let disputed = 0;
  for (const l of lines) {
    if (l.kind === 'damage') {
      if (COUNTED_CLAIM.includes(l.claimStatus)) total += lineSum(l);
      else if (OPEN_CLAIM.includes(l.claimStatus)) disputed += lineSum(l);
    } else if (l.kind === 'discount' || l.kind === 'deduction') total -= lineSum(l);
    else total += lineSum(l);
  }
  total = Math.max(total, 0);
  return { total, disputed, ...balance(total, payments) };
}

export function balance(total, payments) {
  const seen = new Set();
  let paid = 0;
  let refunded = 0;
  let refundPending = 0;
  for (const p of payments) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    if (p.type === 'refund') {
      if (p.status === 'confirmed') refunded += p.amount;
      else if (p.status === 'pending') refundPending += p.amount;
    } else if (p.status === 'confirmed') paid += p.amount;
  }
  const net = paid - refunded;
  const due = Math.max(total - net, 0);
  const overpaid = Math.max(net - total, 0);
  let state = 'unpaid';
  if (overpaid > 0) state = refundPending ? 'refundPending' : 'overpaid';
  else if (due === 0 && net > 0) state = refunded ? 'refunded' : 'paid';
  else if (net > 0) state = 'partial';
  return { paid: net, due, overpaid, state };
}
