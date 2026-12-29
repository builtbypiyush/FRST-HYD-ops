// Pure engine: every function takes the hydrated data, the config and asOf (a date string). No I/O, no clock.
// Mirrors reference/engine_reference.py line for line; tests/engine.test.ts holds them together.
import type { Config } from '../config';
import { type Data, type Order, addDays, daysBetween, inWin, window } from '../data';

export const total = (o: Order) => o.pick + o.qc + o.wait + o.ride + o.door;
// Python's round(): uses the exact binary value, and an exact tie goes to the even digit
export function pyRound(x: number, nd = 0) {
  const exact = Math.abs(x).toFixed(20), dot = exact.indexOf('.'), tail = exact.slice(dot + 1 + nd);
  const tie = /^50*$/.test(tail);
  if (!tie) return nd > 0 ? Number(x.toFixed(nd)) : Math.round(x);
  const f = Math.pow(10, nd), lo = Math.floor(Math.abs(x) * f), even = lo % 2 === 0 ? lo : lo + 1;
  return Math.sign(x) * even / f;
}
const r4 = (x: number | null) => (x == null ? null : pyRound(x, 4));
const r1 = (x: number | null) => (x == null ? null : pyRound(x, 1));
export const comp = (v: number | null, good: number, bad: number) => (v == null ? null : Math.max(0, Math.min(1, (v - bad) / (good - bad))));
export function median(xs: number[]) {
  if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export function quantile(xs: number[], q: number) {
  if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), k = (s.length - 1) * q, f = Math.floor(k), c = Math.ceil(k);
  return s[f] + (s[c] - s[f]) * (k - f);
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const hourOf = (o: Order) => Math.floor(o.min / 60);

export type Ctx = { D: Data; C: Config; asOf: string; win: { from: string; to: string }; prev: { from: string; to: string } };
export function ctx(D: Data, C: Config, asOf: string): Ctx { return { D, C, asOf, win: window(asOf, C.windowDays), prev: window(asOf, C.windowDays, C.windowDays) }; }

// ---------------------------------------------------------------- B1 promise
export function promise(x: Ctx, ch: string, w = x.win) {
  const { D, C } = x, open = D.db.meta.open, close = D.db.meta.close;
  const os = (D.ordersBy.get(ch) || []).filter(o => inWin(o.date, w));
  const n = os.length;
  if (n < C.minOrders) return { n, on30: null as number | null, onEta: null, p50: null, p90: null, parts: null as null | Record<string, number>, byHour: [] as HourRow[], short: [] as ShortRow[] };
  const T = os.map(total);
  const parts: Record<string, number> = {};
  for (const k of ['pick', 'qc', 'wait', 'ride', 'door'] as const) parts[k] = r1(sum(os.map(o => o[k])) / n)!;
  const byHour: HourRow[] = [];
  const byH = new Map<number, Order[]>(); for (const o of os) { const h = hourOf(o); let a = byH.get(h); if (!a) byH.set(h, (a = [])); a.push(o); }
  for (let h = open; h < close; h++) {
    const hs = byH.get(h) || [];
    byHour.push({ h, n: hs.length, on30: hs.length ? r4(hs.filter(o => total(o) <= 30).length / hs.length) : null, wait: hs.length ? r1(sum(hs.map(o => o.wait)) / hs.length) : null });
  }
  const days = [...new Set(os.map(o => o.date))].sort();
  const rh = D.riderBy.get(ch) || [];
  const short: ShortRow[] = [];
  for (let h = open; h < close; h++) {
    const hs = byH.get(h) || [];
    const bad: string[] = [];
    for (const d of days) { const ws = hs.filter(o => o.date === d).map(o => o.wait); if (ws.length >= 3 && median(ws)! >= C.riderShortWaitMin) bad.push(d); }
    if (bad.length >= C.riderShortDays) {
      const needs: number[] = [], logs: number[] = [];
      for (const d of bad) {
        const hd = hs.filter(o => o.date === d);
        const cyc = 2 * sum(hd.map(o => o.ride)) / hd.length + sum(hd.map(o => o.door)) / hd.length + C.handoverMin;
        needs.push(hd.length * cyc / 60 / C.batchFactor);
        logs.push(sum(rh.filter(r => r.hour === h && r.date === d).map(r => r.logged)));
      }
      const need = sum(needs) / bad.length, logged = sum(logs) / bad.length;
      short.push({ h, days: bad.length, need: r1(need)!, logged: r1(logged)!, gap: Math.ceil(Math.max(0, need - logged)), dates: bad });
    }
  }
  return { n, on30: r4(T.filter(t => t <= 30).length / n), onEta: r4(os.filter((o, i) => T[i] <= o.eta).length / n),
    p50: r1(quantile(T, 0.5)), p90: r1(quantile(T, 0.9)), parts, byHour, short };
}
export type HourRow = { h: number; n: number; on30: number | null; wait: number | null };
export type ShortRow = { h: number; days: number; need: number; logged: number; gap: number; dates: string[] };

export function rainReport(x: Ctx, ch: string) {
  const out: { date: string; h: number; n: number; on30: number; wait: number }[] = [];
  const spells = [...x.D.rain].map(s => s.split('|')).map(([d, h]) => [d, +h] as [string, number]).sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
  const os = x.D.ordersBy.get(ch) || [];
  for (const [d, h] of spells.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])) {
    if (!inWin(d, x.win)) continue;
    const hs = os.filter(o => o.date === d && hourOf(o) === h);
    if (!hs.length) continue;
    out.push({ date: d, h, n: hs.length, on30: r4(hs.filter(o => total(o) <= 30).length / hs.length)!, wait: r1(sum(hs.map(o => o.wait)) / hs.length)! });
  }
  return out;
}

// ---------------------------------------------------------------- B2 riders and 3PL
export function riders(x: Ctx, ch?: string) {
  const { D, C } = x;
  return D.db.partners.map(p => {
    const rs = (ch ? D.riderBy.get(ch) || [] : D.riderHours).filter(r => r.partner === p.id && inWin(r.date, x.win));
    const req = sum(rs.map(r => r.requested)), lg = sum(rs.map(r => r.logged));
    const pk = rs.filter(r => C.peakFrom <= r.hour && r.hour <= C.peakTo);
    const preq = sum(pk.map(r => r.requested)), plg = sum(pk.map(r => r.logged));
    // contract fill is measured per ClubHouse for the week: riders short = ceil(requested x fill - logged) where below
    let short = 0;
    for (const c of D.db.clubhouses) {
      const cr = rs.filter(r => r.ch === c.id); const q = sum(cr.map(r => r.requested)), l = sum(cr.map(r => r.logged));
      if (q && l < q * C.slaFill) short += Math.ceil(q * C.slaFill - l);
    }
    const penalty = short * C.penaltyPerRider;
    const os = (ch ? D.ordersBy.get(ch) || [] : D.orders).filter(o => o.partner === p.id && inWin(o.date, x.win));
    const cost = lg * C.riderHourCost;
    return { partner: p.id, name: p.name, requested: req, logged: lg, noShow: req ? r4(1 - lg / req) : null, peakNoShow: preq ? r4(1 - plg / preq) : null,
      ridersShort: short, penalty, orders: os.length, waitMed: os.length ? r1(median(os.map(o => o.wait))) : null,
      costPerOrder: os.length ? r1(cost / os.length) : null, riderHours: lg };
  });
}

// ---------------------------------------------------------------- B3 inventory
// Shrink by the step where it is found. Rejected at the door is charged back to the supplier: shown, not counted as loss.
// Morning check, evening check and floor damage are written off at cost; quality refunds cost the selling price.
export const STEPS = ['door', 'am', 'mid', 'pm', 'damage', 'refund'] as const;
type Acc = Record<(typeof STEPS)[number] | 'recv', number>;
const blank = (): Acc => ({ door: 0, am: 0, mid: 0, pm: 0, damage: 0, refund: 0, recv: 0 });
export type ShrinkLine = Record<(typeof STEPS)[number] | 'recv' | 'writtenOff', number> & { pct: number | null };
const fin = (d: Acc): ShrinkLine => { const lost = d.am + d.mid + d.pm + d.damage;
  return { door: pyRound(d.door), am: pyRound(d.am), mid: pyRound(d.mid), pm: pyRound(d.pm), damage: pyRound(d.damage), refund: pyRound(d.refund), recv: pyRound(d.recv), writtenOff: pyRound(lost), pct: d.recv ? r4(lost / d.recv) : null }; };
export function inventory(x: Ctx, ch: string, w = x.win) {
  const { D, C } = x, hours = D.db.meta.close - D.db.meta.open, COST = C.costRatio;
  const rs = (D.stockBy.get(ch) || []).filter(r => inWin(r.date, w));
  let num = 0, den = 0, lost = 0, sentF = 0, woF = 0;
  const causes = blank(); const groups = new Map<string, { g: Acc; subs: Map<string, Acc> }>();
  const fresh = new Map<string, typeof rs>();
  for (const r of rs) {
    const s = D.sku.get(r.sku)!;
    if (s.top) { const pop = (D.cityPop.get(r.sku) || 0) + 1; den += hours * pop; num += (hours - r.stockout_h) * pop; }
    lost += (r.demand - r.sold) * s.price;
    const p = s.price * COST;
    const v: Acc = { door: r.wo_qc * p, am: r.wo_am * p, mid: r.wo_mid * p, pm: r.wo_pm * p, damage: r.wo_damage * p, refund: r.wo_quality * s.price, recv: (r.sent - r.wo_qc) * p };
    let G = groups.get(s.group); if (!G) groups.set(s.group, (G = { g: blank(), subs: new Map() }));
    let sb = G.subs.get(s.sub); if (!sb) G.subs.set(s.sub, (sb = blank()));
    for (const k of Object.keys(v) as (keyof Acc)[]) { causes[k] += v[k]; G.g[k] += v[k]; sb[k] += v[k]; }
    if (s.fresh) { sentF += v.recv; woF += v.am + v.mid + v.pm + v.damage; let a = fresh.get(r.sku); if (!a) fresh.set(r.sku, (a = [])); a.push(r); }
  }
  const overOrder: { sku: string; days: number; sent: number; sold: number; woRs: number }[] = [];
  for (const k of [...fresh.keys()].sort()) {
    const v = fresh.get(k)!;
    const days = v.filter(r => r.sent > C.overOrderRatio * Math.max(r.sold, 1)).length;
    const avg = sum(v.map(r => r.sent)) / v.length;
    if (days >= C.overOrderDays && avg >= C.overOrderMinUnits) {
      const s = D.sku.get(k)!;
      overOrder.push({ sku: k, days, sent: r1(avg)!, sold: r1(sum(v.map(r => r.sold)) / v.length)!, woRs: pyRound(sum(v.map(r => (r.wo_am + r.wo_mid + r.wo_pm) * s.price * COST))) });
    }
  }
  const cs = (D.countsBy.get(ch) || []).filter(c => inWin(c.date, w));
  const sysq = sum(cs.map(c => c.system));
  const accuracy = sysq ? 1 - sum(cs.map(c => Math.abs(c.system - c.counted))) / sysq : null;
  const shrink = sum(cs.map(c => Math.max(0, c.system - c.counted) * D.sku.get(c.sku)!.price * COST));
  const bc: Record<string, number> = {}; for (const k of STEPS) bc[k] = pyRound(causes[k]);
  const byGroup: Record<string, ShrinkLine & { subs: Record<string, ShrinkLine> }> = {};
  for (const k of [...groups.keys()].sort()) { const G = groups.get(k)!, subs: Record<string, ShrinkLine> = {};
    for (const sk of [...G.subs.keys()].sort()) subs[sk] = fin(G.subs.get(sk)!);
    byGroup[k] = { ...fin(G.g), subs }; }
  return { availability: den ? r4(num / den) : null, lostSales: pyRound(lost), wastage: pyRound(causes.am + causes.mid + causes.pm + causes.damage + causes.refund), byCause: bc, byGroup,
    writeOffPct: sentF ? r4(woF / sentF) : null, overOrder, accuracy: r4(accuracy), shrink: pyRound(shrink), counted: cs.length, sentFreshRs: pyRound(sentF), woFreshRs: pyRound(woF) };
}

// ---------------------------------------------------------------- B4 quality
export function lotFlags(x: Ctx) {
  const { D, C } = x;
  const rs = D.lots.filter(l => inWin(l.date, x.win) && l.qty > 0 && l.rejected >= C.lotMinRejected && l.rejected / l.qty >= C.lotRejectShare);
  const groups = new Map<string, typeof rs>();
  for (const l of rs) { const k = l.sup + '\u0000' + l.sku; let a = groups.get(k); if (!a) groups.set(k, (a = [])); a.push(l); }
  const out: { key: string; sup: string; sku: string; chs: string[]; rejected: number; qty: number; refunds: number; rejectedRs: number; refundRs: number; rs: number; lots: string[]; reason: string }[] = [];
  for (const k of [...groups.keys()].sort()) {
    const ls = groups.get(k)!.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const chs = [...new Set(ls.map(l => l.ch))].sort();
    const span = daysBetween(ls[0].date, ls[ls.length - 1].date);
    if (chs.length >= C.lotFlagClubhouses && span <= C.lotFlagDays) {
      const [sup, sku] = k.split('\u0000'); const units = sum(ls.map(l => l.rejected)); const price = D.sku.get(sku)!.price;
      const refunds = sum(chs.flatMap(c => (D.stockBy.get(c) || []).filter(r => r.sku === sku && ls[0].date <= r.date && inWin(r.date, x.win)).map(r => r.wo_quality)));
      const rejectedRs = pyRound(units * price * C.costRatio), refundRs = pyRound(refunds * price);
      out.push({ key: `lot:${sup}:${sku}`, sup, sku, chs, rejected: units, qty: sum(ls.map(l => l.qty)), refunds, rejectedRs, refundRs, rs: rejectedRs + refundRs, lots: ls.map(l => l.lot), reason: ls[0].reason });
    }
  }
  return out;
}
export function quality(x: Ctx, ch: string) {
  const { D, C } = x;
  const os = (D.ordersBy.get(ch) || []).filter(o => inWin(o.date, x.win));
  const chilled = os.filter(o => o.chilled);
  const breach = chilled.filter(o => o.dwell > C.coldDwellMin).length;
  const refunds = sum((D.stockBy.get(ch) || []).filter(r => inWin(r.date, x.win)).map(r => r.wo_quality));
  const ls = (D.lotsBy.get(ch) || []).filter(l => inWin(l.date, x.win));
  const q = sum(ls.map(l => l.qty)), rj = sum(ls.map(l => l.rejected));
  return { coldBreach: chilled.length ? r4(breach / chilled.length) : null, refundsPer100: os.length ? r4(refunds / os.length * 100) : null, qcReject: q ? r4(rj / q) : null,
    chilled: chilled.length, breaches: breach, refunds, lotsIn: ls.length };
}
export function suppliers(x: Ctx) {
  return x.D.db.suppliers.flatMap(s => {
    const ls = x.D.lots.filter(l => l.sup === s.id && inWin(l.date, x.win));
    const q = sum(ls.map(l => l.qty)); if (!q) return [];
    const rj = sum(ls.map(l => l.rejected));
    return [{ sup: s.id, name: s.name, lots: ls.length, qty: q, rejected: rj, rate: r4(rj / q)! }];
  });
}

// ---------------------------------------------------------------- B5 pick floor
export function pickfloor(x: Ctx, ch: string) {
  const { D } = x;
  const os = (D.ordersBy.get(ch) || []).filter(o => inWin(o.date, x.win));
  const ps = (D.shiftsBy.get(ch) || []).filter(p => inWin(p.date, x.win));
  const hrs = sum(ps.map(p => p.picker_hours)), lines = sum(os.map(o => o.lines));
  const bad = os.filter(o => o.missing || o.wrong).length;
  const rost = sum(ps.map(p => p.rostered));
  return { linesPerHour: hrs ? r1(lines / hrs) : null, ordersRight: os.length ? r4(1 - bad / os.length) : null, shiftFill: ps.length ? r4(sum(ps.map(p => p.present)) / rost) : null,
    overtime: r1(sum(ps.map(p => p.overtime))), subsPer100: os.length ? r4(sum(os.map(o => o.subbed)) / os.length * 100) : null, lines, pickerHours: r1(hrs), badOrders: bad, orders: os.length };
}

// ---------------------------------------------------------------- B6 Mornings
export function morningsHistory(x: Ctx, ch: string) {
  const ds = (x.D.dropsBy.get(ch) || []).filter(d => inWin(d.date, x.win));
  if (!ds.length) return { drops: 0, onTime: null as number | null, causes: {} as Record<string, number> };
  const causes: Record<string, number> = {};
  for (const d of ds) if (d.cause) causes[d.cause] = (causes[d.cause] || 0) + 1;
  return { drops: ds.length, onTime: r4(ds.filter(d => d.at <= d.slot_end).length / ds.length), causes };
}
export function morningsPlan(x: Ctx, ch: string, windowId: string) {
  const M = x.C.mornings, wc = (M.windows as Record<string, { from: number; to: number; kmh: number; doorMin: number }>)[windowId];
  const subs = x.D.subsBy.get(ch) || [];
  const n = pyRound(subs.length * M.activeShare);
  const overlapH = Math.max(0, wc.to - Math.max(wc.from, x.C.quickOpen));
  if (n === 0) return { drops: 0, riders: 0, routes: 0, routeMin: 0, overlap: 0, overlapH, fits: true, costPerDrop: null as number | null };
  const kmAvg = sum(subs.map(s => s.km)) / subs.length;
  const routes = Math.ceil(n / M.dropsPerRoute), per = n / routes;
  const t = (2 * kmAvg + per * M.kmBetweenDrops) / wc.kmh * 60 + per * wc.doorMin;
  const winMin = (wc.to - wc.from) * 60, trips = Math.max(1, Math.ceil(t / winMin)), ridersN = routes * trips;
  return { drops: n, routes, routeMin: r1(t)!, riders: ridersN, overlap: overlapH ? ridersN : 0, overlapH, fits: t <= winMin, costPerDrop: r1(ridersN * M.riderShiftCost / n) };
}

// ---------------------------------------------------------------- B7 launches
export function launch(x: Ctx, l: Data['db']['launches'][number]) {
  const days = daysBetween(l.entered, x.asOf);
  const st = x.C.launchStages.find(s => s.id === l.stage)!;
  const g = l.gate, G = x.C.launchGate;
  const gate = { licences: g.licences, cold_room: g.cold_room, top_sku: g.top_sku_pct >= G.topSkuPct, roster: g.roster_pct >= G.rosterPct, riders: g.riders_confirmed };
  return { id: l.id, stage: l.stage, days, limit: st.days, over: Math.max(0, days - st.days), stuck: days > st.days, gate, gatePass: Object.values(gate).every(Boolean) };
}

// ---------------------------------------------------------------- health
export function health(x: Ctx, ch: string) {
  const p = promise(x, ch), inv = inventory(x, ch), q = quality(x, ch), pf = pickfloor(x, ch), H = x.C.health;
  if (p.on30 == null) return { score: null as number | null, band: null as null | string, comps: null as null | Record<string, number | null> };
  const comps: Record<string, number | null> = {
    promise: comp(p.on30, H.promise.good, H.promise.bad), availability: comp(inv.availability, H.availability.good, H.availability.bad),
    wastage: comp(inv.writeOffPct, H.wastage.good, H.wastage.bad), quality: comp(q.refundsPer100, H.quality.good, H.quality.bad),
    picking: comp(pf.ordersRight, H.picking.good, H.picking.bad) };
  const score = sum(Object.keys(comps).map(k => (comps[k] ?? 0) * (H as Record<string, { w: number }>)[k].w));
  const band = score >= x.C.bands.green ? 'green' : score >= x.C.bands.amber ? 'amber' : 'red';
  const c4: Record<string, number | null> = {}; for (const k of Object.keys(comps)) c4[k] = r4(comps[k]);
  return { score: r1(score), band, comps: c4 };
}

// ---------------------------------------------------------------- flags and Today
export function partnerFlags(x: Ctx) {
  const { D, C } = x, out: { key: string; partner: string; chs: string[]; days: Record<string, number> }[] = [];
  for (const p of D.db.partners) {
    const hit: string[] = [], dd: Record<string, number> = {};
    for (const c of D.db.clubhouses) {
      let days = 0; const rh = (D.riderBy.get(c.id) || []).filter(r => r.partner === p.id && C.peakFrom <= r.hour && r.hour <= C.peakTo);
      for (let i = 0; i < C.windowDays; i++) {
        const d = addDays(x.asOf, -i), rs = rh.filter(r => r.date === d);
        const q = sum(rs.map(r => r.requested)), l = sum(rs.map(r => r.logged));
        if (q && 1 - l / q >= C.noShowFlag) days++;
      }
      if (days >= C.noShowFlagDays) { hit.push(c.id); dd[c.id] = days; }
    }
    if (hit.length >= 2) out.push({ key: `3pl:${p.id}:peak`, partner: p.id, chs: hit, days: dd });
  }
  return out;
}
export function overOrderFlags(x: Ctx) {
  const cats: Record<string, Record<string, number>> = {};
  for (const c of x.D.db.clubhouses) for (const o of inventory(x, c.id).overOrder) {
    const cat = x.D.sku.get(o.sku)!.cat; (cats[cat] ||= {}); cats[cat][c.id] = (cats[cat][c.id] || 0) + o.woRs;
  }
  return Object.keys(cats).sort().flatMap(cat => {
    const m = cats[cat], chs = Object.keys(m).filter(k => m[k] >= x.C.overOrderFlagRs).sort();
    return chs.length >= 2 ? [{ key: `over:${cat}`, cat, chs, rs: sum(chs.map(k => m[k])) }] : [];
  });
}
export function rainFlags(x: Ctx) {
  const spells = [...new Set([...x.D.rain].map(s => s.split('|')[0]))].filter(d => inWin(d, x.win)).sort();
  return spells.flatMap(d => {
    const chs: { ch: string; on30: number; n: number }[] = [];
    for (const c of x.D.db.clubhouses) {
      const rr = rainReport(x, c.id).filter(r => r.date === d), n = sum(rr.map(r => r.n));
      if (n) { const on = sum(rr.map(r => r.on30 * r.n)) / n; if (on < x.C.rainBreachOn30) chs.push({ ch: c.id, on30: r4(on)!, n }); }
    }
    return chs.length ? [{ key: `rain:${d}`, date: d, chs }] : [];
  });
}
export type TodayRow = { tier: number; key: string; rs: number; over?: number; cls?: number };
export function today(x: Ctx): TodayRow[] {
  const rows: TodayRow[] = [], C = x.C;
  // tier 1 = one cause at 3+ ClubHouses; inside it food safety first, then riders, then stock
  for (const f of lotFlags(x)) rows.push({ tier: f.chs.length >= 3 ? 1 : 3, cls: 0, key: f.key, rs: f.rs });
  for (const f of partnerFlags(x)) rows.push({ tier: f.chs.length >= 3 ? 1 : 2, cls: 1, key: f.key, rs: 0 });
  for (const f of overOrderFlags(x)) rows.push({ tier: f.chs.length >= 3 ? 1 : 3, cls: 2, key: f.key, rs: f.rs });
  for (const f of rainFlags(x)) rows.push({ tier: 2, cls: 0, key: f.key, rs: 0 });
  for (const c of x.D.db.clubhouses) {
    const p = promise(x, c.id);
    if (p.on30 != null && p.on30 < C.health.promise.bad) rows.push({ tier: 2, key: `promise:${c.id}`, rs: 0 });
    const inv = inventory(x, c.id);
    if (inv.writeOffPct != null && inv.writeOffPct > C.health.wastage.bad) rows.push({ tier: 3, key: `wastage:${c.id}`, rs: inv.wastage });
    if (inv.availability != null && inv.availability < C.health.availability.bad) rows.push({ tier: 3, key: `avail:${c.id}`, rs: inv.lostSales });
    if (inv.accuracy != null && inv.accuracy < C.accuracyMin) rows.push({ tier: 3, key: `shrink:${c.id}`, rs: inv.shrink });
    const pf = pickfloor(x, c.id);
    if (pf.shiftFill != null && pf.shiftFill < C.shiftFillMin) rows.push({ tier: 4, key: `people:${c.id}`, rs: 0 });
  }
  for (const l of x.D.db.launches) { const r = launch(x, l); if (r.stuck) rows.push({ tier: 4, key: `launch:${l.id}`, rs: 0, over: r.over }); }
  rows.sort((a, b) => a.tier - b.tier || (a.cls ?? 9) - (b.cls ?? 9) || b.rs - a.rs || (b.over || 0) - (a.over || 0) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return rows;
}
export { addDays };
