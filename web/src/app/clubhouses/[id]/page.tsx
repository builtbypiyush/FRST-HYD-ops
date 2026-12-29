import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/lib/store';
import { getEngine, pct, rs, hh, cellStats, fmtDate } from '@/lib/selectors';
import { Card, PageHeader, Tile, BandChip, Explain, TimeSplit, Hours, toneOf, Chip } from '@/components/ui';
import MapView from '@/components/MapView';
import { TAXONOMY, type IssueType } from '@/lib/taxonomy';

export const dynamic = 'force-dynamic';
export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const v = getEngine(await getDb()), C = v.C;
  const h = v.ch.find(c => c.id === id); if (!h) notFound();
  const H = C.health, comps = h.health.comps;
  const open = v.open.filter(i => i.ch === id);
  const flags = v.flags.filter(f => f.chs.includes(id));
  const money = [['Opening QC (overnight decay)', h.inventory.byCause.am], ['Midday sweep', h.inventory.byCause.mid], ['Closing QC (won’t last, or dated)', h.inventory.byCause.pm], ['Floor damage', h.inventory.byCause.damage], ['Quality refunds', h.inventory.byCause.refund], ['Count gap at weekly count', h.inventory.shrink], ['Lost sales, out of stock', h.inventory.lostSales], ['Rejected at the door (charged back)', h.inventory.byCause.door]] as [string, number][];
  return <>
    <PageHeader eyebrow={`ClubHouse ${h.id} · opened ${fmtDate(h.opened)}${h.status === 'ramping' ? ', still below target' : ''} · manager ${h.manager}`} title={h.name} sub={<><BandChip band={h.health.band} score={h.health.score} /> <span className="muted">7-day health</span></>} />
    <div className="grid g4" style={{ marginBottom: 16 }}>
      <Tile label="Under 30 min" value={pct(h.promise.on30)} tone={toneOf('higher', h.promise.on30, C.on30Tone.good, C.on30Tone.bad)} sub={`P90 ${h.promise.p90} min · ${h.promise.n} orders`}
        explain={<Explain title="Promise component" formula={`clamp((${pct(h.promise.on30)} − ${pct(H.promise.bad, 0)}) ÷ (${pct(H.promise.good, 0)} − ${pct(H.promise.bad, 0)}), 0, 1) = ${comps?.promise}\n× weight ${H.promise.w}`} />} />
      <Tile label="Top items in stock" value={pct(h.inventory.availability)} tone={toneOf('higher', h.inventory.availability, H.availability.good, H.availability.bad)} sub={`${rs(h.inventory.lostSales)} lost sales`}
        explain={<Explain title="Availability" formula={`Σ open hours in stock × city demand ÷ Σ open hours × city demand\nover the top 300 items\ncomponent = ${comps?.availability}`} />} />
      <Tile label="Fresh thrown away" value={pct(h.inventory.writeOffPct)} tone={toneOf('lower', h.inventory.writeOffPct, H.wastage.good, H.wastage.bad)} sub={`${rs(h.inventory.wastage - h.inventory.byCause.refund)} written off at cost`}
        explain={<Explain title="Wastage" formula={`${rs(h.inventory.woFreshRs)} written off ÷ ${rs(h.inventory.sentFreshRs)} fresh sent = ${pct(h.inventory.writeOffPct)}\ncomponent = ${comps?.wastage}`} />} />
      <Tile label="Orders picked right" value={pct(h.pickfloor.ordersRight)} tone={toneOf('higher', h.pickfloor.ordersRight, H.picking.good, H.picking.bad)} sub={`${h.pickfloor.badOrders} orders with a missing or wrong item`}
        explain={<Explain title="Picking" formula={`1 − ${h.pickfloor.badOrders} ÷ ${h.pickfloor.orders}\ncomponent = ${comps?.picking}`} />} />
    </div>
    {flags.length ? <Card title="Part of a wider problem">{flags.map(f => <p key={f.key} style={{ margin: '4px 0' }}><Chip tone="bad">{f.kind}</Chip> <Link href={`/patterns/${encodeURIComponent(f.key)}`} prefetch={false}>{f.title}</Link></p>)}</Card> : null}
    <div className="grid g2">
      <Card title="Where the minutes go" sub="average order"><TimeSplit parts={h.promise.parts} />
        <p className="read">Hours short of riders at the ClubHouse: {h.promise.short.length ? h.promise.short.map(s => `${hh(s.h)} on ${s.days} of 7 days${s.gap ? `, ${s.gap} ${s.gap === 1 ? 'rider' : 'riders'} short` : ''}`).join('; ') : 'none this week'}.</p></Card>
      <Card title="Money lost this week" sub="by cause, at cost">
        <table><tbody>{money.map(([l, x]) => <tr key={l}><td>{l}</td><td className="n">{rs(x)}</td></tr>)}</tbody></table>
        <p className="read">Lost sales are at selling price; write-offs at cost ({C.costRatio * 100}% of price, assumption).</p></Card>
    </div>
    <Card title="Under 30 min by hour" sub="last 7 days">
      <Hours label="Share under 30 minutes by hour" min={0.5} max={1} fmt={n => `${Math.round(n * 100)}%`} target={C.on30Tone.good} targetLabel={`target ${pct(C.on30Tone.good, 0)}`} rows={h.promise.byHour.map(r => ({ h: r.h, v: r.on30, tip: `${hh(r.h)}: ${pct(r.on30, 0)} of ${r.n}`, tone: toneOf('higher', r.on30, C.on30Tone.good, C.on30Tone.bad) }))} /></Card>
    <Card title="Delivered streets"><MapView height={360} points={[{ id: h.id, name: h.name, lat: h.lat, lon: h.lon, band: h.health.band, label: h.id.slice(2), href: '#' }]} cells={cellStats(v, h.id)} /></Card>
    <div className="grid g2">
      <Card title="Riders by partner">
        <div className="tw"><table><thead><tr><th>Partner</th><th className="n">No-show</th><th className="n">Peak no-show</th><th className="n">Below contract (riders)</th><th className="n">To claim</th></tr></thead>
          <tbody>{h.riders.map(r => <tr key={r.partner}><td>{r.name}</td><td className="n">{pct(r.noShow)}</td><td className="n">{pct(r.peakNoShow)}</td><td className="n">{r.ridersShort}</td><td className="n">{r.penalty ? rs(r.penalty) : '-'}</td></tr>)}</tbody></table></div></Card>
      <Card title="Quality and floor">
        <table><tbody>
          <tr><td>Inbound QC reject</td><td className="n">{pct(h.quality.qcReject)}</td></tr>
          <tr><td>Chilled orders out of cold over {C.coldDwellMin} min</td><td className="n">{pct(h.quality.coldBreach)}</td></tr>
          <tr><td>Quality refunds per 100 orders</td><td className="n">{h.quality.refundsPer100?.toFixed(2)}</td></tr>
          <tr><td>Lines picked per picker-hour</td><td className="n">{h.pickfloor.linesPerHour}</td></tr>
          <tr><td>Shifts filled</td><td className="n">{pct(h.pickfloor.shiftFill)}</td></tr>
          <tr><td>Stock count accuracy</td><td className="n">{pct(h.inventory.accuracy)}</td></tr>
          <tr><td>Mornings on time</td><td className="n">{pct(h.mornings.history.onTime)}</td></tr>
        </tbody></table></Card>
    </div>
    <Card title="Open issues" sub={`${open.length}`}>
      {open.length ? <div className="tw"><table><tbody>{open.slice(0, 12).map(i => <tr key={i.id}><td className="num muted">{i.id}</td><td>{TAXONOMY[i.type as IssueType].label}</td><td>{i.summary}</td><td className="n">{Math.round(v.hoursOpen(i))}h / {i.slaH}h</td></tr>)}</tbody></table></div> : <p className="muted">None open.</p>}
      <p className="read"><Link href={`/issues?ch=${id}`}>All issues for {h.name}</Link></p></Card>
  </>;
}
