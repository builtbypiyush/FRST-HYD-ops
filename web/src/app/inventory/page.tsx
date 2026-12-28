import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, pct, rs } from '@/lib/selectors';
import { Card, PageHeader, Tile, Explain, Bar, toneOf } from '@/components/ui';

export const dynamic = 'force-dynamic';
const CAUSE: [string, string, string][] = [['expiry', 'Expiry', 'var(--bad)'], ['qc', 'QC reject', 'var(--warn)'], ['damage', 'Damage', 'var(--seq-300)'], ['quality', 'Quality returns', 'var(--seq-700)']];
export default async function Inventory({ searchParams }: { searchParams: Promise<{ ch?: string }> }) {
  const sp = await searchParams; const v = getEngine(await getDb()), C = v.C, H = C.health;
  const sel = v.ch.find(c => c.id === sp.ch) || null;
  const list = sel ? [sel] : v.ch;
  const cats: Record<string, number> = {}; for (const h of list) for (const [k, x] of Object.entries(h.inventory.byCat)) cats[k] = (cats[k] || 0) + x;
  const over = list.flatMap(h => h.inventory.overOrder.map(o => ({ ...o, ch: h }))).sort((a, b) => b.woRs - a.woRs);
  const tot = (k: keyof (typeof v.ch)[number]['inventory']) => list.reduce((a, h) => a + (h.inventory[k] as number), 0);
  return <>
    <PageHeader eyebrow="B3 · Inventory health" title={sel ? `Inventory at ${sel.name}` : 'Availability, wastage, over-ordering and shrinkage'}
      sub="FirstClub wrote off ₹10 Cr of goods in FY26 for failing quality or nearing expiry, against ₹53.9 Cr of materials (Entrackr, Nov 2026): about 18.6% by our calculation, company-wide and in a launch year. In my view it is the biggest lever a City Ops Head holds. The demo city runs at about half that rate."
      right={<div className="seg">{[['', 'All'], ...v.ch.map(c => [c.id, c.name])].map(([id, n]) => <Link key={id} href={id ? `/inventory?ch=${id}` : '/inventory'} prefetch={false} aria-current={(sp.ch || '') === id ? 'true' : undefined}>{n}</Link>)}</div>} />
    <div className="grid g4" style={{ marginBottom: 16 }}>
      <Tile label="Fresh thrown away" value={rs(tot('wastage'))} sub={`${pct(tot('woFreshRs') / (tot('sentFreshRs') || 1))} of fresh sent, at cost`} tone={toneOf('lower', tot('woFreshRs') / (tot('sentFreshRs') || 1), H.wastage.good, H.wastage.bad)} />
      <Tile label="Lost sales" value={rs(tot('lostSales'))} sub="Demand on items that were out, at price" explain={<Explain title="Lost sales" formula="Σ (demand − sold) × price" />} />
      <Tile label="Shrinkage" value={rs(tot('shrink'))} sub="System said it was there, the count said no" />
      <Tile label="Over-ordered items" value={over.length} sub={`Sent more than ${C.overOrderRatio}x what sold on ${C.overOrderDays}+ days`} />
    </div>
    <Card title="Write-offs by cause and ClubHouse" sub="at cost, last 7 days">
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th className="n">Written off</th><th className="n">% of fresh sent</th><th style={{ width: '32%' }}>Cause</th><th className="n">In stock</th><th className="n">Count accuracy</th></tr></thead>
        <tbody>{list.map(h => <tr key={h.id}><td><Link href={`/inventory?ch=${h.id}`} prefetch={false}>{h.name}</Link></td><td className="n">{rs(h.inventory.wastage)}</td>
          <td className={`n tx-${toneOf('lower', h.inventory.writeOffPct, H.wastage.good, H.wastage.bad)}`}>{pct(h.inventory.writeOffPct)}</td>
          <td><Bar parts={CAUSE.map(([k, l, c]) => ({ v: h.inventory.byCause[k], color: c, label: l }))} /></td>
          <td className="n">{pct(h.inventory.availability)}</td><td className={`n ${h.inventory.accuracy != null && h.inventory.accuracy < C.accuracyMin ? 'tx-bad' : ''}`}>{pct(h.inventory.accuracy)}</td></tr>)}</tbody></table></div>
      <div className="legend">{CAUSE.map(([, l, c]) => <span key={l}><i style={{ background: c }} />{l}</span>)}</div>
    </Card>
    <div className="grid g2">
      <Card title="By category" sub="written off at cost">
        <table><tbody>{Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, x]) => <tr key={k}><td>{k}</td><td className="n">{rs(x)}</td></tr>)}</tbody></table></Card>
      <Card title="Over-ordered fresh items" sub="fix the par level or forecast">
        {over.length ? <div className="tw"><table><thead><tr><th>Item</th><th>ClubHouse</th><th className="n">Sent a day</th><th className="n">Sold a day</th><th className="n">Thrown away</th></tr></thead>
          <tbody>{over.slice(0, 14).map(o => <tr key={o.ch.id + o.sku}><td>{v.sku(o.sku).name} <span className="muted">{v.sku(o.sku).cat}</span></td><td>{o.ch.name}</td><td className="n">{o.sent}</td><td className="n">{o.sold}</td><td className="n">{rs(o.woRs)}</td></tr>)}</tbody></table></div> : <p className="muted">Nothing over-ordered this week.</p>}
      </Card>
    </div>
  </>;
}
