// Turns the columnar JSON store into typed rows with per-ClubHouse indexes.
// Built once per DB object (WeakMap), so pages can call it freely.

export type Cols = { cols: string[]; rows: unknown[][] };
export type Db = {
  meta: { seed_as_of: string; days: number; from: string; isDemo: boolean; city: string; open: number; close: number;
          rain: [string, number][]; seed: number; note: string; rebasedBy?: number; importedAt?: string };
  clubhouses: Clubhouse[]; launches: Launch[]; partners: { id: string; name: string }[];
  suppliers: { id: string; name: string }[]; skus: Sku[]; cells: [number, number, string][];
  orders: Cols; rider_hours: Cols; pick_shifts: Cols; stock: Cols; lots: Cols; counts: Cols; subs: Cols; drops: Cols; messages: Cols;
  issues: Issue[]; flags: FlagRecord[]; outbox: OutboxRow[]; activity: Activity[]; settings: Record<string, unknown>;
};
export type Clubhouse = { id: string; name: string; lat: number; lon: number; status: 'live' | 'ramping'; opened: string; target: number; manager: string };
export type Launch = { id: string; name: string; lat: number; lon: number; stage: string; entered: string;
  gate: { licences: boolean; cold_room: boolean; top_sku_pct: number; roster_pct: number; riders_confirmed: boolean };
  history?: { stage: string; at: string; note?: string }[] };
export type Sku = { id: string; name: string; cat: string; price: number; fresh: boolean; temp: string; shelf: number; sup: string; group: string; sub: string; top: boolean };
export type Order = { id: string; ch: string; date: string; min: number; cell: number; km: number; lines: number; value: number; partner: string;
  pick: number; qc: number; wait: number; ride: number; door: number; eta: number; rain: number; chilled: number; dwell: number; missing: number; wrong: number; subbed: number };
export type RiderHour = { ch: string; date: string; hour: number; partner: string; requested: number; logged: number };
export type PickShift = { ch: string; date: string; shift: string; rostered: number; present: number; picker_hours: number; overtime: number };
export type StockRow = { ch: string; date: string; sku: string; demand: number; sent: number; sold: number; stockout_h: number;
  wo_qc: number; wo_am: number; wo_mid: number; wo_pm: number; wo_damage: number; wo_quality: number };
export type Lot = { lot: string; sup: string; sku: string; ch: string; date: string; qty: number; rejected: number; reason: string };
export type Count = { ch: string; date: string; sku: string; system: number; counted: number };
export type Sub = { id: string; ch: string; cell: number; km: number; items: number };
export type Drop = { ch: string; date: string; sub: string; slot_end: number; at: number; cause: string };
export type Message = { id: string; date: string; hour: number; from: string; ch: string; text: string; order: string };
export type Issue = { id: string; msg: string; type: string; ch: string; owner: string; slaH: number; createdAt: string; status: 'open' | 'resolved';
  resolvedAt?: string; note?: string; source: 'rule' | 'ai'; confidence: number | null; order?: string; summary: string };
export type FlagRecord = { key: string; status: 'new' | 'cleared'; firstAt: string; lastAt: string; alerted?: boolean };
export type OutboxRow = { id: string; at: string; channel: 'slack' | 'telegram' | 'email' | 'whatsapp'; to: string; subject: string; body: string;
  status: 'sent' | 'failed' | 'not_configured'; error?: string; ref?: string };
export type Activity = { at: string; kind: string; text: string; ref?: string };

function rows<T>(t: Cols): T[] {
  const c = t.cols, out: T[] = new Array(t.rows.length);
  for (let i = 0; i < t.rows.length; i++) { const r = t.rows[i], o: Record<string, unknown> = {}; for (let j = 0; j < c.length; j++) o[c[j]] = r[j]; out[i] = o as T; }
  return out;
}
function by<T extends { ch: string }>(xs: T[]) { const m = new Map<string, T[]>(); for (const x of xs) { let a = m.get(x.ch); if (!a) m.set(x.ch, (a = [])); a.push(x); } return m; }

export type Data = ReturnType<typeof build>;
function build(db: Db) {
  const orders = rows<Order>(db.orders), stock = rows<StockRow>(db.stock), lots = rows<Lot>(db.lots), counts = rows<Count>(db.counts);
  const riderHours = rows<RiderHour>(db.rider_hours), pickShifts = rows<PickShift>(db.pick_shifts);
  const subs = rows<Sub>(db.subs), drops = rows<Drop>(db.drops), messages = rows<Message>(db.messages);
  const sku = new Map(db.skus.map(s => [s.id, s]));
  const cityPop = new Map<string, number>();
  for (const r of stock) cityPop.set(r.sku, (cityPop.get(r.sku) || 0) + r.demand);
  return {
    db, orders, stock, lots, counts, riderHours, pickShifts, subs, drops, messages, sku, cityPop,
    ordersBy: by(orders), stockBy: by(stock), lotsBy: by(lots), countsBy: by(counts), riderBy: by(riderHours), shiftsBy: by(pickShifts),
    subsBy: by(subs), dropsBy: by(drops), messagesBy: by(messages),
    rain: new Set(db.meta.rain.map(([d, h]) => `${d}|${h}`)),
  };
}
const memo = new WeakMap<Db, Data>();
export function data(db: Db): Data { let d = memo.get(db); if (!d) memo.set(db, (d = build(db))); return d; }

// ---- dates (plain YYYY-MM-DD strings; never the clock inside the maths)
export function addDays(d: string, n: number) { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
export function daysBetween(a: string, b: string) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
export function window(asOf: string, days: number, endOffset = 0) { const end = addDays(asOf, -endOffset); return { from: addDays(end, -(days - 1)), to: end }; }
export const inWin = (d: string, w: { from: string; to: string }) => d >= w.from && d <= w.to;
