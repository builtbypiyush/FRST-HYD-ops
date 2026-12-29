import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, pct, rs, cellStats, mapPoints, launchPoints, fmtDate } from '@/lib/selectors';
import { toneOf } from '@/components/ui';
import MapView from '@/components/MapView';
import { Atlas, Item, KV } from '@/components/Atlas';

export const dynamic = 'force-dynamic';
const PART: Record<string, string> = { promise: 'the 30-minute promise', availability: 'items in stock', wastage: 'fresh thrown away', quality: 'quality refunds', picking: 'orders picked right' };
export default async function ClubHouses({ searchParams }: { searchParams: Promise<{ ch?: string }> }) {
  const { ch: sel } = await searchParams;
  const v = getEngine(await getDb()), C = v.C;
  const rank = [...v.ch].sort((a, b) => (a.health.score ?? 0) - (b.health.score ?? 0));
  const red = rank.filter(h => h.health.band === 'red');
  // weakest part of the score, by points lost against its weight
  const weakest = (h: (typeof v.ch)[number]) => { const c = h.health.comps || {}; return Object.keys(c).sort((a, b) => ((1 - (c[a] ?? 0)) * (C.health as Record<string, { w: number }>)[a].w > (1 - (c[b] ?? 0)) * (C.health as Record<string, { w: number }>)[b].w ? -1 : 1))[0]; };
  const w = rank[0];
  const head = red.length ? `${red.map(h => h.name).join(' and ')} ${red.length > 1 ? 'are' : 'is'} in the red. ${w.name} loses most on ${PART[weakest(w)]}.` : `All ${v.ch.length} ClubHouses are amber or better. ${w.name} is weakest, on ${PART[weakest(w)]}.`;
  const first = sel || w.id;
  return <Atlas map={<MapView points={mapPoints(v)} launches={launchPoints(v)} cells={cellStats(v)} lines={[C.on30Tone.good, C.on30Tone.bad]}
    legend={`Dots: streets delivered to in 7 days. Green ${pct(C.on30Tone.good, 0)}+ under 30 min, red at ${pct(C.on30Tone.bad, 0)} or below. Markers: ClubHouse health.`} />}>
    <h1>{head}</h1>
    <p className="lede">{v.ch.length} live, sorted weakest first. Health is out of 100: 30 for the promise, 20 for stock, 20 for wastage, 15 for quality, 15 for picking. Open a ClubHouse for its numbers.</p>
    {rank.map(h => { const d = h.promise.on30 != null && h.prevOn30 != null ? h.promise.on30 - h.prevOn30 : null;
      return <Item key={h.id} id={h.id} open={h.id === first} code={h.id.slice(2)} dot={toneOf('band', h.health.band)} title={h.name} sub={`opened ${fmtDate(h.opened)}${h.status === 'ramping' ? ', still below target' : ''} · ${h.manager}`}
        k={h.health.score ?? '-'} ksub="health">
        <p className="why">Weakest on {PART[weakest(h)]}. {pct(h.promise.on30)} of orders under 30 min{d == null ? '' : `, ${d >= 0 ? 'up' : 'down'} ${Math.abs(d * 100).toFixed(1)} pts on last week`}.</p>
        <KV rows={[
          ['Orders a day', h.ordersPerDay],
          ['Under 30 min', <span key="a" className={`tx-${toneOf('higher', h.promise.on30, C.on30Tone.good, C.on30Tone.bad)}`}>{pct(h.promise.on30)}</span>],
          ['Top items in stock', pct(h.inventory.availability)],
          ['Fresh thrown away', `${pct(h.inventory.writeOffPct)} · ${rs(h.inventory.wastage)}`],
          ['Lost sales, out of stock', rs(h.inventory.lostSales)],
          ['Orders picked right', pct(h.pickfloor.ordersRight)],
          ['Shifts filled', pct(h.pickfloor.shiftFill)],
        ]} />
        <Link className="more" href={`/clubhouses/${h.id}`} prefetch={false}>Full view of {h.name}</Link>
      </Item>; })}
  </Atlas>;
}
