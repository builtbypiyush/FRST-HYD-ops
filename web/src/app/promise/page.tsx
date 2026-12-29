import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, pct, hh, fmtDate, cellStats, mapPoints } from '@/lib/selectors';
import { Card, TimeSplit, SplitLegend, Hours, toneOf } from '@/components/ui';
import { Atlas, Item, KV } from '@/components/Atlas';
import MapView from '@/components/MapView';

export const dynamic = 'force-dynamic';
export default async function Promise_({ searchParams }: { searchParams: Promise<{ ch?: string }> }) {
  const { ch: sel } = await searchParams;
  const v = getEngine(await getDb()), C = v.C;
  const rain = v.flags.filter(f => f.kind === 'Rain');
  const rainCh = v.ch.filter(c => c.rain.length);
  const cityOn = v.city.on30, worst = [...v.ch].sort((a, b) => (a.promise.on30 ?? 1) - (b.promise.on30 ?? 1))[0];
  const ws = [...worst.promise.short].sort((a, b) => b.days - a.days || (b.gap || 0) - (a.gap || 0))[0];
  const big = (p: Record<string, number> | null) => p ? Object.entries(p).sort((a, b) => b[1] - a[1])[0] : null;
  const NAMES: Record<string, string> = { pick: 'picking', qc: 'QC and packing', wait: 'waiting for a rider', ride: 'the ride', door: 'the gate and door' };
  const lead = `${pct(cityOn)} of Hyderabad orders land in 30 minutes. ${worst.name} is lowest at ${pct(worst.promise.on30)}${ws ? `, and runs short of riders at ${hh(ws.h)} on ${ws.days} of 7 days` : ''}.`;
  return <Atlas map={<MapView points={mapPoints(v, id => `/promise?ch=${id}#${id}`)} cells={cellStats(v)} lines={[C.on30Tone.good, C.on30Tone.bad]}
      legend={`Each dot is a street, coloured by its share of orders under 30 min this week. Green ${pct(C.on30Tone.good, 0)}+, red at ${pct(C.on30Tone.bad, 0)} or below.`} />}
    below={<>
    <Card title="City, by hour" sub="share under 30 min, all ClubHouses">
      <Hours label="City share under 30 min by hour" min={0.7} max={1} fmt={n => `${Math.round(n * 100)}%`} values target={C.on30Tone.good} targetLabel={`target ${pct(C.on30Tone.good, 0)}`} rows={v.ch[0].promise.byHour.map((r, i) => { const n = v.ch.reduce((a, c) => a + (c.promise.byHour[i]?.n || 0), 0), ok = v.ch.reduce((a, c) => a + (c.promise.byHour[i]?.on30 || 0) * (c.promise.byHour[i]?.n || 0), 0);
        return { h: r.h, v: n ? ok / n : null, tip: `${hh(r.h)}: ${pct(n ? ok / n : null, 0)} of ${n}`, tone: toneOf('higher', n ? ok / n : null, C.on30Tone.good, C.on30Tone.bad) }; })} />
      {(() => { const low = v.ch[0].promise.byHour.map((r, i) => { const n = v.ch.reduce((a, c) => a + (c.promise.byHour[i]?.n || 0), 0), ok = v.ch.reduce((a, c) => a + (c.promise.byHour[i]?.on30 || 0) * (c.promise.byHour[i]?.n || 0), 0); return { h: r.h, v: n ? ok / n : 1 }; }).filter(r => r.v <= C.on30Tone.bad);
        return <p className="read">{low.length ? <>Red hours ({low.map(r => hh(r.h)).join(', ')}) are the evening rush, where rider supply decides the promise. See <Link href="/riders">Riders and 3PL</Link>.</> : 'No hour falls to the red line this week.'}</p>; })()}
    </Card>
    <Card title="Rain playbook" sub={rain.length ? `${rain.length} spell this week` : 'no rain this week'}>
      {rainCh.length ? (() => { const hrs = [...new Set(rainCh.flatMap(h => h.rain.map(r => r.h)))].sort((a, b) => a - b); const day = rainCh[0].rain[0].date;
        return <div className="tw"><table><thead><tr><th>ClubHouse <span className="muted">{fmtDate(day)}</span></th><th className="n">Whole spell</th>{hrs.map(x => <th key={x} className="n">{hh(x)}</th>)}<th className="n">Worst rider wait</th></tr></thead>
        <tbody>{rainCh.map(h => <tr key={h.id}><td>{h.name}</td>{(() => { const n = h.rain.reduce((a, r) => a + r.n, 0), on = h.rain.reduce((a, r) => a + r.on30 * r.n, 0) / (n || 1); return <td className={`n ${on < C.rainBreachOn30 ? 'tx-bad' : ''}`}><b>{pct(on, 0)}</b></td>; })()}{hrs.map(x => { const r = h.rain.find(r => r.h === x); return <td key={x} className="n muted" title={r ? `${r.n} orders, rider wait ${r.wait} min` : ''}>{r ? pct(r.on30, 0) : '-'}</td>; })}
          <td className="n">{Math.max(...h.rain.map(r => r.wait))}m</td></tr>)}</tbody></table>
        <p className="read" style={{ fontSize: 13 }}>Share of orders under 30 min in each rain hour, and over the whole spell weighted by orders. A ClubHouse is flagged when the whole spell is below {pct(C.rainBreachOn30, 0)} (red).</p></div>; })() : <p className="muted">No rain spells in the window.</p>}
      <p className="read"><b>When rain starts:</b> stretch the shown ETA by 10 minutes for drops beyond 3 km, ask each 3PL for 20% more riders for the next 3 hours, pause the farthest ring if rider wait passes 10 minutes, and switch shift leads to dispatching by distance.</p>
      {rain.length ? <MapView height={380} lines={[C.on30Tone.good, C.on30Tone.bad]} points={v.ch.map(c => ({ id: c.id, name: c.name, lat: c.lat, lon: c.lon, band: c.health.band, label: c.id.slice(2), href: `/clubhouses/${c.id}` }))} cells={cellStats(v, undefined, o => !!o.rain, 1)} legend="Every street delivered to during the rain spell (3 hours, so most have 1 or 2 orders), coloured by share under 30 min." /> : null}
    </Card>
    </>}>
    <h1>{lead}</h1>
    <p className="lede">An order is pick, QC and pack, rider wait, ride, then gate and door. Open a ClubHouse to see which slice is eating its minutes and when riders run short.</p>
    <SplitLegend />
    {[...v.ch].sort((a, b) => (a.promise.on30 ?? 1) - (b.promise.on30 ?? 1)).map(h => { const b = big(h.promise.parts);
      return <Item key={h.id} id={h.id} open={h.id === (sel || worst.id)} code={h.id.slice(2)} dot={toneOf('higher', h.promise.on30, C.on30Tone.good, C.on30Tone.bad)} title={h.name}
        sub={`typical ${h.promise.p50} min · P90 ${h.promise.p90} min`} k={pct(h.promise.on30)} ksub="under 30">
        <TimeSplit compact parts={h.promise.parts} />
        <p className="why">{b ? `Biggest slice is ${NAMES[b[0]]}, ${b[1]} min.` : ''} {h.promise.short.length ? `Short of riders at ${h.promise.short.map(s => `${hh(s.h)} (${s.days} of 7 days${s.gap ? `, ${s.gap} short` : ''})`).join(', ')}.` : 'No rider-short hours this week.'}</p>
        <KV rows={[['Under shown ETA', pct(h.promise.onEta)], ['Orders this week', h.promise.n], ['Vs last week', h.prevOn30 != null && h.promise.on30 != null ? `${h.promise.on30 - h.prevOn30 >= 0 ? '+' : ''}${((h.promise.on30 - h.prevOn30) * 100).toFixed(1)} pts` : '-']]} />
        <Link className="more" href={`/clubhouses/${h.id}`} prefetch={false}>Full view of {h.name}</Link>
      </Item>; })}
  </Atlas>;
}
