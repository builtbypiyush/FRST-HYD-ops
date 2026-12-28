import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, pct, hh, fmtDate, cellStats } from '@/lib/selectors';
import { Card, PageHeader, TimeSplit, Hours, toneOf, Explain } from '@/components/ui';
import MapView from '@/components/MapView';

export const dynamic = 'force-dynamic';
export default async function Promise_() {
  const v = getEngine(await getDb()), C = v.C, H = C.health.promise;
  const rain = v.flags.filter(f => f.kind === 'Rain');
  const rainCh = v.ch.filter(c => c.rain.length);
  return <>
    <PageHeader eyebrow="B1 · Promise" title="Under 30 minutes, by ClubHouse and hour" sub="Where the minutes go, which hours run short of riders, and what rain did to the promise." />
    <Card title="By ClubHouse" sub="last 7 days">
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th className="n">Under 30</th><th className="n">Under shown ETA</th><th className="n">Typical</th><th className="n">P90</th><th style={{ width: '34%' }}>Minutes</th><th>Rider-short hours<Explain title="Rider-short hour" formula={`median rider wait ≥ ${C.riderShortWaitMin} min on ≥ ${C.riderShortDays} of ${C.windowDays} days\nriders needed = orders × (2 × ride + door + ${C.handoverMin}) ÷ 60 ÷ ${C.batchFactor} batching\ngap = needed − logged in, on those days`} /></th></tr></thead>
        <tbody>{v.ch.map(h => <tr key={h.id}><td><Link href={`/clubhouses/${h.id}`} prefetch={false}>{h.name}</Link></td>
          <td className={`n tx-${toneOf('higher', h.promise.on30, H.good, H.bad)}`}>{pct(h.promise.on30)}</td><td className="n">{pct(h.promise.onEta)}</td><td className="n">{h.promise.p50}m</td><td className="n">{h.promise.p90}m</td>
          <td><TimeSplit parts={h.promise.parts} /></td>
          <td>{h.promise.short.length ? h.promise.short.map(s => <div key={s.h} className="num" style={{ fontSize: 13 }}>{hh(s.h)} · {s.days}/7 days · {s.gap ? `${s.gap} riders short` : 'riders there, wait from handover'}</div>) : <span className="muted">none</span>}</td></tr>)}</tbody></table></div>
    </Card>
    <Card title="City, by hour" sub="share under 30 min, all ClubHouses">
      <Hours label="City share under 30 min by hour" max={1} rows={v.ch[0].promise.byHour.map((r, i) => { const n = v.ch.reduce((a, c) => a + (c.promise.byHour[i]?.n || 0), 0), ok = v.ch.reduce((a, c) => a + (c.promise.byHour[i]?.on30 || 0) * (c.promise.byHour[i]?.n || 0), 0);
        return { h: r.h, v: n ? ok / n : null, tip: `${hh(r.h)}: ${pct(n ? ok / n : null, 0)} of ${n}`, tone: toneOf('higher', n ? ok / n : null, H.good, H.bad) }; })} />
      <p className="read">The evening peak, 19:00 to 22:00, is where rider supply decides the promise. See <Link href="/riders">Riders and 3PL</Link>.</p>
    </Card>
    <Card title="Rain playbook" sub={rain.length ? `${rain.length} spell this week` : 'no rain this week'}>
      {rainCh.length ? <div className="tw"><table><thead><tr><th>ClubHouse</th><th>Date</th><th className="n">Hour</th><th className="n">Orders</th><th className="n">Under 30</th><th className="n">Rider wait</th></tr></thead>
        <tbody>{rainCh.flatMap(h => h.rain.map(r => <tr key={h.id + r.date + r.h}><td>{h.name}</td><td>{fmtDate(r.date)}</td><td className="n">{hh(r.h)}</td><td className="n">{r.n}</td><td className={`n tx-${toneOf('higher', r.on30, 0.9, C.rainBreachOn30)}`}>{pct(r.on30, 0)}</td><td className="n">{r.wait}m</td></tr>))}</tbody></table></div> : <p className="muted">No rain spells in the window.</p>}
      <p className="read"><b>When rain starts:</b> stretch the shown ETA by 10 minutes for drops beyond 3 km, ask each 3PL for 20% more riders for the next 3 hours, pause the farthest ring if rider wait passes 10 minutes, and switch shift leads to dispatching by distance.</p>
      {rain.length ? <MapView height={340} points={v.ch.map(c => ({ id: c.id, name: c.name, lat: c.lat, lon: c.lon, band: c.health.band, label: c.id.slice(2), href: `/clubhouses/${c.id}` }))} cells={cellStats(v, undefined, o => !!o.rain)} legend="Streets delivered during the rain spell, coloured by share under 30 min." /> : null}
    </Card>
  </>;
}
