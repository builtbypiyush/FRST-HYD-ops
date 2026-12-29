import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, pct, rs } from '@/lib/selectors';
import { Card, PageHeader, Chip, toneOf } from '@/components/ui';

export const dynamic = 'force-dynamic';
export default async function Quality() {
  const v = getEngine(await getDb()), C = v.C;
  const lots = v.flags.filter(f => f.kind === 'Supplier batch');
  return <>
    <PageHeader eyebrow="Quality and cold chain · last 7 days" title={lots.length ? `${lots[0].title}. ${lots.length > 1 ? `${lots.length - 1} more batch${lots.length > 2 ? 'es' : ''} failing too.` : 'Hold it everywhere before it reaches more customers.'}` : 'No supplier batch is failing at more than one ClubHouse.'} sub="Inbound QC by supplier and batch, time chilled orders spend out of the cold, and refunds customers ask for. A batch failing at two or more ClubHouses is held everywhere." />
    <Card title="Supplier batches failing at more than one ClubHouse" sub={`${lots.length}`}>
      {lots.length ? lots.map(f => <div key={f.key} style={{ marginBottom: 8 }}><Chip tone="bad">Hold</Chip> <Link href={`/patterns/${encodeURIComponent(f.key)}`} prefetch={false}><b>{f.title}</b></Link>
        <div className="muted" style={{ fontSize: 13 }}>{f.why.join(' · ')} · {rs(f.rs)} lost (rejected units at cost, refunds at price)</div></div>) : <p className="muted">No batch failing at two or more ClubHouses this week.</p>}
      <p className="read">Rule: same supplier and item, {pct(C.lotRejectShare, 0)}+ rejected (at least {C.lotMinRejected} units) at {C.lotFlagClubhouses}+ ClubHouses within {C.lotFlagDays} days.</p>
    </Card>
    <div className="grid g2">
      <Card title="By ClubHouse">
        <div className="tw"><table><thead><tr><th>ClubHouse</th><th className="n">Inbound reject</th><th className="n">Cold chain over {C.coldDwellMin}m</th><th className="n">Refunds /100</th></tr></thead>
          <tbody>{v.ch.map(h => <tr key={h.id}><td>{h.name}</td><td className="n">{pct(h.quality.qcReject)}</td><td className="n">{pct(h.quality.coldBreach)}</td>
            <td className={`n tx-${toneOf('lower', h.quality.refundsPer100, C.health.quality.good, C.health.quality.bad)}`}>{h.quality.refundsPer100?.toFixed(2)}</td></tr>)}</tbody></table></div>
        <p className="read">Cold chain: minutes a chilled order spends from QC to the door, counting the wait for a rider. Above {C.coldDwellMin} minutes dairy is at risk in Hyderabad heat.</p></Card>
      <Card title="By supplier" sub="inbound QC, last 7 days">
        <div className="tw"><table><thead><tr><th>Supplier</th><th className="n">Batches</th><th className="n">Units</th><th className="n">Rejected</th></tr></thead>
          <tbody>{v.suppliers.sort((a, b) => b.rate - a.rate).map(s => <tr key={s.sup}><td>{s.name}</td><td className="n">{s.lots}</td><td className="n">{s.qty.toLocaleString('en-IN')}</td><td className={`n ${s.rate > 0.04 ? 'tx-bad' : ''}`}>{pct(s.rate)}</td></tr>)}</tbody></table></div></Card>
    </div>
  </>;
}
