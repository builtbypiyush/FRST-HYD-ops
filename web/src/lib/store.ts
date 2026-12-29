// The store: big operating tables (orders, stock, lots...) come from the seed file or an import;
// the small mutable state (issues, flags, outbox, activity, settings, launches, meta) is one JSON blob.
// Local: data/db.json. On Netlify: a Netlify Blobs store (no keys needed inside Netlify).
// Only API routes call mutate(); pages only read.
import fs from 'node:fs';
import path from 'node:path';
import type { Db } from './data';
import { addDays, daysBetween } from './data';
import { seedIssues } from './ingest';

const ROOT = process.cwd();
const SEED = path.join(ROOT, 'data', 'seed', 'db.seed.json');
const LOCAL = path.join(ROOT, 'data', 'db.json');
const MUTABLE = ['issues', 'flags', 'outbox', 'activity', 'settings', 'launches', 'meta'] as const;
type State = Pick<Db, (typeof MUTABLE)[number]> & { version: number; offset: number };

const g = globalThis as unknown as { __fcBig?: { key: string; db: Db }; __fcState?: { at: number; s: State }; __fcChain?: Promise<unknown> };

const useBlobs = () => !!(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT || process.env.DEPLOY_ID);
const T0 = Date.now(), log = (m: string) => console.log(`[store +${Date.now() - T0}ms] ${m}`);
// a Blobs call that hangs must not hang the page: give up after a few seconds and serve the in-memory state
function within<T>(p: Promise<T>, ms: number, what: string): Promise<T | null> {
  let t: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([p, new Promise<null>(res => { t = setTimeout(() => { log(`${what} timed out after ${ms}ms`); res(null); }, ms); })])
    .catch(e => { log(`${what} failed: ${(e as Error).message}`); return null; })
    .finally(() => clearTimeout(t));
}
// eventual reads: the first strong read on a cold function took 5 to 10 s on Netlify, while writes took ~70 ms.
// A demo can live with another instance seeing a change up to a minute late; this instance keeps its own write in memory.
async function blobStore() { const { getStore } = await import('@netlify/blobs'); return getStore({ name: 'firstclub-ops' }); }

// ---- big tables, read once per process and shifted by the demo offset
function loadBig(offset: number) {
  const key = 'seed:' + offset;
  if (g.__fcBig?.key === key) return g.__fcBig.db;
  log('reading seed ' + SEED);
  const raw = JSON.parse(fs.readFileSync(SEED, 'utf8')) as Db;
  log('seed parsed');
  if (offset) shiftDates(raw, offset);
  g.__fcBig = { key, db: raw };
  return raw;
}
const DATE_TABLES: [keyof Db, string][] = [['orders', 'date'], ['rider_hours', 'date'], ['pick_shifts', 'date'], ['stock', 'date'], ['lots', 'date'], ['counts', 'date'], ['drops', 'date'], ['messages', 'date']];
function shiftDates(db: Db, n: number) {
  for (const [t, c] of DATE_TABLES) {
    const tb = db[t] as { cols: string[]; rows: unknown[][] }, j = tb.cols.indexOf(c);
    const memo = new Map<string, string>();
    for (const r of tb.rows) { const d = r[j] as string; let v = memo.get(d); if (!v) memo.set(d, (v = addDays(d, n))); r[j] = v; }
  }
  db.meta = { ...db.meta, seed_as_of: addDays(db.meta.seed_as_of, n), from: addDays(db.meta.from, n), rain: db.meta.rain.map(([d, h]) => [addDays(d, n), h] as [string, number]) };
  db.clubhouses = db.clubhouses.map(c => ({ ...c, opened: addDays(c.opened, n) }));
  db.launches = db.launches.map(l => ({ ...l, entered: addDays(l.entered, n) }));
}

function freshState(offset: number): State {
  const big = loadBig(offset);
  const s: State = { version: 1, offset, meta: { ...big.meta, rebasedBy: offset }, launches: structuredClone(big.launches),
    issues: [], flags: [], outbox: [], activity: [{ at: big.meta.seed_as_of + 'T06:00', kind: 'reset', text: 'Demo data loaded' }], settings: {} };
  s.issues = seedIssues({ ...big, ...s } as unknown as Db);
  return s;
}

async function readState(): Promise<State> {
  if (g.__fcState && Date.now() - g.__fcState.at < (useBlobs() ? 3000 : 600_000)) return g.__fcState.s;
  let s: State | null = null;
  if (useBlobs()) { s = (await within(blobStore().then(st => st.get('state', { type: 'json' })), 3000, 'blob read')) as State | null; log('state read from blobs: ' + (s ? 'found' : 'none')); }
  else if (fs.existsSync(LOCAL)) s = JSON.parse(fs.readFileSync(LOCAL, 'utf8'));
  if (!s) { s = g.__fcState?.s || freshState(0); log('fresh state built'); await writeState(s); }
  // same version as the copy in memory: keep that object, so the engine built for it is reused
  if (g.__fcState && s.version === g.__fcState.s.version && s.offset === g.__fcState.s.offset) s = g.__fcState.s;
  g.__fcState = { at: Date.now(), s };
  return s;
}
async function writeState(s: State) {
  if (useBlobs()) { await within(blobStore().then(st => st.setJSON('state', s)), 5000, 'blob write'); log('state written'); }
  else { fs.mkdirSync(path.dirname(LOCAL), { recursive: true }); fs.writeFileSync(LOCAL + '.tmp', JSON.stringify(s)); renameRetry(LOCAL + '.tmp', LOCAL); }
  g.__fcState = { at: Date.now(), s };
}
function renameRetry(a: string, b: string) { for (let i = 0; ; i++) { try { fs.renameSync(a, b); return; } catch (e) { if (i > 5) throw e; } } }

const dbCache = new WeakMap<State, Db>();
export async function getDb(): Promise<Db> {
  const s = await readState();
  let db = dbCache.get(s);
  if (!db) { const big = loadBig(s.offset); db = { ...big, ...s, meta: s.meta } as unknown as Db; dbCache.set(s, db); }
  return db;
}

// serialised writes; fn changes the state copy in place
export async function mutate(fn: (s: State, db: Db) => void | Promise<void>) {
  const run = async () => {
    g.__fcState = undefined;
    const s = structuredClone(await readState());
    const db = { ...loadBig(s.offset), ...s, meta: s.meta } as unknown as Db;
    await fn(s, db);
    s.version++;
    await writeState(s);
    return s;
  };
  const p = (g.__fcChain || Promise.resolve()).then(run, run);
  g.__fcChain = p.catch(() => undefined);
  return p;
}

// Reset demo: shift every date so the last day of data is yesterday (whole days), rebuild state
export async function resetDemo(today: string) {
  const big = JSON.parse(fs.readFileSync(SEED, 'utf8')) as Db;
  const offset = Math.max(0, daysBetween(big.meta.seed_as_of, addDays(today, -1)));
  const s = freshState(offset);
  await writeState(s);
  return s;
}
export type { State };
