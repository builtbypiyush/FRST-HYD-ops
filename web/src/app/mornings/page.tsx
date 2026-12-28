import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, pct, rs } from '@/lib/selectors';
import { Card, PageHeader, Tile, Explain } from '@/components/ui';

export const dynamic = 'force-dynamic';
export default async function Mornings({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const sp = await searchParams; const v = getEngine(await getDb()), C = v.C, M = C.mornings;
  const wins = Object.keys(M.windows), w = wins.includes(sp.w || '') ? sp.w! : M.defaultWindow;
  const wc = (M.windows as Record<string, { from: number; to: number; kmh: number; doorMin: number }>)[w];
  const tot = v.ch.reduce((a, h) => { const p = h.mornings.plan[w]; return { drops: a.drops + p.drops, riders: a.riders + p.riders, overlap: a.overlap + p.overlap }; }, { drops: 0, riders: 0, overlap: 0 });
  const hist = v.ch.reduce((a, h) => ({ d: a.d + h.mornings.history.drops, ok: a.ok + (h.mornings.history.onTime || 0) * h.mornings.history.drops }), { d: 0, ok: 0 });
  const causes: Record<string, number> = {}; for (const h of v.ch) for (const [k, x] of Object.entries(h.mornings.history.causes)) causes[k] = (causes[k] || 0) + x;
  return <>
    <PageHeader eyebrow="B6 · Mornings" title="Tomorrow's subscription drops" sub="FirstClub does not publish the Mornings window. One customer review says 4 to 6 am; the default here is 6 to 8 am. Switch it to see riders and overlap with on-demand."
      right={<div className="seg" role="group" aria-label="Delivery window">{wins.map(k => <Link key={k} href={`/mornings?w=${k}`} prefetch={false} aria-current={k === w ? 'true' : undefined}>{k} am</Link>)}</div>} />
    <div className="grid g4" style={{ marginBottom: 16 }}>
      <Tile label="Drops tomorrow" value={tot.drops.toLocaleString('en-IN')} sub={`${pct(M.activeShare, 0)} of subscribers active on a day`} />
      <Tile label="Riders needed" value={tot.riders} sub={`${wc.from}:00 to ${wc.to}:00, ${M.dropsPerRoute} drops a route`}
        explain={<Explain title="Route plan" formula={`routes = ceil(drops ÷ ${M.dropsPerRoute})\nroute time = (2 × avg km + drops × ${M.kmBetweenDrops} km) ÷ ${wc.kmh} km/h + drops × ${wc.doorMin} min at door\nriders = routes × trips needed to fit the window`}>Speeds and door times are assumptions: before 6 am the order is left at the door, after 6 it is handed over.</Explain>} />
      <Tile label="Clash with on-demand" value={tot.overlap} tone={tot.overlap ? 'warn' : 'good'} sub={tot.overlap ? `riders still on routes after quick delivery opens at ${C.quickOpen}:00` : 'routes finish before quick delivery opens'} />
      <Tile label="On time last week" value={pct(hist.ok / (hist.d || 1))} sub={`${hist.d.toLocaleString('en-IN')} drops, by the 08:00 slot end`} />
    </div>
    <Card title="By ClubHouse" sub={`${w} am window`}>
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th className="n">Drops</th><th className="n">Routes</th><th className="n">Route time</th><th className="n">Riders</th><th className="n">Fits window</th><th className="n">Cost a drop</th><th className="n">On time last week</th></tr></thead>
        <tbody>{v.ch.map(h => { const p = h.mornings.plan[w]; return <tr key={h.id}><td>{h.name}</td><td className="n">{p.drops}</td><td className="n">{p.routes}</td><td className="n">{p.routeMin}m</td><td className="n">{p.riders}</td>
          <td className={`n ${p.fits ? '' : 'tx-bad'}`}>{p.fits ? 'yes' : 'no'}</td><td className="n">{rs(p.costPerDrop)}</td><td className="n">{pct(h.mornings.history.onTime)}</td></tr>; })}</tbody></table></div>
    </Card>
    <Card title="Why drops were missed" sub="last 7 days">
      <table><tbody>{Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, x]) => <tr key={k}><td>{k}</td><td className="n">{x}</td></tr>)}</tbody></table>
      <p className="read">"Stock not at ClubHouse" means the first DC run arrived after the route left. That is a supply timing fix, not a rider fix.</p>
    </Card>
  </>;
}
