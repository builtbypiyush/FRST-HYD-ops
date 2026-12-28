import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, pct, rs, cellStats, mapPoints, launchPoints, fmtDate } from '@/lib/selectors';
import { Card, PageHeader, BandChip, toneOf } from '@/components/ui';
import MapView from '@/components/MapView';

export const dynamic = 'force-dynamic';
export default async function ClubHouses() {
  const v = getEngine(await getDb()), C = v.C;
  return <>
    <PageHeader eyebrow="ClubHouses · Hyderabad" title={`${v.ch.length} live, ${v.db.launches.length} in launch`} sub="Each dot is a street block delivered to in the last 7 days, coloured by the share of its orders that arrived in 30 minutes." />
    <Card><MapView points={mapPoints(v)} launches={launchPoints(v)} cells={cellStats(v)} lines={[C.on30Tone.good, C.on30Tone.bad]} legend={`Dots and the Under 30 column use one scale: green ${pct(C.on30Tone.good, 0)}+ under 30 min, amber ${pct(C.on30Tone.bad, 0)} to ${pct(C.on30Tone.good, 0)}, red at ${pct(C.on30Tone.bad, 0)} or below. Markers: ClubHouse health (green ${C.bands.green}+, amber ${C.bands.amber}+, red below). Dashed: launches.`} /></Card>
    <Card title="All ClubHouses">
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th>Status</th><th>Manager</th><th>Health</th><th className="n">Orders a day</th><th className="n">Under 30</th><th className="n">vs last week</th><th className="n">Wastage</th><th className="n">Lost sales</th></tr></thead>
        <tbody>{v.ch.map(h => { const d = h.promise.on30 != null && h.prevOn30 != null ? h.promise.on30 - h.prevOn30 : null;
          return <tr key={h.id}><td><Link href={`/clubhouses/${h.id}`} prefetch={false}>{h.name}</Link> <span className="muted num">{h.id}</span></td><td>{h.status} <span className="muted">since {fmtDate(h.opened)}</span></td><td>{h.manager}</td>
          <td><BandChip band={h.health.band} score={h.health.score} /></td><td className="n">{h.ordersPerDay}</td>
          <td className={`n tx-${toneOf('higher', h.promise.on30, C.on30Tone.good, C.on30Tone.bad)}`}>{pct(h.promise.on30)}</td>
          <td className={`n ${d == null ? '' : d < 0 ? 'tx-bad' : 'tx-good'}`}>{d == null ? '—' : `${d > 0 ? '+' : ''}${(d * 100).toFixed(1)} pts`}</td>
          <td className="n">{rs(h.inventory.wastage)}</td><td className="n">{rs(h.inventory.lostSales)}</td></tr>; })}</tbody></table></div>
    </Card>
  </>;
}
