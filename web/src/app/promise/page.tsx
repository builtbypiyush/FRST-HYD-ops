import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, pct, hh, fmtDate, cellStats } from '@/lib/selectors';
import { Card, PageHeader, TimeSplit, SplitLegend, Hours, toneOf, Explain } from '@/components/ui';
import MapView from '@/components/MapView';

export const dynamic = 'force-dynamic';
export default async function Promise_() {
  const v = getEngine(await getDb()), C = v.C, H = C.health.promise;
  const rain = v.flags.filter(f => f.kind === 'Rain');
  const rainCh = v.ch.filter(c => c.rain.length);
  return <>
    <PageHeader eyebrow="B1 · Promise" title="Under 30 minutes, by ClubHouse and hour" sub="Where the minutes go, which hours run short of riders, and what rain did to the promise." />
    <Card title="By ClubHouse" sub="last 7 days">
      <SplitLegend />
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th className="n">Under 30</th><th className="n">Under shown ETA</th><th className="n">Typical</th><th className="n">P90</th><th style={{ width: '34%' }}>Minutes</th><th>Rider-short hours<Explain title="Rider-short hour" formula={`median rider wait ≥ ${C.riderShortWaitMin} min on ≥ ${C.riderShortDays} of ${C.windowDays} days\nriders needed = orders × (2 × ride + door + ${C.handoverMin}) ÷ 60 ÷ ${C.batchFactor} batching\ngap = needed − logged in, on those days`} /></th></tr></thead>
        <tbody>{v.ch.map(h => <tr key={h.id}><td><Link href={`/clubhouses/${h.id}`} prefetch={false}>{h.name}</Link></td>
          <td className={`n tx-${toneOf('higher', h.promise.on30, H.good, H.bad)}`}>{pct(h.promise.on30)}</td><td className="n">{pct(h.promise.onEta)}</td><td className="n">{h.promise.p50}m</td><td className="n">{h.promise.p90}m</td>
          <td style={{ minWidth: 260 }}><TimeSplit compact parts={h.promise.parts} /></td>
          <td>{h.promise.short.length ? h.promise.short.map(s => <div key={s.h} className="num" style={{ fontSize: 13 }}>{hh(s.h)} · {s.days}/7 days · {s.gap ? `${s.gap} rider${s.gap > 1 ? 's' : ''} short` : 'riders there, wait from handover'}</div>) : <span className="muted">none</span>}</td></tr>)}</tbody></table></div>
    </Card>
    <Card title="City, by hour" sub="share under 30 min, all ClubHouses">
      <Hours label="City share under 30 min by hour" max={1} rows={v.ch[0].promise.byHour.map((r, i) => { const n = v.ch.reduce((a, c) => a + (c.promise.byHour[i]?.n || 0), 0), ok = v.ch.reduce((a, c) => a + (c.promise.byHour[i]?.on30 || 0) * (c.promise.byHour[i]?.n || 0), 0);
        return { h: r.h, v: n ? ok / n : null, tip: `${hh(r.h)}: ${pct(n ? ok / n : null, 0)} of ${n}`, tone: toneOf('higher', n ? ok / n : null, H.good, H.bad) }; })} />
      <p className="read">The evening peak, 19:00 to 22:00, is where rider supply decides the promise. See <Link href="/riders">Riders and 3PL</Link>.</p>
    </Card>
    <Card title="Rain playbook" sub={rain.length ? `${rain.length} spell this week` : 'no rain this week'}>
      {rainCh.length ? (() => { const hrs = [...new Set(rainCh.flatMap(h => h.rain.map(r => r.h)))].sort((a, b) => a - b); const day = rainCh[0].rain[0].date;
        return <div className="tw"><table><thead><tr><th>ClubHouse <span className="muted">{fmtDate(day)}</span></th>{hrs.map(x => <th key={x} className="n">{hh(x)}</th>)}<th className="n">Worst rider wait</th></tr></thead>
        <tbody>{rainCh.map(h => <tr key={h.id}><td>{h.name}</td>{hrs.map(x => { const r = h.rain.find(r => r.h === x); return <td key={x} className={`n ${r ? `tx-${toneOf('higher', r.on30, 0.9, C.rainBreachOn30)}` : ''}`} title={r ? `${r.n} orders, rider wait ${r.wait} min` : ''}>{r ? pct(r.on30, 0) : '-'}</td>; })}
          <td className="n">{Math.max(...h.rain.map(r => r.wait))}m</td></tr>)}</tbody></table>
        <p className="read" style={{ fontSize: 13 }}>Share of orders under 30 min in each rain hour. Red is below {pct(C.rainBreachOn30, 0)}.</p></div>; })() : <p className="muted">No rain spells in the window.</p>}
      <p className="read"><b>When rain starts:</b> stretch the shown ETA by 10 minutes for drops beyond 3 km, ask each 3PL for 20% more riders for the next 3 hours, pause the farthest ring if rider wait passes 10 minutes, and switch shift leads to dispatching by distance.</p>
      {rain.length ? <MapView height={340} points={v.ch.map(c => ({ id: c.id, name: c.name, lat: c.lat, lon: c.lon, band: c.health.band, label: c.id.slice(2), href: `/clubhouses/${c.id}` }))} cells={cellStats(v, undefined, o => !!o.rain, 1)} legend="Every street delivered to during the rain spell (3 hours, so most have 1 or 2 orders), coloured by share under 30 min." /> : null}
    </Card>
  </>;
}
