import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { data, type Db } from '../src/lib/data';
import { DEFAULT_CONFIG } from '../src/lib/config';
import { ctx } from '../src/lib/engine/core';
import { report } from '../src/lib/engine/report';

const root = path.resolve(__dirname, '..');
const db = JSON.parse(fs.readFileSync(path.join(root, 'data/seed/db.seed.json'), 'utf8')) as Db;
const want = JSON.parse(fs.readFileSync(path.join(root, '../reference/acceptance.json'), 'utf8'));
const got = JSON.parse(JSON.stringify(report(ctx(data(db), DEFAULT_CONFIG, db.meta.seed_as_of))));

// walk every value the Python reference wrote; TS may carry extra fields for the UI
function diff(a: unknown, b: unknown, p: string, out: string[]) {
  if (b === null || typeof b !== 'object') {
    if (typeof b === 'number' && typeof a === 'number') {
      const s = String(b), dec = s.includes('.') ? s.split('.')[1].length : 0;
      const tol = Number.isInteger(b) ? 1 : dec <= 1 ? 0.051 : 1.01e-4;   // rupees +-1 (rounding), 1-dp values, ratios to 4 dp
      if (Math.abs(a - b) > tol) out.push(`${p}: ts ${a} vs py ${b}`);
    } else if (a !== b) out.push(`${p}: ts ${JSON.stringify(a)} vs py ${JSON.stringify(b)}`);
    return;
  }
  if (Array.isArray(b)) {
    if (!Array.isArray(a) || a.length !== b.length) { out.push(`${p}: length ts ${Array.isArray(a) ? a.length : 'n/a'} vs py ${b.length}`); return; }
    b.forEach((v, i) => diff(a[i], v, `${p}[${i}]`, out)); return;
  }
  for (const k of Object.keys(b as object)) diff((a as Record<string, unknown> | undefined)?.[k], (b as Record<string, unknown>)[k], `${p}.${k}`, out);
}

describe('engine matches the Python reference at seed_as_of', () => {
  for (const sec of ['clubhouses', 'riders', 'suppliers', 'flags', 'launches', 'today']) {
    it(sec, () => { const out: string[] = []; diff(got[sec], want[sec], sec, out); expect(out.slice(0, 15)).toEqual([]); });
  }
});

describe('story checks (SPEC acceptance)', () => {
  it('paneer lot raises exactly one supplier flag naming 3 ClubHouses', () => {
    const f = got.flags.lots; expect(f.length).toBe(1); expect(f[0].chs).toEqual(['CH01', 'CH03', 'CH05']);
  });
  it('Partner B peak no-show flag names CH01, CH05, CH06', () => { expect(got.flags.partners.map((f: { chs: string[] }) => f.chs)).toEqual([['CH01', 'CH05', 'CH06']]); });
  it('leafy greens over-order at Narsingi and Tellapur', () => {
    const f = got.flags.overOrder.find((x: { cat: string }) => x.cat === 'Leafy greens'); expect(f.chs).toEqual(['CH02', 'CH07']);
  });
  it('launch stuck at licences ranks in Today with days over', () => {
    const r = got.today.find((t: { key: string }) => t.key === 'launch:L02'); expect(r.over).toBeGreaterThan(0);
  });
  it('wastage by cause sums to the ClubHouse total', () => {
    for (const c of Object.values(got.clubhouses) as { inventory: { byCause: Record<string, number>; wastage: number } }[]) {
      const b = c.inventory.byCause; const s = b.am + b.mid + b.pm + b.damage + b.refund; expect(Math.abs(s - c.inventory.wastage)).toBeLessThanOrEqual(2);
      // groups add up to the ClubHouse: every rupee written off sits in exactly one group and one subcategory
      const g = Object.values((c.inventory as unknown as { byGroup: Record<string, { writtenOff: number; subs: Record<string, { writtenOff: number }> }> }).byGroup);
      expect(Math.abs(g.reduce((a, x) => a + x.writtenOff, 0) - (b.am + b.mid + b.pm + b.damage))).toBeLessThanOrEqual(4);
      for (const x of g) expect(Math.abs(Object.values(x.subs).reduce((a, y) => a + y.writtenOff, 0) - x.writtenOff)).toBeLessThanOrEqual(6);
    }
  });
});
