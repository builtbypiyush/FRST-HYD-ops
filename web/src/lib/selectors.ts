// Builds everything the pages show, once per DB object. Pages call getEngine(db) and render.
import { data, type Db, inWin, addDays, daysBetween } from './data';
import { configFrom, type Config } from './config';
import * as E from './engine/core';
import { TAXONOMY, NEVER_SYSTEMIC, type IssueType } from './taxonomy';

const memo = new WeakMap<Db, ReturnType<typeof build>>();
export function getEngine(db: Db) { let v = memo.get(db); if (!v) { const t = Date.now(); memo.set(db, (v = build(db))); console.log(`[engine] built in ${Date.now() - t}ms`); } return v; }

export const rs = (n: number | null | undefined) => {
  if (n == null) return '—';
  const a = Math.abs(n);
  if (a >= 1e7) return '₹' + (n / 1e7).toFixed(2) + ' Cr';
  if (a >= 1e5) return '₹' + (n / 1e5).toFixed(1) + 'L';
  return '₹' + Math.round(n).toLocaleString('en-IN');
};
export const pct = (x: number | null | undefined, d = 1) => (x == null ? '—' : (x * 100).toFixed(d) + '%');

function build(db: Db) {
  const D = data(db), C: Config = configFrom(db.settings), asOf = db.meta.seed_as_of;
  const x = E.ctx(D, C, asOf);
  const chName = (id: string) => db.clubhouses.find(c => c.id === id)?.name || id;
  const sku = (id: string) => D.sku.get(id)!;
  const sup = (id: string) => db.suppliers.find(s => s.id === id)?.name || id;
  const partner = (id: string) => db.partners.find(p => p.id === id)?.name || id;

  const ch = db.clubhouses.map(c => {
    const prev = E.ctx(D, C, addDays(asOf, -C.windowDays));
    const p = E.promise(x, c.id), inv = E.inventory(x, c.id), q = E.quality(x, c.id), pf = E.pickfloor(x, c.id);
    const pp = E.promise(prev, c.id), pinv = E.inventory(prev, c.id);
    return { ...c, promise: p, prevOn30: pp.on30, rain: E.rainReport(x, c.id), riders: E.riders(x, c.id), inventory: inv, prevWriteOff: pinv.writeOffPct,
      quality: q, pickfloor: pf, health: E.health(x, c.id),
      mornings: { history: E.morningsHistory(x, c.id), plan: Object.fromEntries(Object.keys(C.mornings.windows).map(w => [w, E.morningsPlan(x, c.id, w)])) as Record<string, ReturnType<typeof E.morningsPlan>> },
      ordersPerDay: Math.round(p.n / C.windowDays) };
  });

  // ---- issues and message clusters
  const issues = db.issues;
  const open = issues.filter(i => i.status === 'open');
  const now = asOf + 'T23:59';
  const hoursOpen = (i: (typeof issues)[number]) => (Date.parse(now) - Date.parse(i.createdAt)) / 36e5;
  const breached = open.filter(i => hoursOpen(i) > i.slaH);
  // complaint clusters: open issues of one type, last 7 days, at 3+ ClubHouses and 5+ issues; issues already explained by a data flag are left out later
  const recent = issues.filter(i => i.createdAt.slice(0, 10) >= addDays(asOf, -(C.windowDays - 1)) && i.status === 'open' && !NEVER_SYSTEMIC.includes(i.type as IssueType));
  // a cold room or chiller failing is food safety, not a facility ticket: it gets its own cluster and a lower bar (3 issues)
  const COLD = /cold room|chiller|compressor|freezer|temperature/i;
  const isCold = (i: (typeof recent)[number]) => (i.type === 'facility' || i.type === 'cold_chain') && COLD.test(i.summary);
  const byType = new Map<string, typeof recent>();
  for (const i of recent) { const k = isCold(i) ? 'cold_room' : i.type; let a = byType.get(k); if (!a) byType.set(k, (a = [])); a.push(i); }
  const msgClusters = [...byType.entries()].map(([type, is]) => {
    const chs = [...new Set(is.map(i => i.ch))].sort();
    const need = type === 'cold_room' ? 3 : 5, sys = chs.length >= 3 && is.length >= need;
    return { key: `msg:${type}`, type, chs, issues: is, systemic: sys, watching: chs.length >= 2 && !sys };
  }).filter(cl => cl.systemic || cl.watching);

  // ---- flags (data first, then messages)
  type Flag = { key: string; kind: string; title: string; chs: string[]; rs: number; rsKind: 'lost' | 'at_risk' | 'recover' | ''; why: string[]; evidence: string[]; owner: string; tier: number };
  const flags: Flag[] = [];
  for (const f of E.lotFlags(x)) {
    const s = sku(f.sku);
    const ev = issues.filter(i => (i.type === 'quality_dairy' || i.type === 'supplier_lot') && f.chs.includes(i.ch) && /paneer/i.test(i.summary) && i.createdAt.slice(0, 10) >= addDays(asOf, -3)).map(i => i.id);
    flags.push({ key: f.key, kind: 'Supplier batch', title: `${sup(f.sup)}: ${s.name} rejected at ${f.chs.length} ClubHouses, some reached customers`, chs: f.chs, rs: f.rs, rsKind: 'lost', owner: 'Quality',
      why: [`${f.rejected} of ${f.qty} units rejected at inbound QC (${pct(f.rejected / f.qty, 0)}): ${rs(f.rejectedRs)} at cost`, `${f.refunds} quality refunds on the same item since the lot arrived: ${rs(f.refundRs)} at price`, `Food safety: customer complaints of sour smell and swollen packs`, `Same supplier and item at ${f.chs.length} ClubHouses within ${C.lotFlagDays} days`, `Reason logged: ${f.reason}`],
      evidence: [...f.lots, ...ev], tier: 1 });
  }
  for (const f of E.partnerFlags(x)) {
    const r = E.riders(x).find(p => p.partner === f.partner)!;
    flags.push({ key: f.key, kind: '3PL', title: `${partner(f.partner)}: riders not showing up ${C.peakFrom}:00 to ${C.peakTo + 1}:00`, chs: f.chs, rs: r.penalty, rsKind: 'recover', owner: '3PL',
      why: [`No-show of ${pct(C.noShowFlag, 0)}+ in the evening peak on ${Object.values(f.days).join(', ')} of the last ${C.windowDays} days`, `Peak no-show city-wide ${pct(r.peakNoShow)} vs ${pct(E.riders(x).find(p => p.partner !== f.partner)?.peakNoShow)} for the other partner`, `Week fill below ${pct(C.slaFill, 0)} at its ClubHouses: ${r.ridersShort} riders short × ${rs(C.penaltyPerRider)} = ${rs(r.penalty)} to claim`],
      evidence: issues.filter(i => i.type === 'rider_shortage' && f.chs.includes(i.ch) && i.createdAt.slice(0, 10) >= addDays(asOf, -6)).map(i => i.id), tier: 1 });
  }
  for (const f of E.overOrderFlags(x)) {
    flags.push({ key: f.key, kind: 'Over-ordering', title: `${f.cat} sent well above what sells at ${f.chs.length} ClubHouses`, chs: f.chs, rs: f.rs, rsKind: 'lost', owner: 'Inventory',
      why: [`Fresh items sent more than ${C.overOrderRatio}x what sold on ${C.overOrderDays}+ of ${C.windowDays} days`, `Thrown away at the morning and evening checks this week: ${rs(f.rs)} at cost`, 'Usually a stale par level or forecast in the replenishment plan'],
      evidence: [], tier: 1 });
  }
  for (const f of E.rainFlags(x)) {
    flags.push({ key: f.key, kind: 'Rain', title: `Rain on ${fmtDate(f.date)}: ${f.chs.length} ClubHouses fell under ${pct(C.rainBreachOn30, 0)} in 30 min`, chs: f.chs.map(c => c.ch), rs: 0, rsKind: '', owner: 'Last mile',
      why: f.chs.map(c => `${chName(c.ch)}: ${pct(c.on30, 0)} under 30 min on ${c.n} orders`), evidence: issues.filter(i => i.createdAt.slice(0, 10) === f.date && i.type === 'rider_shortage').map(i => i.id), tier: 2 });
  }
  const explained = new Set(flags.flatMap(f => f.evidence));
  for (const cl0 of msgClusters.filter(c => c.systemic)) {
    const left = cl0.issues.filter(i => !explained.has(i.id)), lc = [...new Set(left.map(i => i.ch))].sort();
    const cold = cl0.type === 'cold_room';
    if (lc.length < 3 || left.length < (cold ? 3 : 5)) continue;
    const cl = { ...cl0, issues: left, chs: lc };
    flags.push({ key: cl.key, kind: cold ? 'Cold chain' : 'Complaints', title: cold ? `Cold rooms failing at ${cl.chs.length} ClubHouses` : `${TAXONOMY[cl.type as IssueType].label}: open at ${cl.chs.length} ClubHouses`, chs: cl.chs, rs: 0, rsKind: '', owner: cold ? 'Facility vendor + Quality' : TAXONOMY[cl.type as IssueType].owner,
      why: cold ? [`${cl.issues.length} reports of cold rooms or chillers failing across ${cl.chs.length} ClubHouses in ${C.windowDays} days`, 'Food safety: chilled stock in those rooms may already be out of range. Check temperature logs, move stock, call the vendor.']
        : [`${cl.issues.length} open in ${C.windowDays} days across ${cl.chs.length} ClubHouses`], evidence: cl.issues.map(i => i.id), tier: 1 });
  }

  // ---- Today queue: strict tiers, label + stake + why
  type Row = { key: string; tier: number; title: string; stake: string; rsKind: string; href: string; why: string[]; ch?: string; sla?: boolean };
  const T: Row[] = [];
  const tq = E.today(x);
  for (const t of tq) {
    const f = flags.find(fl => fl.key === t.key);
    if (f) { T.push({ key: t.key, tier: t.tier, title: f.title, stake: f.rs ? (f.rsKind === 'recover' ? `+${rs(f.rs)} to claim` : `${rs(f.rs)} lost`) : `${f.chs.length} ClubHouses`, rsKind: f.rsKind, href: `/patterns/${encodeURIComponent(f.key)}`, why: f.why }); continue; }
    const [kind, id] = t.key.split(':'), c = ch.find(c => c.id === id);
    if (kind === 'promise' && c) T.push({ key: t.key, tier: 2, title: `${c.name}: ${pct(c.promise.on30, 0)} of orders under 30 min`, stake: `${pct(c.promise.on30, 0)}`, rsKind: '', href: `/clubhouses/${id}`, ch: id, why: [`Below ${pct(C.health.promise.bad, 0)} over ${C.windowDays} days`] });
    if (kind === 'wastage' && c) T.push({ key: t.key, tier: 3, title: `${c.name}: ${pct(c.inventory.writeOffPct)} of fresh stock thrown away`, stake: `${rs(t.rs)} lost`, rsKind: 'lost', href: `/inventory?ch=${id}`, ch: id, why: [`Above ${pct(C.health.wastage.bad, 0)}`] });
    if (kind === 'avail' && c) T.push({ key: t.key, tier: 3, title: `${c.name}: top items in stock ${pct(c.inventory.availability)}`, stake: `${rs(t.rs)} lost sales`, rsKind: 'lost', href: `/inventory?ch=${id}`, ch: id, why: [] });
    if (kind === 'shrink' && c) T.push({ key: t.key, tier: 3, title: `${c.name}: stock count accuracy ${pct(c.inventory.accuracy)}`, stake: `${rs(t.rs)} missing`, rsKind: 'lost', href: `/inventory?ch=${id}`, ch: id,
      why: [`Below ${pct(C.accuracyMin, 0)} on ${c.inventory.counted} counted lines`, 'System says it is there, the shelf says it is not: shrinkage or receiving errors'] });
    if (kind === 'people' && c) T.push({ key: t.key, tier: 4, title: `${c.name}: shifts ${pct(c.pickfloor.shiftFill, 0)} filled`, stake: `${pct(c.pickfloor.shiftFill, 0)} present`, rsKind: '', href: `/pick-floor?ch=${id}`, ch: id,
      why: [`Below ${pct(C.shiftFillMin, 0)} of rostered pickers turning up`, `${c.pickfloor.overtime} overtime hours this week`] });
    if (kind === 'launch') { const l = db.launches.find(l => l.id === id)!, r = E.launch(x, l);
      T.push({ key: t.key, tier: 4, title: `${l.name} launch stuck at ${stageLabel(C, l.stage)}`, stake: `${r.over}d over`, rsKind: '', href: `/launches?l=${id}#${id}`, why: [`${r.days} days in stage, limit ${r.limit}`] }); }
  }
  // complaint patterns go in tier 1; a failing cold room is food safety and goes first
  for (const f of flags.filter(f => f.key.startsWith('msg:'))) T.push({ key: f.key, tier: 1, title: f.title, stake: `${f.chs.length} ClubHouses`, rsKind: '', href: `/patterns/${encodeURIComponent(f.key)}`, why: f.why });
  const first = (r: Row) => (r.key === 'msg:cold_room' ? 0 : r.key.startsWith('lot:') ? 1 : 2);
  T.sort((a, b) => a.tier - b.tier || (a.tier === 1 ? first(a) - first(b) : 0));
  // breached SLA issues: up to 3 reserved slots, most hours over first, placed after the promise tiers
  const inFlags = new Set(flags.flatMap(f => f.evidence));
  const reserved = breached.filter(i => !inFlags.has(i.id)).sort((a, b) => (hoursOpen(b) - b.slaH) - (hoursOpen(a) - a.slaH)).slice(0, 3).map(i => ({ key: 'issue:' + i.id, tier: 3, title: `${TAXONOMY[i.type as IssueType].label} at ${chName(i.ch)}: open ${Math.round(hoursOpen(i))}h`, stake: `${Math.round(hoursOpen(i) - i.slaH)}h over SLA`, rsKind: '', href: `/issues?id=${i.id}`, why: [i.summary, `Owner ${i.owner}, SLA ${i.slaH}h`], sla: true }));
  const head = T.filter(r => r.tier <= 2), rest = T.filter(r => r.tier > 2);
  const rankLine = (r: Row & { sla?: unknown }, n: number) => {
    if (r.sla) return `Kept slot: one of the 3 issues furthest past SLA, placed after tiers 1 and 2`;
    if (r.tier === 1) return r.key === 'msg:cold_room' ? 'Tier 1, food safety: cold rooms rank first, above supplier batches and 3PLs'
      : r.key.startsWith('lot:') ? 'Tier 1, food safety: a bad batch, ranked after cold rooms and above the 3PL'
      : 'Tier 1: one cause across several ClubHouses, ranked after food safety';
    return `Tier ${r.tier}: ${n === 0 ? 'top of the queue' : 'ranked below every higher tier, whatever its rupees'}`;
  };
  const queue = [...head, ...reserved, ...rest].slice(0, 12).map((r, n) => ({ ...r, why: [rankLine(r as Row & { sla?: unknown }, n), ...r.why] }));

  // ---- city
  const orders7 = ch.reduce((a, c) => a + c.promise.n, 0);
  const on30 = ch.reduce((a, c) => a + (c.promise.on30 || 0) * c.promise.n, 0) / (orders7 || 1);
  const wastage = ch.reduce((a, c) => a + c.inventory.wastage, 0);
  const lost = ch.reduce((a, c) => a + c.inventory.lostSales, 0);
  const refunds = ch.reduce((a, c) => a + c.inventory.byCause.refund, 0), writtenOff = wastage - refunds;
  const ridersCity = E.riders(x);
  const city = { orders7, ordersPerDay: Math.round(orders7 / C.windowDays), on30, wastage, writtenOff, refunds, lost,
    writeOffPct: ch.reduce((a, c) => a + c.inventory.woFreshRs, 0) / (ch.reduce((a, c) => a + c.inventory.sentFreshRs, 0) || 1),
    penalty: ridersCity.reduce((a, r) => a + r.penalty, 0), openIssues: open.length, breached: breached.length };

  return { db, D, C, x, asOf, ch, city, flags, queue, issues, open, breached, msgClusters, riders: ridersCity, suppliers: E.suppliers(x),
    launches: db.launches.map(l => ({ ...l, ...E.launch(x, l) })), chName, sku, sup, partner, hoursOpen, win: x.win };
}
export function stageLabel(C: Config, id: string) { return C.launchStages.find(s => s.id === id)?.label || id; }
export function fmtDate(d: string) { return new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }); }
export const hh = (h: number) => String(h % 24).padStart(2, '0') + ':00';
export { inWin, daysBetween };

// delivered streets for the map: share under 30 min per grid cell in the window
export function cellStats(v: ReturnType<typeof getEngine>, ch?: string, filter?: (o: import('./data').Order) => boolean, minN = 5) {
  const m = new Map<number, { n: number; ok: number }>();
  const os = ch ? v.D.ordersBy.get(ch) || [] : v.D.orders;
  for (const o of os) {
    if (!inWin(o.date, v.win) || (filter && !filter(o))) continue;
    let e = m.get(o.cell); if (!e) m.set(o.cell, (e = { n: 0, ok: 0 }));
    e.n++; if (E.total(o) <= 30) e.ok++;
  }
  return [...m.entries()].filter(([, e]) => e.n >= minN).map(([i, e]) => ({ lat: v.db.cells[i][0], lon: v.db.cells[i][1], v: e.ok / e.n, n: e.n }));
}
// marker links open that place's row in the list beside the map
export function mapPoints(v: ReturnType<typeof getEngine>, href: (id: string) => string = id => `/clubhouses?ch=${id}#${id}`) {
  return v.ch.map(c => ({ id: c.id, name: c.name, lat: c.lat, lon: c.lon, band: c.health.band, label: c.id.slice(2), href: href(c.id) }));
}
export function launchPoints(v: ReturnType<typeof getEngine>) {
  return v.db.launches.map(l => ({ id: l.id, name: l.name, lat: l.lat, lon: l.lon, band: null, label: l.id, href: `/launches?l=${l.id}#${l.id}` }));
}
